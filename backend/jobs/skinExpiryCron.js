const cron = require('node-cron');
const { User } = require('../models/User');
const mongoose = require('mongoose');

/**
 * Skin Expiry Cron
 * Runs daily at 01:00 AM to sweep expired rentals and enforce baseline fallbacks.
 */
cron.schedule('0 1 * * *', async () => {
    console.log('[SkinExpiryCron] Starting daily rental sweep...');
    
    try {
        const now = new Date();
        const usersWithExpiredRentals = await User.find({
            "skinRentals.expiresAt": { $lte: now }
        });

        for (const user of usersWithExpiredRentals) {
            const session = await mongoose.startSession();
            session.startTransaction();

            try {
                const expiredSkins = user.skinRentals
                    .filter(r => r.expiresAt <= now)
                    .map(r => r.skinId);

                if (expiredSkins.length === 0) {
                    await session.abortTransaction();
                    session.endSession();
                    continue;
                }

                // 1. Remove expired rentals from the array
                user.skinRentals = user.skinRentals.filter(r => r.expiresAt > now);

                // 2. Check and fallback active skins to primitive variants
                let skinsRefreshed = false;
                const defaults = {
                    town: 'default_saloon',
                    march: 'default_oxen_cart',
                    gathering: 'default_drill'
                };

                for (const category of ['town', 'march', 'gathering']) {
                    const currentSkinId = user.activeSkins[category];
                    // If current skin is in the expired list AND not permanently unlocked
                    if (expiredSkins.includes(currentSkinId) && !user.unlockedSkinIds.includes(currentSkinId)) {
                        user.activeSkins[category] = defaults[category];
                        skinsRefreshed = true;
                    }
                }

                if (skinsRefreshed) {
                    user.markModified('activeSkins');
                }

                await user.save({ session });
                await session.commitTransaction();

                // Emit real-time sync if user is online
                if (global.io && skinsRefreshed) {
                    global.io.to(`user_${user._id}`).emit('user_skins_refreshed', {
                        activeSkins: user.activeSkins,
                        expiredSkins
                    });
                }

                console.log(`[SkinExpiryCron] Cleaned up ${expiredSkins.length} expired skins for user ${user._id}`);
            } catch (err) {
                await session.abortTransaction();
                console.error(`[SkinExpiryCron] Failed to process user ${user._id}:`, err);
            } finally {
                session.endSession();
            }
        }
    } catch (err) {
        console.error('[SkinExpiryCron] Master Sweep Error:', err);
    }
});

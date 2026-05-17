const { User, TOWN_SKIN_CATALOG, MARCH_SKIN_CATALOG, GATHERING_SKIN_CATALOG } = require('../models/User');
const InGameMail = require('../models/InGameMail');
const CosmeticTransaction = require('../models/CosmeticTransaction');
const mongoose = require('mongoose');

/**
 * awardEventSkin
 * Server-side restricted utility for injecting skins into user inventory.
 */
async function awardEventSkin(userId, skinId, durationDays = null) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const user = await User.findById(userId).session(session);
        if (!user) throw new Error('User not found');

        const catalogs = [TOWN_SKIN_CATALOG, MARCH_SKIN_CATALOG, GATHERING_SKIN_CATALOG];
        let skin = null;
        for (const catalog of catalogs) {
            skin = catalog.find(s => s.skinId === skinId);
            if (skin) break;
        }

        if (!skin) throw new Error(`Skin ID ${skinId} not found in any catalog`);

        let msgBody = `Event Reward Cleared: Premium Cosmetic Dispatched!\n\nItem: ${skin.displayName}\n`;

        if (durationDays) {
            const expiresAt = new Date();
            expiresAt.setDate(expiresAt.getDate() + durationDays);
            
            // Upsert rental
            const existingIdx = user.skinRentals.findIndex(r => r.skinId === skinId);
            if (existingIdx > -1) {
                user.skinRentals[existingIdx].expiresAt = expiresAt;
            } else {
                user.skinRentals.push({ skinId, expiresAt });
            }
            msgBody += `Type: Limited Rental (${durationDays} Days)\nExpires: ${expiresAt.toLocaleString()}`;
        } else {
            // Permanent unlock
            if (!user.unlockedSkinIds.includes(skinId)) {
                user.unlockedSkinIds.push(skinId);
            }
            msgBody += `Type: Permanent Unlock\nStatus: Lifetime Access Granted`;
        }

        await user.save({ session });

        // Log transaction
        await CosmeticTransaction.create([{
            userId,
            type: 'EVENT_REWARD',
            itemId: skinId,
            costGold: 0
        }], { session });

        // Send InGameMail
        await InGameMail.create([{
            recipientId: userId,
            category: 'SYSTEM',
            title: 'Event Reward Cleared: Premium Cosmetic Dispatched!',
            body: msgBody,
            metadata: { skinId, isPermanent: !durationDays }
        }], { session });

        await session.commitTransaction();
        return { success: true, skinId, isPermanent: !durationDays };
    } catch (err) {
        await session.abortTransaction();
        console.error('[EventRewardEngine] Error:', err.message);
        throw err;
    } finally {
        session.endSession();
    }
}

module.exports = { awardEventSkin };

const cron = require('node-cron');
const FrontierInvasion = require('../models/FrontierInvasion');
const User = require('../models/User');
const City = require('../models/City');
const InvasiveUserShadow = require('../models/InvasiveUserShadow');

/**
 * Frontier Invasion Lifecycle Scheduler
 * Friday 6:00 PM: WAR_ACTIVE
 * Sunday 6:00 PM: MAINTENANCE_SYNC -> CLOSED
 */

// Trigger A: Friday 6:00 PM — Initialization
cron.schedule('0 18 * * 5', async () => {
    console.log('[InvasionCron] Triggering Frontier Invasion WAR_ACTIVE state...');
    try {
        const invasion = await FrontierInvasion.findOne({ status: 'SCHEDULED' });
        if (!invasion) return;

        invasion.status = 'WAR_ACTIVE';
        await invasion.save();

        // Broadcast to all clients
        if (global.io) {
            global.io.emit('frontier_invasion_begun', {
                coords: invasion.invasionCoordinates,
                targetServer: invasion.targetServerId
            });
        }
        
        console.log(`[InvasionCron] Frontier Gate Opened at ${invasion.invasionCoordinates.x}, ${invasion.invasionCoordinates.y}`);
    } catch (err) {
        console.error('[InvasionCron] Initialization Failed:', err);
    }
});

// Trigger B: Sunday 6:00 PM — Reconciliation & Sync
cron.schedule('0 18 * * 7', async () => {
    console.log('[InvasionCron] Triggering Reconciliation Sync...');
    try {
        const invasion = await FrontierInvasion.findOne({ status: 'WAR_ACTIVE' });
        if (!invasion) return;

        invasion.status = 'MAINTENANCE_SYNC';
        await invasion.save();

        // 1. Process all surviving invasive shadows
        const shadows = await InvasiveUserShadow.find({});
        for (const shadow of shadows) {
            // Restore resources to home server (Simulated origin write)
            await City.updateOne(
                { userId: shadow.userId },
                { 
                    $inc: {
                        "resources.wood": shadow.escrowResources.wood,
                        "resources.iron": shadow.escrowResources.iron,
                        "resources.stone": shadow.escrowResources.stone,
                        "resources.food": shadow.escrowResources.food
                    }
                }
            );

            // Clear READ_ONLY flag
            await User.updateOne(
                { _id: shadow.userId },
                { $pull: { statusFlags: 'READ_ONLY_IN_TRANSIT' } }
            );
        }

        // 2. Tournament Payouts
        await payoutInvasionTournament(invasion._id);

        // 3. Cleanup
        await InvasiveUserShadow.deleteMany({});
        invasion.status = 'CLOSED';
        await invasion.save();

        if (global.io) {
            global.io.emit('frontier_invasion_ended');
        }

        console.log(`[InvasionCron] Invasion concluded. Sync and Payouts completed.`);
    } catch (err) {
        console.error('[InvasionCron] Reconciliation Failed:', err);
    }
});

async function payoutInvasionTournament(invasionId) {
    const mongoose = require('mongoose');
    const invasion = await FrontierInvasion.findById(invasionId);
    if (!invasion) return;

    const topAlliances = [...invasion.allianceScores]
        .sort((a, b) => b.warPoints - a.warPoints)
        .slice(0, 3);

    const AdminLedger = require('../models/AdminLedger');

    for (let i = 0; i < topAlliances.length; i++) {
        const alliance = topAlliances[i];
        const rank = i + 1;
        
        const rewards = {
            1: { gold: 5000, vipDays: 30, skin: 'invasion_champion_v1' },
            2: { gold: 2500, vipDays: 7, skin: 'invasion_elite_v1' },
            3: { gold: 1000, vipDays: 3, skin: null }
        }[rank];

        const session = await mongoose.startSession();
        session.startTransaction();
        try {
            await User.updateMany(
                { allianceTag: alliance.allianceTag },
                { 
                    $inc: { goldCoins: rewards.gold },
                    $push: { 
                        premiumInventory: {
                            itemType: rewards.skin ? 'SKIN' : 'VIP_TOKEN',
                            itemId: rewards.skin || `VIP_${rewards.vipDays}D`,
                            grantedAt: new Date(),
                            source: 'INVASION_TOURNAMENT_PAYOUT'
                        }
                    }
                },
                { session }
            );

            await AdminLedger.create([{
                action: 'INVASION_TOURNAMENT_PAYOUT',
                details: `Alliance ${alliance.allianceTag} Rank ${rank} received ${rewards.gold} Gold and ${rewards.skin || 'VIP Token'}.`,
                timestamp: new Date()
            }], { session });

            await session.commitTransaction();
            console.log(`[Payout] Rank ${rank} processed for ${alliance.allianceTag}`);
        } catch (err) {
            await session.abortTransaction();
            console.error(`[Payout] Failed for Rank ${rank}:`, err);
        } finally {
            session.endSession();
        }
    }
}

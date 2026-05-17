const AllianceGift = require('../models/AllianceGift');
const { PACK_CATALOG } = require('../models/PurchasePack');
const { User } = require('../models/User');

/**
 * GiftDistributor
 * Hooks into the commerce pipeline to drop claimable chests for the buyer's alliance.
 */
async function generateAllianceGift(userId, packId) {
    try {
        // 1. Verify Buyer's Alliance Alignment
        const buyer = await User.findById(userId).select('username allianceTag');
        if (!buyer || !buyer.allianceTag || buyer.allianceTag === 'NONE') return;

        // 2. Map Pack Cost to Reward Tier
        const pack = PACK_CATALOG.find(p => p.packId === packId);
        if (!pack) return;

        let giftTier = 'BRONZE';
        let contents = { wood: 2000, iron: 2000, stone: 2000, food: 2000, speedupMinutes: 5 };

        if (pack.costUSD >= 50.00) {
            giftTier = 'PLATINUM';
            contents = { wood: 200000, iron: 200000, stone: 200000, food: 200000, speedupMinutes: 180 };
        } else if (pack.costUSD >= 20.00) {
            giftTier = 'GOLD';
            contents = { wood: 50000, iron: 50000, stone: 50000, food: 50000, speedupMinutes: 60 };
        } else if (pack.costUSD >= 5.00) {
            giftTier = 'SILVER';
            contents = { wood: 10000, iron: 10000, stone: 10000, food: 10000, speedupMinutes: 15 };
        }

        // 3. Create the Alliance Gift Instance
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 Hour Life

        const gift = new AllianceGift({
            allianceTag: buyer.allianceTag,
            buyerId: buyer._id,
            buyerUsername: buyer.username,
            packName: pack.name,
            giftTier,
            contents,
            expiresAt
        });

        await gift.save();

        // 4. Broadcast Live Notification to Alliance Room
        if (global.io) {
            global.io.to(`alliance_${buyer.allianceTag}`).emit('alliance_gift_dropped', {
                giftId: gift._id,
                buyerUsername: buyer.username,
                packName: pack.name,
                giftTier,
                expiresAt
            });
        }

        // 5. TRANSACTIONAL TELEMETRY RECORDING
        const AllianceGiftTelemetry = require('../models/AllianceGiftTelemetry');
        const currentSeason = `SEASON_${new Date().getFullYear()}_${(new Date().getMonth() + 1).toString().padStart(2, '0')}`;
        const pointsMap = { BRONZE: 1, SILVER: 5, GOLD: 20, PLATINUM: 50 };
        const incomingPoints = pointsMap[giftTier] || 0;

        // Atomic update for alliance totals
        let telemetry = await AllianceGiftTelemetry.findOneAndUpdate(
            { allianceTag: buyer.allianceTag, seasonId: currentSeason },
            { 
                $inc: { totalGiftsGeneratedCount: 1, totalEstimatedValuePoints: incomingPoints }
            },
            { upsert: true, new: true }
        );

        // Atomic update for member contribution
        const memberIdx = telemetry.memberContributions.findIndex(m => m.userId.toString() === userId.toString());
        const incQuery = {
            [`memberContributions.$.${giftTier.toLowerCase()}Dropped`]: 1,
            'memberContributions.$.cumulativePoints': incomingPoints
        };

        if (memberIdx !== -1) {
            await AllianceGiftTelemetry.updateOne(
                { _id: telemetry._id, 'memberContributions.userId': userId },
                { $inc: incQuery }
            );
        } else {
            await AllianceGiftTelemetry.updateOne(
                { _id: telemetry._id },
                { 
                    $push: { 
                        memberContributions: {
                            userId: userId,
                            username: buyer.username,
                            [`${giftTier.toLowerCase()}Dropped`]: 1,
                            cumulativePoints: incomingPoints
                        }
                    }
                }
            );
        }

        console.log(`[GiftDistributor] Recorded telemetry for \${giftTier} chest. Total points: \${incomingPoints}`);

        console.log(`[GiftDistributor] Dropped \${giftTier} chest for Alliance \${buyer.allianceTag}. Source: \${pack.name}`);

    } catch (err) {
        console.error('[GiftDistributor] Distribution Error:', err);
    }
}

module.exports = { generateAllianceGift };

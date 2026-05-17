const cron = require('node-cron');
const mongoose = require('mongoose');
const { AllianceTreasury, TreasuryLedger } = require('../models/AllianceTreasury');
const TaxLedger = require('../models/TaxLedger');
const City = require('../models/City');
const AlertManager = require('../utils/AlertManager');

/**
 * Automated Weekly Alliance Dividend Distribution
 * Runs every Sunday at midnight (0 0 * * 0)
 */
async function processWeeklyAllianceDividends() {
    console.log('[DividendCron] Initializing weekly redistribution cycle...');
    const startTime = Date.now();
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    try {
        // 1. Fetch all active treasuries with automated dividends enabled
        const treasuries = await AllianceTreasury.find({ dividendPayoutPercentage: { $gt: 0 } });
        
        for (const treasury of treasuries) {
            console.log(`[DividendCron] Processing alliance: ${treasury.allianceTag}`);
            
            // 2. Calculate individual contribution shares over the past 7 days
            const contributionData = await TaxLedger.aggregate([
                { 
                    $match: { 
                        allianceTag: treasury.allianceTag, 
                        timestamp: { $gte: sevenDaysAgo } 
                    } 
                },
                {
                    $group: {
                        _id: "$contributorId",
                        totalContributed: { $sum: "$amountTaxed" }
                    }
                }
            ]);

            const totalGlobalTaxGenerated = contributionData.reduce((acc, curr) => acc + curr.totalContributed, 0);
            if (totalGlobalTaxGenerated === 0) {
                console.log(`[DividendCron] No tax revenue found for ${treasury.allianceTag}, skipping.`);
                continue;
            }

            // 3. Determine payout pool sizes
            const payoutPool = {
                gold: treasury.balance.gold * treasury.dividendPayoutPercentage,
                iron: treasury.balance.iron * treasury.dividendPayoutPercentage,
                timber: treasury.balance.timber * treasury.dividendPayoutPercentage
            };

            // 4. Distribute dividends atomatically per player
            for (const contrib of contributionData) {
                const share = contrib.totalContributed / totalGlobalTaxGenerated;
                const playerDividends = {
                    gold: Math.floor(payoutPool.gold * share),
                    iron: Math.floor(payoutPool.iron * share),
                    timber: Math.floor(payoutPool.timber * share)
                };

                if (playerDividends.gold === 0 && playerDividends.iron === 0 && playerDividends.timber === 0) continue;

                const session = await mongoose.startSession();
                session.startTransaction();

                try {
                    // A. Decrement from Treasury
                    await AllianceTreasury.updateOne(
                        { allianceTag: treasury.allianceTag },
                        { 
                            $inc: { 
                                "balance.gold": -playerDividends.gold,
                                "balance.iron": -playerDividends.iron,
                                "balance.timber": -playerDividends.timber
                            }
                        },
                        { session }
                    );

                    // B. Increment to Player City Warehouse
                    await City.findOneAndUpdate(
                        { userId: contrib._id },
                        { 
                            $inc: { 
                                "resources.gold": playerDividends.gold,
                                "resources.iron": playerDividends.iron,
                                "resources.timber": playerDividends.timber
                            }
                        },
                        { session }
                    );

                    // C. Log to TreasuryLedger
                    await TreasuryLedger.create([{
                        allianceTag: treasury.allianceTag,
                        type: 'AUTOMATED_DIVIDEND_DISTRIBUTION',
                        amount: playerDividends,
                        recipientId: contrib._id,
                        timestamp: new Date()
                    }], { session });

                    await session.commitTransaction();

                    // D. Dispatch In-Game Mail Alert
                    await AlertManager.dispatchAlert({
                        recipientId: contrib._id,
                        category: 'ECONOMY',
                        title: 'Weekly Alliance Dividend Credit',
                        body: `Your contribution to the [${treasury.allianceTag}] territory has been rewarded. You received a dividend split of: 🪙 ${playerDividends.gold} Gold, ⛓️ ${playerDividends.iron} Iron, and 🪵 ${playerDividends.timber} Timber based on your ${ (share * 100).toFixed(2) }% contribution share.`,
                        metadata: { type: 'DIVIDEND_PAYOUT', share: share }
                    });

                } catch (err) {
                    await session.abortTransaction();
                    console.error(`[DividendCron] Atomic failure for user ${contrib._id}:`, err);
                } finally {
                    session.endSession();
                }
            }

            // Update last payout timestamp
            await AllianceTreasury.updateOne(
                { allianceTag: treasury.allianceTag },
                { $set: { lastPayoutTimestamp: new Date() } }
            );
        }

        console.log(`[DividendCron] Cycle complete. Execution time: ${Date.now() - startTime}ms`);
    } catch (err) {
        console.error('[DividendCron] Critical engine failure:', err);
    }
}

// Initializer function for server.js
function initDividendScheduler() {
    // Schedule: Sunday at 00:00 (Midnight)
    cron.schedule('0 0 * * 0', () => {
        if (process.env.NODE_APP_INSTANCE === '0' || !process.env.NODE_APP_INSTANCE) {
            processWeeklyAllianceDividends();
        }
    });
    console.log('[DividendCron] Weekly payroll scheduler armed.');
}

module.exports = { initDividendScheduler, processWeeklyAllianceDividends };


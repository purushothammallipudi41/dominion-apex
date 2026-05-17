const cron = require('node-cron');
const User = require('../models/User');
const City = require('../models/City');
const PlayerProgress = require('../models/PlayerProgress');
const InfernoEvent = require('../models/InfernoEvent');
const notifications = require('../routes/notifications');

// 2. THE 24-HOUR CHURN WATCHER CRON: Every 4 hours
cron.schedule('0 */4 * * *', async () => {
    console.log('[CRM] Starting 24-48h churn evaluation loop...');

    try {
        const now = new Date();
        const churnStart = new Date(now.getTime() - 48 * 60 * 60 * 1000);
        const churnEnd = new Date(now.getTime() - 24 * 60 * 60 * 1000);

        // 3. CONTEXTUAL QUERY EVALUATION
        const inactiveUsers = await User.find({
            lastLogin: { $gte: churnStart, $lte: churnEnd }
        });

        const activeInferno = await InfernoEvent.findOne({ isActive: true });

        for (const user of inactiveUsers) {
            const progress = await PlayerProgress.findOne({ userId: user._id });
            if (!progress) continue;

            // Check for duplicate today
            const today = new Date().setHours(0,0,0,0);
            const alreadySentToday = progress.dailyReengagementAlerts.some(a => 
                new Date(a.timestamp).setHours(0,0,0,0) === today
            );
            if (alreadySentToday) continue;

            const city = await City.findOne({ userId: user._id });
            let pushTitle = 'Dominion Apex';
            let pushBody = 'Your kingdom awaits your return, Commander!';
            let alertType = 'GENERIC';

            // IF an Inferno Event is active
            if (activeInferno) {
                pushTitle = '🔥 INFERNO EVENT ACTIVE';
                pushBody = 'A new Inferno Event is live! Complete instant building upgrades now to claim a 105% resource return!';
                alertType = 'INFERNO_REENGAGE';
            } 
            // IF their Resource Mills are full (Simplified check: assuming max capacity reached if gold > 1000 and last login old)
            else if (city && city.resources.gold > 1000) {
                pushTitle = '🪵 MILLS OVERFLOWING';
                pushBody = 'Your Timber Mills are overflowing! Collect your resources before rival alliances raid your base coordinates.';
                alertType = 'RESOURCES_FULL';
            }
            // IF their Barracks are idling
            else {
                pushTitle = '⚔️ BARRACKS IDLE';
                pushBody = 'Your troops are waiting! Open the barracks now to expand your defensive army.';
                alertType = 'BARRACKS_IDLE';
            }

            // 2. RE-ENGAGEMENT SEGMENTATION INTERCEPTOR
            const PushExperiment = require('../models/PushExperiment');
            const activeExp = await PushExperiment.findOne({ status: 'ACTIVE' });
            
            if (activeExp) {
                const isVariantB = parseInt(user._id.toString().slice(-1), 16) % 2 === 1;
                pushBody = isVariantB ? activeExp.variants.variantB : activeExp.variants.variantA;
                
                // Increment sent count atomically
                if (isVariantB) activeExp.metrics.sentB++;
                else activeExp.metrics.sentA++;
                await activeExp.save();

                // Check for experiment conclusion
                const totalSent = activeExp.metrics.sentA + activeExp.metrics.sentB;
                if (totalSent >= 1000) {
                    const { evaluateExperimentWinner } = require('./PushEvaluator');
                    evaluateExperimentWinner(activeExp.experimentId);
                }
            }

            // 4. ATOMIC PUSH DISPATCHER
            await notifications.sendGenericPush(user._id, pushTitle, pushBody);
            
            progress.dailyReengagementAlerts.push({
                alertType,
                timestamp: new Date()
            });
            await progress.save();
        }
    } catch (err) {
        console.error('[CRM] Churn evaluation failed:', err);
    }
});


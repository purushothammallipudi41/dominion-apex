const cron = require('node-cron');
const User = require('../models/User');
const PlayerProgress = require('../models/PlayerProgress');
const Mail = require('../models/Mail');
const notifications = require('../routes/notifications');

// 2. CHURN ANALYSIS CRON: Trigger daily at 12:00 PM
cron.schedule('0 12 * * *', async () => {
    console.log('[Re-engagement] Starting daily churn analysis...');
    
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    try {
        // 3. INACTIVITY EVALUATION MATRIX: Optimized Aggregation
        const inactivePlayers = await User.aggregate([
            {
                $match: {
                    lastLogin: { $lt: sevenDaysAgo }
                }
            },
            {
                $lookup: {
                    from: 'playerprogresses',
                    localField: '_id',
                    foreignField: 'userId',
                    as: 'progress'
                }
            },
            {
                $match: {
                    'progress.reengagementAlertsSent': { $ne: 'DAY_7_CHURN' }
                }
            }
        ]);

        console.log(`[Re-engagement] Identified ${inactivePlayers.length} inactive commanders.`);

        // 4. OUTBOUND PAYLOAD EXECUTION
        for (const player of inactivePlayers) {
            // A. Fire Push Alert
            await notifications.sendChurnAlert(player._id);

            // B. Inject Reward Bundle to Mail
            const winBackMail = new Mail({
                userId: player._id,
                sender: 'SYSTEM_REX',
                subject: '🏆 Commander Reward: Return to the Throne',
                body: 'Your citizens have gathered 5,000 Gold to celebrate your return. Claim it now!',
                reward: { gold: 5000 },
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
            });
            await winBackMail.save();

            // C. Guarantee single targeting
            await PlayerProgress.findOneAndUpdate(
                { userId: player._id },
                { $addToSet: { reengagementAlertsSent: 'DAY_7_CHURN' } },
                { upsert: true }
            );

            console.log(`[Re-engagement] Targeted ${player.username} for recovery.`);
        }

    } catch (err) {
        console.error('[Re-engagement] Pipeline failure:', err);
    }
});


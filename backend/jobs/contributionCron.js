const cron = require('node-cron');
const { AllianceContributionSummary } = require('../models/AllianceContribution');
const User = require('../models/User');
const mongoose = require('mongoose');

/**
 * Weekly Contribution Reset & Reward Job
 * Runs every Sunday at 00:00 (Midnight)
 */
cron.schedule('0 0 * * 0', async () => {
    console.log('[Contribution-Cron] Starting weekly reset and reward distribution...');
    
    try {
        const alliances = await AllianceContributionSummary.distinct('allianceTag');
        
        for (const tag of alliances) {
            const topContributors = await AllianceContributionSummary.find({ allianceTag: tag })
                .sort({ pointsThisWeek: -1 })
                .limit(3);

            if (topContributors.length > 0) {
                const { processLeaderboardRewards } = require('../utils/EventLinker');
                await processLeaderboardRewards(tag, topContributors);
            }
        }

        // Reset points for the new week
        await AllianceContributionSummary.updateMany({}, { $set: { pointsThisWeek: 0 } });
        console.log('[Contribution-Cron] Weekly reset complete.');

    } catch (err) {
        console.error('[Contribution-Cron] Job Failed:', err);
    }
});

console.log('[Contribution-Cron] Scheduler initialized: 0 0 * * 0');


const PlayerProgress = require('../models/PlayerProgress');

/**
 * Daily Refresh Engine
 * Resets daily stats and completed quests for all players
 */
const performDailyReset = async () => {
    try {
        console.log('[QuestCron] Initiating Daily Progression Reset...');
        
        await PlayerProgress.updateMany({}, {
            $set: {
                'dailyStats.woodHarvested': 0,
                'dailyStats.goldHarvested': 0,
                'dailyStats.unitsTrained': 0,
                'dailyStats.matchesWon': 0,
                completedQuests: []
            }
        });

        console.log('[QuestCron] Daily Reset Complete.');
    } catch (err) {
        console.error('[QuestCron] Error during daily reset:', err);
    }
};

// Schedule reset every 24 hours (86400000 ms)
setInterval(performDailyReset, 86400000);

module.exports = { performDailyReset };

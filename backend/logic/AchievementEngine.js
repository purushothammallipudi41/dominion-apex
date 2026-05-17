const AchievementTree = require('../models/AchievementTree');

// 2. REAL-TIME EVENT HOOK: Achievement Evaluator
async function checkAchievementUnlock(userId, metric, value, io) {
    try {
        let achievementKey = null;

        // Logic Matrix for Unlocks
        if (metric === 'INFERNO_POINTS' && value >= 10000) achievementKey = 'MEDAL_INFERNO_CHAMP';
        if (metric === 'BUILDING_UPGRADE' && value === 'townHall_10') achievementKey = 'RIBBON_SIEGEMASTER';
        if (metric === 'WINS' && value >= 100) achievementKey = 'BADGE_WARLORD';

        if (!achievementKey) return;

        const tree = await AchievementTree.findOneAndUpdate(
            { userId },
            { $addToSet: { unlockedNodes: achievementKey } },
            { upsert: true, new: true }
        );

        // Check if it was actually a NEW unlock
        // (Simplified: always emit for now, but in production check if was already there)
        if (io) {
            io.to(userId.toString()).emit('achievement_unlocked', {
                key: achievementKey,
                name: achievementKey.replace(/_/g, ' ')
            });
        }

        console.log(`[Achievements] User ${userId} unlocked: ${achievementKey}`);
    } catch (err) {
        console.error('[Achievements] Unlock failure:', err);
    }
}

module.exports = {
    checkAchievementUnlock
};


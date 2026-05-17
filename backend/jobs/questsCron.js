const cron = require('node-cron');
const { AllianceQuestProgress, QUEST_CATALOG } = require('../models/AllianceQuest');
const User = require('../models/User');

// Monday midnight: Rotate quest cycle
cron.schedule('0 0 * * 1', async () => {
    console.log('[Quest-Cron] Rotating weekly alliance quests...');
    try {
        const alliances = await User.distinct('allianceTag', { allianceTag: { $ne: null } });
        const cycleExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

        // Pick 3 random quests
        const shuffled = [...QUEST_CATALOG].sort(() => Math.random() - 0.5).slice(0, 3);
        const activeQuests = shuffled.map(q => ({
            questId: q.questId,
            currentValue: 0,
            claimedUsers: []
        }));

        for (const tag of alliances) {
            if (!tag) continue;
            await AllianceQuestProgress.findOneAndUpdate(
                { allianceTag: tag },
                { $set: { activeQuests, cycleExpiresAt } },
                { upsert: true }
            );
        }

        // Broadcast rotation (io injected via module.exports fn)
        if (global.io) {
            global.io.emit('alliance_quests_rotated', { cycleExpiresAt });
        }

        console.log('[Quest-Cron] Rotation complete for', alliances.length, 'alliances.');
    } catch (err) {
        console.error('[Quest-Cron] Failed:', err);
    }
});

console.log('[Quest-Cron] Initialized: 0 0 * * 1');

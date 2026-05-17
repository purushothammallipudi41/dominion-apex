const cron = require('node-cron');
const { UserBattlePass } = require('../models/BattlePass');

const TASK_TEMPLATES = [
    { type: 'HARVEST_IRON', targetValue: 10000, xpReward: 500 },
    { type: 'JOIN_RALLY', targetValue: 2, xpReward: 300 },
    { type: 'TRAIN_TROOPS', targetValue: 100, xpReward: 400 },
    { type: 'HARVEST_IRON', targetValue: 25000, xpReward: 1000 },
    { type: 'JOIN_RALLY', targetValue: 5, xpReward: 800 }
];

/**
 * Battle Pass Daily Reset Job
 * Runs every midnight (00:00) to rotate daily tasks for all users.
 */
cron.schedule('0 0 * * *', async () => {
    console.log('[BattlePass-Cron] Rotating daily tasks...');
    
    try {
        const bps = await UserBattlePass.find({});
        
        for (const bp of bps) {
            // Randomly select 3 tasks from templates
            const shuffled = TASK_TEMPLATES.sort(() => 0.5 - Math.random());
            const selected = shuffled.slice(0, 3).map((t, idx) => ({
                taskId: `task_${Date.now()}_${idx}`,
                ...t,
                currentValue: 0,
                isCompleted: false
            }));

            bp.dailyTasks = selected;
            await bp.save();
        }
        
        console.log(`[BattlePass-Cron] Successfully rotated tasks for ${bps.length} users.`);
    } catch (err) {
        console.error('[BattlePass-Cron] Reset Job Failed:', err);
    }
});

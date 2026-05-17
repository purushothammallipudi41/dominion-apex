const { UserBattlePass, BATTLE_PASS_REWARDS } = require('../models/BattlePass');

/**
 * incrementTaskProgress
 * Centralized utility to advance Battle Pass daily objectives and handle leveling.
 */
async function incrementTaskProgress(userId, taskType, incrementAmount) {
    try {
        const bp = await UserBattlePass.findOne({ userId });
        if (!bp) return;

        let xpGained = 0;
        let tasksUpdated = false;

        bp.dailyTasks.forEach(task => {
            if (task.type === taskType && !task.isCompleted) {
                task.currentValue += incrementAmount;
                tasksUpdated = true;

                if (task.currentValue >= task.targetValue) {
                    task.isCompleted = true;
                    xpGained += task.xpReward;
                }
            }
        });

        if (tasksUpdated) {
            if (xpGained > 0) {
                await addBattlePassXp(bp, xpGained);
            } else {
                await bp.save();
            }
        }
    } catch (err) {
        console.error('[BattlePass-Tracker] Error:', err);
    }
}

async function addBattlePassXp(bp, amount) {
    bp.currentXp += amount;
    
    // Leveling Logic
    let leveledUp = false;
    while (true) {
        const nextLevelConfig = BATTLE_PASS_REWARDS.find(r => r.level === bp.currentLevel);
        if (nextLevelConfig && bp.currentXp >= nextLevelConfig.requiredXp) {
            bp.currentXp -= nextLevelConfig.requiredXp;
            bp.currentLevel++;
            leveledUp = true;
            console.log(`[BattlePass] User ${bp.userId} reached Level ${bp.currentLevel}`);
        } else {
            break;
        }
    }
    
    await bp.save();
}

module.exports = {
    incrementTaskProgress,
    addBattlePassXp
};

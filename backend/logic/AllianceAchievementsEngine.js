const AllianceAchievement = require('../models/AllianceAchievement');

async function evaluateGuildAchievement(allianceTag, metric, amount, io) {
    try {
        let stats = await AllianceAchievement.findOne({ allianceTag });
        if (!stats) {
            stats = new AllianceAchievement({ allianceTag, unlockedComponents: ['DEFAULT_BG', 'DEFAULT_EMBLEM', 'DEFAULT_BORDER'] });
        }

        // 2. PROGRESS EVALUATION MIDDLEWARE
        if (stats.milestones.hasOwnProperty(metric)) {
            stats.milestones[metric] += amount;
        }

        const newUnlocks = [];
        
        // Conditional Unlock: 500 Walls -> IRON_WALL_EMBLEM
        if (metric === 'wallsDestroyed' && stats.milestones.wallsDestroyed >= 500 && !stats.unlockedComponents.includes('IRON_WALL_EMBLEM')) {
            newUnlocks.push('IRON_WALL_EMBLEM');
        }
        
        // Conditional Unlock: 5 Tournaments -> GOLD_BORDER
        if (metric === 'tournamentsWon' && stats.milestones.tournamentsWon >= 5 && !stats.unlockedComponents.includes('GOLD_BORDER')) {
            newUnlocks.push('GOLD_BORDER');
        }

        if (newUnlocks.length > 0) {
            stats.unlockedComponents.push(...newUnlocks);
            // Notify Alliance members via Socket.io
            if (io) {
                io.to(`alliance_${allianceTag}`).emit('alliance_achievement_unlocked', { 
                    allianceTag, 
                    unlocked: newUnlocks 
                });
            }
        }

        await stats.save();
        return stats;
    } catch (err) {
        console.error('[Achievement Engine] Evaluation Error:', err);
    }
}

module.exports = { evaluateGuildAchievement };
创新

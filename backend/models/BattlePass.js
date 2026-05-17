const mongoose = require('mongoose');

const BATTLE_PASS_REWARDS = Array.from({ length: 50 }, (_, i) => ({
    level: i + 1,
    requiredXp: (i + 1) * 1000,
    freeRewards: [
        { itemType: 'WOOD', quantity: 5000 * (i + 1) },
        { itemType: 'IRON', quantity: 2000 * (i + 1) }
    ],
    premiumRewards: [
        { itemType: 'GOLD_COINS', quantity: 100 * (i + 1) },
        { itemType: 'SPEEDUP_1H', quantity: 1 + Math.floor(i / 5) }
    ]
}));

// Specialized rewards for milestone levels
BATTLE_PASS_REWARDS[9].premiumRewards.push({ itemType: 'TOWN_SKIN', skinId: 'steampunk_fortress_rental_3d' });
BATTLE_PASS_REWARDS[24].premiumRewards.push({ itemType: 'MARCH_SKIN', skinId: 'iron_horse_loco_rental_7d' });
BATTLE_PASS_REWARDS[49].premiumRewards.push({ itemType: 'TOWN_SKIN', skinId: 'gold_rush_palace_permanent' });

const UserBattlePassSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    isPremiumUnlocked: { type: Boolean, default: false },
    currentLevel: { type: Number, default: 1 },
    currentXp: { type: Number, default: 0 },
    claimedFreeLevels: [{ type: Number }],
    claimedPremiumLevels: [{ type: Number }],
    dailyTasks: [{
        taskId: String,
        type: { type: String, enum: ['HARVEST_IRON', 'JOIN_RALLY', 'TRAIN_TROOPS'] },
        targetValue: Number,
        currentValue: { type: Number, default: 0 },
        xpReward: Number,
        isCompleted: { type: Boolean, default: false }
    }]
}, { timestamps: true });

UserBattlePassSchema.index({ userId: 1, currentLevel: -1 });

module.exports = {
    UserBattlePass: mongoose.model('UserBattlePass', UserBattlePassSchema),
    BATTLE_PASS_REWARDS
};

const mongoose = require('mongoose');

const AchievementTreeSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    unlockedNodes: [{
        type: String // e.g., 'MEDAL_INFERNO_CHAMP', 'RIBBON_SIEGEMASTER'
    }],
    activeShowcase: {
        type: [String], // Max 4
        validate: [arrayLimit, '{PATH} exceeds the limit of 4']
    },
    activeGateBadge: {
        type: String,
        default: null
    }
}, { timestamps: true });

function arrayLimit(val) {
    return val.length <= 4;
}

module.exports = mongoose.model('AchievementTree', AchievementTreeSchema);


const mongoose = require('mongoose');

const InfernoEventSchema = new mongoose.Schema({
    eventId: {
        type: String,
        required: true,
        unique: true
    },
    startTime: {
        type: Date,
        required: true
    },
    endTime: {
        type: Date,
        required: true
    },
    playerScores: [{
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        score: { type: Number, default: 0 },
        milestonesClaimed: [{ type: Number }] // [1, 2, 3] representing tiers
    }],
    allianceScores: [{
        allianceTag: { type: String },
        score: { type: Number, default: 0 }
    }],
    targetGoals: {
        tier1: { type: Number, default: 500 },
        tier2: { type: Number, default: 2500 },
        tier3: { type: Number, default: 10000 }
    },
    isActive: {
        type: Boolean,
        default: true
    },
    adminMultiplier: { type: Number, default: 1.0 },
    isFlashEvent: { type: Boolean, default: false },
    customEventTitle: { type: String, default: "" }
}, { timestamps: true });

module.exports = mongoose.model('InfernoEvent', InfernoEventSchema);


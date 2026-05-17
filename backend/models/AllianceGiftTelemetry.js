const mongoose = require('mongoose');

const AllianceGiftTelemetrySchema = new mongoose.Schema({
    allianceTag: { 
        type: String, 
        required: true, 
        index: true 
    },
    seasonId: { 
        type: String, 
        required: true, 
        index: true 
    },
    totalGiftsGeneratedCount: { 
        type: Number, 
        default: 0 
    },
    totalEstimatedValuePoints: { 
        type: Number, 
        default: 0 
    },
    memberContributions: [{
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        username: String,
        bronzeDropped: { type: Number, default: 0 },
        silverDropped: { type: Number, default: 0 },
        goldDropped: { type: Number, default: 0 },
        platinumDropped: { type: Number, default: 0 },
        cumulativePoints: { type: Number, default: 0 }
    }]
}, { timestamps: true });

// Primary identifier for seasonal alliance metrics
AllianceGiftTelemetrySchema.index({ allianceTag: 1, seasonId: 1 }, { unique: true });

// Optimized for leaderboards
AllianceGiftTelemetrySchema.index({ allianceTag: 1, 'memberContributions.cumulativePoints': -1 });

module.exports = mongoose.model('AllianceGiftTelemetry', AllianceGiftTelemetrySchema);

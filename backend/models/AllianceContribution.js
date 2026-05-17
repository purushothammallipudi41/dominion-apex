const mongoose = require('mongoose');

const AllianceContributionSummarySchema = new mongoose.Schema({
    allianceTag: { type: String, required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    username: { type: String, required: true },
    pointsThisWeek: { type: Number, default: 0, min: 0 },
    resourcesDonated: {
        gold: { type: Number, default: 0 },
        iron: { type: Number, default: 0 },
        timber: { type: Number, default: 0 }
    },
    techPointsInvested: { type: Number, default: 0 }
});

// Compound index for fast leaderboard retrieval
AllianceContributionSummarySchema.index({ allianceTag: 1, pointsThisWeek: -1 });

const AllianceContributionSummary = mongoose.model('AllianceContributionSummary', AllianceContributionSummarySchema);

module.exports = { AllianceContributionSummary };


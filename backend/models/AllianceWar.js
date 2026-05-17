const mongoose = require('mongoose');

const AllianceWarSchema = new mongoose.Schema({
    challengerTag: { type: String, required: true, index: true },
    targetTag: { type: String, required: true, index: true },
    status: { type: String, enum: ['PENDING', 'ACTIVE', 'CONCLUDED', 'REJECTED'], default: 'PENDING' },
    warScore: {
        challenger: { type: Number, default: 0 },
        target: { type: Number, default: 0 }
    },
    startsAt: { type: Date, default: Date.now },
    endsAt: { type: Date, index: true },
}, { timestamps: true });

const AllianceMatchmakingProfileSchema = new mongoose.Schema({
    allianceTag: { type: String, required: true, unique: true, index: true },
    eloRating: { type: Number, default: 1000 },
    winLossRecord: {
        wins: { type: Number, default: 0 },
        losses: { type: Number, default: 0 }
    },
    isSearching: { type: Boolean, default: false, index: true },
    queueStartTime: { type: Date }
});

module.exports = {
    AllianceWar: mongoose.model('AllianceWar', AllianceWarSchema),
    AllianceMatchmakingProfile: mongoose.model('AllianceMatchmakingProfile', AllianceMatchmakingProfileSchema)
};


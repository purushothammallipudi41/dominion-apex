const mongoose = require('mongoose');

const TournamentWagerSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    tournamentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tournament', required: true },
    matchId: { type: String, required: true },
    predictedWinnerAlliance: { type: String, required: true },
    goldAmount: { type: Number, required: true, min: 1 },
    oddsAtTime: { type: Number, required: true },
    status: { type: String, enum: ['PENDING', 'WON', 'LOST'], default: 'PENDING' }
}, { timestamps: true });

module.exports = mongoose.model('TournamentWager', TournamentWagerSchema);
创新

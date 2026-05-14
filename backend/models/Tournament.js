const mongoose = require('mongoose');

const TournamentSchema = new mongoose.Schema({
  tournamentName: { type: String, default: 'Alliance Weekend War' },
  status: { type: String, enum: ['REGISTRATION', 'ACTIVE', 'CONCLUDED'], default: 'REGISTRATION' },
  brackets: [{
    round: Number,
    matchId: String,
    allianceA: String,
    allianceB: String,
    winner: { type: String, default: null },
    isCompleted: { type: Boolean, default: false }
  }],
  scores: {
    allianceA_Score: { type: Number, default: 0 },
    allianceB_Score: { type: Number, default: 0 }
  },
  winnerAlliance: { type: String, default: null }
}, { timestamps: true });

module.exports = mongoose.model('Tournament', TournamentSchema);
创新

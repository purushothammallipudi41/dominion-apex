const mongoose = require('mongoose');

const LeaderboardSeasonSchema = new mongoose.Schema({
  seasonId: { type: String, required: true, unique: true }, // e.g., 'SEASON_2026_05_14'
  concludedAt: { type: Date, default: Date.now },
  topPlayers: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    username: String,
    eloRating: Number,
    tierRank: Number
  }]
});

module.exports = mongoose.model('LeaderboardSeason', LeaderboardSeasonSchema);
创新

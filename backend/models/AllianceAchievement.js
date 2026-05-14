const mongoose = require('mongoose');

const AllianceAchievementSchema = new mongoose.Schema({
  allianceTag: { type: String, required: true, unique: true, index: true },
  milestones: {
    wallsDestroyed: { type: Number, default: 0 },
    tournamentsWon: { type: Number, default: 0 },
    totalGoldDonated: { type: Number, default: 0 }
  },
  unlockedComponents: [{ type: String }], // asset IDs like ['IRON_WALL_EMBLEM', 'GOLD_BORDER']
  bannerConfig: {
    background: { type: String, default: 'DEFAULT_BG' },
    emblem: { type: String, default: 'DEFAULT_EMBLEM' },
    border: { type: String, default: 'DEFAULT_BORDER' }
  }
});

module.exports = mongoose.model('AllianceAchievement', AllianceAchievementSchema);
创新

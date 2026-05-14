const mongoose = require('mongoose');

const CampaignProgressSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  completedMissions: { type: [String], default: [] },
  unlockedChapters: { type: [Number], default: [1] } // Chapter 1 unlocked by default
});

module.exports = mongoose.model('CampaignProgress', CampaignProgressSchema);
创新

const mongoose = require('mongoose');

const BountyHunterStatsSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  username: { type: String, required: true },
  currentAvatarId: { type: String, default: 'default_outlaw_01' },
  contractsClaimedCount: { type: Number, default: 0, min: 0 },
  totalBountyPoints: { type: Number, default: 0, min: 0 },
  totalResourcesPillaged: {
    wood: { type: Number, default: 0 },
    iron: { type: Number, default: 0 },
    stone: { type: Number, default: 0 },
    food: { type: Number, default: 0 }
  },
  lifetimeForceKills: { type: Number, default: 0, min: 0 }
}, { timestamps: true });

// COMPOUND INDEX: Optimized for lightning-fast leaderboard rendering.
BountyHunterStatsSchema.index({ totalBountyPoints: -1, contractsClaimedCount: -1 });

module.exports = mongoose.model('BountyHunterStats', BountyHunterStatsSchema);

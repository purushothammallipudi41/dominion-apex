const mongoose = require('mongoose');

const InvasiveUserShadowSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  originServerId: { type: String, required: true },
  username: { type: String, required: true },
  heroState: {
    level: Number,
    stats: mongoose.Schema.Types.Mixed
  },
  military: {
    infantry: Number,
    cavalry: Number,
    archers: Number
  },
  techBuffs: mongoose.Schema.Types.Mixed,
  escrowResources: {
    wood: { type: Number, default: 0 },
    iron: { type: Number, default: 0 },
    stone: { type: Number, default: 0 },
    food: { type: Number, default: 0 }
  },
  // TTL: 48-hour automatic expiration window
  createdAt: { type: Date, default: Date.now, expires: 172800 } 
}, { timestamps: true });

module.exports = mongoose.model('InvasiveUserShadow', InvasiveUserShadowSchema);

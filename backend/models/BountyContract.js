const mongoose = require('mongoose');

const BountyContractSchema = new mongoose.Schema({
  issuerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  targetUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  targetUsername: { type: String, required: true },
  escrowReward: {
    wood: { type: Number, default: 0 },
    iron: { type: Number, default: 0 },
    stone: { type: Number, default: 0 },
    food: { type: Number, default: 0 }
  },
  status: { 
    type: String, 
    enum: ['ACTIVE', 'CLAIMED', 'EXPIRED', 'CANCELLED'], 
    default: 'ACTIVE' 
  },
  hunterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  expiresAt: { type: Date, required: true, index: true },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

// COMPOUND INDEX: Handling rapid spatial filtering hooks during active overworld engagements.
BountyContractSchema.index({ targetUserId: 1, status: 1 });

module.exports = mongoose.model('BountyContract', BountyContractSchema);

const mongoose = require('mongoose');

const TreasuryLedgerSchema = new mongoose.Schema({
  type: { 
    type: String, 
    required: true,
    enum: ['EVENT_REWARD_DISTRIBUTION', 'TAX_COLLECTION', 'ALLIANCE_PAYOUT'] 
  },
  amount: { 
    points: { type: Number },
    gold: { type: Number }
  },
  recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  notes: { type: String },
  timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('TreasuryLedger', TreasuryLedgerSchema);

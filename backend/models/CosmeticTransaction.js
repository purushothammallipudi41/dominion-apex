const mongoose = require('mongoose');

const CosmeticTransactionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['SKIN_SHOP_PURCHASE', 'EVENT_REWARD'], required: true },
  itemId: { type: String, required: true },
  costGold: { type: Number, default: 0 },
  timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('CosmeticTransaction', CosmeticTransactionSchema);

const mongoose = require('mongoose');

const AuctionItemSchema = new mongoose.Schema({
  sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  itemName: { type: String, required: true },
  itemType: { type: String, required: true }, // e.g., 'TIMBER', 'SKIN', 'HERO_EQUIPMENT'
  quantity: { type: Number, default: 1 },
  startingBid: { type: Number, required: true },
  currentBid: { type: Number, default: 0 },
  buyoutPrice: { type: Number, default: 0 },
  highestBidderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  endTime: { type: Date, required: true },
  status: { type: String, enum: ['ACTIVE', 'SOLD', 'EXPIRED'], default: 'ACTIVE' }
}, { timestamps: true });

module.exports = mongoose.model('AuctionItem', AuctionItemSchema);
创新

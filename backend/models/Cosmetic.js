const mongoose = require('mongoose');

const CosmeticSchema = new mongoose.Schema({
  skinId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  type: { type: String, enum: ['BUILDING_SKIN', 'HERO_SKIN'], required: true },
  premiumCost: { type: Number, default: 0 },
  assetPath: { type: String, required: true }
}, { timestamps: true });

module.exports = mongoose.model('Cosmetic', CosmeticSchema);
创新

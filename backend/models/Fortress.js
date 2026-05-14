const mongoose = require('mongoose');

const FortressSchema = new mongoose.Schema({
  allianceTag: { type: String, required: true },
  x: { type: Number, required: true },
  y: { type: Number, required: true },
  influenceRadius: { type: Number, default: 5 }, // Radius in tiles
  currentHealth: { type: Number, default: 5000 },
  maxHealth: { type: Number, default: 5000 }
}, { timestamps: true });

module.exports = mongoose.model('Fortress', FortressSchema);

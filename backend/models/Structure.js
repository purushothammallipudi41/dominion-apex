const mongoose = require('mongoose');

const StructureSchema = new mongoose.Schema({
  structureId: { type: String, required: true, unique: true },
  ownerId: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['WALL', 'TOWER'], 
    default: 'WALL' 
  },
  x: { type: Number, required: true },
  y: { type: Number, required: true },
  health: { type: Number, default: 500 },
  maxHealth: { type: Number, default: 500 },
  range: { type: Number, default: 300 }, // For Towers
  attackDamage: { type: Number, default: 20 },
  lastFire: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Structure', StructureSchema);

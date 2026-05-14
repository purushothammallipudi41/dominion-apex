const mongoose = require('mongoose');

const UnitSchema = new mongoose.Schema({
  unitId: { type: String, required: true, unique: true },
  cityId: { type: mongoose.Schema.Types.ObjectId, ref: 'City' },
  unitType: { 
    type: String, 
    enum: ['INFANTRY', 'ARCHER', 'CAVALRY'], 
    default: 'INFANTRY' 
  },
  health: Number,
  maxHealth: Number,
  speed: Number,
  range: Number,
  attackDamage: { type: Number, default: 10 },
  x: { type: Number, default: 0 },
  y: { type: Number, default: 0 },
  team: { type: String, default: 'player' }
}, { timestamps: true });

module.exports = mongoose.model('Unit', UnitSchema);

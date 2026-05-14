const mongoose = require('mongoose');

const AllianceTechSchema = new mongoose.Schema({
  allianceTag: { type: String, required: true, unique: true, index: true },
  researchPoints: {
    fortifications: { type: Number, default: 0 },
    logistics: { type: Number, default: 0 },
    metallurgy: { type: Number, default: 0 }
  },
  techLevels: {
    hardenedWalls: { type: Number, default: 0 },
    forcedMarch: { type: Number, default: 0 },
    forgedSteel: { type: Number, default: 0 }
  },
  currentResearch: {
    techName: { type: String, default: 'NONE' },
    investedResources: { type: Number, default: 0 },
    targetCost: { type: Number, default: 10000 }
  }
}, { timestamps: true });

module.exports = mongoose.model('AllianceTech', AllianceTechSchema);

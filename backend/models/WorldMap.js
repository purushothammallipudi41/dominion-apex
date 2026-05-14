const mongoose = require('mongoose');

const WorldMapSchema = new mongoose.Schema({
  tileId: { type: String, required: true, unique: true },
  x: { type: Number, required: true },
  y: { type: Number, required: true },
  cityId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'City', 
    default: null 
  },
  allianceTag: { type: String, default: null },
  type: { type: String, enum: ['PLAINS', 'FOREST', 'MOUNTAIN', 'CITY'], default: 'PLAINS' }
}, { timestamps: true });

// Index for spatial queries
WorldMapSchema.index({ x: 1, y: 1 });

module.exports = mongoose.model('WorldMap', WorldMapSchema);

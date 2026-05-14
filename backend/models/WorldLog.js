const mongoose = require('mongoose');

const WorldLogSchema = new mongoose.Schema({
  type: { type: String, enum: ['BASE_RAID', 'STRUCTURE_DESTROYED', 'LARGE_TRADE'], required: true },
  attackerAlliance: { type: String },
  defenderAlliance: { type: String },
  coordinates: {
    x: { type: Number },
    y: { type: Number }
  },
  summaryText: { type: String, required: true },
  timestamp: { type: Date, default: Date.now }
}, { 
  capped: { size: 5242880, max: 5000 } // Cap at 5MB or 5000 entries
});

module.exports = mongoose.model('WorldLog', WorldLogSchema);
创新

const mongoose = require('mongoose');

const FrontierInvasionSchema = new mongoose.Schema({
  homeServerId: { type: String, required: true, index: true },
  targetServerId: { type: String, required: true, index: true },
  status: { 
    type: String, 
    enum: ['SCHEDULED', 'WAR_ACTIVE', 'MAINTENANCE_SYNC', 'CLOSED'], 
    default: 'SCHEDULED' 
  },
  invasionCoordinates: {
    x: { type: Number, required: true },
    y: { type: Number, required: true }
  },
  allianceScores: [{
    allianceTag: String,
    serverOriginId: String,
    warPoints: { type: Number, default: 0 }
  }],
  startsAt: { type: Date, required: true },
  endsAt: { type: Date, required: true, index: true }
}, { timestamps: true });

// COMPOUND INDEX: Streamline cross-realm routing scans.
FrontierInvasionSchema.index({ targetServerId: 1, status: 1 });

module.exports = mongoose.model('FrontierInvasion', FrontierInvasionSchema);

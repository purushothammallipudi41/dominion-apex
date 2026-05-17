const mongoose = require('mongoose');

const TelemetryLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  source: { type: String, enum: ['CLIENT', 'SERVER'], required: true },
  type: { type: String, enum: ['ERROR', 'METRIC', 'DISK_ALERT'], required: true },
  message: { type: String },
  stackTrace: { type: String },
  metrics: {
    latencyMs: { type: Number },
    fps: { type: Number },
    activeSockets: { type: Number },
    cpuUsage: { type: Number },
    memoryUsage: { type: Number }
  }
}, { timestamps: true });

module.exports = mongoose.model('TelemetryLog', TelemetryLogSchema);

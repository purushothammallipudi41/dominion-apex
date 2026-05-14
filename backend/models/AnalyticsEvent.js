const mongoose = require('mongoose');

const AnalyticsEventSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  eventType: { type: String, required: true }, // e.g., 'TUTORIAL_START', 'FUNNEL_STEP', 'SESSION_EXIT'
  metadata: { type: Object, default: {} },
  sessionDuration: { type: Number, default: 0 },
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('AnalyticsEvent', AnalyticsEventSchema);
创新

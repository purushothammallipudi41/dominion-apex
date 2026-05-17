const mongoose = require('mongoose');

const PlayerProgressSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    unique: true 
  },
  dailyStats: {
    woodHarvested: { type: Number, default: 0 },
    goldHarvested: { type: Number, default: 0 },
    unitsTrained: { type: Number, default: 0 },
    matchesWon: { type: Number, default: 0 }
  },
  completedQuests: [{ type: String }], // List of Quest IDs completed today
  unlockedAchievements: [{ type: String }], // List of lifetime achievement IDs
  reengagementAlertsSent: [{ type: String }], // List of alerts sent (e.g., 'DAY_7_CHURN')
  dailyReengagementAlerts: [{ 
    alertType: { type: String },
    timestamp: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

module.exports = mongoose.model('PlayerProgress', PlayerProgressSchema);

const mongoose = require('mongoose');

const MatchReplaySchema = new mongoose.Schema({
  matchId: { type: String, required: true, unique: true },
  playerIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  mapId: { type: String, default: 'default_map' },
  recordedAt: { type: Date, default: Date.now },
  // Compressed stream of game events
  inputTickLog: [{
      timestamp: Number,
      unitId: String,
      eventType: String, // 'MOVE', 'ATTACK', 'SPAWN', 'DEATH'
      x: Number,
      y: Number
  }]
});

module.exports = mongoose.model('MatchReplay', MatchReplaySchema);
创新

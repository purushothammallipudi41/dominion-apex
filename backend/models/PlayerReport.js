const mongoose = require('mongoose');

const PlayerReportSchema = new mongoose.Schema({
  reporterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  offenderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  chatSnippet: { type: String, required: true },
  status: { type: String, enum: ['PENDING', 'RESOLVED', 'DISMISSED'], default: 'PENDING' },
  timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('PlayerReport', PlayerReportSchema);
创新

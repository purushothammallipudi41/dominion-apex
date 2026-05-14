const mongoose = require('mongoose');

const AllianceSchema = new mongoose.Schema({
  tag: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  leaderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  collectiveElo: { type: Number, default: 0 },
  wins: { type: Number, default: 0 },
  losses: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Alliance', AllianceSchema);
创新

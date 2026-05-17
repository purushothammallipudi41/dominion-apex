const mongoose = require('mongoose');

const AdminLedgerSchema = new mongoose.Schema({
  action: { type: String, required: true, index: true },
  details: { type: String },
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('AdminLedger', AdminLedgerSchema);

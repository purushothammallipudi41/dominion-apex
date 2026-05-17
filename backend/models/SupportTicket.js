const mongoose = require('mongoose');

const SupportTicketSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  username: { type: String, required: true },
  category: { type: String, enum: ['BUG', 'EXPLOIT', 'BILLING', 'FEEDBACK'], required: true },
  subject: { type: String, required: true },
  message: { type: String, required: true },
  clientMetadata: {
    fps: { type: Number, default: 0 },
    pingMs: { type: Number, default: 0 },
    browserInfo: { type: String, default: 'UNKNOWN' },
    lastJsError: { type: String, default: 'NONE' }
  },
  status: { type: String, enum: ['OPEN', 'IN_REVIEW', 'RESOLVED'], default: 'OPEN' },
  isBugBountyEligible: { type: Boolean, default: false },
  bountyTier: { type: String, enum: ['NONE', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], default: 'NONE' },
  bountyStatus: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED', 'REWARDED'], default: 'PENDING' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('SupportTicket', SupportTicketSchema);


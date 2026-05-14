const mongoose = require('mongoose');

const MailSchema = new mongoose.Schema({
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  receiverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  senderName: { type: String, required: true },
  subject: { type: String, required: true },
  body: { type: String, required: true },
  isRead: { type: Boolean, default: false },
  attachment: {
    timber: { type: Number, default: 0 },
    gold: { type: Number, default: 0 },
    food: { type: Number, default: 0 },
    isClaimed: { type: Boolean, default: false }
  },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Mail', MailSchema);

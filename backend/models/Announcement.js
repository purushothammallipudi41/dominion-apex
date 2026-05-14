const mongoose = require('mongoose');

const AnnouncementSchema = new mongoose.Schema({
  title: { type: String, required: true },
  body: { type: String, required: true },
  category: { type: String, enum: ['PATCH_NOTES', 'EVENT', 'SERVER_ALERT'], default: 'SERVER_ALERT' },
  priority: { type: Number, default: 0 }, // 0 = standard, 1 = forced popup
  expiryDate: { type: Date, required: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Announcement', AnnouncementSchema);
创新

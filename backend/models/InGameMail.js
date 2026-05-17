const mongoose = require('mongoose');

const InGameMailSchema = new mongoose.Schema({
    recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    allianceTag: { type: String, index: true },
    category: { 
        type: String, 
        enum: ['COMBAT', 'SYSTEM', 'ECONOMY', 'ALLIANCE'], 
        required: true 
    },
    title: { type: String, required: true },
    body: { type: String, required: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    isRead: { type: Boolean, default: false, index: true }
}, { timestamps: true });

// Optimize mailbox retrieval and background cron pruning scans
InGameMailSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('InGameMail', InGameMailSchema);


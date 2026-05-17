const mongoose = require('mongoose');

const FlashSaleInstanceSchema = new mongoose.Schema({
    userId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true, 
        index: true 
    },
    triggerType: { 
        type: String, 
        enum: ['WALLS_BREACHED', 'CARAVAN_LOST', 'RESEARCH_STALLED'],
        required: true 
    },
    associatedPackId: { 
        type: String, 
        required: true 
    },
    discountPercent: { 
        type: Number, 
        default: 50 
    },
    activatedAt: { 
        type: Date, 
        default: Date.now 
    },
    expiresAt: { 
        type: Date, 
        required: true,
        index: true 
    },
    isPurchased: { 
        type: Boolean, 
        default: false 
    }
}, { timestamps: true });

// Compound index for high-frequency active window state evaluations
FlashSaleInstanceSchema.index({ userId: 1, expiresAt: 1, isPurchased: 1 });

// TTL index to clean up expired, unpurchased sales after 24h
FlashSaleInstanceSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 86400 });

module.exports = mongoose.model('FlashSaleInstance', FlashSaleInstanceSchema);

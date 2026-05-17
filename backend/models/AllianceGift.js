const mongoose = require('mongoose');

const AllianceGiftSchema = new mongoose.Schema({
    allianceTag: { 
        type: String, 
        required: true, 
        index: true 
    },
    buyerId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User',
        required: true 
    },
    buyerUsername: { 
        type: String, 
        required: true 
    },
    packName: { 
        type: String, 
        required: true 
    },
    giftTier: { 
        type: String, 
        enum: ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'],
        default: 'BRONZE'
    },
    contents: {
        wood: { type: Number, default: 0 },
        iron: { type: Number, default: 0 },
        stone: { type: Number, default: 0 },
        food: { type: Number, default: 0 },
        speedupMinutes: { type: Number, default: 0 }
    },
    claimedUserIds: [{ 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User' 
    }],
    expiresAt: { 
        type: Date, 
        required: true,
        index: true 
    }
}, { timestamps: true });

// Compound index for optimizing active chest scanning
AllianceGiftSchema.index({ allianceTag: 1, expiresAt: 1 });

// TTL Index for automatic cleanup 24 hours after expiration
AllianceGiftSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 86400 });

module.exports = mongoose.model('AllianceGift', AllianceGiftSchema);

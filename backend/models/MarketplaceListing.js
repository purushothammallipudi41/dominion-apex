const mongoose = require('mongoose');

const MarketplaceListingSchema = new mongoose.Schema({
    allianceTag: { type: String, required: true, index: true },
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sellerUsername: { type: String, required: true },
    offeredResource: { 
        type: String, 
        enum: ['GOLD', 'IRON', 'TIMBER'], 
        required: true 
    },
    offeredAmount: { type: Number, required: true, min: 1 },
    requestedPriceGoldCoins: { type: Number, required: true, min: 1 },
    status: { 
        type: String, 
        enum: ['ACTIVE', 'COMPLETED', 'CANCELLED'], 
        default: 'ACTIVE',
        index: true
    },
    createdAt: { type: Date, default: Date.now, index: true }
});

// Compound index for optimized marketplace board sorting and filtering
MarketplaceListingSchema.index({ allianceTag: 1, status: 1, createdAt: -1 });

const MarketplaceListing = mongoose.model('MarketplaceListing', MarketplaceListingSchema);

module.exports = { MarketplaceListing };


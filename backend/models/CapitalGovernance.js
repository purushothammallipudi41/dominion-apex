const mongoose = require('mongoose');

const CapitalGovernanceSchema = new mongoose.Schema({
    capitalCoordinates: {
        x: { type: Number, default: 500 },
        y: { type: Number, default: 500 }
    },
    controllingAllianceTag: { type: String, default: null, index: true },
    currentGovernorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    eventStatus: { 
        type: String, 
        enum: ['LOCKED', 'SIEGE_ACTIVE', 'PEACE_PERIOD'], 
        default: 'LOCKED', 
        index: true 
    },
    nextSiegeWindow: { type: Date, required: true, index: true },
    globalTaxRate: { type: Number, default: 0.05, min: 0.01, max: 0.15 },
    serverDebuffs: [{
        targetAllianceTag: { type: String },
        debuffType: { type: String, enum: ['COLLECTION_PENALTY'] },
        expiresAt: { type: Date }
    }],
    // Tracking for King-of-the-Hill
    currentHolderStartTime: { type: Date, default: null },
    siegeEndTimestamp: { type: Date, default: null }
}, { timestamps: true });

module.exports = mongoose.model('CapitalGovernance', CapitalGovernanceSchema);


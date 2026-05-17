const mongoose = require('mongoose');

const TaxCollectorSchema = new mongoose.Schema({
    allianceTag: { type: String, required: true, index: true },
    coordinates: {
        x: { type: Number, required: true },
        y: { type: Number, required: true }
    },
    boundingGridRadius: { type: Number, default: 15 }, // Overworld distance units
    taxRate: { type: Number, default: 0.02 }, // 2% tax
    vault: {
        gold: { type: Number, default: 0 },
        iron: { type: Number, default: 0 },
        timber: { type: Number, default: 0 }
    },
    status: {
        type: String,
        enum: ['OPERATIONAL', 'FULL', 'UNDER_SIEGE'],
        default: 'OPERATIONAL'
    },
    maxStorage: { type: Number, default: 50000 },
    thermalUpgradeLevel: { type: Number, default: 0 },
    isScanning: { type: Boolean, default: false },
    detectionRadius: { type: Number, default: 0 },
    isSaborated: { type: Boolean, default: false },
    sabotageExpiresAt: { type: Date, default: null, index: true }
}, { timestamps: true });

// Optimize spatial queries
TaxCollectorSchema.index({ "coordinates.x": 1, "coordinates.y": 1 });

module.exports = mongoose.model('TaxCollector', TaxCollectorSchema);


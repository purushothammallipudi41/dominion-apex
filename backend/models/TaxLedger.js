const mongoose = require('mongoose');

const TaxLedgerSchema = new mongoose.Schema({
    allianceTag: { type: String, required: true },
    taxCollectorId: { type: mongoose.Schema.Types.ObjectId, ref: 'TaxCollector', required: true },
    contributorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    contributorAllianceTag: { type: String, default: 'NONE' },
    resourceType: { type: String, enum: ['GOLD', 'IRON', 'TIMBER'], required: true },
    amountTaxed: { type: Number, required: true },
    coordinates: {
        x: { type: Number, required: true },
        y: { type: Number, required: true }
    },
    timestamp: { type: Date, default: Date.now }
});

// Lightning-fast dashboard lookup queries
TaxLedgerSchema.index({ allianceTag: 1, timestamp: -1 });

module.exports = mongoose.model('TaxLedger', TaxLedgerSchema);


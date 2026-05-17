const mongoose = require('mongoose');

const EconomicAuditSchema = new mongoose.Schema({
    timestamp: {
        type: Date,
        default: () => {
            const d = new Date();
            d.setHours(0, 0, 0, 0);
            return d;
        },
        unique: true
    },
    totalGoldMinted: {
        type: Number,
        required: true,
        default: 0
    },
    totalGoldSunk: {
        type: Number,
        required: true,
        default: 0
    },
    netCurrencyVelocity: {
        type: Number,
        required: true,
        default: 0
    },
    activeGoldPoolSize: {
        type: Number,
        required: true,
        default: 0
    }
}, { timestamps: true });

module.exports = mongoose.model('EconomicAudit', EconomicAuditSchema);


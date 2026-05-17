const mongoose = require('mongoose');

const FraudAuditLogSchema = new mongoose.Schema({
    userId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true, 
        index: true 
    },
    flagType: { 
        type: String, 
        enum: ['RECEIPT_REPLAY', 'TELEMETRY_MISMATCH', 'GOLD_INJECTION_ATTEMPT'],
        required: true 
    },
    transactionDetails: { 
        transactionId: String, 
        packId: String, 
        reportedCostUSD: Number 
    },
    riskScore: { 
        type: Number, 
        min: 0, 
        max: 100, 
        default: 0 
    },
    actionTaken: { 
        type: String, 
        enum: ['LOGGED', 'QUARANTINED', 'PERMANENT_BAN'],
        default: 'LOGGED'
    },
    timestamp: { 
        type: Date, 
        default: Date.now,
        index: true 
    }
}, { timestamps: true });

module.exports = mongoose.model('FraudAuditLog', FraudAuditLogSchema);

const mongoose = require('mongoose');

const AllianceTreasurySchema = new mongoose.Schema({
    allianceTag: { type: String, required: true, unique: true, index: true },
    balance: {
        gold: { type: Number, default: 0 },
        iron: { type: Number, default: 0 },
        timber: { type: Number, default: 0 }
    },
    taxRate: { type: Number, default: 0.10, min: 0.00, max: 0.30 },
    dividendPayoutPercentage: { type: Number, default: 0.20, min: 0.00, max: 0.50 },
    lastPayoutTimestamp: { type: Date, default: null, index: true },
    activeFactionBuffs: {
        executionMorale: {
            isActive: { type: Boolean, default: false },
            activatedAt: { type: Date },
            expiresAt: { type: Date },
            targetVictimUsername: { type: String }
        }
    }
}, { timestamps: true });

AllianceTreasurySchema.index({ "activeFactionBuffs.executionMorale.expiresAt": 1, "activeFactionBuffs.executionMorale.isActive": 1 });

const TreasuryLedgerSchema = new mongoose.Schema({
    allianceTag: { type: String, required: true, index: true },
    type: { 
        type: String, 
        enum: ['TAX_DEPOSIT', 'OFFICER_WITHDRAWAL', 'UPGRADE_SPEND', 'AUTOMATED_DIVIDEND_DISTRIBUTION', 'EXECUTION_MORALE_ACTIVATED'], 
        required: true 
    },
    amount: {
        gold: { type: Number, default: 0 },
        iron: { type: Number, default: 0 },
        timber: { type: Number, default: 0 }
    },
    initiatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    timestamp: { type: Date, default: Date.now, index: true }
});

module.exports = {
    AllianceTreasury: mongoose.model('AllianceTreasury', AllianceTreasurySchema),
    TreasuryLedger: mongoose.model('TreasuryLedger', TreasuryLedgerSchema)
};


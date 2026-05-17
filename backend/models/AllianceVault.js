const mongoose = require('mongoose');

const TransactionSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    username: { type: String, required: true },
    action: { type: String, enum: ['DEPOSIT', 'WITHDRAW'], required: true },
    amount: {
        timber: { type: Number, default: 0 },
        gold: { type: Number, default: 0 },
        food: { type: Number, default: 0 }
    },
    timestamp: { type: Date, default: Date.now }
}, { _id: false });

const AllianceVaultSchema = new mongoose.Schema({
    allianceTag: { type: String, required: true, unique: true },
    allianceLevel: { type: Number, default: 1 },
    currentExperience: { type: Number, default: 0 },
    weeklyChallengePoints: { type: Number, default: 0 },
    maxMemberCapacity: { type: Number, default: 30 },
    storedResources: {
        timber: { type: Number, default: 0 },
        gold: { type: Number, default: 0 },
        food: { type: Number, default: 0 }
    },
    transactionHistory: [TransactionSchema],
    dailyLimits: {
        timber: { type: Number, default: 5000 },
        gold: { type: Number, default: 2000 },
        food: { type: Number, default: 5000 }
    }
}, { timestamps: true });

module.exports = mongoose.model('AllianceVault', AllianceVaultSchema);


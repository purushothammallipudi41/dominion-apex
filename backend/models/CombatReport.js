const mongoose = require('mongoose');

const TroopCountsSchema = new mongoose.Schema({
    infantry: { type: Number, default: 0 },
    cavalry: { type: Number, default: 0 },
    archers: { type: Number, default: 0 }
}, { _id: false });

const CombatReportSchema = new mongoose.Schema({
    rallyId: { type: mongoose.Schema.Types.ObjectId, ref: 'AllianceRally' },
    allianceTag: { type: String, required: true },
    targetCoordinates: {
        x: { type: Number, required: true },
        y: { type: Number, required: true }
    },
    result: { type: String, enum: ['VICTORY', 'DEFEAT'], required: true },
    attackerTotals: {
        initial: { type: TroopCountsSchema, required: true },
        remaining: { type: TroopCountsSchema, required: true },
        losses: { type: TroopCountsSchema, required: true }
    },
    defenderTotals: {
        initial: { type: TroopCountsSchema, required: true },
        remaining: { type: TroopCountsSchema, required: true },
        losses: { type: TroopCountsSchema, required: true }
    },
    playerContributions: [{
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
        username: { type: String },
        troopsSent: { type: TroopCountsSchema },
        troopsLost: { type: TroopCountsSchema },
        lootGained: {
            gold: { type: Number, default: 0 },
            iron: { type: Number, default: 0 }
        }
    }],
    roundHistory: [{
        roundNumber: { type: Number },
        attackerLosses: { type: TroopCountsSchema },
        defenderLosses: { type: TroopCountsSchema }
    }],
    timestamp: { type: Date, default: Date.now, index: true }
}, { timestamps: true });

module.exports = mongoose.model('CombatReport', CombatReportSchema);


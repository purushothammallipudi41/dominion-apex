const mongoose = require('mongoose');

const QUEST_CATALOG = [
    {
        questId: 'GRAND_SLAUGHTER',
        title: 'Grand Slaughter',
        description: 'Neutralize enemy forces in collective overworld battles.',
        metricType: 'KILLS',
        tiers: [1000, 5000, 15000],
        rewards: [
            { itemType: 'SPEEDUP_1H', quantity: 2 },
            { itemType: 'SPEEDUP_5M', quantity: 20 },
            { itemType: 'VIP_ACTIVATOR_1D', quantity: 1 }
        ]
    },
    {
        questId: 'ECONOMIC_EXPANSION',
        title: 'Economic Expansion',
        description: 'Spend resources on alliance technology and market commerce.',
        metricType: 'RESOURCES_SPENT',
        tiers: [100000, 500000, 2000000],
        rewards: [
            { itemType: 'SPEEDUP_5M', quantity: 10 },
            { itemType: 'TAX_EVASION_2H', quantity: 1 },
            { itemType: 'SPEEDUP_1H', quantity: 5 }
        ]
    },
    {
        questId: 'RALLY_SUPREMACY',
        title: 'Rally Supremacy',
        description: 'Organize and complete massive alliance rallies.',
        metricType: 'RALLIES_COMPLETED',
        tiers: [5, 20, 50],
        rewards: [
            { itemType: 'SPEEDUP_1H', quantity: 1 },
            { itemType: 'VIP_ACTIVATOR_1D', quantity: 1 },
            { itemType: 'SPEEDUP_1H', quantity: 10 }
        ]
    }
];

const AllianceQuestProgressSchema = new mongoose.Schema({
    allianceTag: { type: String, required: true, unique: true, index: true },
    activeQuests: [{
        questId: String,
        currentValue: { type: Number, default: 0 },
        claimedUsers: [{ 
            userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
            tierIndex: Number // Track which tier was claimed
        }]
    }],
    cycleExpiresAt: { type: Date, required: true, index: true }
});

const AllianceQuestProgress = mongoose.model('AllianceQuestProgress', AllianceQuestProgressSchema);

module.exports = { AllianceQuestProgress, QUEST_CATALOG };


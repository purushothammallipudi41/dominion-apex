const mongoose = require('mongoose');

// --- Static Tech Tree Metadata Configuration ---
const TECH_TREE_NODES = {
    'MILITARY_TACTICS': {
        techId: 'MILITARY_TACTICS',
        name: 'Advanced Military Tactics',
        maxLevel: 10,
        baseCost: { gold: 1000, iron: 500 },
        costMultiplierPerLevel: 1.8,
        modifiersPerLevel: { troopDamageMultiplier: 0.02 },
        prerequisites: []
    },
    'INFANTRY_ARMOUR': {
        techId: 'INFANTRY_ARMOUR',
        name: 'Gilded Infantry Armour',
        maxLevel: 5,
        baseCost: { gold: 2000, iron: 1500 },
        costMultiplierPerLevel: 2.2,
        modifiersPerLevel: { infantryDefenseMultiplier: 0.05 },
        prerequisites: ['MILITARY_TACTICS']
    },
    'CAVALRY_ENGINE': {
        techId: 'CAVALRY_ENGINE',
        name: 'Storm-Bred Cavalry Engines',
        maxLevel: 5,
        baseCost: { gold: 2500, iron: 1000 },
        costMultiplierPerLevel: 2.5,
        modifiersPerLevel: { cavalrySpeedMultiplier: 0.05 },
        prerequisites: ['MILITARY_TACTICS']
    },
    'ARCHER_RANGE': {
        techId: 'ARCHER_RANGE',
        name: 'Obsidian Bow Engineering',
        maxLevel: 5,
        baseCost: { gold: 1500, iron: 2000 },
        costMultiplierPerLevel: 2.1,
        modifiersPerLevel: { archerRangeMultiplier: 0.1 },
        prerequisites: ['MILITARY_TACTICS']
    },
    'ECONOMIC_INFRASTRUCTURE': {
        techId: 'ECONOMIC_INFRASTRUCTURE',
        name: 'Global Trade Infrastructure',
        maxLevel: 10,
        baseCost: { gold: 3000, iron: 2000 },
        costMultiplierPerLevel: 1.5,
        modifiersPerLevel: { goldTaxEfficiency: 0.01 },
        prerequisites: []
    }
};

const AllianceTechProgressSchema = new mongoose.Schema({
    allianceTag: { type: String, required: true, unique: true, index: true },
    upgrades: [{
        techId: { type: String, required: true },
        currentLevel: { type: Number, default: 0 }
    }]
}, { timestamps: true });

module.exports = {
    AllianceTechProgress: mongoose.model('AllianceTechProgress', AllianceTechProgressSchema),
    TECH_TREE_NODES
};


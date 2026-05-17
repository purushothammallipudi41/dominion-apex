const { AllianceTechProgress, TECH_TREE_NODES } = require('../models/AllianceTech');

async function getAllianceModifiers(allianceTag) {
    const modifiers = {
        troopDamageMultiplier: 1.0,
        infantryDefenseMultiplier: 1.0,
        cavalrySpeedMultiplier: 1.0,
        archerRangeMultiplier: 1.0,
        goldTaxEfficiency: 0.0 // Percentage reduction/boost
    };

    if (!allianceTag) return modifiers;

    const progress = await AllianceTechProgress.findOne({ allianceTag });
    if (!progress) return modifiers;

    progress.upgrades.forEach(upgrade => {
        const node = TECH_TREE_NODES[upgrade.techId];
        if (node && upgrade.currentLevel > 0) {
            Object.keys(node.modifiersPerLevel).forEach(key => {
                const boost = node.modifiersPerLevel[key] * upgrade.currentLevel;
                if (key.includes('Multiplier')) {
                    modifiers[key] += boost;
                } else {
                    modifiers[key] += boost;
                }
            });
        }
    });

    return modifiers;
}

module.exports = {
    getAllianceModifiers
};


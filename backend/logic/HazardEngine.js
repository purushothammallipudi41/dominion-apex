const MapHazard = require('../models/MapHazard');

// 3. ADAPTIVE PHYSICS PATHFINDING MODIFIERS
async function isTileBlockedByHazard(x, y) {
    const activeHazards = await MapHazard.find({ 
        status: 'ACTIVE', 
        type: { $in: ['WILDFIRE', 'VOLCANIC_CREEP'] } 
    });

    for (const h of activeHazards) {
        const dx = x - h.originX;
        const dy = y - h.originY;
        const distanceSq = dx * dx + dy * dy;
        if (distanceSq <= h.radius * h.radius) {
            return true; // Pathfinding should route around
        }
    }
    return false;
}

async function getHarvestingMultiplier(x, y) {
    const storm = await MapHazard.findOne({ 
        status: 'ACTIVE', 
        type: 'DUST_STORM' 
    });

    if (!storm) return 1.0;

    const dx = x - storm.originX;
    const dy = y - storm.originY;
    const distanceSq = dx * dx + dy * dy;
    if (distanceSq <= storm.radius * storm.radius) {
        return 0.5; // -50% collection speed multiplier
    }

    return 1.0;
}

module.exports = {
    isTileBlockedByHazard,
    getHarvestingMultiplier
};


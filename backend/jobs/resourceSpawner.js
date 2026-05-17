const cron = require('node-cron');
const ResourceNode = require('../models/ResourceNode');
const City = require('../models/City');

const TYPES = ['WOOD_GROVE', 'IRON_MINE', 'STONE_QUARRY', 'FARMLAND', 'GOLD_VEIN'];
const NODE_DENSITY_THRESHOLD = 500;
const MAP_SIZE = 1000;
const CAPITAL_CENTER = { x: 500, y: 500 };

// Capacity config per type & level (level 1-6)
const BASE_CAPACITY = {
    WOOD_GROVE:   20000,
    IRON_MINE:    15000,
    STONE_QUARRY: 18000,
    FARMLAND:     12000,
    GOLD_VEIN:     4000  // Small per node — extraction is slow
};
const CAPACITY_SCALE_PER_LEVEL = 1.5; // Each level multiplies capacity

function distanceToCapital(x, y) {
    return Math.hypot(x - CAPITAL_CENTER.x, y - CAPITAL_CENTER.y);
}

function assignLevel(x, y) {
    const dist = distanceToCapital(x, y);
    // Level 6 near capital (dist < 100), level 1 near edges (dist > 450)
    if (dist < 100) return 6;
    if (dist < 200) return 5;
    if (dist < 300) return 4;
    if (dist < 380) return 3;
    if (dist < 450) return 2;
    return 1;
}

async function spawnNodes() {
    try {
        const count = await ResourceNode.countDocuments({ remainingResources: { $gt: 0 } });
        if (count >= NODE_DENSITY_THRESHOLD) return;

        const deficit = NODE_DENSITY_THRESHOLD - count;
        const spawnCount = Math.ceil(deficit * 0.3);

        const cities = await City.find({}, 'x y').lean();
        const occupied = new Set(cities.map(c => `${Math.round(c.x)},${Math.round(c.y)}`));

        const nodes = [];
        let attempts = 0;
        while (nodes.length < spawnCount && attempts < spawnCount * 10) {
            attempts++;
            const x = Math.floor(Math.random() * MAP_SIZE);
            const y = Math.floor(Math.random() * MAP_SIZE);
            const key = `${x},${y}`;
            if (occupied.has(key)) continue;
            occupied.add(key);

            const type = TYPES[Math.floor(Math.random() * TYPES.length)];
            const level = assignLevel(x, y);
            const capacity = Math.floor(BASE_CAPACITY[type] * Math.pow(CAPACITY_SCALE_PER_LEVEL, level - 1));

            nodes.push({ type, level, coordinates: { x, y }, totalCapacity: capacity, remainingResources: capacity });
        }

        if (nodes.length > 0) {
            await ResourceNode.insertMany(nodes);
            console.log(`[ResourceSpawner] Spawned ${nodes.length} nodes. Total was: ${count}`);

            if (global.io) {
                const allNodes = await ResourceNode.find({ remainingResources: { $gt: 0 } }).lean();
                global.io.emit('resource_state_update', { nodes: allNodes });
            }
        }
    } catch (err) {
        console.error('[ResourceSpawner] Error:', err);
    }
}

cron.schedule('*/30 * * * *', spawnNodes);
spawnNodes(); // Seed on startup

console.log('[ResourceSpawner] Initialized: */30 * * * * (5-type + leveled)');

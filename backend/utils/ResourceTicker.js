/**
 * ResourceTicker — 1Hz centralized harvesting engine
 * Supports 5-tier economy with gold-specific velocity dampening.
 */
const mongoose = require('mongoose');
const ResourceNode = require('../models/ResourceNode');
const City = require('../models/City');
const { calculateEffectiveHarvestRate } = require('./HarvestEngine');

const HARVEST_INTERVAL_MS = 1000;

// Node type -> city resource key mapping
const TYPE_TO_RES_KEY = {
    WOOD_GROVE:   'wood',
    IRON_MINE:    'iron',
    STONE_QUARRY: 'stone',
    FARMLAND:     'food',
    GOLD_VEIN:    'gold'
};

// Gold Vein: level 6 base = 4000 / (3 * 3600) ≈ 0.370/s
// Levels 1-5 scale down proportionally
function getGoldVelocityCap(nodeLevel, totalCapacity) {
    // Full depletion in 3h at any level: capacity / (3 * 3600)
    return totalCapacity / (3 * 3600);
}

async function processTick(io) {
    try {
        const activeNodes = await ResourceNode.find({
            'assignedGatherers.0': { $exists: true },
            remainingResources: { $gt: 0 }
        }).lean();

        for (const node of activeNodes) {
            for (const gatherer of node.assignedGatherers) {
                const session = await mongoose.startSession();
                session.startTransaction();
                try {
                    const city = await City.findOne({ userId: gatherer.userId }).session(session);
                    if (!city) { await session.abortTransaction(); continue; }

                    // 1. Warehouse full check
                    if (city.isWarehouseFull()) {
                        await ResourceNode.updateOne(
                            { _id: node._id },
                            { $pull: { assignedGatherers: { userId: gatherer.userId } } },
                            { session }
                        );
                        // Silent mail via AlertManager if available
                        try {
                            const { sendInGameMail } = require('./AlertManager');
                            if (typeof sendInGameMail === 'function') {
                                await sendInGameMail(gatherer.userId, 'SYSTEM',
                                    'Harvesting Interrupted',
                                    'Your city warehouse has reached maximum storage capacity. Troops have returned home.',
                                    io
                                );
                            }
                        } catch (_) {}
                        await session.commitTransaction();
                        continue;
                    }

                    // 2. Calculate rate
                    const User = require('../models/User');
                    const user = await User.findById(gatherer.userId).lean();
                    let rate = await calculateEffectiveHarvestRate(gatherer.userId, node, user);

                    // 3. Gold-specific velocity dampener
                    if (node.type === 'GOLD_VEIN') {
                        const velocityCap = getGoldVelocityCap(node.level || 1, node.totalCapacity || 4000);
                        rate = Math.min(rate, velocityCap);
                    }

                    const harvest = Math.min(rate, node.remainingResources);
                    if (harvest <= 0) { await session.abortTransaction(); continue; }

                    // 4. Capacity guard — only harvest what fits
                    const resKey = TYPE_TO_RES_KEY[node.type] || 'wood';
                    const currentTotal = Object.values(city.resources).reduce((s, v) => s + (v || 0), 0);
                    const spaceLeft = city.maxCapacity - currentTotal;
                    const actualHarvest = Math.min(harvest, spaceLeft);

                    if (actualHarvest <= 0) { await session.abortTransaction(); continue; }

                    // 5. Atomic write
                    await ResourceNode.updateOne(
                        { _id: node._id },
                        { $inc: { remainingResources: -actualHarvest } },
                        { session }
                    );
                    await City.updateOne(
                        { userId: gatherer.userId },
                        { $inc: { [`resources.${resKey}`]: actualHarvest } },
                        { session }
                    );

                    await session.commitTransaction();

                    // 6. REAL-TIME HUD BROADCAST
                    if (io) {
                        const updatedCity = await City.findOne({ userId: gatherer.userId }).lean();
                        if (updatedCity) {
                            io.to(`user_${gatherer.userId}`).emit('resource_update', {
                                resources: updatedCity.resources
                            });
                        }
                    }

                    // BATTLE PASS HOOK: Track Iron Harvesting
                    if (resKey === 'iron') {
                        try {
                            const { incrementTaskProgress } = require('./BattlePassTracker');
                            await incrementTaskProgress(gatherer.userId, 'HARVEST_IRON', actualHarvest);
                        } catch (_) {}
                    }

                    // Broadcast node update
                    if (io) io.emit('node_resource_update', {
                        nodeId: node._id,
                        remainingResources: node.remainingResources - actualHarvest
                    });

                } catch (err) {
                    await session.abortTransaction();
                } finally {
                    session.endSession();
                }
            }
        }

        // Prune depleted nodes
        const depleted = await ResourceNode.find({ remainingResources: { $lte: 0 } }, '_id').lean();
        if (depleted.length > 0) {
            const ids = depleted.map(d => d._id);
            await ResourceNode.deleteMany({ _id: { $in: ids } });
            if (io) ids.forEach(id => io.emit('resource_depleted', { nodeId: id }));
        }

    } catch (err) {
        console.error('[ResourceTicker] Error:', err.message);
    }
}

function startResourceTicker(io) {
    setInterval(() => processTick(io), HARVEST_INTERVAL_MS);
    console.log('[ResourceTicker] 1Hz harvest engine started (5-tier + gold dampener).');
}

module.exports = { startResourceTicker, getGoldVelocityCap };

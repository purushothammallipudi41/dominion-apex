const User = require('../models/User');
const ResourceNode = require('../models/ResourceNode');
const SecurityAudit = require('../models/SecurityAudit');
const { getOwnerAt } = require('./InfluenceEngine');

const BASE_HARVEST_RATE = 1.0;
const TERRITORY_BONUS = 1.25; // +25%
const HOSTILE_PENALTY = 0.85; // -15%

async function calculateEffectiveHarvestRate(userId, nodeId) {
    try {
        const user = await User.findById(userId);
        const node = await ResourceNode.findById(nodeId);
        if (!user || !node) return 0;

        let rate = BASE_HARVEST_RATE;
        
        // Influence Check
        const territoryOwner = getOwnerAt(node.coordinates.x, node.coordinates.y);
        
        if (territoryOwner === user.allianceTag) {
            rate *= TERRITORY_BONUS;
        } else if (territoryOwner && territoryOwner !== user.allianceTag) {
            rate *= HOSTILE_PENALTY;
        }

        // VIP Modifier Injection
        const { getPlayerVipModifiers } = require('./VipModifiers');
        const vipMods = await getPlayerVipModifiers(userId);
        rate *= vipMods.gathering;

        return rate;
    } catch (err) {
        console.error('[Harvest] Rate calculation error:', err);
        return 0;
    }
}

async function validateHarvestTransaction(userId, nodeId, clientReportedAmount) {
    try {
        const serverCalculatedRate = await calculateEffectiveHarvestRate(userId, nodeId);
        // Assuming 1 tick (1s) harvest for validation
        const expectedAmount = serverCalculatedRate; 
        
        const safetyThreshold = expectedAmount * 0.01; // 1% variance allowed for network jitter
        
        if (clientReportedAmount > (expectedAmount + safetyThreshold)) {
            console.error(`[SECURITY] Harvest Speed-Hack Detected! User: ${userId}, Client: ${clientReportedAmount}, Expected: ${expectedAmount}`);
            
            await SecurityAudit.create({
                userId,
                exploitType: 'HARVEST_SPEED_HACK',
                packetPayload: { nodeId, clientReportedAmount, expectedAmount },
                severity: 'CRITICAL'
            });

            // Forced Disconnect
            if (global.onlinePlayers && global.io) {
                const socketId = global.onlinePlayers.get(userId.toString());
                if (socketId) {
                    const socket = global.io.sockets.sockets.get(socketId);
                    if (socket) socket.disconnect(true);
                }
            }

            return false;
        }

        return true;
    } catch (err) {
        return false;
    }
}

module.exports = {
    calculateEffectiveHarvestRate,
    validateHarvestTransaction
};


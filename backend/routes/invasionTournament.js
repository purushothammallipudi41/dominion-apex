const express = require('express');
const router = express.Router();
const FrontierInvasion = require('../models/FrontierInvasion');

let tournamentCache = {
    data: null,
    expiresAt: 0
};

/**
 * GET /api/invasion/tournament-summary
 * Aggregates cross-server war points and alliance rankings.
 */
router.get('/tournament-summary', async (req, res) => {
    try {
        const now = Date.now();
        if (tournamentCache.data && now < tournamentCache.expiresAt) {
            return res.json(tournamentCache.data);
        }

        const currentInvasion = await FrontierInvasion.findOne({ 
            status: { $in: ['WAR_ACTIVE', 'MAINTENANCE_SYNC'] } 
        }).lean();

        if (!currentInvasion) {
            return res.status(404).json({ msg: 'No active invasion tournament found' });
        }

        // 1. Sort Alliance Rankings
        const sortedAlliances = [...currentInvasion.allianceScores].sort((a, b) => b.warPoints - a.warPoints);

        // 2. Aggregate Server Totals (Server vs Server)
        const serverTotals = currentInvasion.allianceScores.reduce((acc, curr) => {
            if (!acc[curr.serverOriginId]) acc[curr.serverOriginId] = 0;
            acc[curr.serverOriginId] += curr.warPoints;
            return acc;
        }, {});

        const summary = {
            eventId: currentInvasion._id,
            status: currentInvasion.status,
            endsAt: currentInvasion.endsAt,
            homeServerId: currentInvasion.homeServerId,
            targetServerId: currentInvasion.targetServerId,
            serverTotals,
            rankings: sortedAlliances.map((a, i) => ({
                rank: i + 1,
                allianceTag: a.allianceTag,
                serverOriginId: a.serverOriginId,
                warPoints: a.warPoints
            }))
        };

        // Cache for 15 seconds
        tournamentCache = {
            data: summary,
            expiresAt: now + 15000
        };

        res.json(summary);
    } catch (err) {
        console.error('[Tournament API] Error:', err);
        res.status(500).json({ msg: 'Server error during aggregation' });
    }
});

module.exports = router;

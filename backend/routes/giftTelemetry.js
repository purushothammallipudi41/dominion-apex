const express = require('express');
const router = express.Router();
const AllianceGiftTelemetry = require('../models/AllianceGiftTelemetry');
const { User } = require('../models/User');

// 60-second memory cache for dashboard telemetry
let telemetryCache = {
    data: null,
    allianceTag: null,
    expiry: 0
};

/**
 * GET /api/alliance/gift-telemetry
 * Returns aggregated gift-drop metrics for the alliance.
 * Restricted to Rank 4+ officers.
 */
router.get('/', async (req, res) => {
    try {
        const userId = req.headers['x-user-id'];
        const user = await User.findById(userId).select('allianceTag allianceRole');

        if (!user || !user.allianceTag || user.allianceTag === 'NONE') {
            return res.status(403).json({ msg: 'You are not in an alliance.' });
        }

        // Rank Check (Assuming Rank 4+ for officers, Rank 5 for Leader)
        // In this implementation, let's use explicit strings if roles are defined that way,
        // or numerical values if we have them. Assuming 'LEADER' or 'OFFICER'.
        const isOfficer = user.allianceRole === 'LEADER' || user.allianceRole === 'OFFICER';
        if (!isOfficer) {
            return res.status(403).json({ msg: 'Officer rank (4+) required to view telemetry.' });
        }

        const now = Date.now();
        if (telemetryCache.data && telemetryCache.allianceTag === user.allianceTag && now < telemetryCache.expiry) {
            return res.json(telemetryCache.data);
        }

        const currentSeason = `SEASON_${new Date().getFullYear()}_${(new Date().getMonth() + 1).toString().padStart(2, '0')}`;
        
        const telemetry = await AllianceGiftTelemetry.findOne({
            allianceTag: user.allianceTag,
            seasonId: currentSeason
        });

        if (!telemetry) {
            return res.json({ msg: 'No telemetry recorded for the current season.', empty: true });
        }

        // Sort member contributions by points descending before returning
        telemetry.memberContributions.sort((a, b) => b.cumulativePoints - a.cumulativePoints);

        // Update Cache
        telemetryCache = {
            data: telemetry,
            allianceTag: user.allianceTag,
            expiry: now + 60000 // 60s
        };

        res.json(telemetry);
    } catch (err) {
        console.error('[Gift Telemetry] Fetch Error:', err);
        res.status(500).json({ msg: 'Analytics engine failure.' });
    }
});

module.exports = router;

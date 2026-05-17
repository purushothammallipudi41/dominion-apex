const express = require('express');
const router = express.Router();
const BountyHunterStats = require('../models/BountyHunterStats');

/**
 * Bounty Hunter Leaderboard API
 * Returns the top-ranked mercenaries with memory-cached analytics.
 */

let leaderboardCache = null;
let lastCacheUpdate = 0;
const CACHE_TTL = 30000; // 30-second server memory cache

// @route   GET /api/bounty/leaderboard
// @desc    Retrieve top 20 bounty hunters ranked by total points
router.get('/leaderboard', async (req, res) => {
    try {
        const now = Date.now();
        
        // Return cached payload if within TTL window
        if (leaderboardCache && (now - lastCacheUpdate < CACHE_TTL)) {
            return res.json(leaderboardCache);
        }

        const hunters = await BountyHunterStats.find({})
            .sort({ totalBountyPoints: -1, contractsClaimedCount: -1 })
            .limit(20)
            .lean();

        // Refresh cache
        leaderboardCache = hunters;
        lastCacheUpdate = now;

        res.json(hunters);
    } catch (err) {
        console.error('[Bounty Leaderboard API] Error:', err);
        res.status(500).send('Server Error');
    }
});

module.exports = router;

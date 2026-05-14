const express = require('express');
const router = express.Router();
const WorldLog = require('../models/WorldLog');

// 3. SEARCHABLE CHRONICLE API
// @route   GET /api/chronicle/feed
// @desc    Get paginated world logs with filters
router.get('/feed', async (req, res) => {
    try {
        const { limit = 50, skip = 0, allianceTag, type } = req.query;
        
        const filter = {};
        if (type) filter.type = type;
        if (allianceTag) {
            filter.$or = [
                { attackerAlliance: allianceTag },
                { defenderAlliance: allianceTag }
            ];
        }

        const logs = await WorldLog.find(filter)
            .sort({ timestamp: -1 })
            .limit(parseInt(limit))
            .skip(parseInt(skip));

        res.json(logs);
    } catch (err) {
        console.error('[Chronicle API] Fetch Error:', err);
        res.status(500).send('Server error');
    }
});

module.exports = router;
创新

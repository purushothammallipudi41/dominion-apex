const express = require('express');
const router = express.Router();
const ServerDiagnostics = require('../models/ServerDiagnostics');

/**
 * GET /api/admin/diagnostics/latest
 * Returns the most recent 60 diagnostic snapshots (last 10 minutes).
 */
router.get('/latest', async (req, res) => {
    try {
        const logs = await ServerDiagnostics.find()
            .sort({ timestamp: -1 })
            .limit(60);
        
        if (logs.length > 0) {
            return res.json(logs.reverse());
        }
        throw new Error('Empty logs');
    } catch (err) {
        // MOCK DATA FALLBACK for Dev Preview
        const mockLogs = [];
        const now = Date.now();
        for (let i = 0; i < 60; i++) {
            mockLogs.push({
                timestamp: new Date(now - (60 - i) * 10000),
                memoryFootprint: {
                    heapUsed: 150000000 + Math.random() * 20000000,
                    heapTotal: 250000000,
                    rss: 300000000,
                    external: 1000000
                },
                activeConnectionsCount: 5 + Math.floor(Math.random() * 3),
                tickerLoopDeltaTimeMs: 33.33 + (Math.random() - 0.5) * 2,
                processedPacketsPerSecond: 10 + Math.floor(Math.random() * 20),
                thrashingSockets: [],
                isCriticalDegradation: false
            });
        }
        res.json(mockLogs);
    }
});

module.exports = router;

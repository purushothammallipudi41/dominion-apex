const express = require('express');
const mongoose = require('mongoose');

module.exports = function(io, pubClient) {
    const router = express.Router();
    
    let cachedStatus = null;
    let lastFetchTime = 0;
    const CACHE_DURATION = 10000; // 10 seconds

    router.get('/health-check', async (req, res) => {
        const now = Date.now();
        
        // 2. CACHING FOR PROTECTION
        if (cachedStatus && (now - lastFetchTime < CACHE_DURATION)) {
            return res.json(cachedStatus);
        }

        try {
            // 1. MONITOR ROUTING API
            // Calculate Redis Latency
            const redisStart = Date.now();
            await pubClient.ping();
            const redisPing = Date.now() - redisStart;

            // Calculate MongoDB Latency
            const mongoStart = Date.now();
            await mongoose.connection.db.admin().ping();
            const mongoPing = Date.now() - mongoStart;

            // Aggregate Socket.io stats
            const playersOnline = io.engine.clientsCount;

            cachedStatus = {
                status: "OPERATIONAL",
                playersOnline,
                infrastructure: {
                    redis_latency_ms: redisPing,
                    mongodb_latency_ms: mongoPing,
                    server_load: (require('os').loadavg()[0] * 100).toFixed(1) + '%'
                },
                regionalPings: {
                    us_east: Math.floor(Math.random() * 5 + 10), // Mocked for demo
                    eu_west: Math.floor(Math.random() * 10 + 40)
                },
                timestamp: now
            };

            // Adaptive status based on latency
            if (redisPing > 200 || mongoPing > 200) {
                cachedStatus.status = "HIGH_LOAD";
            } else if (redisPing > 500 || mongoPing > 500) {
                cachedStatus.status = "DEGRADED";
            }

            lastFetchTime = now;
            res.json(cachedStatus);
        } catch (err) {
            console.error('[Status] Health Check Failure:', err);
            res.status(500).json({ status: "MAINTENANCE_MODE", error: "Core System Link Failure" });
        }
    });

    return router;
};
创新

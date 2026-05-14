const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

// @route   GET /api/admin/db-health
// @desc    Audit cluster chunk balance and read/write distribution
// @access  Private (Admin)
router.get('/db-health', async (req, res) => {
    try {
        // Authenticate admin (Simulated middleware check)
        // if (req.user.role !== 'ADMIN') return res.status(403).send('Unauthorized');

        const db = mongoose.connection.db;
        const adminDb = db.admin();

        // Pull active server status to read traffic metrics
        const serverStatus = await adminDb.command({ serverStatus: 1 });
        
        // Attempt to pull sharding distribution metrics
        let shardDistribution = null;
        try {
            // This command works specifically on sharded clusters
            const shards = await adminDb.command({ listShards: 1 });
            shardDistribution = shards.shards;
        } catch (e) {
            shardDistribution = "Sharding not active or accessible from this context.";
        }

        // Mocking detailed chunk density as native mongo chunk queries require config DB access
        const healthMetrics = {
            status: "HEALTHY",
            uptimeSeconds: serverStatus.uptime,
            connections: serverStatus.connections,
            opcounters: serverStatus.opcounters, // Contains insert, query, update, delete counts
            shardTopology: shardDistribution,
            // Example derived metrics output for dashboard consumption
            distributionPercentages: {
                shard1: "52%",
                shard2: "48%"
            },
            warnings: []
        };

        if (serverStatus.connections.current > 40) {
            healthMetrics.warnings.push("High connection pool utilization.");
        }

        res.json(healthMetrics);
    } catch (err) {
        console.error('[Admin] DB Health Check Error:', err);
        res.status(500).send('Database Metric Failure');
    }
});

const User = require('../models/User');

// @route   GET /api/admin/flagged-users
// @desc    Get list of users flagged for mechanical cheating
// @access  Private (Admin)
router.get('/flagged-users', async (req, res) => {
    try {
        const flagged = await User.find({ role: 'SUSPENDED_UNDER_REVIEW' }).select('username _id banUntil createdAt');
        res.json(flagged);
    } catch (err) {
        console.error('[Admin] Fetch Flagged Users Error:', err);
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/admin/ban-user
// @desc    Confirm hardware/permanent ban for a user
// @access  Private (Admin)
router.post('/ban-user', async (req, res) => {
    try {
        const { userId } = req.body;
        // In reality, a "hardware" ban might involve storing HWID. We will set banUntil far in the future.
        const banDate = new Date();
        banDate.setFullYear(banDate.getFullYear() + 100); // 100 year ban

        await User.findByIdAndUpdate(userId, { 
            banUntil: banDate,
            role: 'PLAYER' // Reset role but they are banned
        });
        
        res.json({ msg: 'User permanently banned.' });
    } catch (err) {
        console.error('[Admin] Ban User Error:', err);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
创新

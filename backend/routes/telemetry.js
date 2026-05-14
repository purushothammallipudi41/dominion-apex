const express = require('express');
const router = express.Router();
const TelemetryLog = require('../models/TelemetryLog');

// @route   POST /api/telemetry/report
// @desc    Receive telemetry metrics or error reports from client/server
router.post('/report', async (req, res) => {
    try {
        const log = new TelemetryLog(req.body);
        await log.save();
        res.sendStatus(204);
    } catch (err) {
        console.error('[Telemetry] Failed to save log:', err);
        res.status(500).send('Server error');
    }
});

// Helper: Async Server Logging
router.logServerEvent = async (type, message, details = {}) => {
    try {
        const log = new TelemetryLog({
            source: 'SERVER',
            type,
            message,
            ...details
        });
        await log.save();
    } catch (err) {
        console.error('[Telemetry] Critical logging failure:', err);
    }
};

module.exports = router;

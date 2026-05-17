const express = require('express');
const router = express.Router();
const FraudAuditLog = require('../models/FraudAuditLog');
const { User } = require('../models/User');

/**
 * GET /api/admin/fraud/logs
 * Returns the latest 50 security and fraud anomalies.
 */
router.get('/logs', async (req, res) => {
    try {
        const logs = await FraudAuditLog.find()
            .populate('userId', 'username status')
            .sort({ timestamp: -1 })
            .limit(50);
        res.json(logs);
    } catch (err) {
        res.status(500).json({ msg: 'Failed to fetch fraud logs.' });
    }
});

/**
 * POST /api/admin/fraud/resolve
 * Manually resolve a flag or override a ban.
 */
router.post('/resolve', async (req, res) => {
    try {
        const { userId, action } = req.body;
        if (action === 'UNBAN') {
            await User.findByIdAndUpdate(userId, { status: 'ACTIVE' });
        } else if (action === 'BAN') {
            await User.findByIdAndUpdate(userId, { status: 'BANNED' });
        }
        res.json({ success: true });
    } catch (err) {
        res.status(400).json({ msg: 'Resolution failed.' });
    }
});

module.exports = router;

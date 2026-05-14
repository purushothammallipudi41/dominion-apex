const express = require('express');
const router = express.Router();
const PlayerReport = require('../models/PlayerReport');

// 4. INCIDENT REPORT API
// @route   POST /api/reports/submit
// @desc    Submit a player report
router.post('/submit', async (req, res) => {
    const { reporterId, offenderId, chatSnippet } = req.body;
    try {
        const report = new PlayerReport({
            reporterId,
            offenderId,
            chatSnippet
        });
        await report.save();
        res.json({ success: true, msg: 'Report submitted for review.' });
    } catch (err) {
        console.error('[Report API] Submission Error:', err);
        res.status(500).send('Server error');
    }
});

module.exports = router;
创新

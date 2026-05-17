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

// @route   GET /api/reports/battle/:id
// @desc    Get detailed combat report
router.get('/battle/:id', async (req, res) => {
    const CombatReport = require('../models/CombatReport');
    try {
        const report = await CombatReport.findById(req.params.id);
        if (!report) return res.status(404).json({ msg: 'Report not found' });
        res.json(report);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

module.exports = router;


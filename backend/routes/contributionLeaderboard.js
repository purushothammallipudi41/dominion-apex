const express = require('express');
const router = express.Router();
const { AllianceContributionSummary } = require('../models/AllianceContribution');
const User = require('../models/User');

// @route   GET /api/alliance/contribution-leaderboard
router.get('/contribution-leaderboard', async (req, res) => {
    const { allianceTag, userId } = req.query;
    try {
        const user = await User.findById(userId);
        if (!user || user.allianceTag !== allianceTag) {
            return res.status(403).json({ msg: 'Unauthorized.' });
        }

        const leaderboard = await AllianceContributionSummary.find({ allianceTag })
            .sort({ pointsThisWeek: -1 })
            .limit(50);

        res.json(leaderboard);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

module.exports = router;


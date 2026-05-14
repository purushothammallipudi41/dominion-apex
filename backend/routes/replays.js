const express = require('express');
const router = express.Router();
const MatchReplay = require('../models/MatchReplay');

// @route   GET /api/replays/:matchId
// @desc    Get match replay data by matchId
router.get('/:matchId', async (req, res) => {
    try {
        const replay = await MatchReplay.findOne({ matchId: req.params.matchId });
        if (!replay) {
            return res.status(404).json({ msg: 'Replay not found' });
        }
        res.json(replay);
    } catch (err) {
        console.error('[Replay] Error fetching replay:', err.message);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
创新

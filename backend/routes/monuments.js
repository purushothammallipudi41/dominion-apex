const express = require('express');
const router = express.Router();
const User = require('../models/User');
const MapMonument = require('../models/MapMonument');

// 2. ISOLATED CREATION PLACEMENT API
router.post('/place-monument', async (req, res) => {
    const { userId, x, y, inscriptionText, tier, participants } = req.body;

    try {
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ msg: 'User not found' });

        // A. Validate leader credentials
        if (user.allianceRole !== 'LEADER') {
            return res.status(403).json({ msg: 'Only Alliance Leaders can place monuments.' });
        }

        // B. Check victory tokens
        if (user.victoryTokens < 1) {
            return res.status(403).json({ msg: 'No Tournament Victory Tokens available.' });
        }

        // C. Deduct token and create monument
        user.victoryTokens -= 1;
        await user.save();

        const monumentId = `MONUMENT_SEC_${x}_${y}`;
        const newMonument = new MapMonument({
            monumentId,
            allianceTag: user.allianceTag,
            creatorUsername: user.username,
            coordinates: { x, y },
            inscriptionText,
            monumentTier: tier || 1,
            participants: participants || []
        });

        await newMonument.save();

        // Broadcast to world (handled by periodic sync or immediate trigger)
        const io = req.app.get('io');
        if (io) {
            io.emit('new_monument_placed', newMonument);
        }

        res.json({ success: true, monument: newMonument });
    } catch (err) {
        console.error('[Monument] Placement error:', err);
        res.status(500).send('Server Error');
    }
});

// @route   GET /api/monuments/active
router.get('/active', async (req, res) => {
    try {
        const monuments = await MapMonument.find().sort({ createdAt: -1 });
        res.json(monuments);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

module.exports = router;


const express = require('express');
const router = express.Router();
const User = require('../models/User');

// 4. RATING RATIO PERSISTENCE
// @route   POST /api/user/rate-logged
// @desc    Suppress review prompts for this user permanently
router.post('/rate-logged', async (req, res) => {
    const { userId } = req.body;
    try {
        await User.findByIdAndUpdate(userId, { reviewLogged: true });
        res.json({ success: true, msg: 'Review prompt suppressed' });
    } catch (err) {
        res.status(500).json({ success: false });
    }
});

module.exports = router;
创新

const express = require('express');
const router = express.Router();
const User = require('../models/User');

// @route   POST /api/notifications/subscribe
// @desc    Save browser push subscription
router.post('/subscribe', async (req, res) => {
    const { userId, subscription } = req.body;
    try {
        await User.findByIdAndUpdate(userId, { pushSubscription: subscription });
        res.json({ success: true, msg: 'Notifications enabled' });
    } catch (err) {
        console.error('[Notification API] Subscription Error:', err);
        res.status(500).send('Server error');
    }
});

module.exports = router;


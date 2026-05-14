const express = require('express');
const router = express.Router();
const webpush = require('web-push');
const User = require('../models/User');

// VAPID keys should be generated once and stored in .env
// For this session, we generate them dynamically if not present
const vapidKeys = webpush.generateVAPIDKeys();

webpush.setVapidDetails(
  'mailto:commander@dominion-apex.com',
  process.env.PUBLIC_VAPID_KEY || vapidKeys.publicKey,
  process.env.PRIVATE_VAPID_KEY || vapidKeys.privateKey
);

// @route   GET /api/notifications/key
// @desc    Get public VAPID key
router.get('/key', (req, res) => {
  res.json({ publicKey: process.env.PUBLIC_VAPID_KEY || vapidKeys.publicKey });
});

// @route   POST /api/notifications/subscribe
// @desc    Store browser push subscription
router.post('/subscribe', async (req, res) => {
  const { userId, subscription } = req.body;

  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    user.pushSubscription = JSON.stringify(subscription);
    await user.save();
    res.status(201).json({ msg: 'Subscription saved' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// Helper: Send Raid Alert
router.sendRaidAlert = async (userId, attackerName) => {
    try {
        const user = await User.findById(userId);
        if (!user || !user.pushSubscription) return;

        const subscription = JSON.parse(user.pushSubscription);
        const payload = JSON.stringify({
            title: '🚨 CITY UNDER ATTACK!',
            body: `⚠️ Your city is under siege by ${attackerName}! Deploy defenses immediately!`
        });

        await webpush.sendNotification(subscription, payload);
        console.log(`[Notification] Raid alert sent to User ${userId}`);
    } catch (err) {
        console.error('[Notification] Error sending push:', err);
    }
};

module.exports = router;

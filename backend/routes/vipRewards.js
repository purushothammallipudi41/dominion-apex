const express = require('express');
const router = express.Router();
const User = require('../models/User');
const mongoose = require('mongoose');

const VIP_THRESHOLDS = {
    1: 1000,
    2: 2500,
    3: 5000,
    4: 10000,
    5: 25000
};

// @route   POST /api/vip/claim-daily
router.post('/claim-daily', async (req, res) => {
    const { userId } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const user = await User.findById(userId).session(session);
        if (!user) {
            await session.abortTransaction();
            return res.status(404).json({ msg: 'User not found' });
        }

        if (user.vipTier.claimedToday) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Daily reward already claimed.' });
        }

        const pointsToAward = Math.min(user.vipTier.loginStreakCount, 7) * 50;
        user.vipTier.points += pointsToAward;
        user.vipTier.claimedToday = true;

        // Level Up Logic
        let currentLevel = user.vipTier.level;
        const nextThreshold = VIP_THRESHOLDS[currentLevel + 1];
        
        if (nextThreshold && user.vipTier.points >= nextThreshold) {
            user.vipTier.level += 1;
            // Level up bonus: 24h extension
            const currentExpiry = user.vipTier.activeUntil ? new Date(user.vipTier.activeUntil) : new Date();
            user.vipTier.activeUntil = new Date(Math.max(Date.now(), currentExpiry.getTime()) + 24 * 60 * 60 * 1000);
        }

        await user.save({ session });

        // Logic for In-Game Mail (Mocking for now or using existing mailbox model if found)
        // Assume we have a function sendInGameMail(userId, subject, body)
        
        await session.commitTransaction();
        res.json({ 
            success: true, 
            pointsAwarded: pointsToAward, 
            currentPoints: user.vipTier.points,
            level: user.vipTier.level,
            streak: user.vipTier.loginStreakCount
        });
    } catch (err) {
        await session.abortTransaction();
        res.status(500).send('Server Error');
    } finally {
        session.endSession();
    }
});

module.exports = router;


const express = require('express');
const router = express.Router();
const { User, AVATAR_CATALOG } = require('../models/User');
const mongoose = require('mongoose');

// @route   GET /api/avatar/catalog
// @desc    Get all available avatars and the user's unlocked list
router.get('/catalog', async (req, res) => {
    const { userId } = req.query;
    try {
        const user = await User.findById(userId).select('unlockedAvatarIds currentAvatarId');
        if (!user) return res.status(404).json({ msg: 'User not found' });

        res.json({
            catalog: AVATAR_CATALOG,
            unlocked: user.unlockedAvatarIds,
            current: user.currentAvatarId
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/avatar/select
// @desc    Select an avatar (purchase if locked)
router.post('/select', async (req, res) => {
    const { userId, avatarId } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const user = await User.findById(userId).session(session);
        if (!user) throw new Error('User not found');

        const avatar = AVATAR_CATALOG.find(a => a.avatarId === avatarId);
        if (!avatar) throw new Error('Invalid Avatar ID');

        const isUnlocked = user.unlockedAvatarIds.includes(avatarId);

        if (!isUnlocked) {
            // Purchase logic
            if (user.premiumCurrency.goldCoins < avatar.cost) {
                throw new Error('Insufficient Gold Coins');
            }
            user.premiumCurrency.goldCoins -= avatar.cost;
            user.unlockedAvatarIds.push(avatarId);
        }

        user.currentAvatarId = avatarId;
        await user.save({ session });

        await session.commitTransaction();
        session.endSession();

        const io = req.app.get('io');
        io.emit('user_avatar_changed', { 
            userId: user._id, 
            avatarId, 
            assetUrl: avatar.assetUrl 
        });

        res.json({ 
            success: true, 
            currentAvatarId: avatarId, 
            assetUrl: avatar.assetUrl,
            goldCoins: user.premiumCurrency.goldCoins
        });
    } catch (err) {
        await session.abortTransaction();
        session.endSession();
        res.status(400).json({ msg: err.message });
    }
});

module.exports = router;

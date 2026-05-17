const express = require('express');
const router = express.Router();
const { UserBattlePass, BATTLE_PASS_REWARDS } = require('../models/BattlePass');
const User = require('../models/User');
const mongoose = require('mongoose');

/**
 * Battle Pass Management API
 * Handles level progression tracking, premium unlocks, and reward claims.
 */

// @route   GET /api/battlepass/profile
// @desc    Get user battle pass status
router.get('/profile', async (req, res) => {
    try {
        let bp = await UserBattlePass.findOne({ userId: req.query.userId });
        if (!bp) {
            // Initialize if missing
            bp = await UserBattlePass.create({ userId: req.query.userId });
        }
        res.json({ bp, rewards: BATTLE_PASS_REWARDS });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/battlepass/unlock-premium
// @desc    Unlock premium track (Cost: 1,000 Gold Coins)
router.post('/unlock-premium', async (req, res) => {
    const { userId } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const user = await User.findById(userId).session(session);
        const bp = await UserBattlePass.findOne({ userId }).session(session);
        
        if (!bp) return res.status(404).json({ msg: 'Battle Pass profile not found' });
        if (bp.isPremiumUnlocked) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Premium already unlocked' });
        }

        if (user.premiumCurrency.goldCoins < 1000) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Insufficient Gold Coins' });
        }

        user.premiumCurrency.goldCoins -= 1000;
        bp.isPremiumUnlocked = true;

        await user.save({ session });
        await bp.save({ session });
        
        await session.commitTransaction();
        res.json({ success: true, goldCoins: user.premiumCurrency.goldCoins });
    } catch (err) {
        await session.abortTransaction();
        console.error('[BattlePass API] Unlock Error:', err);
        res.status(500).send('Server Error');
    } finally {
        session.endSession();
    }
});

// @route   POST /api/battlepass/claim-level
// @desc    Claim level rewards for Free or Premium tracks
router.post('/claim-level', async (req, res) => {
    const { userId, level, trackType } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const bp = await UserBattlePass.findOne({ userId }).session(session);
        const user = await User.findById(userId).session(session);

        if (!bp || !user) return res.status(404).json({ msg: 'Profile not found' });

        if (bp.currentLevel < level) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Level not reached yet' });
        }

        const claimArray = trackType === 'FREE' ? bp.claimedFreeLevels : bp.claimedPremiumLevels;
        if (claimArray.includes(level)) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Reward already claimed' });
        }

        if (trackType === 'PREMIUM' && !bp.isPremiumUnlocked) {
            await session.abortTransaction();
            return res.status(403).json({ msg: 'Premium track not unlocked' });
        }

        const levelConfig = BATTLE_PASS_REWARDS.find(r => r.level === level);
        if (!levelConfig) {
            await session.abortTransaction();
            return res.status(404).json({ msg: 'Invalid level' });
        }

        const rewards = trackType === 'FREE' ? levelConfig.freeRewards : levelConfig.premiumRewards;

        // Inject rewards into user inventory
        rewards.forEach(reward => {
            // Handle virtual currencies vs items
            if (reward.itemType === 'GOLD_COINS') {
                user.premiumCurrency.goldCoins += reward.quantity;
            } else {
                const existing = user.premiumInventory.find(i => i.itemType === reward.itemType);
                if (existing) {
                    existing.quantity += reward.quantity;
                } else {
                    user.premiumInventory.push({ itemType: reward.itemType, quantity: reward.quantity });
                }
            }
        });

        claimArray.push(level);
        await user.save({ session });
        await bp.save({ session });

        await session.commitTransaction();
        res.json({ success: true, claimedLevels: claimArray });
    } catch (err) {
        await session.abortTransaction();
        console.error('[BattlePass API] Claim Error:', err);
        res.status(500).send('Server Error');
    } finally {
        session.endSession();
    }
});

module.exports = router;

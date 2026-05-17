const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const BountyContract = require('../models/BountyContract');
const User = require('../models/User');
const City = require('../models/City');

/**
 * Bounty Board Management API
 * Handles escrowed player contracts and reward fulfillment.
 */

// @route   POST /api/bounty/create
// @desc    Post a new bounty on a rival player
router.post('/create', async (req, res) => {
    const { issuerId, targetUserId, reward } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const issuer = await User.findById(issuerId).session(session);
        const target = await User.findById(targetUserId).session(session);
        const city = await City.findOne({ userId: issuerId }).session(session);

        if (!issuer || !target || !city) {
            await session.abortTransaction();
            return res.status(404).json({ msg: 'Issuer or Target not found' });
        }

        // 1. Validation Logic
        if (issuer.allianceTag && issuer.allianceTag === target.allianceTag) {
            await session.abortTransaction();
            return res.status(403).json({ msg: 'Cannot post bounty on alliance members' });
        }

        // 2. Resource Verification
        const keys = ['wood', 'iron', 'stone', 'food'];
        for (const k of keys) {
            if ((city.resources[k] || 0) < (reward[k] || 0)) {
                await session.abortTransaction();
                return res.status(400).json({ msg: `Insufficient ${k} for bounty escrow` });
            }
        }

        // 3. Atomically Deduct and Escrow
        for (const k of keys) {
            city.resources[k] -= (reward[k] || 0);
        }
        await city.save({ session });

        const bounty = new BountyContract({
            issuerId,
            targetUserId,
            targetUsername: target.username,
            escrowReward: reward,
            expiresAt: new Date(Date.now() + 48 * 3600 * 1000) // 48-hour window
        });
        await bounty.save({ session });

        await session.commitTransaction();
        res.json({ success: true, bountyId: bounty._id });
    } catch (err) {
        await session.abortTransaction();
        console.error('[Bounty API] Create Error:', err);
        res.status(500).send('Server Error');
    } finally {
        session.endSession();
    }
});

// @route   GET /api/bounty/board
// @desc    View all active contracts
router.get('/board', async (req, res) => {
    try {
        const bounties = await BountyContract.find({ status: 'ACTIVE' })
            .sort({ createdAt: -1 })
            .limit(50);
        res.json(bounties);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/bounty/cancel
// @desc    Issuer pulls an unclaimed bounty after 24 hours
router.post('/cancel', async (req, res) => {
    const { bountyId, userId } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const bounty = await BountyContract.findById(bountyId).session(session);
        if (!bounty || bounty.status !== 'ACTIVE') {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Bounty not found or not active' });
        }

        if (bounty.issuerId.toString() !== userId) {
            await session.abortTransaction();
            return res.status(403).json({ msg: 'Unauthorized' });
        }

        // Enforce 24-hour wait for cancellation
        const elapsedHours = (Date.now() - bounty.createdAt.getTime()) / 3600000;
        if (elapsedHours < 24) {
            await session.abortTransaction();
            return res.status(403).json({ msg: 'Bounty can only be cancelled after 24 hours' });
        }

        bounty.status = 'CANCELLED';
        await bounty.save({ session });

        // Refund escrow
        const city = await City.findOne({ userId }).session(session);
        if (city) {
            city.resources.wood += bounty.escrowReward.wood;
            city.resources.iron += bounty.escrowReward.iron;
            city.resources.stone += bounty.escrowReward.stone;
            city.resources.food += bounty.escrowReward.food;
            await city.save({ session });
        }

        await session.commitTransaction();
        res.json({ success: true });
    } catch (err) {
        await session.abortTransaction();
        res.status(500).send('Server Error');
    } finally {
        session.endSession();
    }
});

module.exports = router;

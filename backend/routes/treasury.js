const express = require('express');
const router = express.Router();
const { AllianceTreasury, TreasuryLedger } = require('../models/AllianceTreasury');
const City = require('../models/City');
const User = require('../models/User');
const mongoose = require('mongoose');

// @route   GET /api/treasury/balance
// @desc    View current vault totals and history
router.get('/balance', async (req, res) => {
    const { allianceTag } = req.query;
    try {
        const treasury = await AllianceTreasury.findOne({ allianceTag });
        const history = await TreasuryLedger.find({ allianceTag }).sort({ timestamp: -1 }).limit(20);
        res.json({ treasury, history });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/treasury/set-tax
// @desc    Set alliance tax rate (Leader only)
router.post('/set-tax', async (req, res) => {
    const { userId, allianceTag, taxRate } = req.body;
    try {
        const user = await User.findById(userId);
        // Simplified leader check: assuming rank/role check here
        if (!user || user.role !== 'LEADER') return res.status(403).json({ msg: 'Unauthorized' });

        if (taxRate < 0 || taxRate > 0.3) return res.status(400).json({ msg: 'Tax rate must be between 0 and 30%' });

        const treasury = await AllianceTreasury.findOneAndUpdate(
            { allianceTag },
            { taxRate },
            { new: true, upsert: true }
        );
        res.json(treasury);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/treasury/payout
// @desc    Withdraw resources and pay out to player (Leader only)
router.post('/payout', async (req, res) => {
    const { userId, allianceTag, targetUserId, amount } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const user = await User.findById(userId).session(session);
        if (!user || user.role !== 'LEADER') {
            await session.abortTransaction();
            return res.status(403).json({ msg: 'Unauthorized' });
        }

        const treasury = await AllianceTreasury.findOne({ allianceTag }).session(session);
        if (treasury.balance.gold < amount.gold || treasury.balance.iron < amount.iron) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Insufficient treasury funds' });
        }

        // 1. Deduct from Treasury
        treasury.balance.gold -= amount.gold;
        treasury.balance.iron -= amount.iron;
        await treasury.save({ session });

        // 2. Credit to Target Player City
        await City.findOneAndUpdate(
            { userId: targetUserId },
            { $inc: { "resources.gold": amount.gold, "resources.iron": amount.iron } },
            { session }
        );

        // 3. Log Transaction
        await TreasuryLedger.create([{
            allianceTag,
            type: 'OFFICER_WITHDRAWAL',
            amount,
            initiatedBy: userId,
            timestamp: new Date()
        }], { session });

        await session.commitTransaction();
        res.json({ success: true, msg: 'Payout successful' });
    } catch (err) {
        await session.abortTransaction();
        res.status(500).send('Server Error');
    } finally {
        session.endSession();
    }
});

module.exports = router;


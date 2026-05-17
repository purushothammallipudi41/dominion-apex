const express = require('express');
const router = express.Router();
const TaxCollector = require('../models/TaxCollector');
const { AllianceTreasury, TreasuryLedger } = require('../models/AllianceTreasury');
const User = require('../models/User');
const mongoose = require('mongoose');

const THERMAL_CONFIG = {
    1: { radius: 500, cost: { gold: 5000, iron: 2500 } }, // 10 grid units * 50px
    2: { radius: 1000, cost: { gold: 12000, iron: 8000 } } // 20 grid units * 50px
};

// @route   POST /api/tax-post/upgrade-thermal
// @desc    Upgrade a tax post with thermal scanning
// @access  Alliance Officers
router.post('/upgrade-thermal', async (req, res) => {
    const { userId, postId } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const user = await User.findById(userId).session(session);
        if (!user || (user.role !== 'LEADER' && user.role !== 'OFFICER')) {
            await session.abortTransaction();
            return res.status(403).json({ msg: 'Unauthorized. Officers only.' });
        }

        const post = await TaxCollector.findById(postId).session(session);
        if (!post || post.status !== 'OPERATIONAL') {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Invalid or non-operational post.' });
        }

        if (post.allianceTag !== user.allianceTag) {
            await session.abortTransaction();
            return res.status(403).json({ msg: 'Unauthorized. Faction mismatch.' });
        }

        const nextLevel = post.thermalUpgradeLevel + 1;
        const config = THERMAL_CONFIG[nextLevel];

        if (!config) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Maximum thermal upgrade reached.' });
        }

        const treasury = await AllianceTreasury.findOne({ allianceTag: user.allianceTag }).session(session);
        if (!treasury || treasury.balance.gold < config.cost.gold || treasury.balance.iron < config.cost.iron) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Insufficient alliance treasury funds.' });
        }

        // Deduct Funds
        treasury.balance.gold -= config.cost.gold;
        treasury.balance.iron -= config.cost.iron;
        await treasury.save({ session });

        // Update Post
        post.thermalUpgradeLevel = nextLevel;
        post.detectionRadius = config.radius;
        post.isScanning = true;
        await post.save({ session });

        // Log to Ledger
        await TreasuryLedger.create([{
            allianceTag: user.allianceTag,
            type: 'UPGRADE_SPEND',
            amount: config.cost,
            initiatedBy: user._id,
            timestamp: new Date()
        }], { session });

        await session.commitTransaction();

        // Broadcast Update
        const io = req.app.get('io');
        if (io) {
            io.emit('tax_post_update', post);
        }

        res.json({ success: true, post });
    } catch (err) {
        await session.abortTransaction();
        console.error('[TaxUpgrade] Failure:', err);
        res.status(500).send('Server Error');
    } finally {
        session.endSession();
    }
});

module.exports = router;


const express = require('express');
const router = express.Router();
const TerritoryNode = require('../models/AllianceTerritory');
const { AllianceTreasury, TreasuryLedger } = require('../models/AllianceTreasury');
const User = require('../models/User');
const mongoose = require('mongoose');

// @route   POST /api/outpost/initialize
// @desc    Start building a new alliance outpost
router.post('/initialize', async (req, res) => {
    const { userId, allianceTag, coordinates } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const user = await User.findById(userId).session(session);
        if (!user || (user.role !== 'LEADER' && user.role !== 'OFFICER')) {
            await session.abortTransaction();
            return res.status(403).json({ msg: 'Unauthorized' });
        }

        // Collision Check (Simplified)
        const existing = await TerritoryNode.findOne({
            "coordinates.x": coordinates.x,
            "coordinates.y": coordinates.y
        }).session(session);
        if (existing) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Coordinate space already occupied' });
        }

        const goldCost = 5000;
        const ironCost = 3000;

        const treasury = await AllianceTreasury.findOne({ allianceTag }).session(session);
        if (!treasury || treasury.balance.gold < goldCost || treasury.balance.iron < ironCost) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Insufficient treasury funds' });
        }

        // 1. Deduct funds
        treasury.balance.gold -= goldCost;
        treasury.balance.iron -= ironCost;
        await treasury.save({ session });

        // 2. Create construction node
        const outpost = new TerritoryNode({
            allianceTag,
            type: 'OUTPOST',
            coordinates,
            influenceRadius: 8,
            status: 'UNDER_CONSTRUCTION',
            constructionProgress: 0,
            buildTimerExpiresAt: new Date(Date.now() + 300000), // 5 minute build
            currentHealth: 0,
            maxHealth: 5000
        });
        await outpost.save({ session });

        // 3. Log Audit
        await TreasuryLedger.create([{
            allianceTag,
            type: 'UPGRADE_SPEND',
            amount: { gold: goldCost, iron: ironCost },
            initiatedBy: userId,
            timestamp: new Date()
        }], { session });

        await session.commitTransaction();
        res.json(outpost);
    } catch (err) {
        await session.abortTransaction();
        console.error('[Outpost API] Error:', err);
        res.status(500).send('Server Error');
    } finally {
        session.endSession();
    }
});

// @route   POST /api/outpost/speedup
// @desc    Accelerate construction using credits
router.post('/speedup', async (req, res) => {
    const { nodeId, speedupMinutes } = req.body;
    try {
        const node = await TerritoryNode.findById(nodeId);
        if (!node || node.status !== 'UNDER_CONSTRUCTION') return res.status(400).json({ msg: 'Invalid node' });

        const newExpiry = new Date(node.buildTimerExpiresAt.getTime() - (speedupMinutes * 60000));
        node.buildTimerExpiresAt = newExpiry;
        await node.save();
        res.json(node);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

module.exports = router;


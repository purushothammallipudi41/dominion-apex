const express = require('express');
const router = express.Router();
const { AllianceTechProgress, TECH_TREE_NODES } = require('../models/AllianceTech');
const { AllianceTreasury, TreasuryLedger } = require('../models/AllianceTreasury');
const User = require('../models/User');
const mongoose = require('mongoose');

// @route   GET /api/tech/state
// @desc    Get current research levels and metadata
router.get('/state', async (req, res) => {
    const { allianceTag } = req.query;
    try {
        const progress = await AllianceTechProgress.findOne({ allianceTag });
        res.json({ progress, nodes: TECH_TREE_NODES });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/tech/research
// @desc    Upgrade alliance tech node (Officer only)
router.post('/research', async (req, res) => {
    const { userId, allianceTag, techId } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const user = await User.findById(userId).session(session);
        if (!user || (user.role !== 'LEADER' && user.role !== 'OFFICER')) {
            await session.abortTransaction();
            return res.status(403).json({ msg: 'Unauthorized' });
        }

        const node = TECH_TREE_NODES[techId];
        if (!node) {
            await session.abortTransaction();
            return res.status(404).json({ msg: 'Tech node not found' });
        }

        let progress = await AllianceTechProgress.findOne({ allianceTag }).session(session);
        if (!progress) {
            progress = new AllianceTechProgress({ allianceTag, upgrades: [] });
        }

        const currentUpgrade = progress.upgrades.find(u => u.techId === techId) || { techId, currentLevel: 0 };
        const nextLevel = currentUpgrade.currentLevel + 1;

        if (nextLevel > node.maxLevel) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Max level reached' });
        }

        // Prerequisites Check
        for (const pre of node.prerequisites) {
            const preUpgrade = progress.upgrades.find(u => u.techId === pre);
            if (!preUpgrade || preUpgrade.currentLevel === 0) {
                await session.abortTransaction();
                return res.status(400).json({ msg: `Prerequisite \${pre} not met` });
            }
        }

        // Cost Calculation
        const costMultiplier = Math.pow(node.costMultiplierPerLevel, currentUpgrade.currentLevel);
        const goldCost = Math.floor(node.baseCost.gold * costMultiplier);
        const ironCost = Math.floor(node.baseCost.iron * costMultiplier);

        const treasury = await AllianceTreasury.findOne({ allianceTag }).session(session);
        if (!treasury || treasury.balance.gold < goldCost || treasury.balance.iron < ironCost) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Insufficient treasury funds' });
        }

        // 1. Deduct from Treasury
        treasury.balance.gold -= goldCost;
        treasury.balance.iron -= ironCost;
        await treasury.save({ session });

        // 2. Update Progress
        if (currentUpgrade.currentLevel === 0) {
            progress.upgrades.push({ techId, currentLevel: 1 });
        } else {
            const idx = progress.upgrades.findIndex(u => u.techId === techId);
            progress.upgrades[idx].currentLevel = nextLevel;
        }
        await progress.save({ session });

        // 3. Log Audit
        await TreasuryLedger.create([{
            allianceTag,
            type: 'UPGRADE_SPEND',
            amount: { gold: goldCost, iron: ironCost },
            initiatedBy: userId,
            timestamp: new Date()
        }], { session });

        // 4. Update Weekly Contribution
        const { AllianceContributionSummary } = require('../models/AllianceContribution');
        await AllianceContributionSummary.findOneAndUpdate(
            { allianceTag, userId },
            { 
                $inc: { 
                    pointsThisWeek: 100,
                    techPointsInvested: 100 
                },
                $set: { username: user.username }
            },
            { upsert: true, session }
        );

        // 5. Alliance Quest: RESOURCES_SPENT
        const { AllianceQuestProgress } = require('../models/AllianceQuest');
        const spentTotal = goldCost + ironCost;
        await AllianceQuestProgress.updateOne(
            { allianceTag, 'activeQuests.questId': { $exists: true } },
            { $inc: { 'activeQuests.$[q].currentValue': spentTotal } },
            { arrayFilters: [{ 'q.questId': 'ECONOMIC_EXPANSION' }] }
        ).catch(() => {});

        await session.commitTransaction();

        const io = req.app.get('io');
        const { sendAllianceAlert } = require('../utils/AlertManager');
        await sendAllianceAlert(
            allianceTag,
            'ALLIANCE',
            'Tech Upgrade Complete',
            `The \${node.name} research has finished! Your alliance now benefits from level \${nextLevel} multipliers.`,
            { techId },
            io
        );

        res.json({ success: true, newLevel: nextLevel });
    } catch (err) {
        await session.abortTransaction();
        console.error('[Tech API] Research Error:', err);
        res.status(500).send('Server Error');
    } finally {
        session.endSession();
    }
});

module.exports = router;


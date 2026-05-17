const express = require('express');
const router = express.Router();
const { AllianceQuestProgress, QUEST_CATALOG } = require('../models/AllianceQuest');
const User = require('../models/User');
const mongoose = require('mongoose');

// GET /api/quests/status
router.get('/status', async (req, res) => {
    const { allianceTag } = req.query;
    try {
        const progress = await AllianceQuestProgress.findOne({ allianceTag });
        if (!progress) return res.json({ activeQuests: [], cycleExpiresAt: null });

        const enriched = progress.activeQuests.map(aq => {
            const catalog = QUEST_CATALOG.find(q => q.questId === aq.questId);
            return { ...aq.toObject(), ...catalog };
        });
        res.json({ activeQuests: enriched, cycleExpiresAt: progress.cycleExpiresAt });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// POST /api/quests/claim-reward
router.post('/claim-reward', async (req, res) => {
    const { userId, allianceTag, questId, tierIndex } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const user = await User.findById(userId).session(session);
        const progress = await AllianceQuestProgress.findOne({ allianceTag }).session(session);
        if (!user || !progress) throw new Error('Data not found');

        const quest = progress.activeQuests.find(q => q.questId === questId);
        if (!quest) throw new Error('Quest not active');

        const catalog = QUEST_CATALOG.find(q => q.questId === questId);
        if (!catalog) throw new Error('Quest not in catalog');

        const tierThreshold = catalog.tiers[tierIndex];
        if (quest.currentValue < tierThreshold) throw new Error('Tier not yet reached');

        const alreadyClaimed = quest.claimedUsers.some(
            c => c.userId.toString() === userId && c.tierIndex === tierIndex
        );
        if (alreadyClaimed) throw new Error('Reward already claimed');

        const reward = catalog.rewards[tierIndex];
        const invIdx = user.premiumInventory.findIndex(i => i.itemType === reward.itemType);
        if (invIdx >= 0) {
            user.premiumInventory[invIdx].quantity += reward.quantity;
        } else {
            user.premiumInventory.push({ itemType: reward.itemType, quantity: reward.quantity });
        }
        await user.save({ session });

        quest.claimedUsers.push({ userId, tierIndex });
        await progress.save({ session });

        await session.commitTransaction();
        res.json({ success: true, reward });
    } catch (err) {
        await session.abortTransaction();
        res.status(400).json({ msg: err.message });
    } finally {
        session.endSession();
    }
});

module.exports = router;

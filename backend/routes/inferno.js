const express = require('express');
const router = express.Router();
const InfernoEvent = require('../models/InfernoEvent');
const City = require('../models/City');
const Mail = require('../models/Mail');
const { redisClient } = require('../logic/LiveOpsEngine');

// 4. ATOMIC MILESTONE CLAIM API
router.post('/claim-reward', async (req, res) => {
    const { userId, tier } = req.body; // tier: 1, 2, or 3

    try {
        const activeEventId = await redisClient.get('event:inferno:current');
        if (!activeEventId) return res.status(404).json({ msg: 'No active event' });

        const scoreKey = `event:inferno:${activeEventId}:scores`;
        const score = parseInt(await redisClient.hGet(scoreKey, userId)) || 0;

        const event = await InfernoEvent.findOne({ eventId: activeEventId });
        const goal = event.targetGoals[`tier${tier}`];

        if (score < goal) {
            return res.status(400).json({ msg: 'Milestone not reached' });
        }

        // Check if already claimed in DB
        const alreadyClaimed = await InfernoEvent.findOne({
            eventId: activeEventId,
            'playerScores.userId': userId,
            'playerScores.milestonesClaimed': tier
        });

        if (alreadyClaimed) {
            return res.status(400).json({ msg: 'Reward already claimed' });
        }

        // Record claim atomically
        await InfernoEvent.findOneAndUpdate(
            { eventId: activeEventId, 'playerScores.userId': userId },
            { $addToSet: { 'playerScores.$.milestonesClaimed': tier } },
            { upsert: true }
        );

        // Tier 3 Special: 105% Resource Return
        if (tier === 3) {
            const refund = Math.floor(score * 1.05);
            
            // Achievement Hook
            const { checkAchievementUnlock } = require('../logic/AchievementEngine');
            await checkAchievementUnlock(userId, 'INFERNO_POINTS', score, req.app.get('io'));

            const winMail = new Mail({
                userId,
                sender: 'INFERNO_OVERSEER',
                subject: '🔥 INFERNO CONQUERED: Tier 3 Reward',
                body: `You have surpassed the 10,000 point threshold. As the ultimate conqueror, you receive 105% of your spent resources back.`,
                reward: { gold: refund }
            });
            await winMail.save();
        }

        res.json({ success: true, msg: `Tier ${tier} milestone claimed!` });

    } catch (err) {
        console.error('[Inferno] Claim error:', err);
        res.status(500).send('Server Error');
    }
});

// @route   GET /api/inferno/alliance-leaderboard
// @desc    Get top 5 alliances in the current active event
router.get('/alliance-leaderboard', async (req, res) => {
    try {
        const activeEventId = await redisClient.get('event:inferno:current');
        if (!activeEventId) return res.json({ alliances: [] });

        const allianceKey = `event:inferno:${activeEventId}:alliances`;
        const scores = await redisClient.hGetAll(allianceKey);

        const sortedAlliances = Object.entries(scores)
            .map(([allianceTag, score]) => ({
                allianceTag,
                score: parseInt(score)
            }))
            .sort((a, b) => b.score - a.score)
            .slice(0, 5);

        res.json({ alliances: sortedAlliances });
    } catch (err) {
        res.status(500).send('Leaderboard failure');
    }
});

module.exports = router;


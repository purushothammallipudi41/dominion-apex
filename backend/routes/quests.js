const express = require('express');
const router = express.Router();
const PlayerProgress = require('../models/PlayerProgress');
const City = require('../models/City');

// @route   GET /api/quests/status/:userId
// @desc    Get current quest progress for a user
router.get('/status/:userId', async (req, res) => {
    try {
        let progress = await PlayerProgress.findOne({ userId: req.params.userId });
        if (!progress) {
            progress = new PlayerProgress({ userId: req.params.userId });
            await progress.save();
        }
        res.json(progress);
    } catch (err) {
        res.status(500).send('Server error');
    }
});

// @route   POST /api/quests/claim
// @desc    Claim reward for a completed quest
router.post('/claim', async (req, res) => {
  const { userId, questId } = req.body;

  try {
    const progress = await PlayerProgress.findOne({ userId });
    const city = await City.findOne({ userId });

    if (!progress || !city) return res.status(404).json({ msg: 'Data not found' });
    if (progress.completedQuests.includes(questId)) return res.status(400).json({ msg: 'Already claimed' });

    // Quest Thresholds
    const thresholds = {
        'TRAIN_10': { metric: 'unitsTrained', target: 10, reward: 200 },
        'WOOD_500': { metric: 'woodHarvested', target: 500, reward: 150 },
        'WIN_3': { metric: 'matchesWon', target: 3, reward: 500 }
    };

    const quest = thresholds[questId];
    if (!quest) return res.status(400).json({ msg: 'Invalid quest' });

    if (progress.dailyStats[quest.metric] >= quest.target) {
        progress.completedQuests.push(questId);
        city.resources.gold += quest.reward;
        
        await progress.save();
        await city.save();
        res.json({ msg: 'Reward claimed!', gold: city.resources.gold });
    } else {
        res.status(400).json({ msg: 'Quest not completed yet' });
    }
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// Utility: Increment Activity
router.incrementPlayerActivity = async (userId, metric, amount) => {
    try {
        await PlayerProgress.findOneAndUpdate(
            { userId },
            { $inc: { [`dailyStats.${metric}`]: amount } },
            { upsert: true }
        );
    } catch (err) {
        console.error('[Quests] Error incrementing activity:', err);
    }
};

module.exports = router;

const express = require('express');
const router = express.Router();
const { AllianceWar, AllianceMatchmakingProfile } = require('../models/AllianceWar');
const { AllianceTreasury } = require('../models/AllianceTreasury');
const User = require('../models/User');
const mongoose = require('mongoose');

// @route   POST /api/war/declare
// @desc    Manually declare war on another alliance
router.post('/declare', async (req, res) => {
    const { userId, allianceTag, targetTag } = req.body;
    try {
        const user = await User.findById(userId);
        if (!user || user.role !== 'LEADER') return res.status(403).json({ msg: 'Unauthorized' });

        const activeWar = await AllianceWar.findOne({
            $or: [{ challengerTag: targetTag }, { targetTag: targetTag }],
            status: 'ACTIVE'
        });
        if (activeWar) return res.status(400).json({ msg: 'Target alliance is already at war' });

        // Cost Check (Mock: 5000 Gold to declare war)
        const treasury = await AllianceTreasury.findOne({ allianceTag });
        if (!treasury || treasury.balance.gold < 5000) return res.status(400).json({ msg: 'Insufficient treasury funds to declare war' });

        treasury.balance.gold -= 5000;
        await treasury.save();

        const war = new AllianceWar({
            challengerTag: allianceTag,
            targetTag: targetTag,
            status: 'ACTIVE',
            endsAt: new Date(Date.now() + 48 * 60 * 60 * 1000) // 48 hours
        });
        await war.save();
        res.json(war);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/war/queue
// @desc    Enter matchmaking pool
router.post('/queue', async (req, res) => {
    const { allianceTag } = req.body;
    try {
        const profile = await AllianceMatchmakingProfile.findOneAndUpdate(
            { allianceTag },
            { isSearching: true, queueStartTime: new Date() },
            { upsert: true, new: true }
        );
        res.json(profile);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   GET /api/war/status
// @desc    Get current war metrics
router.get('/status', async (req, res) => {
    const { allianceTag } = req.query;
    try {
        const war = await AllianceWar.findOne({
            $or: [{ challengerTag: allianceTag }, { targetTag: allianceTag }],
            status: 'ACTIVE'
        });
        res.json(war);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// --- Automated Matchmaking Scheduler ---
async function runMatchmakingScheduler() {
    console.log('[Matchmaking] Running scheduler tick...');
    try {
        const pool = await AllianceMatchmakingProfile.find({ isSearching: true });
        const matchedTags = new Set();

        for (let i = 0; i < pool.length; i++) {
            if (matchedTags.has(pool[i].allianceTag)) continue;

            const timeInQueue = (Date.now() - new Date(pool[i].queueStartTime)) / 1000;
            const eloBracket = 50 + Math.floor(timeInQueue / 30) * 25;

            for (let j = i + 1; j < pool.length; j++) {
                if (matchedTags.has(pool[j].allianceTag)) continue;

                const eloDelta = Math.abs(pool[i].eloRating - pool[j].eloRating);
                if (eloDelta <= eloBracket) {
                    // MATCH FOUND!
                    console.log(`[Matchmaking] Match found: \${pool[i].allianceTag} vs \${pool[j].allianceTag}`);
                    
                    const war = new AllianceWar({
                        challengerTag: pool[i].allianceTag,
                        targetTag: pool[j].allianceTag,
                        status: 'ACTIVE',
                        endsAt: new Date(Date.now() + 48 * 60 * 60 * 1000)
                    });
                    await war.save();

                    pool[i].isSearching = false;
                    pool[j].isSearching = false;
                    await pool[i].save();
                    await pool[j].save();

                    matchedTags.add(pool[i].allianceTag);
                    matchedTags.add(pool[j].allianceTag);
                    break;
                }
            }
        }
    } catch (err) {
        console.error('[Matchmaking] Error:', err);
    }
}

// Tick every 30s
setInterval(runMatchmakingScheduler, 30000);

module.exports = router;


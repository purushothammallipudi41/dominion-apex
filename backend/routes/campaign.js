const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const CampaignProgress = require('../models/CampaignProgress');
const CampaignLevels = require('../config/CampaignLevels');
const City = require('../models/City');

// Mock in-memory active instances for win-condition loop demonstration
const activeCampaignInstances = {};

// @route   GET /api/campaign/progress/:userId
// @desc    Get player's campaign progress
router.get('/progress/:userId', async (req, res) => {
    try {
        let progress = await CampaignProgress.findOne({ userId: req.params.userId });
        if (!progress) {
            progress = new CampaignProgress({ userId: req.params.userId });
            await progress.save();
        }
        res.json(progress);
    } catch (err) {
        res.status(500).send('Server error');
    }
});

// @route   POST /api/campaign/start-mission
// @desc    Instantiate an isolated single-player mission
router.post('/start-mission', async (req, res) => {
    const { userId, missionId } = req.body;

    try {
        const missionDef = CampaignLevels[missionId];
        if (!missionDef) return res.status(404).send('Mission not found');

        let progress = await CampaignProgress.findOne({ userId });
        if (!progress) {
            progress = new CampaignProgress({ userId });
            await progress.save();
        }

        // Verify Prerequisites
        if (missionDef.prerequisite && !progress.completedMissions.includes(missionDef.prerequisite)) {
            return res.status(403).send('Prerequisite mission not cleared.');
        }

        // Instantiate Sandbox
        const instanceId = `campaign_${userId}_${Date.now()}`;
        activeCampaignInstances[instanceId] = {
            userId,
            missionId,
            enemies: JSON.parse(JSON.stringify(missionDef.enemySpawns)) // Deep copy
        };

        // Simulated Win-Condition Verification Loop (Normally integrated into the main server ticker)
        const winCheckInterval = setInterval(async () => {
            const instance = activeCampaignInstances[instanceId];
            if (!instance) {
                clearInterval(winCheckInterval);
                return;
            }

            // Simulate combat resolution for demo (all enemies dead)
            const allEnemiesDead = instance.enemies.every(e => e.health <= 0);
            
            // Temporary trigger for demo: auto-win after 5 seconds
            // if (allEnemiesDead) {
            
            clearInterval(winCheckInterval);
            delete activeCampaignInstances[instanceId];

            const session = await mongoose.startSession();
            session.startTransaction();

            try {
                // 1. Mark mission cleared
                if (!progress.completedMissions.includes(missionId)) {
                    progress.completedMissions.push(missionId);
                    await progress.save({ session });
                }

                // 2. Credit Rewards
                const city = await City.findOne({ userId }).session(session);
                if (city) {
                    city.resources.gold += missionDef.rewards.gold;
                    city.resources.timber += missionDef.rewards.timber;
                    await city.save({ session });
                }

                await session.commitTransaction();
                console.log(`[Campaign] Mission ${missionId} cleared by ${userId}. Rewards credited.`);
                
                // Emitting 'mission_victory' would happen via Socket.io here
                // io.to(userSocketId).emit('mission_victory', { missionId, rewards: missionDef.rewards });

            } catch (err) {
                await session.abortTransaction();
                console.error('[Campaign] Victory processing error:', err);
            } finally {
                session.endSession();
            }

        }, 5000); // Demo interval triggers after 5 seconds

        res.json({ status: 'INSTANCE_CREATED', instanceId, mapData: missionDef.mapGridData });

    } catch (err) {
        console.error('[Campaign] Start Mission Error:', err);
        res.status(500).send('Server error');
    }
});

module.exports = router;
创新

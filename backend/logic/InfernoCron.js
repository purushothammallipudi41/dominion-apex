const cron = require('node-cron');
const InfernoEvent = require('../models/InfernoEvent');
const { redisClient } = require('./LiveOpsEngine');

// 2. CRON EVENTS ROTATOR: Trigger precisely every two hours
cron.schedule('0 */2 * * *', async () => {
    console.log('[Inferno] Rotating event cycle...');
    
    try {
        // A. Finalize previous event if exists
        const oldEventId = await redisClient.get('event:inferno:current');
        if (oldEventId) {
            // Pull all player scores
            const scores = await redisClient.hGetAll(scoreKey);
            const playerScoresArray = Object.entries(scores).map(([userId, score]) => ({
                userId,
                score: parseInt(score)
            }));

            // Pull all alliance scores
            const allianceKey = `event:inferno:${oldEventId}:alliances`;
            const allianceScores = await redisClient.hGetAll(allianceKey);
            const allianceScoresArray = Object.entries(allianceScores).map(([allianceTag, score]) => ({
                allianceTag,
                score: parseInt(score)
            }));

            await InfernoEvent.findOneAndUpdate(
                { eventId: oldEventId },
                { 
                    isActive: false, 
                    playerScores: playerScoresArray,
                    allianceScores: allianceScoresArray,
                    endTime: new Date()
                }
            );

            // 2. SCORE POOLING HOOK INTERCEPTOR: Award 10% XP
            const { addAllianceExperience } = require('./AllianceEngine');
            for (const alliance of allianceScoresArray) {
                const xpAward = Math.floor(alliance.score * 0.10);
                await addAllianceExperience(alliance.allianceTag, xpAward);
            }
            
            // Clean up Redis
            await redisClient.del(scoreKey);
            await redisClient.del(allianceKey);
        }

        // B. Initialize Fresh Event
        const now = new Date();
        const nextWindow = new Date(now.getTime() + 2 * 60 * 60 * 1000);
        const newEventId = `INFERNO_${now.getFullYear()}_${now.getMonth()+1}_${now.getDate()}_${now.getHours()}00`;

        const newEvent = new InfernoEvent({
            eventId: newEventId,
            startTime: now,
            endTime: nextWindow,
            targetGoals: { tier1: 500, tier2: 2500, tier3: 10000 }
        });

        await newEvent.save();
        await redisClient.set('event:inferno:current', newEventId);

        console.log(`[Inferno] New Cycle Active: ${newEventId}. Next rotation: ${nextWindow.toISOString()}`);
        
    } catch (err) {
        console.error('[Inferno] Rotation failure:', err);
    }
});


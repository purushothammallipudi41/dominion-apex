const express = require('express');
const router = express.Router();
const User = require('../models/User');
const City = require('../models/City');
const AllianceRally = require('../models/AllianceRally');

// 2. RALLY INITIATION API
router.post('/create', async (req, res) => {
    const { userId, targetX, targetY, durationSeconds, targetType, targetId } = req.body;

    try {
        const user = await User.findById(userId);
        if (!user || !user.allianceTag) return res.status(403).json({ msg: 'Must be in an Alliance' });

        // Validate officer ranking
        if (user.allianceRole !== 'LEADER' && user.allianceRole !== 'OFFICER') {
            return res.status(403).json({ msg: 'Insufficient ranking to initiate rally.' });
        }

        // SIEGE ENGAGEMENT ROUTING ARCHITECTURE
        if (targetType === 'ENEMY_OUTPOST') {
            const TerritoryNode = require('../models/AllianceTerritory');
            const { AllianceWar } = require('../models/AllianceWar');
            
            const outpost = await TerritoryNode.findById(targetId);
            if (!outpost || outpost.status !== 'OPERATIONAL' || outpost.allianceTag === user.allianceTag) {
                return res.status(400).json({ msg: 'Invalid siege target.' });
            }

            // Enforce War Declaration
            const atWar = await AllianceWar.findOne({
                $or: [
                    { challengerTag: user.allianceTag, targetTag: outpost.allianceTag },
                    { challengerTag: outpost.allianceTag, targetTag: user.allianceTag }
                ],
                status: 'ACTIVE'
            });
            if (!atWar) return res.status(403).json({ msg: 'Formal War Declaration required for siege.' });
        }

        const rally = new AllianceRally({
            allianceTag: user.allianceTag,
            targetCoordinates: { x: targetX, y: targetY },
            targetType: targetType || 'PLAYER_CITY',
            targetId: targetId,
            leaderId: userId,
            timerDurationSeconds: durationSeconds || 300,
            expiryTime: new Date(Date.now() + (durationSeconds || 300) * 1000),
            status: 'GATHERING'
        });

        await rally.save();
        
        const io = req.app.get('io');
        if (io) io.to(`alliance_${user.allianceTag}`).emit('rally_created', rally);

        res.json({ success: true, rally });
    } catch (err) {
        console.error('[Rally API] Create Error:', err);
        res.status(500).send('Server Error');
    }
});

router.post('/join', async (req, res) => {
    const { userId, rallyId, infantry, cavalry, archers, rams, catapults } = req.body;

    try {
        const user = await User.findById(userId);
        const rally = await AllianceRally.findById(rallyId);
        if (!rally || rally.status !== 'GATHERING') return res.status(400).json({ msg: 'Rally no longer gathering' });

        if (user.allianceTag !== rally.allianceTag) return res.status(403).json({ msg: 'Alliance mismatch' });

        const city = await City.findOne({ userId });
        // Deduct troops from local city
        if (city.military.infantry < (infantry || 0) || 
            city.military.cavalry < (cavalry || 0) || 
            city.military.archers < (archers || 0) ||
            city.military.rams < (rams || 0) ||
            city.military.catapults < (catapults || 0)) {
            return res.status(400).json({ msg: 'Insufficient troops available.' });
        }

        city.military.infantry -= (infantry || 0);
        city.military.cavalry -= (cavalry || 0);
        city.military.archers -= (archers || 0);
        city.military.rams -= (rams || 0);
        city.military.catapults -= (catapults || 0);
        await city.save();

        rally.joinedArmies.push({
            userId,
            infantryCount: (infantry || 0),
            cavalryCount: (cavalry || 0),
            archerCount: (archers || 0),
            ramCount: (rams || 0),
            catapultCount: (catapults || 0),
            troopCount: (infantry || 0) + (cavalry || 0) + (archers || 0) + (rams || 0) + (catapults || 0)
        });

        await rally.save();
        
        // BATTLE PASS HOOK: Track Rally Participation
        try {
            const { incrementTaskProgress } = require('../utils/BattlePassTracker');
            await incrementTaskProgress(userId, 'JOIN_RALLY', 1);
        } catch (_) {}

        const io = req.app.get('io');
        if (io) io.to(`alliance_${rally.allianceTag}`).emit('rally_updated', rally);

        res.json({ success: true, rally });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

module.exports = router;


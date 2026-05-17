const express = require('express');
const router = express.Router();
const CargoCaravan = require('../models/CargoCaravan');
const City = require('../models/City');
const { AllianceTreasury } = require('../models/AllianceTreasury');
const { executeCombatResolution } = require('../logic/CombatEngine');
const User = require('../models/User');
const mongoose = require('mongoose');

// @route   POST /api/caravan/attack
// @desc    Intercept and plunder a resource caravan
router.post('/attack', async (req, res) => {
    const { userId, caravanId, attackerArmy } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const attacker = await User.findById(userId).session(session);
        const caravan = await CargoCaravan.findById(caravanId).session(session);

        if (!caravan || caravan.status !== 'TRANSIT_HOME') {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Caravan is not in a valid state for ambush.' });
        }

        // Mocking Attacker Army Construction from request for simulation
        // In production, this would fetch the user's nearby active army
        const mockRally = {
            allianceTag: attacker.allianceTag,
            joinedArmies: [{
                userId: attacker._id,
                ...attackerArmy, // { infantryCount, cavalryCount, archerCount }
                troopCount: attackerArmy.infantryCount + attackerArmy.cavalryCount + attackerArmy.archerCount
            }]
        };

        const caravanDefenders = {
            infantry: caravan.guardArmies.reduce((sum, a) => sum + a.infantryCount, 0) + (caravan.mercenaryGuards?.infantry || 0),
            cavalry: caravan.guardArmies.reduce((sum, a) => sum + a.cavalryCount, 0) + (caravan.mercenaryGuards?.cavalry || 0),
            archers: caravan.guardArmies.reduce((sum, a) => sum + a.archerCount, 0) + (caravan.mercenaryGuards?.archers || 0)
        };

        // Run Combat Simulation
        // Note: executeCombatResolution expects (rally, targetCityId)
        // We'll simulate a custom resolution here based on logic
        const battleResult = await executeCombatResolution(mockRally, null, caravanDefenders);

        if (battleResult.winner === 'ATTACKER') {
            // SECURITY RULE: Gold is never plunderable.
            // Only wood, iron, stone, food can be looted (70% rate).
            const LOOTABLE_KEYS = ['wood', 'iron', 'stone', 'food'];

            const plunder = {};
            for (const key of LOOTABLE_KEYS) {
                plunder[key] = Math.floor((caravan.loadedResources[key] || 0) * 0.7);
            }

            // Credit attacker city: base resources only
            const attackerInc = {};
            for (const key of LOOTABLE_KEYS) attackerInc[`resources.${key}`] = plunder[key];
            await City.findOneAndUpdate({ userId: attacker._id }, { $inc: attackerInc }, { session });

            // Credit alliance treasury: 30% remainder (base resources only)
            const treasuryInc = {};
            for (const key of LOOTABLE_KEYS) {
                treasuryInc[`balance.${key}`] = (caravan.loadedResources[key] || 0) - plunder[key];
            }
            await AllianceTreasury.findOneAndUpdate(
                { allianceTag: attacker.allianceTag },
                { $inc: treasuryInc },
                { session, upsert: true }
            );

            // GOLD SAFE-RETURN: 100% of gold bypasses plunder → owner's city vault
            const safeGold = caravan.loadedResources.gold || 0;
            if (safeGold > 0) {
                await City.findOneAndUpdate(
                    { userId: caravan.ownerId },
                    { $inc: { 'resources.gold': safeGold } },
                    { session }
                );
            }

            caravan.status = 'PLUNDERED';
            await caravan.save({ session });

            const io = req.app.get('io');
            io.to(`user_${caravan.ownerId}`).emit('caravan_plundered', {
                caravanId: caravan._id,
                attackerName: attacker.username,
                lost: plunder,
                goldSecured: safeGold
            });

            const InGameMail = require('../models/InGameMail');
            const pos = caravan.currentPosition;
            const lostSummary = LOOTABLE_KEYS.filter(k => plunder[k] > 0)
                .map(k => `${plunder[k]} ${k}`).join(', ');

            await InGameMail.create([{
                recipientId: caravan.ownerId,
                category: 'ECONOMY',
                title: 'Caravan Ambushed — Gold Secured',
                body: `Caravan Ambushed: Your resource transport was raided at [${pos?.x || '?'}, ${pos?.y || '?'}]. Base resources were lost, but your Gold haul was safely secured by guards and deposited into your city vault.`,
                metadata: { 
                    coordinates: pos, 
                    attackerId: attacker._id,
                    lostResources: plunder,
                    goldSecured: safeGold
                }
            }], { session });

            const { sendGameAlert } = require('../utils/AlertManager');
            await sendGameAlert(
                caravan.ownerId,
                'ECONOMY',
                'Caravan Ambushed — Gold Secured',
                `Your resource transport was raided at [${pos?.x || '?'},${pos?.y || '?'}]. Gold was safely secured.`,
                { coordinates: pos },
                io
            );

            // FLASH SALE TRIGGER: CARAVAN LOST
            const { evaluateFlashSaleTrigger } = require('../utils/FlashSaleTrigger');
            evaluateFlashSaleTrigger(caravan.ownerId, 'CARAVAN_LOST');
        }


        await session.commitTransaction();
        res.json({ success: true, winner: battleResult.winner });
    } catch (err) {
        await session.abortTransaction();
        console.error('[Plunder API] Ambush Error:', err);
        res.status(500).send('Server Error');
    } finally {
        session.endSession();
    }
});

module.exports = router;


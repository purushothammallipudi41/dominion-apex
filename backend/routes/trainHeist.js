const express = require('express');
const router = express.Router();
const { TrainLocomotive, TrackBarricade } = require('../models/TrainEvent');
const { AllianceTreasury } = require('../models/AllianceTreasury');
const City = require('../models/City');
const User = require('../models/User');
const mongoose = require('mongoose');

// @route   POST /api/train/build-barricade
// @desc    Expend alliance timber to build a track blockade
router.post('/build-barricade', async (req, res) => {
    const { userId, coordinates } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const user = await User.findById(userId).session(session);
        if (!user || !user.allianceTag) {
            await session.abortTransaction();
            return res.status(403).json({ msg: 'Alliance membership required.' });
        }

        const treasury = await AllianceTreasury.findOne({ allianceTag: user.allianceTag }).session(session);
        if (!treasury || treasury.balance.timber < 10000) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Insufficient Alliance Treasury timber (10,000 required).' });
        }

        // Deduct from Treasury
        treasury.balance.timber -= 10000;
        await treasury.save({ session });

        const barricade = new TrackBarricade({
            allianceTag: user.allianceTag,
            coordinates
        });

        await barricade.save({ session });
        await session.commitTransaction();

        res.json({ success: true, barricade });
    } catch (err) {
        await session.abortTransaction();
        res.status(500).send('Server Error');
    } finally {
        session.endSession();
    }
});

// @route   POST /api/train/attack-guards
// @desc    Execute a combat round against train guards
router.post('/attack-guards', async (req, res) => {
    const { userId, trainId, damage } = req.body;
    try {
        const train = await TrainLocomotive.findById(trainId);
        if (!train || train.status !== 'BLOCKED') {
            return res.status(400).json({ msg: 'Train is not currently blocked for assault.' });
        }

        train.guardHp = Math.max(0, train.guardHp - damage);
        await train.save();

        req.app.get('io').emit('train_state_update', train);
        res.json({ success: true, remainingHp: train.guardHp });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/train/loot-cargo
// @desc    Loot resources if guards are defeated
router.post('/loot-cargo', async (req, res) => {
    const { userId, trainId } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const train = await TrainLocomotive.findById(trainId).session(session);
        if (!train || train.guardHp > 0) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Guards must be defeated before looting.' });
        }

        const user = await User.findById(userId).session(session);
        const city = await City.findOne({ userId }).session(session);

        const loot = {
            gold: Math.floor(train.cargoPayload.gold * 0.2),
            iron: Math.floor(train.cargoPayload.iron * 0.2)
        };
        const allianceCut = {
            gold: Math.floor(train.cargoPayload.gold * 0.1),
            iron: Math.floor(train.cargoPayload.iron * 0.1)
        };

        // Credit Player
        city.resources.gold += loot.gold;
        city.resources.iron += loot.iron;
        await city.save({ session });

        // Credit Alliance
        if (user.allianceTag) {
            await AllianceTreasury.findOneAndUpdate(
                { allianceTag: user.allianceTag },
                { $inc: { "balance.gold": allianceCut.gold, "balance.iron": allianceCut.cutIron } },
                { session }
            );
        }

        // Decrement Train Cargo
        train.cargoPayload.gold -= (loot.gold + allianceCut.gold);
        train.cargoPayload.iron -= (loot.iron + allianceCut.iron);
        await train.save({ session });

        await session.commitTransaction();
        req.app.get('io').emit('train_state_update', train);
        res.json({ success: true, lootGained: loot });
    } catch (err) {
        await session.abortTransaction();
        res.status(500).send('Server Error');
    } finally {
        session.endSession();
    }
});

module.exports = router;


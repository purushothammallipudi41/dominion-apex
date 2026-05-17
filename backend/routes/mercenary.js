const express = require('express');
const router = express.Router();
const MercenaryCamp = require('../models/MercenaryCamp');
const CargoCaravan = require('../models/CargoCaravan');
const City = require('../models/City');
const mongoose = require('mongoose');

// @route   POST /api/mercenary/hire-escort
// @desc    Hire mercenaries to escort a caravan
router.post('/hire-escort', async (req, res) => {
    const { userId, caravanId, campId, hireCount, troopType } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const caravan = await CargoCaravan.findById(caravanId).session(session);
        const camp = await MercenaryCamp.findById(campId).session(session);
        const city = await City.findOne({ userId }).session(session);

        if (!caravan || caravan.status !== 'TRANSIT_HOME') {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Invalid caravan target.' });
        }
        if (!camp || !city) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Invalid camp or city.' });
        }

        // Distance Check (Mocked for simplicity)
        // Ensure caravan is within interaction range of the camp

        const typeLower = troopType.toLowerCase();
        if (camp.mercenaryStock[typeLower] < hireCount) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Not enough mercenaries available at this camp.' });
        }

        const totalCost = camp.costPerUnit * hireCount;
        if (city.resources.gold < totalCost) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Insufficient gold to hire mercenaries.' });
        }

        // Deduct Gold
        city.resources.gold -= totalCost;
        await city.save({ session });

        // Deduct Mercenary Stock
        camp.mercenaryStock[typeLower] -= hireCount;
        await camp.save({ session });

        // Add to Caravan
        caravan.mercenaryGuards[typeLower] += hireCount;
        await caravan.save({ session });

        await session.commitTransaction();

        // Broadcast update
        const io = req.app.get('io');
        const gx = Math.floor(caravan.currentPosition.x / 50);
        const gy = Math.floor(caravan.currentPosition.y / 50);
        io.to(`room_grid_\${gx}_\${gy}`).emit('caravan_update', {
            id: caravan._id,
            x: caravan.currentPosition.x,
            y: caravan.currentPosition.y,
            resources: caravan.loadedResources,
            mercenaryGuards: caravan.mercenaryGuards
        });

        res.json({ success: true, newGuards: caravan.mercenaryGuards });
    } catch (err) {
        await session.abortTransaction();
        console.error('[Mercenary API] Hire Error:', err);
        res.status(500).send('Server Error');
    } finally {
        session.endSession();
    }
});

// @route   POST /api/mercenary/hire-army
// @desc    Hire mercenaries directly into your city army
router.post('/hire-army', async (req, res) => {
    const { userId, campId, hireCount, troopType } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const camp = await MercenaryCamp.findById(campId).session(session);
        const city = await City.findOne({ userId }).session(session);

        if (!camp || !city) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Invalid camp or city.' });
        }

        const typeLower = troopType.toLowerCase();
        if (camp.mercenaryStock[typeLower] < hireCount) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Not enough mercenaries available.' });
        }

        const totalCost = camp.costPerUnit * hireCount;
        if (city.resources.gold < totalCost) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Insufficient gold.' });
        }

        // Deduct Gold
        city.resources.gold -= totalCost;
        await city.save({ session });

        // Deduct Stock
        camp.mercenaryStock[typeLower] -= hireCount;
        await camp.save({ session });

        // Add to City Army
        // Map mercenary types to city army fields
        const fieldMap = { 'infantry': 'infantry', 'cavalry': 'cavalry', 'archers': 'archer' };
        const armyField = fieldMap[typeLower];
        
        await City.findOneAndUpdate(
            { userId },
            { $inc: { [`army.\${armyField}`]: hireCount } },
            { session }
        );

        await session.commitTransaction();

        res.json({ success: true, newStock: camp.mercenaryStock });
    } catch (err) {
        await session.abortTransaction();
        res.status(500).send('Server Error');
    } finally {
        session.endSession();
    }
});

// @route   GET /api/mercenary/camps
// @desc    Fetch all active mercenary camps
router.get('/camps', async (req, res) => {
    try {
        const camps = await MercenaryCamp.find();
        res.json(camps);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

module.exports = router;


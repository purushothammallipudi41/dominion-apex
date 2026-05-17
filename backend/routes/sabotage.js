const express = require('express');
const router = express.Router();
const EMPSabotageUnit = require('../models/EMPSabotageUnit');
const TaxCollector = require('../models/TaxCollector');
const City = require('../models/City');
const { findOptimalPath } = require('../utils/Pathfinder');
const mongoose = require('mongoose');

// @route   POST /api/sabotage/launch
// @desc    Launch an EMP Sabotage Unit toward an enemy tower
router.post('/launch', async (req, res) => {
    const { userId, targetPostId } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const city = await City.findOne({ userId }).session(session);
        const post = await TaxCollector.findById(targetPostId).session(session);

        if (!city || !post) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Invalid city or target tower.' });
        }

        // Cost Check: 1000 Gold, 500 Iron for a specialized strike unit
        if (city.resources.gold < 1000 || city.resources.iron < 500) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Insufficient resources for EMP Sabotage Unit.' });
        }

        // Deduct Resources
        city.resources.gold -= 1000;
        city.resources.iron -= 500;
        await city.save({ session });

        // Calculate Path
        const startPos = city.coordinates;
        const destPos = post.coordinates;
        const waypoints = await findOptimalPath(startPos, destPos, city.allianceTag);

        const strikeUnit = new EMPSabotageUnit({
            ownerId: userId,
            targetPostId,
            currentPosition: startPos,
            destinationPosition: destPos,
            waypoints
        });

        await strikeUnit.save({ session });
        await session.commitTransaction();

        res.json({ success: true, strikeUnit });
    } catch (err) {
        await session.abortTransaction();
        console.error('[Sabotage API] Launch Error:', err);
        res.status(500).send('Server Error');
    } finally {
        session.endSession();
    }
});

module.exports = router;


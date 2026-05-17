const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { AllianceRecruiterBoard, AllianceApplication } = require('../models/AllianceRecruitment');
const mongoose = require('mongoose');
const { sanitizeChatMessage } = require('../utils/ChatFilter');

// @route   POST /api/recruitment/publish
router.post('/publish', async (req, res) => {
    const { userId, allianceTag, allianceName, headline, description, requirements, autoAccept } = req.body;
    
    try {
        const user = await User.findById(userId);
        if (!user || user.allianceTag !== allianceTag) return res.status(403).json({ msg: 'Unauthorized.' });
        // Check rank logic (Assume user.allianceRank >= 4)

        const sanitizedHeadline = sanitizeChatMessage(headline).sanitizedText;
        const sanitizedDesc = sanitizeChatMessage(description).sanitizedText;

        const ad = await AllianceRecruiterBoard.findOneAndUpdate(
            { allianceTag },
            { 
                allianceName, 
                headline: sanitizedHeadline, 
                description: sanitizedDesc, 
                requirements, 
                autoAccept 
            },
            { upsert: true, new: true }
        );

        res.json(ad);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   GET /api/recruitment/browse
router.get('/browse', async (req, res) => {
    const { minPower, page = 1 } = req.query;
    try {
        const query = {};
        if (minPower) query['requirements.minPower'] = { $gte: parseInt(minPower) };

        const ads = await AllianceRecruiterBoard.find(query)
            .sort({ createdAt: -1 })
            .skip((page - 1) * 20)
            .limit(20);

        res.json(ads);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/recruitment/apply
router.post('/apply', async (req, res) => {
    const { userId, adId } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const user = await User.findById(userId).session(session);
        const ad = await AllianceRecruiterBoard.findById(adId).session(session);

        if (!user || !ad) {
            await session.abortTransaction();
            return res.status(404).json({ msg: 'Invalid user or ad.' });
        }

        if (user.allianceTag) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'You are already in an alliance.' });
        }

        if (user.power < ad.requirements.minPower || user.level < ad.requirements.minLevel) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Requirements not met.' });
        }

        if (ad.autoAccept) {
            user.allianceTag = ad.allianceTag;
            user.allianceRank = 1;
            await user.save({ session });
            
            const app = new AllianceApplication({
                adId,
                allianceTag: ad.allianceTag,
                applicantId: userId,
                applicantUsername: user.username,
                applicantPower: user.power,
                applicantLevel: user.level,
                status: 'ACCEPTED'
            });
            await app.save({ session });
            
            await session.commitTransaction();
            return res.json({ status: 'ACCEPTED', allianceTag: ad.allianceTag });
        } else {
            const app = new AllianceApplication({
                adId,
                allianceTag: ad.allianceTag,
                applicantId: userId,
                applicantUsername: user.username,
                applicantPower: user.power,
                applicantLevel: user.level,
                status: 'PENDING'
            });
            await app.save({ session });
            
            await session.commitTransaction();
            res.json({ status: 'PENDING' });
        }
    } catch (err) {
        await session.abortTransaction();
        res.status(500).send('Server Error');
    } finally {
        session.endSession();
    }
});

module.exports = router;


const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const AllianceGift = require('../models/AllianceGift');
const { User } = require('../models/User');
const City = require('../models/City');

/**
 * GET /api/alliance/gifts
 * Returns all active unexpired gifts for the user's alliance.
 */
router.get('/gifts', async (req, res) => {
    try {
        const userId = req.headers['x-user-id'];
        const user = await User.findById(userId).select('allianceTag');
        if (!user || !user.allianceTag || user.allianceTag === 'NONE') {
            return res.json([]);
        }

        const gifts = await AllianceGift.find({
            allianceTag: user.allianceTag,
            expiresAt: { $gt: new Date() }
        }).sort({ createdAt: -1 });

        const enrichedGifts = gifts.map(g => {
            const obj = g.toObject();
            obj.isClaimedByMe = g.claimedUserIds.some(id => id.toString() === userId);
            return obj;
        });

        res.json(enrichedGifts);
    } catch (err) {
        console.error('[Alliance Gifts] Fetch Error:', err);
        res.status(500).json({ msg: 'Gift locker synchronization failed.' });
    }
});

/**
 * POST /api/alliance/claim-gift
 * Atomically claims a gift chest for the user.
 */
router.post('/claim-gift', async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const { giftId } = req.body;
        const userId = req.headers['x-user-id'];

        const user = await User.findById(userId).session(session);
        const city = await City.findOne({ userId }).session(session);
        const gift = await AllianceGift.findById(giftId).session(session);

        if (!gift) throw new Error('Gift chest not found.');
        if (gift.expiresAt < new Date()) throw new Error('Gift has expired.');
        if (gift.allianceTag !== user.allianceTag) throw new Error('Alliance affiliation mismatch.');
        if (gift.claimedUserIds.some(id => id.toString() === userId)) {
            throw new Error('You have already claimed this gift.');
        }

        // ATOMIC CLAIM: Add user to claimed list
        gift.claimedUserIds.push(userId);
        await gift.save({ session });

        // INJECT REWARDS
        // 1. Resources (Obeying capacity is handled by logic elsewhere, here we use $inc)
        for (const [resKey, amount] of Object.entries(gift.contents)) {
            if (resKey === 'speedupMinutes') continue;
            city.resources[resKey] += amount;
        }

        // 2. Speedups
        if (gift.contents.speedupMinutes > 0) {
            const speedupType = 'SPEEDUP_GENERIC'; // Unified type for gifts
            const existing = user.premiumInventory.find(i => i.itemType === speedupType);
            if (existing) {
                existing.quantity += 1; // 1 gift item containing the minutes or similar
            } else {
                user.premiumInventory.push({ itemType: speedupType, quantity: 1 });
            }
        }

        await user.save({ session });
        await city.save({ session });

        await session.commitTransaction();
        res.json({ success: true, contents: gift.contents });

    } catch (err) {
        await session.abortTransaction();
        console.error('[Alliance Gifts] Claim Error:', err.message);
        res.status(400).json({ msg: err.message });
    } finally {
        session.endSession();
    }
});

module.exports = router;

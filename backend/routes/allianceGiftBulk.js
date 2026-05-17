const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const AllianceGift = require('../models/AllianceGift');
const { User } = require('../models/User');
const City = require('../models/City');
const { getPlayerVipModifiers } = require('../utils/VipModifiers');

/**
 * POST /api/alliance/claim-gifts-bulk
 * Batched atomic claim of up to 20 alliance gifts.
 * Restricted to VIP Level 5+ players.
 */
router.post('/claim-gifts-bulk', async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const { giftIds } = req.body;
        const userId = req.headers['x-user-id'];

        if (!giftIds || !Array.isArray(giftIds)) throw new Error('Invalid gift payload.');
        if (giftIds.length > 20) throw new Error('Bulk claim limit is 20 chests per transaction.');

        // 1. VIP GATE: Verify VIP Level 5+
        const user = await User.findById(userId).session(session);
        if (!user || !user.vipTier.activeUntil || new Date(user.vipTier.activeUntil) < new Date()) {
            throw new Error('Active VIP status required for bulk claiming.');
        }
        if (user.vipTier.level < 5) {
            throw new Error('VIP Level 5 required to unlock bulk claiming clearance.');
        }

        // 2. FETCH AND FILTER VALID CHESTS
        const chests = await AllianceGift.find({
            _id: { $in: giftIds },
            allianceTag: user.allianceTag,
            expiresAt: { $gt: new Date() },
            claimedUserIds: { $ne: userId }
        }).session(session);

        if (chests.length === 0) {
            throw new Error('No valid claimable chests found in this batch.');
        }

        // 3. AGGREGATE TOTAL PAYOUT
        const totalAccumulated = { wood: 0, iron: 0, stone: 0, food: 0, speedupMinutes: 0 };
        const processedIds = [];

        for (const chest of chests) {
            totalAccumulated.wood += chest.contents.wood || 0;
            totalAccumulated.iron += chest.contents.iron || 0;
            totalAccumulated.stone += chest.contents.stone || 0;
            totalAccumulated.food += chest.contents.food || 0;
            totalAccumulated.speedupMinutes += chest.contents.speedupMinutes || 0;
            processedIds.push(chest._id);
        }

        // 4. BATCH UPDATE CLAIM STATUS
        await AllianceGift.updateMany(
            { _id: { $in: processedIds } },
            { $push: { claimedUserIds: userId } },
            { session }
        );

        // 5. CAPACITY SAFEGUARDS & WAREHOUSE WRITES
        const city = await City.findOne({ userId }).session(session);
        if (!city) throw new Error('City vault profile mismatch.');

        // Calculate safe resource increments (capping at maxCapacity)
        const safeInc = {};
        for (const [resKey, amount] of Object.entries(totalAccumulated)) {
            if (resKey === 'speedupMinutes') continue;
            
            const current = city.resources[resKey] || 0;
            const cap = city.maxCapacity || 5000000; // Fallback
            const canAdd = Math.max(0, cap - current);
            safeInc[`resources.${resKey}`] = Math.min(amount, canAdd);
        }

        // Apply Warehouse Writes
        await City.updateOne({ _id: city._id }, { $inc: safeInc }, { session });

        // Apply Speedups to Inventory
        if (totalAccumulated.speedupMinutes > 0) {
            const speedupType = 'SPEEDUP_GENERIC';
            const existing = user.premiumInventory.find(i => i.itemType === speedupType);
            if (existing) {
                existing.quantity += chests.length; // 1 generic card per chest dropped
            } else {
                user.premiumInventory.push({ itemType: speedupType, quantity: chests.length });
            }
            await user.save({ session });
        }

        await session.commitTransaction();

        res.json({ 
            success: true, 
            claimedCount: chests.length,
            payout: totalAccumulated,
            safeRewards: safeInc
        });

    } catch (err) {
        await session.abortTransaction();
        console.error('[Bulk Claim] Transaction Failed:', err.message);
        res.status(400).json({ msg: err.message });
    } finally {
        session.endSession();
    }
});

module.exports = router;

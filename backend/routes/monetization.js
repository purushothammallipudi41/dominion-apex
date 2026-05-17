const express = require('express');
const router = express.Router();
const User = require('../models/User');
const City = require('../models/City');
const mongoose = require('mongoose');

const STORE_CATALOG = {
    'SPEEDUP_5M': { cost: 10, name: '5m Speed Up' },
    'SPEEDUP_1H': { cost: 100, name: '1h Speed Up' },
    'VIP_ACTIVATOR_1D': { cost: 500, name: '1 Day VIP Activator' },
    'TAX_EVASION_2H': { cost: 250, name: '2h Tax Evasion Buff' }
};

// @route   POST /api/store/purchase-item
router.post('/purchase-item', async (req, res) => {
    const { userId, itemType, quantity } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const user = await User.findById(userId).session(session);
        const item = STORE_CATALOG[itemType];

        if (!user || !item) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Invalid user or item.' });
        }

        const totalCost = item.cost * quantity;
        if (user.premiumCurrency.goldCoins < totalCost) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Insufficient Gold Coins.' });
        }

        // Deduct Currency
        user.premiumCurrency.goldCoins -= totalCost;

        // Add to Inventory
        const invItem = user.premiumInventory.find(i => i.itemType === itemType);
        if (invItem) {
            invItem.quantity += quantity;
        } else {
            user.premiumInventory.push({ itemType, quantity });
        }

        await user.save({ session });
        await session.commitTransaction();

        res.json({ success: true, premiumCurrency: user.premiumCurrency, inventory: user.premiumInventory });
    } catch (err) {
        await session.abortTransaction();
        res.status(500).send('Server Error');
    } finally {
        session.endSession();
    }
});

// @route   POST /api/speedup/apply
router.post('/apply', async (req, res) => {
    const { userId, itemType, targetType, targetId } = req.body; // targetType: 'BUILDING' or 'RESEARCH'
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const user = await User.findById(userId).session(session);
        const invItem = user.premiumInventory.find(i => i.itemType === itemType && i.quantity > 0);

        if (!user || !invItem) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'No such item in inventory.' });
        }

        let reductionMinutes = itemType === 'SPEEDUP_5M' ? 5 : 60;
        
        if (targetType === 'BUILDING') {
            const city = await City.findOne({ userId }).session(session);
            // Assume we have activeBuildingQueue in City model (we might need to add it)
            // For now, let's assume we find the building timer
            // Implementation depends on how timers are stored
        }

        // Decrement Item
        invItem.quantity -= 1;
        await user.save({ session });
        await session.commitTransaction();

        res.json({ success: true, inventory: user.premiumInventory });
    } catch (err) {
        await session.abortTransaction();
        res.status(500).send('Server Error');
    } finally {
        session.endSession();
    }
});

// @route   POST /api/speedup/instant-buyout
router.post('/instant-buyout', async (req, res) => {
    const { userId, remainingMinutes } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const user = await User.findById(userId).session(session);
        const cost = Math.ceil(remainingMinutes); // 1 coin per minute

        if (user.premiumCurrency.goldCoins < cost) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Insufficient Gold Coins.' });
        }

        user.premiumCurrency.goldCoins -= cost;
        await user.save({ session });
        await session.commitTransaction();

        res.json({ success: true, premiumCurrency: user.premiumCurrency });
    } catch (err) {
        await session.abortTransaction();
        res.status(500).send('Server Error');
    } finally {
        session.endSession();
    }
});

module.exports = router;


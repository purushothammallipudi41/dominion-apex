const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Cosmetic = require('../models/Cosmetic');
const City = require('../models/City');

// @route   POST /api/shop/purchase
// @desc    Purchase a cosmetic skin
router.post('/purchase', async (req, res) => {
    const { userId, skinId } = req.body;
    try {
        const user = await User.findById(userId);
        const cosmetic = await Cosmetic.findOne({ skinId });
        const city = await City.findOne({ userId });

        if (!user || !cosmetic || !city) return res.status(404).json({ msg: 'Data not found' });
        if (user.purchasedCosmetics.includes(skinId)) return res.status(400).json({ msg: 'Already owned' });

        if (city.resources.gold < cosmetic.premiumCost) {
            return res.status(400).json({ msg: 'Insufficient gold for premium skin' });
        }

        // Transaction
        city.resources.gold -= cosmetic.premiumCost;
        user.purchasedCosmetics.push(skinId);

        await city.save();
        await user.save();

        res.json({ msg: 'Purchase successful!', purchasedCosmetics: user.purchasedCosmetics });
    } catch (err) {
        res.status(500).send('Server error');
    }
});

// @route   POST /api/shop/select-skin
// @desc    Select an active skin (Verifies ownership)
router.post('/select-skin', async (req, res) => {
    const { userId, skinId, type } = req.body;
    try {
        const user = await User.findById(userId);
        if (!user.purchasedCosmetics.includes(skinId) && skinId !== 'DEFAULT') {
            return res.status(403).json({ msg: 'Skin not owned' });
        }

        if (type === 'BUILDING_SKIN') user.activeSkins.townHall = skinId;
        if (type === 'HERO_SKIN') user.activeSkins.hero = skinId;

        await user.save();
        res.json({ activeSkins: user.activeSkins });
    } catch (err) {
        res.status(500).send('Server error');
    }
});

module.exports = router;
创新

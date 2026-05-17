const express = require('express');
const router = express.Router();
const { User, TOWN_SKIN_CATALOG, MARCH_SKIN_CATALOG, GATHERING_SKIN_CATALOG } = require('../models/User');
const mongoose = require('mongoose');
const SecurityAudit = require('../models/SecurityAudit');

/**
 * validateSkinAuthorization
 * Strict server-side verification of skin ownership and active rentals.
 */
async function validateSkinAuthorization(userId, skinId) {
    const user = await User.findById(userId).select('unlockedSkinIds skinRentals');
    if (!user) return false;

    const isUnlocked = user.unlockedSkinIds.includes(skinId);
    const activeRental = user.skinRentals.find(r => r.skinId === skinId && r.expiresAt > new Date());

    return isUnlocked || !!activeRental;
}

// @route   GET /api/skins/inventory
// @desc    Get user's skin inventory and catalog
router.get('/inventory', async (req, res) => {
    try {
        const user = await User.findById(req.query.userId);
        if (!user) return res.status(404).json({ msg: 'User not found' });

        res.json({
            activeSkins: user.activeSkins,
            unlockedSkinIds: user.unlockedSkinIds,
            skinRentals: user.skinRentals,
            catalogs: {
                town: TOWN_SKIN_CATALOG,
                march: MARCH_SKIN_CATALOG,
                gathering: GATHERING_SKIN_CATALOG
            },
            goldCoins: user.premiumCurrency.goldCoins
        });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/skins/equip
// @desc    Equip a skin
router.post('/equip', async (req, res) => {
    const { userId, skinCategory, skinId } = req.body;
    try {
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ msg: 'User not found' });

        // SECURITY VALIDATION: Never trust client-sent skin property state
        const isAuthorized = await validateSkinAuthorization(userId, skinId);

        if (!isAuthorized) {
            console.error(`[SECURITY_VIOLATION] Unauthorized skin equip attempt by user ${userId} for skin ${skinId}`);
            
            await SecurityAudit.create({
                userId,
                exploitType: 'SKIN_SPOOF',
                packetPayload: { skinCategory, skinId },
                severity: 'CRITICAL'
            });

            return res.status(403).json({ 
                msg: 'SECURITY_VIOLATION: Unauthorized skin access detected.',
                code: 'SECURITY_VIOLATION'
            });
        }

        user.activeSkins[skinCategory] = skinId;
        user.markModified('activeSkins');
        await user.save();
        res.json({ success: true, activeSkins: user.activeSkins });
    } catch (err) {
        console.error('[Skins API] Equip Error:', err);
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/skins/purchase
// @desc    Purchase a skin (Strictly via Premium Shop)
router.post('/purchase', async (req, res) => {
    const { userId, skinCategory, skinId } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const user = await User.findById(userId).session(session);
        if (user.unlockedSkinIds.includes(skinId)) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Skin already permanently owned' });
        }

        const catalogs = { town: TOWN_SKIN_CATALOG, march: MARCH_SKIN_CATALOG, gathering: GATHERING_SKIN_CATALOG };
        const skin = catalogs[skinCategory].find(s => s.skinId === skinId);
        
        if (!skin) {
            await session.abortTransaction();
            return res.status(404).json({ msg: 'Skin not found in catalog' });
        }

        // STRICT GATE: Must have shopCostGold
        if (skin.shopCostGold === undefined) {
            await session.abortTransaction();
            return res.status(403).json({ 
                msg: 'EVENT_EXCLUSIVE: This asset cannot be purchased in the shop.',
                code: 'EVENT_EXCLUSIVE'
            });
        }

        if (user.premiumCurrency.goldCoins < skin.shopCostGold) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Insufficient Gold Coins' });
        }

        user.premiumCurrency.goldCoins -= skin.shopCostGold;
        user.unlockedSkinIds.push(skinId);
        await user.save({ session });

        // LOG TO TRANSACTIONAL LEDGER
        const CosmeticTransaction = require('../models/CosmeticTransaction');
        await CosmeticTransaction.create([{
            userId,
            type: 'SKIN_SHOP_PURCHASE',
            itemId: skinId,
            costGold: skin.shopCostGold
        }], { session });

        await session.commitTransaction();
        res.json({ success: true, unlockedSkinIds: user.unlockedSkinIds, goldCoins: user.premiumCurrency.goldCoins });
    } catch (err) {
        await session.abortTransaction();
        console.error('[Skins API] Purchase Error:', err);
        res.status(500).send('Server Error');
    } finally {
        session.endSession();
    }
});

module.exports = router;

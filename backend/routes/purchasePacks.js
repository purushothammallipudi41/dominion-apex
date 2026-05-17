const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { User } = require('../models/User');
const City = require('../models/City');
const { UserPurchaseHistory, PACK_CATALOG } = require('../models/PurchasePack');
const InGameMail = require('../models/InGameMail');
const FraudAuditLog = require('../models/FraudAuditLog');

// CRYPTOGRAPHIC SECURITY: Memory cache tracking unique verification receipts
const processedReceipts = new Set();

/**
 * GET /api/packs/catalog
 * Returns the store catalog filtered by user purchase limits.
 */
router.get('/catalog', async (req, res) => {
    try {
        const userId = req.headers['x-user-id']; // In prod, get from JWT
        const history = await UserPurchaseHistory.findOne({ userId });

        const filteredCatalog = PACK_CATALOG.filter(pack => {
            // 1. Check direct purchase limit
            if (pack.purchaseLimit > 0) {
                const record = history?.purchasedPackIds.find(p => p.packId === pack.packId);
                if (record && record.purchaseCount >= pack.purchaseLimit) return false;
            }

            // 2. Check tiered prerequisite chain
            if (pack.prerequisitePackId) {
                const preReqRecord = history?.purchasedPackIds.find(p => p.packId === pack.prerequisitePackId);
                if (!preReqRecord || preReqRecord.purchaseCount === 0) return false;
            }

            return true;
        });

        res.json(filteredCatalog);
    } catch (err) {
        console.error('[Packs] Catalog Fetch Error:', err);
        res.status(500).json({ msg: 'Marketplace synchronization failed.' });
    }
});

/**
 * POST /api/packs/verify-purchase
 * Validates a mock receipt and injects a multi-item payload atomically.
 */
router.post('/verify-purchase', async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const { packId, paymentToken } = req.body;
        const userId = req.headers['x-user-id']; // In prod, get from JWT

        const pack = PACK_CATALOG.find(p => p.packId === packId);
        if (!pack) throw new Error('Invalid package identifier.');

        // 1. Mock Receipt Validation & Cryptographic Replay Protection
        if (!paymentToken) throw new Error('Missing payment authorization token.');
        
        if (processedReceipts.has(paymentToken)) {
            // FRAUD DETECTED: Receipt Replay Attempt
            console.error(`[FRAUD] Receipt Replay Detected for User ${userId}. Token: ${paymentToken}`);
            
            await FraudAuditLog.create([{
                userId,
                flagType: 'RECEIPT_REPLAY',
                transactionDetails: { transactionId: 'REPLAY_ATTEMPT', packId, reportedCostUSD: pack.costUSD },
                riskScore: 100,
                actionTaken: 'PERMANENT_BAN'
            }], { session });

            await User.findByIdAndUpdate(userId, { status: 'BANNED' }).session(session);
            
            if (global.io) {
                global.io.to(`user_${userId}`).emit('account_banned', { reason: 'Unauthorized Transaction Manipulation Detected.' });
                const socket = Array.from(global.io.sockets.sockets.values()).find(s => s.userId === userId);
                if (socket) socket.disconnect(true);
            }

            await session.commitTransaction(); // Commit the ban log
            return res.status(403).json({ msg: 'Security Breach Detected. Account Terminated.' });
        }

        processedReceipts.add(paymentToken);

        // 2. Check Purchase Limits
        let history = await UserPurchaseHistory.findOne({ userId }).session(session);
        if (!history) history = new UserPurchaseHistory({ userId, purchasedPackIds: [] });

        const recordIndex = history.purchasedPackIds.findIndex(p => p.packId === packId);
        if (pack.purchaseLimit > 0 && recordIndex !== -1 && history.purchasedPackIds[recordIndex].purchaseCount >= pack.purchaseLimit) {
            throw new Error('Purchase limit exceeded for this promotional bundle.');
        }

        // 2b. Check Prerequisite Chain
        if (pack.prerequisitePackId) {
            const preReq = history.purchasedPackIds.find(p => p.packId === pack.prerequisitePackId);
            if (!preReq || preReq.purchaseCount === 0) {
                throw new Error(`Prerequisite pack '${pack.prerequisitePackId}' must be purchased first.`);
            }
        }

        // 3. ATOMIC PAYLOAD INJECTION
        const user = await User.findById(userId).session(session);
        const city = await City.findOne({ userId }).session(session);

        if (!user || !city) throw new Error('User profile mismatch during transaction.');

        // A. Gold Injection
        user.premiumCurrency.goldCoins += pack.payout.goldCoins;

        // B. Resource Injection (Bypassing Caps)
        for (const [resKey, amount] of Object.entries(pack.payout.resources)) {
            city.resources[resKey] += amount;
        }

        // C. Item Injection
        for (const item of pack.payout.items) {
            const existingItem = user.premiumInventory.find(i => i.itemType === item.itemType);
            if (existingItem) {
                existingItem.quantity += item.quantity;
            } else {
                user.premiumInventory.push(item);
            }
        }

        // D. Skin Unlocks
        if (pack.payout.skins) {
            for (const skinId of pack.payout.skins) {
                if (!user.unlockedSkinIds.includes(skinId)) {
                    user.unlockedSkinIds.push(skinId);
                }
            }
        }

        // 4. Record History
        if (recordIndex !== -1) {
            history.purchasedPackIds[recordIndex].purchaseCount += 1;
            history.purchasedPackIds[recordIndex].lastPurchasedAt = new Date();
        } else {
            history.purchasedPackIds.push({ packId, purchaseCount: 1 });
        }

        await user.save({ session });
        await city.save({ session });
        await history.save({ session });

        // 5. Success Notification (Mail)
        await InGameMail.create([{
            recipientId: userId,
            senderId: null, // System
            subject: `Invoice: ${pack.name}`,
            body: `Thank you for your purchase, Commander! We have deposited ${pack.payout.goldCoins} Gold Coins and your full resource bundle into your treasury. Your new cosmetics are now available in the customization menu.`,
            isSystem: true
        }], { session });

        await session.commitTransaction();

        // 6. Socket Celebration Alert (Alliance Room)
        if (pack.tierLevel >= 2 && global.io && user.allianceTag) {
            global.io.to(`alliance_${user.allianceTag}`).emit('gold_tier_purchase_alert', {
                username: user.username,
                packName: pack.name
            });
        }

        res.json({ msg: 'Purchase verified. Payload injected.', payout: pack.payout });

        // ALLIANCE GIFT DROP: Hook into successful transaction
        const { generateAllianceGift } = require('../utils/GiftDistributor');
        generateAllianceGift(userId, packId);

    } catch (err) {
        await session.abortTransaction();
        console.error('[Packs] Transaction Failed:', err.message);
        res.status(400).json({ msg: err.message });
    } finally {
        session.endSession();
    }
});

/**
 * POST /api/packs/purchase-flash-sale
 * Validates a contextual flash-sale instance and fulfills the discounted payload.
 */
router.post('/purchase-flash-sale', async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const { instanceId } = req.body;
        const userId = req.headers['x-user-id']; // In prod, get from JWT
        const FlashSaleInstance = require('../models/FlashSale');

        const sale = await FlashSaleInstance.findById(instanceId).session(session);
        if (!sale || sale.userId.toString() !== userId) {
            throw new Error('Flash sale instance not found or unauthorized.');
        }

        if (sale.isPurchased) throw new Error('Offer already claimed.');
        if (sale.expiresAt < new Date()) throw new Error('Offer has expired.');

        const pack = PACK_CATALOG.find(p => p.packId === sale.associatedPackId);
        if (!pack) throw new Error('Associated pack configuration missing.');

        // ATOMIC PAYLOAD INJECTION (Discounted)
        const user = await User.findById(userId).session(session);
        const city = await City.findOne({ userId }).session(session);

        // Deduct discounted price (Mock: just assume payment token or deduct from currency if we had one for sales)
        // For now, we fulfill as if payment was successful.
        
        user.premiumCurrency.goldCoins += pack.payout.goldCoins;
        for (const [resKey, amount] of Object.entries(pack.payout.resources)) {
            city.resources[resKey] += amount;
        }
        for (const item of pack.payout.items) {
            const existing = user.premiumInventory.find(i => i.itemType === item.itemType);
            if (existing) existing.quantity += item.quantity;
            else user.premiumInventory.push(item);
        }
        if (pack.payout.skins) {
            for (const skinId of pack.payout.skins) {
                if (!user.unlockedSkinIds.includes(skinId)) user.unlockedSkinIds.push(skinId);
            }
        }

        sale.isPurchased = true;
        await sale.save({ session });
        await user.save({ session });
        await city.save({ session });

        await InGameMail.create([{
            recipientId: userId,
            subject: `Flash Sale Confirmation: ${pack.name}`,
            body: `Your emergency resupply has arrived! The payload from your limited-time offer has been injected into your stronghold.`,
            isSystem: true
        }], { session });

        await session.commitTransaction();
        res.json({ success: true, msg: 'Flash sale claimed.' });

        // ALLIANCE GIFT DROP: Hook into successful flash sale claim
        const { generateAllianceGift } = require('../utils/GiftDistributor');
        generateAllianceGift(userId, sale.associatedPackId);

    } catch (err) {
        await session.abortTransaction();
        res.status(400).json({ msg: err.message });
    } finally {
        session.endSession();
    }
});

module.exports = router;

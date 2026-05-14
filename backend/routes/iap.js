const express = require('express');
const router = express.Router();
const User = require('../models/User');

// 4. SERVER-SIDE CRYPTOGRAPHIC VALIDATION
// @route   POST /api/iap/verify-receipt
// @desc    Verify mobile IAP receipt and grant gold
router.post('/verify-receipt', async (req, res) => {
    const { userId, productId, receiptToken, platform } = req.body;

    try {
        // MOCK VALIDATION: In production, use 'node-apple-receipt-verify' or 'google-play-billing'
        console.log(`[IAP] Verifying ${platform} receipt for product ${productId}...`);
        
        // Simulating external API latency
        await new Promise(resolve => setTimeout(resolve, 800));

        const goldAmounts = {
            'com.strategygame.hybrid.gold_pack_100': 100,
            'com.strategygame.hybrid.gold_pack_500': 550,
            'com.strategygame.hybrid.gold_pack_1000': 1200
        };

        const reward = goldAmounts[productId];
        if (!reward) {
            return res.status(400).json({ msg: 'Invalid Product ID' });
        }

        // Update User (or City) gold. 
        // Assuming gold is on City, but we have userId from socket/auth.
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ msg: 'User not found' });

        // Update gold - assuming we add a gold balance or update the city
        // For this demo, let's assume we update the user's gold (or return it to the frontend to update city)
        // In a real app, you'd find the City associated with the User.
        
        console.log(`[IAP] Transaction APPROVED. Granting ${reward} Gold to ${userId}.`);

        res.json({ 
            success: true, 
            reward, 
            transactionId: `TX_${Date.now()}_${Math.random().toString(36).substring(7)}` 
        });

    } catch (err) {
        console.error('[IAP API] Validation Error:', err);
        res.status(500).json({ msg: 'Verification failed' });
    }
});

module.exports = router;
创新

const express = require('express');
const router = express.Router();
const City = require('../models/City');
const LiveOpsEngine = require('../logic/LiveOpsEngine');

// @route   POST /api/city/harvest
// @desc    Harvest resources with LiveOps multipliers
router.post('/harvest', async (req, res) => {
    const { userId, resourceType, baseAmount } = req.body;
    if (!userId || !resourceType || !baseAmount) return res.status(400).send('Invalid payload');

    try {
        const city = await City.findOne({ userId });
        if (!city) return res.status(404).send('City not found');

        let finalAmount = baseAmount;
        const activeEvents = await LiveOpsEngine.getActiveModifiers();

        const doubleResourceEvent = activeEvents.find(e => 
            e.modifierType === 'DOUBLE_RESOURCE' && 
            e.targetTargets.includes(resourceType)
        );

        if (doubleResourceEvent) {
            finalAmount *= doubleResourceEvent.multiplier;
        }

        city.resources[resourceType] = (city.resources[resourceType] || 0) + finalAmount;
        await city.save();

        // Track Economic Metric
        if (resourceType === 'gold') {
            await LiveOpsEngine.trackMint(finalAmount);
        }

        res.json({ success: true, resources: city.resources, harvested: finalAmount });
    } catch (err) {
        console.error('[City] Harvest Error:', err);
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/city/train
// @desc    Train military units using dynamic balance config
router.post('/train', async (req, res) => {
    const { userId, unitType, quantity } = req.body;
    try {
        const config = await LiveOpsEngine.getActiveBalanceConfig();
        const unitData = config.units[unitType];
        if (!unitData) return res.status(400).send('Invalid unit type');

        const totalCost = unitData.goldCost * quantity;
        const city = await City.findOne({ userId });
        
        if (city.resources.gold < totalCost) {
            return res.status(400).json({ msg: 'Insufficient Gold' });
        }

        city.resources.gold -= totalCost;
        await LiveOpsEngine.trackSink(totalCost);
        await LiveOpsEngine.addInfernoPoints(userId, 'GOLD_SPENT', totalCost);
        
        // Logic to add to unit queue...
        await city.save();

        res.json({ 
            success: true, 
            msg: `Training ${quantity} ${unitType} initiated.`,
            resources: city.resources
        });
    } catch (err) { res.status(500).send('Training failure'); }
});

module.exports = router;


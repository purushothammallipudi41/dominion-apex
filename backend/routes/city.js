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

        res.json({ success: true, resources: city.resources, harvested: finalAmount });
    } catch (err) {
        console.error('[City] Harvest Error:', err);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
创新

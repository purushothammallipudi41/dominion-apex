const express = require('express');
const router = express.Router();
const CapitalGovernance = require('../models/CapitalGovernance');
const { AllianceTreasury } = require('../models/AllianceTreasury');
const User = require('../models/User');

// @route   GET /api/governance/status
// @desc    Get current server governance and siege status
router.get('/status', async (req, res) => {
    try {
        let gov = await CapitalGovernance.findOne();
        if (!gov) {
            // Initial seed if not exists
            gov = new CapitalGovernance({
                nextSiegeWindow: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24h from now
            });
            await gov.save();
        }
        res.json(gov);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/governance/set-global-tax
// @desc    Governor sets the global market tax rate
router.post('/set-global-tax', async (req, res) => {
    const { userId, taxRate } = req.body;
    try {
        const gov = await CapitalGovernance.findOne();
        if (!gov || gov.currentGovernorId?.toString() !== userId) {
            return res.status(403).json({ msg: 'Only the Regional Governor can set global taxes.' });
        }

        if (taxRate < 0.01 || taxRate > 0.15) {
            return res.status(400).json({ msg: 'Tax rate must be between 1% and 15%.' });
        }

        gov.globalTaxRate = taxRate;
        await gov.save();

        req.app.get('io').emit('governance_update', gov);
        res.json({ success: true, globalTaxRate: gov.globalTaxRate });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/governance/issue-edict
// @desc    Governor spends capital resources to debuff a rival alliance
router.post('/issue-edict', async (req, res) => {
    const { userId, targetAllianceTag } = req.body;
    try {
        const gov = await CapitalGovernance.findOne();
        if (!gov || gov.currentGovernorId?.toString() !== userId) {
            return res.status(403).json({ msg: 'Only the Regional Governor can issue edicts.' });
        }

        // Logic to spend Capital Treasury resources (Assume a fixed cost for now)
        // For simplicity, we check if the Governor's alliance treasury has enough gold
        const governor = await User.findById(userId);
        const treasury = await AllianceTreasury.findOne({ allianceTag: governor.allianceTag });

        if (!treasury || treasury.balance.gold < 50000) {
            return res.status(400).json({ msg: 'Insufficient Capital Treasury reserves (50,000 Gold).' });
        }

        treasury.balance.gold -= 50000;
        await treasury.save();

        // Apply Debuff
        gov.serverDebuffs.push({
            targetAllianceTag,
            debuffType: 'COLLECTION_PENALTY',
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24h
        });

        await gov.save();
        req.app.get('io').emit('governance_update', gov);
        res.json({ success: true, edictIssued: true });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

module.exports = router;


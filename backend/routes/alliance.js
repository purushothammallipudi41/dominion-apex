const express = require('express');
const router = express.Router();
const AllianceTech = require('../models/AllianceTech');
const City = require('../models/City');
const User = require('../models/User');

// @route   GET /api/alliance/tech/:allianceTag
// @desc    Get alliance tech state
router.get('/tech/:allianceTag', async (req, res) => {
    try {
        let tech = await AllianceTech.findOne({ allianceTag: req.params.allianceTag });
        if (!tech) {
            tech = new AllianceTech({ allianceTag: req.params.allianceTag });
            await tech.save();
        }
        res.json(tech);
    } catch (err) {
        res.status(500).send('Server error');
    }
});

// @route   POST /api/alliance/contribute-tech
// @desc    Contribute resources to alliance research
router.post('/contribute-tech', async (req, res) => {
    const { userId, allianceTag, amount, resourceType } = req.body;
    try {
        const city = await City.findOne({ userId });
        if (!city || city.resources[resourceType] < amount) {
            return res.status(400).json({ msg: 'Insufficient resources' });
        }

        let tech = await AllianceTech.findOne({ allianceTag });
        if (!tech) tech = new AllianceTech({ allianceTag });

        // Deduct from player
        city.resources[resourceType] -= amount;
        await city.save();

        // Credit to alliance
        tech.currentResearch.investedResources += amount;
        
        // Check for completion
        if (tech.currentResearch.investedResources >= tech.currentResearch.targetCost) {
            const techMapping = {
                'HARDENED_WALLS': 'hardenedWalls',
                'FORCED_MARCH': 'forcedMarch',
                'FORGED_STEEL': 'forgedSteel'
            };
            const field = techMapping[tech.currentResearch.techName];
            if (field) tech.techLevels[field] += 1;
            
            // Reset for next research (Mock: just clear for now)
            tech.currentResearch.investedResources = 0;
            tech.currentResearch.techName = 'NONE';
        }

        await tech.save();
        res.json(tech);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server error');
    }
});

// Utility for global stat injection
router.getAllianceBonus = async (allianceTag) => {
    try {
        const tech = await AllianceTech.findOne({ allianceTag });
        if (!tech) return { walls: 1, speed: 1 };
        return {
            walls: 1 + (tech.techLevels.hardenedWalls * 0.1),
            speed: 1 + (tech.techLevels.forcedMarch * 0.05)
        };
    } catch (err) {
        return { walls: 1, speed: 1 };
    }
};

const AllianceAchievement = require('../models/AllianceAchievement');
const Alliance = require('../models/Alliance');

// @route   GET /api/alliance/achievements/:allianceTag
// @desc    Get alliance achievements and banner config
router.get('/achievements/:allianceTag', async (req, res) => {
    try {
        let stats = await AllianceAchievement.findOne({ allianceTag: req.params.allianceTag });
        if (!stats) {
            stats = new AllianceAchievement({ 
                allianceTag: req.params.allianceTag,
                unlockedComponents: ['DEFAULT_BG', 'DEFAULT_EMBLEM', 'DEFAULT_BORDER']
            });
            await stats.save();
        }
        res.json(stats);
    } catch (err) {
        res.status(500).send('Server error');
    }
});

// @route   POST /api/alliance/update-banner
// @desc    Update alliance banner configuration
router.post('/update-banner', async (req, res) => {
    const { userId, allianceTag, background, emblem, border } = req.body;
    try {
        // 3. BANNER EDITOR API: Validate leader credentials
        const alliance = await Alliance.findOne({ tag: allianceTag });
        if (!alliance || alliance.leaderId.toString() !== userId) {
            return res.status(403).json({ msg: 'Only the Alliance Leader can update the banner.' });
        }

        const stats = await AllianceAchievement.findOne({ allianceTag });
        if (!stats) return res.status(404).json({ msg: 'Achievement record not found.' });

        // Verify ownership of asset IDs
        const assets = [background, emblem, border];
        for (const asset of assets) {
            if (!stats.unlockedComponents.includes(asset)) {
                return res.status(400).json({ msg: `Asset ${asset} is not unlocked.` });
            }
        }

        // Update profile
        stats.bannerConfig = { background, emblem, border };
        await stats.save();

        res.json({ msg: 'Banner updated successfully', config: stats.bannerConfig });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server error');
    }
});

module.exports = router;

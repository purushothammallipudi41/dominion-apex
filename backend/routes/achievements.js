const express = require('express');
const router = express.Router();
const AchievementTree = require('../models/AchievementTree');

// 3. SLOT SELECTION ROUTING API
router.post('/update-showcase', async (req, res) => {
    const { userId, badgeIds, gateBadgeId } = req.body;

    try {
        const tree = await AchievementTree.findOne({ userId });
        if (!tree) return res.status(404).json({ msg: 'Achievement record not found' });

        // Validate badgeIds
        if (badgeIds) {
            const allUnlocked = badgeIds.every(id => tree.unlockedNodes.includes(id));
            if (!allUnlocked) {
                return res.status(400).json({ msg: 'Contains locked badges' });
            }
            if (badgeIds.length > 4) {
                return res.status(400).json({ msg: 'Max 4 showcase slots allowed' });
            }
            tree.activeShowcase = badgeIds;
        }

        // Validate gateBadgeId
        if (gateBadgeId) {
            if (!tree.unlockedNodes.includes(gateBadgeId)) {
                return res.status(400).json({ msg: 'Gate badge is locked' });
            }
            tree.activeGateBadge = gateBadgeId;
        }

        await tree.save();
        res.json({ success: true, tree });

    } catch (err) {
        console.error('[Achievements] Update error:', err);
        res.status(500).send('Server error');
    }
});

module.exports = router;


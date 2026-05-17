const express = require('express');
const router = express.Router();
const { User, AVATAR_CATALOG } = require('../models/User');
const City = require('../models/City');
const BountyHunterStats = require('../models/BountyHunterStats');

let profileCache = new Map(); // targetUserId -> { data, expiresAt }

/**
 * GET /api/profile/inspect/:targetUserId
 * Aggregates combat metrics, forces, and server rankings for a specific player.
 */
router.get('/inspect/:targetUserId', async (req, res) => {
    try {
        const { targetUserId } = req.params;
        const now = Date.now();

        if (profileCache.has(targetUserId)) {
            const entry = profileCache.get(targetUserId);
            if (now < entry.expiresAt) return res.json(entry.data);
        }

        // 1. Core Data Retrieval
        const user = await User.findById(targetUserId).select('username currentAvatarId allianceTag vipTier');
        const city = await City.findOne({ userId: targetUserId });
        const stats = await BountyHunterStats.findOne({ userId: targetUserId });

        if (!user || !city) return res.status(404).json({ msg: 'Commander identity not found.' });

        // 2. Aggregate Military Power
        const activeForces = {
            infantry: city.military.infantry,
            cavalry: city.military.cavalry,
            archers: city.military.archers,
            total: city.military.infantry + city.military.cavalry + city.military.archers
        };
        const powerWeight = (activeForces.infantry * 1) + (activeForces.cavalry * 1.5) + (activeForces.archers * 1.2);

        // 3. Dynamic Ranking Computations (Force Ranking)
        // Note: In high-scale prod, these would be cached in Redis/ZSet.
        // For this architecture, we perform a sub-query count.
        const forceRanking = await City.countDocuments({
            $expr: {
                $gt: [
                    { $add: [
                        { $multiply: ["$military.infantry", 1] },
                        { $multiply: ["$military.cavalry", 1.5] },
                        { $multiply: ["$military.archers", 1.2] }
                    ] },
                    powerWeight
                ]
            }
        }) + 1;

        // 4. Kill Ranking Computation
        const lifetimeKills = stats ? stats.lifetimeForceKills : 0;
        const killRanking = await BountyHunterStats.countDocuments({
            lifetimeForceKills: { $gt: lifetimeKills }
        }) + 1;

        const avatar = AVATAR_CATALOG.find(a => a.avatarId === user.currentAvatarId) || AVATAR_CATALOG[0];

        const payload = {
            userId: user._id,
            username: user.username,
            allianceTag: user.allianceTag,
            avatarUrl: avatar.assetUrl,
            vipLevel: user.vipTier.level,
            activeForces,
            powerWeight,
            forceRanking,
            lifetimeKills,
            killRanking
        };

        // 5. Cache for 30 seconds
        profileCache.set(targetUserId, {
            data: payload,
            expiresAt: now + 30000
        });

        res.json(payload);
    } catch (err) {
        console.error('[Profile Inspector] Error:', err);
        res.status(500).json({ msg: 'Imperial record retrieval failed.' });
    }
});

module.exports = router;

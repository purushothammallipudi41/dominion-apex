const User = require('../models/User');
const City = require('../models/City');
const InvasiveUserShadow = require('../models/InvasiveUserShadow');

/**
 * Cross-Realm Migration Tunnel
 * Manages player state routing and shadow document instantiation.
 */
async function clonePlayerStateToTargetRealm(userId, targetServerId) {
    try {
        const user = await User.findById(userId);
        const city = await City.findOne({ userId });

        if (!user || !city) throw new Error('Source character data missing');

        // 1. Export state
        const statePayload = {
            userId: user._id,
            originServerId: process.env.SERVER_ID || 'SERVER_01',
            username: user.username,
            heroState: user.heroState, // Assuming heroState exists on User
            military: {
                infantry: city.military.infantry,
                cavalry: city.military.cavalry,
                archers: city.military.archers
            },
            techBuffs: user.allianceTechBuffs || {}
        };

        // 2. Instantiate Shadow on Target Realm
        // In a real multi-server env, this would be an API call to the target cluster.
        // For this architecture, we simulate the cross-cluster write.
        await InvasiveUserShadow.findOneAndUpdate(
            { userId: user._id },
            statePayload,
            { upsert: true, new: true }
        );

        // 3. Mark Source as READ-ONLY
        user.statusFlags = user.statusFlags || [];
        if (!user.statusFlags.includes('READ_ONLY_IN_TRANSIT')) {
            user.statusFlags.push('READ_ONLY_IN_TRANSIT');
            await user.save();
        }

        console.log(`[CrossRealm] Bridge Established for ${user.username} to ${targetServerId}`);
        return true;
    } catch (err) {
        console.error('[CrossRealm] Bridge Failure:', err);
        return false;
    }
}

module.exports = {
    clonePlayerStateToTargetRealm
};

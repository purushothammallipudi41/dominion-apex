const User = require('../models/User');

const VIP_MODIFIER_MATRIX = {
    0: { marchSpeed: 1.0, gathering: 1.0, construction: 1.0 },
    1: { marchSpeed: 1.02, gathering: 1.05, construction: 1.0 },
    2: { marchSpeed: 1.04, gathering: 1.07, construction: 1.0 },
    3: { marchSpeed: 1.06, gathering: 1.10, construction: 0.98 },
    4: { marchSpeed: 1.08, gathering: 1.12, construction: 0.96 },
    5: { marchSpeed: 1.10, gathering: 1.15, construction: 0.94 },
    10: { marchSpeed: 1.15, gathering: 1.25, construction: 0.90 }
};

/**
 * Get active VIP modifiers for a player
 * @param {string} userId 
 * @returns {Object} Modifiers profile
 */
async function getPlayerVipModifiers(userId) {
    const user = await User.findById(userId);
    if (!user || !user.vipTier.activeUntil || new Date(user.vipTier.activeUntil) < new Date()) {
        return VIP_MODIFIER_MATRIX[0];
    }

    const level = user.vipTier.level;
    // Fallback to nearest lower defined level if exact not found
    const levels = Object.keys(VIP_MODIFIER_MATRIX).map(Number).sort((a, b) => b - a);
    const activeLevel = levels.find(l => l <= level) || 0;
    
    return VIP_MODIFIER_MATRIX[activeLevel];
}

module.exports = {
    getPlayerVipModifiers,
    VIP_MODIFIER_MATRIX
};


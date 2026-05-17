const User = require('../models/User');

/**
 * Middleware to track and update daily login streaks
 */
async function checkDailyLoginStreak(req, res, next) {
    // Assume req.user is populated by previous auth middleware
    if (!req.user || !req.user.id) return next();

    try {
        const user = await User.findById(req.user.id);
        if (!user) return next();

        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        
        if (!user.vipTier.lastLoginDate) {
            // First time login
            user.vipTier.loginStreakCount = 1;
            user.vipTier.lastLoginDate = now;
            user.vipTier.claimedToday = false;
        } else {
            const lastLogin = new Date(user.vipTier.lastLoginDate);
            const lastLoginDay = new Date(lastLogin.getFullYear(), lastLogin.getMonth(), lastLogin.getDate());
            
            const diffTime = today - lastLoginDay;
            const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

            if (diffDays === 1) {
                // Consecutive Day Login
                user.vipTier.loginStreakCount = Math.min(user.vipTier.loginStreakCount + 1, 7);
                user.vipTier.lastLoginDate = now;
                user.vipTier.claimedToday = false;
            } else if (diffDays > 1) {
                // Streak Broken
                user.vipTier.loginStreakCount = 1;
                user.vipTier.lastLoginDate = now;
                user.vipTier.claimedToday = false;
            }
            // If diffDays === 0 (Same day login), do nothing
        }

        await user.save();
        next();
    } catch (err) {
        console.error('[StreakMiddleware] Error:', err);
        next();
    }
}

module.exports = { checkDailyLoginStreak };


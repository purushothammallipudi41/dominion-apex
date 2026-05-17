const cron = require('node-cron');
const User = require('../models/User');

/**
 * Midnight Reset Job for VIP Daily Claims
 * Runs at 00:00 every day
 */
cron.schedule('0 0 * * *', async () => {
    console.log('[VIP-Cron] Starting midnight reset sweep...');
    try {
        const result = await User.updateMany(
            { "vipTier.claimedToday": true },
            { $set: { "vipTier.claimedToday": false } }
        );
        console.log(`[VIP-Cron] Successfully reset ${result.modifiedCount} claim windows.`);
    } catch (err) {
        console.error('[VIP-Cron] Reset sweep failed:', err);
    }
});

console.log('[VIP-Cron] Scheduler initialized: 0 0 * * *');


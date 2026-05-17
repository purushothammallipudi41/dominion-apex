const cron = require('node-cron');
const InGameMail = require('../models/InGameMail');

async function executeMailboxGarbageCollection() {
    console.log('[Cron] Starting Mailbox Garbage Collection...');
    const now = Date.now();
    const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

    try {
        // Rule A: Read mail older than 7 days
        const resultRead = await InGameMail.deleteMany({
            isRead: true,
            createdAt: { $lte: sevenDaysAgo }
        });
        console.log(`[Cron] Purged \${resultRead.deletedCount} read mails older than 7 days.`);

        // Rule B: Unread system logs (ECONOMY, SYSTEM) older than 30 days
        const resultUnreadSys = await InGameMail.deleteMany({
            category: { $in: ['ECONOMY', 'SYSTEM', 'COMBAT', 'ALLIANCE'] },
            createdAt: { $lte: thirtyDaysAgo }
        });
        console.log(`[Cron] Purged \${resultUnreadSys.deletedCount} extremely old mails (older than 30 days) regardless of read status.`);
        
    } catch (err) {
        console.error('[Cron] Error during mailbox garbage collection:', err);
    }
}

function initCleanupCron() {
    // Only run on the primary instance if scaled horizontally
    if (process.env.NODE_APP_INSTANCE === '0' || !process.env.NODE_APP_INSTANCE) {
        console.log('[Cron] Initializing Mailbox Cleanup Job (03:00 AM daily)...');
        // Run every day at 03:00 AM server time
        cron.schedule('0 3 * * *', executeMailboxGarbageCollection);
    } else {
        console.log('[Cron] Bypassing Mailbox Cleanup on secondary worker thread.');
    }
}

module.exports = {
    executeMailboxGarbageCollection,
    initCleanupCron
};


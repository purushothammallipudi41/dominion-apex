const cron = require('node-cron');
const { exec } = require('child_process');
const path = require('path');

/**
 * Backup Scheduler
 * Runs every night at 02:00 AM
 */
cron.schedule('0 2 * * *', () => {
    console.log('[BackupCron] Starting scheduled nightly backup...');
    
    const scriptPath = path.join(__dirname, '../scripts/backup-db.sh');
    
    exec(`bash ${scriptPath}`, (error, stdout, stderr) => {
        if (error) {
            console.error(`[BackupCron] Backup Error: ${error.message}`);
            return;
        }
        if (stderr) {
            console.warn(`[BackupCron] Backup Warning: ${stderr}`);
        }
        console.log(`[BackupCron] Backup Success:\n${stdout}`);
    });
});

console.log('[BackupCron] Nightly Database Backup scheduled for 02:00 AM.');

const { exec } = require('child_process');
const TelemetryLog = require('../models/TelemetryLog');

// 1. COMPONENT DISK VERIFIER: Background loop every 15 minutes
setInterval(async () => {
    console.log('[SRE] Running automated storage health check...');

    exec('df -h /', async (error, stdout, stderr) => {
        if (error) {
            console.error(`[SRE] df execution error: ${error}`);
            return;
        }

        // Parse df output
        const lines = stdout.trim().split('\n');
        const driveInfo = lines[1].split(/\s+/);
        const usedPercentage = parseInt(driveInfo[4].replace('%', ''));
        const availableSpace = 100 - usedPercentage;

        console.log(`[SRE] Disk available: ${availableSpace}%`);

        if (availableSpace < 15) {
            const warning = new TelemetryLog({
                source: 'SERVER',
                type: 'DISK_ALERT',
                message: `CRITICAL STORAGE WARNING: Disk space at ${availableSpace}% availability. Log rotation or disk expansion required immediately.`,
                metrics: {
                    memoryUsage: availableSpace // Using memory field for disk metrics temporarily
                }
            });
            await warning.save();
            console.error('[SRE] !!! CRITICAL STORAGE ALERT LOGGED !!!');
        }
    });
}, 15 * 60 * 1000);


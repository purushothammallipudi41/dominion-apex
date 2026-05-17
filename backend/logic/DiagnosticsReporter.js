const TelemetryLog = require('../models/TelemetryLog');
const EconomicAudit = require('../models/EconomicAudit');
const User = require('../models/User');

// 2. METRICS COMPILATION LOOPS
async function generateDailyReport() {
    try {
        const now = new Date();
        const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

        // A. Telemetry Metrics
        const errorCount = await TelemetryLog.countDocuments({ 
            type: 'ERROR', 
            createdAt: { $gte: yesterday } 
        });
        
        const diskAlerts = await TelemetryLog.countDocuments({
            type: 'DISK_ALERT',
            createdAt: { $gte: yesterday }
        });

        const latencyLogs = await TelemetryLog.find({
            type: 'METRIC',
            createdAt: { $gte: yesterday }
        }).limit(100);
        
        const avgLatency = latencyLogs.length > 0 
            ? latencyLogs.reduce((acc, log) => acc + (log.metrics.latencyMs || 0), 0) / latencyLogs.length 
            : 0;

        // B. Economic Metrics
        const audit = await EconomicAudit.findOne().sort({ createdAt: -1 });
        
        // C. User Metrics
        const newUsers = await User.countDocuments({ createdAt: { $gte: yesterday } });
        const activeUsers = await User.countDocuments({ lastLogin: { $gte: yesterday } });

        return {
            timestamp: now,
            errorCount,
            diskAlerts,
            avgLatency: avgLatency.toFixed(2),
            goldMinted: audit ? audit.totalGoldMinted.toLocaleString() : '0',
            goldSunk: audit ? audit.totalGoldSunk.toLocaleString() : '0',
            activeGoldPool: audit ? audit.activeGoldPoolSize.toLocaleString() : '0',
            newUsers,
            activeUsers,
            inflationRatio: audit ? (audit.totalGoldMinted / (audit.totalGoldSunk || 1)).toFixed(2) : '0.00'
        };
    } catch (err) {
        console.error('[Diagnostics] Report generation failed:', err);
        return null;
    }
}

module.exports = {
    generateDailyReport
};


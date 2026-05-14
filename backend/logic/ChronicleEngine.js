const WorldLog = require('../models/WorldLog');

/**
 * 2. NON-BLOCKING LOGGER MIDDLEWARE
 * Hook this asynchronously into server-side scripts.
 */
async function logWorldEvent(type, metadata) {
    // Execute in setImmediate to ensure it's truly non-blocking for the main tick loop
    setImmediate(async () => {
        try {
            const logEntry = new WorldLog({
                type,
                attackerAlliance: metadata.attackerAlliance,
                defenderAlliance: metadata.defenderAlliance,
                coordinates: metadata.coordinates,
                summaryText: metadata.summaryText
            });
            await logEntry.save();
            console.log(`[Chronicle] Event logged: ${type}`);
        } catch (err) {
            console.error('[Chronicle] Logging Error:', err);
        }
    });
}

module.exports = { logWorldEvent };
创新

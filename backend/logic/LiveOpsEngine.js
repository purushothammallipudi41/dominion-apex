const FeatureFlag = require('../models/FeatureFlag');

global.featureFlags = {};

// 2. MEMORY CACHE FAST-PATH
async function loadFeatureFlagsIntoCache() {
    try {
        const flags = await FeatureFlag.find({});
        const cache = {};
        flags.forEach(f => {
            cache[f.flagKey] = {
                isEnabled: f.isEnabled,
                maintenanceMessage: f.maintenanceMessage
            };
        });
        global.featureFlags = cache;
        console.log('[LiveOps] Feature flags synchronized to memory cache.');
    } catch (err) {
        console.error('[LiveOps] Flag sync failure:', err);
    }
}

// Initial load
loadFeatureFlagsIntoCache();

// Periodic refresh every 30 seconds
setInterval(loadFeatureFlagsIntoCache, 30000);

module.exports = {
    loadFeatureFlagsIntoCache
};


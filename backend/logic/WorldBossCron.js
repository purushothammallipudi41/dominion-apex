const cron = require('node-cron');
const WorldBoss = require('../models/WorldBoss');

// 2. SPAWNER CRON AUTOMATION: Every 12 hours
cron.schedule('0 */12 * * *', async () => {
    console.log('[WorldBoss] Orchestrating new overworld raid event...');

    try {
        // A. Expire old bosses
        await WorldBoss.updateMany(
            { status: 'ACTIVE', expiryTime: { $lt: new Date() } },
            { status: 'EXPIRED' }
        );

        // B. Generate new Boss
        const bossId = `BOSS_${Date.now()}`;
        const tier = Math.floor(Math.random() * 5) + 1;
        const maxHealth = tier * 100000;
        
        // Pick random coords (assuming map limits 0-5000)
        const x = Math.floor(Math.random() * 4000) + 500;
        const y = Math.floor(Math.random() * 4000) + 500;

        const newBoss = new WorldBoss({
            bossId,
            x,
            y,
            maxHealth,
            currentHealth: maxHealth,
            tier,
            expiryTime: new Date(Date.now() + 4 * 60 * 60 * 1000), // 4 hour lifespan
            status: 'ACTIVE'
        });

        await newBoss.save();
        console.log(`[WorldBoss] Spawned Tier ${tier} Boss at (${x}, ${y}). ID: ${bossId}`);

        // Broadcast to all players (if IO is globally available or via event)
        // process.emit('world_boss_spawned', newBoss);

    } catch (err) {
        console.error('[WorldBoss] Spawner failure:', err);
    }
});


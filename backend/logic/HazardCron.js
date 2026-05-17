const cron = require('node-cron');
const MapHazard = require('../models/MapHazard');

// 2. RECURRENT CRON GENERATOR: Every 6 hours
cron.schedule('0 */6 * * *', async () => {
    console.log('[Hazard] Cycling environmental state...');

    try {
        // A. Dissipate old hazards
        await MapHazard.updateMany(
            { status: 'ACTIVE', expiryTime: { $lt: new Date() } },
            { status: 'DISSIPATED' }
        );

        // B. Pick random unoccupied sector (Assuming 5000x5000 map)
        const hazardId = `HZ_${Date.now()}`;
        const types = ['WILDFIRE', 'DUST_STORM', 'VOLCANIC_CREEP'];
        const type = types[Math.floor(Math.random() * types.length)];
        
        const originX = Math.floor(Math.random() * 4500) + 250;
        const originY = Math.floor(Math.random() * 4500) + 250;
        const radius = Math.floor(Math.random() * 5) + 3; // 3-7 tiles

        const newHazard = new MapHazard({
            hazardId,
            type,
            originX,
            originY,
            radius: radius * 50, // Multiply by tile size (50px)
            expiryTime: new Date(Date.now() + 4 * 60 * 60 * 1000), // 4 hour lifespan
            status: 'ACTIVE'
        });

        await newHazard.save();
        console.log(`[Hazard] Spawned ${type} at (${originX}, ${originY}). ID: ${hazardId}`);

        // Broadcast to all clients (via internal event trigger or direct IO if passed)
        // require('../server').broadcastHazardState(); 

    } catch (err) {
        console.error('[Hazard] Spawner failure:', err);
    }
});


const LiveOpsEvent = require('../models/LiveOpsEvent');
const io = require('../server'); // Assuming we can export io from server.js or pass it in

class LiveOpsEngine {
    constructor() {
        this.activeModifiers = [];
        this.io = null;
    }

    setIO(ioInstance) {
        this.io = ioInstance;
    }

    async getActiveModifiers() {
        return this.activeModifiers;
    }

    async updateCache() {
        try {
            const now = new Date();
            // Find events that should be active
            const events = await LiveOpsEvent.find({
                startTime: { $lte: now },
                endTime: { $gt: now },
                status: { $in: ['SCHEDULED', 'ACTIVE'] }
            });

            const newlyActivated = events.filter(e => e.status === 'SCHEDULED');
            
            // Update status to ACTIVE for new events
            for (let event of newlyActivated) {
                event.status = 'ACTIVE';
                await event.save();
                // Broadcast state shift
                if (this.io) {
                    this.io.emit('event_state_shift', event);
                }
            }

            // Also mark expired ones
            await LiveOpsEvent.updateMany({
                endTime: { $lte: now },
                status: 'ACTIVE'
            }, { status: 'EXPIRED' });

            this.activeModifiers = events;
        } catch (err) {
            console.error('[LiveOps] Cache Update Error:', err);
        }
    }

    startEngine() {
        this.updateCache();
        setInterval(() => this.updateCache(), 60000); // 60s
    }
}

const engine = new LiveOpsEngine();
module.exports = engine;
创新

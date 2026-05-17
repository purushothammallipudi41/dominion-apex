const mongoose = require('mongoose');

const ServerDiagnosticsSchema = new mongoose.Schema({
    timestamp: { 
        type: Date, 
        default: Date.now, 
        index: true 
    },
    memoryFootprint: {
        heapUsed: Number,
        heapTotal: Number,
        rss: Number,
        external: Number
    },
    activeConnectionsCount: Number,
    tickerLoopDeltaTimeMs: Number, // Measured frame delay (Target 33.33ms)
    processedPacketsPerSecond: Number,
    thrashingSockets: [{
        socketId: String,
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        packetVolumePerSecond: Number
    }],
    isCriticalDegradation: { type: Boolean, default: false }
}, { timestamps: false });

// 48-HOUR TTL INDEX: Automatically purge high-velocity logs to keep the DB lean.
ServerDiagnosticsSchema.index({ timestamp: 1 }, { expireAfterSeconds: 172800 });

module.exports = mongoose.model('ServerDiagnostics', ServerDiagnosticsSchema);

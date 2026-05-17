const ServerDiagnostics = require('../models/ServerDiagnostics');
const mongoose = require('mongoose');

let lastTickTime = performance.now();
let tickerDriftHistory = [];
let packetCounters = new Map(); // socketId -> count
let totalPacketsInLastInterval = 0;

/**
 * DiagnosticsEngine
 * Handles real-time telemetry tracking and performance drift inspection.
 */
class DiagnosticsEngine {
    constructor() {
        this.logInterval = setInterval(() => this.flushDiagnostics(), 10000);
        this.packetResetInterval = setInterval(() => this.resetPacketCounters(), 1000);
    }

    /**
     * Records a ticker frame execution and calculates drift.
     */
    recordTickerFrame() {
        const now = performance.now();
        const delta = now - lastTickTime;
        lastTickTime = now;
        
        tickerDriftHistory.push(delta);
        if (tickerDriftHistory.length > 300) tickerDriftHistory.shift(); // Keep last 10s at 30Hz
    }

    /**
     * Records an incoming packet from a socket.
     */
    recordInboundPacket(socketId, userId) {
        totalPacketsInLastInterval++;
        const current = packetCounters.get(socketId) || { count: 0, userId };
        current.count++;
        packetCounters.set(socketId, current);
    }

    resetPacketCounters() {
        packetCounters.clear();
        totalPacketsInLastInterval = 0;
    }

    async flushDiagnostics() {
        try {
            const mem = process.memoryUsage();
            const avgDrift = tickerDriftHistory.length > 0 
                ? tickerDriftHistory.reduce((a, b) => a + b, 0) / tickerDriftHistory.length 
                : 33.33;

            const thrashing = [];
            for (const [socketId, data] of packetCounters.entries()) {
                if (data.count > 40) {
                    thrashing.push({
                        socketId,
                        userId: data.userId,
                        packetVolumePerSecond: data.count
                    });
                }
            }

            // Get active connection count from io if possible, 
            // but we'll assume it's passed or tracked globally.
            const activeConnections = global.io ? global.io.engine.clientsCount : 0;

            await ServerDiagnostics.create({
                memoryFootprint: {
                    heapUsed: mem.heapUsed,
                    heapTotal: mem.heapTotal,
                    rss: mem.rss,
                    external: mem.external
                },
                activeConnectionsCount: activeConnections,
                tickerLoopDeltaTimeMs: avgDrift,
                processedPacketsPerSecond: totalPacketsInLastInterval,
                thrashingSockets: thrashing,
                isCriticalDegradation: avgDrift > 38
            });

            if (avgDrift > 38) {
                console.warn(`[Diagnostics] TICK_RATE_DEGRADATION: Avg delta \${avgDrift.toFixed(2)}ms`);
            }

        } catch (err) {
            console.error('[Diagnostics] Flush error:', err);
        }
    }
}

const engine = new DiagnosticsEngine();
module.exports = engine;

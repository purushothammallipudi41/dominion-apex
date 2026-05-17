const { performance } = require('perf_hooks');

/**
 * LatencyMonitor.js
 * In-memory telemetry tracker for real-time network performance metrics.
 */

const connectionTelemetry = new Map();
const MAX_SAMPLES = 20;

function initializeTelemetry(socketId) {
    connectionTelemetry.set(socketId, {
        rttHistory: [],
        avgRtt: 0,
        jitter: 0,
        packetDropCount: 0,
        lastPingSentAt: 0
    });
}

function recordRtt(socketId, rtt) {
    const stats = connectionTelemetry.get(socketId);
    if (!stats) return;

    stats.rttHistory.push(rtt);
    if (stats.rttHistory.length > MAX_SAMPLES) {
        stats.rttHistory.shift(); // Ring-buffer
    }

    stats.avgRtt = stats.rttHistory.reduce((a, b) => a + b, 0) / stats.rttHistory.length;
    stats.jitter = calculateNetworkJitter(stats.rttHistory);
}

function calculateNetworkJitter(rttHistory) {
    if (rttHistory.length < 2) return 0;
    let totalVariation = 0;
    for (let i = 1; i < rttHistory.length; i++) {
        totalVariation += Math.abs(rttHistory[i] - rttHistory[i - 1]);
    }
    return totalVariation / (rttHistory.length - 1);
}

function getTelemetry(socketId) {
    return connectionTelemetry.get(socketId);
}

function clearTelemetry(socketId) {
    connectionTelemetry.delete(socketId);
}

module.exports = {
    initializeTelemetry,
    recordRtt,
    getTelemetry,
    clearTelemetry
};

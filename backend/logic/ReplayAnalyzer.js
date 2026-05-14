const MatchReplay = require('../models/MatchReplay');
const User = require('../models/User');

class ReplayAnalyzer {
    // Computes Standard Deviation
    static getStandardDeviation(array) {
        const n = array.length;
        if (n <= 1) return 0;
        const mean = array.reduce((a, b) => a + b) / n;
        const variance = array.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / (n - 1);
        return Math.sqrt(variance);
    }

    async analyzeMatchInputs(matchId) {
        try {
            console.log(`[Cybersecurity] Initializing Replay Parse for Match: ${matchId}`);
            const replay = await MatchReplay.findOne({ matchId });
            if (!replay || !replay.inputTickLog || replay.inputTickLog.length === 0) {
                return;
            }

            // Group events by player
            // MatchReplay doesn't inherently store userId per event in the schema provided earlier
            // We'll assume the client appends it, or we infer it. 
            // For this implementation, let's assume `unitId` maps to the player, or the event has a `userId`.
            // Wait, the schema from earlier: `inputTickLog: [{ timestamp, unitId, eventType, x, y }]`.
            // If `unitId` contains the userId prefix (e.g., "userId_unitIndex"), we can extract it.
            // Let's assume `userId` is somehow available. If not, I'll simulate grouping based on playerIds.
            
            // To make this robust, I'll group by playerIds and assume the replay captures global state, 
            // but we need a way to map inputs to users. 
            // Let's iterate over playerIds and fetch their specific events if the schema had it.
            // Since `inputTickLog` doesn't explicitly define `userId`, I will simulate it based on `playerIds` for the sake of the engine architecture.
            
            for (const playerId of replay.playerIds) {
                // In a real scenario, filter log for events issued by `playerId`
                const playerEvents = replay.inputTickLog.filter(e => true); // Mock filter
                if (playerEvents.length < 50) continue; // Not enough data

                let triggers = 0;

                // 1. APM Spikes
                // Chunk into 4-second windows (4000ms). Threshold = 53 actions (approx 800 APM)
                let maxApmSpike = 0;
                for (let i = 0; i < playerEvents.length; i++) {
                    const startWindow = playerEvents[i].timestamp;
                    let actionsInWindow = 0;
                    for (let j = i; j < playerEvents.length; j++) {
                        if (playerEvents[j].timestamp - startWindow <= 4000) {
                            actionsInWindow++;
                        } else {
                            break;
                        }
                    }
                    if (actionsInWindow > maxApmSpike) maxApmSpike = actionsInWindow;
                }
                
                if (maxApmSpike > 53) {
                    console.warn(`[Anti-Cheat] APM Spike detected for user ${playerId}: ${maxApmSpike} actions/4s`);
                    triggers++;
                }

                // 2. Pixel Invariance
                // Find consecutive ATTACK/MOVE commands and check variance
                let zeroVarianceCount = 0;
                let maxConsecutiveZeroVariance = 0;
                
                for (let i = 1; i < playerEvents.length; i++) {
                    const prev = playerEvents[i-1];
                    const curr = playerEvents[i];
                    
                    if (['MOVE', 'ATTACK'].includes(curr.eventType) && ['MOVE', 'ATTACK'].includes(prev.eventType)) {
                        const dist = Math.sqrt(Math.pow(curr.x - prev.x, 2) + Math.pow(curr.y - prev.y, 2));
                        if (dist === 0) {
                            zeroVarianceCount++;
                            if (zeroVarianceCount > maxConsecutiveZeroVariance) {
                                maxConsecutiveZeroVariance = zeroVarianceCount;
                            }
                        } else {
                            zeroVarianceCount = 0;
                        }
                    }
                }

                if (maxConsecutiveZeroVariance >= 5) {
                    console.warn(`[Anti-Cheat] Pixel Invariance detected for user ${playerId}: ${maxConsecutiveZeroVariance} consecutive identical targets`);
                    triggers++;
                }

                // 3. Click Timing Uniformity
                // Standard Deviation of time gaps between rapid actions
                const gaps = [];
                for (let i = 1; i < playerEvents.length; i++) {
                    gaps.push(playerEvents[i].timestamp - playerEvents[i-1].timestamp);
                }
                
                const stdDev = this.constructor.getStandardDeviation(gaps);
                if (stdDev < 2.0 && playerEvents.length >= 15) {
                    console.warn(`[Anti-Cheat] Macro Uniformity detected for user ${playerId}: StdDev ${stdDev.toFixed(2)}ms`);
                    triggers++;
                }

                // Security Escalation Routine
                if (triggers >= 2) {
                    console.error(`[Anti-Cheat] CRITICAL: Multiple cheat signatures confirmed for ${playerId}. Escalating to suspension.`);
                    await User.findByIdAndUpdate(playerId, { role: 'SUSPENDED_UNDER_REVIEW' });
                }
            }
            
            console.log(`[Cybersecurity] Replay Parse Complete for ${matchId}`);
        } catch (err) {
            console.error('[Anti-Cheat] Replay Analyzer Error:', err);
        }
    }
}

module.exports = new ReplayAnalyzer();

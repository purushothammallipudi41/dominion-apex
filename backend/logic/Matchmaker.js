const User = require('../models/User');
const LiveOpsEngine = require('./LiveOpsEngine');

class Matchmaker {
    async resolveMatch(winnerId, loserId) {
        try {
            const winner = await User.findById(winnerId);
            const loser = await User.findById(loserId);

            if (!winner || !loser) return;

            const activeEvents = await LiveOpsEngine.getActiveModifiers();
            const eloBoostEvent = activeEvents.find(e => e.modifierType === 'ELO_BOOST');

            let eloGain = 25; // Base ELO gain
            
            // Inject LiveOps Modifier
            if (eloBoostEvent) {
                eloGain = Math.floor(eloGain * eloBoostEvent.multiplier);
            }

            winner.eloRating += eloGain;
            loser.eloRating = Math.max(0, loser.eloRating - 20); // Static loss, floor at 0

            await winner.save();
            await loser.save();

            return { winnerNewElo: winner.eloRating, loserNewElo: loser.eloRating };
        } catch (err) {
            console.error('[Matchmaker] Resolution Error:', err);
        }
    }
}

module.exports = new Matchmaker();
创新

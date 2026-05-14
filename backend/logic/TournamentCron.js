const cron = require('node-cron');
const Alliance = require('../models/Alliance');
const Tournament = require('../models/Tournament');
const User = require('../models/User');

// Weekly Tournament Generation (Fridays at 18:00 UTC)
cron.schedule('0 18 * * 5', async () => {
    console.log('[Tournament] Generating Weekly Weekend War Brackets...');
    
    try {
        // Fetch Top 8 Alliances
        const topAlliances = await Alliance.find()
            .sort({ collectiveElo: -1 })
            .limit(8);

        if (topAlliances.length < 2) return console.warn('[Tournament] Not enough alliances for war.');

        // Shuffle for Seeding
        const seeds = topAlliances.sort(() => Math.random() - 0.5);
        
        const tournament = new Tournament({
            status: 'ACTIVE',
            brackets: []
        });

        // Generate Round 1 (Quarter Finals)
        for (let i = 0; i < seeds.length; i += 2) {
            if (seeds[i+1]) {
                tournament.brackets.push({
                    round: 1,
                    matchId: `match_${Date.now()}_${i}`,
                    allianceA: seeds[i].tag,
                    allianceB: seeds[i+1].tag
                });
            }
        }

        await tournament.save();
        console.log(`[Tournament] Bracket Generated with ${tournament.brackets.length} matches.`);
    } catch (err) {
        console.error('[Tournament] Cron Failure:', err);
    }
});

// Match Orchestration Helper (To be called when match starts)
const launchTournamentMatch = async (io, match) => {
    const arenaId = `tournament_${match.matchId}`;
    console.log(`[Tournament] Launching Match Arena: ${arenaId}`);
    
    // Notify Members
    const alliances = await Alliance.find({ tag: { $in: [match.allianceA, match.allianceB] } });
    alliances.forEach(alliance => {
        alliance.members.forEach(memberId => {
            io.to(memberId.toString()).emit('tournament_match_start', {
                arenaId,
                opponent: alliance.tag === match.allianceA ? match.allianceB : match.allianceA
            });
        });
    });
};

module.exports = { launchTournamentMatch };
创新

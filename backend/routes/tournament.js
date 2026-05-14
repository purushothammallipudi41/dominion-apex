const express = require('express');
const router = express.Router();
const Tournament = require('../models/Tournament');
const Alliance = require('../models/Alliance');
const User = require('../models/User');
const TournamentWager = require('../models/TournamentWager');
const Mail = require('../models/Mail');

// @route   GET /api/tournament/brackets
// @desc    Get active tournament brackets
router.get('/brackets', async (req, res) => {
    try {
        const tournament = await Tournament.findOne({ status: 'ACTIVE' });
        res.json(tournament || { brackets: [] });
    } catch (err) {
        res.status(500).send('Server error');
    }
});

// @desc    Resolve a match and advance winner
const resolveTournamentMatch = async (matchId, winningAllianceTag) => {
    try {
        const tournament = await Tournament.findOne({ 'brackets.matchId': matchId });
        if (!tournament) return;

        const matchIndex = tournament.brackets.findIndex(m => m.matchId === matchId);
        tournament.brackets[matchIndex].winner = winningAllianceTag;
        tournament.brackets[matchIndex].isCompleted = true;

        // Advance to next round row (Simple logic: if round 1 matches finish, populate round 2)
        const round1Matches = tournament.brackets.filter(m => m.round === 1);
        if (round1Matches.every(m => m.isCompleted)) {
            // Logic to pair winners for Round 2
            const winners = round1Matches.map(m => m.winner);
            for (let i = 0; i < winners.length; i += 2) {
                if (winners[i+1]) {
                    tournament.brackets.push({
                        round: 2,
                        matchId: `match_r2_${Date.now()}_${i}`,
                        allianceA: winners[i],
                        allianceB: winners[i+1]
                    });
                }
            }
        }

        // Award Items (Mock item distribution)
        const alliance = await Alliance.findOne({ tag: winningAllianceTag });
        if (alliance) {
            alliance.wins += 1;
            await alliance.save();
            
            // Notify all members of victory rewards
            console.log(`[Tournament] Awarding Premium Tokens to members of ${winningAllianceTag}`);
            // In a real system, you'd push tokens into User.inventory
        }

        
        // 4. Automated Collateral Payouts for Wagers
        try {
            const wagers = await TournamentWager.find({ matchId, status: 'PENDING' });
            for (const wager of wagers) {
                if (wager.predictedWinnerAlliance === winningAllianceTag) {
                    wager.status = 'WON';
                    const payout = Math.floor(wager.goldAmount * wager.oddsAtTime);
                    
                    const winMail = new Mail({
                        senderName: 'Tournament Bookie',
                        receiverId: wager.userId,
                        subject: `Bet Won: ${winningAllianceTag} Victory!`,
                        body: `Your prediction was correct! At odds of ${wager.oddsAtTime}x, your wager of ${wager.goldAmount}G has paid out ${payout}G.`,
                        attachment: { gold: payout, isClaimed: false }
                    });
                    await winMail.save();
                } else {
                    wager.status = 'LOST';
                }
                await wager.save();
            }
        } catch (betErr) {
            console.error('[Betting] Resolution Error:', betErr);
        }

        await tournament.save();
    } catch (err) {
        console.error('[Tournament] Resolution Error:', err);
    }
};

router.post('/resolve', async (req, res) => {
    const { matchId, winner } = req.body;
    await resolveTournamentMatch(matchId, winner);
    res.json({ msg: 'Match resolved' });
});

module.exports = router;
创新

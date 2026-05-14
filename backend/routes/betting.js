const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const TournamentWager = require('../models/TournamentWager');
const Tournament = require('../models/Tournament');
const City = require('../models/City');

// Algorithmic Pari-Mutuel Odds Tracker
async function calculateMatchOdds(matchId) {
    try {
        const wagers = await TournamentWager.find({ matchId, status: 'PENDING' });
        if (wagers.length === 0) return { oddsA: 2.0, oddsB: 2.0 }; // Baseline

        let poolA = 0;
        let poolB = 0;
        let allianceA = null;
        let allianceB = null;

        const tournament = await Tournament.findOne({ 'brackets.matchId': matchId });
        if (tournament) {
            const match = tournament.brackets.find(m => m.matchId === matchId);
            if (match) {
                allianceA = match.allianceA;
                allianceB = match.allianceB;
            }
        }

        wagers.forEach(w => {
            if (w.predictedWinnerAlliance === allianceA) poolA += w.goldAmount;
            else if (w.predictedWinnerAlliance === allianceB) poolB += w.goldAmount;
        });

        // Prevent division by zero with small seed pool
        const SEED = 100;
        poolA += SEED;
        poolB += SEED;

        const totalPool = poolA + poolB;
        // The house takes a 5% cut
        const netPool = totalPool * 0.95;

        const oddsA = Number((netPool / poolA).toFixed(2));
        const oddsB = Number((netPool / poolB).toFixed(2));

        return { oddsA, oddsB };
    } catch (err) {
        console.error('[Betting] Odds Calculation Error:', err);
        return { oddsA: 2.0, oddsB: 2.0 };
    }
}

// @route   POST /api/tournament/place-bet
// @desc    Securely place a wager on a tournament match
router.post('/place-bet', async (req, res) => {
    const { userId, tournamentId, matchId, predictedWinnerAlliance, goldAmount } = req.body;

    if (!userId || !matchId || !predictedWinnerAlliance || goldAmount <= 0) {
        return res.status(400).json({ msg: 'Invalid payload' });
    }

    const session = await mongoose.startSession();
    try {
        session.startTransaction();

        // 1. Validate Tournament Match State
        const tournament = await Tournament.findOne({ _id: tournamentId }).session(session);
        if (!tournament) throw new Error('Tournament not found');

        const match = tournament.brackets.find(m => m.matchId === matchId);
        if (!match) throw new Error('Match not found');

        // Allow bets only if not physical started/completed
        if (match.isCompleted) {
            throw new Error('Match has already concluded.');
        }

        // 2. Validate and Deduct City Resources
        const city = await City.findOne({ userId }).session(session);
        if (!city) throw new Error('City not found');

        if ((city.resources.gold || 0) < goldAmount) {
            throw new Error('Insufficient gold');
        }

        city.resources.gold -= goldAmount;
        await city.save({ session });

        // 3. Compute active odds right before locking the wager
        const currentOdds = await calculateMatchOdds(matchId);
        const lockedOdds = predictedWinnerAlliance === match.allianceA ? currentOdds.oddsA : currentOdds.oddsB;

        // 4. Save Wager Ledger
        const wager = new TournamentWager({
            userId,
            tournamentId,
            matchId,
            predictedWinnerAlliance,
            goldAmount,
            oddsAtTime: lockedOdds
        });
        await wager.save({ session });

        await session.commitTransaction();
        session.endSession();

        // Recalculate and broadcast new odds globally via API or Socket
        const newOdds = await calculateMatchOdds(matchId);

        res.json({ success: true, newCityResources: city.resources, wager, newOdds });
    } catch (err) {
        await session.abortTransaction();
        session.endSession();
        console.error('[Betting] Wager Error:', err);
        res.status(400).json({ msg: err.message });
    }
});

module.exports = router;
module.exports.calculateMatchOdds = calculateMatchOdds;
创新

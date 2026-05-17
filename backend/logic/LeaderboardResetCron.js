const cron = require('node-cron');
const mongoose = require('mongoose');
const User = require('../models/User');
const LeaderboardSeason = require('../models/LeaderboardSeason');
const Mail = require('../models/Mail');

module.exports = (io) => {
    // 1. Network System Alert at 23:59
    cron.schedule('59 23 * * *', () => {
        console.log('[Competitive] Initiating Season Reset Warning Sequence...');
        io.emit('admin_push_news', {
            title: 'SEASON RESET IMMINENT',
            body: '⚠️ Competitive rankings resetting in 60 seconds. Matchmaking is temporarily paused.',
            category: 'SERVER_ALERT',
            priority: 1,
            createdAt: new Date(),
            _id: `reset_warning_${Date.now()}` // Unique ID to force popup
        });
    });

    // 2. Midnight Reset Sequence at 00:00
    cron.schedule('0 0 * * *', async () => {
        console.log('[Competitive] Executing Leaderboard Reset Protocol...');
        
        // 3. ECONOMIC AUDIT EXECUTION
        const { performEconomicAudit } = require('./LiveOpsEngine');
        await performEconomicAudit();

        const session = await mongoose.startSession();
        session.startTransaction();

        try {
            // Fetch Top 100 Players
            const topPlayers = await User.find({ role: 'PLAYER' })
                .sort({ eloRating: -1 })
                .limit(100)
                .session(session);

            if (topPlayers.length === 0) {
                console.log('[Competitive] No players found for reset.');
                await session.abortTransaction();
                return;
            }

            // Generate Season ID
            const date = new Date();
            const seasonId = `SEASON_${date.getFullYear()}_${(date.getMonth() + 1).toString().padStart(2, '0')}_${date.getDate().toString().padStart(2, '0')}`;

            // Map Snapshot Data
            const snapshotData = topPlayers.map((p, index) => ({
                userId: p._id,
                username: p.username || `Commander_${p._id.toString().slice(-4)}`,
                eloRating: p.eloRating || 1200,
                tierRank: index + 1
            }));

            // Save History
            const seasonLog = new LeaderboardSeason({ seasonId, topPlayers: snapshotData });
            await seasonLog.save({ session });

            // Reward Distribution & ELO Compression
            for (let i = 0; i < topPlayers.length; i++) {
                const player = topPlayers[i];
                const rank = i + 1;

                // Send Reward Mail
                let goldReward = 5000;
                if (rank <= 10) goldReward = 15000;
                if (rank === 1) goldReward = 50000;

                const rewardMail = new Mail({
                    senderName: 'High Command',
                    receiverId: player._id,
                    subject: `Season Concluded: Rank ${rank}!`,
                    body: `Congratulations on finishing rank ${rank} today! Your tactical prowess is recognized across the dominion. Enclosed is your seasonal reward.`,
                    attachment: { gold: goldReward, isClaimed: false }
                });
                await rewardMail.save({ session });
            }

            // ELO Decay Matrix for ALL Players (not just top 100)
            const allPlayers = await User.find({ eloRating: { $gt: 1500 } }).session(session);
            for (const p of allPlayers) {
                // New_ELO = 1500 + (Old_ELO - 1500) * 0.5
                p.eloRating = Math.round(1500 + ((p.eloRating - 1500) * 0.5));
                await p.save({ session });
            }

            
            await session.commitTransaction();
            console.log(`[Competitive] Season ${seasonId} concluded. Rewards distributed. ELO normalized.`);
            
            // Initiate Automated Disk Export Cron
            const LeaderboardExporter = require('./LeaderboardExporter');
            await LeaderboardExporter.exportSeason(seasonId);

            
            // Announce completion
            io.emit('admin_push_news', {
                title: 'NEW SEASON STARTED',
                body: 'The competitive ladders have been reset. Good luck on the battlefield, Commanders!',
                category: 'EVENT',
                priority: 0,
                createdAt: new Date(),
                _id: `reset_complete_${Date.now()}`
            });

        } catch (err) {
            console.error('[Competitive] CRITICAL FAILURE DURING RESET:', err);
            await session.abortTransaction();
        } finally {
            session.endSession();
        }
    });
};


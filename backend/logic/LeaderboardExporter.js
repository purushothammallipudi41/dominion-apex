const fs = require('fs');
const path = require('path');
const LeaderboardSeason = require('../models/LeaderboardSeason');

class LeaderboardExporter {
    constructor() {
        this.archiveDir = path.join(__dirname, '../../public/archives/seasons');
        if (!fs.existsSync(this.archiveDir)) {
            fs.mkdirSync(this.archiveDir, { recursive: true });
        }
    }

    async exportSeason(seasonId) {
        try {
            console.log(`[Data DevOps] Compiling archive for ${seasonId}...`);
            const season = await LeaderboardSeason.findOne({ seasonId });
            
            if (!season) {
                console.error(`[Data DevOps] Season ${seasonId} not found.`);
                return;
            }

            // 1. Export JSON Buffer
            const jsonFilePath = path.join(this.archiveDir, `${seasonId}.json`);
            const jsonData = JSON.stringify({
                seasonId: season.seasonId,
                concludedAt: season.concludedAt,
                totalPlayers: season.topPlayers.length,
                standings: season.topPlayers.map(p => ({
                    rank: p.tierRank,
                    username: p.username,
                    elo: p.eloRating
                }))
            });
            fs.writeFileSync(jsonFilePath, jsonData);

            // 2. Export CSV Buffer via Streams (to prevent memory overflow on huge lists)
            const csvFilePath = path.join(this.archiveDir, `${seasonId}.csv`);
            const writeStream = fs.createWriteStream(csvFilePath);
            
            writeStream.write("Rank,Username,ELO Rating\n");
            
            for (const player of season.topPlayers) {
                const safeUsername = player.username ? player.username.replace(/,/g, '') : 'Unknown';
                writeStream.write(`${player.tierRank},${safeUsername},${player.eloRating}\n`);
            }
            
            writeStream.end();

            console.log(`[Data DevOps] Archives generated successfully: ${jsonFilePath}`);

        } catch (err) {
            console.error('[Data DevOps] Archive Compilation Error:', err);
        }
    }
}

module.exports = new LeaderboardExporter();
创新

const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

const ARCHIVE_DIR = path.join(__dirname, '../../public/archives/seasons');

// @route   GET /api/v1/public/archives/list
// @desc    Returns an index of all available leaderboard season archives
router.get('/archives/list', (req, res) => {
    try {
        if (!fs.existsSync(ARCHIVE_DIR)) {
            return res.json({ seasons: [] });
        }
        const files = fs.readdirSync(ARCHIVE_DIR);
        // Extract unique season IDs (e.g., SEASON_2026_05_14 from SEASON_2026_05_14.json)
        const seasonSet = new Set();
        files.forEach(f => {
            if (f.endsWith('.json') || f.endsWith('.csv')) {
                seasonSet.add(f.replace('.json', '').replace('.csv', ''));
            }
        });
        
        const seasons = Array.from(seasonSet).sort().reverse();
        res.json({ seasons });
    } catch (err) {
        console.error('[Open-API] List Error:', err);
        res.status(500).send('Internal Error');
    }
});

// @route   GET /api/v1/public/leaderboard/:seasonId
// @desc    Streams the requested JSON archive directly from disk with cache-control
router.get('/leaderboard/:seasonId', (req, res) => {
    try {
        const { seasonId } = req.params;
        const format = req.query.format || 'json';
        const safeSeasonId = seasonId.replace(/[^a-zA-Z0-9_]/g, ''); // Basic sanitization
        const filePath = path.join(ARCHIVE_DIR, `${safeSeasonId}.${format}`);

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ error: 'Archive not found' });
        }

        // Apply aggressive cache-control to preserve bandwidth
        res.setHeader('Cache-Control', 'public, max-age=86400');
        
        if (format === 'csv') {
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename="${safeSeasonId}.csv"`);
        } else {
            res.setHeader('Content-Type', 'application/json');
        }

        // Stream back instantly
        const readStream = fs.createReadStream(filePath);
        readStream.pipe(res);
    } catch (err) {
        console.error('[Open-API] Stream Error:', err);
        res.status(500).send('Internal Error');
    }
});

module.exports = router;
创新

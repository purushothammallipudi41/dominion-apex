const express = require('express');
const router = express.Router();
const Announcement = require('../models/Announcement');

// @route   GET /api/announcements/active
// @desc    Get active announcements sorted by priority
router.get('/active', async (req, res) => {
    try {
        const announcements = await Announcement.find({
            expiryDate: { $gt: new Date() }
        }).sort({ priority: -1, createdAt: -1 });
        
        res.json(announcements);
    } catch (err) {
        console.error('[LiveOps] Error fetching announcements:', err);
        res.status(500).send('Server error');
    }
});

module.exports = router;
创新

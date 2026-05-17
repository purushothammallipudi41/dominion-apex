const express = require('express');
const router = express.Router();
const AppStoreReview = require('../models/AppStoreReview');
const User = require('../models/User');

// @route   GET /api/admin/reviews
// @desc    Fetch latest app store reviews
router.get('/reviews', async (req, res) => {
    try {
        const reviews = await AppStoreReview.find().sort({ timestamp: -1 }).limit(50);
        res.json(reviews);
    } catch (err) {
        res.status(500).send('Server error');
    }
});

// @route   GET /api/admin/trace-player/:username
// @desc    Find internal account from review author name
router.get('/trace-player/:username', async (req, res) => {
    try {
        const user = await User.findOne({ 
            username: { $regex: new RegExp(req.params.username, 'i') } 
        }).select('_id username lastLogin role');
        
        if (!user) return res.status(404).json({ msg: 'No matching internal account found' });
        res.json(user);
    } catch (err) {
        res.status(500).send('Server error');
    }
});

module.exports = router;


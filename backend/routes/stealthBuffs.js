const express = require('express');
const router = express.Router();
const User = require('../models/User');

// @route   POST /api/buffs/activate-stealth
// @desc    Activate tax evasion stealth buff
// @access  Private
router.post('/activate-stealth', async (req, res) => {
    try {
        const { userId } = req.body; // In real implementation, this would be from auth middleware
        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({ msg: 'User not found' });
        }

        // TODO: Validate that the player has the "Camouflage Netting" item
        // or deduct alliance tech credits here.
        // For now, we simulate success.

        // Set expiresAt to 2 hours from now
        const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000);
        
        user.activeBuffs = user.activeBuffs || {};
        user.activeBuffs.taxEvasion = {
            isActive: true,
            expiresAt
        };

        await user.save();

        const io = req.app.get('io');
        if (io) {
            io.to(`user_${user._id}`).emit('buff_update', { 
                type: 'taxEvasion', 
                isActive: true, 
                expiresAt 
            });
        }

        res.json({
            success: true,
            buff: user.activeBuffs.taxEvasion
        });
    } catch (err) {
        console.error('[Buffs] Activate Stealth error:', err);
        res.status(500).send('Server Error');
    }
});

// @route   GET /api/buffs/status
// @desc    Get active buff timers
// @access  Private
router.get('/status', async (req, res) => {
    try {
        const userId = req.headers['x-user-id']; 
        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({ msg: 'User not found' });
        }

        res.json({
            activeBuffs: user.activeBuffs || {}
        });
    } catch (err) {
        console.error('[Buffs] Get Status error:', err);
        res.status(500).send('Server Error');
    }
});

module.exports = router;


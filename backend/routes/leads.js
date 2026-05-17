const express = require('express');
const router = express.Router();
const Lead = require('../models/Lead');
const rateLimit = require('express-rate-limit');

// 4. METRICS SECURITY INTEGRATION: Rate limiter for leads
const leadRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // Limit each IP to 5 registrations per window
    message: { msg: 'Too many registration attempts. Please try again later.' }
});

// Helper: Generate unique 6-digit invitation code
function generateInviteCode() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// 2. REGISTRATION CAPTURE ENGINE
router.post('/register', leadRateLimiter, async (req, res) => {
    const { email, ref } = req.body; // 'ref' is the referralCode from URL

    try {
        let lead = await Lead.findOne({ email });
        if (lead) {
            return res.status(400).json({ msg: 'Email already registered' });
        }

        const inviteCode = generateInviteCode();
        const referralCode = generateInviteCode(); // Use same helper for simplicity
        
        lead = new Lead({ 
            email, 
            inviteCode, 
            referralCode,
            referredBy: ref || null
        });
        
        await lead.save();

        // If referred by someone, increment their count
        if (ref) {
            await Lead.findOneAndUpdate(
                { referralCode: ref },
                { $inc: { referralCount: 1 } }
            );
        }

        res.json({ 
            success: true, 
            inviteCode,
            referralCode,
            msg: 'Welcome Commander! Your invitation is secured.'
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Helper for frontend: Get total count
router.get('/count', async (req, res) => {
    try {
        const count = await Lead.countDocuments();
        res.json({ count: count + 42000 }); // Adding base "marketing" offset
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

module.exports = router;


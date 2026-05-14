const express = require('express');
const router = express.Router();
const User = require('../models/User');
const City = require('../models/City');

// @route   POST /api/referrals/check-milestones
// @desc    Evaluate recruit progress and award veteran
router.post('/check-milestones', async (req, res) => {
    const { userId } = req.body; // The recruit's ID
    if (!userId) return res.status(400).send('userId required');

    try {
        const recruit = await User.findById(userId);
        if (!recruit || !recruit.referredBy) {
            return res.status(400).json({ msg: 'Not a referred user or user not found' });
        }

        const veteran = await User.findById(recruit.referredBy);
        if (!veteran) {
            return res.status(400).json({ msg: 'Veteran account no longer exists' });
        }

        const recruitCity = await City.findOne({ userId: recruit._id });
        if (!recruitCity) return res.status(400).json({ msg: 'City not found' });

        let rewardsGiven = [];

        // Milestone 5: Town Hall Level 5
        if (recruitCity.buildings.townHall >= 5 && !recruit.referralMilestonesClaimed.includes(5)) {
            // Deposit 1000 Gold to both
            recruitCity.resources.gold += 1000;
            await recruitCity.save();

            const veteranCity = await City.findOne({ userId: veteran._id });
            if (veteranCity) {
                veteranCity.resources.gold += 1000;
                await veteranCity.save();
            }

            recruit.referralMilestonesClaimed.push(5);
            rewardsGiven.push('MILESTONE_5_GOLD');
        }

        // Milestone 10: 5 Ranked Matches (Proxy: ELO > 1250)
        if (recruit.eloRating >= 1250 && !recruit.referralMilestonesClaimed.includes(10)) {
            // Unlock custom cosmetic skin
            if (!recruit.purchasedCosmetics.includes('VETERAN_SKIN')) {
                recruit.purchasedCosmetics.push('VETERAN_SKIN');
            }
            if (!veteran.purchasedCosmetics.includes('VETERAN_SKIN')) {
                veteran.purchasedCosmetics.push('VETERAN_SKIN');
                await veteran.save();
            }

            recruit.referralMilestonesClaimed.push(10);
            rewardsGiven.push('MILESTONE_10_SKIN');
        }

        if (rewardsGiven.length > 0) {
            await recruit.save();
        }

        res.json({ success: true, rewards: rewardsGiven, milestonesClaimed: recruit.referralMilestonesClaimed });

    } catch (err) {
        console.error('[Referral] Check Error:', err);
        res.status(500).send('Server Error');
    }
});

// @route   GET /api/referrals/status/:userId
// @desc    Get referral code and list of invited friends
router.get('/status/:userId', async (req, res) => {
    try {
        const user = await User.findById(req.params.userId);
        if (!user) return res.status(404).json({ msg: 'User not found' });

        const recruits = await User.find({ referredBy: user._id }).select('username eloRating referralMilestonesClaimed');
        
        res.json({
            referralCode: user.referralCode,
            recruits: recruits
        });
    } catch (err) {
        console.error('[Referral] Fetch Error:', err);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
创新

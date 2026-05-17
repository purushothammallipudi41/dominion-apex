const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const City = require('../models/City');

const JWT_SECRET = process.env.JWT_SECRET || 'rts_super_secret_key';

// @route   POST /api/auth/register
// @desc    Register user & create starter city
router.post('/register', async (req, res) => {
  const { username, password, inputReferralCode } = req.body;

  try {
    let user = await User.findOne({ username });
    if (user) return res.status(400).json({ msg: 'User already exists' });

    
    let referredById = null;
    if (inputReferralCode) {
        const veteran = await User.findOne({ referralCode: inputReferralCode });
        if (veteran) {
            referredById = veteran._id;
        }
    }

    user = new User({ username, password, referredBy: referredById });

    await user.save();

    // Generate Starter City
    const newCity = new City({
      userId: user._id,
      cityName: `${username}'s Stronghold`,
      resources: { timber: 500, gold: 200, food: 300 },
      buildings: { townHall: 1, lumberMill: 0, goldMine: 0, barracks: 0 }
    });
    await newCity.save();

    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, userId: user._id });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/auth/login
// @desc    Authenticate user & get token
router.post('/login', async (req, res) => {
  const { username, password, inputReferralCode } = req.body;

  try {
    const user = await User.findOne({ username });
    if (!user) return res.status(400).json({ msg: 'Invalid credentials' });

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(400).json({ msg: 'Invalid credentials' });

    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });
    
    // Update lastLogin for Re-engagement tracking
    user.lastLogin = Date.now();
    await user.save();

    res.json({ token, userId: user._id });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;

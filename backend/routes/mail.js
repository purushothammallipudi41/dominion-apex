const express = require('express');
const router = express.Router();
const Mail = require('../models/Mail');
const City = require('../models/City');
const User = require('../models/User');

// @route   GET /api/mail/inbox/:userId
// @desc    Get all mail for a user
router.get('/inbox/:userId', async (req, res) => {
    try {
        const mail = await Mail.find({ receiverId: req.params.userId }).sort({ createdAt: -1 });
        res.json(mail);
    } catch (err) {
        res.status(500).send('Server error');
    }
});

// @route   POST /api/mail/send
// @desc    Send mail with optional resource attachment
router.post('/send', async (req, res) => {
  const { senderId, receiverName, subject, body, attachment } = req.body;

  try {
    const receiver = await User.findOne({ username: receiverName });
    if (!receiver) return res.status(404).json({ msg: 'Receiver not found' });

    const senderCity = await City.findOne({ userId: senderId });
    if (!senderCity) return res.status(404).json({ msg: 'Sender city not found' });

    // Deduct resources if attached
    if (attachment) {
        if (senderCity.resources.timber < (attachment.timber || 0) ||
            senderCity.resources.gold < (attachment.gold || 0) ||
            senderCity.resources.food < (attachment.food || 0)) {
            return res.status(400).json({ msg: 'Insufficient resources' });
        }
        senderCity.resources.timber -= (attachment.timber || 0);
        senderCity.resources.gold -= (attachment.gold || 0);
        senderCity.resources.food -= (attachment.food || 0);
        await senderCity.save();
    }

    const sender = await User.findById(senderId);

    const newMail = new Mail({
      senderId,
      receiverId: receiver._id,
      senderName: sender.username,
      subject,
      body,
      attachment: attachment || { isClaimed: true }
    });

    await newMail.save();
    
    // Logic to emit socket alert will be in server.js
    res.json(newMail);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/mail/claim
// @desc    Claim resources from mail attachment
router.post('/claim', async (req, res) => {
    const { mailId, userId } = req.body;
    try {
        const mail = await Mail.findById(mailId);
        if (!mail || mail.receiverId.toString() !== userId) {
            return res.status(403).json({ msg: 'Unauthorized or not found' });
        }
        if (mail.attachment.isClaimed) return res.status(400).json({ msg: 'Already claimed' });

        const city = await City.findOne({ userId });
        city.resources.timber += (mail.attachment.timber || 0);
        city.resources.gold += (mail.attachment.gold || 0);
        city.resources.food += (mail.attachment.food || 0);
        
        mail.attachment.isClaimed = true;
        mail.isRead = true;

        await city.save();
        await mail.save();
        res.json({ msg: 'Resources claimed!', resources: city.resources });
    } catch (err) {
        res.status(500).send('Server error');
    }
});

module.exports = router;

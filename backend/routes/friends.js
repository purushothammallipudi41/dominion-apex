const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { Friendship, DirectMessage } = require('../models/FriendsChat');
const mongoose = require('mongoose');

// @route   POST /api/friends/request
router.post('/request', async (req, res) => {
    const { fromUserId, targetUsername } = req.body;
    try {
        const targetUser = await User.findOne({ username: targetUsername });
        if (!targetUser) return res.status(404).json({ msg: 'Target user not found.' });
        if (targetUser._id.toString() === fromUserId) return res.status(400).json({ msg: 'You cannot friend yourself.' });

        // Check existing
        const existing = await Friendship.findOne({
            $or: [
                { userA: fromUserId, userB: targetUser._id },
                { userA: targetUser._id, userB: fromUserId }
            ]
        });

        if (existing) return res.status(400).json({ msg: 'Relationship already exists.' });

        const friendship = new Friendship({
            userA: fromUserId,
            userB: targetUser._id,
            status: 'PENDING_A_TO_B'
        });

        await friendship.save();
        res.json(friendship);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/friends/accept
router.post('/accept', async (req, res) => {
    const { userId, friendshipId } = req.body;
    try {
        const friendship = await Friendship.findById(friendshipId);
        if (!friendship) return res.status(404).json({ msg: 'Request not found.' });

        // Generate Sorted Unique Room ID
        const ids = [friendship.userA.toString(), friendship.userB.toString()].sort();
        const roomId = `friend_room:${ids[0]}_${ids[1]}`;

        friendship.status = 'ACCEPTED';
        friendship.roomId = roomId;
        await friendship.save();

        res.json(friendship);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   GET /api/friends/history
router.get('/history', async (req, res) => {
    const { roomId, beforeTimestamp } = req.query;
    try {
        const query = { roomId };
        if (beforeTimestamp) {
            query.timestamp = { $lt: new Date(beforeTimestamp) };
        }

        const messages = await DirectMessage.find(query)
            .sort({ timestamp: -1 })
            .limit(50)
            .populate('senderId', 'username');

        res.json(messages.reverse());
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   GET /api/friends/list/:userId
router.get('/list/:userId', async (req, res) => {
    const { userId } = req.params;
    try {
        const friendships = await Friendship.find({
            $or: [{ userA: userId }, { userB: userId }],
            status: 'ACCEPTED'
        });

        const friends = [];
        for (const f of friendships) {
            const otherId = f.userA.toString() === userId ? f.userB : f.userA;
            const friendUser = await User.findById(otherId).select('username eloRating currentAvatarId');
            if (friendUser) {
                const isOnline = global.onlinePlayers && global.onlinePlayers.has(otherId.toString());
                friends.push({
                    id: friendUser._id.toString(),
                    username: friendUser.username,
                    level: Math.max(1, Math.floor((friendUser.eloRating - 1000) / 10)), // Simulated Level based on ELO
                    status: isOnline ? 'ONLINE' : 'OFFLINE',
                    currentAvatarId: friendUser.currentAvatarId
                });
            }
        }
        res.json(friends);
    } catch (err) {
        console.error('[Friends] Get list error:', err);
        res.status(500).send('Server Error');
    }
});

module.exports = router;


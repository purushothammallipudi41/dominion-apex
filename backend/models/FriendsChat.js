const mongoose = require('mongoose');

const FriendshipSchema = new mongoose.Schema({
    userA: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    userB: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: { 
        type: String, 
        enum: ['PENDING_A_TO_B', 'PENDING_B_TO_A', 'ACCEPTED', 'BLOCKED'], 
        required: true 
    },
    roomId: { type: String, unique: true, sparse: true, index: true },
    createdAt: { type: Date, default: Date.now }
});

const DirectMessageSchema = new mongoose.Schema({
    roomId: { type: String, required: true, index: true },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    messageText: { type: String, required: true, maxlength: 500 },
    timestamp: { type: Date, default: Date.now, index: true }
});

// Compound index for rapid historical lookups
DirectMessageSchema.index({ roomId: 1, timestamp: -1 });

const Friendship = mongoose.model('Friendship', FriendshipSchema);
const DirectMessage = mongoose.model('DirectMessage', DirectMessageSchema);

module.exports = { Friendship, DirectMessage };


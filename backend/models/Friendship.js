const mongoose = require('mongoose');

const FriendshipSchema = new mongoose.Schema({
    userA: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    userB: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { 
        type: String, 
        enum: ['PENDING', 'MUTUAL_FRIENDS', 'BLOCKED'], 
        default: 'MUTUAL_FRIENDS' 
    }
}, { timestamps: true });

// Ensure unique pairs
FriendshipSchema.index({ userA: 1, userB: 1 }, { unique: true });

module.exports = mongoose.model('Friendship', FriendshipSchema);


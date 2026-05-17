const mongoose = require('mongoose');

const AllianceRallySchema = new mongoose.Schema({
    allianceTag: { type: String, required: true },
    targetCoordinates: {
        x: { type: Number, required: true },
        y: { type: Number, required: true }
    },
    targetType: { type: String, enum: ['PLAYER_CITY', 'ENEMY_OUTPOST'], default: 'PLAYER_CITY' },
    targetId: { type: mongoose.Schema.Types.ObjectId },
    leaderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    timerDurationSeconds: { type: Number, default: 300 },
    expiryTime: { type: Date, required: true },
    currentPosition: {
        x: { type: Number },
        y: { type: Number }
    },
    waypoints: [{
        x: { type: Number },
        y: { type: Number }
    }],
    joinedArmies: [{
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        infantryCount: { type: Number, default: 0 },
        cavalryCount: { type: Number, default: 0 },
        archerCount: { type: Number, default: 0 },
        ramCount: { type: Number, default: 0 },
        catapultCount: { type: Number, default: 0 },
        troopCount: { type: Number, default: 0 }
    }],
    status: { 
        type: String, 
        enum: ['GATHERING', 'MARCHING', 'CONCLUDED', 'CANCELLED'], 
        default: 'GATHERING' 
    }
}, { timestamps: true });

module.exports = mongoose.model('AllianceRally', AllianceRallySchema);


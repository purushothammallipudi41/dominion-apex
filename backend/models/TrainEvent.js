const mongoose = require('mongoose');

const RAIL_WAYPOINTS = [
    { x: 0, y: 500 }, 
    { x: 250, y: 480 }, 
    { x: 500, y: 500 }, 
    { x: 1000, y: 520 },
    { x: 1500, y: 490 },
    { x: 2000, y: 500 }
];

const TrainLocomotiveSchema = new mongoose.Schema({
    currentPosition: {
        x: { type: Number, required: true },
        y: { type: Number, required: true }
    },
    targetWaypointIndex: { type: Number, default: 1 },
    speed: { type: Number, default: 8.0 }, // Units per sec
    status: { 
        type: String, 
        enum: ['MOVING', 'BLOCKED', 'DERAILED', 'DEPARTED'], 
        default: 'MOVING' 
    },
    cargoPayload: {
        gold: { type: Number, default: 50000 },
        iron: { type: Number, default: 25000 },
        premiumTokens: { type: Number, default: 10 }
    },
    guardHp: { type: Number, default: 50000 },
    maxGuardHp: { type: Number, default: 50000 }
}, { timestamps: true });

const TrackBarricadeSchema = new mongoose.Schema({
    allianceTag: { type: String, required: true },
    coordinates: {
        x: { type: Number, required: true },
        y: { type: Number, required: true }
    },
    health: { type: Number, default: 10000 },
    maxHealth: { type: Number, default: 10000 }
}, { timestamps: true });

// Compound index for spatial collision checks
TrackBarricadeSchema.index({ "coordinates.x": 1, "coordinates.y": 1 });

const TrainLocomotive = mongoose.model('TrainLocomotive', TrainLocomotiveSchema);
const TrackBarricade = mongoose.model('TrackBarricade', TrackBarricadeSchema);

module.exports = { 
    TrainLocomotive, 
    TrackBarricade,
    RAIL_WAYPOINTS 
};


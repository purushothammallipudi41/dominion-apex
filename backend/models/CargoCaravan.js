const mongoose = require('mongoose');

const CargoCaravanSchema = new mongoose.Schema({
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    allianceTag: { type: String, required: true },
    status: { 
        type: String, 
        enum: ['TRANSIT_HOME', 'PLUNDERED', 'SAFE_ARRIVAL'], 
        default: 'TRANSIT_HOME' 
    },
    currentPosition: {
        x: { type: Number, required: true },
        y: { type: Number, required: true }
    },
    destinationPosition: {
        x: { type: Number, required: true },
        y: { type: Number, required: true }
    },
    speed: { type: Number, default: 2.5 }, // Units per tick
    loadedResources: {
        gold: { type: Number, default: 0 },
        iron: { type: Number, default: 0 },
        timber: { type: Number, default: 0 }
    },
    guardArmies: [{
        infantryCount: { type: Number, default: 0 },
        cavalryCount: { type: Number, default: 0 },
        archerCount: { type: Number, default: 0 },
        troopCount: { type: Number, default: 0 }
    }],
    mercenaryGuards: {
        infantry: { type: Number, default: 0 },
        cavalry: { type: Number, default: 0 },
        archers: { type: Number, default: 0 }
    },
    waypoints: [{
        x: { type: Number },
        y: { type: Number }
    }]
}, { timestamps: true });

// Compound index for spatial querying and status
CargoCaravanSchema.index({ "currentPosition.x": 1, "currentPosition.y": 1, status: 1 });

module.exports = mongoose.model('CargoCaravan', CargoCaravanSchema);


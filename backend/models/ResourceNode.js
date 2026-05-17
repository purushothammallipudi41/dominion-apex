const mongoose = require('mongoose');

const ResourceNodeSchema = new mongoose.Schema({
    type: { type: String, enum: ['GOLD_VEIN', 'IRON_MINE', 'TIMBER_GROVE'], required: true },
    coordinates: {
        x: { type: Number, required: true },
        y: { type: Number, required: true }
    },
    totalCapacity: { type: Number, default: 50000 },
    remainingResources: { type: Number, default: 50000 },
    assignedGatherers: [{
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        troopCount: { type: Number, default: 0 },
        harvestRatePerSecond: { type: Number, default: 1 },
        startedAt: { type: Date, default: Date.now }
    }]
}, { timestamps: true });

module.exports = mongoose.model('ResourceNode', ResourceNodeSchema);


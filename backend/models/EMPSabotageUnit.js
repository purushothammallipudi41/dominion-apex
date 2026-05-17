const mongoose = require('mongoose');

const EMPSabotageUnitSchema = new mongoose.Schema({
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    targetPostId: { type: mongoose.Schema.Types.ObjectId, ref: 'TaxCollector', required: true },
    currentPosition: {
        x: { type: Number, required: true },
        y: { type: Number, required: true }
    },
    destinationPosition: {
        x: { type: Number, required: true },
        y: { type: Number, required: true }
    },
    speed: { type: Number, default: 5.0 }, // Fast strike unit
    waypoints: [{
        x: { type: Number },
        y: { type: Number }
    }],
    status: { type: String, enum: ['IN_TRANSIT', 'IMPACTED'], default: 'IN_TRANSIT' }
}, { timestamps: true });

module.exports = mongoose.model('EMPSabotageUnit', EMPSabotageUnitSchema);


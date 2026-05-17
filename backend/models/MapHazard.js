const mongoose = require('mongoose');

const MapHazardSchema = new mongoose.Schema({
    hazardId: { type: String, required: true, unique: true },
    type: { 
        type: String, 
        enum: ['WILDFIRE', 'DUST_STORM', 'VOLCANIC_CREEP'], 
        required: true 
    },
    originX: { type: Number, required: true },
    originY: { type: Number, required: true },
    radius: { type: Number, default: 3 }, // Radius in grid tiles
    expiryTime: { type: Date, required: true },
    status: { 
        type: String, 
        enum: ['ACTIVE', 'DISSIPATED'], 
        default: 'ACTIVE' 
    }
}, { timestamps: true });

module.exports = mongoose.model('MapHazard', MapHazardSchema);


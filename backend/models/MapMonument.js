const mongoose = require('mongoose');

const MapMonumentSchema = new mongoose.Schema({
    monumentId: { type: String, required: true, unique: true },
    allianceTag: { type: String, required: true },
    creatorUsername: { type: String, required: true },
    coordinates: {
        x: { type: Number, required: true },
        y: { type: Number, required: true }
    },
    inscriptionText: { type: String, required: true },
    monumentTier: { type: Number, enum: [1, 2, 3], default: 1 },
    participants: [String], // List of usernames who participated
    createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('MapMonument', MapMonumentSchema);


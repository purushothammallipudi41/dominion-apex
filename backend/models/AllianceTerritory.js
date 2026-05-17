const mongoose = require('mongoose');

const TerritoryNodeSchema = new mongoose.Schema({
    allianceTag: { type: String, required: true, index: true },
    type: { type: String, enum: ['CITY', 'OUTPOST'], required: true },
    coordinates: {
        x: { type: Number, required: true },
        y: { type: Number, required: true }
    },
    influenceRadius: { type: Number, required: true },
    status: { type: String, enum: ['UNDER_CONSTRUCTION', 'OPERATIONAL', 'DESTROYED'], default: 'OPERATIONAL' },
    constructionProgress: { type: Number, default: 1.0 },
    buildTimerExpiresAt: { type: Date, index: true },
    currentHealth: { type: Number, default: 5000 },
    maxHealth: { type: Number, default: 5000 }
}, { timestamps: true });

module.exports = mongoose.model('TerritoryNode', TerritoryNodeSchema);


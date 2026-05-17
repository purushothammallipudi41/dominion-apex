const mongoose = require('mongoose');

const WorldBossSchema = new mongoose.Schema({
    bossId: { type: String, required: true, unique: true },
    x: { type: Number, required: true },
    y: { type: Number, required: true },
    maxHealth: { type: Number, required: true },
    currentHealth: { type: Number, required: true },
    tier: { type: Number, default: 1 },
    expiryTime: { type: Date, required: true },
    status: { 
        type: String, 
        enum: ['ACTIVE', 'DEFEATED', 'EXPIRED'], 
        default: 'ACTIVE' 
    },
    damageContribution: [{
        allianceTag: { type: String },
        totalDamageDealt: { type: Number, default: 0 }
    }]
}, { timestamps: true });

module.exports = mongoose.model('WorldBoss', WorldBossSchema);


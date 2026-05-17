const mongoose = require('mongoose');

const MercenaryCampSchema = new mongoose.Schema({
    campType: { type: String, enum: ['BRUISERS', 'OUTRIDERS', 'MARKSMEN'], default: 'BRUISERS' },
    coordinates: {
        x: { type: Number, required: true },
        y: { type: Number, required: true }
    },
    mercenaryStock: {
        infantry: { type: Number, default: 0 },
        cavalry: { type: Number, default: 0 },
        archers: { type: Number, default: 0 }
    },
    costPerUnit: { type: Number, default: 10 }, // Gold cost
    refreshAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('MercenaryCamp', MercenaryCampSchema);


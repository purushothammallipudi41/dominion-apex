const mongoose = require('mongoose');

const PushExperimentSchema = new mongoose.Schema({
    experimentId: { type: String, required: true, unique: true },
    variants: {
        variantA: { type: String, required: true },
        variantB: { type: String, required: true }
    },
    metrics: {
        sentA: { type: Number, default: 0 },
        openedA: { type: Number, default: 0 },
        sentB: { type: Number, default: 0 },
        openedB: { type: Number, default: 0 }
    },
    status: { 
        type: String, 
        enum: ['ACTIVE', 'CONCLUDED'], 
        default: 'ACTIVE' 
    }
}, { timestamps: true });

module.exports = mongoose.model('PushExperiment', PushExperimentSchema);


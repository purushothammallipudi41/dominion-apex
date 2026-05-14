const mongoose = require('mongoose');

const LiveOpsEventSchema = new mongoose.Schema({
    eventName: { type: String, required: true },
    modifierType: { type: String, enum: ['DOUBLE_RESOURCE', 'ELO_BOOST', 'REDUCE_TIMER'], required: true },
    multiplier: { type: Number, required: true },
    targetTargets: [{ type: String }], // e.g. ['timber', 'gold']
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    status: { type: String, enum: ['SCHEDULED', 'ACTIVE', 'EXPIRED'], default: 'SCHEDULED' }
}, { timestamps: true });

module.exports = mongoose.model('LiveOpsEvent', LiveOpsEventSchema);
创新

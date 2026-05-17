const mongoose = require('mongoose');

const FeatureFlagSchema = new mongoose.Schema({
    flagKey: { 
        type: String, 
        required: true, 
        unique: true,
        uppercase: true 
    },
    isEnabled: { type: Boolean, default: true },
    maintenanceMessage: { 
        type: String, 
        default: 'This feature is currently under maintenance.' 
    }
}, { timestamps: true });

module.exports = mongoose.model('FeatureFlag', FeatureFlagSchema);


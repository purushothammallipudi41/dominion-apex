const mongoose = require('mongoose');

const AllianceRecruiterBoardSchema = new mongoose.Schema({
    allianceTag: { type: String, required: true, unique: true, index: true },
    allianceName: { type: String, required: true },
    headline: { type: String, required: true, maxlength: 100 },
    description: { type: String, required: true, maxlength: 500 },
    requirements: {
        minLevel: { type: Number, default: 1 },
        minPower: { type: Number, default: 0 }
    },
    autoAccept: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now, index: true }
});

const AllianceApplicationSchema = new mongoose.Schema({
    adId: { type: mongoose.Schema.Types.ObjectId, ref: 'AllianceRecruiterBoard', required: true },
    allianceTag: { type: String, required: true, index: true },
    applicantId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    applicantUsername: { type: String, required: true },
    applicantPower: { type: Number, default: 0 },
    applicantLevel: { type: Number, default: 1 },
    status: { 
        type: String, 
        enum: ['PENDING', 'ACCEPTED', 'REJECTED'], 
        default: 'PENDING' 
    },
    timestamp: { type: Date, default: Date.now }
});

const AllianceRecruiterBoard = mongoose.model('AllianceRecruiterBoard', AllianceRecruiterBoardSchema);
const AllianceApplication = mongoose.model('AllianceApplication', AllianceApplicationSchema);

module.exports = { AllianceRecruiterBoard, AllianceApplication };


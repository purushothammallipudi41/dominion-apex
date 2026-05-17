const mongoose = require('mongoose');

const RealmTransferSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    sourceServerNode: { type: String, required: true },
    targetServerNode: { type: String, required: true },
    cityStateBackup: { type: Object, required: true },
    status: { 
        type: String, 
        enum: ['INITIATED', 'EXPORTED', 'IMPORTED', 'COMMITTED', 'FAILED'], 
        default: 'INITIATED' 
    }
}, { timestamps: true });

module.exports = mongoose.model('RealmTransfer', RealmTransferSchema);


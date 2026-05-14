const mongoose = require('mongoose');

const UpgradeQueueSchema = new mongoose.Schema({
  cityId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'City',
    required: true
  },
  buildingType: {
    type: String,
    required: true
  },
  targetLevel: {
    type: Number,
    required: true
  },
  finishTime: {
    type: Date,
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model('UpgradeQueue', UpgradeQueueSchema);

const mongoose = require('mongoose');

const CustomMapSchema = new mongoose.Schema({
  creatorId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  mapName: { type: String, required: true },
  gridData: { 
    type: [[Number]], // Multi-dimensional array representing tile indices
    required: true 
  },
  entities: [{
    type: { type: String },
    x: Number,
    y: Number
  }]
}, { timestamps: true });

module.exports = mongoose.model('CustomMap', CustomMapSchema);

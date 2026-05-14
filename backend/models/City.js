const mongoose = require('mongoose');

const CitySchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    unique: true
  },
  cityName: {
    type: String,
    default: 'New Settlement'
  },
  resources: {
    timber: { type: Number, default: 500 },
    gold: { type: Number, default: 200 },
    food: { type: Number, default: 300 }
  },
  buildings: {
    townHall: { type: Number, default: 1 },
    lumberMill: { type: Number, default: 0 },
    goldMine: { type: Number, default: 0 },
    barracks: { type: Number, default: 0 }
  },
  lastHarvest: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

module.exports = mongoose.model('City', CitySchema);

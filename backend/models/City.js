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
    wood:  { type: Number, default: 2000, min: 0 },
    iron:  { type: Number, default: 1000, min: 0 },
    stone: { type: Number, default: 1000, min: 0 },
    food:  { type: Number, default: 1500, min: 0 },
    gold:  { type: Number, default: 500,  min: 0 }
  },
  maxCapacity: { type: Number, default: 150000 },
  buildings: {
    townHall: { type: Number, default: 1 },
    lumberMill: { type: Number, default: 0 },
    goldMine: { type: Number, default: 0 },
    barracks: { type: Number, default: 0 }
  },
  military: {
    infantry: { type: Number, default: 0 },
    cavalry: { type: Number, default: 0 },
    archers: { type: Number, default: 0 },
    rams: { type: Number, default: 0 },
    catapults: { type: Number, default: 0 }
  },
  x: { type: Number, default: 500 },
  y: { type: Number, default: 500 },
  allianceTag: { type: String, default: null },
  lastHarvest: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

// Helper: validate resource balances before deduction
CitySchema.methods.hasSufficientResources = function(costObject) {
  for (const [res, amt] of Object.entries(costObject)) {
    if ((this.resources[res] || 0) < amt) return false;
  }
  return true;
};

// Helper: total stored resources vs capacity
CitySchema.methods.isWarehouseFull = function() {
  const total = (this.resources.gold || 0) + (this.resources.iron || 0) + (this.resources.timber || 0);
  return total >= this.maxCapacity;
};

module.exports = mongoose.model('City', CitySchema);

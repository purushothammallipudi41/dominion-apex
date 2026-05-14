const mongoose = require('mongoose');

const HeroSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    unique: true 
  },
  heroName: { type: String, default: 'Commander' },
  level: { type: Number, default: 1 },
  experience: { type: Number, default: 0 },
  skillPoints: { type: Number, default: 0 },
  equipment: {
    weapon: { type: String, default: 'Rusty Blade' },
    armor: { type: String, default: 'Leather Tunic' },
    accessory: { type: String, default: 'None' }
  },
  skills: {
    attackBuff: { type: Number, default: 0 }, // +% Attack
    speedBuff: { type: Number, default: 0 },  // +% Movement Speed
    productionDiscount: { type: Number, default: 0 } // -% Training Cost
  }
}, { timestamps: true });

module.exports = mongoose.model('Hero', HeroSchema);

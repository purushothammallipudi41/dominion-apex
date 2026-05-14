const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  eloRating: {
    type: Number,
    default: 1200
  },
  role: {
    type: String,
    enum: ['PLAYER', 'MODERATOR', 'ADMIN', 'SUSPENDED_UNDER_REVIEW', 'MUTED'],
    default: 'PLAYER'
  },
  purchasedCosmetics: [{ type: String }],
  activeSkins: {
    townHall: { type: String, default: 'DEFAULT' },
    hero: { type: String, default: 'DEFAULT' }
  },
  tutorialStep: {
    type: Number,
    default: 0
  },
  banUntil: {
    type: Date,
    default: null
  },
  muteUntil: {
    type: Date,
    default: null
  },
  matchmakingStatus: {
    type: String,
    enum: ['IDLE', 'SEARCHING', 'IN_MATCH'],
    default: 'IDLE'
  },
  pushSubscription: {
    type: String, // Stored as JSON string
    default: null
  },
  referredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  referralCode: {
    type: String,
    unique: true,
    sparse: true
  },
  referralMilestonesClaimed: {
    type: [Number],
    default: []
  },
  allianceTag: {
    type: String,
    default: null
  },
  reviewLogged: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

// Password hashing middleware
UserSchema.pre('save', async function(next) {
  if (!this.referralCode) {
    this.referralCode = Math.random().toString(36).substring(2, 10).toUpperCase();
  }

  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Helper method to compare passwords
UserSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);
创新

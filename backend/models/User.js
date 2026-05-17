const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const AVATAR_CATALOG = [
  { avatarId: 'default_outlaw_01', assetUrl: '/assets/avatars/outlaw_01.png', displayName: 'Desperado', isPremium: false, cost: 0 },
  { avatarId: 'default_outlaw_02', assetUrl: '/assets/avatars/outlaw_02.png', displayName: 'Ranger', isPremium: false, cost: 0 },
  { avatarId: 'premium_sheriff_01', assetUrl: '/assets/avatars/sheriff_01.png', displayName: 'The Law', isPremium: true, cost: 500 },
  { avatarId: 'premium_marshall_01', assetUrl: '/assets/avatars/marshall_01.png', displayName: 'Iron Marshall', isPremium: true, cost: 1000 },
  { avatarId: 'event_masked_rider', assetUrl: '/assets/avatars/masked_rider.png', displayName: 'Shadow Rider', isPremium: true, cost: 750 }
];

const TOWN_SKIN_CATALOG = [
  { skinId: 'default_saloon', assetUrl: '/assets/skins/town/saloon_default.png', displayName: 'Default Saloon', cost: 0, buffs: { wallHpMult: 1.0 } },
  { skinId: 'steampunk_fortress', assetUrl: '/assets/skins/town/steampunk_fortress.png', displayName: 'Steampunk Fortress', shopCostGold: 2000, buffs: { wallHpMult: 1.05 } },
  { skinId: 'gold_rush_palace', assetUrl: '/assets/skins/town/gold_rush_palace.png', displayName: 'Gold Rush Palace', shopCostGold: 5000, buffs: { wallHpMult: 1.10 } },
  { skinId: 'inferno_citadel', assetUrl: '/assets/skins/town/inferno_citadel.png', displayName: 'Inferno Citadel', buffs: { wallHpMult: 1.15 } } // EVENT_EXCLUSIVE
];

const MARCH_SKIN_CATALOG = [
  { skinId: 'default_oxen_cart', assetUrl: '/assets/skins/march/oxen_cart.png', displayName: 'Oxen Cart', cost: 0 },
  { skinId: 'iron_horse_loco', assetUrl: '/assets/skins/march/iron_horse.png', displayName: 'Iron Horse', shopCostGold: 1500 },
  { skinId: 'ghost_rider_posse', assetUrl: '/assets/skins/march/ghost_rider.png', displayName: 'Ghost Rider', shopCostGold: 3000 },
  { skinId: 'void_walker_march', assetUrl: '/assets/skins/march/void_walker.png', displayName: 'Void Walker' } // EVENT_EXCLUSIVE
];

const GATHERING_SKIN_CATALOG = [
  { skinId: 'default_drill', assetUrl: '/assets/skins/gathering/drill_default.png', displayName: 'Hand Drill', cost: 0 },
  { skinId: 'steam_shoveler', assetUrl: '/assets/skins/gathering/steam_shoveler.png', displayName: 'Steam Shoveler', shopCostGold: 1000 },
  { skinId: 'diamond_pickaxe', assetUrl: '/assets/skins/gathering/diamond_pick.png', displayName: 'Diamond Pick', shopCostGold: 2500 }
];

const UserSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  lastLogin: {
    type: Date,
    default: Date.now
  },
  hashedPhoneNumber: {
    type: String, // SHA-256 hash
    index: true,
    default: null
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
  currentAvatarId: {
    type: String,
    default: 'default_outlaw_01',
    index: true
  },
  unlockedAvatarIds: {
    type: [String],
    default: ['default_outlaw_01']
  },
  purchasedCosmetics: [{ type: String }],
  activeSkins: {
    town: { type: String, default: 'default_saloon', index: true },
    march: { type: String, default: 'default_oxen_cart', index: true },
    gathering: { type: String, default: 'default_drill', index: true }
  },
  unlockedSkinIds: {
    type: [String],
    default: ['default_saloon', 'default_oxen_cart', 'default_drill']
  },
  skinRentals: [{
    skinId: { type: String, required: true },
    expiresAt: { type: Date, required: true }
  }],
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
  victoryTokens: {
    type: Number,
    default: 0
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
  allianceRole: {
    type: String,
    enum: ['LEADER', 'OFFICER', 'MEMBER', null],
    default: null
  },
  realmTransferTokens: {
    type: Number,
    default: 0
  },
  isLoginFrozen: {
    type: Boolean,
    default: false
  },
  reviewLogged: {
    type: Boolean,
    default: false
  },
  activeBuffs: {
    taxEvasion: {
      isActive: { type: Boolean, default: false },
      expiresAt: { type: Date, default: null }
    }
  },
  heroStatus: {
    type: String,
    enum: ['ACTIVE', 'IMPRISONED', 'RESPAWNING', 'MIA'],
    default: 'ACTIVE'
  },
  captorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  executionTimerExpiresAt: {
    type: Date,
    default: null
  },
  premiumCurrency: {
    goldCoins: { type: Number, default: 0, min: 0 }
  },
  vipTier: {
    level: { type: Number, default: 0 },
    points: { type: Number, default: 0 },
    activeUntil: { type: Date, default: null },
    loginStreakCount: { type: Number, default: 0, min: 0 },
    lastLoginDate: { type: Date, default: null },
    claimedToday: { type: Boolean, default: false }
  },
  premiumInventory: [{
    itemType: { 
      type: String, 
      enum: ['SPEEDUP_5M', 'SPEEDUP_1H', 'VIP_ACTIVATOR_1D', 'TAX_EVASION_2H'] 
    },
    quantity: { type: Number, default: 0, min: 0 }
  }],
  exploredTiles: {
    type: [String],
    default: []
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

// Index for fast buff expiration sweeps
UserSchema.index({ "activeBuffs.taxEvasion.expiresAt": 1 });

const UserModel = mongoose.model('User', UserSchema);

// Attach properties directly to the model function for backwards compatibility
UserModel.User = UserModel;
UserModel.AVATAR_CATALOG = AVATAR_CATALOG;
UserModel.TOWN_SKIN_CATALOG = TOWN_SKIN_CATALOG;
UserModel.MARCH_SKIN_CATALOG = MARCH_SKIN_CATALOG;
UserModel.GATHERING_SKIN_CATALOG = GATHERING_SKIN_CATALOG;

module.exports = UserModel;

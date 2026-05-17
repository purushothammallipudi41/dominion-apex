const mongoose = require('mongoose');

const PACK_CATALOG = [
    // 1. THE OUTLAW PIONEER STARTER BUNDLE (Tiered)
    {
        packId: 'PIONEER_PACK_LVL1',
        name: 'Pioneer Scout Cache',
        tierLevel: 1,
        costUSD: 0.99,
        description: 'Establish your frontier presence with essential provisions.',
        payout: {
            goldCoins: 1000,
            resources: { wood: 10000, food: 10000, stone: 10000, iron: 10000 },
            items: [{ itemType: 'SPEEDUP_5M', quantity: 5 }],
            skins: []
        },
        purchaseLimit: 1,
        badge: 'NEW ARRIVAL'
    },
    {
        packId: 'PIONEER_PACK_LVL2',
        name: 'Pioneer Settler Haul',
        tierLevel: 1,
        costUSD: 4.99,
        description: 'Expand your borders with reinforced supply lines.',
        payout: {
            goldCoins: 5500,
            resources: { wood: 60000, food: 60000, stone: 60000, iron: 60000 },
            items: [{ itemType: 'SPEEDUP_1H', quantity: 5 }],
            skins: []
        },
        purchaseLimit: 1,
        prerequisitePackId: 'PIONEER_PACK_LVL1',
        badge: 'TIER 2'
    },
    {
        packId: 'PIONEER_PACK_LVL3',
        name: 'Pioneer Legend Hoard',
        tierLevel: 1,
        costUSD: 9.99,
        description: 'The final endowment for the ultimate frontier survivor.',
        payout: {
            goldCoins: 12000,
            resources: { wood: 150000, food: 150000, stone: 150000, iron: 150000 },
            items: [
                { itemType: 'SPEEDUP_1H', quantity: 10 },
                { itemType: 'VIP_ACTIVATOR_1D', quantity: 3 }
            ],
            skins: []
        },
        purchaseLimit: 1,
        prerequisitePackId: 'PIONEER_PACK_LVL2',
        badge: 'FINAL TIER'
    },

    // 2. THE GALLOWS SIEGE & WARLORD PACK
    {
        packId: 'WARLORD_PACK_CRIMSON',
        name: 'Crimson Warlord Siege Kit',
        tierLevel: 2,
        costUSD: 19.99,
        description: 'Crush your rivals with massive iron and high-tier morale boosters.',
        payout: {
            goldCoins: 25000,
            resources: { wood: 0, food: 500000, stone: 0, iron: 500000 },
            items: [
                { itemType: 'SPEEDUP_1H', quantity: 20 },
                { itemType: 'OFFENSIVE_MORALE_BOOST', quantity: 5 }
            ],
            skins: ['ghost_rider_posse']
        },
        purchaseLimit: 0,
        badge: 'SIEGE FOCUS'
    },

    // 3. THE EL DORADO GOLD RUSH REAPERS BUNDLE
    {
        packId: 'GOLD_RUSH_REAPER',
        name: 'Gold Rush Reaper Bundle',
        tierLevel: 2,
        costUSD: 14.99,
        description: 'Optimized for deep extraction and rapid resource harvesting.',
        payout: {
            goldCoins: 18000,
            resources: { wood: 1000000, food: 0, stone: 1000000, iron: 0 },
            items: [{ itemType: 'VIP_ACTIVATOR_1D', quantity: 5 }],
            skins: ['steam_shoveler']
        },
        purchaseLimit: 3,
        badge: 'ECONOMY BOOST'
    },

    // 4. THE BLACK HILLS TREASURY VAULT HOARD
    {
        packId: 'TREASURY_HOARD_MAX',
        name: 'Black Hills Treasury Hoard',
        tierLevel: 3,
        costUSD: 99.99,
        description: 'The absolute maximum payload for total server dominance.',
        payout: {
            goldCoins: 150000,
            resources: { wood: 5000000, food: 5000000, stone: 5000000, iron: 5000000 },
            items: [
                { itemType: 'SPEEDUP_1H', quantity: 50 },
                { itemType: 'VIP_ACTIVATOR_1D', quantity: 10 }
            ],
            skins: ['gold_rush_palace']
        },
        purchaseLimit: 0,
        badge: 'WHALE SCALE'
    },

    // 5. THE GHOST TOWN STEALTH EVASION KIT
    {
        packId: 'STEALTH_EVASION_KIT',
        name: 'Ghost Town Evasion Kit',
        tierLevel: 1,
        costUSD: 2.99,
        description: 'Bypass enemy toll posts and sabotage their infrastructure stealthily.',
        payout: {
            goldCoins: 3000,
            resources: { wood: 100000, food: 0, stone: 0, iron: 0 },
            items: [
                { itemType: 'TAX_EVASION_2H', quantity: 5 },
                { itemType: 'EMP_SABOTAGE_COMPONENT', quantity: 3 }
            ],
            skins: []
        },
        purchaseLimit: 10,
        badge: 'TACTICAL'
    }
];

const UserPurchaseHistorySchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    purchasedPackIds: [{
        packId: { type: String, required: true },
        purchaseCount: { type: Number, default: 0 },
        lastPurchasedAt: { type: Date, default: Date.now }
    }]
}, { timestamps: true });

module.exports = {
    UserPurchaseHistory: mongoose.model('UserPurchaseHistory', UserPurchaseHistorySchema),
    PACK_CATALOG
};

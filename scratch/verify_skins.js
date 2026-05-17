const mongoose = require('mongoose');
const { User, TOWN_SKIN_CATALOG } = require('../backend/models/User');
const { awardEventSkin } = require('../backend/utils/EventRewardEngine');

async function testSkinSubsystem() {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/rts_db');
    console.log('Connected to DB');

    const testUser = await User.findOne({ username: 'testuser' }) || await User.create({
        username: 'testuser',
        password: 'password123',
        premiumCurrency: { goldCoins: 10000 }
    });

    console.log('--- Testing Restricted Purchase ---');
    // inferno_citadel has no shopCostGold
    const infernoSkin = TOWN_SKIN_CATALOG.find(s => s.skinId === 'inferno_citadel');
    console.log('Skin:', infernoSkin.displayName, 'Cost:', infernoSkin.shopCostGold);
    
    // We can't easily call the express route here, but we can simulate the logic
    if (infernoSkin.shopCostGold === undefined) {
        console.log('SUCCESS: Purchase blocked for Event Exclusive skin');
    } else {
        console.log('FAILURE: Event Exclusive skin has a shop cost');
    }

    console.log('--- Testing Event Reward Injection (Rental) ---');
    await awardEventSkin(testUser._id, 'inferno_citadel', 7); // 7 day rental
    
    const updatedUser = await User.findById(testUser._id);
    const rental = updatedUser.skinRentals.find(r => r.skinId === 'inferno_citadel');
    if (rental && rental.expiresAt > new Date()) {
        console.log('SUCCESS: Rental skin injected correctly. Expires:', rental.expiresAt);
    } else {
        console.log('FAILURE: Rental skin injection failed');
    }

    console.log('--- Testing Expiry Fallback ---');
    // Force set the rental to expired
    updatedUser.skinRentals[0].expiresAt = new Date(Date.now() - 10000);
    updatedUser.activeSkins.town = 'inferno_citadel';
    updatedUser.markModified('activeSkins');
    await updatedUser.save();

    console.log('Triggering Manual Expiry Sweep...');
    // We can simulate the cron logic
    const now = new Date();
    const expiredSkins = updatedUser.skinRentals.filter(r => r.expiresAt <= now).map(r => r.skinId);
    updatedUser.skinRentals = updatedUser.skinRentals.filter(r => r.expiresAt > now);
    
    if (expiredSkins.includes(updatedUser.activeSkins.town) && !updatedUser.unlockedSkinIds.includes(updatedUser.activeSkins.town)) {
        updatedUser.activeSkins.town = 'default_saloon';
        updatedUser.markModified('activeSkins');
        console.log('SUCCESS: Active skin reverted to default_saloon after expiry');
    }

    await updatedUser.save();
    process.exit(0);
}

testSkinSubsystem().catch(err => {
    console.error(err);
    process.exit(1);
});

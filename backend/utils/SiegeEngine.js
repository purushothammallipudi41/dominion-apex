const TerritoryNode = require('../models/AllianceTerritory');

async function resolveSiegeBattle(rally, targetOutpost) {
    console.log(`[Siege] Resolving siege against outpost \${targetOutpost._id}...`);
    
    let attacker = {
        infantry: 0,
        cavalry: 0,
        archers: 0,
        rams: 0,
        catapults: 0
    };

    rally.joinedArmies.forEach(army => {
        attacker.infantry += army.infantryCount;
        attacker.cavalry += army.cavalryCount;
        attacker.archers += army.archerCount;
        attacker.rams += (army.ramCount || 0);
        attacker.catapults += (army.catapultCount || 0);
    });

    const initialAttackerTotal = attacker.infantry + attacker.cavalry + attacker.archers + attacker.rams + attacker.catapults;

    // 2. ROUND-BASED SIEGE ENGINE: 5 Rounds
    for (let round = 1; round <= 5; round++) {
        const currentTotal = attacker.infantry + attacker.cavalry + attacker.archers + attacker.rams + attacker.catapults;
        if (targetOutpost.currentHealth <= 0 || currentTotal <= 0) break;

        // Attacker Deals Damage
        // Infantry: 1x, Cavalry: 0.5x, Archers: 0.2x
        // Siege Weapons: 50x (5x base troop damage equivalent for demo balance)
        const troopDmg = (attacker.infantry * 10) + (attacker.cavalry * 5) + (attacker.archers * 2);
        const siegeDmg = (attacker.rams * 50) + (attacker.catapults * 75);
        const totalStructuralDmg = troopDmg + siegeDmg;

        targetOutpost.currentHealth -= totalStructuralDmg;

        // Outpost Fights Back (Static Defense)
        const casualties = 50; 
        const lossRatio = casualties / (currentTotal || 1);

        attacker.infantry = Math.max(0, Math.floor(attacker.infantry * (1 - lossRatio)));
        attacker.cavalry = Math.max(0, Math.floor(attacker.cavalry * (1 - lossRatio)));
        attacker.archers = Math.max(0, Math.floor(attacker.archers * (1 - lossRatio)));
        attacker.rams = Math.max(0, Math.floor(attacker.rams * (1 - lossRatio)));
        attacker.catapults = Math.max(0, Math.floor(attacker.catapults * (1 - lossRatio)));
    }

    const finalTotal = attacker.infantry + attacker.cavalry + attacker.archers + attacker.rams + attacker.catapults;
    const survivorRatio = finalTotal / (initialAttackerTotal || 1);
    
    // Update Rally Survivors
    rally.joinedArmies = rally.joinedArmies.map(army => ({
        ...army,
        infantryCount: Math.floor(army.infantryCount * survivorRatio),
        cavalryCount: Math.floor(army.cavalryCount * survivorRatio),
        archerCount: Math.floor(army.archerCount * survivorRatio),
        ramCount: Math.floor((army.ramCount || 0) * survivorRatio),
        catapultCount: Math.floor((army.catapultCount || 0) * survivorRatio),
        troopCount: Math.floor(army.troopCount * survivorRatio)
    }));

    if (targetOutpost.currentHealth <= 0) {
        targetOutpost.status = 'DESTROYED';
        targetOutpost.currentHealth = 0;
    }

    await targetOutpost.save();

    // FLASH SALE TRIGGER: WALLS BREACHED (Below 20% Health)
    if (targetOutpost.currentHealth > 0 && targetOutpost.currentHealth < (targetOutpost.maxHealth * 0.2)) {
        try {
            const { evaluateFlashSaleTrigger } = require('./FlashSaleTrigger');
            // If it's a city or personal outpost, we use the alliance leader as the proxy or specific owner
            const User = require('../models/User');
            const leader = await User.findOne({ allianceTag: targetOutpost.allianceTag, allianceRole: 'LEADER' });
            if (leader) {
                evaluateFlashSaleTrigger(leader._id, 'WALLS_BREACHED');
            }
        } catch (e) { console.error('[Siege] Flash sale trigger fail'); }
    }
    
    return {
        destroyed: targetOutpost.status === 'DESTROYED',
        remainingHealth: targetOutpost.currentHealth,
        survivorRatio
    };
}

module.exports = {
    resolveSiegeBattle
};


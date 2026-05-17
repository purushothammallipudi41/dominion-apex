const AllianceVault = require('../models/AllianceVault');
const AllianceTech = require('../models/AllianceTech');

// 3. LEVEL UP CALCULATION MATRIX
async function checkAllianceLevelUp(allianceTag) {
    try {
        const vault = await AllianceVault.findOne({ allianceTag });
        if (!vault) return;

        const xpRequired = vault.allianceLevel * 50000;

        if (vault.currentExperience >= xpRequired) {
            vault.currentExperience -= xpRequired;
            vault.allianceLevel += 1;

            // Expand maxMemberCapacity by +5 slots (Max 100)
            vault.maxMemberCapacity = Math.min(vault.maxMemberCapacity + 5, 100);

            // Inject unique cosmetic reward assets directly into AllianceTech
            if (vault.allianceLevel % 5 === 0) {
                await AllianceTech.findOneAndUpdate(
                    { allianceTag },
                    { $addToSet: { unlockedCosmetics: `BANNER_LVL_${vault.allianceLevel}` } },
                    { upsert: true }
                );
            }

            await vault.save();
            console.log(`[Alliance] ${allianceTag} Leveled Up to ${vault.allianceLevel}!`);
            
            // Recursive check in case they have enough for multiple levels
            await checkAllianceLevelUp(allianceTag);
        }
    } catch (err) {
        console.error('[Alliance] Level-up check failed:', err);
    }
}

async function addAllianceExperience(allianceTag, amount) {
    try {
        await AllianceVault.findOneAndUpdate(
            { allianceTag },
            { 
                $inc: { 
                    currentExperience: Math.floor(amount),
                    weeklyChallengePoints: Math.floor(amount) 
                } 
            },
            { upsert: true }
        );
        await checkAllianceLevelUp(allianceTag);
    } catch (err) {
        console.error('[Alliance] Failed to add experience:', err);
    }
}

module.exports = {
    checkAllianceLevelUp,
    addAllianceExperience
};


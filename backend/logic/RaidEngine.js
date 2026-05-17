const WorldBoss = require('../models/WorldBoss');
const Mail = require('../models/Mail');
const AllianceVault = require('../models/AllianceVault');

// 4. LOOT MATRIX DISPATCHER
async function resolveWorldBossDefeat(bossId) {
    try {
        const boss = await WorldBoss.findOne({ bossId });
        if (!boss || boss.status !== 'ACTIVE') return;

        boss.status = 'DEFEATED';
        await boss.save();

        if (boss.damageContribution.length === 0) return;

        // Sort by damage
        boss.damageContribution.sort((a, b) => b.totalDamageDealt - a.totalDamageDealt);
        const topAlliance = boss.damageContribution[0].allianceTag;

        console.log(`[Raid] Boss ${bossId} defeated! MVP Alliance: ${topAlliance}`);

        // A. Distribute MVP Rewards to Alliance Members
        const mvpAllianceMembers = await require('../models/User').find({ allianceTag: topAlliance });
        for (const member of mvpAllianceMembers) {
            const rewardMail = new Mail({
                userId: member._id,
                sender: 'KINGDOM_HERALD',
                subject: '🏆 RAID VICTORY: Hero Equipment Unlocked!',
                body: `Your alliance dealt the most damage to Boss ${bossId}. Claim your Rare Hero Equipment chest now!`,
                reward: {
                    gold: 5000,
                    chests: 1 // Logic to be handled by chest open system
                }
            });
            await rewardMail.save();
        }

        // B. Secondary participation rewards
        for (const entry of boss.damageContribution) {
            const participants = await require('../models/User').find({ allianceTag: entry.allianceTag });
            for (const p of participants) {
                const participationMail = new Mail({
                    userId: p._id,
                    sender: 'KINGDOM_HERALD',
                    subject: '⚔️ RAID PARTICIPATION: Gold Vault Split',
                    body: `Thank you for contributing ${entry.totalDamageDealt} damage to the Boss raid. Here is your share of the gold vault!`,
                    reward: {
                        gold: Math.floor(entry.totalDamageDealt * 0.1)
                    }
                });
                await participationMail.save();
            }
        }

        return true;
    } catch (err) {
        console.error('[Raid] Resolution failure:', err);
    }
}

async function applyRaidDamage(bossId, allianceTag, damage) {
    try {
        const boss = await WorldBoss.findOne({ bossId, status: 'ACTIVE' });
        if (!boss) return null;

        boss.currentHealth -= damage;
        
        // Track Alliance Contribution
        let entry = boss.damageContribution.find(e => e.allianceTag === allianceTag);
        if (!entry) {
            boss.damageContribution.push({ allianceTag, totalDamageDealt: damage });
        } else {
            entry.totalDamageDealt += damage;
        }

        if (boss.currentHealth <= 0) {
            boss.currentHealth = 0;
            await boss.save();
            await resolveWorldBossDefeat(bossId);
        } else {
            await boss.save();
        }

        return boss;
    } catch (err) {
        console.error('[Raid] Damage tracking failure:', err);
    }
}

module.exports = {
    applyRaidDamage,
    resolveWorldBossDefeat
};


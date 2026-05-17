const cron = require('node-cron');
const AllianceVault = require('../models/AllianceVault');
const Alliance = require('../models/Alliance');
const Mail = require('../models/Mail');

// 4. WEEKLY CHALLENGE RESET WORKER: Sunday night at 23:59 UTC
cron.schedule('59 23 * * 0', async () => {
    console.log('[Alliance] Starting weekly challenge reward distribution...');

    try {
        const activeAlliances = await AllianceVault.find({ weeklyChallengePoints: { $gt: 0 } });

        for (const vault of activeAlliances) {
            const points = vault.weeklyChallengePoints;
            let goldReward = 0;
            let speedupReward = 0;

            // Milestone Tiers
            if (points >= 1000000) { goldReward = 50000; speedupReward = 10; }
            else if (points >= 500000) { goldReward = 20000; speedupReward = 5; }
            else if (points >= 100000) { goldReward = 5000; speedupReward = 2; }

            if (goldReward > 0) {
                const alliance = await Alliance.findOne({ tag: vault.allianceTag });
                if (alliance) {
                    // Batch database call to deliver rewards to all members
                    const mailTasks = alliance.members.map(memberId => {
                        return new Mail({
                            userId: memberId,
                            sender: 'ALLIANCE_COMMAND',
                            subject: '🎖️ Weekly Challenge Rewards',
                            body: `Your alliance earned ${points.toLocaleString()} points this week. Claim your contribution rewards!`,
                            reward: { gold: goldReward, speedups: speedupReward }
                        }).save();
                    });
                    await Promise.all(mailTasks);
                    console.log(`[Alliance] Rewards sent to ${alliance.members.length} members of [${vault.allianceTag}].`);
                }
            }

            // Reset weekly points
            vault.weeklyChallengePoints = 0;
            await vault.save();
        }
    } catch (err) {
        console.error('[Alliance] Weekly reset failed:', err);
    }
});


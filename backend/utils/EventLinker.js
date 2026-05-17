const { awardEventSkin } = require('./EventRewardEngine');
const TreasuryLedger = require('../models/TreasuryLedger');
const InGameMail = require('../models/InGameMail');

const REWARD_CONFIG = {
    1: { skinId: 'ghost_rider_posse', duration: 7, label: '1st Place Reward: Unlocks 7-Day Ghost Rider Posse March Skin (+10% March Speed)' },
    2: { skinId: 'steam_shoveler', duration: 7, label: '2nd Place Reward: Unlocks 7-Day Steam Shoveler Gathering Skin (+10% Wood/Iron Speed)' },
    3: { skinId: 'gold_rush_palace', duration: 7, label: '3rd Place Reward: Unlocks 7-Day Gold Rush Barricade Town Wall Shield' }
};

/**
 * processLeaderboardRewards
 * Executes reward logic for the top contributors of an alliance cycle.
 */
async function processLeaderboardRewards(allianceTag, sortedRankedMembers) {
    console.log(`[EventLinker] Processing rewards for alliance: ${allianceTag}`);

    for (let i = 0; i < Math.min(sortedRankedMembers.length, 3); i++) {
        const member = sortedRankedMembers[i];
        const rank = i + 1;
        const reward = REWARD_CONFIG[rank];

        try {
            // 1. Inject Skin via secure Engine
            await awardEventSkin(member.userId, reward.skinId, reward.duration);

            // 2. Write to Treasury Ledger
            await TreasuryLedger.create({
                type: 'EVENT_REWARD_DISTRIBUTION',
                amount: { points: member.pointsThisWeek },
                recipientId: member.userId,
                notes: `Rank ${rank} Weekly Contribution - Alliance: ${allianceTag}`
            });

            console.log(`[EventLinker] Successfully rewarded User ${member.userId} (Rank ${rank})`);
        } catch (err) {
            console.error(`[EventLinker] Failed to reward User ${member.userId}:`, err.message);
        }
    }
}

module.exports = {
    processLeaderboardRewards,
    REWARD_CONFIG
};

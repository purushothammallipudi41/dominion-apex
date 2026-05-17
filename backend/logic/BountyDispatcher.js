const SupportTicket = require('../models/SupportTicket');
const Mail = require('../models/Mail');
const AchievementTree = require('../models/AchievementTree');

// 2. AUTOMATED REWARD DISPATCHER
async function dispatchBountyReward(ticketId) {
    try {
        const ticket = await SupportTicket.findById(ticketId);
        if (!ticket) throw new Error('Ticket not found');

        // Verify Status
        if (ticket.bountyStatus !== 'APPROVED') {
            console.warn(`[Bounty] Ticket ${ticketId} is not APPROVED for reward.`);
            return;
        }

        // Mapping Prize Matrix
        let goldReward = 0;
        let speedupReward = 0;
        let grantBadge = null;

        switch (ticket.bountyTier) {
            case 'LOW':
                goldReward = 500;
                speedupReward = 1;
                break;
            case 'MEDIUM':
                goldReward = 2000;
                speedupReward = 2;
                break;
            case 'HIGH':
            case 'CRITICAL':
                goldReward = 10000;
                grantBadge = 'BADGE_WHITE_HAT';
                break;
            default:
                return;
        }

        // A. Inject Reward via Mail API
        const rewardMail = new Mail({
            userId: ticket.userId,
            sender: 'SECURITY_OPERATIONS',
            subject: '🛡️ BUG BOUNTY REWARD: Security Contribution',
            body: `Your report (Ticket #${ticketId.toString().slice(-6)}) has been validated. Thank you for helping us fix Dominion Apex!`,
            reward: {
                gold: goldReward,
                speedups: speedupReward
            }
        });
        await rewardMail.save();

        // B. Grant "White Hat" Badge if applicable
        if (grantBadge) {
            await AchievementTree.findOneAndUpdate(
                { userId: ticket.userId },
                { $addToSet: { unlockedNodes: grantBadge } },
                { upsert: true }
            );
            console.log(`[Bounty] Granted ${grantBadge} to user ${ticket.userId}`);
        }

        // C. Atomic Status Update
        ticket.bountyStatus = 'REWARDED';
        ticket.status = 'RESOLVED';
        await ticket.save();

        console.log(`[Bounty] Dispatched ${ticket.bountyTier} reward to user ${ticket.userId}.`);
        return true;

    } catch (err) {
        console.error('[Bounty] Dispatch failure:', err);
        return false;
    }
}

module.exports = {
    dispatchBountyReward
};


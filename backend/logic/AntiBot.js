/**
 * Dominion Apex - Anti-Bot Behavioral Analysis
 */

const riskProfiles = {}; // userId -> { lastClicks: [], riskLevel: 'NONE', harvestCount: 0 }

const analyzeClickVariance = (userId, timestamp) => {
    if (!riskProfiles[userId]) {
        riskProfiles[userId] = { lastClicks: [], riskLevel: 'NONE', harvestCount: 0 };
    }

    const profile = riskProfiles[userId];
    profile.lastClicks.push(timestamp);

    if (profile.lastClicks.length > 50) {
        profile.lastClicks.shift();
        
        // Calculate Variances
        let intervals = [];
        for (let i = 1; i < profile.lastClicks.length; i++) {
            intervals.push(profile.lastClicks[i] - profile.lastClicks[i-1]);
        }

        const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
        const variance = intervals.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / intervals.length;

        // Zero variance or extremely low indicates mechanical repetition
        if (variance < 2) { 
            profile.riskLevel = 'SUSPECTED_BOT';
            return true; // Trigger Challenge
        }
    }
    return false;
};

const incrementHarvest = (userId) => {
    if (!riskProfiles[userId]) riskProfiles[userId] = { lastClicks: [], riskLevel: 'NONE', harvestCount: 0 };
    riskProfiles[userId].harvestCount++;
    if (riskProfiles[userId].harvestCount >= 50) {
        riskProfiles[userId].harvestCount = 0; // Reset after challenge
        return true;
    }
    return false;
};

module.exports = { analyzeClickVariance, incrementHarvest };
创新

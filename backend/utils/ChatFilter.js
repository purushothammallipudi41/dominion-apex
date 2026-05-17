const PROHIBITED_KEYWORDS = [
    'toxic', 'scam', 'exploit', 'offensiveWord1', 'offensiveWord2', // Add more real offensive words as needed
    'hack', 'cheat', 'harassment', 'slur1', 'slur2'
];

const chatInfractions = new Map(); // userId -> { count, windowStart }

/**
 * Sanitizes a chat message by masking prohibited keywords
 * @param {string} text 
 * @param {string} userId 
 * @returns {Object} { sanitizedText, matchCount }
 */
function sanitizeChatMessage(text, userId) {
    if (!text) return { sanitizedText: '', matchCount: 0 };
    
    let matchCount = 0;
    const filterRegex = new RegExp(PROHIBITED_KEYWORDS.join('|'), 'gi');

    const sanitizedText = text.replace(filterRegex, (match) => {
        matchCount++;
        return '*'.repeat(match.length);
    });

    // Track infractions in memory
    if (matchCount > 0 && userId) {
        const now = Date.now();
        let record = chatInfractions.get(userId);
        
        if (!record || (now - record.windowStart > 60000)) {
            record = { count: matchCount, windowStart: now };
        } else {
            record.count += matchCount;
        }
        chatInfractions.set(userId, record);
    }

    return { sanitizedText, matchCount, totalInfractions: chatInfractions.get(userId)?.count || 0 };
}

module.exports = { sanitizeChatMessage };


/**
 * 1. MODERATION MATRIX UTILITY
 * ChatFilter.js - Real-time toxicity and restricted string filter
 */

const TOXIC_PATTERNS = [
    /badword1/gi,
    /toxicphrase/gi,
    /scam-link-pattern/gi,
    /\b(f[u*]{1,2}ck)\b/gi,
    /\b(sh[i*]{1,2}t)\b/gi,
    // Add more patterns here
];

function censorText(rawMessage) {
    let censored = rawMessage;
    let violationTriggered = false;

    TOXIC_PATTERNS.forEach(pattern => {
        if (pattern.test(censored)) {
            violationTriggered = true;
            censored = censored.replace(pattern, (match) => '*'.repeat(match.length));
        }
    });

    return { censored, violationTriggered };
}

module.exports = { censorText };
创新

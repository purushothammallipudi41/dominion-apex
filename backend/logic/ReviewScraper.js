const axios = require('axios');
const xml2js = require('xml2js');

// 3. INLINE SENTIMENT ANALYSIS
function evaluateReviewText(body, rating) {
    const criticalKeywords = ['crash', 'freeze', 'lag', 'login fail', 'black screen', 'broken', 'worst'];
    const lowerBody = body.toLowerCase();
    
    if (rating < 3 && criticalKeywords.some(kw => lowerBody.includes(kw))) {
        return 'NEGATIVE_CRITICAL';
    }
    if (rating >= 4) return 'POSITIVE';
    if (rating <= 2) return 'NEUTRAL'; // Default for low rating without keywords
    return 'NEUTRAL';
}

// 2. FEED PARSER SERVICE
async function scrapeAppleReviews(appId, country = 'us') {
    try {
        const url = `https://itunes.apple.com/${country}/rss/customerreviews/id=${appId}/xml`;
        const res = await axios.get(url);
        const parser = new xml2js.Parser();
        const result = await parser.parseStringPromise(res.data);
        
        const entries = result.feed.entry || [];
        // Skip the first entry as it's the app info
        return entries.slice(1).map(e => ({
            reviewId: e.id[0],
            platform: 'IOS',
            rating: parseInt(e['im:rating'][0]),
            author: e.author[0].name[0],
            title: e.title[0],
            body: e.content[0]._,
            timestamp: new Date(e.updated[0])
        }));
    } catch (err) {
        console.error('[Scraper] Apple fetch failed:', err);
        return [];
    }
}

module.exports = {
    scrapeAppleReviews,
    evaluateReviewText
};


const cron = require('node-cron');
const AppStoreReview = require('../models/AppStoreReview');
const { scrapeAppleReviews, evaluateReviewText } = require('./ReviewScraper');

// 4. SERVER CRON AUTOMATION: Every 4 hours
cron.schedule('0 */4 * * *', async () => {
    console.log('[Scraper] Starting periodic review ingestion...');

    try {
        const appId = process.env.APPLE_APP_ID || '1234567890'; // Mock ID
        const reviews = await scrapeAppleReviews(appId);

        for (const r of reviews) {
            // Check for duplicates
            const existing = await AppStoreReview.findOne({ reviewId: r.reviewId });
            if (!existing) {
                const sentiment = evaluateReviewText(r.body, r.rating);
                
                const newReview = new AppStoreReview({
                    ...r,
                    sentimentScore: sentiment
                });
                
                await newReview.save();
                if (sentiment === 'NEGATIVE_CRITICAL') {
                    console.warn(`[Scraper] CRITICAL REVIEW DETECTED: ${r.reviewId}`);
                    // Optionally trigger SRE alert here
                }
            }
        }
        console.log(`[Scraper] Ingestion complete. Processed ${reviews.length} entries.`);
    } catch (err) {
        console.error('[Scraper] Cron execution failure:', err);
    }
});


const express = require('express');
const router = express.Router();
const AnalyticsEvent = require('../models/AnalyticsEvent');

// @route   POST /api/analytics/log-event
// @desc    Asynchronous, non-blocking event ingestion
router.post('/log-event', (req, res) => {
    // Return 202 Accepted immediately
    res.status(202).send('Accepted');

    // Process asynchronously
    const { userId, eventType, metadata, sessionDuration } = req.body;
    const event = new AnalyticsEvent({ userId, eventType, metadata, sessionDuration });
    event.save().catch(err => console.error('[Analytics] Ingestion Error:', err));
});

// @route   GET /api/admin/funnel-report
// @desc    Aggregate drop-off metrics across core milestones
router.get('/funnel-report', async (req, res) => {
    try {
        const funnel = await AnalyticsEvent.aggregate([
            {
                $group: {
                    _id: "$eventType",
                    uniqueUsers: { $addToSet: "$userId" }
                }
            },
            {
                $project: {
                    eventType: "$_id",
                    count: { $size: "$uniqueUsers" }
                }
            }
        ]);
        
        // Calculate drop-off logic would go here
        res.json(funnel);
    } catch (err) {
        res.status(500).send('Aggregation failure');
    }
});

module.exports = router;
创新

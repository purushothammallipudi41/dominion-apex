const express = require('express');
const router = express.Router();
const User = require('../models/User');

// @route   GET /api/admin/cohort-report
// @desc    Generate weekly retention cohort report
// @access  Private (Admin)
router.get('/cohort-report', async (req, res) => {
    try {
        // Multi-stage MongoDB Aggregation Pipeline
        const pipeline = [
            {
                $project: {
                    _id: 1,
                    createdAt: 1,
                    cohortWeek: {
                        $dateToString: { format: "%Y-W%V", date: "$createdAt" }
                    }
                }
            },
            {
                $lookup: {
                    from: "analyticsevents", // Mongoose pluralizes AnalyticsEvent
                    let: { userId: "$_id", regDate: "$createdAt" },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ["$userId", "$$userId"] },
                                        { $in: ["$eventType", ["SESSION_START", "CANVAS_INIT"]] }
                                    ]
                                }
                            }
                        },
                        {
                            $project: {
                                daysSinceReg: {
                                    $divide: [
                                        { $subtract: ["$timestamp", "$$regDate"] },
                                        1000 * 60 * 60 * 24
                                    ]
                                }
                            }
                        }
                    ],
                    as: "events"
                }
            },
            {
                $addFields: {
                    retainedD1: {
                        $gt: [{ $size: { $filter: { input: "$events", cond: { $and: [ { $gte: ["$$this.daysSinceReg", 1] }, { $lt: ["$$this.daysSinceReg", 2] } ] } } } }, 0]
                    },
                    retainedD7: {
                        $gt: [{ $size: { $filter: { input: "$events", cond: { $and: [ { $gte: ["$$this.daysSinceReg", 7] }, { $lt: ["$$this.daysSinceReg", 8] } ] } } } }, 0]
                    },
                    retainedD30: {
                        $gt: [{ $size: { $filter: { input: "$events", cond: { $and: [ { $gte: ["$$this.daysSinceReg", 30] }, { $lt: ["$$this.daysSinceReg", 31] } ] } } } }, 0]
                    }
                }
            },
            {
                $group: {
                    _id: "$cohortWeek",
                    totalUsers: { $sum: 1 },
                    d1Users: { $sum: { $cond: ["$retainedD1", 1, 0] } },
                    d7Users: { $sum: { $cond: ["$retainedD7", 1, 0] } },
                    d30Users: { $sum: { $cond: ["$retainedD30", 1, 0] } }
                }
            },
            {
                $project: {
                    _id: 0,
                    cohortWeek: "$_id",
                    totalUsers: 1,
                    // If totalUsers is 0, prevent division by zero
                    d1: { $cond: [ { $eq: ["$totalUsers", 0] }, 0, { $round: [{ $multiply: [{ $divide: ["$d1Users", "$totalUsers"] }, 100] }, 1] } ] },
                    d7: { $cond: [ { $eq: ["$totalUsers", 0] }, 0, { $round: [{ $multiply: [{ $divide: ["$d7Users", "$totalUsers"] }, 100] }, 1] } ] },
                    d30: { $cond: [ { $eq: ["$totalUsers", 0] }, 0, { $round: [{ $multiply: [{ $divide: ["$d30Users", "$totalUsers"] }, 100] }, 1] } ] }
                }
            },
            { $sort: { cohortWeek: -1 } }
        ];

        const report = await User.aggregate(pipeline);
        res.json(report);
    } catch (err) {
        console.error('[Cohorts] Aggregation Error:', err);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
创新

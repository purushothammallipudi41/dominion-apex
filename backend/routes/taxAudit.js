const express = require('express');
const router = express.Router();
const TaxLedger = require('../models/TaxLedger');
const User = require('../models/User');

// Memory Cache Wrapper
const CACHE_TTL = 30 * 1000; // 30 seconds
const dashboardCache = new Map();

// @route   GET /api/tax/audit-summary
// @desc    Retrieve aggregated tax telemetry dashboard
// @access  Alliance Officers only
router.get('/audit-summary', async (req, res) => {
    try {
        const userId = req.headers['x-user-id']; // Or however auth is passed in this system
        const user = await User.findById(userId);

        if (!user || (user.role !== 'LEADER' && user.role !== 'OFFICER')) {
            return res.status(403).json({ msg: 'Unauthorized. Officers only.' });
        }

        const allianceTag = user.allianceTag;
        
        // Cache Check
        if (dashboardCache.has(allianceTag)) {
            const cached = dashboardCache.get(allianceTag);
            if (Date.now() - cached.timestamp < CACHE_TTL) {
                return res.json(cached.data);
            }
        }

        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

        // Advanced Aggregation Framework
        const aggregationResult = await TaxLedger.aggregate([
            { $match: { allianceTag, timestamp: { $gte: sevenDaysAgo } } },
            {
                $facet: {
                    RevenueOverTime: [
                        {
                            $group: {
                                _id: {
                                    date: { $dateToString: { format: "%Y-%m-%d", date: "$timestamp" } },
                                    resourceType: "$resourceType"
                                },
                                totalAmount: { $sum: "$amountTaxed" }
                            }
                        },
                        { $sort: { "_id.date": 1 } }
                    ],
                    TopContributors: [
                        {
                            $group: {
                                _id: {
                                    contributorId: "$contributorId",
                                    contributorAllianceTag: "$contributorAllianceTag"
                                },
                                totalGenerated: { $sum: "$amountTaxed" }
                            }
                        },
                        { $sort: { totalGenerated: -1 } },
                        { $limit: 10 }
                    ],
                    Hotspots: [
                        {
                            $group: {
                                _id: "$taxCollectorId",
                                totalYield: { $sum: "$amountTaxed" },
                                coordinates: { $first: "$coordinates" }
                            }
                        },
                        { $sort: { totalYield: -1 } }
                    ],
                    RecentTransactions: [
                        { $sort: { timestamp: -1 } },
                        { $limit: 20 }
                    ],
                    ForeignTaxIncome: [
                        {
                            $group: {
                                _id: { isForeign: { $ne: ["$contributorAllianceTag", allianceTag] } },
                                totalAmount: { $sum: "$amountTaxed" }
                            }
                        }
                    ]
                }
            }
        ]);

        const data = aggregationResult[0];

        // Enrich Top Contributors with Usernames
        if (data.TopContributors.length > 0) {
            const userIds = data.TopContributors.map(c => c._id.contributorId);
            const users = await User.find({ _id: { $in: userIds } }, 'username');
            const userMap = {};
            users.forEach(u => userMap[u._id.toString()] = u.username);
            
            data.TopContributors = data.TopContributors.map(c => ({
                ...c,
                username: userMap[c._id.contributorId.toString()] || 'Unknown'
            }));
        }

        // Enrich Recent Transactions
        if (data.RecentTransactions.length > 0) {
            const userIds = data.RecentTransactions.map(tx => tx.contributorId);
            const users = await User.find({ _id: { $in: userIds } }, 'username');
            const userMap = {};
            users.forEach(u => userMap[u._id.toString()] = u.username);

            data.RecentTransactions = data.RecentTransactions.map(tx => ({
                ...tx,
                username: userMap[tx.contributorId.toString()] || 'Unknown'
            }));
        }

        dashboardCache.set(allianceTag, {
            timestamp: Date.now(),
            data: data
        });

        res.json(data);
    } catch (err) {
        console.error('[TaxAudit] Aggregation Error:', err);
        res.status(500).send('Server Error');
    }
});

const { AllianceTreasury } = require('../models/AllianceTreasury');

// @route   GET /api/tax/dividend-projection
// @desc    Calculate projected weekly dividend distributions
// @access  Alliance Members
router.get('/dividend-projection', async (req, res) => {
    try {
        const userId = req.headers['x-user-id'];
        const user = await User.findById(userId);

        if (!user || !user.allianceTag) {
            return res.status(403).json({ msg: 'Unauthorized. Alliance membership required.' });
        }

        const allianceTag = user.allianceTag;
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

        // 1. Fetch Treasury
        const treasury = await AllianceTreasury.findOne({ allianceTag });
        if (!treasury) return res.status(404).json({ msg: 'Treasury not found' });

        // 2. Aggregate contributions from THIS alliance's members only
        // Filter: contributorAllianceTag === allianceTag
        const contributions = await TaxLedger.aggregate([
            { 
                $match: { 
                    allianceTag, 
                    contributorAllianceTag: allianceTag,
                    timestamp: { $gte: sevenDaysAgo } 
                } 
            },
            {
                $group: {
                    _id: "$contributorId",
                    totalGenerated: { $sum: "$amountTaxed" }
                }
            },
            { $sort: { totalGenerated: -1 } }
        ]);

        const totalTaxGenerated = contributions.reduce((acc, curr) => acc + curr.totalGenerated, 0);
        
        // 3. Enrich with Usernames and calculate projections
        const userIds = contributions.map(c => c._id);
        const users = await User.find({ _id: { $in: userIds } }, 'username');
        const userMap = {};
        users.forEach(u => userMap[u._id.toString()] = u.username);

        const payoutPool = {
            gold: treasury.balance.gold * treasury.dividendPayoutPercentage,
            iron: treasury.balance.iron * treasury.dividendPayoutPercentage,
            timber: treasury.balance.timber * treasury.dividendPayoutPercentage
        };

        const projections = contributions.map(c => {
            const share = totalTaxGenerated > 0 ? (c.totalGenerated / totalTaxGenerated) : 0;
            return {
                userId: c._id,
                username: userMap[c._id.toString()] || 'Unknown',
                contributionVolume: c.totalGenerated,
                contributionShare: share,
                projectedGold: Math.floor(payoutPool.gold * share),
                projectedIron: Math.floor(payoutPool.iron * share),
                projectedTimber: Math.floor(payoutPool.timber * share)
            };
        });

        res.json({
            allianceTag,
            dividendPayoutPercentage: treasury.dividendPayoutPercentage,
            lastPayoutTimestamp: treasury.lastPayoutTimestamp,
            payoutPool,
            totalTaxGenerated,
            projections
        });

    } catch (err) {
        console.error('[TaxAudit] Projection Error:', err);
        res.status(500).send('Server Error');
    }
});

module.exports = router;


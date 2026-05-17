const express = require('express');
const router = express.Router();
const TaxCollector = require('../models/TaxCollector');
const { AllianceTreasury } = require('../models/AllianceTreasury');
const User = require('../models/User');
const City = require('../models/City');
const mongoose = require('mongoose');
const { executeCombatResolution } = require('../logic/CombatEngine');

// @route   GET /api/tax-post/status
// @desc    View active posts and vault capacities
router.get('/status', async (req, res) => {
    try {
        // Return all operational or full posts for canvas rendering
        const posts = await TaxCollector.find({ status: { $in: ['OPERATIONAL', 'FULL'] } });
        res.json(posts);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/tax-post/collect
// @desc    Secure officer-only route to flush vault into Alliance Treasury
router.post('/collect', async (req, res) => {
    const { userId, postId } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const user = await User.findById(userId).session(session);
        if (!user || (user.role !== 'LEADER' && user.role !== 'OFFICER')) {
            await session.abortTransaction();
            return res.status(403).json({ msg: 'Unauthorized. Officers only.' });
        }

        const post = await TaxCollector.findById(postId).session(session);
        if (!post || post.allianceTag !== user.allianceTag) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Invalid post or alliance mismatch.' });
        }

        const collected = { ...post.vault };
        if (collected.gold === 0 && collected.iron === 0 && collected.timber === 0) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Vault is empty.' });
        }

        // Add to treasury
        await AllianceTreasury.findOneAndUpdate(
            { allianceTag: user.allianceTag },
            { $inc: { 
                "balance.gold": collected.gold, 
                "balance.iron": collected.iron, 
                "balance.timber": collected.timber 
            }},
            { session, upsert: true }
        );

        // Reset vault
        post.vault = { gold: 0, iron: 0, timber: 0 };
        post.status = 'OPERATIONAL';
        await post.save({ session });

        await session.commitTransaction();

        const io = req.app.get('io');
        io.emit('tax_post_update', post);

        res.json({ success: true, collected });
    } catch (err) {
        await session.abortTransaction();
        console.error('[Tax] Collect Error:', err);
        res.status(500).send('Server Error');
    } finally {
        session.endSession();
    }
});

// @route   POST /api/tax-post/raid
// @desc    Allow rivals to attack the post and steal 50% of the vault
router.post('/raid', async (req, res) => {
    const { userId, postId, attackerArmy } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const attacker = await User.findById(userId).session(session);
        const post = await TaxCollector.findById(postId).session(session);

        if (!post || post.status !== 'OPERATIONAL' && post.status !== 'FULL') {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Invalid or inactive post.' });
        }

        if (post.allianceTag === attacker.allianceTag) {
            await session.abortTransaction();
            return res.status(400).json({ msg: 'Cannot raid your own alliance post.' });
        }

        // Mocking Attacker Army Construction from request for simulation
        const mockRally = {
            allianceTag: attacker.allianceTag,
            joinedArmies: [{
                userId: attacker._id,
                ...attackerArmy, 
                troopCount: attackerArmy.infantryCount + attackerArmy.cavalryCount + attackerArmy.archerCount
            }]
        };

        // Post Defense (Mocked for now, assumes static defense or requires guards in future)
        const postDefenders = { infantry: 500, cavalry: 200, archers: 300 };

        const battleResult = await executeCombatResolution(mockRally, null, postDefenders);

        if (battleResult.winner === 'ATTACKER') {
            // Pillaged 50% of vault
            const pillaged = {
                gold: Math.floor(post.vault.gold * 0.5),
                iron: Math.floor(post.vault.iron * 0.5),
                timber: Math.floor(post.vault.timber * 0.5)
            };

            // Deduct from post
            post.vault.gold -= pillaged.gold;
            post.vault.iron -= pillaged.iron;
            post.vault.timber -= pillaged.timber;
            post.status = 'OPERATIONAL'; // Not full anymore
            await post.save({ session });

            // Credit Attacker Cargo/City
            await City.findOneAndUpdate(
                { userId: attacker._id },
                { $inc: { "resources.gold": pillaged.gold, "resources.iron": pillaged.iron, "resources.timber": pillaged.timber } },
                { session }
            );

            // Send Alert to Owner Alliance
            const { sendAllianceAlert } = require('../utils/AlertManager');
            const io = req.app.get('io');
            await sendAllianceAlert(
                post.allianceTag,
                'COMBAT',
                'Tax Post Raided!',
                `Our Tax Post at [${post.coordinates.x}, ${post.coordinates.y}] was successfully raided by \${attacker.username}. They pillaged \${pillaged.gold} Gold, \${pillaged.iron} Iron, and \${pillaged.timber} Timber.`,
                { coordinates: post.coordinates },
                io
            );
            
            io.emit('tax_post_update', post);
        }

        await session.commitTransaction();
        res.json({ success: true, winner: battleResult.winner });
    } catch (err) {
        await session.abortTransaction();
        console.error('[Tax] Raid Error:', err);
        res.status(500).send('Server Error');
    } finally {
        session.endSession();
    }
});

module.exports = router;


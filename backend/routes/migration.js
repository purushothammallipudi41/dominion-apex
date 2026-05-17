const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const User = require('../models/User');
const City = require('../models/City');
const RealmTransfer = require('../models/RealmTransfer');
const axios = require('axios');

// 3. Footprint Eraser Matrix
async function wipeSourceGridFootprint(userId) {
    const City = require('../models/City');
    await City.deleteOne({ userId });
    console.log(`[Migration] Scrubbed world map footprint for User ${userId}`);
}

// 4. TARGET IMPORT HANDSHAKE
async function importCharacterToTarget(targetServerUri, payload) {
    try {
        const response = await axios.post(`${targetServerUri}/api/migration/ingest`, payload, {
            headers: { 'X-Internal-Secret': process.env.INTERNAL_CLUSTER_SECRET }
        });
        return response.data.success;
    } catch (err) {
        console.error('[Migration] Target ingestion failed:', err.message);
        return false;
    }
}

// 2. ACROSS-CLUSTER ATOMIC EXPORT API
router.post('/migrate-realm', async (req, res) => {
    const { userId, targetServerNode, targetServerUri } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const user = await User.findById(userId).session(session);
        if (!user) throw new Error('User not found');

        // A. Verification Checks
        if (user.realmTransferTokens < 1) throw new Error('No Realm Transfer Tokens available');
        if (user.allianceTag) throw new Error('Must leave Alliance before migrating realms');

        const city = await City.findOne({ userId }).session(session);
        if (!city) throw new Error('City state not found');

        // B. Freeze and Serialize
        user.isLoginFrozen = true;
        user.realmTransferTokens -= 1;
        await user.save({ session });

        const transfer = new RealmTransfer({
            userId,
            sourceServerNode: process.env.SERVER_NODE_ID || 'REALM_ALPHA',
            targetServerNode,
            cityStateBackup: city.toObject(),
            status: 'EXPORTED'
        });
        await transfer.save({ session });

        // Atomic commit of export state
        await session.commitTransaction();
        session.endSession();

        // C. Target Handshake
        const success = await importCharacterToTarget(targetServerUri, {
            user: user.toObject(),
            city: city.toObject(),
            transferId: transfer._id
        });

        if (success) {
            // D. Success Cleanup
            await wipeSourceGridFootprint(userId);
            transfer.status = 'COMMITTED';
            await transfer.save();
            res.json({ success: true, msg: 'Migration committed to target shard.' });
        } else {
            throw new Error('TARGET_INGESTION_FAILED');
        }

    } catch (err) {
        await session.abortTransaction();
        session.endSession();

        // 5. ERROR ROLLBACK BACKWARD CONTROLLER
        console.error('[Migration] Failed. Rolling back source state.');
        const user = await User.findById(userId);
        if (user) {
            user.isLoginFrozen = false;
            user.realmTransferTokens += 1; // Refund token
            await user.save();
        }
        
        await RealmTransfer.findOneAndUpdate({ userId, status: 'EXPORTED' }, { status: 'FAILED' });
        res.status(500).json({ success: false, error: err.message });
    }
});

// Internal ingestion gate for target node
router.post('/ingest', async (req, res) => {
    const { user, city, transferId } = req.body;
    // Verify internal secret...
    
    try {
        // Find fresh coordinates (Mock: placing at random 2000-3000 range)
        city.x = Math.floor(Math.random() * 1000) + 2000;
        city.y = Math.floor(Math.random() * 1000) + 2000;

        // Inject assets
        await User.create(user);
        await City.create(city);
        
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;


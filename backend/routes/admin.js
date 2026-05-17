const express = require('express');
const router = express.Router();
const User = require('../models/User');
const InfernoEvent = require('../models/InfernoEvent');
const { syncInfernoCache, redisClient } = require('../logic/LiveOpsEngine');

// 3. ADAPTIVE OVERRIDE APIS
router.post('/trigger-flash-inferno', async (req, res) => {
    const { userId, targetDurationMinutes, pointMultiplier, overrideTitle } = req.body;

    try {
        const admin = await User.findById(userId);
        if (!admin || admin.role !== 'ADMIN') {
            return res.status(403).json({ msg: 'Unauthorized' });
        }

        const activeEventId = await redisClient.get('event:inferno:current');
        if (!activeEventId) return res.status(404).json({ msg: 'No active event' });

        const event = await InfernoEvent.findOne({ eventId: activeEventId });
        if (event) {
            event.adminMultiplier = pointMultiplier || 2.0;
            event.isFlashEvent = true;
            event.customEventTitle = overrideTitle || "URGENT FLASH CHALLENGE";
            
            if (targetDurationMinutes) {
                event.endTime = new Date(Date.now() + targetDurationMinutes * 60000);
            }

            await event.save();
            await syncInfernoCache(activeEventId);

            // 4. LIVE NETWORK BROADCAST
            const io = req.app.get('io');
            if (io) {
                io.emit('inferno_flash_override', {
                    title: event.customEventTitle,
                    multiplier: event.adminMultiplier,
                    endTime: event.endTime
                });
            }

            res.json({ success: true, event });
        }
    } catch (err) {
        console.error('[Admin] Flash trigger failed:', err);
        res.status(500).send('Server error');
    }
});

// 4. ADMIN TOGGLE API
router.post('/toggle-feature', async (req, res) => {
    const { userId, flagKey, isEnabled, maintenanceMessage } = req.body;

    try {
        const admin = await User.findById(userId);
        if (!admin || (admin.role !== 'ADMIN' && admin.role !== 'MODERATOR')) {
            return res.status(403).json({ msg: 'Unauthorized' });
        }

        const FeatureFlag = require('../models/FeatureFlag');
        let flag = await FeatureFlag.findOne({ flagKey: flagKey.toUpperCase() });
        
        if (!flag) {
            flag = new FeatureFlag({ flagKey: flagKey.toUpperCase() });
        }

        flag.isEnabled = isEnabled;
        if (maintenanceMessage) flag.maintenanceMessage = maintenanceMessage;
        
        await flag.save();

        // Immediate cache refresh
        const { loadFeatureFlagsIntoCache } = require('../logic/LiveOpsEngine');
        await loadFeatureFlagsIntoCache();

        res.json({ success: true, flag });
    } catch (err) {
        console.error('[Admin] Feature toggle failed:', err);
        res.status(500).send('Server error');
    }
});

module.exports = router;


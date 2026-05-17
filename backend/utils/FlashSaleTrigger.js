const FlashSaleInstance = require('../models/FlashSale');
const { PACK_CATALOG } = require('../models/PurchasePack');

/**
 * FlashSaleTrigger
 * Evaluates contextual gameplay events to trigger time-limited promotional bundles.
 */
async function evaluateFlashSaleTrigger(userId, triggerType) {
    try {
        // 1. Check if the user already has an active (unexpired, unpurchased) flash sale
        const existingActive = await FlashSaleInstance.findOne({
            userId,
            isPurchased: false,
            expiresAt: { $gt: new Date() }
        });

        if (existingActive) return; // Only one active flash sale at a time

        // 2. Select an appropriate promotional companion pack based on trigger type
        let targetPackId = '';
        switch (triggerType) {
            case 'WALLS_BREACHED':
                // Focus on war chests for resupply
                targetPackId = 'WARLORD_PACK_CRIMSON';
                break;
            case 'CARAVAN_LOST':
                // Focus on economy/stealth to recover
                targetPackId = 'STEALTH_EVASION_KIT';
                break;
            case 'RESEARCH_STALLED':
                // Focus on speedups (e.g., Pioneer Pack Lvl 2)
                targetPackId = 'PIONEER_PACK_LVL2';
                break;
            default:
                targetPackId = 'PIONEER_PACK_LVL1';
        }

        const pack = PACK_CATALOG.find(p => p.packId === targetPackId);
        if (!pack) return;

        // 3. Create the Flash Sale Instance
        const activatedAt = new Date();
        const expiresAt = new Date(activatedAt.getTime() + 3600000); // 1 hour duration

        const flashSale = new FlashSaleInstance({
            userId,
            triggerType,
            associatedPackId: targetPackId,
            discountPercent: 50, // 50% discount
            activatedAt,
            expiresAt
        });

        await flashSale.save();

        // 4. Emit real-time socket packet directly to the user
        if (global.io) {
            // Find user socket room (assuming users are in their own rooms or we filter by user_id_ref)
            // We use a specific event naming convention for individual users if applicable, or target by userId.
            // For now, we emit globally with userId filter or to a specific room if managed.
            global.io.emit('flash_sale_triggered', {
                userId,
                instanceId: flashSale._id,
                triggerType,
                pack: {
                    ...pack,
                    discountedPrice: (pack.costUSD * 0.5).toFixed(2),
                    discountPercent: 50
                },
                expiresAt
            });
        }

        console.log(`[FlashSale] Triggered \${triggerType} for User \${userId}. Pack: \${targetPackId}`);

    } catch (err) {
        console.error('[FlashSale] Trigger Evaluation Error:', err);
    }
}

module.exports = { evaluateFlashSaleTrigger };

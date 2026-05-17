const cron = require('node-cron');
const { User } = require('../models/User');
const { UserPurchaseHistory, PACK_CATALOG } = require('../models/PurchasePack');
const FraudAuditLog = require('../models/FraudAuditLog');

/**
 * runCrossSystemFinancialAudit
 * Cross-references account balances against verified ledger receipts.
 * Flags discrepancies as potential unauthorized currency injections.
 */
async function runCrossSystemFinancialAudit() {
    console.log('[DevSecOps] Starting Cross-System Financial Audit...');
    
    try {
        const users = await User.find({ status: { $ne: 'BANNED' } });
        
        for (const user of users) {
            // 1. Calculate Expected Gold from Purchase History
            const history = await UserPurchaseHistory.findOne({ userId: user._id });
            let expectedGold = 0;
            
            if (history) {
                history.purchasedPackIds.forEach(p => {
                    const pack = PACK_CATALOG.find(cat => cat.packId === p.packId);
                    if (pack) {
                        expectedGold += (pack.payout.goldCoins * p.purchaseCount);
                    }
                });
            }

            // 2. Add Base Gold (starting balance if any)
            expectedGold += 1000; // Assuming 1000 base starting gold

            // 3. Reconcile with current balance
            const currentGold = user.premiumCurrency.goldCoins;
            const threshold = expectedGold * 1.1; // 10% variance allowance for gameplay rewards/mining

            if (currentGold > threshold) {
                console.warn(`[AUDIT] Discrepancy found for User ${user.username}. Expected: ${expectedGold}, Current: ${currentGold}`);
                
                await FraudAuditLog.create({
                    userId: user._id,
                    flagType: 'GOLD_INJECTION_ATTEMPT',
                    transactionDetails: { transactionId: 'AUDIT_FAIL', packId: 'VARIOUS', reportedCostUSD: 0 },
                    riskScore: 85,
                    actionTaken: 'QUARANTINED'
                });

                // QUARANTINE: Dynamic tier lowering and status update
                user.status = 'QUARANTINED';
                user.quarantineDetails = {
                    reason: 'Financial Telemetry Mismatch',
                    detectedAt: new Date(),
                    discrepancy: currentGold - expectedGold
                };
                
                await user.save();
                
                if (global.io) {
                    global.io.to(`user_${user._id}`).emit('account_quarantined', { 
                        reason: 'Your account has been restricted pending a financial audit.' 
                    });
                }
            }
        }
        
        console.log('[DevSecOps] Financial Audit Complete.');
    } catch (err) {
        console.error('[DevSecOps] Audit Job Failed:', err);
    }
}

// CRON: Run every 4 hours
cron.schedule('0 */4 * * *', runCrossSystemFinancialAudit);

module.exports = { runCrossSystemFinancialAudit };

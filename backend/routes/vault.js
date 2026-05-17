const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Alliance = require('../models/Alliance');
const AllianceVault = require('../models/AllianceVault');
const City = require('../models/City');
const User = require('../models/User');

// @route   GET /api/vault/status/:allianceTag
router.get('/status/:allianceTag', async (req, res) => {
    try {
        const vault = await AllianceVault.findOne({ allianceTag: req.params.allianceTag });
        if (!vault) return res.status(404).json({ msg: 'Vault not found' });
        res.json(vault);
    } catch (err) {
        console.error('[Vault] Status Error:', err);
        res.status(500).send('Server Error');
    }
});

// Core function for internal use (e.g. Chat Commands)
async function performDeposit(userId, allianceTag, amount) {
    const session = await mongoose.startSession();
    try {
        session.startTransaction();

        const user = await User.findById(userId).session(session);
        const city = await City.findOne({ userId }).session(session);
        
        if (!city) throw new Error('City not found');
        
        // Verify user has resources
        for (const [resType, val] of Object.entries(amount)) {
            if ((city.resources[resType] || 0) < val) {
                throw new Error(`Insufficient ${resType} to deposit`);
            }
            city.resources[resType] -= val;
        }
        await city.save({ session });

        let vault = await AllianceVault.findOne({ allianceTag }).session(session);
        if (!vault) {
            vault = new AllianceVault({ allianceTag });
        }

        // Increment Vault
        for (const [resType, val] of Object.entries(amount)) {
            vault.storedResources[resType] = (vault.storedResources[resType] || 0) + val;
        }

        // Ledger Log
        vault.transactionHistory.push({
            userId,
            username: user.username,
            action: 'DEPOSIT',
            amount
        });

        // Maintain array size limit
        if (vault.transactionHistory.length > 50) vault.transactionHistory.shift();

        await vault.save({ session });

        // 4. Update Weekly Contribution
        const { AllianceContributionSummary } = require('../models/AllianceContribution');
        const points = Math.floor(
            ((amount.gold || 0) / 100) + 
            ((amount.iron || 0) / 100) + 
            ((amount.timber || 0) / 200)
        );

        if (points > 0) {
            await AllianceContributionSummary.findOneAndUpdate(
                { allianceTag, userId },
                { 
                    $inc: { 
                        pointsThisWeek: points,
                        "resourcesDonated.gold": amount.gold || 0,
                        "resourcesDonated.iron": amount.iron || 0,
                        "resourcesDonated.timber": amount.timber || 0
                    },
                    $set: { username: user.username }
                },
                { upsert: true, session }
            );
        }

        await session.commitTransaction();
        session.endSession();

        return { success: true, cityResources: city.resources, vaultResources: vault.storedResources };
    } catch (err) {
        await session.abortTransaction();
        session.endSession();
        return { success: false, msg: err.message };
    }
}

// @route   POST /api/vault/deposit
router.post('/deposit', async (req, res) => {
    const { userId, allianceTag, amount } = req.body;
    const result = await performDeposit(userId, allianceTag, amount);
    if (result.success) {
        res.json({ success: true, newCityResources: result.cityResources, vaultResources: result.vaultResources });
    } else {
        res.status(400).json({ msg: result.msg });
    }
});

// @route   POST /api/vault/withdraw
router.post('/withdraw', async (req, res) => {
    const { userId, allianceTag, amount } = req.body;

    const session = await mongoose.startSession();
    try {
        session.startTransaction();

        // Validate Alliance Membership
        const alliance = await Alliance.findOne({ tag: allianceTag }).session(session);
        if (!alliance || !alliance.members.includes(userId)) {
            throw new Error('Not a member of this alliance');
        }

        const vault = await AllianceVault.findOne({ allianceTag }).session(session);
        if (!vault) throw new Error('Vault is empty');

        const city = await City.findOne({ userId }).session(session);
        const user = await User.findById(userId).session(session);

        // Check Daily Allowances
        const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const recentWithdrawals = vault.transactionHistory.filter(
            t => t.userId.toString() === userId && t.action === 'WITHDRAW' && t.timestamp > oneDayAgo
        );

        const currentWithdrawn = { timber: 0, gold: 0, food: 0 };
        recentWithdrawals.forEach(t => {
            currentWithdrawn.timber += t.amount.timber || 0;
            currentWithdrawn.gold += t.amount.gold || 0;
            currentWithdrawn.food += t.amount.food || 0;
        });

        for (const [resType, val] of Object.entries(amount)) {
            if (val <= 0) continue;
            
            // Vault Funds Check
            if ((vault.storedResources[resType] || 0) < val) {
                throw new Error(`Vault has insufficient ${resType}`);
            }
            
            // Daily Limit Check
            if (currentWithdrawn[resType] + val > vault.dailyLimits[resType]) {
                throw new Error(`Daily withdrawal limit exceeded for ${resType}`);
            }

            vault.storedResources[resType] -= val;
            city.resources[resType] = (city.resources[resType] || 0) + val;
        }

        vault.transactionHistory.push({
            userId,
            username: user.username,
            action: 'WITHDRAW',
            amount
        });

        if (vault.transactionHistory.length > 50) vault.transactionHistory.shift();

        await city.save({ session });
        await vault.save({ session });

        await session.commitTransaction();
        session.endSession();

        res.json({ success: true, newCityResources: city.resources, vaultResources: vault.storedResources });
    } catch (err) {
        await session.abortTransaction();
        session.endSession();
        console.error('[Vault] Withdraw Error:', err);
        res.status(400).json({ msg: err.message });
    }
});

module.exports = { router, performDeposit };


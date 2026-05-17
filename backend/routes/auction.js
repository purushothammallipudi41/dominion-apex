const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const AuctionItem = require('../models/AuctionItem');
const User = require('../models/User');
const City = require('../models/City');

// @route   POST /api/auction/list
// @desc    List an item for auction
router.post('/list', async (req, res) => {
    // FEATURE FLAG CHECK
    if (global.featureFlags['AUCTION_HOUSE'] && !global.featureFlags['AUCTION_HOUSE'].isEnabled) {
        return res.status(503).json({ msg: global.featureFlags['AUCTION_HOUSE'].maintenanceMessage });
    }
    const { sellerId, itemName, itemType, quantity, startingBid, buyoutPrice, durationHours } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const city = await City.findOne({ userId: sellerId }).session(session);
        // Basic resource check (Mock: assuming resources are in City profile)
        if (itemType === 'TIMBER' && city.resources.timber < quantity) {
            throw new Error('Insufficient resources to list');
        }

        // Deduct items instantly to prevent dupe
        if (itemType === 'TIMBER') city.resources.timber -= quantity;
        await city.save();

        const newItem = new AuctionItem({
            sellerId, itemName, itemType, quantity,
            startingBid, currentBid: startingBid, buyoutPrice,
            endTime: new Date(Date.now() + durationHours * 3600000)
        });

        await newItem.save({ session });
        await session.commitTransaction();
        res.json(newItem);
    } catch (err) {
        await session.abortTransaction();
        res.status(400).json({ error: err.message });
    } finally {
        session.endSession();
    }
});

// @route   POST /api/auction/bid
// @desc    Place a bid on an active auction
router.post('/bid', async (req, res) => {
    // FEATURE FLAG CHECK
    if (global.featureFlags['AUCTION_HOUSE'] && !global.featureFlags['AUCTION_HOUSE'].isEnabled) {
        return res.status(503).json({ msg: global.featureFlags['AUCTION_HOUSE'].maintenanceMessage });
    }
    const { bidderId, auctionId, bidAmount } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const auction = await AuctionItem.findById(auctionId).session(session);
        if (!auction || auction.status !== 'ACTIVE' || auction.endTime < new Date()) {
            throw new Error('Auction is no longer active');
        }

        if (bidAmount <= auction.currentBid) {
            throw new Error('Bid must exceed current bid');
        }

        const newBidderCity = await City.findOne({ userId: bidderId }).session(session);
        if (newBidderCity.resources.gold < bidAmount) {
            throw new Error('Insufficient gold for bid');
        }

        // Refund previous bidder
        if (auction.highestBidderId) {
            const prevBidderCity = await City.findOne({ userId: auction.highestBidderId }).session(session);
            prevBidderCity.resources.gold += auction.currentBid;
            await prevBidderCity.save();
        }

        // Deduct from new bidder
        newBidderCity.resources.gold -= bidAmount;
        await newBidderCity.save();

        auction.currentBid = bidAmount;
        auction.highestBidderId = bidderId;
        
        if (auction.buyoutPrice > 0 && bidAmount >= auction.buyoutPrice) {
            auction.status = 'SOLD';
        }

        await auction.save({ session });
        await session.commitTransaction();
        res.json({ status: 'SUCCESS', currentBid: auction.currentBid });
    } catch (err) {
        await session.abortTransaction();
        res.status(400).json({ error: err.message });
    } finally {
        session.endSession();
    }
});

router.get('/active', async (req, res) => {
    const active = await AuctionItem.find({ status: 'ACTIVE', endTime: { $gt: new Date() } });
    res.json(active);
});

module.exports = router;


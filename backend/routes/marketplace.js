const express = require('express');
const router = express.Router();
const { MarketplaceListing } = require('../models/MarketplaceListing');
const User = require('../models/User');
const City = require('../models/City');
const mongoose = require('mongoose');

// @route   POST /api/market/list
router.post('/list', async (req, res) => {
    const { userId, offeredResource, offeredAmount, requestedPriceGoldCoins } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const user = await User.findById(userId).session(session);
        const city = await City.findOne({ userId }).session(session);

        if (!user || !city) throw new Error('User or City not found');
        if (!user.allianceTag) throw new Error('Must be in an alliance to trade');

        const resKey = offeredResource.toLowerCase();
        if ((city.resources[resKey] || 0) < offeredAmount) {
            throw new Error(`Insufficient \${offeredResource} for listing`);
        }

        // 1. Deduct Escrow
        city.resources[resKey] -= offeredAmount;
        await city.save({ session });

        // 2. Create Listing
        const listing = new MarketplaceListing({
            allianceTag: user.allianceTag,
            sellerId: userId,
            sellerUsername: user.username,
            offeredResource,
            offeredAmount,
            requestedPriceGoldCoins
        });
        await listing.save({ session });

        await session.commitTransaction();
        
        const io = req.app.get('io');
        io.to(`alliance_room:\${user.allianceTag}`).emit('new_market_listing_alert', listing);
        
        res.json(listing);
    } catch (err) {
        await session.abortTransaction();
        res.status(400).json({ msg: err.message });
    } finally {
        session.endSession();
    }
});

// @route   GET /api/market/browse
router.get('/browse', async (req, res) => {
    const { allianceTag, page = 1 } = req.query;
    try {
        const listings = await MarketplaceListing.find({ 
            allianceTag, 
            status: 'ACTIVE' 
        })
        .sort({ createdAt: -1 })
        .skip((page - 1) * 20)
        .limit(20);
        
        res.json(listings);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/market/purchase
router.post('/purchase', async (req, res) => {
    const { userId, listingId } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const buyer = await User.findById(userId).session(session);
        const buyerCity = await City.findOne({ userId }).session(session);
        const listing = await MarketplaceListing.findById(listingId).session(session);

        if (!buyer || !buyerCity || !listing) throw new Error('Data not found');
        if (listing.status !== 'ACTIVE') throw new Error('Listing no longer active');
        if (buyer.premiumCurrency.goldCoins < listing.requestedPriceGoldCoins) {
            throw new Error('Insufficient Gold Coins');
        }
        if (listing.sellerId.toString() === userId) throw new Error('Cannot purchase your own listing');

        const seller = await User.findById(listing.sellerId).session(session);

        // 1. Currency Exchange
        buyer.premiumCurrency.goldCoins -= listing.requestedPriceGoldCoins;
        seller.premiumCurrency.goldCoins += listing.requestedPriceGoldCoins;
        
        // 2. Resource Delivery
        const resKey = listing.offeredResource.toLowerCase();
        buyerCity.resources[resKey] = (buyerCity.resources[resKey] || 0) + listing.offeredAmount;
        
        // 3. Finalize Listing
        listing.status = 'COMPLETED';

        await buyer.save({ session });
        await seller.save({ session });
        await buyerCity.save({ session });
        await listing.save({ session });

        await session.commitTransaction();
        
        const io = req.app.get('io');
        io.to(`alliance_room:\${listing.allianceTag}`).emit('alliance_market_updated');
        
        res.json({ success: true, newResources: buyerCity.resources });
    } catch (err) {
        await session.abortTransaction();
        res.status(400).json({ msg: err.message });
    } finally {
        session.endSession();
    }
});

// @route   POST /api/market/cancel
router.post('/cancel', async (req, res) => {
    const { userId, listingId } = req.body;
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const listing = await MarketplaceListing.findById(listingId).session(session);
        if (!listing || listing.sellerId.toString() !== userId) throw new Error('Unauthorized');
        if (listing.status !== 'ACTIVE') throw new Error('Cannot cancel inactive listing');

        const city = await City.findOne({ userId }).session(session);
        const resKey = listing.offeredResource.toLowerCase();
        
        // 1. Refund Escrow
        city.resources[resKey] += listing.offeredAmount;
        listing.status = 'CANCELLED';

        await city.save({ session });
        await listing.save({ session });

        await session.commitTransaction();
        
        const io = req.app.get('io');
        io.to(`alliance_room:\${listing.allianceTag}`).emit('alliance_market_updated');

        res.json({ success: true, newResources: city.resources });
    } catch (err) {
        await session.abortTransaction();
        res.status(400).json({ msg: err.message });
    } finally {
        session.endSession();
    }
});

module.exports = router;


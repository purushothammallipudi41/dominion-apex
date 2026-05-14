const cron = require('node-cron');
const AuctionItem = require('../models/AuctionItem');
const Mail = require('../models/Mail');
const City = require('../models/City');

// Check for expired auctions every 60 seconds
cron.schedule('* * * * *', async () => {
    console.log('[Marketplace] Checking for Expired Auctions...');
    
    try {
        const expired = await AuctionItem.find({
            status: 'ACTIVE',
            endTime: { $lt: new Date() }
        });

        for (let auction of expired) {
            if (auction.highestBidderId) {
                // SOLD: Notify and Reward
                auction.status = 'SOLD';
                
                // Send Item to Buyer
                const itemMail = new Mail({
                    senderName: 'Marketplace Authority',
                    receiverId: auction.highestBidderId,
                    subject: `Auction Won: ${auction.itemName}`,
                    body: `Congratulations! You won the auction for ${auction.quantity}x ${auction.itemName}.`,
                    attachment: { [auction.itemType.toLowerCase()]: auction.quantity, isClaimed: false }
                });
                await itemMail.save();

                // Send Gold to Seller
                const goldMail = new Mail({
                    senderName: 'Marketplace Authority',
                    receiverId: auction.sellerId,
                    subject: `Auction Sold: ${auction.itemName}`,
                    body: `Your listing for ${auction.itemName} has been sold.`,
                    attachment: { gold: auction.currentBid, isClaimed: false }
                });
                await goldMail.save();
            } else {
                // EXPIRED: Return Item to Seller
                auction.status = 'EXPIRED';
                
                const returnMail = new Mail({
                    senderName: 'Marketplace Authority',
                    receiverId: auction.sellerId,
                    subject: `Auction Expired: ${auction.itemName}`,
                    body: `Your auction for ${auction.itemName} expired with no bids. The item has been returned.`,
                    attachment: { [auction.itemType.toLowerCase()]: auction.quantity, isClaimed: false }
                });
                await returnMail.save();
            }
            await auction.save();
        }
    } catch (err) {
        console.error('[Marketplace] Expiry Worker Error:', err);
    }
});
创新

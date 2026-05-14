const express = require('express');
const router = express.Router();
const City = require('../models/City');
const TradeShipment = require('../models/TradeShipment');

// @route   POST /api/trade/send
// @desc    Initiate a resource shipment to an ally
router.post('/send', async (req, res) => {
  const { senderId, receiverCityId, resources, startPos, targetPos } = req.body;

  try {
    const city = await City.findOne({ userId: senderId });
    if (!city) return res.status(404).json({ msg: 'City not found' });

    // Verify Resources
    if (city.resources.timber < resources.timber || 
        city.resources.gold < resources.gold || 
        city.resources.food < resources.food) {
      return res.status(400).json({ msg: 'Insufficient resources' });
    }

    // Deduct Resources (Prevention of duplication exploits)
    city.resources.timber -= resources.timber;
    city.resources.gold -= resources.gold;
    city.resources.food -= resources.food;
    await city.save();

    // Calculate Arrival Time (Simulated: 30 seconds for simplicity)
    const arrivalTime = new Date(Date.now() + 30000);

    const shipment = new TradeShipment({
      senderCityId: city._id,
      receiverCityId,
      resources,
      startX: startPos.x, startY: startPos.y,
      currentX: startPos.x, currentY: startPos.y,
      targetX: targetPos.x, targetY: targetPos.y,
      arrivalTime
    });

    await shipment.save();
    res.json(shipment);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;

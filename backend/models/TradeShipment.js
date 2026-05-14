const mongoose = require('mongoose');

const TradeShipmentSchema = new mongoose.Schema({
  senderCityId: { type: mongoose.Schema.Types.ObjectId, ref: 'City', required: true },
  receiverCityId: { type: mongoose.Schema.Types.ObjectId, ref: 'City', required: true },
  resources: {
    timber: { type: Number, default: 0 },
    gold: { type: Number, default: 0 },
    food: { type: Number, default: 0 }
  },
  startX: { type: Number, required: true },
  startY: { type: Number, required: true },
  currentX: { type: Number, required: true },
  currentY: { type: Number, required: true },
  targetX: { type: Number, required: true },
  targetY: { type: Number, required: true },
  departureTime: { type: Date, default: Date.now },
  arrivalTime: { type: Date, required: true },
  status: { 
    type: String, 
    enum: ['EN_ROUTE', 'DELIVERED'], 
    default: 'EN_ROUTE' 
  }
}, { timestamps: true });

module.exports = mongoose.model('TradeShipment', TradeShipmentSchema);

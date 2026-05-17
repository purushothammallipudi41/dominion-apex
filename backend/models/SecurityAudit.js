const mongoose = require('mongoose');

const SecurityAuditSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  exploitType: { 
    type: String, 
    enum: ['SKIN_SPOOF', 'HARVEST_SPEED_HACK', 'COORDINATE_TELEPORT'], 
    required: true 
  },
  packetPayload: { type: Object, required: true },
  severity: { type: String, enum: ['LOW', 'CRITICAL'], required: true },
  timestamp: { type: Date, default: Date.now, index: true }
});

// Automated Lockdown Hook
SecurityAuditSchema.post('save', async function(doc) {
  if (doc.severity !== 'CRITICAL') return;

  const SecurityAudit = mongoose.model('SecurityAudit');
  const User = mongoose.model('User');

  const oneHourAgo = new Date(Date.now() - 3600000);
  const criticalCount = await SecurityAudit.countDocuments({
    userId: doc.userId,
    severity: 'CRITICAL',
    timestamp: { $gte: oneHourAgo }
  });

  if (criticalCount >= 2) {
    console.warn(`[SECURITY LOCKDOWN] Banning user ${doc.userId} for multiple critical violations.`);
    
    await User.findByIdAndUpdate(doc.userId, { 
        role: 'SUSPENDED_UNDER_REVIEW',
        banUntil: new Date(Date.now() + 31536000000) // 1 year ban
    });

    // Disconnect socket if global.io exists
    if (global.onlinePlayers && global.io) {
        const socketId = global.onlinePlayers.get(doc.userId.toString());
        if (socketId) {
            const socket = global.io.sockets.sockets.get(socketId);
            if (socket) {
                socket.emit('account_suspended', { reason: 'AUTOMATED_SECURITY_LOCKDOWN' });
                socket.disconnect(true);
            }
        }
    }
  }
});

module.exports = mongoose.model('SecurityAudit', SecurityAuditSchema);

const User = require('../models/User');
const City = require('../models/City');
const AllianceVault = require('../models/AllianceVault');
const TelemetryLog = require('../models/TelemetryLog');

// 2. PARSING ENGINE CONTROLLER
async function parseChatCommand(userId, socket, io, rawText) {
    const tokens = rawText.slice(1).trim().split(/\s+/);
    const command = tokens[0].toLowerCase();
    const args = tokens.slice(1);

    try {
        const user = await User.findById(userId);
        if (!user) return false;

        switch (command) {
            case 'coords':
                const city = await City.findOne({ userId });
                if (city) {
                    socket.emit('system_msg', { text: `[System]: Your coordinates are (${city.x}, ${city.y})` });
                }
                return true;

            case 'march':
                const [targetX, targetY] = args.map(Number);
                if (isNaN(targetX) || isNaN(targetY)) {
                    socket.emit('system_msg', { text: '[System]: Usage /march [x] [y]' });
                    return true;
                }
                // Reuse existing march logic via socket emit pattern or direct logic
                socket.emit('system_msg', { text: `[System]: Marching toward (${targetX}, ${targetY})...` });
                io.emit('unit_moved', { userId, targetX, targetY }); // Simulate overworld movement
                return true;

            case 'guild':
                if (args[0] === 'deposit') {
                    const amount = parseInt(args[1]);
                    if (isNaN(amount) || amount <= 0) {
                        socket.emit('system_msg', { text: '[System]: Usage /guild deposit [amount]' });
                        return true;
                    }
                    // Shortcut to existing deposit logic
                    const res = await require('../routes/vault').performDeposit(userId, user.allianceTag, { gold: amount });
                    if (res.success) {
                        socket.emit('system_msg', { text: `[System]: Successfully deposited ${amount} Gold to Vault.` });
                    } else {
                        socket.emit('system_msg', { text: `[System]: Deposit failed: ${res.msg}` });
                    }
                }
                return true;

            // 3. SECURITY PRIVILEGE GATING
            case 'kick':
            case 'announce':
                if (user.role !== 'ADMIN' && user.role !== 'MODERATOR') {
                    socket.emit('system_msg', { text: '[System]: Access Denied. Insufficient Privileges.' });
                    
                    // Log security alert
                    await new TelemetryLog({
                        type: 'SECURITY_ALERT',
                        message: `User ${user.username} attempted unauthorized command: ${rawText}`
                    }).save();
                    
                    return true;
                }
                
                if (command === 'announce') {
                    const announcement = args.join(' ');
                    io.emit('system_msg', { text: `[GLOBAL ANNOUNCEMENT]: ${announcement}` });
                }
                return true;

            default:
                socket.emit('system_msg', { text: `[System]: Unknown command /${command}` });
                return true;
        }
    } catch (err) {
        console.error('[CommandParser] Execution error:', err);
        return true;
    }
}

module.exports = { parseChatCommand };


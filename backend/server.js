const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { createAdapter } = require('@socket.io/redis-adapter');
const { createClient } = require('redis');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const City = require('./models/City');
const Structure = require('./models/Structure');
const User = require('./models/User');
const Matchmaker = require('./logic/Matchmaker');
const EnemyAI = require('./logic/EnemyAI');
const Fortress = require('./models/Fortress');
const territoryManager = require('./logic/TerritoryManager');
const EnvironmentEngine = require('./logic/EnvironmentEngine');
const AntiBot = require('./logic/AntiBot');
const spatialGrid = require('./utils/SpatialGrid');
const MatchReplay = require('./models/MatchReplay');
const { performance } = require('perf_hooks');
const jwt = require('jsonwebtoken');
const os = require('os');

let memoryLeakCounter = 0;
let lastHeapUsed = 0;
let broadcastTickRate = 30;

const JWT_SECRET = process.env.JWT_SECRET || 'rts_super_secret_key';

const app = express();
const server = http.createServer(app);

const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
app.use('/api/', apiLimiter);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  },
  connectionStateRecovery: {
    // 1. SERVER RECOVERY STORAGE
    maxDisconnectionDuration: 2 * 60 * 1000,
    skipMiddlewares: true
  }
});

const pubClient = createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379' });
const subClient = pubClient.duplicate();
Promise.all([pubClient.connect(), subClient.connect()]).then(() => {
    io.adapter(createAdapter(pubClient, subClient));
});

const matchmaker = new Matchmaker(io);
const environmentEngine = new EnvironmentEngine(io);


const { RateLimiterRedis } = require('rate-limiter-flexible');

const rateLimiter = new RateLimiterRedis({
  storeClient: pubClient,
  keyPrefix: 'middleware_limit',
  points: 5, // 5 handshakes
  duration: 10, // per 10 seconds
});

io.use(async (socket, next) => {
  try {
    const ipAddr = socket.handshake.address;
    await rateLimiter.consume(ipAddr);
    next();
  } catch (rejRes) {
    next(new Error('Too Many Requests'));
  }
});

io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error('Authentication error'));
  jwt.verify(token, JWT_SECRET, async (err, decoded) => {
    if (err) return next(new Error('Authentication error'));
    socket.userId = decoded.userId;
    try {
        const user = await User.findById(decoded.userId);
        if (user && user.banUntil && user.banUntil > new Date()) return next(new Error('Banned'));
        socket.role = user ? user.role : 'PLAYER';
        socket.tutorialStep = user ? user.tutorialStep : 0;
        next();
    } catch (e) { next(new Error('Auth error')); }
  });
});

connectDB();
app.use(express.json());
app.use(cors());

if (process.env.NODE_ENV === 'production') {
    app.use(express.static('dist'));
} else {
    app.use(express.static('public'));
}

app.use('/api/auth', require('./routes/auth'));
app.use('/api/trade', require('./routes/trade'));
app.use('/api/hero', require('./routes/hero'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/maps', require('./routes/maps'));
app.use('/api/quests', require('./routes/quests'));
app.use('/api/replays', require('./routes/replays'));
app.use('/api/gateway', require('./routes/gateway'));
app.use('/api/tournament', require('./routes/tournament'));
app.use('/api/tournament', require('./routes/betting'));
app.use('/api/telemetry', require('./routes/telemetry'));
app.use('/api/mail', require('./routes/mail'));
app.use('/api/alliance', require('./routes/alliance'));
app.use('/api/shop', require('./routes/shop'));
app.use('/api/auction', require('./routes/auction'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/support', require('./routes/support'));
app.use('/api/announcements', require('./routes/announcements'));
app.use('/api/campaign', require('./routes/campaign'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/admin', require('./routes/cohorts'));
app.use('/api/share', require('./routes/share'));
app.use('/api/referrals', require('./routes/referrals'));
app.use('/api/city', require('./routes/city'));
app.use('/api/vault', require('./routes/vault'));
app.use('/api/v1/public', require('./routes/publicApi'));
app.use('/api/status', require('./routes/status')(io, pubClient));
app.use('/api/chronicle', require('./routes/chronicle'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/iap', require('./routes/iap'));
app.use('/api/user', require('./routes/user'));

app.post('/api/rally/join', async (req, res) => {
    const { userId, targetX, targetY, force } = req.body;
    try {
        console.log(`[Military] Rally Initiated to (${targetX}, ${targetY}) by ${userId}. Weight: ${force.infantry + force.cavalry + force.archer}`);
        res.json({ status: 'SUCCESS', arrivalEstimate: 120 });
    } catch (err) { res.status(500).send('Military failure'); }
});

app.get('/api/health', (req, res) => {
    res.json({ status: 'UP', activeSockets: io.engine.clientsCount });
});

require('./logic/TournamentCron');
require('./logic/QuestCron');
require('./logic/BackupCron');
require('./logic/AuctionExpiryWorker');
require('./logic/LeaderboardResetCron')(io);

const gameState = { units: {}, structures: {}, shipments: [] };
const computerOpponent = new EnemyAI(io, 'world_map');
const messageWindow = {}; 
const activeReplays = {}; // In-memory stream logger


const MAX_PACKET_BYTES = 2048; // 2 KB

const TelemetryLog = require('./models/TelemetryLog');

// High-Frequency Throttle State
const socketThrottles = {};

const ChatFilter = require('./logic/ChatFilter');

io.on('connection', (socket) => {
  const ipAddr = socket.handshake.address;
  socketThrottles[socket.id] = { count: 0, startTime: Date.now(), mutedUntil: 0 };
  
  socket.use(async (packet, next) => {
    // 2. Client Packet Size Sanitization
    const packetString = JSON.stringify(packet);
    const packetBytes = Buffer.byteLength(packetString, 'utf8');
    
    if (packetBytes > MAX_PACKET_BYTES) {
        console.warn(`[Security] Oversized packet from ${ipAddr}. Terminating.`);
        return socket.disconnect(true);
    }

    // 3. High-Frequency Payload Throttling
    const now = Date.now();
    const throttleState = socketThrottles[socket.id];
    
    if (throttleState.mutedUntil > now) {
        return next(new Error('MUTE_THROTTLE_ACTIVE'));
    }

    if (now - throttleState.startTime > 1000) {
        throttleState.count = 0;
        throttleState.startTime = now;
    }
    
    throttleState.count++;
    
    if (throttleState.count > 45) {
        console.warn(`[Security] High-frequency abuse from ${ipAddr}. Muting for 60s.`);
        throttleState.mutedUntil = now + 60000;
        
        try {
            await TelemetryLog.create({
                userId: socket.userId,
                source: 'SERVER',
                type: 'ERROR',
                message: `MUTE_THROTTLE triggered for ${ipAddr}. Event: ${packet[0]}`
            });
        } catch(e) {}
        
        return next(new Error('MUTE_THROTTLE_TRIGGERED'));
    }

    next();
  });

  // 3. INFRASTRUCTURE OFFENSE COUNTER
  socket.chatViolations = [];

  // WebSocket Filter Integration
  socket.on('send_global_msg', async (msg) => {
    // Check if user is currently muted
    const user = await User.findById(socket.userId);
    if (user.role === 'MUTED' && user.muteUntil > new Date()) {
        return socket.emit('system_msg', { text: `You are muted until ${user.muteUntil.toLocaleTimeString()}` });
    }

    const { censored, violationTriggered } = ChatFilter.censorText(msg);
    
    if (violationTriggered) {
        const now = Date.now();
        socket.chatViolations.push(now);
        socket.chatViolations = socket.chatViolations.filter(t => now - t < 300000); // 5 min window
        
        if (socket.chatViolations.length > 4) {
            const muteUntil = new Date(now + 1800000); // 30 mins
            await User.findByIdAndUpdate(socket.userId, { role: 'MUTED', muteUntil });
            socket.emit('system_msg', { text: 'You have been muted for 30 minutes due to excessive toxicity.' });
            return;
        }
    }
    
    io.emit('receive_global_msg', { 
        userId: socket.userId, 
        username: socket.username || 'Commander',
        text: censored, 
        timestamp: Date.now() 
    });
  });

  socket.on('send_alliance_msg', async (msg) => {
    const user = await User.findById(socket.userId);
    if (!user.allianceTag) return;
    if (user.role === 'MUTED' && user.muteUntil > new Date()) {
        return socket.emit('system_msg', { text: 'You are currently muted.' });
    }

    const { censored, violationTriggered } = ChatFilter.censorText(msg);
    
    if (violationTriggered) {
        const now = Date.now();
        socket.chatViolations.push(now);
        socket.chatViolations = socket.chatViolations.filter(t => now - t < 300000);
        if (socket.chatViolations.length > 4) {
            const muteUntil = new Date(now + 1800000);
            await User.findByIdAndUpdate(socket.userId, { role: 'MUTED', muteUntil });
            socket.emit('system_msg', { text: 'You have been muted for 30 minutes.' });
            return;
        }
    }

    io.to(`alliance_${user.allianceTag}`).emit('receive_alliance_msg', { 
        userId: socket.userId, 
        username: socket.username || 'Commander',
        text: censored, 
        timestamp: Date.now() 
    });
  });

  socket.on('initialize_tutorial_sandbox', () => {
    socket.emit('tutorial_sandbox_ready', { units: { 'dummy_1': { x: 400, y: 400, health: 50, team: 'enemy' } } });
  });

  if (socket.tutorialStep >= 4) spatialGrid.updateSocketPosition(socket, 500, 500);

  socket.on('update_position', (data) => {
    if (AntiBot.analyzeClickVariance(socket.userId, Date.now())) socket.emit('trigger_captcha_challenge');
    const { unitId, targetX, targetY } = data;
    if (gameState.units[unitId]) {
      gameState.units[unitId].targetX = targetX;
      gameState.units[unitId].targetY = targetY;
      if (unitId.includes(socket.userId)) spatialGrid.updateSocketPosition(socket, targetX, targetY);

      // Tick Stream Recorder
      const activeMatchId = socket.currentMatchId || 'global_map';
      if (!activeReplays[activeMatchId]) activeReplays[activeMatchId] = [];
      activeReplays[activeMatchId].push({
          timestamp: Date.now(),
          unitId: unitId,
          eventType: 'MOVE',
          x: targetX,
          y: targetY
      });
    }
  });

  socket.on('disconnect', async () => {
    spatialGrid.unregisterSocket(socket.id, socket.lastGridKey);
    matchmaker.removeFromQueue(socket.userId);

    // Database Serialization on combat instance finish / disconnect
    const activeMatchId = socket.currentMatchId || 'global_map';
    if (activeMatchId && activeReplays[activeMatchId] && activeReplays[activeMatchId].length > 0) {
        try {
            // Clone payload and clear server memory cache immediately
            const payload = [...activeReplays[activeMatchId]];
            delete activeReplays[activeMatchId]; 

            const replayRecord = new MatchReplay({
                matchId: `${activeMatchId}_${Date.now()}`,
                playerIds: [socket.userId],
                inputTickLog: payload
            });
            await replayRecord.save();
            console.log(`[Replay] Stream serialized for match ${activeMatchId}.`);
        } catch (err) {
            console.error('[Replay] Failed to serialize stream:', err);
        }
    }
  });

  socket.on('admin_push_news', (announcementData) => {
    if (socket.role === 'ADMIN' || socket.role === 'MODERATOR') {
      io.emit('admin_push_news', announcementData);
    }
  });
});

let lastTickTime = performance.now();
const runTick = async () => {
  const startTime = performance.now();
  const loopLag = startTime - lastTickTime;
  lastTickTime = startTime;
  if (loopLag > 50) broadcastTickRate = 15;
  else if (loopLag < 40) broadcastTickRate = 30;
  Object.values(gameState.units).forEach(u => {
      const cellKey = spatialGrid.getCellKey(u.x, u.y);
      io.to(`grid_${cellKey}`).emit('sector_unit_update', { id: u.id, x: u.x, y: u.y, team: u.team });
  });
  setTimeout(runTick, 1000 / broadcastTickRate);
};
runTick();


// 4. Headless Security Disconnects
setInterval(() => {
    const sockets = io.sockets.sockets;
    const now = Date.now();
    for (const [id, socket] of sockets) {
        // If not authenticated (no userId) and connected for > 5s
        if (!socket.userId && (now - socket.handshake.issued > 5000)) {
            console.warn(`[Security] Dropping headless connection ${id}`);
            socket.disconnect(true);
        }
    }
}, 5000);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`[System] Dominion Apex Engine live at http://localhost:${PORT}`);
});
创新

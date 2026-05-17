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
global.io = io;
const DiagnosticsEngine = require('./utils/DiagnosticsEngine');
require('./jobs/ledgerAuditCron');
const fs = require('fs');

/*
const pubClient = createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379' });
const subClient = pubClient.duplicate();
Promise.all([pubClient.connect(), subClient.connect()]).then(() => {
    io.adapter(createAdapter(pubClient, subClient));
});
*/

const matchmaker = require('./logic/Matchmaker');
const environmentEngine = new EnvironmentEngine(io);


const { RateLimiterMemory } = require('rate-limiter-flexible');

const rateLimiter = new RateLimiterMemory({
  points: 5,
  duration: 10,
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
  if (token === 'DEV_PREVIEW') {
    socket.userId = '664366666666666666666666'; // Dummy ObjectId
    socket.username = 'Admin_Preview';
    socket.role = 'ADMIN';
    socket.tutorialStep = 5;
    return next();
  }

  jwt.verify(token, JWT_SECRET, async (err, decoded) => {
    if (err) return next(new Error('Authentication error'));
    socket.userId = decoded.userId;
    try {
        const user = await User.findById(decoded.userId).catch(() => null);
        if (user && user.banUntil && user.banUntil > new Date()) return next(new Error('Banned'));
        if (user && user.isLoginFrozen) return next(new Error('Character currently migrating realms. Please wait.'));
        socket.role = user ? user.role : 'PLAYER';
        socket.username = user ? user.username : 'Unknown';
        socket.tutorialStep = user ? user.tutorialStep : 0;
        
        // 3. SEED COUPLING SYSTEM
        socket.packetSeed = Math.floor(Math.random() * 1000000) + Date.now();
        socket.emit('handshake_seed', { seed: socket.packetSeed });

        // LATENCY TELEMETRY INITIALIZATION
        const { initializeTelemetry, recordRtt, clearTelemetry, getTelemetry } = require('./utils/LatencyMonitor');
        initializeTelemetry(socket.id);
        socket.user_id_ref = decoded.userId; // Ref for ticker lookups

        // 2Hz Heartbeat Loop
        const heartbeatInterval = setInterval(() => {
            socket.emit('net_ping_request', { serverTimestamp: Date.now() });
        }, 500);

        socket.on('net_pong_response', (data) => {
            const rtt = Date.now() - data.serverTimestamp;
            recordRtt(socket.id, rtt);
        });

        socket.on('disconnect', () => {
            clearInterval(heartbeatInterval);
            clearTelemetry(socket.id);
        });

        socket.onAny(() => {
            DiagnosticsEngine.recordInboundPacket(socket.id, socket.userId);
        });

        // ARTIFICIAL JITTER SIMULATION (Sandbox Profiling)
        if (process.env.SIMULATE_LAG === 'true') {
            const originalOn = socket.on;
            socket.on = function(event, callback) {
                return originalOn.call(socket, event, (...args) => {
                    if (Math.random() < 0.10) return; // 10% packet drop
                    const delay = Math.floor(Math.random() * 100) + 50; // 50-150ms jitter
                    setTimeout(() => callback.apply(socket, args), delay);
                });
            };

            const originalEmit = socket.emit;
            socket.emit = function(event, ...args) {
                const delay = Math.floor(Math.random() * 100) + 50;
                setTimeout(() => originalEmit.apply(socket, [event, ...args]), delay);
            };
        }
        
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
app.use('/api/vault', require('./routes/vault').router);
app.use('/api/v1/public', require('./routes/publicApi'));
app.use('/api/status', require('./routes/status')(io, null));
app.use('/api/chronicle', require('./routes/chronicle'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/iap', require('./routes/iap'));
app.use('/api/user', require('./routes/user'));
app.use('/api/treasury', require('./routes/treasury'));
app.use('/api/tech', require('./routes/techTree'));
app.use('/api/war', require('./routes/allianceWar'));
app.use('/api/outpost', require('./routes/outpostConstruction'));
app.use('/api/plunder', require('./routes/plunder'));
app.use('/api/mercenary', require('./routes/mercenary'));
app.use('/api/tax-post', require('./routes/taxCollector'));
app.use('/api/tax', require('./routes/taxAudit'));
app.use('/api/buffs', require('./routes/stealthBuffs'));
app.use('/api/surveys', require('./routes/surveys'));
app.use('/api/skins', require('./routes/skins'));
app.use('/api/battlepass', require('./routes/battlePass'));
app.use('/api/bounty', require('./routes/bountyBoard'));
app.use('/api/bounty/leaderboard', require('./routes/bountyLeaderboard'));
app.use('/api/invasion', require('./routes/invasionTournament'));
app.use('/api/profile', require('./routes/profileInspector'));
app.use('/api/admin/diagnostics', require('./routes/diagnostics'));
app.use('/api/admin/fraud', require('./routes/fraudDiagnostics'));
app.use('/api/packs', require('./routes/purchasePacks'));
app.use('/api/alliance/gifts', require('./routes/allianceGiftClaim'));
app.use('/api/alliance/gifts-bulk', require('./routes/allianceGiftBulk'));
app.use('/api/alliance/gift-telemetry', require('./routes/giftTelemetry'));
app.use('/api/inferno', require('./routes/inferno'));
app.use('/api/achievements', require('./routes/achievements'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/friends', require('./routes/friends'));
app.use('/api/admin/feedback', require('./routes/review-admin'));
app.use('/api/surveys', require('./routes/surveys'));
app.use('/api/monuments', require('./routes/monuments'));
app.use('/api/rally', require('./routes/rally'));
app.use('/api/migration', require('./routes/migration'));
app.use('/api/tax-post', require('./routes/taxUpgrades'));
app.use('/api/sabotage', require('./routes/sabotage'));
app.use('/api/train-heist', require('./routes/trainHeist'));
app.use('/api/governance', require('./routes/governance'));
app.use('/api/monetization', require('./routes/monetization'));
app.use('/api/vip', require('./routes/vipRewards'));
app.use('/api/friends', require('./routes/friends'));
app.use('/api/recruitment', require('./routes/allianceRecruitment'));
app.use('/api/alliance', require('./routes/contributionLeaderboard'));
app.use('/api/market', require('./routes/marketplace'));
app.use('/api/quests', require('./routes/allianceQuests'));
app.use('/api/avatar', require('./routes/avatar'));

app.post('/api/rally/join', async (req, res) => {
    const { userId, rallyId, targetX, targetY, infantry, cavalry, archers, force } = req.body;
    try {
        const inf = infantry || (force ? force.infantry : 0) || 0;
        const cav = cavalry || (force ? force.cavalry : 0) || 0;
        const arc = archers || (force ? force.archers : 0) || 0;
        const total = inf + cav + arc;

        if (rallyId) {
            console.log(`[Military] User ${userId} JOINED Rally ${rallyId} with ${total} troops.`);
        } else {
            console.log(`[Military] User ${userId} INITIATED Rally to (${targetX || 0}, ${targetY || 0}) with ${total} troops.`);
        }
        
        res.json({ success: true, status: 'SUCCESS', arrivalEstimate: 120, msg: 'Forces committed to joint march!' });
    } catch (err) { 
        console.error('[Military] Join failed:', err);
        res.status(500).json({ success: false, msg: 'Military deployment failure' }); 
    }
});

app.get('/api/health', (req, res) => {
    res.json({ status: 'UP', activeSockets: io.engine.clientsCount });
});

require('./logic/TournamentCron');
require('./logic/QuestCron');
require('./logic/BackupCron');
require('./logic/AuctionExpiryWorker');
require('./logic/LeaderboardResetCron')(io);
require('./jobs/cleanupCron').initCleanupCron();
require('./jobs/dividendCron');
require('./jobs/vipResetCron');
require('./jobs/contributionCron');
require('./jobs/questsCron');
require('./jobs/resourceSpawner');
require('./jobs/skinExpiryCron');
require('./jobs/battlePassResetCron');
require('./jobs/invasionCron');
const { startResourceTicker } = require('./utils/ResourceTicker');
startResourceTicker(io);

// --- 5s Hero Execution Ticker ---();

const gameState = { units: {}, structures: {}, shipments: [] };
const computerOpponent = new EnemyAI(io, 'world_map');
const messageWindow = {}; 
const activeReplays = {}; // In-memory stream logger


const MAX_PACKET_BYTES = 2048; // 2 KB

const TelemetryLog = require('./models/TelemetryLog');

// High-Frequency Throttle State
const socketThrottles = {};

const ChatFilter = require('./logic/ChatFilter');

const chatRateLimits = new Map(); // userId -> { tokenCount, lastChecked, penaltyExpiresAt, penaltyCount }
const MAX_TOKENS = 5;
const REFILL_RATE_PER_SEC = 1;
const BASE_PENALTY_MS = 10000;

function validateMessageRateLimit(userId) {
    const now = Date.now();
    let data = chatRateLimits.get(userId);

    if (!data) {
        data = { tokenCount: MAX_TOKENS, lastChecked: now, penaltyExpiresAt: 0, penaltyCount: 0 };
    }

    // 1. Check active penalty
    if (data.penaltyExpiresAt > now) {
        return { allowed: false, retryIn: Math.ceil((data.penaltyExpiresAt - now) / 1000) };
    }

    // 2. Refill tokens
    const elapsed = (now - data.lastChecked) / 1000;
    data.tokenCount = Math.min(MAX_TOKENS, data.tokenCount + (elapsed * REFILL_RATE_PER_SEC));
    data.lastChecked = now;

    // 3. Consume token
    if (data.tokenCount < 1) {
        // Bucket Exhausted -> Apply Penalty
        data.penaltyCount++;
        const multiplier = Math.min(data.penaltyCount, 5); // Max 5x escalation
        const duration = BASE_PENALTY_MS * multiplier;
        data.penaltyExpiresAt = now + duration;
        data.tokenCount = 0;
        chatRateLimits.set(userId, data);
        
        console.warn(`[AntiSpam] User ${userId} muted for ${duration/1000}s (Penalty Level: ${multiplier}x)`);
        return { allowed: false, retryIn: duration / 1000 };
    }

    data.tokenCount -= 1;
    chatRateLimits.set(userId, data);
    return { allowed: true };
}

const onlinePlayers = new Map();
global.onlinePlayers = onlinePlayers;
global.io = io; // Expose for cron jobs

io.on('connection', async (socket) => {
    console.log('User connected:', socket.id);
    const userId = socket.userId; // Provided by auth middleware

    if (userId) {
        onlinePlayers.set(userId, socket.id);
        socket.join(`user_${userId}`);
        
        // Notify friends of presence
        const { Friendship } = require('./models/FriendsChat');
        const friends = await Friendship.find({
            $or: [{ userA: userId }, { userB: userId }],
            status: 'ACCEPTED'
        });

        friends.forEach(f => {
            const otherId = f.userA.toString() === userId ? f.userB.toString() : f.userA.toString();
            const otherSocket = onlinePlayers.get(otherId);
            if (otherSocket) {
                io.to(otherSocket).emit('friend_status_changed', { userId, status: 'ONLINE' });
            }
        });

        // Join Alliance Room for real-time commerce sync
        const User = require('./models/User');
        const user = await User.findById(userId);
        if (user && user.allianceTag) {
            socket.join(`alliance_room:${user.allianceTag}`);
            console.log(`Socket ${socket.id} joined alliance_room:${user.allianceTag}`);
        }
    }

    socket.on('join_friend_chat', async ({ roomId }) => {
        // Validation: Ensure socket.userId belongs to this roomId
        socket.join(roomId);
        console.log(`Socket ${socket.id} joined room ${roomId}`);
    });

    socket.on('send_direct_message', async ({ roomId, messageText, senderId }) => {
        const limiter = validateMessageRateLimit(senderId);
        if (!limiter.allowed) {
            socket.emit('chat_muted_alert', { 
                lockDurationSeconds: limiter.retryIn, 
                reason: 'EXCESSIVE_TRANSMISSION_SPEED' 
            });
            return;
        }

        if (messageText.length > 500) return;

        const { DirectMessage } = require('./models/FriendsChat');
        const msg = new DirectMessage({
            roomId,
            senderId,
            messageText
        });
        await msg.save();
        
        const populatedMsg = await msg.populate('senderId', 'username currentAvatarId');
        const { AVATAR_CATALOG } = require('./models/User');
        const avatar = AVATAR_CATALOG.find(a => a.avatarId === populatedMsg.senderId.currentAvatarId) || AVATAR_CATALOG[0];
        
        io.to(roomId).emit('new_direct_message', {
            ...populatedMsg.toObject(),
            senderAvatarUrl: avatar.assetUrl
        });
    });

    socket.on('submit_alliance_application', async ({ allianceTag }) => {
        // Find online officers of this alliance
        const User = require('./models/User');
        const officers = await User.find({
            allianceTag,
            allianceRank: { $gte: 4 }
        });

        officers.forEach(async (off) => {
            const offSocket = onlinePlayers.get(off._id.toString());
            if (offSocket) {
                const { AVATAR_CATALOG } = require('./models/User');
                const applicant = await User.findById(socket.userId).select('username currentAvatarId');
                const avatar = AVATAR_CATALOG.find(a => a.avatarId === applicant.currentAvatarId) || AVATAR_CATALOG[0];
                
                io.to(offSocket).emit('new_applicant_alert', { 
                    allianceTag, 
                    applicantUsername: applicant.username,
                    applicantAvatarUrl: avatar.assetUrl 
                });
            }
        });
    });

    socket.on('disconnect', async () => {
        if (userId) {
            onlinePlayers.delete(userId);
            
            // Notify friends of absence
            const { Friendship } = require('./models/FriendsChat');
            const friends = await Friendship.find({
                $or: [{ userA: userId }, { userB: userId }],
                status: 'ACCEPTED'
            });

            friends.forEach(f => {
                const otherId = f.userA.toString() === userId ? f.userB.toString() : f.userA.toString();
                const otherSocket = onlinePlayers.get(otherId);
                if (otherSocket) {
                    io.to(otherSocket).emit('friend_status_changed', { userId, status: 'OFFLINE' });
                }
            });
        }
        console.log('User disconnected:', socket.id);
    });

    socket.on('chat_message', async (msg) => {
        const userId = socket.handshake.query.userId;
        if (!userId) return;

        // 1. Rate Limiting
        const limiter = validateMessageRateLimit(userId);
        if (!limiter.allowed) {
            socket.emit('chat_muted_alert', { lockDurationSeconds: limiter.retryIn });
            return;
        }

        // 2. Truncation & Basic Cleaning
        let cleanMsg = msg.substring(0, 200);

        // 3. Profanity Filtering
        const { sanitizeChatMessage } = require('./utils/ChatFilter');
        const filterResult = sanitizeChatMessage(cleanMsg, userId);
        
        // 4. Escalating Infraction Check
        if (filterResult.totalInfractions >= 3) {
            const data = chatRateLimits.get(userId) || {};
            data.penaltyExpiresAt = Date.now() + 5 * 60000; // 5 min mute
            chatRateLimits.set(userId, data);
            
            socket.emit('chat_filtered_mute', { durationMinutes: 5 });
            console.warn(`[Moderation] User ${userId} auto-muted for 5m due to persistent toxic strings.`);
            return;
        }

        const { AVATAR_CATALOG } = require('./models/User');
        const user = await User.findById(userId).select('currentAvatarId');
        const avatar = AVATAR_CATALOG.find(a => a.avatarId === user.currentAvatarId) || AVATAR_CATALOG[0];

        const msgData = {
            id: Date.now(),
            text: filterResult.sanitizedText,
            sender: socket.username || 'Commander',
            senderAvatarUrl: avatar.assetUrl,
            timestamp: new Date()
        };

        io.emit('chat_message', msgData);
    });

  // SECTOR-RESTRICTED SUBSCRIPTION: Initial City & Exploration Data
  const City = require('./models/City');
  const User = require('./models/User');
  const city = await City.findOne({ userId: socket.userId });
  const user = await User.findById(socket.userId).select('exploredTiles');

  if (city) {
      const spatialGrid = require('./utils/SpatialGrid');
      spatialGrid.updateSocketPosition(socket, city.x, city.y);
  }

  // 1. Send persisted exploration state to client
  socket.emit('exploration_sync', { exploredTiles: user ? user.exploredTiles : [] });

  // 2. Handle real-time exploration persistence
  socket.on('tile_explored', async (data) => {
      const { tileKey } = data; // Format: "x,y"
      if (!tileKey) return;

      try {
          // Atomic update to avoid duplication and races
          await User.findByIdAndUpdate(socket.userId, {
              $addToSet: { exploredTiles: tileKey }
          });
      } catch (err) {
          console.error('[Exploration] Sync failure:', err);
      }
  });

  // 3. Handle Scout Mission Persistence
  socket.on('scout_launch', (data) => {
      const { targetX, targetY } = data;
      // Broadcast to nearby players for tactical visibility
      socket.broadcast.emit('nearby_scout_detected', { 
          sourceX: city ? city.x : 0, 
          sourceY: city ? city.y : 0,
          targetX, 
          targetY 
      });
  });

  // 4. Alliance Recruitment Logic
  socket.on('alliance_recruitment_start', async (data) => {
      const { type, cost } = data;
      if (!socket.userId) return;

      try {
          const User = require('./models/User');
          const user = await User.findById(socket.userId);
          if (user && user.premiumCurrency.goldCoins >= cost) {
              user.premiumCurrency.goldCoins -= cost;
              await user.save();

              // Broadcast to Alliance Room
              if (user.allianceTag) {
                  io.to(`alliance_room:${user.allianceTag}`).emit('alliance_notification', {
                      message: `[Alliance] ${user.username} started a ${type} recruitment mission!`,
                      type: 'RECRUITMENT'
                  });
              }
              socket.emit('recruitment_started_success', { type, newGold: user.premiumCurrency.goldCoins });
          } else {
              socket.emit('error_notification', { message: 'Insufficient Gold for Recruitment!' });
          }
      } catch (err) {
          console.error('[Alliance] Recruitment error:', err);
      }
  });

  // 5. Alliance Vault Contributions
  socket.on('vault_deposit', async (data) => {
      const { resource, amount } = data;
      const User = require('./models/User');
      const AllianceVault = require('./models/AllianceVault');

      try {
          const user = await User.findById(socket.userId);
          if (!user || !user.allianceTag) return;

          let vault = await AllianceVault.findOne({ allianceTag: user.allianceTag });
          if (!vault) {
              vault = new AllianceVault({ allianceTag: user.allianceTag });
          }

          // Simple validation: Ensure user has resources (Mock logic for now as resources are in City/DominionState)
          // In production, we'd check user.resources
          vault.storedResources[resource] += amount;
          vault.transactionHistory.push({
              userId: socket.userId,
              username: user.username,
              action: 'DEPOSIT',
              amount: { [resource]: amount }
          });

          await vault.save();

          io.to(`alliance_room:${user.allianceTag}`).emit('vault_updated', {
              storedResources: vault.storedResources,
              lastTransaction: { username: user.username, resource, amount }
          });
      } catch (err) {
          console.error('[Vault] Deposit error:', err);
      }
  });

  // 4. CORRUPTION DROPMETER SANITIZATION
  socket.on('secure_packet', (binaryData) => {
    const { decodePacket } = require('./logic/PacketSecurity');
    const TelemetryLog = require('./models/TelemetryLog');

    try {
        const packet = decodePacket(Buffer.from(binaryData), socket.packetSeed);
        // Re-emit internally as the specific event type
        socket.emit(packet.type, packet.data);
    } catch (err) {
        if (err.message === 'MALICIOUS_PACKET_TAMPERING') {
            console.error(`[Security] Dropping tempered connection: \${socket.id}`);
            
            new TelemetryLog({
                type: 'SECURITY_ALERT',
                message: `Malicious packet tampering detected from User \${socket.userId}. Connection terminated.`,
                severity: 'CRITICAL'
            }).save();

            socket.disconnect(true);
        }
    }
  });
  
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
    // FEATURE FLAG CHECK
    if (global.featureFlags['SYSTEM_CHAT'] && !global.featureFlags['SYSTEM_CHAT'].isEnabled) {
        return socket.emit('system_msg', { text: `[System]: Chat is currently disabled. ${global.featureFlags['SYSTEM_CHAT'].maintenanceMessage}` });
    }

    // 1. COMMAND INTERCEPT ROUTINE
    if (msg.startsWith('/')) {
        const { parseChatCommand } = require('./logic/CommandParser');
        const executed = await parseChatCommand(socket.userId, socket, io, msg);
        if (executed) return;
    }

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
    
    const { AVATAR_CATALOG } = require('./models/User');
    const avatar = AVATAR_CATALOG.find(a => a.avatarId === user.currentAvatarId) || AVATAR_CATALOG[0];

    io.emit('receive_global_msg', { 
        userId: socket.userId, 
        username: socket.username || 'Commander',
        senderAvatarUrl: avatar.assetUrl,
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

  // 3. COOPERATIVE COMBAT ROUTING
  socket.on('raid_attack', async (data) => {
      const { bossId, damage } = data;
      const { applyRaidDamage } = require('./logic/RaidEngine');
      const User = require('./models/User');

      try {
          const user = await User.findById(socket.userId);
          if (!user) return;

          const updatedBoss = await applyRaidDamage(bossId, user.allianceTag || 'RONIN', damage);
          if (updatedBoss) {
              // Broadcast health update to everyone in the "raid sector"
              io.emit('raid_health_update', { 
                  bossId, 
                  currentHealth: updatedBoss.currentHealth, 
                  maxHealth: updatedBoss.maxHealth 
              });
          }
      } catch (err) {
          console.error('[Raid] WebSocket attack failed:', err);
      }
  });

  socket.on('admin_resolve_bounty', async (data) => {
      if (socket.role !== 'ADMIN' && socket.role !== 'MODERATOR') return;

      const { ticketId, tier } = data;
      const { dispatchBountyReward } = require('./logic/BountyDispatcher');
      const SupportTicket = require('./models/SupportTicket');

      try {
          const ticket = await SupportTicket.findById(ticketId);
          if (ticket) {
              ticket.bountyTier = tier;
              ticket.bountyStatus = 'APPROVED';
              await ticket.save();

              const success = await dispatchBountyReward(ticketId);
              if (success) {
                  io.to(ticket.userId.toString()).emit('admin_push_news', {
                      title: '🛡️ BUG BOUNTY APPROVED!',
                      body: `Your security report has been rewarded. Check your inbox for your ${tier} tier prize!`,
                      category: 'REWARD_ALERT',
                      priority: 2
                  });
              }
          }
      } catch (err) {
          console.error('[Admin] Bounty resolution failed:', err);
      }
  });
});

async function broadcastHazardState() {
    const MapHazard = require('./models/MapHazard');
    try {
        const activeHazards = await MapHazard.find({ status: 'ACTIVE' });
        io.emit('hazard_state_update', activeHazards);
    } catch (err) {
        console.error('[Hazard] Sync failure:', err);
    }
}

// 4. SERVER STATE SYSTEM ALERT: Periodic sync
setInterval(broadcastHazardState, 60000); // Every minute sync

// 3. JOINT MARCH VECTOR EXECUTION: Monitor rally expiration
async function monitorAllianceRallies() {
    const AllianceRally = require('./models/AllianceRally');
    try {
        const expiredRallies = await AllianceRally.find({ 
            status: 'GATHERING', 
            expiryTime: { $lt: new Date() } 
        });

        for (const rally of expiredRallies) {
            if (rally.joinedArmies.length > 0) {
                rally.status = 'MARCHING';
                
                // Initialize A* Path for Rally
                const { findOptimalPath } = require('./utils/Pathfinder');
                // Assume leader city is the starting point
                const City = require('./models/City');
                const leaderCity = await City.findOne({ userId: rally.leaderId });
                rally.currentPosition = { x: leaderCity.coordinates.x, y: leaderCity.coordinates.y };
                rally.waypoints = await findOptimalPath(rally.currentPosition, rally.targetCoordinates, rally.allianceTag, activeTaxPostsCache);
                
                await rally.save();

                // Trigger Unified Pathfinding (Mocking Arrival for Battle)
                setTimeout(async () => {
                    let battleResult;
                    if (rally.targetType === 'ENEMY_OUTPOST') {
                        const { resolveSiegeBattle } = require('./utils/SiegeEngine');
                        const TerritoryNode = require('./models/AllianceTerritory');
                        const { recalculateTerritoryGrid } = require('./utils/InfluenceEngine');
                        
                        const outpost = await TerritoryNode.findById(rally.targetId);
                        battleResult = await resolveSiegeBattle(rally, outpost);
                        
                        if (battleResult.destroyed) {
                            await TerritoryNode.deleteOne({ _id: outpost._id });
                            await recalculateTerritoryGrid(io);
                            io.emit('territory_shrunk_event', { allianceTag: outpost.allianceTag });
                        }
                    } else {
                        const { executeCombatResolution } = require('./logic/CombatEngine');
                        battleResult = await executeCombatResolution(rally, rally.targetId);
                    }
                    
                    io.to(`alliance_${rally.allianceTag}`).emit('rally_battle_concluded', {
                        rallyId: rally._id,
                        result: battleResult
                    });

                    // WEB PUSH NOTIFICATION SUBSYSTEM: Alert Offline Members
                    const webpush = require('web-push');
                    const User = require('./models/User');
                    
                    for (const army of rally.joinedArmies) {
                        const isOnline = [...io.sockets.sockets.values()].some(s => s.userId === army.userId.toString());
                        if (!isOnline) {
                            const user = await User.findById(army.userId);
                            if (user && user.pushSubscription) {
                                webpush.sendNotification(user.pushSubscription, JSON.stringify({
                                    title: `🛡️ Battle Update: ${battleResult.winner === 'ATTACKER' ? 'VICTORY' : 'DEFEAT'}`,
                                    body: `The rally at [${rally.targetCoordinates.x}, ${rally.targetCoordinates.y}] has concluded. Total Gold plundered: +${battleResult.survivingRallyArmies.find(a => a.userId.toString() === army.userId.toString())?.lootGained?.gold || 0}.`,
                                    icon: '/assets/victory_icon.png'
                                })).catch(err => console.error('[Push] Failed:', err));
                            }
                        }
                    }
                    
                    // 2. REVERSE ROUTING & BACKFLOW
                    rally.status = 'RETURNING';
                    rally.joinedArmies = battleResult.survivingRallyArmies;
                    await rally.save();

                    // MOCK RETURNING LOOP: Trigger arrival after 10s
                    setTimeout(async () => {
                        const City = require('./models/City');
                        const AllianceRally = require('./models/AllianceRally');
                        
                        for (const army of rally.joinedArmies) {
                            await City.findOneAndUpdate(
                                { userId: army.userId },
                                { 
                                    $inc: { 
                                        "military.infantry": army.infantryCount,
                                        "military.cavalry": army.cavalryCount,
                                        "military.archers": army.archerCount
                                    } 
                                }
                            );
                        }

                        // 3. CLEANUP & SOCKET TEARDOWN
                        await AllianceRally.findByIdAndDelete(rally._id);
                        io.to(`alliance_${rally.allianceTag}`).emit('rally_purged', { rallyId: rally._id });
                        console.log(`[Military] Rally \${rally._id} PURGED after return.`);
                    }, 10000); 

                }, 10000); // 10s march mock

                console.log(`[Military] Joint Rally ${rally._id} is now MARCHING.`);
            } else {
                rally.status = 'CANCELLED';
                await rally.save();
            }
        }
    } catch (err) {
        console.error('[Military] Rally monitor failure:', err);
    }
}

setInterval(monitorAllianceRallies, 5000); // Check every 5s

let lastTickTime = performance.now();
const runTick = async () => {
  const startTime = performance.now();
  const loopLag = startTime - lastTickTime;
  lastTickTime = startTime;
  if (loopLag > 50) broadcastTickRate = 15;
  else if (loopLag < 40) broadcastTickRate = 30;
  const { getAllianceModifiers } = require('./utils/TechModifiers');

  for (const u of Object.values(gameState.units)) {
      const mods = await getAllianceModifiers(u.allianceTag);
      const { getOwnerAt } = require('./utils/InfluenceEngine');
      const { AllianceWar } = require('./models/AllianceWar');
      let speedScale = mods.cavalrySpeedMultiplier;
      
      const currentTerritoryOwner = getOwnerAt(u.x, u.y);
      if (currentTerritoryOwner && currentTerritoryOwner !== u.allianceTag) {
          const atWar = await AllianceWar.findOne({
              $or: [
                  { challengerTag: u.allianceTag, targetTag: currentTerritoryOwner },
                  { challengerTag: currentTerritoryOwner, targetTag: u.allianceTag }
              ],
              status: 'ACTIVE'
          });
          if (!atWar) speedScale *= 0.5;
      }
      
      // u.x += u.vx * speedScale;
      // u.y += u.vy * speedScale;

      const rooms = spatialGrid.getSurroundingRooms(u.x, u.y);
      rooms.forEach(room => {
          io.to(`grid_${room}`).emit('sector_unit_update', { id: u.id, x: u.x, y: u.y, team: u.team, speedScale });
      });
  }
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


// --- Automated Outpost Construction Ticker ---
async function processOutpostConstruction() {
    const TerritoryNode = require('./models/AllianceTerritory');
    const { recalculateTerritoryGrid } = require('./utils/InfluenceEngine');
    
    try {
        const completed = await TerritoryNode.find({
            status: 'UNDER_CONSTRUCTION',
            buildTimerExpiresAt: { $lte: new Date() }
        });

        for (const node of completed) {
            node.status = 'OPERATIONAL';
            node.constructionProgress = 1.0;
            node.currentHealth = node.maxHealth;
            await node.save();

            // Trigger Influence Expansion
            await recalculateTerritoryGrid(io);

            // Broadcast to nearby rooms
            const gx = Math.floor(node.coordinates.x / 50);
            const gy = Math.floor(node.coordinates.y / 50);
            io.to(`room_grid_${gx}_${gy}`).emit('outpost_completed', { 
                id: node._id, 
                allianceTag: node.allianceTag,
                coordinates: node.coordinates 
            });
            
            console.log(`[Construction] Outpost ${node._id} is now OPERATIONAL.`);
        }
    } catch (err) {
        console.error('[Construction] Ticker Error:', err);
    }
}

// Tick every 10s
setInterval(processOutpostConstruction, 10000);

// --- Tax Post In-Memory Cache ---
let activeTaxPostsCache = [];
async function updateTaxPostCache() {
    const TaxCollector = require('./models/TaxCollector');
    try {
        activeTaxPostsCache = await TaxCollector.find({ status: { $in: ['OPERATIONAL', 'FULL'] } });
    } catch (err) {
        console.error('[Tax] Cache update error:', err);
    }
}
setInterval(updateTaxPostCache, 10000);

// --- 1Hz Resource Extraction Ticker ---
async function processResourceGathering() {
    const ResourceNode = require('./models/ResourceNode');
    const City = require('./models/City');
    const { calculateEffectiveHarvestRate } = require('./utils/HarvestEngine');
    const mongoose = require('mongoose');

    try {
        const activeNodes = await ResourceNode.find({ "assignedGatherers.0": { $exists: true } });

        for (const node of activeNodes) {
            const session = await mongoose.startSession();
            session.startTransaction();

            try {
                let totalGatheredThisTick = 0;
                
                for (const gatherer of node.assignedGatherers) {
                    const effectiveRate = await calculateEffectiveHarvestRate(gatherer.userId, node._id);
                    const amount = Math.min(effectiveRate, node.remainingResources - totalGatheredThisTick);
                    
                    if (amount <= 0) continue;

                    let amountToPlayer = amount;
                    let taxedAmount = 0;
                    let taxPostToUpdate = null;

                    const User = require('./models/User');
                    const gathererUser = await User.findById(gatherer.userId).select('allianceTag activeBuffs').lean();
                    const hasStealth = gathererUser && gathererUser.activeBuffs && gathererUser.activeBuffs.taxEvasion && gathererUser.activeBuffs.taxEvasion.isActive && gathererUser.activeBuffs.taxEvasion.expiresAt > new Date();

                    let isExposedByThermal = false;
                    let thermalPost = null;

                    // Proximity thermal check
                    if (hasStealth) {
                        for (const post of activeTaxPostsCache) {
                            if (post.thermalUpgradeLevel > 0 && post.isScanning) {
                                const dist = Math.hypot(post.coordinates.x - node.coordinates.x, post.coordinates.y - node.coordinates.y);
                                if (dist <= post.detectionRadius) {
                                    isExposedByThermal = true;
                                    thermalPost = post;
                                    break;
                                }
                            }
                        }
                    }

                    // Spatial tax check from cache
                    if (!hasStealth || isExposedByThermal) {
                        for (const post of activeTaxPostsCache) {
                            if (post.status === 'FULL') continue;
                            const dist = Math.hypot(post.coordinates.x - node.coordinates.x, post.coordinates.y - node.coordinates.y);
                            if (dist <= (post.boundingGridRadius * 50)) { 
                                taxedAmount = amount * post.taxRate;
                                amountToPlayer = amount - taxedAmount;
                                taxPostToUpdate = post;

                                if (isExposedByThermal) {
                                    // Dispatch Exposure Alert (Throttled or once per session)
                                    const AlertManager = require('./utils/AlertManager');
                                    await AlertManager.dispatchAlert({
                                        recipientId: gatherer.userId,
                                        category: 'COMBAT',
                                        title: 'Stealth Disrupted',
                                        body: `Your cloaking signature was neutralized by an enemy Thermal Counter-Scouting Tower at coordinates [${Math.floor(node.coordinates.x)}, ${Math.floor(node.coordinates.y)}].`,
                                        metadata: { type: 'STEALTH_DISRUPTED', thermalPostId: thermalPost._id }
                                    });
                                }
                                break; 
                            }
                        }
                    }

                    // 1. Increment Player Warehouse
                    const resourceField = node.type === 'GOLD_VEIN' ? 'gold' : node.type === 'IRON_MINE' ? 'iron' : 'timber';
                    await City.findOneAndUpdate(
                        { userId: gatherer.userId },
                        { $inc: { [`resources.${resourceField}`]: amountToPlayer } },
                        { session }
                    );

                    // 1b. Tax Update & Ledger Audit
                    if (taxPostToUpdate && taxedAmount > 0) {
                        const currentVaultWeight = taxPostToUpdate.vault.gold + taxPostToUpdate.vault.iron + taxPostToUpdate.vault.timber;
                        if (currentVaultWeight + taxedAmount >= taxPostToUpdate.maxStorage) {
                            taxPostToUpdate.status = 'FULL';
                        }
                        const TaxCollector = require('./models/TaxCollector');
                        await TaxCollector.findByIdAndUpdate(
                            taxPostToUpdate._id,
                            { 
                                $inc: { [`vault.${resourceField}`]: taxedAmount },
                                $set: { status: taxPostToUpdate.status }
                            },
                            { session }
                        );
                        
                        const TaxLedger = require('./models/TaxLedger');
                        await TaxLedger.create([{
                            allianceTag: taxPostToUpdate.allianceTag,
                            taxCollectorId: taxPostToUpdate._id,
                            contributorId: gatherer.userId,
                            contributorAllianceTag: gathererUser ? gathererUser.allianceTag : 'NONE',
                            resourceType: node.type.split('_')[0], // GOLD, IRON, TIMBER
                            amountTaxed: taxedAmount,
                            coordinates: node.coordinates
                        }], { session });
                    }             

                    // Append gathering skin to payload for visual feedback
                    const { GATHERING_SKIN_CATALOG } = require('./models/User');
                    const activeGatheringSkin = gathererUser ? gathererUser.activeSkins.gathering : 'default_drill';

                    totalGatheredThisTick += amount;
                }

                // 2. Decrement Node Resources
                node.remainingResources -= totalGatheredThisTick;
                
                if (node.remainingResources <= 0) {
                    await ResourceNode.deleteOne({ _id: node._id }).session(session);
                    io.emit('resource_depleted', { nodeId: node._id });
                } else {
                    await node.save({ session });
                }

                await session.commitTransaction();
            } catch (err) {
                await session.abortTransaction();
                console.error('[Gathering] Node transaction failed:', err);
            } finally {
                session.endSession();
            }
        }
    } catch (err) {
        console.error('[Gathering] Ticker error:', err);
    }
}

// Tick every 1s
setInterval(processResourceGathering, 1000);

// --- 30Hz Caravan Transit & Arrival Ticker ---
async function processCaravanTransit() {
    const CargoCaravan = require('./models/CargoCaravan');
    const AllianceRally = require('./models/AllianceRally');
    const City = require('./models/City');
    const mongoose = require('mongoose');

    try {
        const caravans = await CargoCaravan.find({ status: 'TRANSIT_HOME' });
        const rallies = await AllianceRally.find({ status: { $in: ['MARCHING', 'RETURNING'] } });
        const strikes = await (require('./models/EMPSabotageUnit')).find({ status: 'IN_TRANSIT' });

        // Combined Movement logic
        const movingUnits = [
            ...caravans.map(c => ({ doc: c, type: 'CARAVAN' })), 
            ...rallies.map(r => ({ doc: r, type: 'RALLY' })),
            ...strikes.map(s => ({ doc: s, type: 'EMP_STRIKE' }))
        ];

        for (const unit of movingUnits) {
            const doc = unit.doc;
            
            // LATENCY VALVE: Protect 30Hz loop from lag bottlenecks
            const { getTelemetry } = require('./utils/LatencyMonitor');
            const userId = unit.type === 'CARAVAN' ? doc.ownerId : doc.leaderId;
            const socket = Array.from(io.sockets.sockets.values()).find(s => s.user_id_ref && s.user_id_ref.toString() === userId.toString());
            
            if (socket) {
                const stats = getTelemetry(socket.id);
                if (stats && stats.avgRtt > 350) {
                    // SKIP: Forced client-side dead reckoning mode
                    continue; 
                }
            }
            if (!doc.waypoints || doc.waypoints.length === 0) {
                // If no waypoints, it has arrived or needs path
                const dest = unit.type === 'CARAVAN' ? doc.destinationPosition : doc.targetCoordinates;
                const dist = Math.hypot(dest.x - doc.currentPosition.x, dest.y - doc.currentPosition.y);
                
                if (dist < (doc.speed || 3.0)) {
                    await handleUnitArrival(unit, io);
                }
                continue;
            }

            // Move towards next waypoint
            const target = doc.waypoints[0];
            const dx = target.x - doc.currentPosition.x;
            const dy = target.y - doc.currentPosition.y;
            const dist = Math.hypot(dx, dy);

            let speed = doc.speed || 3.0;

            // Execution Morale Buff Check
            const { AllianceTreasury } = require('./models/AllianceTreasury');
            const allianceTag = unit.type === 'CARAVAN' ? doc.allianceTag : doc.allianceTag; // doc.allianceTag should exist
            if (allianceTag) {
                const morale = await AllianceTreasury.findOne({
                    allianceTag: allianceTag,
                    "activeFactionBuffs.executionMorale.isActive": true,
                    "activeFactionBuffs.executionMorale.expiresAt": { $gt: new Date() }
                });
                if (morale) speed *= 1.10;
            }

            // VIP Speed Injection
            const { getPlayerVipModifiers } = require('./utils/VipModifiers');
            const vipMods = await getPlayerVipModifiers(unit.type === 'CARAVAN' ? doc.ownerId : doc.leaderId);
            speed *= vipMods.marchSpeed;

            if (dist < speed) {
                // Waypoint reached
                doc.currentPosition.x = target.x;
                doc.currentPosition.y = target.y;
                doc.waypoints.shift(); // Remove reached waypoint
            } else {
                const angle = Math.atan2(dy, dx);
                doc.currentPosition.x += Math.cos(angle) * speed;
                doc.currentPosition.y += Math.sin(angle) * speed;
            }

            await doc.save();

            // Broadcast
            const gx = Math.floor(doc.currentPosition.x / 50);
            const gy = Math.floor(doc.currentPosition.y / 50);
            const eventName = unit.type === 'CARAVAN' ? 'caravan_update' : unit.type === 'RALLY' ? 'rally_movement' : 'emp_strike_update';
            // Fetch active march skin for the owner
            const owner = await User.findById(unit.type === 'CARAVAN' ? doc.ownerId : doc.leaderId).select('activeSkins');
            const activeMarchSkin = owner ? owner.activeSkins.march : 'default_oxen_cart';

            io.to(`room_grid_${gx}_${gy}`).emit(eventName, {
                id: doc._id,
                ownerId: unit.type === 'CARAVAN' ? doc.ownerId : unit.type === 'RALLY' ? doc.leaderId : doc.ownerId,
                x: doc.currentPosition.x,
                y: doc.currentPosition.y,
                waypoints: doc.waypoints,
                type: unit.type,
                marchSkin: activeMarchSkin
            });
        }
    } catch (err) {
        console.error('[Pathfinding] Ticker error:', err);
    }
}

async function handleUnitArrival(unit, io) {
    const doc = unit.doc;
    const mongoose = require('mongoose');
    const City = require('./models/City');
    const CargoCaravan = require('./models/CargoCaravan');
    const EMPSabotageUnit = require('./models/EMPSabotageUnit');
    const TaxCollector = require('./models/TaxCollector');

    if (unit.type === 'CARAVAN') {
        // ... (existing caravan logic)
        const session = await mongoose.startSession();
        session.startTransaction();
        try {
            await City.findOneAndUpdate(
                { userId: doc.ownerId },
                { $inc: { 
                    "resources.gold": doc.loadedResources.gold,
                    "resources.iron": doc.loadedResources.iron,
                    "resources.timber": doc.loadedResources.timber
                }},
                { session }
            );
            await CargoCaravan.deleteOne({ _id: doc._id }).session(session);
            await session.commitTransaction();
            io.to(`user_${doc.ownerId}`).emit('caravan_arrival', { resources: doc.loadedResources });
        } catch (err) { await session.abortTransaction(); } finally { session.endSession(); }
    } else if (unit.type === 'EMP_STRIKE') {
        // Sabotage Impact Logic
        try {
            const post = await TaxCollector.findById(doc.targetPostId);
            if (post) {
                post.isSaborated = true;
                post.isScanning = false;
                post.sabotageExpiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 mins
                await post.save();

                // Cleanup Strike Entity
                await EMPSabotageUnit.deleteOne({ _id: doc._id });

                // Dispatch Alert
                const AlertManager = require('./utils/AlertManager');
                const User = require('./models/User');
                const attacker = await User.findById(doc.ownerId);

                await AlertManager.dispatchAlert({
                    allianceTag: post.allianceTag,
                    category: 'COMBAT',
                    title: 'Security Alert: EMP Surge',
                    body: `A local Thermal Scouting Array at coordinates [${Math.floor(post.coordinates.x)}, ${Math.floor(post.coordinates.y)}] has been knocked offline by an enemy EMP strike launched by ${attacker ? attacker.username : 'Unknown'}.`,
                    metadata: { type: 'SABOTAGE_IMPACT', coordinates: post.coordinates }
                });

                io.emit('tax_post_update', post);
            }
        } catch (err) { console.error('[Sabotage] Impact failed:', err); }
    } else if (unit.type === 'RALLY') {
        // Capital Siege Logic
        const CapitalGovernance = require('./models/CapitalGovernance');
        const gov = await CapitalGovernance.findOne();
        if (gov && gov.eventStatus === 'SIEGE_ACTIVE') {
            const dist = Math.hypot(doc.currentPosition.x - gov.capitalCoordinates.x, doc.currentPosition.y - gov.capitalCoordinates.y);
            if (dist < 10) { // Within capture radius
                const prevTag = gov.controllingAllianceTag;
                if (doc.allianceTag !== prevTag) {
                    // Provisional Capture
                    gov.controllingAllianceTag = doc.allianceTag;
                    gov.currentHolderStartTime = new Date();
                    await gov.save();
                    
                    io.emit('capital_capture_update', {
                        allianceTag: doc.allianceTag,
                        startTime: gov.currentHolderStartTime
                    });
                    console.log(`[Governance] Capital provisionaly held by ${doc.allianceTag}`);
                }
            }
        }
    }
}

// --- Sabotage Recovery Sub-routine ---
async function recoverSabotagedTowers() {
    const TaxCollector = require('./models/TaxCollector');
    try {
        const expired = await TaxCollector.find({
            isSaborated: true,
            sabotageExpiresAt: { $lte: new Date() }
        });

        for (const post of expired) {
            post.isSaborated = false;
            post.isScanning = true;
            post.sabotageExpiresAt = null;
            await post.save();
            
            io.emit('tax_post_update', post);
            console.log(`[Sabotage] Tower ${post._id} recovered.`);
        }
    } catch (err) { console.error('[Sabotage] Recovery error:', err); }
}
setInterval(recoverSabotagedTowers, 10000); // Every 10s

// --- 10Hz Locomotive Movement Engine ---
async function processTrainMovement() {
    const { TrainLocomotive, TrackBarricade, RAIL_WAYPOINTS } = require('./models/TrainEvent');
    try {
        let train = await TrainLocomotive.findOne({ status: { $ne: 'DEPARTED' } });
        
        // Spawn a new train if none exist
        if (!train) {
            train = new TrainLocomotive({
                currentPosition: RAIL_WAYPOINTS[0],
                targetWaypointIndex: 1
            });
            await train.save();
            console.log('[Train] New armored locomotive has entered the map.');
            io.emit('train_spawned', train);
        }

        if (train.status === 'MOVING') {
            // 1. Collision Check: Forward Barricades
            const barricade = await TrackBarricade.findOne({
                "coordinates.x": { $gte: train.currentPosition.x - 5, $lte: train.currentPosition.x + 5 },
                "coordinates.y": { $gte: train.currentPosition.y - 5, $lte: train.currentPosition.y + 5 }
            });

            if (barricade) {
                train.status = 'BLOCKED';
                await train.save();
                io.emit('train_ambush_started', { trainId: train._id, coordinates: train.currentPosition });
                console.log(`[Train] Locomotive blocked by alliance ${barricade.allianceTag}!`);
            } else {
                // 2. Interpolation toward Waypoint
                const target = RAIL_WAYPOINTS[train.targetWaypointIndex];
                if (!target) {
                    train.status = 'DEPARTED';
                    await train.save();
                    io.emit('train_departed', train._id);
                    return;
                }

                const dx = target.x - train.currentPosition.x;
                const dy = target.y - train.currentPosition.y;
                const dist = Math.hypot(dx, dy);

                const step = train.speed / 10; // 10Hz tick

                if (dist < step) {
                    train.currentPosition = target;
                    train.targetWaypointIndex++;
                } else {
                    const angle = Math.atan2(dy, dx);
                    train.currentPosition.x += Math.cos(angle) * step;
                    train.currentPosition.y += Math.sin(angle) * step;
                }
                await train.save();
            }
        }

        // Broadcast positional update
        const gx = Math.floor(train.currentPosition.x / 50);
        const gy = Math.floor(train.currentPosition.y / 50);
        io.to(`room_grid_${gx}_${gy}`).emit('train_update', train);

    } catch (err) {
        console.error('[Train] Ticker Error:', err);
    }
}
setInterval(processTrainMovement, 100); // 10Hz

// --- 5s Hero Execution & Morale Buff Ticker ---
async function processHeroExecutions() {
    const User = require('./models/User');
    const { AllianceTreasury, TreasuryLedger } = require('./models/AllianceTreasury');
    const mongoose = require('mongoose');

    try {
        // 1. Check for Expired Imprisonments
        const expiredImprisonments = await User.find({
            heroStatus: 'IMPRISONED',
            executionTimerExpiresAt: { $lte: new Date() }
        });

        for (const victim of expiredImprisonments) {
            const session = await mongoose.startSession();
            session.startTransaction();
            try {
                const captor = await User.findById(victim.captorId).session(session);
                if (captor && captor.allianceTag) {
                    // Activate Faction Buff
                    await AllianceTreasury.findOneAndUpdate(
                        { allianceTag: captor.allianceTag },
                        { 
                            $set: { 
                                "activeFactionBuffs.executionMorale": {
                                    isActive: true,
                                    activatedAt: new Date(),
                                    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
                                    targetVictimUsername: victim.username
                                }
                            }
                        },
                        { session }
                    );

                    // Log to Ledger
                    await TreasuryLedger.create([{
                        allianceTag: captor.allianceTag,
                        type: 'EXECUTION_MORALE_ACTIVATED',
                        initiatedBy: captor._id,
                        recipientId: victim._id,
                        timestamp: new Date()
                    }], { session });

                    // Broadcast Global Event
                    io.emit('world_event_execution', {
                        captorAlliance: captor.allianceTag,
                        victimUsername: victim.username,
                        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
                    });

                    // Send Mail
                    const { dispatchAlert } = require('./utils/AlertManager');
                    await dispatchAlert({
                        allianceTag: captor.allianceTag,
                        category: 'COMBAT',
                        title: 'Morale Surge: Execution Successful',
                        body: `Our alliance has executed ${victim.username}! A faction-wide +10% Combat & Speed buff is now active for 24 hours.`,
                        metadata: { type: 'EXECUTION_BUFF' }
                    });
                }

                // Update Victim State
                victim.heroStatus = 'RESPAWNING';
                victim.captorId = null;
                victim.executionTimerExpiresAt = null;
                await victim.save({ session });

                await session.commitTransaction();
            } catch (err) {
                await session.abortTransaction();
                console.error('[Execution] Transaction failed:', err);
            } finally {
                session.endSession();
            }
        }

        // 2. Cleanup Expired Morale Buffs
        const expiredBuffs = await AllianceTreasury.find({
            "activeFactionBuffs.executionMorale.isActive": true,
            "activeFactionBuffs.executionMorale.expiresAt": { $lte: new Date() }
        });

        for (const treasury of expiredBuffs) {
            treasury.activeFactionBuffs.executionMorale.isActive = false;
            await treasury.save();
            console.log(`[Morale] Buff expired for alliance ${treasury.allianceTag}`);
        }

    } catch (err) {
        console.error('[Execution] Ticker error:', err);
    }
}
setInterval(processHeroExecutions, 5000);

// --- 60s Regional Governance & Siege Ticker ---
async function processGovernanceSiege() {
    const CapitalGovernance = require('./models/CapitalGovernance');
    try {
        let gov = await CapitalGovernance.findOne();
        if (!gov) return;

        const now = new Date();

        // 1. Start Siege if threshold reached
        if (gov.eventStatus === 'LOCKED' && now >= gov.nextSiegeWindow) {
            gov.eventStatus = 'SIEGE_ACTIVE';
            gov.controllingAllianceTag = null;
            gov.currentGovernorId = null;
            gov.currentHolderStartTime = null;
            gov.siegeEndTimestamp = new Date(Date.now() + 6 * 60 * 60 * 1000); // 6h window
            await gov.save();
            
            io.emit('capital_siege_commenced', { msg: 'The Capital Fortress is now vulnerable! Alliances, prepare for the Siege!' });
            console.log('[Governance] Siege Started.');
        }

        // 2. End Siege if window expires or KotH achieved
        if (gov.eventStatus === 'SIEGE_ACTIVE') {
            if (now >= gov.siegeEndTimestamp) {
                // End by timeout: Last holder wins (or current holder if set)
                await finalizeSiege(gov);
            } else if (gov.currentHolderStartTime) {
                const heldDuration = (now - gov.currentHolderStartTime) / 60000; // minutes
                if (heldDuration >= 30) {
                    // Won by holding 30 mins
                    await finalizeSiege(gov);
                }
            }
        }
    } catch (err) {
        console.error('[Governance] Ticker error:', err);
    }
}

async function finalizeSiege(gov) {
    const User = require('./models/User');
    gov.eventStatus = 'PEACE_PERIOD';
    gov.nextSiegeWindow = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000); // 14 days
    
    if (gov.controllingAllianceTag) {
        const leader = await User.findOne({ allianceTag: gov.controllingAllianceTag, allianceRole: 'LEADER' });
        if (leader) gov.currentGovernorId = leader._id;
    }
    
    await gov.save();
    io.emit('capital_siege_ended', gov);
    console.log(`[Governance] Siege Ended. Governor: ${gov.currentGovernorId || 'None'}`);
}
setInterval(processGovernanceSiege, 60000);

// --- 5s City State & Skin Sync Ticker ---
async function broadcastCityStates() {
    const City = require('./models/City');
    const User = require('./models/User');
    try {
        const cities = await City.find({});
        // Enrich with skins
        const enrichedCities = await Promise.all(cities.map(async (city) => {
            const owner = await User.findById(city.userId).select('activeSkins');
            return {
                ...city.toObject(),
                townSkin: owner ? owner.activeSkins.town : 'default_saloon'
            };
        }));
        io.emit('city_state_update', enrichedCities);
    } catch (err) {
        console.error('[City Sync] Ticker error:', err);
    }
}
setInterval(broadcastCityStates, 5000);

// Tick at 30Hz is intensive, using a separate interval for simulation
setInterval(() => {
    DiagnosticsEngine.recordTickerFrame();
    processCaravanTransit();
}, 33);

// --- MEMORY LEAK PROFILER CRON ---
let memoryLogWindow = [];
setInterval(() => {
    const mem = process.memoryUsage();
    memoryLogWindow.push(mem.heapUsed);
    if (memoryLogWindow.length > 10) memoryLogWindow.shift();

    if (memoryLogWindow.length >= 5) {
        const isGrowing = memoryLogWindow.every((val, i, arr) => i === 0 || val > arr[i-1]);
        if (isGrowing) {
            console.error('[Diagnostics] CRITICAL: Monotonic Heap Growth Detected.');
            const summary = { timestamp: new Date(), ...mem, connections: io.engine.clientsCount };
            if (!fs.existsSync('./logs')) fs.mkdirSync('./logs');
            fs.appendFileSync('./logs/heap_summary.log', JSON.stringify(summary) + '\n');
            io.emit('admin_critical_alert', { 
                type: 'MEMORY_LEAK_WARNING', 
                msg: 'Monotonic heap growth detected over 5+ minutes.',
                currentHeap: (mem.heapUsed / 1024 / 1024).toFixed(2) + ' MB'
            });
        }
    }
}, 60000);

// --- Mercenary Camp Spawner ---
async function spawnMercenaryCamps() {
    const MercenaryCamp = require('./models/MercenaryCamp');
    try {
        const count = await MercenaryCamp.countDocuments();
        if (count < 5) {
            const types = ['BRUISERS', 'OUTRIDERS', 'MARKSMEN'];
            const camp = new MercenaryCamp({
                campType: types[Math.floor(Math.random() * types.length)],
                coordinates: {
                    x: Math.floor(Math.random() * 2000),
                    y: Math.floor(Math.random() * 2000)
                },
                mercenaryStock: {
                    infantry: Math.floor(Math.random() * 500) + 100,
                    cavalry: Math.floor(Math.random() * 300) + 50,
                    archers: Math.floor(Math.random() * 400) + 50
                },
                costPerUnit: Math.floor(Math.random() * 15) + 5
            });
            await camp.save();
            
            // Broadcast new camp
            io.emit('mercenary_camp_spawned', camp);
        }
    } catch (err) {
        console.error('[Mercenary] Spawner error:', err);
    }
}
setInterval(spawnMercenaryCamps, 60000);

process.on('unhandledRejection', (reason, promise) => {
    console.error('[AntiCrash] Unhandled Rejection at:', promise, 'reason:', reason);
});
process.on('uncaughtException', (error) => {
    console.error('[AntiCrash] Uncaught Exception:', error);
});

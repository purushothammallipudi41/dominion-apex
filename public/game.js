// Dominion Apex - Tactical RTS Engine (v2.5 High-Fidelity Sync)

// 1. ENGINE CORE & CAMERA
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
let viewMode = 'WORLD'; // WORLD, CITY, TACTICAL
let canvasZoomScale = 1;

const camera = { x: 0, y: 0, zoom: 1 };
const gridSize = 50;
window.viewMode = 'WORLD'; // 'WORLD' or 'TOWN'

// 1.1 SOCKET.IO INITIALIZATION (Production Hardened)
const socket = io({
    auth: {
        token: localStorage.getItem('token') || 'DEV_PREVIEW'
    }
});
window.socket = socket;

// 2. GAME STATE (LOCAL PERSISTENCE SYNC)
// These now reference the global DominionState from StateManager.js
const getPlayerGold = () => window.DominionState.resources.gold;
const getPlayerTimber = () => window.DominionState.resources.timber;
const getPlayerFood = () => window.DominionState.resources.food;
const getPlayerElo = () => window.DominionState.resources.elo;

const overworldCities = [
    { id: 1, userId: 'CrazyShak', team: 'IG_B', x: 200, y: 300, level: 30, hp: 100, maxHp: 100 },
    { id: 2, userId: 'Queen_Jade', team: 'VALOR', x: -500, y: -200, level: 25, hp: 80, maxHp: 100 },
    { id: 3, userId: 'Iron_Fist', team: 'IG_B', x: 800, y: 1000, level: 42, hp: 95, maxHp: 100 },
    { id: 4, userId: 'Shadow_Stalker', team: 'REAPER', x: 1200, y: -800, level: 35, hp: 100, maxHp: 100 },
    { id: 5, userId: 'Golden_King', team: 'MIDAS', x: -1500, y: 1500, level: 50, hp: 100, maxHp: 100 }
];

const activeResourceNodes = [
    { id: 'node_1', type: 'GOLD_MINE', coordinates: { x: 400, y: 100 } },
    { id: 'node_2', type: 'LUMBER_MILL', coordinates: { x: -300, y: 600 } }
];

// Building Placement State
window.isPlacementMode = false;
window.placementType = null;
window.ghostPos = { x: 0, y: 0 };
const GRID_SIZE = 50;

// Action Drawer State
window.activeActions = [];

// Fog of War State
window.exploredTiles = new Set();
const EXPLORATION_RADIUS = 5; // Radius in grid cells
const SCOUT_SPEED = 5; // Pixels per frame
window.activeScouts = [];

// Initialize starting area
for (let x = -5; x <= 5; x++) {
    for (let y = -5; y <= 5; y++) {
        window.exploredTiles.add(`${x},${y}`);
    }
}

// 3. HUD INITIALIZATION & SYNC
window.onload = () => {
    resizeCanvas();
    startRenderLoop();
    startSystemTicker();
    
    // Load state and update HUD
    window.loadGameState();
    
    // Sync initial build button visibility with view mode
    updateBuildBtnVisibility();
    
    console.log("[HUD] Tactical Interface Initialized with State Sync.");
};

window.addEventListener('resize', resizeCanvas);

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    // Calculate scale for responsive HUD elements if needed
    window.canvasZoomScale = 1; 
}

// 4. RENDERING ENGINE
function startRenderLoop() {
    function render() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        drawWorld();
        renderMarchArrows(ctx);
        renderCities(ctx);
        renderResourceNodes(ctx);
        
        // Render Fog of War
        if (window.viewMode === 'WORLD') {
            drawFogOfWar();
            updateScouts();
        }

        if (window.isPlacementMode) {
            renderPlacementGhost(ctx);
        }
        
        updateHUDActions();
        renderMiniMapViewport();
        
        requestAnimationFrame(render);
    }
    render();
}

function drawWorld() {
    if (window.viewMode === 'TOWN') {
        drawTown();
        return;
    }

    // 1. Render Biomes
    const worldSize = 4000;
    const halfSize = worldSize / 2;
    
    // Forest Zone (Center)
    ctx.fillStyle = '#0f172a'; // Deep Navy Base
    ctx.fillRect(-halfSize + camera.x, -halfSize + camera.y, worldSize, worldSize);

    // Desert Zone (East)
    ctx.fillStyle = '#3d2b1f'; // Sandy Brown
    ctx.globalAlpha = 0.3;
    ctx.fillRect(800 + camera.x, -halfSize + camera.y, halfSize, worldSize);
    ctx.globalAlpha = 1.0;

    // Snowy Zone (North)
    ctx.fillStyle = '#1e293b'; // Icy Blue
    ctx.globalAlpha = 0.4;
    ctx.fillRect(-halfSize + camera.x, -halfSize + camera.y, worldSize, halfSize / 2);
    ctx.globalAlpha = 1.0;

    // 2. Draw Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    
    for (let x = (camera.x % gridSize); x < canvas.width; x += gridSize) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (let y = (camera.y % gridSize); y < canvas.height; y += gridSize) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }
}

function drawFogOfWar() {
    const startX = Math.floor(-camera.x / gridSize) - 1;
    const startY = Math.floor(-camera.y / gridSize) - 1;
    const endX = startX + Math.ceil(canvas.width / gridSize) + 2;
    const endY = startY + Math.ceil(canvas.height / gridSize) + 2;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    
    for (let x = startX; x < endX; x++) {
        for (let y = startY; y < endY; y++) {
            if (!window.exploredTiles.has(`${x},${y}`)) {
                ctx.fillRect(x * gridSize + camera.x, y * gridSize + camera.y, gridSize, gridSize);
            }
        }
    }
}

function updateScouts() {
    window.activeScouts = window.activeScouts.filter(scout => {
        const dx = scout.targetX - scout.x;
        const dy = scout.targetY - scout.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < SCOUT_SPEED) {
            // Arrived at target
            revealArea(scout.targetX, scout.targetY);
            return false;
        }

        const vx = (dx / dist) * SCOUT_SPEED;
        const vy = (dy / dist) * SCOUT_SPEED;
        scout.x += vx;
        scout.y += vy;

        // Reveal along the way
        revealArea(scout.x, scout.y, 2);

        // Draw Scout
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(scout.x + camera.x, scout.y + camera.y, 5, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw line to target
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.3)';
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(scout.x + camera.x, scout.y + camera.y);
        ctx.lineTo(scout.targetX + camera.x, scout.targetY + camera.y);
        ctx.stroke();
        ctx.setLineDash([]);

        return true;
    });
}

function revealArea(worldX, worldY, radius = EXPLORATION_RADIUS) {
    const gridX = Math.floor(worldX / gridSize);
    const gridY = Math.floor(worldY / gridSize);

    for (let x = -radius; x <= radius; x++) {
        for (let y = -radius; y <= radius; y++) {
            if (x * x + y * y <= radius * radius) {
                const key = `${gridX + x},${gridY + y}`;
                if (!window.exploredTiles.has(key)) {
                    window.exploredTiles.add(key);
                    // Sync new exploration to backend
                    socket.emit('tile_explored', { tileKey: key });
                }
            }
        }
    }
}

window.scoutLocation = (x, y) => {
    console.log(`[SCOUT] Mission launched to ${x}, ${y}`);
    window.activeScouts.push({
        x: 0, // Always starts from home base (0,0) for now
        y: 0,
        targetX: x,
        targetY: y
    });
    
    // Sync scout movement to backend for other players to see
    socket.emit('scout_launch', { targetX: x, targetY: y });
    
    window.triggerSystemTicker(`Scout mission launched to [X:${Math.round(x)} Y:${Math.round(y)}]`);
};

function renderCities(ctx) {
    overworldCities.forEach(city => {
        // Hide city if in fog
        const gridX = Math.floor(city.x / gridSize);
        const gridY = Math.floor(city.y / gridSize);
        if (!window.exploredTiles.has(`${gridX},${gridY}`)) return;

        const sx = city.x + camera.x;
        const sy = city.y + camera.y;
        
        // Draw Glowing Footprint (Screenshot Style)
        ctx.save();
        ctx.shadowBlur = 15;
        ctx.shadowColor = city.team === 'IG_B' ? '#3b82f6' : '#ef4444';
        ctx.strokeStyle = city.team === 'IG_B' ? '#3b82f6' : '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(sx, sy + 10, 40, 20, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // City Model Placeholder
        ctx.fillStyle = '#3d2b1f';
        ctx.beginPath();
        ctx.moveTo(sx - 20, sy + 10);
        ctx.lineTo(sx, sy - 30);
        ctx.lineTo(sx + 20, sy + 10);
        ctx.fill();

        // Team & Name Label
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(sx - 50, sy - 55, 100, 15);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px Outfit';
        ctx.textAlign = 'center';
        ctx.fillText(`(${city.team}) ${city.userId}`, sx, sy - 44);

        // Health Bar
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(sx - 30, sy - 38, 60, 4);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(sx - 30, sy - 38, (city.hp / city.maxHp) * 60, 4);

        // Level Banner
        ctx.fillStyle = '#facc15';
        ctx.fillRect(sx + 35, sy - 10, 20, 20);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'black 10px Outfit';
        ctx.fillText(city.level, sx + 45, sy + 4);
    });
}

function renderMarchArrows(ctx) {
    const dashOffset = (Date.now() / 20) % 40;
    window.activeActions.forEach(action => {
        if (action.targetPos) {
            const startX = 0 + camera.x; // Player city at 0,0
            const startY = 0 + camera.y;
            const endX = action.targetPos.x + camera.x;
            const endY = action.targetPos.y + camera.y;

            ctx.save();
            ctx.setLineDash([10, 5]);
            ctx.lineDashOffset = -dashOffset;
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 3;
            ctx.shadowBlur = 10;
            ctx.shadowColor = '#facc15';
            
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.lineTo(endX, endY);
            ctx.stroke();
            
            // Draw Arrow Head
            const angle = Math.atan2(endY - startY, endX - startX);
            ctx.translate(endX, endY);
            ctx.rotate(angle);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(-15, -10);
            ctx.lineTo(-15, 10);
            ctx.fill();
            ctx.restore();
        }
    });
}

function renderMiniMapViewport() {
    const miniMap = document.querySelector('.w-24.h-24'); // Mini-map container
    if (!miniMap) return;

    // Remove existing viewport rect if any
    const oldRect = miniMap.querySelector('#minimap-viewport');
    if (oldRect) oldRect.remove();

    const rect = document.createElement('div');
    rect.id = 'minimap-viewport';
    rect.style.position = 'absolute';
    rect.style.border = '1px solid #facc15';
    rect.style.backgroundColor = 'rgba(250, 204, 21, 0.1)';
    rect.style.pointerEvents = 'none';

    // Map world coordinates to mini-map relative pixels
    // Assume world size is 4000x4000 for this mock
    const worldSize = 4000;
    const miniMapSize = 96; // 24 * 4

    const viewWidth = (canvas.width / worldSize) * miniMapSize;
    const viewHeight = (canvas.height / worldSize) * miniMapSize;
    const viewX = ((-camera.x + worldSize/2) / worldSize) * miniMapSize - viewWidth/2;
    const viewY = ((-camera.y + worldSize/2) / worldSize) * miniMapSize - viewHeight/2;

    rect.style.width = `${viewWidth}px`;
    rect.style.height = `${viewHeight}px`;
    rect.style.left = `${viewX}px`;
    rect.style.top = `${viewY}px`;

    miniMap.appendChild(rect);
}

// Mini-map Interaction
document.addEventListener('DOMContentLoaded', () => {
    const miniMap = document.querySelector('.w-24.h-24');
    if (miniMap) {
        miniMap.style.pointerEvents = 'auto';
        miniMap.addEventListener('mousedown', (e) => {
            const rect = miniMap.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const clickY = e.clientY - rect.top;

            const worldSize = 4000;
            const miniMapSize = 96;

            const targetX = (clickX / miniMapSize) * worldSize - worldSize/2;
            const targetY = (clickY / miniMapSize) * worldSize - worldSize/2;

            camera.x = -targetX;
            camera.y = -targetY;
        });
    }
});

function renderResourceNodes(ctx) {
    activeResourceNodes.forEach(node => {
        // Hide node if in fog
        const gridX = Math.floor(node.coordinates.x / gridSize);
        const gridY = Math.floor(node.coordinates.y / gridSize);
        if (!window.exploredTiles.has(`${gridX},${gridY}`)) return;

        const sx = node.coordinates.x + camera.x;
        const sy = node.coordinates.y + camera.y;
        
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.rect(sx - 20, sy - 20, 40, 40);
        ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.stroke();
        
        ctx.fillStyle = '#fbbf24';
        ctx.font = '9px Outfit';
        ctx.fillText(node.type.replace('_', ' '), sx, sy - 25);
    });
}

function renderPlacementGhost(ctx) {
    const gx = Math.floor((window.ghostPos.x + camera.x) / GRID_SIZE) * GRID_SIZE;
    const gy = Math.floor((window.ghostPos.y + camera.y) / GRID_SIZE) * GRID_SIZE;
    
    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = '#facc15';
    ctx.fillRect(gx, gy, GRID_SIZE, GRID_SIZE);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(gx, gy, GRID_SIZE, GRID_SIZE);
    ctx.restore();
}

// 5. INTERACTION & HUD LOGIC
canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    window.hideContextMenu();

    // Check for target selection
    let clickedTarget = null;
    
    overworldCities.forEach(city => {
        if (Math.hypot(x - (city.x + camera.x), y - (city.y + camera.y)) < 40) {
            clickedTarget = { type: 'CITY', data: city };
        }
    });

    if (!clickedTarget) {
        activeResourceNodes.forEach(node => {
            if (Math.hypot(x - (node.coordinates.x + camera.x), y - (node.coordinates.y + camera.y)) < 30) {
                clickedTarget = { type: 'RESOURCE', data: node };
            }
        });
    }

    if (clickedTarget) {
        showContextMenuForTarget(e.clientX, e.clientY, clickedTarget);
    } else {
        // Check for unexplored ground
        const worldX = x - camera.x;
        const worldY = y - camera.y;
        const gridX = Math.floor(worldX / gridSize);
        const gridY = Math.floor(worldY / gridSize);

        if (!window.exploredTiles.has(`${gridX},${gridY}`)) {
            showContextMenuForTarget(e.clientX, e.clientY, { 
                type: 'FOG', 
                data: { x: worldX, y: worldY, gridX, gridY } 
            });
        }
    }
});

function showContextMenuForTarget(x, y, target) {
    const menu = document.getElementById('contextual-menu');
    const header = document.getElementById('context-header');
    const actionsContainer = document.getElementById('context-actions');
    
    let title = '';
    let actions = [];

    if (target.type === 'CITY') {
        title = target.data.userId;
        actions = [
            { icon: '👁️', label: 'Inspect Profile', cb: () => console.log('Inspect', target.data.userId) },
            { icon: '⚔️', label: 'Rally Attack', cb: () => {
                const actionId = window.addHUDAction(`MARCHING TO ${target.data.userId}`, 120);
                // Set target for arrow rendering
                const action = window.activeActions.find(a => a.id === actionId);
                if (action) action.targetPos = { x: target.data.x, y: target.data.y };
            }},
            { icon: '✉️', label: 'Send Message', cb: () => console.log('Message', target.data.userId) }
        ];
    } else if (target.type === 'RESOURCE') {
        title = target.data.type.replace('_', ' ');
        actions = [
            { icon: '⛏️', label: 'Gather Resources', cb: () => window.addHUDAction(`GATHERING ${target.data.type}`, 45) }
        ];
    } else if (target.type === 'FOG') {
        title = 'Uncharted Region';
        actions = [
            { icon: '🛰️', label: 'Launch Scout', cb: () => {
                window.scoutLocation(target.data.x, target.data.y);
                window.hideContextMenu();
            }},
            { icon: '👑', label: 'Claim Territory', cb: () => console.log('Claiming...') }
        ];
    }

    header.innerText = title;
    actionsContainer.innerHTML = '';
    actions.forEach(a => {
        const btn = document.createElement('button');
        btn.className = 'action-btn';
        btn.innerHTML = `<span>${a.icon}</span> ${a.label}`;
        btn.onclick = () => { a.cb(); window.hideContextMenu(); };
        actionsContainer.appendChild(btn);
    });

    menu.style.left = `${x}px`;
    menu.style.top = `${y}px`;
    menu.classList.remove('hidden');
}

window.hideContextMenu = () => {
    document.getElementById('contextual-menu').classList.add('hidden');
};

// HUD FUNCTIONS
window.startPlacement = (type) => {
    window.isPlacementMode = true;
    window.placementType = type;
    document.getElementById('build-panel').classList.remove('open');
    document.getElementById('placement-controls').classList.remove('hidden');
};

window.cancelPlacement = () => {
    window.isPlacementMode = false;
    window.placementType = null;
    document.getElementById('placement-controls').classList.add('hidden');
};

window.confirmPlacement = () => {
    if (!window.isPlacementMode) return;
    window.addHUDAction(`CONSTRUCTING ${window.placementType}`, 30);
    
    // Phase 3: Screen shake on placement
    if (window.triggerScreenShake) window.triggerScreenShake(8);
    
    window.cancelPlacement();
};

window.toggleMainCommandDrawer = () => {
    const bar = document.getElementById('main-action-bar');
    if (bar) bar.classList.toggle('hidden-bar');
};

window.startRecruitment = (type, duration) => {
    const costMap = { 'INFANTRY': 500, 'CAVALRY': 1200, 'ARCHERS': 800 };
    const cost = costMap[type];

    if (window.DominionState.resources.gold < cost) {
        window.triggerSystemTicker("INSUFFICIENT GOLD FOR RECRUITMENT!");
        return;
    }

    // 1. Emit to backend
    socket.emit('alliance_recruitment_start', { type, cost });
    
    console.log(`[Alliance] Recruitment mission requested: ${type}`);
};

// 1.4 ALLIANCE BACKEND LISTENERS
socket.on('recruitment_started_success', (data) => {
    // 2. Local Update on Success
    window.DominionState.resources.gold = data.newGold;
    window.updateResourceHUD('GOLD', data.newGold);
    
    // Add HUD Action (Visual feedback)
    window.addHUDAction(`RECRUITING ${data.type}`, 30);
    window.triggerSystemTicker(`[Alliance] Recruitment mission started: ${data.type}`);
    window.saveGameState();
    
    // Close panel
    window.toggleAlliancePanel();
});

socket.on('alliance_notification', (data) => {
    window.triggerSystemTicker(data.message);
    if (window.currentAllianceTab === 'war') {
        window.switchAllianceTab('war');
    }
});

socket.on('vault_updated', (data) => {
    if (window.currentAllianceTab === 'vault') {
        window.renderAllianceVault(data.storedResources);
    }
    window.triggerSystemTicker(`[Vault] ${data.lastTransaction.username} deposited ${data.lastTransaction.amount} ${data.lastTransaction.resource}`);
});

socket.on('error_notification', (data) => {
    window.triggerSystemTicker(`[Error] ${data.message}`);
});

window.sendHUDChat = (msg) => {
    // Inject into ticker loop
    const ticker = document.getElementById('system-ticker');
    if (ticker) {
        ticker.innerText = `[Alliance] You: ${msg}`;
        // In a real socket implementation, this would emit to others
    }
};

window.showMaintenance = (feature) => {
    alert(`[DOMINION APEX] ${feature} interface is initializing...`);
};

// SYSTEM TICKER & ALIVE LOGIC
function startSystemTicker() {
    const messages = [
        "[System] XLorelieX has executed a double reward mission.",
        "[Alliance] Iron_Fist: Need backup at S:210, X:244, Y:552!",
        "[World] Lord_Vortex has upgraded Capital to Level 31.",
        "[Event] Imperial Tournament starts in 02:45:12."
    ];
    let idx = 0;
    setInterval(() => {
        const ticker = document.getElementById('system-ticker');
        if (ticker) {
            ticker.innerText = messages[idx];
            idx = (idx + 1) % messages.length;
        }
    }, 15000);
}

window.addHUDAction = (name, duration) => {
    const container = document.getElementById('action-drawer');
    const id = Date.now();
    const actionObj = { id, name, remaining: duration, total: duration, el: null, targetPos: null };

    const item = document.createElement('div');
    item.className = 'action-item';
    item.id = `action-${id}`;
    item.innerHTML = `
        <div class="task-name">${name}</div>
        <div class="timer" id="timer-${id}">${window.formatHUDTime(duration)}</div>
        <div class="progress-bg"><div class="progress-bar" id="bar-${id}" style="width: 100%"></div></div>
    `;
    container.appendChild(item);
    actionObj.el = item;
    window.activeActions.push(actionObj);
    return id; // Return ID for target assignment
};

window.updateHUDActions = () => {
    for (let i = window.activeActions.length - 1; i >= 0; i--) {
        const action = window.activeActions[i];
        action.remaining -= 1/60;
        if (action.remaining <= 0) {
            action.el.remove();
            window.activeActions.splice(i, 1);
            continue;
        }
        const timerEl = document.getElementById(`timer-${action.id}`);
        const barEl = document.getElementById(`bar-${action.id}`);
        if (timerEl) timerEl.innerText = window.formatHUDTime(action.remaining);
        if (barEl) barEl.style.width = `${(action.remaining / action.total) * 100}%`;
    }
};

window.formatHUDTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

function updateResourceHUD(type, amount) {
    const el = document.getElementById(`${type.toLowerCase()}-val`);
    if (el) el.innerText = formatResourceAmount(amount);
}
window.updateResourceHUD = updateResourceHUD;

function formatResourceAmount(amount) {
    if (amount >= 1000000) return (amount / 1000000).toFixed(1) + 'm';
    if (amount >= 1000) return (amount / 1000).toFixed(1) + 'k';
    return amount.toString();
}
window.formatResourceAmount = formatResourceAmount;


function drawTown() {
    // Render Town Ground
    ctx.fillStyle = '#1e293b'; // Cobblestone/Dark stone base
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw Town Grid
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.1)';
    ctx.lineWidth = 1;
    for (let x = (camera.x % 100); x < canvas.width; x += 100) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (let y = (camera.y % 100); y < canvas.height; y += 100) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }

    // Draw Town Buildings (Organized by District)
    const buildings = [
        // MILITARY DISTRICT (Upper)
        { name: 'Barracks', x: 200, y: 150, icon: '⚔️', type: 'MILITARY' },
        { name: 'Stable', x: 450, y: 150, icon: '🐎', type: 'MILITARY' },
        { name: 'Archery Range', x: 700, y: 150, icon: '🏹', type: 'MILITARY' },
        { name: 'Church', x: 950, y: 150, icon: '⛪', type: 'MILITARY' },
        { name: 'Jail', x: 1200, y: 150, icon: '⛓️', type: 'MILITARY' },

        // ECONOMIC DISTRICT (Lower)
        { name: 'Logging Camp', x: 200, y: 500, icon: '🪵', type: 'ECONOMIC' },
        { name: 'Farm', x: 450, y: 500, icon: '🌾', type: 'ECONOMIC' },
        { name: 'Mine', x: 700, y: 500, icon: '⛏️', type: 'ECONOMIC' },
        { name: 'Market', x: 950, y: 500, icon: '🏪', type: 'ECONOMIC' },
        { name: 'Embassy', x: 1200, y: 500, icon: '🏛️', type: 'ECONOMIC' }
    ];

    buildings.forEach(b => {
        const bx = b.x + camera.x;
        const by = b.y + camera.y;
        
        // Glow effect based on type
        ctx.shadowBlur = 20;
        ctx.shadowColor = b.type === 'MILITARY' ? '#ef4444' : '#facc15';
        
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(bx - 50, by - 50, 100, 100, 15);
        ctx.fill();
        ctx.strokeStyle = b.type === 'MILITARY' ? '#ef4444' : '#facc15';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        ctx.shadowBlur = 0;
        ctx.font = '45px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(b.icon, bx, by + 15);
        
        ctx.font = '10px Outfit';
        ctx.fillStyle = b.type === 'MILITARY' ? '#f87171' : '#facc15';
        ctx.fillText(b.name.toUpperCase(), bx, by + 65);
    });
}

window.handleChatKey = (e) => {
    if (e.key === 'Enter' || e.keyCode === 13) {
        window.triggerChatSend();
    }
};

window.triggerChatSend = () => {
    const input = document.getElementById('chat-input');
    if (!input) return;
    const msg = input.value.trim();
    if (msg) {
        window.sendChatMessage(msg);
        input.value = '';
        input.focus();
    }
};

window.sendChatMessage = (msg) => {
    // 1. Emit to backend instead of local append
    socket.emit('send_global_msg', { message: msg });
    
    console.log(`[CHAT] Global message emitted: ${msg}`);
};

// 1.2 BACKEND EVENT LISTENERS (Real-Time Sync)
socket.on('exploration_sync', (data) => {
    console.log(`[Exploration] Synced ${data.exploredTiles.length} tiles from server.`);
    data.exploredTiles.forEach(tile => window.exploredTiles.add(tile));
});

socket.on('chat_message', (msgData) => {
    const chatContainer = document.getElementById('chat-messages');
    if (!chatContainer) return;

    const isMe = msgData.username === (window.DominionState.commanderName || 'Commander');
    
    const msgEl = document.createElement('div');
    msgEl.className = 'flex flex-col gap-1 animate-slideInRight';
    msgEl.innerHTML = `
        <div class="flex items-center gap-2 mb-1">
            <div class="w-8 h-8 rounded-lg bg-[#facc15]/20 border border-[#facc15]/30 flex items-center justify-center text-[#facc15] shadow-inner">👑</div>
            <span class="text-[10px] font-black text-white/40 uppercase">${msgData.username}</span>
            <span class="text-[8px] font-bold text-white/20 ml-auto">Just now</span>
        </div>
        <div class="bg-white/5 border border-white/10 p-4 rounded-2xl rounded-tl-none">
            <p class="text-xs text-white/80 leading-relaxed"><span class="text-[#facc15] font-black">[Chat]</span> ${msgData.message}</p>
        </div>
    `;

    chatContainer.appendChild(msgEl);
    chatContainer.scrollTop = chatContainer.scrollHeight;

    // Visual flair on ticker
    const ticker = document.getElementById('system-ticker');
    if (ticker) {
        ticker.innerHTML = `[Chat] <span class="text-[#facc15]">${msgData.username}</span>: ${msgData.message}`;
    }
});

socket.on('new_direct_message', (data) => {
    const dmContainer = document.getElementById('dm-messages');
    if (!dmContainer) return;

    const msgEl = document.createElement('div');
    msgEl.className = 'flex items-start gap-3 animate-slideInLeft';
    msgEl.innerHTML = `
        <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=${data.fromUsername}" class="w-10 h-10 rounded-lg bg-black/40 border border-[#facc15]/30">
        <div class="flex flex-col gap-1 max-w-[70%]">
            <span class="text-[8px] font-black text-white/40 uppercase">${data.fromUsername}</span>
            <div class="bg-black/60 border border-[#facc15]/30 p-3 rounded-2xl rounded-tl-none">
                <p class="text-xs text-white">${data.message}</p>
            </div>
        </div>
    `;

    dmContainer.appendChild(msgEl);
    dmContainer.scrollTop = dmContainer.scrollHeight;
    
    // Notification ping
    window.triggerSystemTicker(`[DM] New message from ${data.fromUsername}`);
});
window.handleDMKey = (e) => {
    if (e.key === 'Enter' || e.keyCode === 13) {
        window.triggerDMSend();
    }
};

window.triggerDMSend = () => {
    const input = document.getElementById('dm-input');
    if (!input) return;
    const msg = input.value.trim();
    if (msg) {
        window.sendPrivateMessage(msg);
        input.value = '';
        input.focus();
    }
};

window.sendPrivateMessage = (msg) => {
    // 1. Emit to backend
    // In a real scenario, we'd have the target userId selected in the UI
    const targetUserId = '65e1234567890abcdef12345'; // Example target
    socket.emit('send_direct_message', { 
        recipientId: targetUserId, 
        message: msg 
    });

    // 2. Optimistic local append (Sent Bubble)
    const dmContainer = document.getElementById('dm-messages');
    if (!dmContainer) return;

    const msgEl = document.createElement('div');
    msgEl.className = 'flex items-start gap-3 flex-row-reverse animate-slideInRight';
    msgEl.innerHTML = `
        <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Dominion" class="w-10 h-10 rounded-lg bg-black/40 border border-blue-400/30">
        <div class="flex flex-col gap-1 max-w-[70%] items-end">
            <span class="text-[8px] font-black text-white/40 uppercase">You</span>
            <div class="bg-blue-600/20 border border-blue-400/30 p-3 rounded-2xl rounded-tr-none">
                <p class="text-xs text-white">${msg}</p>
            </div>
        </div>
    `;

    dmContainer.appendChild(msgEl);
    dmContainer.scrollTop = dmContainer.scrollHeight;

    console.log(`[DM] Private message sent: ${msg}`);
};

window.switchSocialTab = (tab) => {
    const tabs = ['friend', 'recent', 'group', 'add', 'blocked'];
    tabs.forEach(t => {
        const btn = document.getElementById(`social-tab-${t}`);
        if (btn) {
            if (t === tab) {
                btn.classList.add('bg-[#facc15]', 'text-[#0f172a]', 'shadow-[0_0_20px_rgba(250,204,21,0.3)]');
                btn.classList.remove('bg-[#1e293b]', 'text-white/40');
            } else {
                btn.classList.remove('bg-[#facc15]', 'text-[#0f172a]', 'shadow-[0_0_20px_rgba(250,204,21,0.3)]');
                btn.classList.add('bg-[#1e293b]', 'text-white/40');
            }
        }
    });

    const middlePane = document.getElementById('social-middle-pane');
    const rightPane = document.getElementById('social-right-pane');
    if (!middlePane || !rightPane) return;

    // Hardened Sync: Refresh data from backend on tab switch
    if (tab === 'friend') {
        window.refreshSocialNexus();
    }
    if (!middlePane || !rightPane) return;
    
    // Dim the chat window when not in friend view
    if (tab === 'friend') {
        rightPane.classList.remove('opacity-40', 'pointer-events-none');
    } else {
        rightPane.classList.add('opacity-40', 'pointer-events-none');
    }

    if (tab === 'recent') {
        middlePane.innerHTML = `
            <div class="p-4 border-b border-white/5 bg-[#0f172a]/40">
                <span class="text-xs font-black text-[#facc15] uppercase tracking-widest">Recent Intelligence</span>
            </div>
            <div class="flex-1 p-2 space-y-2 overflow-y-auto custom-scrollbar">
                <div class="p-4 bg-white/5 border border-white/10 rounded-2xl flex items-center gap-3 hover:bg-white/10 transition-all cursor-pointer">
                    <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Market" class="w-12 h-12 rounded-lg bg-black/40 border border-white/10">
                    <div class="flex flex-col">
                        <span class="text-xs font-black text-white uppercase">Merchant_Jiro</span>
                        <span class="text-[8px] text-green-400 font-bold mt-1 uppercase">Transmission: 2m ago</span>
                    </div>
                </div>
            </div>
        `;
    } else if (tab === 'group') {
        middlePane.innerHTML = `
            <div class="p-4 border-b border-white/5 bg-[#0f172a]/40">
                <span class="text-xs font-black text-[#facc15] uppercase tracking-widest">Imperial Squads</span>
            </div>
            <div class="flex-1 p-2 space-y-2 overflow-y-auto custom-scrollbar">
                <div class="p-4 bg-blue-500/10 border border-blue-400/30 rounded-2xl flex items-center gap-3 hover:bg-blue-500/20 transition-all cursor-pointer">
                    <div class="w-12 h-12 rounded-lg bg-black/40 border border-blue-400/30 flex items-center justify-center text-xl shadow-inner">🛡️</div>
                    <div class="flex flex-col">
                        <span class="text-xs font-black text-white uppercase">Border Watch [BW]</span>
                        <span class="text-[8px] text-blue-400 font-bold mt-1 uppercase">12 Commanders Active</span>
                    </div>
                </div>
            </div>
        `;
    } else if (tab === 'add') {
        middlePane.innerHTML = `
            <div class="p-4 border-b border-white/5 bg-[#0f172a]/40">
                <span class="text-xs font-black text-[#facc15] uppercase tracking-widest">Recruit Commanders</span>
            </div>
            <div class="flex-1 p-6 space-y-6">
                <div class="space-y-2">
                    <span class="text-[8px] font-black text-white/40 uppercase tracking-widest">Imperial Search Engine</span>
                    <div class="bg-black/60 p-4 rounded-2xl border border-[#facc15]/30 shadow-inner flex gap-3">
                        <input type="text" placeholder="Commander ID (#0000)..." class="flex-1 bg-transparent text-xs text-white placeholder-white/20 focus:outline-none">
                        <button class="text-[#facc15]">🔍</button>
                    </div>
                </div>
                <button class="w-full bg-[#facc15] text-[#0f172a] py-4 rounded-xl font-black uppercase text-[10px] tracking-[0.2em] shadow-2xl hover:scale-[1.02] active:scale-95 transition-all">Execute Search</button>
                <div class="pt-6 border-t border-white/5">
                    <span class="text-[8px] font-black text-white/40 uppercase tracking-widest">Elite Suggestions</span>
                    <div class="mt-4 space-y-3">
                        <div class="p-4 bg-white/5 rounded-2xl flex items-center justify-between border border-white/5 hover:border-[#facc15]/30 transition-all group">
                            <div class="flex items-center gap-3">
                                <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Titan" class="w-10 h-10 rounded-lg bg-black/40">
                                <span class="text-xs font-black text-white uppercase group-hover:text-[#facc15]">Titan_Slayer</span>
                            </div>
                            <button class="bg-[#facc15]/20 text-[#facc15] px-4 py-2 rounded-lg text-[8px] font-black uppercase border border-[#facc15]/30 hover:bg-[#facc15] hover:text-[#0f172a] transition-all">Add</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    } else if (tab === 'blocked') {
        middlePane.innerHTML = `
            <div class="p-4 border-b border-white/5 bg-[#0f172a]/40">
                <span class="text-xs font-black text-rose-400 uppercase tracking-widest">Blacklist Nexus</span>
            </div>
            <div class="flex-1 p-2 space-y-2 overflow-y-auto custom-scrollbar">
                <div class="p-4 bg-rose-500/10 border border-rose-400/30 rounded-2xl flex items-center justify-between opacity-80 hover:opacity-100 transition-all">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-lg bg-black/40 border border-rose-400/30 flex items-center justify-center text-rose-400 text-xl shadow-inner">🚫</div>
                        <span class="text-xs font-black text-white/60 uppercase">Toxic_Raider</span>
                    </div>
                    <button class="bg-rose-600/20 text-rose-400 px-4 py-2 rounded-lg text-[8px] font-black uppercase border border-rose-400/30 hover:bg-rose-500 hover:text-white transition-all">Unblock</button>
                </div>
            </div>
        `;
    } else if (tab === 'friend') {
        middlePane.innerHTML = `
            <div class="p-4 border-b border-white/5 bg-[#0f172a]/40">
                <span class="text-xs font-black text-[#facc15] uppercase tracking-widest">My Friends: 3/100</span>
            </div>
            <div class="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-2">
                <div class="p-4 bg-[#facc15]/10 border border-[#facc15]/30 rounded-2xl flex items-center gap-3 cursor-pointer hover:bg-[#facc15]/20 transition-all group">
                    <div class="relative">
                        <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Sam" class="w-12 h-12 rounded-lg bg-black/40 border border-[#facc15]/30">
                        <span class="absolute bottom-0 left-0 right-0 bg-green-500 text-[8px] text-white font-black text-center rounded-b-lg">Online</span>
                    </div>
                    <div class="flex flex-col">
                        <span class="text-xs font-black text-white uppercase group-hover:text-[#facc15]">SamxLev</span>
                        <span class="text-[8px] text-white/40 font-bold uppercase mt-1">S210 | Lv. 50</span>
                    </div>
                </div>
                <div class="p-4 bg-white/5 border border-white/5 rounded-2xl flex items-center gap-3 cursor-pointer hover:bg-white/10 transition-all opacity-80">
                    <div class="relative grayscale">
                        <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Shadow" class="w-12 h-12 rounded-lg bg-black/40 border border-white/10">
                        <span class="absolute bottom-0 left-0 right-0 bg-white/20 text-[8px] text-white/60 font-black text-center rounded-b-lg">Offline</span>
                    </div>
                    <div class="flex flex-col">
                        <span class="text-xs font-black text-white/60 uppercase">ShadowKing</span>
                        <span class="text-[8px] text-white/20 font-bold uppercase mt-1">S210 | Lv. 50</span>
                    </div>
                </div>
                <div class="p-4 bg-[#facc15]/5 border border-[#facc15]/10 rounded-2xl flex items-center gap-3 cursor-pointer hover:bg-[#facc15]/10 transition-all group">
                    <div class="relative">
                        <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Astra" class="w-12 h-12 rounded-lg bg-black/40 border border-[#facc15]/20">
                        <span class="absolute bottom-0 left-0 right-0 bg-green-500 text-[8px] text-white font-black text-center rounded-b-lg">Online</span>
                    </div>
                    <div class="flex flex-col">
                        <span class="text-xs font-black text-white uppercase group-hover:text-[#facc15]">AstraValkyrie</span>
                        <span class="text-[8px] text-white/40 font-bold uppercase mt-1">S210 | Lv. 48</span>
                    </div>
                </div>
            </div>
        `;
    }
};

window.toggleViewMode = () => {
    const btn = document.getElementById('view-toggle-btn');
    const icon = document.getElementById('view-toggle-icon');
    
    if (window.viewMode === 'WORLD') {
        window.viewMode = 'TOWN';
        icon.innerText = '🗺️';
        camera.x = 0;
        camera.y = 0;
        window.triggerScreenShake(5);
    } else {
        window.viewMode = 'WORLD';
        icon.innerText = '🏰';
        window.triggerScreenShake(5);
        // Cleanly close all panels when exiting TOWN view
        if (window.closeAllPanels) {
            window.closeAllPanels();
        }
    }
    
    updateBuildBtnVisibility();
    console.log(`[VIEW] Switched to ${window.viewMode} mode.`);
};

function updateBuildBtnVisibility() {
    const hammerBtn = document.getElementById('hammer-build-btn');
    if (hammerBtn) {
        if (window.viewMode === 'TOWN') {
            hammerBtn.classList.remove('hidden');
        } else {
            hammerBtn.classList.add('hidden');
        }
    }
}
window.updateBuildBtnVisibility = updateBuildBtnVisibility;

document.addEventListener('mousemove', (e) => {
    if (window.isPlacementMode) {
        const rect = canvas.getBoundingClientRect();
        window.ghostPos.x = e.clientX - rect.left - camera.x;
        window.ghostPos.y = e.clientY - rect.top - camera.y;
    }
});

window.switchGlobalChatTab = (tab) => {
    const tabs = ['world', 'kingdom', 'alliance', 'chat', 'system'];
    tabs.forEach(t => {
        const btn = document.getElementById(`global-tab-${t}`);
        if (btn) {
            if (t === tab) {
                btn.classList.add('bg-[#facc15]', 'text-[#0f172a]', 'shadow-2xl');
                btn.classList.remove('bg-[#1e293b]', 'text-white/40');
            } else {
                btn.classList.remove('bg-[#facc15]', 'text-[#0f172a]', 'shadow-2xl');
                btn.classList.add('bg-[#1e293b]', 'text-white/40');
            }
        }
    });

    const chatContainer = document.getElementById('chat-messages');
    if (!chatContainer) return;

    if (tab === 'world') {
        chatContainer.innerHTML = `
            <div class="flex flex-col gap-1">
                <div class="flex items-center gap-2 mb-1">
                    <div class="w-8 h-8 rounded-lg bg-rose-500/20 border border-rose-400/30 flex items-center justify-center text-rose-400 shadow-inner">🏆</div>
                    <span class="text-[10px] font-black text-white/40 uppercase">Global_Commander [S105]</span>
                </div>
                <div class="bg-white/5 border border-white/10 p-4 rounded-2xl rounded-tl-none">
                    <p class="text-xs text-white/80 leading-relaxed"><span class="text-rose-400 font-black">[Global]</span> Any players from S105 here? We are looking for active raiders.</p>
                </div>
            </div>
        `;
    } else if (tab === 'kingdom') {
        chatContainer.innerHTML = `
            <div class="flex flex-col gap-1 opacity-60">
                <div class="flex items-center gap-2 mb-1">
                    <div class="w-8 h-8 rounded-lg bg-green-500/20 border border-green-400/30 flex items-center justify-center text-green-400 shadow-inner">🌍</div>
                    <span class="text-[10px] font-black text-white/40 uppercase">Kingdom Intelligence</span>
                </div>
                <div class="bg-white/5 border border-white/10 p-4 rounded-2xl rounded-tl-none">
                    <p class="text-xs text-white/80 leading-relaxed"><span class="text-green-400 font-black">[Kingdom]</span> Kingdom #210 borders are stable. No incursions detected.</p>
                </div>
            </div>
        `;
    } else if (tab === 'alliance') {
        chatContainer.innerHTML = `
            <div class="flex flex-col gap-1">
                <div class="flex items-center gap-2 mb-1">
                    <div class="w-8 h-8 rounded-lg bg-[#facc15]/20 border border-[#facc15]/30 flex items-center justify-center text-[#facc15] shadow-inner">🛡️</div>
                    <span class="text-[10px] font-black text-white/40 uppercase">Alliance_Officer</span>
                </div>
                <div class="bg-white/5 border border-white/10 p-4 rounded-2xl rounded-tl-none">
                    <p class="text-xs text-white/80 leading-relaxed"><span class="text-blue-400 font-black">[Alliance]</span> New tithe collected. Vault capacity increased by 5,000 Iron.</p>
                </div>
            </div>
        `;
    } else if (tab === 'system') {
        chatContainer.innerHTML = `
            <div class="flex flex-col gap-1">
                <div class="flex items-center gap-2 mb-1">
                    <div class="w-8 h-8 rounded-lg bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-400 shadow-inner">⚙️</div>
                    <span class="text-[10px] font-black text-white/40 uppercase">Imperial Nexus</span>
                </div>
                <div class="bg-white/5 border border-white/10 p-4 rounded-2xl rounded-tl-none">
                    <p class="text-xs text-white/80 leading-relaxed"><span class="text-[#facc15] font-black">[System]</span> Daily maintenance complete. Resource tick efficiency +5%.</p>
                </div>
            </div>
        `;
    } else {
        // Restore default chat view (simulated)
        location.reload();
    }
};

window.shareTacticalLocation = () => {
    const input = document.getElementById('chat-input');
    if (input) {
        const x = Math.floor(Math.random() * 500);
        const y = Math.floor(Math.random() * 500);
        input.value += ` [Coord: X${x} Y${y}] `;
        input.focus();
    }
};

window.injectImperialEmoji = () => {
    const emojis = ['⚔️', '🛡️', '👑', '🏰', '🔥', '💎'];
    const emoji = emojis[Math.floor(Math.random() * emojis.length)];
    const input = document.getElementById('chat-input');
    if (input) {
        input.value += ` ${emoji} `;
        input.focus();
    }
};

window.openImperialPanel = (type) => {
    const modal = document.getElementById('imperial-modal');
    const title = document.getElementById('modal-title');
    const content = document.getElementById('modal-content');
    if (!modal || !title || !content) return;

    modal.classList.remove('hidden');
    content.innerHTML = ''; // Clear

    if (type === 'more') {
        title.innerText = 'Imperial System Nexus';
        content.innerHTML = `
            <div class="grid grid-cols-2 gap-6">
                <div class="p-6 bg-white/5 rounded-3xl border border-white/10 hover:border-[#facc15]/50 transition-all cursor-pointer">
                    <span class="text-xs font-black text-[#facc15] uppercase tracking-widest">Tactical Settings</span>
                    <p class="text-[10px] text-white/40 mt-2">Adjust resolution, HUD scale, and sensory feedback.</p>
                </div>
                <div class="p-6 bg-white/5 rounded-3xl border border-white/10 hover:border-[#facc15]/50 transition-all cursor-pointer">
                    <span class="text-xs font-black text-[#facc15] uppercase tracking-widest">Account Sync</span>
                    <p class="text-[10px] text-white/40 mt-2">Secure your Dominion ID via Imperial Cloud.</p>
                </div>
                <div class="p-6 bg-rose-500/10 rounded-3xl border border-rose-500/30 hover:bg-rose-500/20 transition-all cursor-pointer col-span-2 text-center">
                    <span class="text-xs font-black text-rose-400 uppercase tracking-widest">Decommission Unit (Log Out)</span>
                </div>
            </div>
        `;
    } else if (type === 'items') {
        title.innerText = 'Imperial Vault: Inventory';
        content.innerHTML = `
            <div class="grid grid-cols-4 gap-4">
                <div class="aspect-square bg-black/40 rounded-2xl border-2 border-[#facc15]/30 p-2 flex flex-col items-center justify-center gap-2 hover:border-[#facc15] transition-all cursor-pointer relative group">
                    <span class="text-3xl">🚀</span>
                    <span class="text-[8px] font-black text-white/60 uppercase">8h Speedup</span>
                    <span class="absolute top-1 right-2 text-[#facc15] text-[10px] font-black">x12</span>
                </div>
                <div class="aspect-square bg-black/40 rounded-2xl border-2 border-blue-400/30 p-2 flex flex-col items-center justify-center gap-2 hover:border-blue-400 transition-all cursor-pointer relative group">
                    <span class="text-3xl">🛡️</span>
                    <span class="text-[8px] font-black text-white/60 uppercase">24h Shield</span>
                    <span class="absolute top-1 right-2 text-blue-400 text-[10px] font-black">x2</span>
                </div>
                <div class="aspect-square bg-black/40 rounded-2xl border-2 border-green-400/30 p-2 flex flex-col items-center justify-center gap-2 hover:border-green-400 transition-all cursor-pointer relative group">
                    <span class="text-3xl">🍞</span>
                    <span class="text-[8px] font-black text-white/60 uppercase">500k Food</span>
                    <span class="absolute top-1 right-2 text-green-400 text-[10px] font-black">x5</span>
                </div>
            </div>
        `;
    } else if (type === 'quest') {
        title.innerText = 'Dominion Objectives';
        content.innerHTML = `
            <div class="space-y-4">
                <div class="p-6 bg-[#facc15]/10 border-l-4 border-[#facc15] rounded-r-3xl flex justify-between items-center">
                    <div>
                        <span class="text-[8px] font-black text-[#facc15] uppercase tracking-widest">Active Objective</span>
                        <h4 class="text-lg font-black text-white uppercase mt-1">Foundations of Empire</h4>
                        <p class="text-xs text-white/40 mt-1">Upgrade 3 Resource Nodes to Lv. 10 (2/3)</p>
                    </div>
                    <button class="bg-[#facc15] text-[#0f172a] px-6 py-2 rounded-xl font-black uppercase text-[10px]">Claim</button>
                </div>
                <div class="p-6 bg-white/5 border-l-4 border-white/20 rounded-r-3xl opacity-60">
                    <span class="text-[8px] font-black text-white/20 uppercase tracking-widest">Locked Objective</span>
                    <h4 class="text-lg font-black text-white/60 uppercase mt-1">March of the Legion</h4>
                    <p class="text-xs text-white/20 mt-1">Train 1,000 Imperial Guardians</p>
                </div>
            </div>
        `;
    } else if (type === 'mail') {
        title.innerText = 'Imperial Communications';
        content.innerHTML = `
            <div class="space-y-2">
                <div class="p-4 bg-white/5 border border-white/10 rounded-2xl flex items-center gap-4 hover:bg-white/10 transition-all cursor-pointer border-l-4 border-l-blue-400">
                    <div class="text-2xl">📜</div>
                    <div class="flex-1">
                        <div class="flex justify-between items-center">
                            <span class="text-xs font-black text-white uppercase">Imperial Decree: Season 2</span>
                            <span class="text-[8px] text-white/20">2h ago</span>
                        </div>
                        <p class="text-[10px] text-white/40 mt-1 truncate">Commander, the new season of Dominion Apex has begun. Prepare your forces...</p>
                    </div>
                </div>
                <div class="p-4 bg-white/5 border border-white/10 rounded-2xl flex items-center gap-4 hover:bg-white/10 transition-all cursor-pointer opacity-60">
                    <div class="text-2xl">⚔️</div>
                    <div class="flex-1">
                        <div class="flex justify-between items-center">
                            <span class="text-xs font-black text-white uppercase">Battle Report: Victory</span>
                            <span class="text-[8px] text-white/20">1d ago</span>
                        </div>
                        <p class="text-[10px] text-white/40 mt-1 truncate">Your scout successfully returned from the Uncharted Region...</p>
                    </div>
                </div>
            </div>
        `;
    } else if (type === 'heroes') {
        title.innerText = 'Imperial Hero Council';
        content.innerHTML = `
            <div class="grid grid-cols-3 gap-6">
                <div class="bg-black/60 rounded-[32px] border-2 border-[#facc15]/30 overflow-hidden group hover:border-[#facc15] transition-all cursor-pointer">
                    <div class="h-48 bg-gradient-to-t from-black to-transparent relative">
                        <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Ares" class="w-full h-full object-cover">
                        <div class="absolute bottom-4 left-4">
                            <span class="bg-[#facc15] text-[#0f172a] px-3 py-1 rounded-lg text-[10px] font-black uppercase">General</span>
                            <h4 class="text-white font-black uppercase mt-1">Ares Prime</h4>
                        </div>
                    </div>
                    <div class="p-4 bg-[#0f172a]/60">
                        <div class="flex justify-between text-[8px] font-black uppercase text-white/40 mb-2">
                            <span>Power: 124k</span>
                            <span>Level: 50</span>
                        </div>
                        <div class="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                            <div class="w-full h-full bg-[#facc15]"></div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
};

// 1.3 SOCIAL NEXUS BACKEND SYNC
window.activeFriends = [];

window.refreshSocialNexus = async () => {
    const userId = localStorage.getItem('userId') || '664366666666666666666666'; // Fallback to Dev
    try {
        const res = await fetch(`/api/friends/list/${userId}`);
        if (res.ok) {
            window.activeFriends = await res.json();
        } else {
            throw new Error('API response not ok');
        }
    } catch (err) {
        console.warn('[Social] Sync error, falling back to mock details:', err);
        // Using mock data fallback to ensure preview looks premium even if API has no records
        if (!window.activeFriends || window.activeFriends.length === 0) {
            window.activeFriends = [
                { id: 'f1', username: 'SamxLev', level: 50, status: 'ONLINE' },
                { id: 'f2', username: 'ShadowKing', level: 50, status: 'OFFLINE' },
                { id: 'f3', username: 'AstraValkyrie', level: 48, status: 'ONLINE' }
            ];
        }
    }
    window.renderFriendsList();
};

window.renderFriendsList = () => {
    const middlePane = document.getElementById('social-middle-pane');
    if (!middlePane) return;

    const listHtml = window.activeFriends.map(f => `
        <div class="p-4 ${f.status === 'ONLINE' ? 'bg-[#facc15]/10 border-[#facc15]/30' : 'bg-white/5 border-white/5 opacity-80'} border rounded-2xl flex items-center gap-3 cursor-pointer hover:bg-white/10 transition-all group" onclick="window.selectFriendChat('${f.id}')">
            <div class="relative ${f.status === 'OFFLINE' ? 'grayscale' : ''}">
                <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=${f.username}" class="w-12 h-12 rounded-lg bg-black/40 border border-white/10">
                <span class="absolute bottom-0 left-0 right-0 ${f.status === 'ONLINE' ? 'bg-green-500' : 'bg-white/20'} text-[8px] text-white font-black text-center rounded-b-lg">
                    ${f.status}
                </span>
            </div>
            <div class="flex flex-col">
                <span class="text-xs font-black text-white uppercase group-hover:text-[#facc15]">${f.username}</span>
                <span class="text-[8px] text-white/40 font-bold uppercase mt-1">S210 | Lv. ${f.level}</span>
            </div>
        </div>
    `).join('');

    middlePane.innerHTML = `
        <div class="p-4 border-b border-white/5 bg-[#0f172a]/40">
            <span class="text-xs font-black text-[#facc15] uppercase tracking-widest">My Friends: ${window.activeFriends.length}/100</span>
        </div>
        <div class="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-2">
            ${listHtml}
        </div>
    `;
};

window.selectFriendChat = (friendId) => {
    const friend = window.activeFriends.find(f => f.id === friendId);
    if (!friend) return;
    
    // In production, this would join a socket room: socket.emit('join_friend_chat', { roomId: friend.roomId });
    document.getElementById('social-right-pane').classList.remove('opacity-40', 'pointer-events-none');
    
    // Update Right Pane Header
    const header = document.querySelector('#social-right-pane .text-center span');
    if (header) header.innerText = `Chat with ${friend.username}`;
};

// Listen for status changes
socket.on('commander_status_update', (data) => {
    const friend = window.activeFriends.find(f => f.username === data.username);
    if (friend) {
        friend.status = data.status;
        window.renderFriendsList();
        window.triggerSystemTicker(`[Social] ${data.username} is now ${data.status}`);
    }
});

socket.on('friend_status_changed', (data) => {
    const friend = window.activeFriends.find(f => f.id === data.userId || f.username === data.username);
    if (friend) {
        friend.status = data.status;
        window.renderFriendsList();
    }
});
// 1.5 ALLIANCE HUB LOGIC (Drawer & Tabs)
window.currentAllianceTab = 'recruitment';

window.openImperialModule = (moduleId) => {
    const modules = [
        'directory-panel',
        'items-panel',
        'quests-panel',
        'alliance-panel',
        'mail-panel',
        'hero-panel'
    ];

    console.log(`[Imperial Hub] Activating module: ${moduleId}`);

    modules.forEach(id => {
        const panel = document.getElementById(id);
        if (panel) {
            if (id === moduleId) {
                panel.classList.remove('hidden');
            } else {
                panel.classList.add('hidden');
            }
        }
    });
};

window.toggleAlliancePanel = () => {
    const panel = document.getElementById('alliance-panel');
    if (panel && !panel.classList.contains('hidden')) {
        panel.classList.add('hidden');
    } else {
        window.openImperialModule('alliance-panel');
    }
};
window.closeAllPanels = () => {
    ['directory-panel', 'items-panel', 'quests-panel', 'alliance-panel', 'mail-panel', 'hero-panel']
        .forEach(id => document.getElementById(id)?.classList.add('hidden'));
    document.getElementById('build-panel')?.classList.remove('open');
};

// --- AETHER ENGINEERING SANCTUM BUILD LOGIC ---
window.BuildSectorStructures = [
    // ECONOMIC SECTOR
    {
        id: 'FARM',
        name: 'Grain Farm',
        icon: '🌾',
        sector: 'ECONOMIC',
        cost: 500,
        desc: 'Produces essential food reserves to feed and support advanced infantries.',
        locked: false
    },
    {
        id: 'LUMBER_MILL',
        name: 'Lumber Camp',
        icon: '🪓',
        sector: 'ECONOMIC',
        cost: 800,
        desc: 'Mines thick hardwood logs for heavy defensive structures and machinery.',
        locked: false
    },
    {
        id: 'MINE',
        name: 'Iron Mine',
        icon: '⛏️',
        sector: 'ECONOMIC',
        cost: 1200,
        desc: 'Extracts precious raw iron ore for armor smelting and cohort upgrades.',
        locked: false
    },
    {
        id: 'SOVEREIGN_BANK',
        name: 'Sovereign Bank',
        icon: '🏛️',
        sector: 'ECONOMIC',
        cost: 5000,
        desc: 'Generates imperial tax dividends directly into the treasury vaults.',
        locked: true,
        unlockText: 'Capital Level 5'
    },
    // MILITARY SECTOR
    {
        id: 'BARRACKS',
        name: 'Barracks',
        icon: '⚔️',
        sector: 'MILITARY',
        cost: 1500,
        desc: 'Trains basic footmen and standard skirmishers into combat-ready warriors.',
        locked: false
    },
    {
        id: 'ARCHERY_RANGE',
        name: 'Archery Range',
        icon: '🏹',
        sector: 'MILITARY',
        cost: 1800,
        desc: 'Assembles long-range archers and precision high-velocity snipers.',
        locked: false
    },
    {
        id: 'STABLE',
        name: 'Stable',
        icon: '🐎',
        sector: 'MILITARY',
        cost: 2500,
        desc: 'Breeds majestic light and armored chargers for high-speed battlefield sweeps.',
        locked: false
    },
    {
        id: 'AETHER_SANCTUM',
        name: 'Aether Sanctum',
        icon: '🔮',
        sector: 'MILITARY',
        cost: 6000,
        desc: 'Unlocks rare battle mages and deep dimensional space-bending commandos.',
        locked: true,
        unlockText: 'Capital Level 10'
    },
    // DEFENSIVE SECTOR
    {
        id: 'OUTPOST_TOWER',
        name: 'Outpost Tower',
        icon: '🗼',
        sector: 'DEFENSIVE',
        cost: 1000,
        desc: 'Erects defensive outpost guards to secure tactical territorial frontiers.',
        locked: false
    },
    {
        id: 'LASER_TURRET',
        name: 'Laser Turret',
        icon: '⚡',
        sector: 'DEFENSIVE',
        cost: 3000,
        desc: 'Fires focused thermal bolts at incoming rogue scout corps.',
        locked: false
    },
    {
        id: 'PLASMA_WALL',
        name: 'Plasma Wall',
        icon: '🛡️',
        sector: 'DEFENSIVE',
        cost: 5000,
        desc: 'Projects heavy, impenetrable magnetic force-shields covering boundaries.',
        locked: false
    },
    {
        id: 'CITADEL_NEXUS',
        name: 'Citadel Nexus',
        icon: '👑',
        sector: 'DEFENSIVE',
        cost: 12000,
        desc: 'Spawns an administrative sub-hub representing total regional sovereign might.',
        locked: true,
        unlockText: 'Capital Level 15'
    }
];

const sectorDetails = {
    'ECONOMIC': {
        title: 'Economic Sector',
        desc: 'Erect automated resource structures to optimize regional extraction and support the frontlines.'
    },
    'MILITARY': {
        title: 'Military Sector',
        desc: 'Establish advanced training academies and assembly camps to deploy high-tier imperial armies.'
    },
    'DEFENSIVE': {
        title: 'Tactical Defense',
        desc: 'Secure your settlement with plasma walls, outpost towers, and automated energy turrets.'
    }
};

window.toggleBuildPanel = () => {
    const panel = document.getElementById('build-panel');
    if (!panel) return;
    const isOpen = panel.classList.contains('open');
    window.closeAllPanels();
    if (!isOpen) {
        panel.classList.add('open');
        window.switchBuildCategory('ECONOMIC');
    } else {
        panel.classList.remove('open');
    }
};

window.switchBuildCategory = (category) => {
    // Update category title and description
    const titleEl = document.getElementById('build-category-title');
    const descEl = document.getElementById('build-category-desc');
    if (titleEl) titleEl.innerText = sectorDetails[category].title.toUpperCase();
    if (descEl) descEl.innerText = sectorDetails[category].desc;

    // Highlight tabs
    ['ECONOMIC', 'MILITARY', 'DEFENSIVE'].forEach(cat => {
        const tab = document.getElementById(`tab-build-${cat.toLowerCase()}`);
        if (tab) {
            if (cat === category) {
                tab.className = 'w-full py-3 rounded-2xl flex items-center gap-3 px-4 font-black uppercase text-[10px] tracking-wider transition-all select-none bg-[#facc15] text-[#0f172a] shadow-lg border border-[#facc15]';
            } else {
                tab.className = 'w-full py-3 rounded-2xl flex items-center gap-3 px-4 font-black uppercase text-[10px] tracking-wider transition-all select-none text-white/40 border border-white/5 hover:border-[#facc15]/40 hover:text-white bg-white/5';
            }
        }
    });

    // Position pointer
    const activeTab = document.getElementById(`tab-build-${category.toLowerCase()}`);
    const pointer = document.getElementById('tab-selector-pointer');
    if (activeTab && pointer) {
        const pointerHeight = pointer.offsetHeight || 32;
        pointer.style.top = `${activeTab.offsetTop + activeTab.offsetHeight / 2 - pointerHeight / 2}px`;
    }

    // Render cards
    const container = document.getElementById('build-cards-container');
    if (!container) return;
    container.innerHTML = '';

    const structures = window.BuildSectorStructures.filter(s => s.sector === category);
    structures.forEach((s, idx) => {
        const card = document.createElement('div');
        card.className = `build-card ${s.locked ? 'locked-card' : ''} group`;
        card.style.animationDelay = `${idx * 0.08}s`;

        if (s.locked) {
            card.innerHTML = `
                <div class="blueprint-viewport relative w-full h-32 bg-gradient-to-b from-slate-950 to-black rounded-2xl border-2 border-white/5 overflow-hidden flex items-center justify-center mb-2 grayscale opacity-40">
                    <div class="absolute inset-0 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px] opacity-5"></div>
                    <div class="iso-ground w-20 h-12 bg-[#1e293b] border border-white/10 rounded-xl transform rotateX-[60deg] rotateZ-[-45deg] flex items-center justify-center shadow-2xl relative"></div>
                    <div class="floating-icon absolute text-3xl transform -translate-y-2 filter drop-shadow-[0_10px_15px_rgba(255,255,255,0.1)]">
                        ${s.icon}
                    </div>
                    <div class="absolute top-2 right-2 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-md text-[8px] font-black text-rose-400 border border-rose-500/20">LOCKED</div>
                </div>
                <div class="flex flex-col flex-1">
                    <h4 class="text-sm font-black text-white/50 uppercase tracking-wide mt-1">${s.name}</h4>
                    <p class="text-[9px] text-white/30 mt-2 leading-relaxed flex-1">${s.desc}</p>
                    <div class="mt-2 bg-rose-500/10 border border-rose-500/20 py-1.5 px-2 rounded-xl text-center">
                        <span class="text-[8px] font-black text-rose-400 uppercase tracking-wider">Requires: ${s.unlockText}</span>
                    </div>
                </div>
                <div class="mt-3 pt-2.5 border-t border-white/5 flex items-center justify-between">
                    <span class="text-[9px] font-black text-white/30">COST: ${s.cost} <span class="opacity-30">💰</span></span>
                    <button class="px-5 py-2 rounded-xl bg-white/5 text-white/20 text-[9px] font-black uppercase tracking-widest cursor-not-allowed" disabled>Locked</button>
                </div>
            `;
        } else {
            card.innerHTML = `
                <div class="blueprint-viewport relative w-full h-32 bg-gradient-to-b from-slate-900 to-black rounded-2xl border-2 border-white/5 overflow-hidden flex items-center justify-center mb-2">
                    <!-- Grid overlay for tech look -->
                    <div class="absolute inset-0 bg-[radial-gradient(#facc15_1px,transparent_1px)] [background-size:16px_16px] opacity-10"></div>
                    
                    <!-- Isometric Ground Sheet -->
                    <div class="iso-ground w-20 h-12 bg-[#1e293b] border-2 border-[#facc15]/30 rounded-xl transform rotateX-[60deg] rotateZ-[-45deg] flex items-center justify-center shadow-[0_10px_30px_rgba(0,0,0,0.8)] relative group-hover:border-[#facc15] transition-all duration-300">
                        <!-- Inner glowing design -->
                        <div class="absolute inset-2 border border-[#facc15]/20 rounded-lg"></div>
                        <!-- Pulsing glowing ring -->
                        <div class="absolute inset-0 rounded-xl border border-cyan-400/30 animate-ping opacity-20"></div>
                    </div>
                    
                    <!-- Floating Building Icon -->
                    <div class="floating-icon absolute text-3xl transform -translate-y-2 hover:scale-110 transition-transform duration-300 filter drop-shadow-[0_10px_15px_rgba(250,204,21,0.4)] animate-float">
                        ${s.icon}
                    </div>
                    
                    <div class="absolute top-2 right-2 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-md text-[8px] font-black text-green-400 border border-green-500/20">READY</div>
                </div>
                <div class="flex flex-col flex-1">
                    <h4 class="text-sm font-black text-[#facc15] uppercase tracking-wide mt-1">${s.name}</h4>
                    <p class="text-[9px] text-white/60 mt-2 leading-relaxed flex-1">${s.desc}</p>
                    <div class="mt-2 bg-[#facc15]/5 border border-[#facc15]/10 py-1.5 px-2 rounded-xl text-center">
                        <span class="text-[8px] font-black text-[#facc15] uppercase tracking-wider">Deploy Available</span>
                    </div>
                </div>
                <div class="mt-3 pt-2.5 border-t border-white/5 flex items-center justify-between">
                    <span class="text-[9px] font-black text-white/60">COST: ${s.cost} <span class="text-[#facc15]">💰</span></span>
                    <button onclick="window.initiateConstruction('${s.id}', ${s.cost})" class="px-5 py-2 rounded-xl bg-gradient-to-r from-[#facc15] to-amber-500 hover:scale-105 text-[#0f172a] text-[9px] font-black uppercase tracking-widest transition-all shadow-[0_0_15px_rgba(250,204,21,0.2)]">Build</button>
                </div>
            `;
        }
        container.appendChild(card);
    });
};

window.initiateConstruction = (id, cost) => {
    if (window.DominionState.resources.gold < cost) {
        window.triggerSystemTicker("INSUFFICIENT GOLD FOR CONSTRUCTION!");
        return;
    }
    // Decrement gold locally immediately
    window.DominionState.resources.gold -= cost;
    window.updateResourceHUD('GOLD', window.DominionState.resources.gold);
    window.saveGameState();

    // Toggle off Build Panel and launch placement ghost mode
    document.getElementById('build-panel').classList.remove('open');
    window.startPlacement(id);
    window.triggerSystemTicker(`[Construct] Core systems locked. Standard placement ghost activated.`);
};
window.switchAllianceTab = (tab) => {
    window.currentAllianceTab = tab;
    console.log(`[Alliance] Switching to tab: ${tab}`);
    const content = document.getElementById('alliance-main-content'); 
    if (!content) return;
    
    // Update active button styles
    const tabsContainer = document.querySelector('#alliance-panel .overflow-x-auto');
    if (tabsContainer) {
        const buttons = tabsContainer.querySelectorAll('button');
        buttons.forEach(btn => {
            const onclickAttr = btn.getAttribute('onclick') || '';
            if (onclickAttr.includes(`'${tab}'`)) {
                btn.className = "px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest bg-[#facc15] text-[#0f172a] shadow-lg whitespace-nowrap";
            } else {
                btn.className = "px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest text-white/40 hover:text-white transition-all whitespace-nowrap";
            }
        });
    }

    // Render tab content
    if (tab === 'overview') {
        content.innerHTML = `
            <div class="flex flex-col gap-6">
                <div class="bg-black/40 border border-[#facc15]/30 rounded-3xl p-6 flex items-center gap-6">
                    <div class="w-24 h-24 rounded-2xl bg-[#3d2b1f] border-2 border-[#facc15] flex items-center justify-center text-5xl">🛡️</div>
                    <div class="flex-1">
                        <h3 class="text-xl font-black text-white uppercase tracking-widest">[KRAK] Kraken's Reach</h3>
                        <p class="text-xs text-white/60 mt-1 italic">"Rule the seas, conquer the shores. For the Empire!"</p>
                        <div class="flex gap-4 mt-3">
                            <span class="text-[10px] bg-[#facc15]/10 text-[#facc15] font-black px-3 py-1 rounded-full border border-[#facc15]/20">MIGHT: 1.2B</span>
                            <span class="text-[10px] bg-blue-500/10 text-blue-400 font-black px-3 py-1 rounded-full border border-blue-500/20">MEMBERS: 48/100</span>
                            <span class="text-[10px] bg-green-500/10 text-green-400 font-black px-3 py-1 rounded-full border border-green-500/20">RANK: #4</span>
                        </div>
                    </div>
                </div>
                
                <div class="grid grid-cols-2 gap-6">
                    <div class="bg-black/30 border border-white/5 rounded-3xl p-6">
                        <h4 class="text-xs font-black text-[#facc15] uppercase tracking-widest mb-4">Alliance Announcements</h4>
                        <p class="text-xs text-white/80 leading-relaxed font-serif">Attention Commanders! The rally against the Dread Citadel is scheduled for 20:00 UTC. Ensure your highest tier troops are healed and ready. Coordinate with Lord_Vortex for marching order.</p>
                    </div>
                    <div class="bg-black/30 border border-white/5 rounded-3xl p-6 flex flex-col justify-between">
                        <div>
                            <h4 class="text-xs font-black text-[#facc15] uppercase tracking-widest mb-4">Capital Territory</h4>
                            <div class="flex justify-between items-center text-xs">
                                <span class="text-white/60">HQ Coordinates:</span>
                                <span class="font-black text-white">S210 | X:240, Y:550</span>
                            </div>
                            <div class="flex justify-between items-center text-xs mt-2">
                                <span class="text-white/60">Control Radius:</span>
                                <span class="font-black text-white">12 Sectors</span>
                            </div>
                        </div>
                        <button onclick="window.switchAllianceTab('territory')" class="w-full bg-[#facc15] text-[#0f172a] font-black py-3 rounded-xl text-[10px] uppercase tracking-widest mt-4">View Territory</button>
                    </div>
                </div>
            </div>
        `;
    } else if (tab === 'roster') {
        content.innerHTML = `
            <div class="space-y-4">
                <div class="grid grid-cols-4 px-6 text-[10px] font-black text-white/20 uppercase tracking-[0.2em]">
                    <span>Player</span>
                    <span>Rank</span>
                    <span class="text-center">Last Online</span>
                    <span class="text-right">Power</span>
                </div>
                
                <!-- Player Card: Leader -->
                <div class="bg-[#facc15]/10 border-2 border-[#facc15]/40 rounded-3xl p-4 grid grid-cols-4 items-center shadow-inner group hover:bg-[#facc15]/15 transition-all">
                    <div class="flex items-center gap-3">
                        <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Vortex" class="w-10 h-10 rounded-xl bg-black/40 border border-[#facc15]/30">
                        <div class="flex flex-col">
                            <span class="text-xs font-black text-white uppercase tracking-widest">Lord_Vortex</span>
                            <span class="text-[8px] text-[#facc15] font-black mt-0.5">🛡️ LEADER</span>
                        </div>
                    </div>
                    <span class="text-xs font-black text-white/60 uppercase">Leader</span>
                    <span class="text-center text-[10px] text-green-400 font-black">ONLINE</span>
                    <span class="text-right text-sm font-black text-white">50.2M</span>
                </div>

                <!-- Player Card: Officer -->
                <div class="bg-black/20 border border-white/5 rounded-3xl p-4 grid grid-cols-4 items-center group hover:bg-black/30 transition-all">
                    <div class="flex items-center gap-3">
                        <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Kraken" class="w-10 h-10 rounded-xl bg-black/40 border border-white/10">
                        <div class="flex flex-col">
                            <span class="text-xs font-black text-white uppercase tracking-widest text-white/80">Kraken_King</span>
                            <span class="text-[8px] text-blue-400 font-black mt-0.5">💎 OFFICER</span>
                        </div>
                    </div>
                    <span class="text-xs font-black text-white/40 uppercase">Officer</span>
                    <span class="text-center text-[10px] text-white/60">1hr ago</span>
                    <span class="text-right text-sm font-black text-white/80">22.2M</span>
                </div>

                <!-- Player Card: Elite -->
                <div class="bg-black/20 border border-white/5 rounded-3xl p-4 grid grid-cols-4 items-center group hover:bg-black/30 transition-all">
                    <div class="flex items-center gap-3">
                        <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Astra" class="w-10 h-10 rounded-xl bg-black/40 border border-white/10">
                        <div class="flex flex-col">
                            <span class="text-xs font-black text-white uppercase tracking-widest text-white/80">AstraValkyrie</span>
                            <span class="text-[8px] text-purple-400 font-black mt-0.5">⚔️ ELITE</span>
                        </div>
                    </div>
                    <span class="text-xs font-black text-white/40 uppercase">Elite</span>
                    <span class="text-center text-[10px] text-green-400 font-black">ONLINE</span>
                    <span class="text-right text-sm font-black text-white/80">18.5M</span>
                </div>
            </div>
        `;
    } else if (tab === 'territory') {
        content.innerHTML = `
            <div class="grid grid-cols-3 gap-6">
                <div class="col-span-2 bg-black/30 border border-white/5 rounded-3xl p-6">
                    <h4 class="text-xs font-black text-[#facc15] uppercase tracking-widest mb-4">Territory Influence Nodes</h4>
                    <div class="space-y-3">
                        <div class="bg-black/40 border border-white/5 p-3 rounded-2xl flex justify-between items-center">
                            <div class="flex items-center gap-3">
                                <span class="text-2xl">🗼</span>
                                <div>
                                    <h5 class="text-xs font-black text-white uppercase">Outpost Alfa</h5>
                                    <span class="text-[8px] text-white/40">Coordinates: X:240, Y:550</span>
                                </div>
                            </div>
                            <span class="text-[10px] bg-green-500/10 text-green-400 font-black px-2 py-0.5 rounded-full border border-green-500/20">SECURE</span>
                        </div>
                        <div class="bg-black/40 border border-white/5 p-3 rounded-2xl flex justify-between items-center">
                            <div class="flex items-center gap-3">
                                <span class="text-2xl">🗼</span>
                                <div>
                                    <h5 class="text-xs font-black text-white uppercase">Outpost Beta</h5>
                                    <span class="text-[8px] text-white/40">Coordinates: X:248, Y:554</span>
                                </div>
                            </div>
                            <span class="text-[10px] bg-green-500/10 text-green-400 font-black px-2 py-0.5 rounded-full border border-green-500/20">SECURE</span>
                        </div>
                        <div class="bg-black/40 border border-white/5 p-3 rounded-2xl flex justify-between items-center opacity-60">
                            <div class="flex items-center gap-3">
                                <span class="text-2xl">🗼</span>
                                <div>
                                    <h5 class="text-xs font-black text-white uppercase">Outpost Gamma</h5>
                                    <span class="text-[8px] text-white/40">Coordinates: X:255, Y:560</span>
                                </div>
                            </div>
                            <span class="text-[10px] bg-orange-500/10 text-orange-400 font-black px-2 py-0.5 rounded-full border border-orange-500/20">UNDER RAID</span>
                        </div>
                    </div>
                </div>
                <div class="bg-black/30 border border-white/5 rounded-3xl p-6 flex flex-col justify-between">
                    <div>
                        <h4 class="text-xs font-black text-[#facc15] uppercase tracking-widest mb-4">Tax Collector</h4>
                        <p class="text-[10px] text-white/60 mb-4">Controlled sectors automatically collect taxes from non-alliance lords marching through territory.</p>
                        <div class="flex justify-between items-center text-xs">
                            <span class="text-white/60">Current Rate:</span>
                            <span class="font-black text-white">5% Gold</span>
                        </div>
                        <div class="flex justify-between items-center text-xs mt-2">
                            <span class="text-white/60">Hourly Yield:</span>
                            <span class="font-black text-white">12.5K Gold</span>
                        </div>
                    </div>
                    <button onclick="window.triggerSystemTicker('[Tax] Collected 12.5K Gold in regional taxes!'); this.style.opacity = '0.5'; this.innerText = 'Collected';" class="w-full bg-[#facc15] text-[#0f172a] font-black py-3 rounded-xl text-[10px] uppercase tracking-widest mt-4">Collect Taxes</button>
                </div>
            </div>
        `;
    } else if (tab === 'war') {
        content.innerHTML = `
            <div class="grid grid-cols-1 gap-4">
                <!-- Header Row -->
                <div class="grid grid-cols-4 px-6 text-[10px] font-black text-white/20 uppercase tracking-[0.2em]">
                    <span>Player</span>
                    <span>Rank</span>
                    <span class="text-center">Last Online</span>
                    <span class="text-right">Power</span>
                </div>
                
                <!-- Player Card: Leader (Resized constraints to prevent text overlap) -->
                <div class="bg-[#facc15]/10 border-2 border-[#facc15]/40 rounded-3xl p-4 grid grid-cols-4 items-center shadow-inner group hover:bg-[#facc15]/15 transition-all">
                    <div class="flex items-center gap-3">
                        <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Vortex" class="w-10 h-10 rounded-xl bg-black/40 border border-[#facc15]/30">
                        <div class="flex flex-col">
                            <span class="text-xs font-black text-white uppercase tracking-widest">Lord_Vortex</span>
                            <span class="text-[8px] text-[#facc15] font-black mt-0.5">🛡️ LEADER</span>
                        </div>
                    </div>
                    <span class="text-xs font-black text-white/60 uppercase">Leader</span>
                    <div class="text-center flex flex-col">
                        <span class="text-[8px] text-white/40 uppercase">Last Online</span>
                        <span class="text-[10px] text-green-400 font-black">ONLINE</span>
                    </div>
                    <div class="text-right flex flex-col">
                        <span class="text-[8px] text-white/40 uppercase">Power</span>
                        <span class="text-xs font-black text-white">50.2M</span>
                    </div>
                </div>

                <!-- Player Card: Officer (Resized constraints to prevent text overlap) -->
                <div class="bg-black/20 border border-white/5 rounded-3xl p-4 grid grid-cols-4 items-center group hover:bg-black/30 transition-all">
                    <div class="flex items-center gap-3">
                        <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Kraken" class="w-10 h-10 rounded-xl bg-black/40 border border-white/10">
                        <div class="flex flex-col">
                            <span class="text-xs font-black text-white uppercase tracking-widest text-white/80">Kraken_King</span>
                            <span class="text-[8px] text-blue-400 font-black mt-0.5">💎 OFFICER</span>
                        </div>
                    </div>
                    <span class="text-xs font-black text-white/40 uppercase">Officer</span>
                    <div class="text-center flex flex-col">
                        <span class="text-[8px] text-white/40 uppercase">Last Online</span>
                        <span class="text-[10px] text-white/60">1hr ago</span>
                    </div>
                    <div class="text-right flex flex-col">
                        <span class="text-[8px] text-white/40 uppercase">Power</span>
                        <span class="text-xs font-black text-white/80">22.2M</span>
                    </div>
                </div>
            </div>

            <!-- Overlaying Context Modal -->
            <div class="absolute inset-x-0 bottom-0 p-8 flex justify-center pointer-events-none">
                <div class="bg-[#1e293b] border-2 border-[#facc15]/40 rounded-3xl p-6 w-[450px] shadow-2xl pointer-events-auto transform translate-y-4">
                    <div class="flex justify-between items-center mb-4">
                        <h4 class="text-sm font-black text-white uppercase tracking-widest">Rally Targets <span class="text-blue-400">(NEW)</span></h4>
                        <button class="text-white/20 hover:text-white" onclick="this.closest('.absolute').remove()">✕</button>
                    </div>
                    <div class="space-y-4">
                        <div class="bg-black/40 rounded-2xl p-3 border border-white/5 flex gap-4 items-center">
                            <div class="w-24 h-16 bg-slate-800 rounded-lg overflow-hidden relative border border-white/10">
                                <img src="https://picsum.photos/seed/citadel/100/60" class="w-full h-full object-cover">
                                <div class="absolute inset-0 bg-red-500/20"></div>
                            </div>
                            <div class="flex-1">
                                <span class="text-[8px] text-white/40 uppercase">Defensive Power</span>
                                <div class="text-xs font-black text-white">Power: 39</div>
                                <div class="text-[8px] text-white/60 mt-1">Scouted Troops: 2</div>
                            </div>
                        </div>
                        <div class="bg-[#facc15]/5 rounded-2xl p-3 border-2 border-[#facc15]/30 flex gap-4 items-center">
                            <div class="w-24 h-16 bg-slate-800 rounded-lg overflow-hidden relative border border-[#facc15]/30">
                                <img src="https://picsum.photos/seed/map/100/60" class="w-full h-full object-cover">
                                <div class="absolute inset-0 bg-blue-500/20"></div>
                            </div>
                            <div class="flex-1">
                                <span class="text-[8px] text-blue-400 uppercase">Target to Route</span>
                                <div class="text-xs font-black text-[#facc15]">Power: 30</div>
                                <div class="text-[8px] text-white/60 mt-1">Scouted Troops: 2</div>
                            </div>
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-4 mt-6">
                        <button onclick="window.triggerSystemTicker('[Rally] Donated supplies to the legion! Rally Power Boosted by +15%'); this.closest('.absolute').remove()" class="bg-[#1e293b] border border-[#facc15]/30 text-white font-black py-3 rounded-xl text-[10px] uppercase tracking-widest hover:bg-[#facc15]/10">Donate Resources</button>
                        <button onclick="window.triggerSystemTicker('[Rally] Target locked! Dispatching heavy cohorts to coordinating points...'); this.closest('.absolute').remove()" class="bg-[#facc15] text-[#0f172a] font-black py-3 rounded-xl text-[10px] uppercase tracking-widest shadow-xl hover:scale-105 transition-all">Rally Targets</button>
                    </div>
                </div>
            </div>
        `;
    } else if (tab === 'logs') {
        content.innerHTML = `
            <div class="bg-black/30 border border-white/5 rounded-3xl p-6">
                <h4 class="text-xs font-black text-[#facc15] uppercase tracking-widest mb-4">Historical Campaigns</h4>
                <div class="space-y-4 text-xs">
                    <div class="flex justify-between items-center border-b border-white/5 pb-2">
                        <div class="flex flex-col">
                            <span class="font-black text-white uppercase">VICTORY against [WOLV] Black Wolves</span>
                            <span class="text-[8px] text-white/40">Sector 24 | Host: Lord_Vortex</span>
                        </div>
                        <span class="text-green-400 font-black">+48,200 Prestige</span>
                    </div>
                    <div class="flex justify-between items-center border-b border-white/5 pb-2">
                        <div class="flex flex-col">
                            <span class="font-black text-white uppercase">DEFEAT against [IRON] Iron Blood</span>
                            <span class="text-[8px] text-white/40">Sector 12 | Host: Kraken_King</span>
                        </div>
                        <span class="text-rose-400 font-black">-12,500 Prestige</span>
                    </div>
                    <div class="flex justify-between items-center border-b border-white/5 pb-2">
                        <div class="flex flex-col">
                            <span class="font-black text-white uppercase">OUTPOST GAINED: Sector 244, 552</span>
                            <span class="text-[8px] text-white/40">Constructed successfully by Elite Cohort</span>
                        </div>
                        <span class="text-blue-400 font-black">+15,000 Influence</span>
                    </div>
                </div>
            </div>
        `;
    } else if (tab === 'treasury') {
        // Render vault inside content directly
        content.innerHTML = `
            <div id="alliance-recruit-content"></div>
        `;
        window.renderAllianceVault(window.DominionState.resources);
    } else if (tab === 'settings') {
        content.innerHTML = `
            <div class="bg-black/30 border border-white/5 rounded-3xl p-6 max-w-2xl mx-auto space-y-6">
                <h4 class="text-xs font-black text-[#facc15] uppercase tracking-widest border-b border-white/5 pb-2">Alliance Parameters</h4>
                
                <div class="flex flex-col gap-2">
                    <label class="text-[10px] font-black text-white/40 uppercase">Recruitment Requirements</label>
                    <div class="flex gap-4">
                        <select class="bg-black/60 border border-white/10 rounded-xl px-4 py-2 text-xs text-white focus:outline-none flex-1">
                            <option>Open Enrollment (Any Power)</option>
                            <option selected>Requires Approval (Minimum 5M Power)</option>
                            <option>Requires Approval (Minimum 10M Power)</option>
                            <option>Closed Roster (Invite Only)</option>
                        </select>
                    </div>
                </div>

                <div class="flex flex-col gap-2">
                    <label class="text-[10px] font-black text-white/40 uppercase">Alliance Description</label>
                    <textarea class="bg-black/60 border border-white/10 rounded-xl p-4 text-xs text-white focus:outline-none h-24 resize-none">Rule the seas, conquer the shores. For the Empire!</textarea>
                </div>

                <div class="grid grid-cols-2 gap-4 pt-4 border-t border-white/5">
                    <button onclick="window.triggerSystemTicker('[Settings] Alliance parameters updated successfully!');" class="bg-blue-600 text-white font-black py-3 rounded-xl text-[10px] uppercase tracking-widest hover:bg-blue-500">Save Parameters</button>
                    <button onclick="window.triggerSystemTicker('[System] Disband request sent. Awaiting officer quorum...');" class="bg-rose-950 border border-rose-500/30 text-rose-200 font-black py-3 rounded-xl text-[10px] uppercase tracking-widest hover:bg-rose-900">Disband Alliance</button>
                </div>
            </div>
        `;
    }
};

window.renderAllianceVault = (resources) => {
    const content = document.getElementById('alliance-recruit-content');
    if (!content) return;

    content.innerHTML = `
        <div class="grid grid-cols-3 gap-6 mb-8">
            <div class="bg-black/40 p-6 rounded-3xl border border-white/5 text-center">
                <span class="text-3xl mb-2 block">💰</span>
                <span class="text-[10px] font-black text-white/40 uppercase">Imperial Gold</span>
                <h4 class="text-xl font-black text-[#facc15] mt-1">${window.formatResourceAmount(resources.gold)}</h4>
                <button onclick="window.depositToVault('gold', 1000)" class="mt-4 w-full bg-[#facc15]/10 text-[#facc15] border border-[#facc15]/30 py-2 rounded-xl text-[8px] font-black uppercase hover:bg-[#facc15] hover:text-[#0f172a] transition-all">Deposit 1k</button>
            </div>
            <div class="bg-black/40 p-6 rounded-3xl border border-white/5 text-center">
                <span class="text-3xl mb-2 block">🌲</span>
                <span class="text-[10px] font-black text-white/40 uppercase">Timber Reserve</span>
                <h4 class="text-xl font-black text-white mt-1">${window.formatResourceAmount(resources.timber)}</h4>
                <button onclick="window.depositToVault('timber', 5000)" class="mt-4 w-full bg-white/5 text-white/40 border border-white/10 py-2 rounded-xl text-[8px] font-black uppercase hover:bg-white/10 hover:text-white transition-all">Deposit 5k</button>
            </div>
            <div class="bg-black/40 p-6 rounded-3xl border border-white/5 text-center">
                <span class="text-3xl mb-2 block">🍞</span>
                <span class="text-[10px] font-black text-white/40 uppercase">Strategic Food</span>
                <h4 class="text-xl font-black text-white mt-1">${window.formatResourceAmount(resources.food)}</h4>
                <button onclick="window.depositToVault('food', 500)" class="mt-4 w-full bg-white/5 text-white/40 border border-white/10 py-2 rounded-xl text-[8px] font-black uppercase hover:bg-white/10 hover:text-white transition-all">Deposit 500</button>
            </div>
        </div>
        <div class="bg-black/40 p-6 rounded-3xl border border-white/5">
            <h4 class="text-xs font-black text-white uppercase mb-4 tracking-widest">Recent Transactions</h4>
            <div id="vault-history" class="space-y-3 opacity-60">
                <div class="flex justify-between items-center text-[10px] font-bold">
                    <span class="text-white/60 uppercase">Sovereign deposited 5,000 Timber</span>
                    <span class="text-white/20">Just now</span>
                </div>
            </div>
        </div>
    `;
};

window.depositToVault = (resource, amount) => {
    if (!window.DominionState || !window.DominionState.resources) return;
    
    // Check if player has enough resources to contribute
    if (window.DominionState.resources[resource] < amount) {
        window.triggerSystemTicker(`[Error] Insufficient ${resource.toUpperCase()} in inventory!`);
        return;
    }
    
    // Deduct resource locally
    window.DominionState.resources[resource] -= amount;
    
    // Emit to backend
    socket.emit('vault_deposit', { resource, amount });
    
    // Sync HUD immediately
    if (window.updateResourceHUD) {
        window.updateResourceHUD(resource.toUpperCase(), window.DominionState.resources[resource]);
    }
    
    // Save updated state to localStorage
    if (window.saveGameState) {
        window.saveGameState();
    }
    
    // Re-render the treasury vault to display updated balance
    window.renderAllianceVault(window.DominionState.resources);
    
    // Local tactile feedback
    window.triggerSystemTicker(`[Vault] Successfully deposited ${amount} ${resource.toUpperCase()} to the Empire!`);
};


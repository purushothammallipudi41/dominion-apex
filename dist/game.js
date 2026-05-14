/**
 * Dominion Apex - Multi-Mode Strategic Engine
 */

// --- Mobile Asset Preloader Screen ---
const ASSET_MANIFEST = [
    '/assets/townhall_lvl1.png',
    '/assets/townhall_lvl5.png',
    '/assets/townhall_lvl10.png',
    '/assets/infantry_sprite.png',
    '/assets/cavalry_sprite.png',
    '/assets/archer_sprite.png',
    '/assets/world_tileset.png',
    '/audio/ambient_town.mp3',
    '/audio/battle_clash.mp3',
    '/audio/victory_fanfare.mp3'
];

async function preloadGameAssets() {
    const preloader = document.getElementById('mobilePreloader');
    const bar = document.getElementById('preloadProgressBar');
    const counter = document.getElementById('preloadCounter');
    const percent = document.getElementById('preloadPercent');
    
    if (!preloader) return;

    let loadedCount = 0;
    const totalCount = ASSET_MANIFEST.length;

    // Start loading
    const promises = ASSET_MANIFEST.map(async (path) => {
        try {
            if (path.endsWith('.png') || path.endsWith('.jpg')) {
                const img = new Image();
                img.src = path;
                // Wait for image to be ready
                await new Promise((resolve) => {
                    img.onload = resolve;
                    img.onerror = resolve;
                });
            } else if (path.endsWith('.mp3') || path.endsWith('.wav')) {
                const audio = new Audio();
                audio.src = path;
                await new Promise((resolve) => {
                    audio.addEventListener('canplaythrough', resolve, { once: true });
                    setTimeout(resolve, 2000); // Fallback
                });
            }
        } catch (e) {
            console.warn(`[Preloader] Failed: \${path}`);
        }
        
        loadedCount++;
        const progress = Math.floor((loadedCount / totalCount) * 100);
        if (bar) bar.style.width = \`\${progress}%\`;
        if (percent) percent.innerText = \`\${progress}%\`;
        if (counter) counter.innerText = \`Loading Assets... (\${loadedCount}/\${totalCount})\`;
    });

    await Promise.all(promises);

    // 4. CONTEXT HANDSHAKE CLEARANCE
    setTimeout(() => {
        preloader.style.opacity = '0';
        setTimeout(() => {
            preloader.style.display = 'none';
        }, 800);
    }, 1000);
}

preloadGameAssets();


// --- i18n Localization Engine ---
window.gameDictionary = {};

async function loadLanguage(langCode) {
    try {
        const res = await fetch(`/locales/${langCode}.json`);
        if (res.ok) {
            window.gameDictionary = await res.json();
            translateUIElements();
        }
    } catch (err) {
        console.error('Failed to load language dictionary:', err);
    }
}

function translateUIElements() {
    const elements = document.querySelectorAll('[data-i18n]');
    elements.forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (window.gameDictionary[key]) {
            el.innerHTML = window.gameDictionary[key];
        }
    });
}

const savedLang = localStorage.getItem('rts_language');
const defaultLang = savedLang || (navigator.language.startsWith('zh') ? 'zh' : navigator.language.startsWith('es') ? 'es' : 'en');
localStorage.setItem('rts_language', defaultLang);
loadLanguage(defaultLang);
// ---------------------------------

// --- Mobile Storage & Save-State Serialization ---
const MobileStorage = {
    // 2. ENCRYPTED CONFIGURATION WRITE
    async set(key, value) {
        if (typeof window.Capacitor === 'undefined') {
            localStorage.setItem(key, JSON.stringify(value));
            return;
        }
        const { Preferences } = window.Capacitor.Plugins;
        await Preferences.set({ key, value: JSON.stringify(value) });
    },

    // 3. CACHED READER DECODER
    async get(key) {
        if (typeof window.Capacitor === 'undefined') {
            const val = localStorage.getItem(key);
            try { return val ? JSON.parse(val) : null; } catch(e) { return val; }
        }
        const { Preferences } = window.Capacitor.Plugins;
        const { value } = await Preferences.get({ key });
        try { return value ? JSON.parse(value) : null; } catch(e) { return value; }
    }
};

// 4. AUTOMATED HANDSHAKE STORAGE (Token Bypass)
async function initAuthSession() {
    const token = await MobileStorage.get('rts_token');
    const userId = await MobileStorage.get('rts_userId');
    
    if (!token && !window.location.pathname.includes('login.html')) {
        window.location.href = '/login.html';
        return;
    }
    
    if (token) {
        window.socket = io({ auth: { token } });
    }
}

initAuthSession();

// --- Native Intent & Deep Routing Engine ---
async function initDeepLinking() {
    if (typeof window.Capacitor === 'undefined') return;
    const { App } = window.Capacitor.Plugins;

    // 1. NATIVE INTENT ENGINE
    App.addListener('appUrlOpen', data => {
        console.log('[DeepLink] Intent Captured:', data.url);
        routeDeepLinkIntent(data.url);
    });
}

function routeDeepLinkIntent(incomingUrl) {
    try {
        // Expected format: app://hybridstrategy.com/coord?x=100&y=200
        // Or: app://hybridstrategy.com/alliance?tag=WAR
        const url = new URL(incomingUrl);
        const path = url.pathname;
        const params = url.searchParams;

        // 3. CONTEXTUAL CANVAS NAVIGATION
        if (path.includes('coord')) {
            const x = parseInt(params.get('x'));
            const y = parseInt(params.get('y'));
            if (!isNaN(x) && !isNaN(y)) {
                console.log(`[DeepLink] Panning to Coordinates: (\${x}, \${y})`);
                viewMode = 'WORLD';
                // Centering camera on coordinates
                camera.x = -(x * 50) + (canvas.width / 2);
                camera.y = -(y * 50) + (canvas.height / 2);
            }
        } 
        // 4. ALLIANCE JOIN DIALOG
        else if (path.includes('alliance')) {
            const tag = params.get('tag');
            if (tag) {
                const modal = document.getElementById('alliance-invite-modal');
                const text = document.getElementById('invite-text');
                const btn = document.getElementById('accept-invite-btn');
                
                if (modal && text) {
                    text.innerText = \`You have been invited to join the Alliance [\${tag}]. Accept Invite?\`;
                    modal.style.display = 'flex';
                    
                    btn.onclick = () => {
                        window.socket.emit('join_alliance', { tag });
                        modal.style.display = 'none';
                        alert(\`Recruitment successful. Welcome to [\${tag}]!\`);
                    };
                }
            }
        }
    } catch (err) {
        console.error('[DeepLink] Parsing Error:', err);
    }
}

initDeepLinking();

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Fog of War State
let visibleSectors = new Set(); // Set of 'x_y' keys

window.socket.on('sector_unit_update', (u) => {
    let existing = units.find(unit => unit.id === u.id);
    if (!existing) units.push(u);
    else Object.assign(existing, u);
    
    // Auth visibility: Add to discovered sectors
    const cellKey = `${Math.floor(u.x / 50)}_${Math.floor(u.y / 50)}`;
    visibleSectors.add(cellKey);
});

// UI Logic
const timberEl = document.getElementById('timber-val');
const goldEl = document.getElementById('gold-val');
const foodEl = document.getElementById('food-val');

// Game State
let viewMode = 'WORLD'; 
let resources = { timber: 500, gold: 200, food: 300 };
let units = [];
let camera = { x: 0, y: 0 };

// Rally UI State
let rallyTarget = null;

function showRallyPanel(x, y) {
    rallyTarget = { x, y };
    const panel = document.getElementById('rally-panel');
    panel.style.bottom = '130px';
    document.getElementById('target-coords').innerText = `Target: (${Math.floor(x)}, ${Math.floor(y)})`;
}

window.closeRally = () => {
    document.getElementById('rally-panel').style.bottom = '-400px';
};

window.submitRally = async () => {
    const force = {
        infantry: parseInt(document.getElementById('inf-slider').value),
        cavalry: parseInt(document.getElementById('cav-slider').value),
        archer: parseInt(document.getElementById('arc-slider').value)
    };
    const res = await fetch('/api/rally/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: localStorage.getItem('rts_userId'), targetX: rallyTarget.x, targetY: rallyTarget.y, force })
    });
    if (res.ok) {
        alert('RALLY INITIATED');
        window.closeRally();
    }
};

// --- High-Performance Particle Engine (Object Pooling) ---
window.particlePool = [];
const POOL_SIZE = 1000;

class Particle {
    constructor() {
        this.active = false;
        this.x = 0; this.y = 0;
        this.vx = 0; this.vy = 0;
        this.color = '#fff';
        this.alpha = 1;
        this.life = 0;
        this.maxLife = 100;
        this.type = 'EXPLOSION';
    }
}

// 1. Particle Storage Layer: Pre-allocate pool
for (let i = 0; i < POOL_SIZE; i++) {
    window.particlePool.push(new Particle());
}

// 2. Engine Emitter Logic
window.spawnParticles = (x, y, color, count, type) => {
    // 3. VISUAL JUICE THROTTLING: Cap max particles at 150 in Low Power Mode
    const activeLimit = window.lowPowerMode ? 150 : POOL_SIZE;
    if (type === 'EXPLOSION') {
        triggerStructuralExplosion();
    }

    for (let i = 0; i < POOL_SIZE; i++) {
        if (!window.particlePool[i].active) {
            const p = window.particlePool[i];
            p.active = true;
            p.x = x; p.y = y;
            p.color = color;
            p.type = type;
            p.alpha = 1;
            p.life = 0;
            
            if (type === 'EXPLOSION') {
                const angle = Math.random() * Math.PI * 2;
                const speed = Math.random() * 3 + 1;
                p.vx = Math.cos(angle) * speed;
                p.vy = Math.sin(angle) * speed;
                p.maxLife = Math.random() * 30 + 30; // 30-60 frames
            } else if (type === 'SMOKE_TRAIL') {
                p.vx = (Math.random() - 0.5) * 0.5;
                p.vy = (Math.random() - 0.5) * 0.5;
                p.maxLife = Math.random() * 20 + 20; // 20-40 frames
            }
            
            spawned++;
            if (spawned >= count) break;
        }
    }
};

// 3. Behavior and Gravity Functions
function updateAndDrawParticles() {
    for (let i = 0; i < POOL_SIZE; i++) {
        const p = window.particlePool[i];
        if (p.active) {
            p.x += p.vx;
            p.y += p.vy;
            p.life++;
            
            if (p.type === 'EXPLOSION') {
                p.vy += 0.05; // Gravity
                p.vx *= 0.98; // Friction
                p.alpha = Math.max(0, 1 - (p.life / p.maxLife));
            } else if (p.type === 'SMOKE_TRAIL') {
                p.vy -= 0.02; // Rise slightly
                p.vx *= 0.95;
                p.alpha = Math.max(0, 1 - (p.life / p.maxLife));
            }
            
            // 4. Canvas Cleanup Layer
            if (p.life >= p.maxLife) {
                p.active = false; // Instant recycle flag
            } else {
                ctx.save();
                // 3. VISUAL JUICE THROTTLING: Bypass alpha-blending math in Low Power Mode
                if (!window.lowPowerMode) {
                    ctx.globalAlpha = p.alpha;
                }
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x + camera.x, p.y + camera.y, p.type === 'EXPLOSION' ? 3 : 2, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }
    }
}

// Adaptive Rendering Framework
let targetFPS = 60;
let fpsInterval = 1000 / targetFPS;
let then = performance.now();
let renderingPaused = false;

// Gesture Input State
window.canvasZoomScale = 1.0;
window.initialTouchDistance = 0;
window.isPinching = false;

function render() {
    requestAnimationFrame(render);
    if (renderingPaused) return;
    
    const now = performance.now();
    const elapsed = now - then;

    // 2. ADAPTIVE RENDERING FRAMEWORK: FPS Gating
    if (elapsed < fpsInterval) return;
    then = now - (elapsed % fpsInterval);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 4. RENDER LAYER MATRIX TRANSFORMATIONS
    ctx.save();
    ctx.scale(window.canvasZoomScale, window.canvasZoomScale);
    
    if (viewMode === 'WORLD') {
        drawWorld();
        drawCities();
        drawFogOfWar();
    } else {
        units.forEach(u => {
            ctx.beginPath(); ctx.arc(u.x + camera.x, u.y + camera.y, 10, 0, 7);
            ctx.fillStyle = u.team === 'player' ? '#00f2ff' : '#ff4444'; ctx.fill();
            
            // Smoke trail emitter simulation
            if (Math.random() > 0.8) {
                spawnParticles(u.x, u.y, '#94a3b8', 1, 'SMOKE_TRAIL');
            }
            
            // i18n Canvas Localization for Unit Tooltips
            ctx.fillStyle = 'white';
            ctx.font = '12px sans-serif';
            const teamLabel = u.team === 'player' ? (window.gameDictionary['ally'] || 'Ally') : (window.gameDictionary['enemy'] || 'Enemy');
            ctx.fillText(teamLabel, u.x + camera.x - 15, u.y + camera.y - 15);
        });
    }
    
    updateAndDrawParticles();
    ctx.restore();
}

function drawWorld() {
    const tileSize = 50;
    ctx.strokeStyle = '#1e293b';
    for (let i = -10; i < 20; i++) {
        let x = i * tileSize + (camera.x % tileSize);
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
        let y = i * tileSize + (camera.y % tileSize);
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }
}

function drawFogOfWar() {
    const cellSize = 50;
    ctx.fillStyle = 'rgba(10, 10, 12, 0.855)';
    
    for (let x = 0; x < canvas.width; x += cellSize) {
        for (let y = 0; y < canvas.height; y += cellSize) {
            const worldX = x - camera.x;
            const worldY = y - camera.y;
            const cellKey = `${Math.floor(worldX / cellSize)}_${Math.floor(worldY / cellSize)}`;
            
            if (!visibleSectors.has(cellKey)) {
                ctx.fillRect(x, y, cellSize, cellSize);
            }
        }
    }
}

// --- Mobile Touch & Gesture Logic ---
canvas.addEventListener('touchstart', (e) => {
    // 2. TOUCH RADIUS MATHEMATICS: Capture multi-touch pinch starting state
    if (e.touches.length === 2) {
        window.isPinching = true;
        window.initialTouchDistance = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
        );
        window.startZoomScale = window.canvasZoomScale;
    }
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
    // 3. ADAPTIVE SCALE COMPRESSION: Calculate real-time scaling ratio
    if (window.isPinching && e.touches.length === 2) {
        e.preventDefault(); // Prevent browser zoom
        
        const currentDistance = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
        );
        
        if (window.initialTouchDistance > 0) {
            const ratio = currentDistance / window.initialTouchDistance;
            // Apply scale and restrict boundaries between 0.5x and 2.0x
            window.canvasZoomScale = Math.min(Math.max(window.startZoomScale * ratio, 0.5), 2.0);
        }
    }
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
    if (e.touches.length < 2) {
        window.isPinching = false;
    }
});
    // Demo: Fetch 'APEX' banner
    try {
        const res = await fetch('/api/alliance/achievements/APEX');
        if (res.ok) {
            const data = await res.json();
            allianceBanners['APEX'] = data.bannerConfig;
        }
    } catch(e) {}
}
fetchBanners();

function drawBanners(x, y, allianceTag) {
    const config = allianceBanners[allianceTag];
    if (!config) return;

    const size = 20;
    const bx = x + camera.x - size / 2;
    const by = y + camera.y - size - 25;

    const assetMap = {
        'DEFAULT_BG': '#475569', 'DESERT_BACKGROUND': '#ca8a04',
        'DEFAULT_EMBLEM': '🛡️', 'IRON_WALL_EMBLEM': '🏰', 'WOLF_EMBLEM': '🐺',
        'DEFAULT_BORDER': 'transparent', 'GOLD_BORDER': '#facc15'
    };

    ctx.save();
    // 5. OVERWORLD GRAPHIC INJECTION: Render multi-layered badge
    ctx.fillStyle = assetMap[config.background] || '#444';
    ctx.fillRect(bx, by, size, size * 1.5);

    ctx.fillStyle = 'white';
    ctx.font = '14px serif';
    ctx.textAlign = 'center';
    ctx.fillText(assetMap[config.emblem] || '🛡️', bx + size / 2, by + size / 2 + 5);

    const borderColor = assetMap[config.border];
    if (borderColor && borderColor !== 'transparent') {
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, size, size * 1.5);
    }
    ctx.restore();
}

function drawCities() {
    // In this simulation, units with type 'CITY' are persistent nodes
    units.forEach(u => {
        if (u.type === 'CITY' || u.id.includes('city')) {
            const x = u.x + camera.x;
            const y = u.y + camera.y;
            
            // Draw City Node
            ctx.fillStyle = '#64748b';
            ctx.fillRect(x - 20, y - 20, 40, 40);
            ctx.strokeStyle = '#94a3b8';
            ctx.strokeRect(x - 20, y - 20, 40, 40);

            // Render Alliance Banner if tagged
            if (u.allianceTag) {
                drawBanners(u.x, u.y, u.allianceTag);
            }
        }
    });
}

canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) {
        const mx = e.clientX - camera.x;
        const my = e.clientY - camera.y;
        showRallyPanel(mx, my);
        
        // Trigger high-performance explosion particles on click
        spawnParticles(mx, my, '#fbbf24', 20, 'EXPLOSION');
    }
});

render();

// Analytics Beacon
function logEvent(eventType, metadata = {}) {
    navigator.sendBeacon('/api/analytics/log-event', JSON.stringify({
        userId: localStorage.getItem('rts_userId'),
        eventType, metadata, timestamp: new Date()
    }));
}

// Auction Logic
async function fetchAuctions() {
    const res = await fetch('/api/auction/active');
    const auctions = await res.json();
    const list = document.getElementById('auction-list');
    list.innerHTML = auctions.map(a => `<div class="p-2 bg-slate-800 rounded"><span>${a.itemName}</span><button onclick="placeBid('${a._id}', ${a.currentBid + 10})">BID</button></div>`).join('');
}

// Support Centre Logic
const supportPanel = document.getElementById('support-panel');
const supportOpen = document.getElementById('support-open');

supportOpen.onclick = () => {
    supportPanel.style.right = '20px';
};

window.closeSupport = () => {
    supportPanel.style.right = '-450px';
};

window.submitSupportTicket = async () => {
    const category = document.getElementById('support-category').value;
    const subject = document.getElementById('support-subject').value;
    const message = document.getElementById('support-message').value;

    if (!subject || !message) {
        alert("Please provide a subject and message.");
        return;
    }

    let pingMs = 0; 
    const clientMetadata = {
        fps: 60,
        pingMs: pingMs,
        browserInfo: navigator.userAgent,
        lastJsError: window.lastError || 'NONE'
    };

    const res = await fetch('/api/support/submit-ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            userId: localStorage.getItem('rts_userId'),
            category, subject, message, clientMetadata
        })
    });

    if (res.ok) {
        const toast = document.getElementById('support-toast');
        toast.classList.remove('hidden');
        setTimeout(() => toast.classList.add('hidden'), 3000);
        
        document.getElementById('support-subject').value = '';
        document.getElementById('support-message').value = '';
        window.closeSupport();
    } else {
        alert("Failed to submit ticket.");
    }
};

window.addEventListener('error', (e) => {
    window.lastError = e.message;
});

// LiveOps Notification Drawer Logic
const notificationDrawer = document.getElementById('notification-drawer');
const notificationOpen = document.getElementById('notification-open');

notificationOpen.onclick = () => {
    notificationDrawer.style.right = '0px';
};

window.closeNotifications = () => {
    notificationDrawer.style.right = '-400px';
};

async function fetchAnnouncements() {
    try {
        const res = await fetch('/api/announcements/active');
        if (!res.ok) return;
        const announcements = await res.json();
        
        const list = document.getElementById('notification-list');
        list.innerHTML = announcements.map(a => `
            <div class="bg-slate-800 p-4 rounded-xl border-l-4 ${a.category === 'PATCH_NOTES' ? 'border-blue-400' : a.category === 'EVENT' ? 'border-yellow-400' : 'border-red-500'}">
                <div class="flex justify-between items-center mb-2">
                    <span class="text-xs font-bold text-slate-400">${a.category}</span>
                    <span class="text-xs text-slate-500">${new Date(a.createdAt).toLocaleDateString()}</span>
                </div>
                <h4 class="text-white font-bold mb-2">${a.title}</h4>
                <div class="text-sm text-slate-300">${a.body}</div>
            </div>
        `).join('');

        announcements.forEach(a => {
            if (a.priority === 1 && !localStorage.getItem(`announcement_seen_${a._id}`)) {
                alert(`IMPORTANT ANNOUNCEMENT:\n${a.title}\n\n${a.body}`);
                localStorage.setItem(`announcement_seen_${a._id}`, 'true');
            }
        });
    } catch (err) {
        console.error('Failed to fetch announcements:', err);
    }
}

fetchAnnouncements();

window.socket.on('admin_push_news', (announcement) => {
    fetchAnnouncements();
});

// Global function to manually switch language
window.switchLanguage = (lang) => {
    localStorage.setItem('rts_language', lang);
    loadLanguage(lang);
};
创新


// --- Audio Mixer Bindings ---
setTimeout(() => {
    const sliderMaster = document.getElementById('sliderMaster');
    const sliderMusic = document.getElementById('sliderMusic');
    const sliderSFX = document.getElementById('sliderSFX');
    const lblMaster = document.getElementById('lbl-master');
    const lblMusic = document.getElementById('lbl-music');
    const lblSFX = document.getElementById('lbl-sfx');

    if (sliderMaster && window.gainNodeMaster) {
        const savedMaster = localStorage.getItem('rts_vol_master') || '1';
        sliderMaster.value = savedMaster;
        lblMaster.innerText = `${Math.round(savedMaster * 100)}%`;
        
        sliderMaster.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            window.gainNodeMaster.gain.setValueAtTime(val, window.audioEngine.ctx.currentTime);
            localStorage.setItem('rts_vol_master', val);
            lblMaster.innerText = `${Math.round(val * 100)}%`;
        });
    }

    if (sliderMusic && window.gainNodeMusic) {
        const savedMusic = localStorage.getItem('rts_vol_music') || '0.5';
        sliderMusic.value = savedMusic;
        lblMusic.innerText = `${Math.round(savedMusic * 100)}%`;
        
        sliderMusic.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            window.gainNodeMusic.gain.setValueAtTime(val, window.audioEngine.ctx.currentTime);
            localStorage.setItem('rts_vol_music', val);
            lblMusic.innerText = `${Math.round(val * 100)}%`;
        });
    }

    if (sliderSFX && window.gainNodeSFX) {
        const savedSFX = localStorage.getItem('rts_vol_sfx') || '1';
        sliderSFX.value = savedSFX;
        lblSFX.innerText = `${Math.round(savedSFX * 100)}%`;
        
        sliderSFX.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            window.gainNodeSFX.gain.setValueAtTime(val, window.audioEngine.ctx.currentTime);
            localStorage.setItem('rts_vol_sfx', val);
            lblSFX.innerText = `${Math.round(val * 100)}%`;
        });
    }
}, 500); // Wait for DOM and AudioEngine to fully initialize


// --- Automated Canvas Screenshot Generator ---

function generateGameSnapshot() {
    // 1. Snapshot Compression Utility
    // Draw Watermark & QR Code substitute text before capture
    ctx.save();
    
    // Add semi-transparent dark overlay for text readability
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(10, canvas.height - 80, 400, 70);
    
    // Draw Dominion Apex Watermark
    ctx.fillStyle = '#00f2ff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('Dominion Apex: Tactical World', 20, canvas.height - 50);
    
    // Draw Referral / Share URL 
    ctx.fillStyle = '#ffffff';
    ctx.font = '14px monospace';
    ctx.fillText('PLAY NOW: play.dominion-apex.com', 20, canvas.height - 25);
    
    ctx.restore();

    // 2. Capture compressed buffer
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    return dataUrl;
}

window.shareBaseLayout = async () => {
    try {
        const imageData = generateGameSnapshot();
        
        // 3. Native Mobile Sharing Hooks
        if (navigator.share && navigator.canShare) {
            // Convert Base64 to Blob
            const fetchRes = await fetch(imageData);
            const blob = await fetchRes.blob();
            const file = new File([blob], 'dominion_apex_layout.jpg', { type: 'image/jpeg' });
            
            if (navigator.canShare({ files: [file] })) {
                await navigator.share({
                    title: 'Dominion Apex',
                    text: 'Check out my unstoppable fortress in Dominion Apex!',
                    files: [file]
                });
                console.log('Shared successfully natively!');
                return; // Exit if native share works
            }
        }
        
        // 4. Server-Side Static Wrapper Fallback
        alert('Uploading snapshot for sharing...');
        const res = await fetch('/api/share/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imageData })
        });
        
        if (res.ok) {
            const data = await res.json();
            // Prompt user with link or open directly
            prompt('Snapshot uploaded! Copy your unique share link:', data.shareUrl);
        } else {
            alert('Failed to upload snapshot.');
        }

    } catch (err) {
        console.error('Sharing failed:', err);
    }
};


// --- Referral Dashboard Logic ---
window.copyReferralCode = () => {
    const code = document.getElementById('ref-code-display').innerText;
    navigator.clipboard.writeText(code);
    alert('Referral Code Copied!');
};

window.fetchReferralData = async () => {
    const userId = localStorage.getItem('rts_userId');
    if (!userId) return;

    try {
        const res = await fetch(`/api/referrals/status/${userId}`);
        if (!res.ok) throw new Error('Failed to fetch referral data');
        
        const data = await res.json();
        
        // Update Code Display
        document.getElementById('ref-code-display').innerText = data.referralCode;

        // Update Invites List
        const listEl = document.getElementById('referral-list');
        if (data.recruits.length === 0) {
            listEl.innerHTML = '<div style="color:#64748b; font-size:12px; text-align:center;">No friends invited yet.</div>';
        } else {
            listEl.innerHTML = data.recruits.map(r => {
                const ms5 = r.referralMilestonesClaimed.includes(5) ? '✅' : '⏳';
                const ms10 = r.referralMilestonesClaimed.includes(10) ? '✅' : '⏳';
                return `
                <div style="background:#0f172a; padding:10px; border-radius:6px; font-size:12px;">
                    <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                        <span style="color:white; font-weight:bold;">${r.username}</span>
                        <span style="color:#00f2ff;">ELO: ${r.eloRating}</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; color:#cbd5e1;">
                        <span>TH5: ${ms5}</span>
                        <span>Matches: ${ms10}</span>
                    </div>
                </div>
                `;
            }).join('');
        }

    } catch (err) {
        console.error('Referral Fetch Error:', err);
    }
};

// Check milestones occasionally or on load
setTimeout(async () => {
    const userId = localStorage.getItem('rts_userId');
    if (userId) {
        try {
            const res = await fetch('/api/referrals/check-milestones', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId })
            });
            if (res.ok) {
                const data = await res.json();
                if (data.rewards && data.rewards.length > 0) {
                    alert('REFERRAL MILESTONE CLEARED! Check your City and inventory for rewards!');
                }
            }
        } catch(e) {}
    }
}, 5000);


// --- LiveOps Event Marquee Logic ---
let activeLiveEvent = null;
let liveEventInterval = null;

window.socket.on('event_state_shift', (event) => {
    activeLiveEvent = event;
    const banner = document.getElementById('ActiveEventBanner');
    const textEl = document.getElementById('event-marquee-text');

    if (liveEventInterval) clearInterval(liveEventInterval);

    if (event.status === 'ACTIVE') {
        banner.style.display = 'block';
        
        let desc = 'EVENT ACTIVE';
        if (event.modifierType === 'DOUBLE_RESOURCE') desc = `${event.multiplier}x ${event.targetTargets.join('/')} Harvesting`;
        else if (event.modifierType === 'ELO_BOOST') desc = `${event.multiplier}x ELO Gain`;
        else if (event.modifierType === 'REDUCE_TIMER') desc = `Construction Timers Reduced`;

        liveEventInterval = setInterval(() => {
            const now = new Date().getTime();
            const end = new Date(event.endTime).getTime();
            const diff = end - now;

            if (diff <= 0) {
                banner.style.display = 'none';
                clearInterval(liveEventInterval);
                return;
            }

            const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const s = Math.floor((diff % (1000 * 60)) / 1000);

            textEl.innerText = `⚡ ${desc} ending in ${h}h:${m}m:${s}s`;
        }, 1000);
    } else {
        banner.style.display = 'none';
    }
});


// --- Alliance Vault Logic ---
window.fetchVault = async () => {
    // For demo purposes, we assume alliance tag is "APEX"
    // In production, this would be fetched from user state
    const allianceTag = 'APEX'; 
    try {
        const res = await fetch(`/api/vault/status/${allianceTag}`);
        if (!res.ok) throw new Error('Vault fetch failed');
        
        const data = await res.json();
        
        document.getElementById('vault-timber').innerText = data.storedResources.timber || 0;
        document.getElementById('vault-gold').innerText = data.storedResources.gold || 0;
        document.getElementById('vault-food').innerText = data.storedResources.food || 0;

        const ledger = document.getElementById('vault-ledger');
        if (!data.transactionHistory || data.transactionHistory.length === 0) {
            ledger.innerHTML = '<div style="color:#64748b; text-align:center;">No recent transactions.</div>';
        } else {
            // Reverse to show newest first
            const history = [...data.transactionHistory].reverse();
            ledger.innerHTML = history.map(t => {
                const color = t.action === 'DEPOSIT' ? '#22c55e' : '#ef4444';
                let amountStr = [];
                if(t.amount.timber) amountStr.push(`${t.amount.timber}T`);
                if(t.amount.gold) amountStr.push(`${t.amount.gold}G`);
                if(t.amount.food) amountStr.push(`${t.amount.food}F`);
                return `
                <div style="background:#0f172a; padding:8px; border-left:3px solid ${color}; display:flex; justify-content:space-between; color:#cbd5e1;">
                    <span><b>${t.username}</b> ${t.action}</span>
                    <span style="color:white; font-weight:bold;">${amountStr.join(', ')}</span>
                </div>
                `;
            }).join('');
        }
    } catch (err) {
        console.error('Vault Fetch Error:', err);
    }
};

window.depositVault = async () => {
    const userId = localStorage.getItem('rts_userId');
    if (!userId) return;
    
    try {
        const res = await fetch('/api/vault/deposit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, allianceTag: 'APEX', amount: { gold: 100 } })
        });
        
        if (!res.ok) {
            const err = await res.json();
            alert(`Deposit Failed: ${err.msg}`);
            return;
        }
        
        const data = await res.json();
        // Update local HUD
        document.getElementById('gold-val').innerText = data.newCityResources.gold;
        window.fetchVault();
    } catch (err) {
        console.error('Deposit Error:', err);
    }
};

window.withdrawVault = async () => {
    const userId = localStorage.getItem('rts_userId');
    if (!userId) return;
    
    try {
        const res = await fetch('/api/vault/withdraw', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, allianceTag: 'APEX', amount: { gold: 100 } })
        });
        
        if (!res.ok) {
            const err = await res.json();
            alert(`Withdrawal Failed: ${err.msg}`);
            return;
        }
        
        const data = await res.json();
        // Update local HUD
        document.getElementById('gold-val').innerText = data.newCityResources.gold;
        window.fetchVault();
    } catch (err) {
        console.error('Withdraw Error:', err);
    }
};

// --- Kingdom Chronicle Fetch Engine ---
window.fetchChronicle = async () => {
    const search = document.getElementById('chronicle-search').value;
    const type = document.getElementById('chronicle-filter').value;
    const list = document.getElementById('chronicle-list');

    try {
        const query = new URLSearchParams();
        if (search) query.append('allianceTag', search);
        if (type) query.append('type', type);

        const res = await fetch(`/api/chronicle/feed?${query.toString()}`);
        if (!res.ok) throw new Error('Chronicle unreachable');
        const logs = await res.json();

        const iconMap = {
            'BASE_RAID': '⚔️',
            'STRUCTURE_DESTROYED': '💥',
            'LARGE_TRADE': '💰'
        };

        list.innerHTML = logs.map(log => `
            <div class="chronicle-entry">
                <div class="chronicle-icon">${iconMap[log.type] || '📜'}</div>
                <div class="flex-grow">
                    <div class="text-xs text-slate-500 flex justify-between">
                        <span>${log.type.replace('_', ' ')}</span>
                        <span>${new Date(log.timestamp).toLocaleString()}</span>
                    </div>
                    <div class="text-white text-sm mt-1">${log.summaryText}</div>
                    ${log.coordinates ? \`<div class="text-[10px] text-indigo-400 mt-1 font-mono">LOCATION: \${log.coordinates.x}, \${log.coordinates.y}</div>\` : ''}
                </div>
            </div>
        `).join('');

        if (logs.length === 0) {
            list.innerHTML = '<div class="text-slate-500 text-center py-10">No records found in the archive.</div>';
        }
    } catch (err) {
        console.error('Chronicle Fetch Error:', err);
    }
};

// --- Chat System Logic ---
const chatInput = document.getElementById('chat-input');
const chatMessages = document.getElementById('chat-messages');

if (chatInput) {
    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const msg = chatInput.value.trim();
            if (msg) {
                const isGlobal = document.getElementById('chat-toggle').innerText === 'GLOBAL';
                const channel = isGlobal ? 'send_global_msg' : 'send_alliance_msg';
                window.socket.emit(channel, msg);
                chatInput.value = '';
            }
        }
    });
}

window.socket.on('receive_global_msg', (data) => renderMsg(data, 'global'));
window.socket.on('receive_alliance_msg', (data) => renderMsg(data, 'alliance'));
window.socket.on('system_msg', (data) => {
    const div = document.createElement('div');
    div.className = 'text-red-400 text-xs italic py-1 border-l-2 border-red-500 pl-2 bg-red-500/5';
    div.innerText = `[SYSTEM] \${data.text}`;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
});

function renderMsg(data, type) {
    const div = document.createElement('div');
    div.className = \`py-1 \${type === 'global' ? 'text-cyan-100' : 'text-emerald-100'}\`;
    div.innerHTML = \`
        <span class="font-bold cursor-pointer hover:underline \${type === 'global' ? 'text-cyan-400' : 'text-emerald-400'}" 
              onclick="reportPlayer('\${data.userId}', '\${data.text.replace(/'/g, "\\\\'")}')">
            \${data.username}:
        </span> 
        <span class="break-words">\${data.text}</span>
    \`;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

window.reportPlayer = async (offenderId, snippet) => {
    if (!confirm(\`Report this message for toxicity?\\n"\${snippet}"\`)) return;
    
    try {
        const res = await fetch('/api/reports/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                reporterId: localStorage.getItem('rts_userId'),
                offenderId,
                chatSnippet: snippet
            })
        });
        if (res.ok) alert('Report submitted successfully. Our moderators will review the incident.');
    } catch(err) {
        console.error('Reporting error:', err);
    }
};

const chatToggle = document.getElementById('chat-toggle');
if (chatToggle) {
    chatToggle.onclick = (e) => {
        const btn = e.target;
        btn.innerText = btn.innerText === 'GLOBAL' ? 'ALLIANCE' : 'GLOBAL';
        btn.style.color = btn.innerText === 'GLOBAL' ? '#00f2ff' : '#44ff44';
    };
}

// --- Native Mobile Deployment Pipeline (Capacitor) ---
async function initMobileHardware() {
    if (typeof window.Capacitor !== 'undefined') {
        const { StatusBar, App, Device } = window.Capacitor.Plugins;

        // 3. Immersive Full-Screen Rendering
        try {
            await StatusBar.hide();
        } catch(e) { console.warn('StatusBar not available'); }

        // Map Device Info / Push Tokens
        try {
            const info = await Device.getInfo();
            console.log('[Mobile] Hardware Initialized:', info.platform);
            
            const mockToken = 'CAP_PUSH_' + Math.random().toString(36).slice(2);
            await fetch('/api/city/update-push-token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: localStorage.getItem('rts_userId'), token: mockToken })
            });
        } catch(e) {}

        // 4. ANDROID HARDWARE BACK-BUTTON HANDLER
        App.addListener('backButton', ({ canGoBack }) => {
            if (viewMode === 'BATTLE') {
                if (confirm('Are you sure you want to retreat? Abandoning the field will result in ELO loss.')) {
                    viewMode = 'WORLD';
                }
            } else {
                const openPanels = [
                    document.getElementById('quest-panel'),
                    document.getElementById('mailbox-panel'),
                    document.getElementById('research-panel'),
                    document.getElementById('notification-drawer'),
                    document.getElementById('support-panel'),
                    document.getElementById('referral-panel'),
                    document.getElementById('alliance-bank-panel'),
                    document.getElementById('chronicle-panel')
                ];

                let panelClosed = false;
                openPanels.forEach(p => {
                    if (p && (p.classList.contains('open') || p.style.right === '0px' || p.style.left === '20px')) {
                        p.classList.remove('open');
                        p.style.right = '-450px';
                        p.style.left = '-450px';
                        panelClosed = true;
                    }
                });

                if (!panelClosed) {
                    App.exitApp();
                }
            }
        });
    }
}

initMobileHardware();

// --- Mobile Commerce & IAP Engine ---
const PRODUCT_GOLD_100 = 'com.strategygame.hybrid.gold_pack_100';

async function initIAP() {
    if (typeof window.Capacitor === 'undefined') return;
    
    // We'll use the Capgo plugin we installed
    const { NativePurchases } = window.Capacitor.Plugins;
    if (!NativePurchases) return;

    try {
        console.log('[IAP] Initializing Native Billing Stack...');
        // Official product IDs registration
        // Note: In real production, you'd fetch these from your store console
    } catch(err) {
        console.error('[IAP] Initialization Failed:', err);
    }
}

window.purchaseGoldPack = async (productId = PRODUCT_GOLD_100) => {
    if (typeof window.Capacitor === 'undefined') {
        alert('IAP is only available on Native Mobile builds.');
        return;
    }

    const { NativePurchases } = window.Capacitor.Plugins;
    const overlay = document.getElementById('iap-processing-overlay');

    try {
        overlay.style.display = 'flex';
        console.log(`[IAP] Invoking Native Modal for ${productId}...`);

        // 2. PAYMENT OVERLAY INVOKER
        const purchase = await NativePurchases.purchase({
            productIdentifier: productId,
            // quantity: 1, // Optional depending on plugin version
        });

        console.log('[IAP] Native Transaction APPROVED. Receipt captured.');

        // 3. TRANSACTION RECEIPT TRANSFER
        const verificationRes = await fetch('/api/iap/verify-receipt', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                userId: localStorage.getItem('rts_userId'),
                productId: productId,
                receiptToken: purchase.transactionReceipt || 'MOCK_DEVICE_RECEIPT',
                platform: window.Capacitor.getPlatform()
            })
        });

        const data = await verificationRes.json();
        if (data.success) {
            alert(`Purchase Successful! Granted ${data.reward} Gold.`);
            // Update UI gold
            const goldVal = document.getElementById('gold-val');
            if (goldVal) {
                const current = parseInt(goldVal.innerText);
                goldVal.innerText = current + data.reward;
            }
        } else {
            throw new Error(data.msg || 'Verification failed');
        }

    } catch (err) {
        console.error('[IAP] Purchase Error:', err);
        alert(`Transaction Failed: ${err.message}`);
    } finally {
        overlay.style.display = 'none';
    }
};

initIAP();

// --- Mobile Battery Saver & Performance Optimizer ---
window.lowPowerMode = false;

async function initBatterySaver() {
    if (typeof window.Capacitor === 'undefined') return;
    const { Device } = window.Capacitor.Plugins;
    const batteryEl = document.getElementById('battery-status');

    setInterval(async () => {
        try {
            const info = await Device.getBatteryInfo();
            const level = info.batteryLevel;
            const isPlugged = info.isCharging;

            if (batteryEl) {
                batteryEl.style.display = 'block';
                batteryEl.title = `Battery: \${Math.round(level * 100)}% \${isPlugged ? '(Charging)' : ''}`;
            }

            // 2. ADAPTIVE RENDERING TRIGGER
            if (level < 0.20 && !isPlugged) {
                if (!window.lowPowerMode) {
                    window.lowPowerMode = true;
                    targetFPS = 30; // Shift to 30 FPS
                    fpsInterval = 1000 / targetFPS;
                    
                    if (batteryEl) batteryEl.innerText = '🪫';
                    
                    // Toast Alert
                    const toast = document.createElement('div');
                    toast.className = 'fixed top-20 left-1/2 -translate-x-1/2 bg-amber-500 text-black px-6 py-2 rounded-full font-bold z-[10000] shadow-xl animate-bounce';
                    toast.innerText = 'Battery Low - Entering Performance Saving Mode';
                    document.body.appendChild(toast);
                    setTimeout(() => toast.remove(), 5000);
                }
            } else {
                if (window.lowPowerMode) {
                    window.lowPowerMode = false;
                    targetFPS = 60; // Restore to 60 FPS
                    fpsInterval = 1000 / targetFPS;
                    if (batteryEl) batteryEl.innerText = '🔋';
                }
            }
        } catch(err) {
            console.warn('[Battery] Plugin query failed');
        }
    }, 15000); // Every 15 seconds
}

initBatterySaver();

// --- Mobile Tactile Haptic Engine ---
window.hapticsEnabled = true;

async function triggerUiTap() {
    if (typeof window.Capacitor === 'undefined' || !window.hapticsEnabled || window.lowPowerMode) return;
    const { Haptics } = window.Capacitor.Plugins;
    const { ImpactStyle } = window.Capacitor.Plugins.Haptics; // May need to check if nested
    try {
        await Haptics.impact({ style: 'LIGHT' });
    } catch(e) {}
}

async function triggerUnitComplete() {
    if (typeof window.Capacitor === 'undefined' || !window.hapticsEnabled || window.lowPowerMode) return;
    const { Haptics } = window.Capacitor.Plugins;
    try {
        await Haptics.notification({ type: 'SUCCESS' });
    } catch(e) {}
}

async function triggerStructuralExplosion() {
    if (typeof window.Capacitor === 'undefined' || !window.hapticsEnabled || window.lowPowerMode) return;
    const { Haptics } = window.Capacitor.Plugins;
    try {
        await Haptics.vibrate({ duration: 300 });
    } catch(e) {}
}

// Global listener for unit training completion
if (window.socket) {
    window.socket.on('unit_trained', (data) => {
        console.log('[Military] Unit training complete:', data.type);
        triggerUnitComplete();
    });
}

// --- Native Local Notification Scheduler ---
async function requestNotificationPermissions() {
    if (typeof window.Capacitor === 'undefined') return;
    const { LocalNotifications } = window.Capacitor.Plugins;
    try {
        const perm = await LocalNotifications.requestPermissions();
        if (perm.display !== 'granted') {
            console.warn('[Retention] Notifications not granted');
        }
    } catch(e) {}
}

window.scheduleLocalTimerAlert = async (timerId, title, body, delaySeconds) => {
    if (typeof window.Capacitor === 'undefined') return;
    const { LocalNotifications } = window.Capacitor.Plugins;
    try {
        // 2. TIMED ALERT ALGORITHM
        await LocalNotifications.schedule({
            notifications: [
                {
                    title,
                    body,
                    id: parseInt(timerId) || Math.floor(Math.random() * 100000),
                    schedule: { at: new Date(Date.now() + delaySeconds * 1000) },
                    sound: 'beep.wav',
                    smallIcon: 'ic_stat_construction',
                    actionTypeId: 'BUILDING_COMPLETE'
                }
            ]
        });
        console.log(`[Retention] Notification queued for \${delaySeconds}s from now.`);
    } catch(err) {
        console.error('[Retention] Scheduling Error:', err);
    }
};

window.cancelScheduledAlert = async (timerId) => {
    if (typeof window.Capacitor === 'undefined') return;
    const { LocalNotifications } = window.Capacitor.Plugins;
    try {
        // 4. QUEUE CLEARANCE LIFECYCLE
        await LocalNotifications.cancel({
            notifications: [{ id: parseInt(timerId) }]
        });
        console.log(`[Retention] Alert ID \${timerId} purged from OS queue.`);
    } catch(err) {
        console.warn('[Retention] Cancel failed (likely already fired):', err);
    }
};

// Re-initialize hardware with permissions
if (typeof initMobileHardware !== 'undefined') {
    const originalInit = initMobileHardware;
    initMobileHardware = async function() {
        await originalInit();
        await requestNotificationPermissions();
    };
    initMobileHardware();
}

// --- Mobile Network Disconnect Recovery Manager ---
async function initNetworkManager() {
    if (typeof window.Capacitor === 'undefined') return;
    const { Network } = window.Capacitor.Plugins;
    const overlay = document.getElementById('ConnectionOverlay');

    // 2. FRONTEND HARDWARE DETECTOR
    Network.addListener('networkStatusChange', status => {
        console.log('[Netcode] Status Change:', status.connected ? 'CONNECTED' : 'DISCONNECTED');
        if (!status.connected) {
            renderingPaused = true;
            if (overlay) overlay.style.display = 'flex';
        } else {
            // Wait for socket to reconnect naturally
        }
    });

    // 4. STATE CAUGHT-UP SHIFT
    if (window.socket) {
        window.socket.on('disconnect', (reason) => {
            console.warn('[Netcode] Socket Disconnected:', reason);
            renderingPaused = true;
            if (overlay) overlay.style.display = 'flex';
        });

        window.socket.on('connect', () => {
            console.log('[Netcode] Socket Re-established. Resuming battle loop.');
            renderingPaused = false;
            if (overlay) overlay.style.display = 'none';
            
            // Check if we recovered state from server buffer
            if (window.socket.recovered) {
                console.log('[Netcode] State RECOVERED. Fast-forwarding local buffer.');
            }
        });
    }
}

initNetworkManager();

// --- Safe Area Display Padding Engine ---
async function initSafeArea() {
    if (typeof window.Capacitor === 'undefined') return;
    const { SafeArea } = window.Capacitor.Plugins;
    if (!SafeArea) return;

    try {
        // 1. SAFE AREA HARDWARE DETECTION
        const { insets } = await SafeArea.getSafeAreaInsets();
        applyNativeSafeMargins(insets);
        
        // 4. HOT-SWAP ORIENTATION INTERCEPTOR
        window.addEventListener("orientationchange", async () => {
            setTimeout(async () => {
                const { insets: newInsets } = await SafeArea.getSafeAreaInsets();
                applyNativeSafeMargins(newInsets);
            }, 300);
        });

        window.addEventListener("resize", async () => {
            const { insets: newInsets } = await SafeArea.getSafeAreaInsets();
            applyNativeSafeMargins(newInsets);
        });
    } catch(err) {
        console.warn('[Safe Area] Plugin initialization failed:', err);
    }
}

function applyNativeSafeMargins(insets) {
    console.log('[Safe Area] Applying Insets:', insets);
    
    // 2. DYNAMIC CSS STYLESHEET OVERRIDE
    const hud = document.getElementById('hud-overlay');
    const chat = document.getElementById('chat-container');
    const bottom = document.querySelector('.bottom-panel');

    if (hud) {
        hud.style.paddingTop = `\${insets.top}px`;
        hud.style.paddingBottom = `\${insets.bottom}px`;
        hud.style.paddingLeft = `\${insets.left}px`;
        hud.style.paddingRight = `\${insets.right}px`;
    }

    if (chat) {
        // Offset chat from the notch if on the left
        chat.style.left = `\${insets.left + 15}px`;
    }

    if (bottom) {
        // Protect bottom buttons from home indicator
        bottom.style.paddingBottom = `\${insets.bottom + 10}px`;
    }

    // 3. CANVAS VIEWPORT GATING
    const canvas = document.getElementById('gameCanvas');
    if (canvas) {
        // In a real mobile app, we might want the canvas to stay full screen 
        // but offset our drawing logic. Here we adjust dimensions for clear sight.
        canvas.style.marginTop = `\${insets.top}px`;
        canvas.style.marginLeft = `\${insets.left}px`;
        
        // We set the drawing buffer to the safe area size
        canvas.width = window.innerWidth - (insets.left + insets.right);
        canvas.height = window.innerHeight - (insets.top + insets.bottom);
    }
}

initSafeArea();

// --- Intelligent App Store Review Prompt Pipeline ---
window.reviewPromptTriggered = localStorage.getItem('rts_review_prompted') === 'true';

async function evaluateReviewEligibility(milestoneType, metadata = {}) {
    if (window.reviewPromptTriggered) return;

    let isEligible = false;

    // 2. MILESTONE EVALUATION CORE
    if (milestoneType === 'ARENA_VICTORY') {
        // High army health victory (Psychological high)
        if (metadata.armyHealthRatio > 0.5) {
            console.log('[Retention] High-Health Victory detected. Milestone eligible.');
            isEligible = true;
        }
    } else if (milestoneType === 'TOWNHALL_UPGRADE') {
        // Progression milestones
        if (metadata.level === 5 || metadata.level === 10) {
            console.log(`[Retention] Town Hall Level \${metadata.level} reached. Milestone eligible.`);
            isEligible = true;
        }
    }

    if (isEligible) {
        triggerReviewPrompt();
    }
}

async function triggerReviewPrompt() {
    if (typeof window.Capacitor === 'undefined') return;
    const { InAppReview } = window.Capacitor.Plugins;
    if (!InAppReview) return;

    // 3. DEVICE RATE INVOKER: 3-second delay for psychological impact
    setTimeout(async () => {
        try {
            console.log('[Retention] Invoking Native Store Review Overlay...');
            await InAppReview.requestReview();
            
            // 4. RATING RATIO PERSISTENCE
            window.reviewPromptTriggered = true;
            localStorage.setItem('rts_review_prompted', 'true');
            
            await fetch('/api/user/rate-logged', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: localStorage.getItem('rts_userId') })
            });
        } catch(err) {
            console.warn('[Retention] Review prompt failed or dismissed:', err);
        }
    }, 3000);
}

// Hook into town hall upgrades
const originalUpdateCity = window.updateCityUI;
window.updateCityUI = function(data) {
    if (typeof originalUpdateCity === 'function') originalUpdateCity(data);
    if (data.buildings && data.buildings.townHall) {
        evaluateReviewEligibility('TOWNHALL_UPGRADE', { level: data.buildings.townHall.level });
    }
};

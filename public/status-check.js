/**
 * Dominion Apex - Frontend Status Engine
 */

async function updateNexusStatus() {
    try {
        const res = await fetch('/api/status/health-check');
        if (!res.ok) throw new Error('API Unreachable');
        
        const data = await res.json();
        
        // Update UI Elements
        document.getElementById('player-count').innerText = data.playersOnline.toLocaleString();
        document.getElementById('db-latency').innerText = `${data.infrastructure.mongodb_latency_ms}ms`;
        document.getElementById('ping-val').innerText = `${data.infrastructure.redis_latency_ms}ms`;
        
        const pingBar = document.getElementById('ping-bar');
        const pingPerc = Math.min(100, (data.infrastructure.redis_latency_ms / 200) * 100);
        pingBar.style.width = `${pingPerc}%`;
        
        document.getElementById('ping-us').innerText = `${data.regionalPings.us_east}ms`;
        document.getElementById('ping-eu').innerText = `${data.regionalPings.eu_west}ms`;
        
        document.getElementById('last-updated').innerText = new Date(data.timestamp).toLocaleTimeString();

        // Dynamic Status Badge & Colors
        const badge = document.getElementById('status-badge');
        badge.innerText = data.status.replace('_', ' ');

        if (data.status === 'OPERATIONAL') {
            badge.className = "px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-emerald-500/10 text-emerald-400 border border-emerald-500/50 glow-emerald";
            pingBar.className = "bg-emerald-400 h-full transition-all duration-500";
        } else if (data.status === 'HIGH_LOAD') {
            badge.className = "px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-amber-500/10 text-amber-400 border border-amber-500/50 glow-amber";
            pingBar.className = "bg-amber-400 h-full transition-all duration-500";
        } else {
            badge.className = "px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-red-500/10 text-red-400 border border-red-500/50 glow-red";
            pingBar.className = "bg-red-400 h-full transition-all duration-500";
        }

    } catch (err) {
        console.error('Nexus Status Error:', err);
        const badge = document.getElementById('status-badge');
        badge.innerText = "OFFLINE";
        badge.className = "px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-red-900/20 text-red-600 border border-red-900/50";
    }
}

// Initial fetch
updateNexusStatus();

// 4. FRONTEND LIVE STATS ENGINE: Poll every 15 seconds
setInterval(updateNexusStatus, 15000);
创新

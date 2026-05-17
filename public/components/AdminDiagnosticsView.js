/**
 * AdminDiagnosticsView.js
 * Premium Administrative Performance Watchboard for Server-Side Telemetry.
 */
window.renderAdminDiagnostics = async () => {
    const existing = document.getElementById('admin-diagnostics-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'admin-diagnostics-overlay';
    overlay.className = 'fixed inset-0 bg-black/90 backdrop-blur-2xl z-[10000] p-12 overflow-y-auto flex flex-col gap-8 animate-in fade-in duration-500';
    
    const closeBtn = document.createElement('button');
    closeBtn.className = 'absolute top-8 right-12 text-white/40 hover:text-white text-4xl';
    closeBtn.innerHTML = '&times;';
    closeBtn.onclick = () => overlay.remove();
    overlay.appendChild(closeBtn);

    try {
        const diagRes = await fetch('/api/admin/diagnostics/latest');
        const logsRes = await diagRes.json();
        const logs = Array.isArray(logsRes) ? logsRes : [];

        const fraudRes = await fetch('/api/admin/fraud/logs');
        const fraudLogsRes = await fraudRes.json();
        const fraudLogs = Array.isArray(fraudLogsRes) ? fraudLogsRes : [];
        
        const latest = logs[logs.length - 1] || {};
        const mem = latest.memoryFootprint || { heapUsed: 0, heapTotal: 1 };
        const heapPercent = ((mem.heapUsed / mem.heapTotal) * 100).toFixed(1);

        overlay.innerHTML = `
            <div class="flex justify-between items-end mb-4">
                <div>
                    <h1 class="text-4xl font-black text-white italic tracking-tighter uppercase">Infrastructure Diagnostics</h1>
                    <p class="text-cyan-500 text-xs font-bold uppercase tracking-[0.4em] mt-1">Real-Time Core Performance Stream</p>
                </div>
                <div class="flex gap-4">
                    <div class="px-4 py-2 rounded-xl bg-white/5 border border-white/10 flex flex-col">
                        <span class="text-[8px] text-slate-500 uppercase font-black">Cluster Status</span>
                        <span class="text-emerald-400 font-bold text-sm uppercase">Operational</span>
                    </div>
                </div>
            </div>

            <!-- KPI Tiles -->
            <div class="grid grid-cols-4 gap-6">
                <div class="bg-white/5 border border-white/10 p-6 rounded-3xl flex flex-col justify-between">
                    <span class="text-[10px] text-slate-500 font-black uppercase tracking-widest">Heap Allocation</span>
                    <div class="mt-4">
                        <div class="text-3xl font-black text-white italic">${heapPercent}%</div>
                        <div class="w-full h-1 bg-white/10 rounded-full mt-2 overflow-hidden">
                            <div class="h-full bg-cyan-500" style="width: ${heapPercent}%"></div>
                        </div>
                    </div>
                </div>
                <div class="bg-white/5 border border-white/10 p-6 rounded-3xl flex flex-col justify-between">
                    <span class="text-[10px] text-slate-500 font-black uppercase tracking-widest">Active Sockets</span>
                    <div class="mt-4">
                        <div class="text-3xl font-black text-white italic">${latest.activeConnectionsCount || 0}</div>
                        <div class="text-[10px] text-emerald-500 font-bold mt-1 uppercase tracking-tighter">Concurrent Streams</div>
                    </div>
                </div>
                <div class="bg-white/5 border border-white/10 p-6 rounded-3xl flex flex-col justify-between">
                    <span class="text-[10px] text-slate-500 font-black uppercase tracking-widest">Ticker Heartbeat</span>
                    <div class="mt-4">
                        <div class="text-3xl font-black ${latest.tickerLoopDeltaTimeMs > 38 ? 'text-rose-500' : 'text-white'} italic">${latest.tickerLoopDeltaTimeMs?.toFixed(2) || '33.3'}ms</div>
                        <div class="text-[10px] text-slate-500 font-bold mt-1 uppercase tracking-tighter">Target: 33.33ms</div>
                    </div>
                </div>
                <div class="bg-white/5 border border-white/10 p-6 rounded-3xl flex flex-col justify-between">
                    <span class="text-[10px] text-slate-500 font-black uppercase tracking-widest">Throughput</span>
                    <div class="mt-4">
                        <div class="text-3xl font-black text-white italic">${latest.processedPacketsPerSecond || 0}</div>
                        <div class="text-[10px] text-slate-500 font-bold mt-1 uppercase tracking-tighter">Packets / Sec</div>
                    </div>
                </div>
            </div>

            <!-- Trend Plot Area -->
            <div class="flex-1 min-h-[300px] bg-black/40 border border-white/5 rounded-[2rem] p-8 flex flex-col">
                <div class="flex justify-between items-center mb-8">
                    <h3 class="text-sm font-black text-white uppercase tracking-widest">Memory Allocation Growth (Last 10m)</h3>
                    <div class="flex gap-4 text-[9px] font-bold text-slate-500 uppercase">
                        <div class="flex items-center gap-2"><div class="w-2 h-2 bg-cyan-500 rounded-full"></div> Heap Used</div>
                        <div class="flex items-center gap-2"><div class="w-2 h-2 bg-white/10 rounded-full"></div> Total Limit</div>
                    </div>
                </div>
                
                <div class="flex-1 relative">
                    <svg class="w-full h-full overflow-visible" preserveAspectRatio="none">
                        ${renderTrendLine(logs)}
                    </svg>
                </div>
            </div>

            <!-- Anomalies Console -->
            <div class="grid grid-cols-2 gap-8 h-80">
                <div class="bg-black border border-white/10 rounded-[2rem] flex flex-col overflow-hidden">
                    <div class="p-6 bg-white/5 border-b border-white/5 flex justify-between items-center">
                        <span class="text-xs font-black text-white uppercase tracking-widest">Ticker & Socket Anomalies</span>
                        <span class="text-[10px] text-rose-500 font-black uppercase animate-pulse">Live Feed</span>
                    </div>
                    <div class="flex-1 overflow-y-auto p-6 font-mono text-[11px] space-y-2">
                        ${renderAnomalies(logs)}
                    </div>
                </div>

                <div class="bg-black border border-white/10 rounded-[2rem] flex flex-col overflow-hidden">
                    <div class="p-6 bg-white/5 border-b border-white/5 flex justify-between items-center">
                        <span class="text-xs font-black text-white uppercase tracking-widest">Fraud Watch & Enforcement Ledger</span>
                        <span class="text-[10px] text-amber-500 font-black uppercase">DevSecOps Stream</span>
                    </div>
                    <div class="flex-1 overflow-y-auto p-6 font-mono text-[11px] space-y-2">
                        ${renderFraudLogs(fraudLogs)}
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);
        overlay.appendChild(closeBtn); // Re-append to ensure visibility

    } catch (err) {
        console.error('[Admin] Diagnostics UI Error:', err);
    }
};

function renderTrendLine(logs) {
    if (logs.length < 2) return '';
    const max = Math.max(...logs.map(l => l.memoryFootprint.heapUsed)) * 1.1;
    const points = logs.map((l, i) => {
        const x = (i / (logs.length - 1)) * 100;
        const y = 100 - (l.memoryFootprint.heapUsed / max) * 100;
        return `${x},${y}`;
    }).join(' ');

    return `
        <polyline points="${points}" fill="none" stroke="#06b6d4" stroke-width="2" class="vector-path" vector-effect="non-scaling-stroke" />
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#06b6d4" stop-opacity="0.2"/>
            <stop offset="100%" stop-color="#06b6d4" stop-opacity="0"/>
        </linearGradient>
        <polygon points="0,100 ${points} 100,100" fill="url(#areaGrad)" />
    `;
}

function renderAnomalies(logs) {
    const latest = logs[logs.length - 1] || {};
    const items = [];

    if (latest.tickerLoopDeltaTimeMs && latest.tickerLoopDeltaTimeMs > 38) {
        items.push(`<div class="text-rose-500 bg-rose-500/10 p-2 border border-rose-500/20 rounded-lg">[TICK_DEGRADATION] Heartbeat drift detected: ${latest.tickerLoopDeltaTimeMs.toFixed(2)}ms</div>`);
    }

    latest.thrashingSockets?.forEach(s => {
        items.push(`<div class="text-amber-500 bg-amber-500/10 p-2 border border-amber-500/20 rounded-lg">[THRASHER_ALERT] Socket ${s.socketId} emitting ${s.packetVolumePerSecond} pps (User: ${s.userId})</div>`);
    });

    if (items.length === 0) {
        return `<div class="text-slate-600 italic">No critical anomalies detected in current buffer.</div>`;
    }

    return items.join('');
}

function renderFraudLogs(fraudLogs) {
    if (!fraudLogs || fraudLogs.length === 0) return `<div class="text-slate-600 italic text-center p-8">No security infractions detected in current season.</div>`;

    return fraudLogs.map(log => `
        <div class="p-4 rounded-xl border ${log.actionTaken === 'PERMANENT_BAN' ? 'bg-rose-500/10 border-rose-500/30' : 'bg-amber-500/10 border-amber-500/30'} flex justify-between items-center group mb-2">
            <div>
                <span class="font-black text-white mr-2">[${log.flagType}]</span>
                <span class="text-slate-400">User: ${log.userId?.username || 'Unknown'}</span>
                <div class="text-[10px] text-slate-500 mt-1 uppercase">Risk Score: ${log.riskScore} | Action: ${log.actionTaken}</div>
            </div>
            <div class="opacity-0 group-hover:opacity-100 transition-opacity">
                <button onclick="resolveFraud('${log.userId?._id}', 'UNBAN')" class="bg-emerald-500 text-black px-2 py-1 rounded font-black text-[9px] uppercase hover:scale-105 active:scale-95 transition-all">Verify Safe</button>
            </div>
        </div>
    `).join('');
}

window.resolveFraud = async (userId, action) => {
    if (!confirm(`Execute security override: ${action} for user ${userId}?`)) return;
    try {
        await fetch('/api/admin/fraud/resolve', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, action })
        });
        window.renderAdminDiagnostics();
    } catch (e) {
        console.error('[Fraud] Resolution Error:', e);
    }
};

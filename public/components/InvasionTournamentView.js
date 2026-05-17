/**
 * InvasionTournamentView.js
 * Premium Dark-Mode Scoreboard for Cross-Server Faction Warfare.
 */
window.showInvasionTournament = async () => {
    const res = await fetch('/api/invasion/tournament-summary');
    if (!res.ok) return console.error('Failed to fetch tournament data');
    const data = await res.json();

    const existing = document.getElementById('tournament-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'tournament-overlay';
    overlay.className = 'fixed inset-0 bg-slate-950/95 backdrop-blur-2xl z-[6000] flex items-center justify-center p-4 md:p-12 animate-in fade-in duration-500';

    const homeServerId = 'SERVER_01'; // Simulated local context
    const homePoints = data.serverTotals[homeServerId] || 0;
    const invaderId = Object.keys(data.serverTotals).find(id => id !== homeServerId);
    const invaderPoints = data.serverTotals[invaderId] || 0;
    const totalPoints = homePoints + invaderPoints || 1;
    const homePercent = (homePoints / totalPoints) * 100;

    let html = `
        <div class="bg-slate-900 border-2 border-white/10 w-full max-w-5xl rounded-[40px] shadow-[0_0_100px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col h-[90vh]">
            <!-- Header & Tug-of-War -->
            <div class="p-12 bg-gradient-to-b from-white/5 to-transparent border-b border-white/5">
                <div class="flex justify-between items-end mb-10">
                    <div>
                        <h2 class="text-4xl font-black text-white uppercase tracking-tighter italic">Frontier Invasion</h2>
                        <p class="text-slate-500 text-xs font-bold uppercase tracking-[0.3em] mt-2">Server vs Server Tournament</p>
                    </div>
                    <div class="text-right">
                        <div id="tournament-countdown" class="text-3xl font-mono text-amber-500 font-bold tabular-nums">00:00:00</div>
                        <p class="text-slate-500 text-[10px] font-black uppercase tracking-widest mt-1">Time Remaining</p>
                    </div>
                </div>

                <!-- Server Tug-of-War Bar -->
                <div class="space-y-4">
                    <div class="flex justify-between text-[11px] font-black uppercase tracking-widest">
                        <span class="text-blue-400">Our Realm (${homePoints.toLocaleString()})</span>
                        <span class="text-rose-500">Invaders (${invaderPoints.toLocaleString()})</span>
                    </div>
                    <div class="h-6 bg-black/40 rounded-full overflow-hidden flex p-1 border border-white/5">
                        <div class="h-full bg-blue-500 rounded-full transition-all duration-1000 shadow-[0_0_20px_rgba(59,130,246,0.5)]" style="width: ${homePercent}%"></div>
                        <div class="h-full bg-rose-600 rounded-full transition-all duration-1000 shadow-[0_0_20px_rgba(225,29,72,0.5)] flex-1"></div>
                    </div>
                </div>
            </div>

            <!-- Alliance Rankings Grid -->
            <div class="flex-1 overflow-y-auto p-12 space-y-6 scrollbar-hide">
                <h3 class="text-xs font-black text-slate-500 uppercase tracking-[0.4em] mb-8">Top Alliance Contributors</h3>
                
                <div class="grid gap-4">
                    ${data.rankings.map(a => {
                        const isHome = a.serverOriginId === homeServerId;
                        const rankStyles = {
                            1: 'border-amber-400/50 bg-amber-400/5 shadow-[0_0_30px_rgba(245,158,11,0.1)]',
                            2: 'border-slate-300/50 bg-slate-300/5',
                            3: 'border-amber-800/50 bg-amber-800/5'
                        }[a.rank] || 'border-white/5 bg-white/5';

                        const rankIcon = { 1: '🥇', 2: '🥈', 3: '🥉' }[a.rank] || `#${a.rank}`;

                        return `
                            <div class="flex items-center gap-6 p-6 rounded-3xl border-2 ${rankStyles} transition-all hover:scale-[1.01]">
                                <div class="w-12 text-center font-black text-lg ${a.rank <= 3 ? 'text-white' : 'text-slate-600'}">${rankIcon}</div>
                                
                                <div class="flex-1 flex items-center gap-4">
                                    <div class="px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-tighter ${isHome ? 'bg-blue-500/20 text-blue-400' : 'bg-rose-500/20 text-rose-400'} border ${isHome ? 'border-blue-500/30' : 'border-rose-500/30'}">
                                        ${a.serverOriginId}
                                    </div>
                                    <span class="text-xl font-black text-white tracking-tight italic uppercase">${a.allianceTag}</span>
                                </div>

                                <div class="text-right">
                                    <div class="text-2xl font-black text-white tabular-nums">${a.warPoints.toLocaleString()}</div>
                                    <div class="text-[9px] text-slate-500 font-bold uppercase tracking-widest">War Points</div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>

            <!-- Footer Action -->
            <div class="p-10 bg-black/20 border-t border-white/5 flex justify-center">
                <button onclick="document.getElementById('tournament-overlay').remove()" class="px-12 py-4 bg-white/5 hover:bg-white/10 text-white font-black text-xs tracking-[0.3em] uppercase rounded-2xl transition-all border border-white/10">Close Scoreboard</button>
            </div>
        </div>
    `;

    overlay.innerHTML = html;
    document.body.appendChild(overlay);

    // Countdown Logic
    const endsAt = new Date(data.endsAt).getTime();
    const timer = setInterval(() => {
        const now = Date.now();
        const diff = endsAt - now;
        
        if (diff <= 0) {
            clearInterval(timer);
            const el = document.getElementById('tournament-countdown');
            if (el) el.innerText = "EVENT CONCLUDED";
            return;
        }

        const h = Math.floor(diff / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        const s = Math.floor((diff % 60000) / 1000);
        
        const el = document.getElementById('tournament-countdown');
        if (el) el.innerText = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    }, 1000);
};

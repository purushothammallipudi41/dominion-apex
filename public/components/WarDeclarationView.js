/**
 * WarDeclarationView Component
 * High-contrast visual competitive dashboard
 */

window.renderWarDashboard = async (allianceTag) => {
    const container = document.getElementById('war-dashboard-container');
    if (!container) return;

    try {
        const res = await fetch(\`/api/war/status?allianceTag=\${allianceTag}\`);
        const war = await res.json();

        if (!war) {
            container.innerHTML = \`
                <div class="max-w-4xl w-full bg-slate-900 border-2 border-slate-800 rounded-[3rem] p-12 text-center">
                    <div class="mb-8 opacity-20 text-9xl">⚔️</div>
                    <h2 class="text-4xl font-black text-white uppercase italic mb-4">No Active Declarations</h2>
                    <p class="text-slate-500 mb-12 uppercase tracking-widest text-xs">The overworld is currently in a state of fragile peace.</p>
                    
                    <div class="grid grid-cols-2 gap-8">
                        <div class="bg-black/30 p-8 rounded-3xl border border-white/5 hover:border-cyan-500/30 transition-all group">
                            <span class="text-cyan-400 text-[10px] font-bold tracking-[0.4em] block mb-4 uppercase">Automated Matchmaking</span>
                            <button onclick="enterMatchmaking('\${allianceTag}')" class="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-4 rounded-xl transition-all">FIND RIVAL ALLIANCE</button>
                        </div>
                        <div class="bg-black/30 p-8 rounded-3xl border border-white/5 hover:border-red-500/30 transition-all group">
                            <span class="text-red-400 text-[10px] font-bold tracking-[0.4em] block mb-4 uppercase">Manual Declaration</span>
                            <input id="target-tag-input" type="text" placeholder="ENTER ALLIANCE TAG" class="w-full bg-slate-800 border-none text-white p-4 rounded-xl mb-4 text-center font-bold tracking-widest">
                            <button onclick="declareWar('\${allianceTag}')" class="w-full bg-red-600 hover:bg-red-500 text-white font-bold py-4 rounded-xl transition-all">ISSUE CHALLENGE</button>
                        </div>
                    </div>
                </div>
            \`;
            return;
        }

        const totalScore = war.warScore.challenger + war.warScore.target || 1;
        const challengerPercent = (war.warScore.challenger / totalScore) * 100;
        const targetPercent = (war.warScore.target / totalScore) * 100;

        container.innerHTML = \`
            <div class="max-w-5xl w-full bg-slate-950 border-4 border-red-600/30 rounded-[4rem] p-12 shadow-[0_0_120px_rgba(220,38,38,0.15)] relative overflow-hidden">
                <div class="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-red-600 via-transparent to-red-600"></div>
                
                <!-- Matchup Header -->
                <div class="flex justify-between items-center mb-16 px-8">
                    <div class="text-center">
                        <span class="text-red-600 text-[10px] font-black uppercase tracking-[0.5em] block mb-4">Challenger</span>
                        <h2 class="text-6xl font-black text-white italic tracking-tighter">[\${war.challengerTag}]</h2>
                    </div>
                    <div class="text-center">
                        <div class="text-4xl font-black text-red-600 mb-2 italic">VS</div>
                        <div class="text-slate-500 text-[10px] font-bold uppercase tracking-widest" id="war-countdown">00:00:00</div>
                    </div>
                    <div class="text-center">
                        <span class="text-slate-500 text-[10px] font-black uppercase tracking-[0.5em] block mb-4">Target</span>
                        <h2 class="text-6xl font-black text-white italic tracking-tighter">[\${war.targetTag}]</h2>
                    </div>
                </div>

                <!-- War Score Tug-of-War -->
                <div class="mb-16">
                    <div class="flex justify-between text-xs font-bold uppercase tracking-widest mb-4 px-2">
                        <span class="text-white">DOMINANCE: \${Math.round(challengerPercent)}%</span>
                        <span class="text-slate-500">RESISTANCE: \${Math.round(targetPercent)}%</span>
                    </div>
                    <div class="h-6 bg-slate-900 rounded-full overflow-hidden flex border-2 border-white/5">
                        <div style="width:\${challengerPercent}%" class="bg-red-600 shadow-[0_0_20px_rgba(220,38,38,0.5)] transition-all duration-1000"></div>
                        <div style="width:\${targetPercent}%" class="bg-slate-700 transition-all duration-1000"></div>
                    </div>
                </div>

                <!-- Live Metrics Grid -->
                <div class="grid grid-cols-2 gap-12 text-center">
                    <div class="bg-red-600/5 p-8 rounded-3xl border border-red-600/20">
                        <span class="text-red-500 text-[10px] font-bold uppercase tracking-widest block mb-2">Challenger Score</span>
                        <span class="text-6xl font-black text-white font-mono">\${war.warScore.challenger.toLocaleString()}</span>
                    </div>
                    <div class="bg-slate-800/20 p-8 rounded-3xl border border-white/10">
                        <span class="text-slate-500 text-[10px] font-bold uppercase tracking-widest block mb-2">Target Score</span>
                        <span class="text-6xl font-black text-white font-mono">\${war.warScore.target.toLocaleString()}</span>
                    </div>
                </div>

                <p class="text-center text-slate-600 text-[10px] font-bold uppercase tracking-[0.4em] mt-12 italic">Official Seasonal Conflict sanctioned by the Council of Shards</p>
            </div>
        \`;
        
        startWarCountdown(war.endsAt);
    } catch (err) {
        console.error('War Dashboard Load Error:', err);
    }
};

window.enterMatchmaking = async (allianceTag) => {
    const res = await fetch('/api/war/queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ allianceTag })
    });
    if (res.ok) alert('Entered Matchmaking Queue. Searching for rival...');
};

window.declareWar = async (allianceTag) => {
    const targetTag = document.getElementById('target-tag-input').value;
    const res = await fetch('/api/war/declare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: localStorage.getItem('rts_userId'), allianceTag, targetTag })
    });
    if (res.ok) {
        alert('WAR DECLARED!');
        window.renderWarDashboard(allianceTag);
    } else {
        const data = await res.json();
        alert('Error: ' + data.msg);
    }
};

function startWarCountdown(endTime) {
    const el = document.getElementById('war-countdown');
    const update = () => {
        const diff = new Date(endTime) - new Date();
        if (diff <= 0) {
            el.innerText = 'CONCLUDED';
            return;
        }
        const h = Math.floor(diff / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        const s = Math.floor((diff % 60000) / 1000);
        el.innerText = \`\${h.toString().padStart(2, '0')}:\${m.toString().padStart(2, '0')}:\${s.toString().padStart(2, '0')}\`;
        setTimeout(update, 1000);
    };
    update();
}


class DividendMonitor {
    constructor() {
        this.isOpen = false;
        this.data = null;
        this.countdownInterval = null;
        
        this.initDOM();
        this.bindEvents();
    }

    initDOM() {
        const root = document.getElementById('dividend-monitor-root');
        if (!root) return;
        
        root.innerHTML = \`
            <div id="dividend-monitor-overlay" class="hidden fixed inset-0 bg-slate-950/90 backdrop-blur-sm z-[20000] pointer-events-auto items-center justify-center p-8 transition-all">
                
                <div class="w-full max-w-6xl bg-slate-900 border border-slate-700 shadow-2xl rounded-2xl flex flex-col h-[85vh] overflow-hidden">
                    
                    <!-- Header -->
                    <div class="px-8 py-6 border-b border-slate-800 flex justify-between items-center bg-slate-900">
                        <div>
                            <h2 class="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-500 tracking-tighter">ALLIANCE DIVIDEND FORECAST</h2>
                            <p class="text-slate-500 text-xs uppercase tracking-widest mt-1 font-bold">Projected Weekly Revenue Redistribution</p>
                        </div>
                        <button id="close-dividend-btn" class="text-slate-500 hover:text-white text-3xl transition-colors">✕</button>
                    </div>

                    <!-- Countdown Header -->
                    <div class="bg-slate-800/50 px-8 py-4 border-b border-slate-800 flex justify-between items-center">
                        <div class="flex items-center gap-6">
                            <div class="flex flex-col">
                                <span class="text-slate-500 text-[10px] uppercase font-bold tracking-widest">Next Payout In</span>
                                <span id="dividend-countdown" class="text-xl font-mono text-cyan-400">00:00:00:00</span>
                            </div>
                            <div class="h-8 w-px bg-slate-700"></div>
                            <div class="flex flex-col">
                                <span class="text-slate-500 text-[10px] uppercase font-bold tracking-widest">Redistribution Rate</span>
                                <span id="dividend-rate" class="text-xl font-bold text-white">0%</span>
                            </div>
                        </div>
                        <button id="refresh-dividend-btn" class="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded font-bold text-xs transition-colors">REFRESH PROJECTION</button>
                    </div>

                    <div class="flex-1 overflow-y-auto p-8 flex flex-col gap-8">
                        
                        <!-- Payout Pool Metrics -->
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div class="bg-slate-800/30 border border-slate-800 rounded-xl p-6 flex items-center gap-4">
                                <div class="text-3xl">🪙</div>
                                <div>
                                    <span class="text-slate-500 text-[10px] uppercase font-bold block">Est. Gold Pool</span>
                                    <span id="pool-gold" class="text-2xl font-black text-amber-400">0</span>
                                </div>
                            </div>
                            <div class="bg-slate-800/30 border border-slate-800 rounded-xl p-6 flex items-center gap-4">
                                <div class="text-3xl">⛓️</div>
                                <div>
                                    <span class="text-slate-500 text-[10px] uppercase font-bold block">Est. Iron Pool</span>
                                    <span id="pool-iron" class="text-2xl font-black text-slate-300">0</span>
                                </div>
                            </div>
                            <div class="bg-slate-800/30 border border-slate-800 rounded-xl p-6 flex items-center gap-4">
                                <div class="text-3xl">🪵</div>
                                <div>
                                    <span class="text-slate-500 text-[10px] uppercase font-bold block">Est. Timber Pool</span>
                                    <span id="pool-timber" class="text-2xl font-black text-emerald-600">0</span>
                                </div>
                            </div>
                        </div>

                        <!-- Projected Returns Ledger -->
                        <div class="bg-slate-800/20 border border-slate-800 rounded-xl overflow-hidden shadow-inner">
                            <table class="w-full text-left text-sm text-slate-300">
                                <thead class="text-xs uppercase bg-slate-800 text-slate-400 sticky top-0">
                                    <tr>
                                        <th class="px-6 py-4 font-bold tracking-widest">Member</th>
                                        <th class="px-6 py-4 font-bold tracking-widest">Contribution Vol</th>
                                        <th class="px-6 py-4 font-bold tracking-widest">Redistribution %</th>
                                        <th class="px-6 py-4 font-bold tracking-widest text-right">Proj. Gold</th>
                                        <th class="px-6 py-4 font-bold tracking-widest text-right">Proj. Iron</th>
                                        <th class="px-6 py-4 font-bold tracking-widest text-right">Proj. Timber</th>
                                    </tr>
                                </thead>
                                <tbody id="dividend-projection-body" class="divide-y divide-slate-800">
                                    <!-- Dynamic Rows -->
                                </tbody>
                            </table>
                        </div>

                    </div>
                </div>
            </div>
        \`;

        // Create floating button if not exists
        if (!document.getElementById('open-dividend-btn')) {
            const btn = document.createElement('button');
            btn.id = 'open-dividend-btn';
            btn.className = 'fixed right-5 bottom-20 bg-emerald-600 hover:bg-emerald-500 text-white p-4 rounded-full shadow-2xl z-[15000] transition-all transform hover:scale-110 flex items-center justify-center';
            btn.innerHTML = '<span class="text-2xl">📈</span>';
            btn.title = "Dividend Forecast";
            document.body.appendChild(btn);
        }
    }

    bindEvents() {
        document.getElementById('open-dividend-btn').addEventListener('click', () => this.open());
        document.getElementById('close-dividend-btn').addEventListener('click', () => this.close());
        document.getElementById('refresh-dividend-btn').addEventListener('click', () => this.fetchProjections());
    }

    open() {
        this.isOpen = true;
        document.getElementById('dividend-monitor-overlay').classList.remove('hidden');
        document.getElementById('dividend-monitor-overlay').classList.add('flex');
        this.fetchProjections();
        this.startCountdown();
    }

    close() {
        this.isOpen = false;
        document.getElementById('dividend-monitor-overlay').classList.add('hidden');
        document.getElementById('dividend-monitor-overlay').classList.remove('flex');
        if (this.countdownInterval) clearInterval(this.countdownInterval);
    }

    async fetchProjections() {
        const userId = localStorage.getItem('rts_userId');
        if (!userId) return;

        try {
            const res = await fetch('/api/tax/dividend-projection', {
                headers: { 'x-user-id': userId }
            });
            if (!res.ok) throw new Error('Failed to fetch projections');
            
            this.data = await res.json();
            this.render();
        } catch (err) {
            console.error('[DividendMonitor] Error:', err);
        }
    }

    startCountdown() {
        if (this.countdownInterval) clearInterval(this.countdownInterval);
        
        const update = () => {
            const now = new Date();
            const nextSunday = new Date();
            nextSunday.setDate(now.getDate() + (7 - now.getDay()) % 7);
            if (now.getDay() === 0 && now.getHours() >= 0) nextSunday.setDate(nextSunday.getDate() + 7);
            nextSunday.setHours(0, 0, 0, 0);

            const diff = nextSunday - now;
            const days = Math.floor(diff / 86400000);
            const hours = Math.floor((diff % 86400000) / 3600000);
            const mins = Math.floor((diff % 3600000) / 60000);
            const secs = Math.floor((diff % 60000) / 1000);

            document.getElementById('dividend-countdown').textContent = 
                \`\${days.toString().padStart(2, '0')}d \${hours.toString().padStart(2, '0')}:\${mins.toString().padStart(2, '0')}:\${secs.toString().padStart(2, '0')}\`;
        };

        update();
        this.countdownInterval = setInterval(update, 1000);
    }

    render() {
        if (!this.data) return;

        document.getElementById('dividend-rate').textContent = \`\${(this.data.dividendPayoutPercentage * 100).toFixed(0)}%\`;
        document.getElementById('pool-gold').textContent = Math.floor(this.data.payoutPool.gold).toLocaleString();
        document.getElementById('pool-iron').textContent = Math.floor(this.data.payoutPool.iron).toLocaleString();
        document.getElementById('pool-timber').textContent = Math.floor(this.data.payoutPool.timber).toLocaleString();

        const body = document.getElementById('dividend-projection-body');
        body.innerHTML = '';

        if (this.data.projections.length === 0) {
            body.innerHTML = '<tr><td colspan="6" class="px-6 py-12 text-center text-slate-500 italic uppercase tracking-widest">No member contributions recorded this cycle</td></tr>';
            return;
        }

        this.data.projections.forEach(p => {
            const isMe = p.userId === localStorage.getItem('rts_userId');
            body.innerHTML += \`
                <tr class="\${isMe ? 'bg-emerald-950/20' : 'hover:bg-slate-800/30'} transition-colors">
                    <td class="px-6 py-4">
                        <span class="font-bold \${isMe ? 'text-emerald-400' : 'text-white'}">\${p.username}</span>
                        \${isMe ? '<span class="ml-2 text-[10px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-500/30">YOU</span>' : ''}
                    </td>
                    <td class="px-6 py-4 text-slate-400">\${Math.floor(p.contributionVolume).toLocaleString()}</td>
                    <td class="px-6 py-4">
                        <div class="flex items-center gap-3">
                            <div class="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                <div class="h-full bg-emerald-500" style="width: \${p.contributionShare * 100}%"></div>
                            </div>
                            <span class="text-xs font-mono">\${(p.contributionShare * 100).toFixed(1)}%</span>
                        </div>
                    </td>
                    <td class="px-6 py-4 text-right font-bold text-amber-400">+\${p.projectedGold.toLocaleString()}</td>
                    <td class="px-6 py-4 text-right font-bold text-slate-300">+\${p.projectedIron.toLocaleString()}</td>
                    <td class="px-6 py-4 text-right font-bold text-emerald-500">+\${p.projectedTimber.toLocaleString()}</td>
                </tr>
            \`;
        });
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.dividendMonitor = new DividendMonitor();
});


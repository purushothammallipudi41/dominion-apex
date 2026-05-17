/**
 * AllianceGiftTelemetryView.js
 * Officer-Only Analytics Dashboard for Tracking Faction Gift Contributions.
 */
window.renderAllianceGiftTelemetry = async () => {
    const existing = document.getElementById('alliance-telemetry-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'alliance-telemetry-overlay';
    overlay.className = 'fixed inset-0 bg-[#0b0e14]/98 backdrop-blur-3xl z-[7000] p-12 overflow-y-auto animate-in fade-in zoom-in duration-300';
    
    const closeBtn = document.createElement('button');
    closeBtn.className = 'absolute top-8 right-12 text-white/40 hover:text-white text-4xl font-light';
    closeBtn.innerHTML = '&times;';
    closeBtn.onclick = () => overlay.remove();
    overlay.appendChild(closeBtn);

    try {
        const userId = localStorage.getItem('rts_userId');
        const res = await fetch('/api/alliance/gift-telemetry', {
            headers: { 'x-user-id': userId }
        });
        const data = await res.json();

        if (res.status === 403) {
            overlay.innerHTML = `
                <div class="h-full flex flex-center flex-col items-center justify-center">
                    <span class="text-6xl mb-6">🚫</span>
                    <h2 class="text-white text-2xl font-black uppercase">Unauthorized</h2>
                    <p class="text-slate-500 mt-2 font-bold uppercase tracking-widest text-xs">${data.msg}</p>
                </div>
            `;
            document.body.appendChild(overlay);
            overlay.appendChild(closeBtn);
            return;
        }

        overlay.innerHTML = `
            <div class="max-w-6xl mx-auto">
                <div class="flex justify-between items-start mb-16">
                    <div>
                        <h1 class="text-5xl font-black text-white italic tracking-tighter uppercase">Faction Logistics Terminal</h1>
                        <p class="text-amber-500 text-[10px] font-bold uppercase tracking-[0.4em] mt-1">Audit Stream: ${data.seasonId}</p>
                    </div>
                    <button onclick="exportSeasonLedger()" class="bg-white/5 border border-white/10 text-white font-black px-6 py-3 rounded-xl hover:bg-white/10 text-xs uppercase tracking-tighter transition-all">
                        Export Season Ledger
                    </button>
                </div>

                <!-- KPI Tiles -->
                <div class="grid grid-cols-3 gap-8 mb-16">
                    <div class="bg-white/5 border border-white/10 p-8 rounded-[2rem]">
                        <span class="text-slate-500 text-[10px] font-black uppercase tracking-widest block mb-2">Gifts Generated</span>
                        <div class="text-white text-5xl font-black italic">${data.totalGiftsGeneratedCount || 0}</div>
                        <p class="text-[8px] text-emerald-500 font-bold uppercase tracking-widest mt-2">Active Faction Velocity</p>
                    </div>
                    <div class="bg-white/5 border border-white/10 p-8 rounded-[2rem]">
                        <span class="text-slate-500 text-[10px] font-black uppercase tracking-widest block mb-2">Team Value Points</span>
                        <div class="text-amber-400 text-5xl font-black italic">${data.totalEstimatedValuePoints || 0}</div>
                        <p class="text-[8px] text-amber-500/50 font-bold uppercase tracking-widest mt-2">Collective Economic Weight</p>
                    </div>
                    <div class="bg-white/5 border border-white/10 p-8 rounded-[2rem]">
                        <span class="text-slate-500 text-[10px] font-black uppercase tracking-widest block mb-2">Vault Level Progression</span>
                        <div class="h-4 bg-black/40 rounded-full mt-4 overflow-hidden border border-white/5">
                            <div class="h-full bg-gradient-to-r from-amber-600 to-amber-400" style="width: ${Math.min(100, (data.totalEstimatedValuePoints / 5000) * 100)}%"></div>
                        </div>
                        <p class="text-[8px] text-slate-500 font-bold uppercase tracking-widest mt-4">Next Goal: 5,000 Points</p>
                    </div>
                </div>

                <!-- Member Table -->
                <div class="bg-white/5 border border-white/10 rounded-[2.5rem] overflow-hidden">
                    <table class="w-full text-left">
                        <thead>
                            <tr class="border-b border-white/10 bg-white/5">
                                <th class="p-8 text-[10px] font-black text-slate-500 uppercase tracking-widest">Rank</th>
                                <th class="p-8 text-[10px] font-black text-slate-500 uppercase tracking-widest">Commander</th>
                                <th class="p-8 text-[10px] font-black text-slate-500 uppercase tracking-widest">Bronze</th>
                                <th class="p-8 text-[10px] font-black text-slate-500 uppercase tracking-widest">Silver</th>
                                <th class="p-8 text-[10px] font-black text-slate-500 uppercase tracking-widest">Gold</th>
                                <th class="p-8 text-[10px] font-black text-slate-500 uppercase tracking-widest">Platinum</th>
                                <th class="p-8 text-[10px] font-black text-slate-500 uppercase tracking-widest">Total Points</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${data.memberContributions?.map((m, i) => `
                                <tr class="border-b border-white/5 hover:bg-white/5 transition-colors">
                                    <td class="p-8 text-white/20 font-black italic text-2xl">#${i + 1}</td>
                                    <td class="p-8 font-black text-white uppercase tracking-tighter">${m.username}</td>
                                    <td class="p-8 text-orange-900 font-bold">${m.bronzeDropped || 0}</td>
                                    <td class="p-8 text-slate-400 font-bold">${m.silverDropped || 0}</td>
                                    <td class="p-8 text-amber-500 font-bold">${m.goldDropped || 0}</td>
                                    <td class="p-8 text-cyan-400 font-bold">${m.platinumDropped || 0}</td>
                                    <td class="p-8 text-white font-black italic text-xl underline decoration-amber-500 decoration-2 underline-offset-8">${m.cumulativePoints || 0}</td>
                                </tr>
                            `).join('') || `<tr><td colspan="7" class="p-20 text-center text-slate-500 font-bold uppercase tracking-widest text-xs">No active contributions recorded.</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);
        overlay.appendChild(closeBtn);

    } catch (err) {
        console.error('[AllianceTelemetry] UI Initialization Error:', err);
    }
};

window.exportSeasonLedger = () => {
    alert('Logistics ledger exported to Faction Command Buffer (Clipboard Mock).');
};

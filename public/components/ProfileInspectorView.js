/**
 * ProfileInspectorView.js
 * Premium Dark-Mode Player Profile Inspector.
 */
window.renderProfileInspector = (data) => {
    const existing = document.getElementById('profile-inspector-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'profile-inspector-overlay';
    overlay.className = 'fixed inset-0 bg-black/80 backdrop-blur-xl z-[7000] flex items-center justify-center p-6 animate-in fade-in duration-300';
    
    // Close on backdrop click
    overlay.onclick = (e) => {
        if (e.target === overlay) overlay.remove();
    };

    const isHighVip = data.vipLevel >= 5;

    const html = `
        <div class="bg-slate-900 border border-white/10 w-full max-w-lg rounded-[2.5rem] shadow-[0_0_100px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col animate-in zoom-in-95 duration-300">
            <!-- Header Section -->
            <div class="relative p-8 bg-gradient-to-b from-white/5 to-transparent border-b border-white/5 flex flex-col items-center">
                <button onclick="document.getElementById('profile-inspector-overlay').remove()" class="absolute top-6 right-6 text-white/20 hover:text-white transition-colors">
                    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>

                <div class="relative group">
                    <div class="w-32 h-32 rounded-full overflow-hidden border-4 ${isHighVip ? 'border-amber-400 shadow-[0_0_30px_rgba(251,191,36,0.4)]' : 'border-white/10'} transition-transform group-hover:scale-105 duration-500">
                        <img src="${data.avatarUrl}" class="w-full h-full object-cover">
                    </div>
                    ${isHighVip ? '<div class="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-amber-400 text-black text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest shadow-lg">ELITE VIP</div>' : ''}
                </div>

                <h2 class="mt-6 text-3xl font-black text-white italic tracking-tighter uppercase">${data.username}</h2>
                <div class="flex items-center gap-2 mt-2">
                    <span class="px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-[10px] font-black text-amber-500 tracking-[0.2em] uppercase">
                        [${data.allianceTag || 'NO ALLIANCE'}]
                    </span>
                    <span class="text-slate-500 text-[10px] font-bold uppercase tracking-widest">Commander</span>
                </div>
            </div>

            <!-- Stats Grid -->
            <div class="p-8 grid grid-cols-2 gap-4">
                <!-- Total Active Forces -->
                <div class="bg-white/5 border border-white/5 p-5 rounded-3xl flex flex-col justify-between transition-all hover:bg-white/[0.07]">
                    <div class="flex justify-between items-start">
                        <span class="text-[9px] font-black text-slate-500 uppercase tracking-widest">Active Forces</span>
                        <span class="text-xl">⚔️</span>
                    </div>
                    <div class="mt-4">
                        <div class="text-2xl font-black text-white tabular-nums">${data.activeForces.total.toLocaleString()}</div>
                        <div class="flex gap-2 mt-1 opacity-60">
                            <span class="text-[9px] font-bold">INF: ${data.activeForces.infantry}</span>
                            <span class="text-[9px] font-bold">CAV: ${data.activeForces.cavalry}</span>
                            <span class="text-[9px] font-bold">ARC: ${data.activeForces.archers}</span>
                        </div>
                    </div>
                </div>

                <!-- Force Power Ranking -->
                <div class="bg-white/5 border border-white/5 p-5 rounded-3xl flex flex-col justify-between transition-all hover:bg-white/[0.07]">
                    <div class="flex justify-between items-start">
                        <span class="text-[9px] font-black text-slate-500 uppercase tracking-widest">Power Rank</span>
                        <span class="text-xl">👑</span>
                    </div>
                    <div class="mt-4">
                        <div class="text-2xl font-black text-amber-400 tabular-nums">#${data.forceRanking.toLocaleString()}</div>
                        <div class="text-[9px] font-bold text-slate-500 uppercase tracking-tighter mt-1">Global Standing</div>
                    </div>
                </div>

                <!-- Force Kills -->
                <div class="bg-white/5 border border-white/5 p-5 rounded-3xl flex flex-col justify-between transition-all hover:bg-white/[0.07]">
                    <div class="flex justify-between items-start">
                        <span class="text-[9px] font-black text-slate-500 uppercase tracking-widest">Lifetime Kills</span>
                        <span class="text-xl">💀</span>
                    </div>
                    <div class="mt-4">
                        <div class="text-2xl font-black text-rose-500 tabular-nums">${data.lifetimeKills.toLocaleString()}</div>
                        <div class="text-[9px] font-bold text-slate-500 uppercase tracking-tighter mt-1">Confirmed Casualties</div>
                    </div>
                </div>

                <!-- Kill Ranking -->
                <div class="bg-white/5 border border-white/5 p-5 rounded-3xl flex flex-col justify-between transition-all hover:bg-white/[0.07]">
                    <div class="flex justify-between items-start">
                        <span class="text-[9px] font-black text-slate-500 uppercase tracking-widest">Lethality Rank</span>
                        <span class="text-xl">🩸</span>
                    </div>
                    <div class="mt-4">
                        <div class="text-2xl font-black text-white tabular-nums">#${data.killRanking.toLocaleString()}</div>
                        <div class="text-[9px] font-bold text-slate-500 uppercase tracking-tighter mt-1">Global Lethality</div>
                    </div>
                </div>
            </div>

            <!-- Footer Action -->
            <div class="p-8 pt-0 flex gap-4">
                <button class="flex-1 py-4 bg-white/5 hover:bg-white/10 text-white font-black text-[10px] tracking-[0.2em] uppercase rounded-2xl transition-all border border-white/10">Message</button>
                <button onclick="window.showRallyPanel(${data.x}, ${data.y}); document.getElementById('profile-inspector-overlay').remove()" class="flex-1 py-4 bg-indigo-500 hover:bg-indigo-400 text-white font-black text-[10px] tracking-[0.2em] uppercase rounded-2xl transition-all shadow-lg shadow-indigo-500/20">Rally Forces</button>
                <button class="flex-1 py-4 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 font-black text-[10px] tracking-[0.2em] uppercase rounded-2xl transition-all border border-rose-500/20">Add Bounty</button>
            </div>
        </div>
    `;

    overlay.innerHTML = html;
    document.body.appendChild(overlay);
};

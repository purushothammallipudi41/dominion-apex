function renderContributionLeaderboard(data) {
    const sorted = [...data].sort((a, b) => b.pointsThisWeek - a.pointsThisWeek);
    const top3 = sorted.slice(0, 3);
    const others = sorted.slice(3);

    const modal = document.createElement('div');
    modal.id = 'contribution-modal';
    modal.className = 'fixed inset-0 z-[20000] flex items-center justify-center bg-black/90 backdrop-blur-xl pointer-events-auto';
    
    modal.innerHTML = `
        <div class="bg-slate-900 border-2 border-amber-500/50 rounded-3xl p-8 max-w-5xl w-full h-[800px] flex flex-col shadow-[0_0_100px_rgba(245,158,11,0.1)]">
            <div class="flex justify-between items-center mb-10">
                <div>
                    <h2 class="text-3xl font-black text-white italic tracking-tighter">ALLIANCE CONTRIBUTION HONORS</h2>
                    <p class="text-[10px] text-amber-500 uppercase tracking-widest mt-1 font-bold">Weekly reset every Sunday at Midnight</p>
                </div>
                <div class="flex items-center gap-4">
                    <div id="reset-countdown" class="text-xs font-mono text-slate-500 bg-black/40 px-3 py-1 rounded-full border border-white/5">
                        RESET IN: --h --m --s
                    </div>
                    <button onclick="this.closest('#contribution-modal').remove()" class="text-slate-500 hover:text-white text-2xl">&times;</button>
                </div>
            </div>

            <!-- Top Podiums -->
            <div class="flex justify-center items-end gap-6 mb-12 h-64">
                ${renderPodium(top3[1], 'bg-slate-300', 'SILVER', 'h-48')}
                ${renderPodium(top3[0], 'bg-amber-400', 'GOLD', 'h-64')}
                ${renderPodium(top3[2], 'bg-amber-700', 'BRONZE', 'h-40')}
            </div>

            <!-- Granular Table -->
            <div class="flex-1 overflow-y-auto rounded-2xl border border-white/5 bg-black/20">
                <table class="w-full text-left text-xs">
                    <thead class="sticky top-0 bg-slate-800 text-slate-400 uppercase tracking-widest text-[9px]">
                        <tr>
                            <th class="p-4">Rank</th>
                            <th class="p-4">Commander</th>
                            <th class="p-4">Gold Donated</th>
                            <th class="p-4">Iron Donated</th>
                            <th class="p-4">Tech Invested</th>
                            <th class="p-4 text-amber-500">Total Points</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-white/5">
                        ${sorted.map((item, idx) => `
                            <tr class="hover:bg-white/5 transition-all">
                                <td class="p-4 font-bold text-slate-500">#${idx + 1}</td>
                                <td class="p-4 text-white font-bold">${item.username}</td>
                                <td class="p-4 text-slate-400">${item.resourcesDonated.gold.toLocaleString()}</td>
                                <td class="p-4 text-slate-400">${item.resourcesDonated.iron.toLocaleString()}</td>
                                <td class="p-4 text-slate-400">${item.techPointsInvested.toLocaleString()}</td>
                                <td class="p-4 text-amber-500 font-black">${item.pointsThisWeek.toLocaleString()}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    startResetTimer();
}

function renderPodium(user, colorClass, label, heightClass) {
    if (!user) return '<div class="w-48"></div>';
    
    const rank = label === 'GOLD' ? 1 : label === 'SILVER' ? 2 : 3;
    const rewards = {
        1: "7-Day Ghost Rider Posse March Skin (+10% Speed)",
        2: "7-Day Steam Shoveler Gathering Skin (+10% Yield)",
        3: "7-Day Gold Rush Barricade Town Shield"
    };

    return `
        <div class="flex flex-col items-center gap-3">
            <div class="relative group cursor-help">
                <div class="w-16 h-16 rounded-full border-4 border-slate-800 bg-slate-900 flex items-center justify-center text-2xl shadow-xl transition-all group-hover:scale-110 group-hover:border-amber-400">
                    ${label === 'GOLD' ? '👑' : label === 'SILVER' ? '🥈' : '🥉'}
                </div>
                <!-- Reward Tooltip -->
                <div class="absolute -top-12 left-1/2 -translate-x-1/2 bg-black border border-amber-500/50 p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none w-48 text-[9px] text-amber-400 font-bold text-center z-20 shadow-2xl">
                    <span class="block text-white mb-1 uppercase tracking-tighter">PLACEMENT REWARD</span>
                    ${rewards[rank]}
                </div>
            </div>
            <div class="${heightClass} w-48 ${colorClass} rounded-t-2xl flex flex-col items-center justify-center p-4 shadow-2xl relative group overflow-hidden">
                <div class="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
                <div class="absolute -top-10 text-center">
                    <span class="block text-white font-black text-sm uppercase">${user.username}</span>
                    <span class="text-[10px] text-slate-400 font-bold">${user.pointsThisWeek.toLocaleString()} PTS</span>
                </div>
                <span class="text-slate-900 font-black text-xl italic">${label}</span>
                <div class="mt-2 flex gap-1">
                    <span class="w-1 h-1 rounded-full bg-slate-900/30"></span>
                    <span class="w-1 h-1 rounded-full bg-slate-900/30"></span>
                    <span class="w-1 h-1 rounded-full bg-slate-900/30"></span>
                </div>
            </div>
        </div>
    `;
}

// Victory Toast Handler for Weekly Reset
window.handleAllianceCycleReset = (data) => {
    const { allianceTag, winners } = data;
    console.log(`[Netcode] Weekly reset cycle complete for ${allianceTag}. Triggering celebrations.`);
    
    const overlay = document.createElement('div');
    overlay.className = 'fixed inset-0 z-[30000] flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm pointer-events-none animate-in fade-in duration-700';
    
    let winnersHtml = winners.map((w, i) => `
        <div class="flex items-center gap-4 animate-in slide-in-from-bottom duration-1000 delay-${i * 300}">
            <span class="text-3xl">${i === 0 ? '🏆' : i === 1 ? '🥈' : '🥉'}</span>
            <div class="flex flex-col">
                <span class="text-white font-black text-2xl tracking-tighter uppercase">${w.username}</span>
                <span class="text-amber-500 text-[10px] font-black tracking-[0.3em] uppercase">Weekly Honors Winner</span>
            </div>
        </div>
    `).join('');

    overlay.innerHTML = `
        <div class="text-center space-y-8 p-12 bg-gradient-to-b from-slate-900/50 to-transparent rounded-full border border-white/5">
            <h1 class="text-6xl font-black text-white italic tracking-tighter mb-12 flex flex-col gap-2">
                <span class="text-amber-500 text-sm tracking-[0.5em] font-black uppercase mb-4">TOURNAMENT CYCLE COMPLETE</span>
                ${allianceTag} CHAMPIONS
            </h1>
            <div class="space-y-6">
                ${winnersHtml}
            </div>
            <p class="text-slate-400 text-xs mt-12 animate-pulse">New Tournament Cycle Beginning Now...</p>
        </div>
    `;

    document.body.appendChild(overlay);
    setTimeout(() => overlay.classList.add('fade-out'), 5000);
    setTimeout(() => overlay.remove(), 6000);

    // Refresh UI state
    if (window.showSkinWardrobe) {
        // Soft refresh inventory to reflect new rewards
        fetch('/api/skins/inventory?userId=' + localStorage.getItem('rts_userId'));
    }
};

function startResetTimer() {
    const timer = document.getElementById('reset-countdown');
    const update = () => {
        const now = new Date();
        const nextSunday = new Date();
        nextSunday.setDate(now.getDate() + (7 - now.getDay()) % 7);
        nextSunday.setHours(24, 0, 0, 0);
        
        const diff = nextSunday - now;
        const h = Math.floor(diff / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        const s = Math.floor((diff % 60000) / 1000);
        
        if (timer) timer.innerText = `RESET IN: ${h}h ${m}m ${s}s`;
    };
    setInterval(update, 1000);
    update();
}

async function openContributionLeaderboard() {
    try {
        const allianceTag = localStorage.getItem('rts_allianceTag');
        const userId = window.currentUserId;
        const res = await fetch(`/api/alliance/contribution-leaderboard?allianceTag=\${allianceTag}&userId=\${userId}`);
        const data = await res.json();
        renderContributionLeaderboard(data);
    } catch (e) { console.error(e); }
}

window.openContributionLeaderboard = openContributionLeaderboard;

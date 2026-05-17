/**
 * BountyBoardView.js
 * High-Contrast Wild West Style Player Bounty Board with real-time Mercenary Leaderboard.
 */
window.showBountyBoard = async () => {
    const res = await fetch('/api/bounty/board');
    const bounties = await res.json();

    const existing = document.getElementById('bounty-board-overlay');
    if (existing) existing.remove();

    const panel = document.createElement('div');
    panel.id = 'bounty-board-overlay';
    panel.className = 'fixed inset-0 bg-black/95 backdrop-blur-xl z-[5000] flex items-center justify-center p-8 md:p-16 animate-in fade-in duration-500';
    
    let html = `
        <div class="bg-[url('https://www.transparenttextures.com/patterns/dark-wood.png')] bg-slate-950 border-[12px] border-slate-900 w-full max-w-7xl rounded-sm shadow-[0_0_100px_rgba(0,0,0,0.8)] flex flex-col h-[88vh] relative">
            <div class="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent pointer-events-none"></div>

            <!-- Thematic Header -->
            <div class="p-12 border-b-8 border-slate-900 text-center relative z-10 bg-slate-950/40">
                <div class="absolute top-4 left-1/2 -translate-x-1/2 flex gap-2 opacity-20">
                    ${Array(10).fill('<div class="w-2 h-2 rounded-full bg-slate-400"></div>').join('')}
                </div>
                <h1 class="text-8xl font-black text-amber-500 tracking-tighter uppercase italic drop-shadow-[0_8px_0_rgba(0,0,0,1)] scale-y-110">Wanted Bulletin</h1>
                
                <!-- Tab Controls -->
                <div class="mt-8 flex justify-center gap-8 relative z-20">
                    <button id="tab-warrants" onclick="switchBountyTab('WARRANTS')" class="px-10 py-3 bg-amber-500 text-slate-950 font-black text-xs tracking-[0.3em] uppercase rounded-full shadow-xl transition-all border-2 border-amber-500">Active Warrants</button>
                    <button id="tab-leaderboard" onclick="switchBountyTab('LEADERBOARD')" class="px-10 py-3 bg-transparent text-amber-500 font-black text-xs tracking-[0.3em] uppercase rounded-full hover:bg-amber-500/10 transition-all border-2 border-amber-500/30">Mercenary Rankings</button>
                </div>
            </div>

            <!-- Content Area -->
            <div id="bounty-content-area" class="flex-1 flex overflow-hidden relative z-10">
                <!-- Posters Grid (Default) -->
                <div id="warrants-grid" class="flex-1 overflow-y-auto p-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12 scrollbar-hide">
                    ${bounties.length === 0 ? `
                        <div class="col-span-full flex flex-col items-center justify-center opacity-20 py-40">
                            <span class="text-9xl mb-8">🦫</span>
                            <span class="text-2xl font-black text-white uppercase tracking-widest italic">No active warrants found...</span>
                        </div>
                    ` : bounties.map(b => {
                        const expires = new Date(b.expiresAt);
                        const diff = expires - Date.now();
                        const hours = Math.max(0, Math.floor(diff / 3600000));
                        
                        return `
                            <div class="bg-[#dcc7a1] p-10 rounded-sm shadow-[15px_15px_0_rgba(0,0,0,0.6)] border-4 border-[#5d3a1a]/20 flex flex-col items-center gap-8 transform hover:scale-105 hover:-translate-y-2 transition-all duration-500 group relative cursor-default">
                                <div class="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/paper-fibers.png')] opacity-40 pointer-events-none"></div>
                                <div class="absolute top-0 left-0 w-full h-1 bg-black/10"></div>
                                
                                <div class="text-5xl font-black text-[#2d1b10] tracking-[0.2em] uppercase italic scale-x-90">WANTED</div>
                                
                                <!-- Portrait Container -->
                                <div class="w-48 h-48 bg-[#2d1b10]/10 rounded-full border-8 border-[#2d1b10]/10 flex items-center justify-center relative overflow-hidden group-hover:border-rose-900/20 transition-all duration-700">
                                    <div class="absolute inset-0 bg-gradient-to-b from-transparent to-[#2d1b10]/20"></div>
                                    <span class="text-8xl filter grayscale contrast-125 opacity-30 group-hover:scale-110 transition-transform duration-700">👤</span>
                                </div>

                                <div class="text-center space-y-2">
                                    <div class="text-3xl font-black text-[#2d1b10] uppercase tracking-tighter leading-none">${b.targetUsername}</div>
                                    <div class="text-[11px] text-[#5d3a1a] font-black tracking-widest uppercase opacity-70">Target Commander</div>
                                </div>

                                <!-- Loot Breakdown -->
                                <div class="w-full space-y-3">
                                    <div class="text-center text-[10px] font-black text-[#2d1b10]/40 uppercase tracking-widest">Escrow Reward Pool</div>
                                    <div class="grid grid-cols-2 gap-3">
                                        ${Object.entries(b.escrowReward).filter(([_,v]) => v > 0).map(([k, v]) => `
                                            <div class="bg-[#2d1b10]/5 px-4 py-3 rounded-xl border border-[#2d1b10]/10 flex flex-col items-center">
                                                <span class="text-[9px] font-black text-[#2d1b10]/40 uppercase mb-1">${k}</span>
                                                <span class="text-sm font-black text-[#2d1b10]">${v.toLocaleString()}</span>
                                            </div>
                                        `).join('')}
                                    </div>
                                </div>

                                <div class="flex items-center gap-3 text-rose-900">
                                    <span class="w-2 h-2 rounded-full bg-rose-600 animate-pulse"></span>
                                    <span class="text-[11px] font-black uppercase tracking-[0.2em] italic">Expires: ${hours}H</span>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>

                <!-- Side Panel: Issue Warrant -->
                <div id="issue-warrant-panel" class="w-[450px] bg-slate-900/50 border-l-8 border-slate-900 p-12 flex flex-col gap-10">
                    <div>
                        <h3 class="text-3xl font-black text-white uppercase italic tracking-tighter mb-2">Issue Warrant</h3>
                        <p class="text-slate-500 text-[10px] font-bold uppercase tracking-widest leading-relaxed">Resources will be deducted and held in secure server escrow until target is defeated.</p>
                    </div>

                    <div class="space-y-8">
                        <div class="space-y-3">
                            <label class="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Search Target</label>
                            <input id="bounty-target-search" type="text" placeholder="Commander Identity..." class="w-full bg-black/60 border-2 border-white/5 p-5 rounded-2xl text-white text-sm focus:border-amber-500/50 transition-all outline-none shadow-inner font-bold">
                        </div>
                        
                        <div class="space-y-6">
                            <label class="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Wager Resources</label>
                            ${['wood', 'iron', 'stone', 'food'].map(res => `
                                <div class="space-y-3 bg-black/30 p-5 rounded-2xl border border-white/5">
                                    <div class="flex justify-between items-center text-[11px] font-black uppercase">
                                        <span class="text-slate-500">${res} Contribution</span>
                                        <span id="bounty-val-${res}" class="text-amber-500 text-sm">0</span>
                                    </div>
                                    <input type="range" min="0" max="500000" step="10000" value="0" 
                                           oninput="document.getElementById('bounty-val-${res}').innerText = Number(this.value).toLocaleString()" 
                                           class="w-full h-2 bg-black rounded-full appearance-none cursor-pointer accent-amber-500">
                                </div>
                            `).join('')}
                        </div>

                        <button onclick="submitBounty()" class="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 py-6 rounded-2xl font-black text-sm tracking-[0.3em] uppercase mt-4 transition-all shadow-[0_0_40px_rgba(245,158,11,0.2)] active:scale-95 group overflow-hidden relative">
                            <span class="relative z-10">Post Wanted Poster</span>
                            <div class="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
                        </button>
                    </div>
                </div>
            </div>

            <button onclick="document.getElementById('bounty-board-overlay').remove()" class="absolute top-12 right-12 w-12 h-12 bg-slate-900 hover:bg-rose-600 text-white rounded-full flex items-center justify-center transition-all duration-300 hover:rotate-90 shadow-2xl border border-white/10 z-50">✕</button>
        </div>
    `;

    panel.innerHTML = html;
    document.body.appendChild(panel);
};

window.switchBountyTab = async (tab) => {
    const btnWarrants = document.getElementById('tab-warrants');
    const btnLeaderboard = document.getElementById('tab-leaderboard');
    const contentArea = document.getElementById('bounty-content-area');

    if (tab === 'LEADERBOARD') {
        btnLeaderboard.className = 'px-10 py-3 bg-amber-500 text-slate-950 font-black text-xs tracking-[0.3em] uppercase rounded-full shadow-xl transition-all border-2 border-amber-500';
        btnWarrants.className = 'px-10 py-3 bg-transparent text-amber-500 font-black text-xs tracking-[0.3em] uppercase rounded-full hover:bg-amber-500/10 transition-all border-2 border-amber-500/30';
        
        const res = await fetch('/api/bounty/leaderboard');
        const hunters = await res.json();
        
        let leaderboardHtml = `
            <div class="flex-1 flex flex-col p-16 animate-in slide-in-from-right duration-500">
                <div class="grid grid-cols-3 gap-10 mb-16">
                    ${hunters.slice(0, 3).map((h, i) => `
                        <div class="bg-slate-900/60 border-2 ${i === 0 ? 'border-amber-400 shadow-[0_0_30px_rgba(245,158,11,0.2)]' : i === 1 ? 'border-slate-300' : 'border-amber-800'} p-10 rounded-[40px] flex flex-col items-center gap-6 relative overflow-hidden">
                            <div class="absolute -top-10 -right-10 w-32 h-32 bg-amber-500/5 blur-3xl rounded-full"></div>
                            <div class="w-24 h-24 rounded-full border-4 ${i === 0 ? 'border-amber-400' : 'border-slate-800'} bg-slate-950 flex items-center justify-center text-5xl relative">
                                👤
                                <div class="absolute -bottom-2 -right-2 w-10 h-10 rounded-full ${i === 0 ? 'bg-amber-400 text-slate-900' : i === 1 ? 'bg-slate-300 text-slate-900' : 'bg-amber-800 text-white'} flex items-center justify-center text-sm font-black shadow-lg border-4 border-slate-900">
                                    ${i + 1}
                                </div>
                            </div>
                            <div class="text-center">
                                <div class="text-2xl font-black text-white uppercase tracking-tighter">${h.username}</div>
                                <div class="text-[10px] text-amber-500/60 font-black uppercase tracking-[0.3em] mt-1 italic">${i === 0 ? 'Legendary Outlaw' : 'Elite Mercenary'}</div>
                            </div>
                            <div class="grid grid-cols-2 gap-4 w-full">
                                <div class="bg-black/40 p-4 rounded-2xl border border-white/5 text-center">
                                    <div class="text-white font-black text-lg">${h.totalBountyPoints.toLocaleString()}</div>
                                    <div class="text-[9px] text-slate-500 font-bold uppercase">Points</div>
                                </div>
                                <div class="bg-black/40 p-4 rounded-2xl border border-white/5 text-center">
                                    <div class="text-white font-black text-lg">${h.contractsClaimedCount}</div>
                                    <div class="text-[9px] text-slate-500 font-bold uppercase">Claims</div>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>

                <div class="flex-1 overflow-y-auto bg-black/20 rounded-[40px] border border-white/5 p-8">
                    <table class="w-full text-left text-xs">
                        <thead class="text-slate-500 font-black uppercase tracking-[0.2em] border-b border-white/5">
                            <tr>
                                <th class="p-6">Rank</th>
                                <th class="p-6">Commander</th>
                                <th class="p-6">Claims</th>
                                <th class="p-6">Total Resources Pillaged</th>
                                <th class="p-6 text-right">Bounty Points</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-white/5">
                            ${hunters.slice(3).map((h, i) => {
                                const totalRes = Object.values(h.totalResourcesPillaged).reduce((a, b) => a + b, 0);
                                return `
                                    <tr class="hover:bg-white/5 transition-all">
                                        <td class="p-6 font-mono text-slate-500">#${i + 4}</td>
                                        <td class="p-6">
                                            <div class="flex items-center gap-4">
                                                <div class="w-10 h-10 bg-slate-800 rounded-lg flex items-center justify-center text-xl">👤</div>
                                                <span class="text-white font-black uppercase tracking-tight">${h.username}</span>
                                            </div>
                                        </td>
                                        <td class="p-6 text-slate-400 font-bold">${h.contractsClaimedCount}</td>
                                        <td class="p-6 text-slate-400 font-bold">${totalRes.toLocaleString()}</td>
                                        <td class="p-6 text-right text-amber-500 font-black text-sm">${h.totalBountyPoints.toLocaleString()}</td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        contentArea.innerHTML = leaderboardHtml;
    } else {
        window.showBountyBoard(); 
    }
};

window.submitBounty = async () => {
    const targetName = document.getElementById('bounty-target-search').value;
    if (!targetName) return alert("Halt! Specify a commander identity to proceed.");

    const reward = {
        wood: parseInt(document.getElementById('bounty-val-wood').innerText.replace(/,/g, '')) || 0,
        iron: parseInt(document.getElementById('bounty-val-iron').innerText.replace(/,/g, '')) || 0,
        stone: parseInt(document.getElementById('bounty-val-stone').innerText.replace(/,/g, '')) || 0,
        food: parseInt(document.getElementById('bounty-val-food').innerText.replace(/,/g, '')) || 0
    };

    const total = Object.values(reward).reduce((a, b) => a + b, 0);
    if (total <= 0) return alert("Resource wager cannot be empty.");

    if (!confirm(`Authorize the immediate transfer of ${total.toLocaleString()} resources into escrow for the warrant on ${targetName}?`)) return;

    try {
        const userRes = await fetch(`/api/users/find-by-username?username=${targetName}`);
        const target = await userRes.json();
        
        if (!target || !target.userId) throw new Error("Target commander not found in imperial records.");

        const res = await fetch('/api/bounty/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                issuerId: localStorage.getItem('rts_userId'),
                targetUserId: target.userId,
                reward 
            })
        });

        const result = await res.json();
        if (res.ok) {
            showBountyBoard();
            if (window.dispatchNotification) {
                window.dispatchNotification({ 
                    title: 'WARRANT ISSUED', 
                    body: `The bounty on ${targetName} is now active. Resources held in secure escrow.`, 
                    category: 'SYSTEM' 
                });
            }
        } else {
            alert(result.msg);
        }
    } catch (err) {
        alert(err.message);
    }
};

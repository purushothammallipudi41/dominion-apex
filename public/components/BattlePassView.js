/**
 * BattlePassView.js
 * "The Outlaw Pass" — Seasonal Dual-Track Progression UI with Milestone Roadmaps.
 */
window.showBattlePass = async () => {
    const userId = localStorage.getItem('rts_userId');
    const res = await fetch(`/api/battlepass/profile?userId=${userId}`);
    const { bp, rewards } = await res.json();

    const existing = document.getElementById('battle-pass-overlay');
    if (existing) existing.remove();

    const panel = document.createElement('div');
    panel.id = 'battle-pass-overlay';
    panel.className = 'fixed inset-0 bg-black/95 backdrop-blur-3xl z-[5000] flex items-center justify-center p-4 md:p-12 animate-in fade-in zoom-in duration-500';
    
    let html = `
        <div class="bg-slate-900 border border-slate-700/40 w-full max-w-7xl rounded-[48px] overflow-hidden shadow-[0_0_150px_rgba(245,158,11,0.15)] flex flex-col h-[92vh] font-sans">
            <!-- Cinematic Header Section -->
            <div class="p-12 border-b border-white/5 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 flex justify-between items-center relative overflow-hidden">
                <div class="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20 pointer-events-none"></div>
                <div class="absolute -right-20 -top-20 w-96 h-96 bg-amber-500/10 blur-[100px] rounded-full pointer-events-none"></div>
                
                <div class="relative z-10">
                    <div class="flex items-center gap-4 mb-2">
                        <span class="bg-amber-500/10 text-amber-500 text-[10px] font-black px-4 py-1 rounded-full uppercase tracking-[0.3em] border border-amber-500/20 shadow-[0_0_20px_rgba(245,158,11,0.1)]">Season 01: Frontier Justice</span>
                        <div class="h-px w-12 bg-amber-500/30"></div>
                    </div>
                    <h2 class="text-6xl font-black text-white tracking-tighter italic drop-shadow-2xl">
                        🌵 THE <span class="text-amber-500 drop-shadow-[0_0_25px_rgba(245,158,11,0.6)]">OUTLAW</span> PASS
                    </h2>
                    <div class="mt-8 flex items-center gap-10">
                        <div class="flex items-center gap-4 bg-black/50 px-8 py-4 rounded-[28px] border border-white/5 shadow-inner group">
                            <span class="text-slate-500 text-[11px] font-black uppercase tracking-widest opacity-60">Level</span>
                            <span class="text-3xl font-mono font-black text-white group-hover:scale-110 transition-transform">${bp.currentLevel}</span>
                        </div>
                        <div class="flex flex-col gap-2">
                            <div class="w-[500px] h-3 bg-slate-950 rounded-full overflow-hidden border border-white/5 shadow-inner relative">
                                <div class="h-full bg-gradient-to-r from-amber-600 via-amber-400 to-amber-300 shadow-[0_0_25px_rgba(245,158,11,0.5)] transition-all duration-1000 ease-out" style="width: ${(bp.currentXp / (rewards[bp.currentLevel-1]?.requiredXp || 1000)) * 100}%"></div>
                            </div>
                            <div class="flex justify-between items-center px-1">
                                <span class="text-[10px] text-slate-500 font-mono tracking-widest">${bp.currentXp.toLocaleString()} / ${(rewards[bp.currentLevel-1]?.requiredXp || 1000).toLocaleString()} XP</span>
                                <span class="text-[10px] text-amber-500/50 font-black uppercase tracking-widest">Next Tier Unlock</span>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="flex items-center gap-6 relative z-10">
                    ${!bp.isPremiumUnlocked ? `
                        <button onclick="unlockPremiumBP()" class="group bg-amber-500 hover:bg-amber-400 text-slate-950 px-10 py-5 rounded-3xl font-black text-sm tracking-[0.2em] uppercase shadow-[0_0_50px_rgba(245,158,11,0.4)] transition-all hover:scale-105 active:scale-95 flex items-center gap-4">
                            <span>🔓 Unlock Premium</span>
                            <div class="w-px h-5 bg-slate-950/20"></div>
                            <span class="flex items-center gap-1.5 font-mono text-xs">🪙 1,000</span>
                        </button>
                    ` : `
                        <div class="bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 px-10 py-5 rounded-3xl text-slate-950 font-black text-sm tracking-[0.2em] uppercase shadow-[0_0_40px_rgba(245,158,11,0.5)] flex items-center gap-4 animate-pulse">
                            <span class="text-xl">⭐</span> <span>Premium Active</span>
                        </div>
                    `}
                    <button onclick="document.getElementById('battle-pass-overlay').remove()" class="w-16 h-16 bg-slate-900 hover:bg-rose-600 text-slate-400 hover:text-white rounded-3xl flex items-center justify-center transition-all duration-500 hover:rotate-90 shadow-2xl border border-white/5">✕</button>
                </div>
            </div>

            <!-- Enhanced Progression Matrix -->
            <div class="flex-1 flex overflow-hidden">
                <!-- Specialized Tasks Sidebar -->
                <div class="w-[420px] bg-slate-950/40 border-r border-white/5 p-12 flex flex-col gap-8 overflow-y-auto scrollbar-hide">
                    <div class="flex items-center justify-between">
                        <h3 class="text-xs font-black text-slate-500 tracking-[0.3em] uppercase">Daily Bounties</h3>
                        <span class="text-[10px] text-amber-500/50 font-mono">Resets in 08h 12m</span>
                    </div>
                    <div class="space-y-6">
                        ${bp.dailyTasks.map(task => {
                            const progress = (task.currentValue / task.targetValue) * 100;
                            return `
                                <div class="bg-slate-900/50 border border-white/5 p-8 rounded-[36px] space-y-6 hover:border-amber-500/30 transition-all duration-500 group relative overflow-hidden">
                                    <div class="absolute inset-0 bg-amber-500/0 group-hover:bg-amber-500/[0.02] transition-colors pointer-events-none"></div>
                                    <div class="flex justify-between items-start relative z-10">
                                        <div class="flex flex-col gap-1">
                                            <div class="text-xs font-black text-white uppercase tracking-wider">${task.type.replace('_', ' ')}</div>
                                            <div class="text-[9px] text-slate-500 font-bold tracking-widest uppercase">Target: ${task.targetValue.toLocaleString()} Units</div>
                                        </div>
                                        <div class="bg-amber-500/10 text-amber-500 text-[10px] font-black px-3 py-1 rounded-lg border border-amber-500/20">+${task.xpReward} XP</div>
                                    </div>
                                    <div class="space-y-3 relative z-10">
                                        <div class="w-full h-2.5 bg-black/60 rounded-full overflow-hidden border border-white/5 p-0.5">
                                            <div class="h-full bg-gradient-to-r from-cyan-600 to-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.4)] transition-all duration-700 rounded-full" style="width: ${Math.min(progress, 100)}%"></div>
                                        </div>
                                        <div class="flex justify-between items-center px-1">
                                            <span class="text-[10px] text-slate-500 font-mono tracking-tighter">${task.currentValue.toLocaleString()} / ${task.targetValue.toLocaleString()}</span>
                                            ${task.isCompleted ? `
                                                <span class="flex items-center gap-1.5 text-green-500 text-[9px] font-black uppercase tracking-widest">
                                                    <span class="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping"></span> Secured
                                                </span>
                                            ` : `
                                                <span class="text-slate-700 text-[9px] font-black uppercase tracking-widest">Tracking...</span>
                                            `}
                                        </div>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>

                <!-- Milestone Roadmap Boards -->
                <div class="flex-1 overflow-y-auto p-16 space-y-12 bg-slate-900/40 scrollbar-hide">
                    ${rewards.map(reward => {
                        const isReached = bp.currentLevel >= reward.level;
                        const freeClaimed = bp.claimedFreeLevels.includes(reward.level);
                        const premClaimed = bp.claimedPremiumLevels.includes(reward.level);
                        
                        return `
                            <div class="flex items-center gap-12 group/row relative">
                                <!-- Level Indicator -->
                                <div class="w-28 flex flex-col items-center gap-4 relative z-10">
                                    <div class="w-20 h-20 rounded-[32px] bg-slate-950 border-4 ${isReached ? 'border-amber-500 shadow-[0_0_40px_rgba(245,158,11,0.25)] text-white' : 'border-slate-800 text-slate-700'} flex items-center justify-center font-black text-2xl italic transition-all duration-700 group-hover/row:scale-110">
                                        ${reward.level}
                                    </div>
                                    <div class="w-1 h-16 bg-gradient-to-b from-slate-800 to-transparent"></div>
                                </div>

                                <!-- Dual Track Interface -->
                                <div class="flex-1 grid grid-cols-2 gap-10">
                                    <!-- Free Track Node -->
                                    <div class="bg-slate-950/40 border-2 ${isReached && !freeClaimed ? 'border-cyan-500/40 shadow-[0_0_30px_rgba(6,182,212,0.15)] bg-cyan-500/[0.03]' : 'border-white/5'} p-8 rounded-[40px] flex items-center justify-between transition-all duration-500 hover:bg-slate-950/80 group">
                                        <div class="flex items-center gap-6">
                                            <div class="w-20 h-20 rounded-3xl bg-slate-900 border border-white/5 flex items-center justify-center text-4xl shadow-2xl group-hover:rotate-12 transition-transform duration-500">📦</div>
                                            <div>
                                                <div class="text-slate-600 text-[10px] font-black uppercase tracking-[0.2em] mb-1">Standard Supply</div>
                                                <div class="text-white font-black text-lg tracking-tight">${reward.freeRewards[0].quantity.toLocaleString()} ${reward.freeRewards[0].itemType}</div>
                                            </div>
                                        </div>
                                        ${isReached ? (freeClaimed ? `
                                            <div class="flex items-center gap-2 text-green-500 text-[10px] font-black uppercase tracking-widest">
                                                <span class="text-lg">✓</span> Secured
                                            </div>
                                        ` : `
                                            <button onclick="claimBPLevel(${reward.level}, 'FREE')" class="bg-cyan-600 hover:bg-cyan-500 text-white px-8 py-4 rounded-2xl font-black text-xs tracking-widest uppercase shadow-xl transition-all active:scale-90 hover:shadow-cyan-500/20">Secure</button>
                                        `) : `
                                            <span class="text-slate-800 text-[10px] font-black uppercase tracking-widest">Locked</span>
                                        `}
                                    </div>

                                    <!-- Premium Track Node -->
                                    <div class="bg-slate-950/40 border-2 ${isReached && bp.isPremiumUnlocked && !premClaimed ? 'border-amber-500/40 shadow-[0_0_40px_rgba(245,158,11,0.2)] bg-amber-500/[0.03]' : 'border-white/5'} p-8 rounded-[40px] flex items-center justify-between transition-all duration-500 hover:bg-slate-950/80 relative overflow-hidden group">
                                        <div class="flex items-center gap-6 relative z-10">
                                            <div class="w-20 h-20 rounded-3xl bg-slate-900 border border-white/5 flex items-center justify-center text-4xl shadow-2xl group-hover:-rotate-12 transition-transform duration-500">💎</div>
                                            <div>
                                                <div class="text-amber-500/50 text-[10px] font-black uppercase tracking-[0.2em] mb-1">Elite Spoils</div>
                                                <div class="text-white font-black text-lg tracking-tight">${reward.premiumRewards[0].quantity.toLocaleString()} ${reward.premiumRewards[0].itemType}</div>
                                            </div>
                                        </div>
                                        ${!bp.isPremiumUnlocked ? `
                                            <div class="absolute inset-0 bg-slate-950/90 backdrop-blur-[4px] flex flex-col items-center justify-center z-20 group-hover:backdrop-blur-none transition-all">
                                                <span class="text-3xl filter grayscale opacity-50">🔒</span>
                                                <span class="text-[9px] text-slate-500 font-black uppercase tracking-widest mt-2">Premium Required</span>
                                            </div>
                                        ` : (isReached ? (premClaimed ? `
                                            <div class="flex items-center gap-2 text-amber-500 text-[10px] font-black uppercase tracking-widest">
                                                <span class="text-lg">★</span> Acquired
                                            </div>
                                        ` : `
                                            <button onclick="claimBPLevel(${reward.level}, 'PREMIUM')" class="bg-amber-600 hover:bg-amber-500 text-slate-950 px-8 py-4 rounded-2xl font-black text-xs tracking-widest uppercase shadow-2xl transition-all active:scale-90 hover:shadow-amber-500/30">Extract</button>
                                        `) : `
                                            <span class="text-slate-800 text-[10px] font-black uppercase tracking-widest">In Transit...</span>
                                        `)}
                                    </div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        </div>
    `;

    panel.innerHTML = html;
    document.body.appendChild(panel);
};

window.unlockPremiumBP = async () => {
    if (!confirm("Authorize direct gold expenditure to unlock the Elite Tier? This grants immediate access to premium logistics and cosmetic overrides.")) return;
    
    const res = await fetch('/api/battlepass/unlock-premium', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: localStorage.getItem('rts_userId') })
    });
    
    const data = await res.json();
    if (res.ok) {
        showBattlePass();
        if (window.spawnParticles) window.spawnParticles(window.innerWidth/2, window.innerHeight/2, '#f59e0b', 150, 'EXPLOSION');
    } else {
        alert(data.msg);
    }
};

window.claimBPLevel = async (level, trackType) => {
    const res = await fetch('/api/battlepass/claim-level', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: localStorage.getItem('rts_userId'), level, trackType })
    });
    
    if (res.ok) {
        showBattlePass();
        if (window.dispatchNotification) {
            window.dispatchNotification({ 
                title: 'ASSET SECURED', 
                body: `Tier \${level} \${trackType} spoils have been successfully routed to your warehouse.`, 
                category: 'SYSTEM' 
            });
        }
    }
};

function renderVipStreakModal(userData) {
    const { loginStreakCount, claimedToday, points, level } = userData.vipTier;
    
    const modal = document.createElement('div');
    modal.id = 'vip-streak-modal';
    modal.className = 'fixed inset-0 z-[20000] flex items-center justify-center bg-black/80 backdrop-blur-sm pointer-events-auto';
    
    modal.innerHTML = `
        <div class="bg-slate-900 border-2 border-indigo-500 rounded-3xl p-8 max-w-lg w-full shadow-[0_0_50px_rgba(99,102,241,0.3)]">
            <div class="flex justify-between items-center mb-6">
                <h2 class="text-3xl font-black text-white italic tracking-tighter">VIP LOYALTY CHECK-IN</h2>
                <button onclick="this.closest('#vip-streak-modal').remove()" class="text-slate-500 hover:text-white text-2xl">&times;</button>
            </div>

            <!-- Streak Progress Nodes -->
            <div class="flex justify-between mb-10">
                ${Array.from({ length: 7 }).map((_, i) => {
                    const day = i + 1;
                    const isPassed = day < loginStreakCount;
                    const isCurrent = day === loginStreakCount;
                    const isClaimed = isCurrent && claimedToday;
                    
                    let bgClass = 'bg-slate-800 border-slate-700';
                    let icon = `<span class="text-xs text-slate-500">Day ${day}</span>`;
                    
                    if (isPassed || (isCurrent && claimedToday)) {
                        bgClass = 'bg-green-500 border-green-400 shadow-[0_0_15px_rgba(34,197,94,0.4)]';
                        icon = '<span class="text-white">✓</span>';
                    } else if (isCurrent && !claimedToday) {
                        bgClass = 'bg-amber-500 border-amber-400 animate-pulse shadow-[0_0_20px_rgba(245,158,11,0.5)]';
                        icon = `<span class="text-slate-900 font-bold">${day}</span>`;
                    }
                    
                    return `
                        <div class="flex flex-col items-center gap-2">
                            <div class="w-10 h-10 rounded-full border-2 flex items-center justify-center ${bgClass}">
                                ${icon}
                            </div>
                            <span class="text-[8px] text-slate-500 uppercase font-bold">${day === 7 ? 'BONUS' : 'DAY ' + day}</span>
                        </div>
                    `;
                }).join('')}
            </div>

            <!-- Reward Action Card -->
            <div class="bg-slate-800/50 rounded-2xl p-6 border border-white/5 mb-8 text-center">
                <p class="text-slate-400 text-xs uppercase tracking-widest mb-1">Current Multiplier</p>
                <h3 class="text-white text-2xl font-bold mb-4">Day ${loginStreakCount} Streak Active</h3>
                
                <div class="flex justify-center gap-4 mb-6">
                    <div class="px-4 py-2 bg-indigo-500/10 border border-indigo-500/30 rounded-xl">
                        <span class="block text-[10px] text-indigo-400 font-bold">POINTS TO CLAIM</span>
                        <span class="text-xl text-white font-mono">${Math.min(loginStreakCount, 7) * 50}</span>
                    </div>
                </div>

                <button id="claim-vip-btn" 
                    onclick="claimDailyVip()"
                    ${claimedToday ? 'disabled' : ''}
                    class="w-full py-4 rounded-xl font-bold uppercase tracking-widest transition-all ${
                        claimedToday 
                        ? 'bg-slate-700 text-slate-500 cursor-not-allowed' 
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30'
                    }">
                    ${claimedToday ? 'Claimed Today' : 'Secure Daily Points'}
                </button>
            </div>

            <div class="flex justify-between items-center text-[10px] text-slate-500 uppercase font-bold">
                <span>VIP LEVEL ${level}</span>
                <span>${points} TOTAL POINTS</span>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

async function claimDailyVip() {
    try {
        const btn = document.getElementById('claim-vip-btn');
        btn.disabled = true;
        btn.innerText = 'Processing...';

        const res = await fetch('/api/vip/claim-daily', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: window.currentUserId })
        });
        const data = await res.json();
        
        if (data.success) {
            window.dispatchNotification({
                title: 'LOYALTY REWARD',
                body: `Successfully claimed ${data.pointsAwarded} VIP points!`,
                category: 'SYSTEM'
            });
            // Refresh modal or update UI
            setTimeout(() => {
                document.getElementById('vip-streak-modal').remove();
                // Optionally show level up celebratory screen here
            }, 1000);
        } else {
            alert(data.msg);
            btn.disabled = false;
            btn.innerText = 'Secure Daily Points';
        }
    } catch (e) {
        console.error(e);
    }
}

window.renderVipStreakModal = renderVipStreakModal;


/**
 * AllianceGiftLocker.js
 * Premium Social Chest Locker for Faction Member Gift Drops.
 */
window.renderAllianceGiftLocker = async () => {
    const existing = document.getElementById('alliance-gift-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'alliance-gift-overlay';
    overlay.className = 'fixed inset-0 bg-black/90 backdrop-blur-3xl z-[6000] p-12 overflow-y-auto animate-in fade-in duration-500';
    
    const closeBtn = document.createElement('button');
    closeBtn.className = 'absolute top-8 right-12 text-white/40 hover:text-white text-4xl font-light';
    closeBtn.innerHTML = '&times;';
    closeBtn.onclick = () => overlay.remove();
    overlay.appendChild(closeBtn);

    try {
        const userId = localStorage.getItem('rts_userId');
        const res = await fetch('/api/alliance/gifts/gifts', {
            headers: { 'x-user-id': userId }
        });
        const gifts = await res.json();

        // Mock VIP Check (In prod, fetch from user profile)
        const userVipLevel = 5; 
        const canBulkClaim = userVipLevel >= 5;

        overlay.innerHTML = `
            <div class="max-w-4xl mx-auto">
                <div class="flex justify-between items-end mb-12">
                    <div>
                        <h1 class="text-4xl font-black text-white italic tracking-tighter uppercase">Alliance Gift Locker</h1>
                        <p class="text-emerald-500 text-[10px] font-bold uppercase tracking-[0.4em] mt-1">Claim shared spoils from faction allies</p>
                    </div>
                    <div class="flex gap-4">
                        <button 
                            id="bulk-claim-btn"
                            ${!canBulkClaim ? 'disabled' : ''}
                            onclick="executeBulkClaim()"
                            class="bg-gradient-to-r from-amber-600 to-amber-400 text-black font-black px-6 py-2 rounded-xl text-[10px] uppercase tracking-tighter shadow-lg shadow-amber-500/20 active:scale-95 transition-all ${!canBulkClaim ? 'opacity-30 grayscale' : 'hover:scale-105'}"
                            title="${!canBulkClaim ? 'Unlocks at VIP Level 5' : 'Claim up to 20 gifts at once'}"
                        >
                            Claim All Active
                        </button>
                        <div class="bg-white/5 border border-white/10 px-4 py-2 rounded-xl">
                            <span class="text-slate-500 text-[8px] font-black uppercase">Active Gifts</span>
                            <div class="text-white font-bold text-lg leading-none">${gifts.filter(g => !g.isClaimedByMe).length}</div>
                        </div>
                    </div>
                </div>

                <div class="space-y-4">
                    ${gifts.length > 0 ? gifts.map(g => renderGiftItem(g)).join('') : `
                        <div class="bg-white/5 border border-white/5 rounded-3xl p-12 text-center">
                            <span class="text-4xl block mb-4">📦</span>
                            <p class="text-slate-500 font-bold uppercase tracking-widest text-xs">No active gifts in the locker.</p>
                        </div>
                    `}
                </div>
            </div>
        `;

        document.body.appendChild(overlay);
        overlay.appendChild(closeBtn);

    } catch (err) {
        console.error('[AllianceGifts] UI Initialization Error:', err);
    }
};

function renderGiftItem(gift) {
    const tierColors = {
        BRONZE: 'border-orange-900/50 from-orange-900/20 to-transparent text-orange-500',
        SILVER: 'border-slate-400/30 from-slate-400/10 to-transparent text-slate-300',
        GOLD: 'border-amber-500/50 from-amber-500/20 to-transparent text-amber-400',
        PLATINUM: 'border-cyan-400/50 from-cyan-400/20 to-transparent text-cyan-300 shadow-[0_0_30px_rgba(34,211,238,0.1)]'
    };

    const isClaimed = gift.isClaimedByMe;

    return `
        <div class="bg-gradient-to-r ${tierColors[gift.giftTier]} border rounded-[2rem] p-8 flex justify-between items-center group hover:bg-white/5 transition-all duration-300">
            <div class="flex items-center gap-8">
                <div class="w-16 h-16 bg-black/40 rounded-2xl flex items-center justify-center text-3xl shadow-inner border border-white/5">
                    ${gift.giftTier === 'PLATINUM' ? '💎' : gift.giftTier === 'GOLD' ? '📀' : gift.giftTier === 'SILVER' ? '🥈' : '🥉'}
                </div>
                <div>
                    <h3 class="text-lg font-black text-white uppercase tracking-tighter">${gift.giftTier} ALLIANCE GIFT</h3>
                    <p class="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">
                        Dropped by <span class="text-white">${gift.buyerUsername}</span> from <span class="italic">${gift.packName}</span>
                    </p>
                </div>
            </div>

            <div class="flex items-center gap-8">
                <div class="text-right">
                    <span class="block text-[8px] text-slate-500 font-black uppercase tracking-widest mb-1">Expires In</span>
                    <div class="text-xs font-mono font-bold text-rose-500 countdown-timer" data-expiry="${gift.expiresAt}">--:--:--</div>
                </div>
                
                <button 
                    onclick="claimAllianceGift('${gift._id}')"
                    ${isClaimed ? 'disabled' : ''}
                    class="px-8 py-4 rounded-xl font-black uppercase tracking-tighter text-xs transition-all duration-300 ${isClaimed ? 'bg-white/5 text-slate-600 border border-white/5' : 'bg-white text-black hover:bg-emerald-500 hover:text-white shadow-xl shadow-white/5 active:scale-95'}"
                >
                    ${isClaimed ? 'CLAIMED' : 'CLAIM SPOILS'}
                </button>
            </div>
        </div>
    `;
}

window.claimAllianceGift = async (giftId) => {
    const btn = event.currentTarget;
    const originalText = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<div class="w-4 h-4 border-2 border-black/10 border-t-black rounded-full animate-spin"></div>';

    try {
        const userId = localStorage.getItem('rts_userId');
        const res = await fetch('/api/alliance/gifts/claim-gift', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-user-id': userId },
            body: JSON.stringify({ giftId })
        });

        if (res.ok) {
            btn.innerHTML = 'CLAIMED';
            btn.className = 'px-8 py-4 rounded-xl font-black uppercase tracking-tighter text-xs bg-white/5 text-slate-600 border border-white/5 transition-all duration-500';
            // Trigger animation or toast
        } else {
            const data = await res.json();
            alert(data.msg);
            btn.disabled = false;
            btn.innerHTML = originalText;
        }
    } catch (err) {
        console.error('[AllianceGifts] Claim Error:', err);
        btn.disabled = false;
        btn.innerHTML = originalText;
    }
};

window.executeBulkClaim = async () => {
    const btn = document.getElementById('bulk-claim-btn');
    const originalText = btn.innerHTML;
    
    // Gathers up to 20 unclaimed gift IDs
    const giftItems = document.querySelectorAll('[onclick^="claimAllianceGift"]:not([disabled])');
    const giftIds = Array.from(giftItems).slice(0, 20).map(b => b.getAttribute('onclick').match(/'([^']+)'/)[1]);

    if (giftIds.length === 0) return;

    btn.disabled = true;
    btn.innerHTML = '<div class="w-4 h-4 border-2 border-black/10 border-t-black rounded-full animate-spin mx-auto"></div>';

    try {
        const userId = localStorage.getItem('rts_userId');
        const res = await fetch('/api/alliance/gifts-bulk/claim-gifts-bulk', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-user-id': userId },
            body: JSON.stringify({ giftIds })
        });

        if (res.ok) {
            btn.innerHTML = 'SUCCESS!';
            btn.className = btn.className.replace('from-amber-600', 'from-emerald-600');
            
            // Animation for removal
            giftIds.forEach(id => {
                const item = document.querySelector(`[onclick*="${id}"]`)?.closest('.group');
                if (item) {
                    item.classList.add('opacity-0', '-translate-x-12', 'scale-90');
                    setTimeout(() => item.remove(), 500);
                }
            });

            setTimeout(() => {
                window.renderAllianceGiftLocker();
            }, 1000);
        } else {
            const data = await res.json();
            alert(data.msg);
            btn.disabled = false;
            btn.innerHTML = originalText;
        }
    } catch (err) {
        console.error('[AllianceGifts] Bulk Claim Error:', err);
        btn.disabled = false;
        btn.innerHTML = originalText;
    }
};

// Global Timer Update Loop
setInterval(() => {
    const timers = document.querySelectorAll('.countdown-timer');
    timers.forEach(t => {
        const expiry = new Date(t.getAttribute('data-expiry')).getTime();
        const now = new Date().getTime();
        const dist = expiry - now;
        if (dist < 0) {
            t.innerText = 'EXPIRED';
            t.className = 'text-xs font-mono font-bold text-slate-700';
            return;
        }
        const h = Math.floor(dist / (1000 * 60 * 60));
        const m = Math.floor((dist % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((dist % (1000 * 60)) / 1000);
        t.innerText = `${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`;
    });
}, 1000);

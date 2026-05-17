/**
 * PremiumStoreView.js
 * High-Contrast Monetization Storefront for In-Game Purchase Packs.
 */
window.renderPremiumStore = async () => {
    const existing = document.getElementById('premium-store-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'premium-store-overlay';
    overlay.className = 'fixed inset-0 bg-[#0b0e14]/95 backdrop-blur-3xl z-[5000] p-12 overflow-y-auto animate-in fade-in zoom-in duration-300';
    
    const closeBtn = document.createElement('button');
    closeBtn.className = 'absolute top-8 right-12 text-white/40 hover:text-white text-4xl font-light';
    closeBtn.innerHTML = '&times;';
    closeBtn.onclick = () => overlay.remove();
    overlay.appendChild(closeBtn);

    try {
        const userId = localStorage.getItem('rts_userId');
        const res = await fetch('/api/packs/catalog', {
            headers: { 'x-user-id': userId }
        });
        const catalog = await res.json();

        overlay.innerHTML = `
            <!-- Store Header -->
            <div class="max-w-6xl mx-auto mb-16 text-center">
                <h1 class="text-6xl font-black text-white italic tracking-tighter uppercase mb-2">Imperial Treasury</h1>
                <p class="text-amber-400 font-bold uppercase tracking-[0.4em] text-xs">Premium Grade War-Packs & Assets</p>
            </div>

            <!-- Featured Banner Carousel (Mock) -->
            <div class="max-w-6xl mx-auto mb-12 h-64 rounded-[2.5rem] bg-gradient-to-r from-purple-900 to-indigo-900 relative overflow-hidden group shadow-2xl shadow-purple-500/20">
                <div class="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=2670&auto=format&fit=crop')] bg-cover bg-center mix-blend-overlay opacity-50"></div>
                <div class="relative h-full flex flex-col justify-center p-12">
                    <span class="bg-amber-500 text-black font-black px-3 py-1 rounded-full text-[10px] w-fit mb-4 uppercase">Limited Time</span>
                    <h2 class="text-4xl font-black text-white italic uppercase tracking-tighter mb-2">Founding Father's Legacy</h2>
                    <p class="text-indigo-200 text-sm max-w-md">Unlock the Steampunk Citadel skin and 500,000 resources instantly at 80% off.</p>
                </div>
            </div>

            <!-- Packs Grid -->
            <div class="max-w-6xl mx-auto grid grid-cols-3 gap-8 pb-20">
                ${catalog.map(pack => renderPackCard(pack)).join('')}
            </div>
        `;

        document.body.appendChild(overlay);
        overlay.appendChild(closeBtn);

    } catch (err) {
        console.error('[Store] Initialization Error:', err);
    }
};

function renderPackCard(pack) {
    const formatNum = (n) => n >= 1000 ? (n/1000).toFixed(0) + 'K' : n;

    return `
        <div class="bg-white/5 border border-white/10 rounded-[2.5rem] overflow-hidden flex flex-col hover:border-amber-500/50 transition-all duration-500 hover:-translate-y-2 group shadow-2xl">
            <div class="p-8 pb-0">
                <div class="flex justify-between items-start mb-6">
                    <span class="text-[10px] font-black text-amber-500 uppercase tracking-widest">${pack.badge || 'New Bundle'}</span>
                    <span class="text-white/20 font-black text-4xl italic">0${pack.tierLevel}</span>
                </div>
                <h3 class="text-2xl font-black text-white italic uppercase tracking-tighter mb-2">${pack.name}</h3>
                <p class="text-slate-500 text-xs font-medium leading-relaxed">${pack.description}</p>
            </div>

            <!-- Content Grid -->
            <div class="p-8 grid grid-cols-2 gap-3">
                <div class="bg-black/40 rounded-2xl p-4 border border-white/5 flex flex-col items-center">
                    <span class="text-xl">💰</span>
                    <span class="text-white font-bold text-sm mt-1">${formatNum(pack.payout.goldCoins)}</span>
                    <span class="text-[8px] text-slate-500 font-bold uppercase tracking-tighter">Gold</span>
                </div>
                <div class="bg-black/40 rounded-2xl p-4 border border-white/5 flex flex-col items-center">
                    <span class="text-xl">📦</span>
                    <span class="text-white font-bold text-sm mt-1">${formatNum(pack.payout.resources.wood)}</span>
                    <span class="text-[8px] text-slate-500 font-bold uppercase tracking-tighter">Resources</span>
                </div>
                <div class="bg-black/40 rounded-2xl p-4 border border-white/5 flex flex-col items-center">
                    <span class="text-xl">⚡</span>
                    <span class="text-white font-bold text-sm mt-1">x${pack.payout.items[0]?.quantity || 0}</span>
                    <span class="text-[8px] text-slate-500 font-bold uppercase tracking-tighter">Speedups</span>
                </div>
                <div class="bg-black/40 rounded-2xl p-4 border border-white/5 flex flex-col items-center">
                    <span class="text-xl">🏰</span>
                    <span class="text-white font-bold text-sm mt-1">${pack.payout.skins?.length || 0}</span>
                    <span class="text-[8px] text-slate-500 font-bold uppercase tracking-tighter">Skins</span>
                </div>
            </div>

            <!-- Buy Button -->
            <div class="p-8 pt-0 mt-auto">
                <button onclick="executePurchase('${pack.packId}')" class="w-full bg-white text-black font-black py-5 rounded-[1.5rem] hover:bg-amber-400 transition-colors uppercase tracking-tighter text-lg shadow-[0_10px_30px_rgba(255,255,255,0.1)] active:scale-95 duration-200">
                    Buy For $${pack.costUSD}
                </button>
            </div>
        </div>
    `;
}

window.executePurchase = async (packId) => {
    const btn = event.currentTarget;
    const originalText = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<div class="w-6 h-6 border-4 border-black/10 border-t-black rounded-full animate-spin mx-auto"></div>';

    try {
        const userId = localStorage.getItem('rts_userId');
        const res = await fetch('/api/packs/verify-purchase', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'x-user-id': userId
            },
            body: JSON.stringify({
                packId,
                paymentToken: 'MOCK_SANDBOX_RECEIPT_' + Math.random().toString(36).substring(7)
            })
        });

        const data = await res.json();
        if (res.ok) {
            btn.innerHTML = 'SUCCESS!';
            btn.className = btn.className.replace('bg-white', 'bg-emerald-500');
            
            // Trigger local inventory refresh if needed
            if (typeof triggerInventoryRefresh === 'function') triggerInventoryRefresh();
            
            setTimeout(() => {
                window.renderPremiumStore(); // Refresh catalog (limit check)
            }, 2000);
        } else {
            throw new Error(data.msg);
        }
    } catch (err) {
        btn.innerHTML = 'FAILED';
        btn.className = btn.className.replace('bg-white', 'bg-rose-500 text-white');
        console.error('[Store] Purchase Error:', err);
        setTimeout(() => {
            btn.disabled = false;
            btn.innerHTML = originalText;
            btn.className = btn.className.replace('bg-rose-500 text-white', 'bg-white text-black');
        }, 2000);
    }
};

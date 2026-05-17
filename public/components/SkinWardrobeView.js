/**
 * SkinWardrobeView.js
 * Advanced Cosmetic Management Interface with Source Tracking and Rental Logic.
 */
window.showSkinWardrobe = async () => {
    const res = await fetch('/api/skins/inventory?userId=' + localStorage.getItem('rts_userId'));
    const { catalogs, activeSkins, unlockedSkinIds, skinRentals, goldCoins } = await res.json();

    const existing = document.getElementById('skin-wardrobe-overlay');
    if (existing) existing.remove();

    const panel = document.createElement('div');
    panel.id = 'skin-wardrobe-overlay';
    panel.className = 'fixed inset-0 bg-black/90 backdrop-blur-xl z-[2000] flex items-center justify-center p-4 md:p-12 animate-in fade-in zoom-in duration-300';
    
    let html = `
        <div class="bg-slate-900 border border-slate-700/50 w-full max-w-6xl rounded-3xl overflow-hidden shadow-[0_0_100px_rgba(0,0,0,0.8)] flex flex-col max-h-[95vh] font-sans">
            <div class="p-8 border-b border-slate-800 flex justify-between items-center bg-gradient-to-r from-slate-900 to-slate-800">
                <div>
                    <h2 class="text-3xl font-black text-white tracking-tighter flex items-center gap-4">
                        <span class="bg-cyan-500/10 p-3 rounded-2xl text-cyan-400 border border-cyan-500/20 shadow-[0_0_20px_rgba(6,182,212,0.1)]">🎨</span> 
                        COSMETIC NEXUS
                    </h2>
                    <p class="text-slate-500 text-xs mt-1 tracking-widest font-bold uppercase opacity-60">Architectural & Logistics Skin Matrix</p>
                </div>
                <button onclick="document.getElementById('skin-wardrobe-overlay').remove()" class="bg-slate-800 hover:bg-rose-600 text-slate-400 hover:text-white w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 hover:rotate-90">✕</button>
            </div>
            
            <div class="flex-1 overflow-y-auto p-8 space-y-16 scrollbar-hide">
    `;

    const categories = [
        { key: 'town', label: '🏙️ Metropolitan Facades', catalog: catalogs.town },
        { key: 'march', label: '🐎 Logistics & Caravan Skins', catalog: catalogs.march },
        { key: 'gathering', label: '⛏️ Extraction Methodology', catalog: catalogs.gathering }
    ];

    categories.forEach(cat => {
        html += `
            <section>
                <div class="flex items-center gap-6 mb-8">
                    <h3 class="text-sm font-black text-slate-400 tracking-[0.2em] uppercase whitespace-nowrap">${cat.label}</h3>
                    <div class="h-px bg-gradient-to-r from-slate-800 to-transparent w-full"></div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
        `;

        cat.catalog.forEach(skin => {
            const isUnlocked = unlockedSkinIds.includes(skin.skinId);
            const rental = skinRentals.find(r => r.skinId === skin.skinId);
            const isActive = activeSkins[cat.key] === skin.skinId;
            const isEventExclusive = skin.shopCostGold === undefined && skin.cost !== 0;

            let footer = '';
            let borderClass = 'border-slate-800/50';
            let badge = '';

            if (isActive) {
                borderClass = 'border-cyan-500 ring-4 ring-cyan-500/10 bg-slate-800/40';
                badge = `<div class="absolute -top-3 left-6 bg-cyan-500 text-slate-900 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-tighter shadow-[0_0_20px_rgba(6,182,212,0.4)] z-10">ACTIVE CONFIG</div>`;
            }

            if (isUnlocked) {
                footer = `<button onclick="equipSkin('${cat.key}', '${skin.skinId}')" class="w-full py-4 bg-slate-800 hover:bg-cyan-600 text-white text-xs font-black transition-all rounded-xl border border-slate-700 hover:border-cyan-400 hover:shadow-[0_0_30px_rgba(6,182,212,0.2)] tracking-widest uppercase">Equip Permanent</button>`;
            } else if (rental && new Date(rental.expiresAt) > new Date()) {
                const remains = new Date(rental.expiresAt) - new Date();
                const days = Math.floor(remains / (1000 * 60 * 60 * 24));
                const hours = Math.floor((remains / (1000 * 60 * 60)) % 24);
                footer = `
                    <div class="space-y-4">
                        <div class="text-[10px] text-amber-400 font-mono text-center bg-amber-400/5 py-2 rounded-lg border border-amber-400/20 animate-pulse uppercase tracking-widest">
                            Rental Expires: ${days}d ${hours}h
                        </div>
                        <button onclick="equipSkin('${cat.key}', '${skin.skinId}')" class="w-full py-4 bg-amber-600/10 hover:bg-amber-600/20 text-amber-500 border border-amber-600/30 font-black transition-all rounded-xl text-xs uppercase tracking-widest">Deploy Rental</button>
                    </div>
                `;
                borderClass = 'border-amber-500/30 bg-amber-500/5';
            } else if (isEventExclusive) {
                borderClass = 'border-rose-900/50 bg-rose-950/10';
                footer = `
                    <div class="py-4 bg-rose-950/30 text-rose-500 text-[10px] font-black text-center rounded-xl border border-rose-900/40 tracking-widest uppercase px-4 leading-relaxed">
                        EVENT EXCLUSIVE / UNAVAILABLE IN SHOP
                    </div>
                `;
            } else {
                footer = `
                    <button onclick="purchaseSkin('${cat.key}', '${skin.skinId}', ${skin.shopCostGold})" class="w-full py-4 bg-cyan-600 hover:bg-cyan-500 text-white font-black transition-all rounded-xl text-xs flex items-center justify-center gap-3 group border border-cyan-400/30 hover:shadow-[0_0_40px_rgba(6,182,212,0.3)] tracking-widest uppercase">
                        <span>Unlock</span>
                        <div class="h-4 w-px bg-white/20"></div>
                        <span class="flex items-center gap-1.5 text-white">
                            🪙 ${skin.shopCostGold}
                        </span>
                    </button>
                `;
            }

            html += `
                <div class="relative group rounded-2xl p-6 border ${borderClass} transition-all duration-500 hover:translate-y-[-8px] flex flex-col overflow-hidden">
                    ${badge}
                    <div class="aspect-video bg-gradient-to-b from-slate-900 to-slate-950 rounded-2xl mb-6 flex items-center justify-center overflow-hidden border border-white/5 relative">
                        <div class="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.1),transparent_70%)]"></div>
                        <img src="${skin.assetUrl}" class="h-3/4 object-contain drop-shadow-[0_20px_50px_rgba(0,0,0,0.5)] group-hover:scale-125 transition-transform duration-700 relative z-10" onerror="this.src='https://placehold.co/400x225/0f172a/00f2ff?text=${skin.displayName}'">
                    </div>
                    <div class="flex-1 mb-6">
                        <div class="text-white font-black text-xl mb-2 tracking-tight">${skin.displayName}</div>
                        <div class="flex gap-2">
                            ${skin.buffs ? '<span class="bg-green-500/10 text-green-400 text-[9px] font-bold px-2 py-0.5 rounded border border-green-500/20 uppercase tracking-tighter">Combat Buff</span>' : '<span class="bg-slate-800 text-slate-500 text-[9px] font-bold px-2 py-0.5 rounded border border-slate-700 uppercase tracking-tighter">Cosmetic</span>'}
                            <span class="bg-slate-800 text-slate-500 text-[9px] font-bold px-2 py-0.5 rounded border border-slate-700 uppercase tracking-tighter">${cat.key} layer</span>
                        </div>
                    </div>
                    ${footer}
                </div>
            `;
        });

        html += `</div></section>`;
    });

    html += `
            </div>
            <div class="p-8 bg-slate-950 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-6">
                <div class="flex items-center gap-4">
                    <div class="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500">⏱</div>
                    <p class="text-slate-500 text-[11px] font-medium leading-relaxed max-w-sm">
                        <span class="text-amber-400 font-bold uppercase tracking-widest block mb-0.5">Automated Maintenance</span>
                        Temporary rentals are stripped by the central core daily at <span class="text-white">01:00 AM Server Time</span>.
                    </p>
                </div>
                <div class="bg-cyan-500/5 border border-cyan-500/20 p-1 rounded-2xl flex items-center gap-1">
                    <div class="px-6 py-3 rounded-xl bg-cyan-600 text-white font-black flex items-center gap-3 shadow-lg">
                        <span class="text-xs uppercase tracking-[0.2em] opacity-80">Your Balance</span>
                        <div class="h-4 w-px bg-white/20"></div>
                        <span class="text-xl font-mono tracking-tighter flex items-center gap-2">🪙 <span id="wardrobe-gold">${goldCoins}</span></span>
                    </div>
                </div>
            </div>
        </div>
    `;

    panel.innerHTML = html;
    document.body.appendChild(panel);
};

window.equipSkin = async (category, skinId) => {
    const res = await fetch('/api/skins/equip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: localStorage.getItem('rts_userId'), skinCategory: category, skinId })
    });
    if (res.ok) {
        showSkinWardrobe();
        if (window.dispatchNotification) {
            window.dispatchNotification({ 
                title: 'COSMETIC SYNCHRONIZED', 
                body: 'Your overworld presence has been updated across all shards.', 
                category: 'SYSTEM' 
            });
        }
    }
};

window.purchaseSkin = async (category, skinId, cost) => {
    if (!confirm(`Authorize secure purchase of this asset for ${cost} Gold Coins?`)) return;

    const res = await fetch('/api/skins/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: localStorage.getItem('rts_userId'), skinCategory: category, skinId })
    });

    const data = await res.json();
    if (res.ok) {
        document.getElementById('wardrobe-gold').innerText = data.goldCoins;
        showSkinWardrobe();
        if (window.spawnParticles) {
            window.spawnParticles(window.innerWidth/2, window.innerHeight/2, '#06b6d4', 100, 'EXPLOSION');
        }
    } else {
        alert(data.msg);
    }
};

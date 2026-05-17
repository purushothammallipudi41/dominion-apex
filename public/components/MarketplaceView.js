function renderMarketplace(listings) {
    const modal = document.createElement('div');
    modal.id = 'marketplace-modal';
    modal.className = 'fixed inset-0 z-[20000] flex items-center justify-center bg-black/90 backdrop-blur-xl pointer-events-auto';
    
    modal.innerHTML = `
        <div class="bg-slate-900 border-2 border-cyan-500/50 rounded-3xl p-8 max-w-5xl w-full h-[750px] flex flex-col shadow-[0_0_100px_rgba(6,182,212,0.1)]">
            <div class="flex justify-between items-center mb-8">
                <div>
                    <h2 class="text-3xl font-black text-white italic tracking-tighter uppercase">Alliance Trading Post</h2>
                    <div class="flex items-center gap-4 mt-1">
                        <p class="text-[10px] text-cyan-400 uppercase tracking-widest font-bold">Secure Intra-Faction Commerce</p>
                        <span class="bg-amber-500/20 text-amber-500 text-[8px] font-black px-2 py-0.5 rounded-full border border-amber-500/30 flex items-center gap-1 cursor-help" title="Gold is structurally protected from all plunder.">
                            <span>🔒</span> SECURE ASSET
                        </span>
                    </div>
                </div>
                <div class="flex gap-4">
                    <button onclick="openCreateListingModal()" class="bg-cyan-600 hover:bg-cyan-500 text-white text-[10px] font-bold px-6 py-2 rounded-full uppercase tracking-widest transition-all">
                        + Create Listing
                    </button>
                    <button onclick="this.closest('#marketplace-modal').remove()" class="text-slate-500 hover:text-white text-2xl">&times;</button>
                </div>
            </div>

            <div class="flex-1 overflow-y-auto rounded-2xl border border-white/5 bg-black/20 p-4">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4" id="listings-grid">
                    ${listings.map(l => renderListingCard(l)).join('')}
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

function renderListingCard(l) {
    const resColor = l.offeredResource === 'GOLD' ? 'text-yellow-400' : l.offeredResource === 'IRON' ? 'text-slate-400' : 'text-emerald-400';
    const isSeller = l.sellerId === window.currentUserId;
    
    return `
        <div class="bg-slate-800/50 border border-white/5 rounded-2xl p-6 flex flex-col justify-between hover:border-cyan-500/30 transition-all">
            <div class="flex justify-between items-start mb-4">
                <div>
                    <span class="text-[9px] text-slate-500 uppercase font-bold">Seller: ${l.sellerUsername}</span>
                    <h4 class="text-xl font-black text-white flex items-center gap-2">
                        <span class="${resColor}">${l.offeredAmount}</span>
                        <span class="text-xs text-slate-400">${l.offeredResource}</span>
                    </h4>
                </div>
                <div class="text-right">
                    <span class="text-[9px] text-slate-500 uppercase font-bold">Price</span>
                    <div class="text-amber-500 font-mono font-bold text-lg">${l.requestedPriceGoldCoins} 🪙</div>
                </div>
            </div>
            
            ${isSeller ? `
                <button onclick="cancelListing('${l._id}')" class="w-full bg-red-900/20 border border-red-500/50 text-red-500 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all">
                    Cancel Trade
                </button>
            ` : `
                <button onclick="purchaseListing('${l._id}')" class="w-full bg-cyan-600 hover:bg-cyan-500 text-white py-3 rounded-xl text-xs font-bold uppercase tracking-widest shadow-lg shadow-cyan-600/20 transition-all">
                    Purchase Resources
                </button>
            `}
        </div>
    `;
}

async function openMarketplace() {
    try {
        const allianceTag = localStorage.getItem('rts_allianceTag');
        const res = await fetch(`/api/market/browse?allianceTag=\${allianceTag}`);
        const data = await res.json();
        renderMarketplace(data);
    } catch (e) { console.error(e); }
}

async function purchaseListing(listingId) {
    try {
        const res = await fetch('/api/market/purchase', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: window.currentUserId, listingId })
        });
        const data = await res.json();
        if (data.success) {
            window.dispatchNotification({ title: 'TRADE COMPLETE', body: 'Resources delivered to your warehouse.', category: 'SYSTEM' });
            document.getElementById('marketplace-modal').remove();
            openMarketplace();
        } else {
            alert(data.msg);
        }
    } catch (e) { console.error(e); }
}

async function cancelListing(listingId) {
    try {
        const res = await fetch('/api/market/cancel', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: window.currentUserId, listingId })
        });
        const data = await res.json();
        if (data.success) {
            window.dispatchNotification({ title: 'TRADE CANCELLED', body: 'Escrowed resources returned.', category: 'SYSTEM' });
            document.getElementById('marketplace-modal').remove();
            openMarketplace();
        }
    } catch (e) { console.error(e); }
}

function openCreateListingModal() {
    const modal = document.createElement('div');
    modal.id = 'create-listing-modal';
    modal.className = 'fixed inset-0 z-[30000] flex items-center justify-center bg-black/80 backdrop-blur-sm pointer-events-auto';
    modal.innerHTML = `
        <div class="bg-slate-900 border border-white/10 rounded-3xl p-8 max-w-md w-full shadow-2xl">
            <h3 class="text-2xl font-black text-white italic mb-6">POST NEW TRADE</h3>
            <div class="space-y-4">
                <div>
                    <label class="text-[9px] text-slate-500 uppercase font-bold">Resource Type</label>
                    <select id="new-listing-res" class="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white">
                        <option value="GOLD">GOLD</option>
                        <option value="IRON">IRON</option>
                        <option value="TIMBER">TIMBER</option>
                    </select>
                </div>
                <div>
                    <label class="text-[9px] text-slate-500 uppercase font-bold">Amount to Sell</label>
                    <input type="number" id="new-listing-amount" class="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white" placeholder="e.g. 5000">
                </div>
                <div>
                    <label class="text-[9px] text-slate-500 uppercase font-bold">Requested Price (Gold Coins)</label>
                    <input type="number" id="new-listing-price" class="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-amber-500" placeholder="e.g. 10">
                </div>
                <div class="flex gap-4 pt-4">
                    <button onclick="this.closest('#create-listing-modal').remove()" class="flex-1 py-3 text-slate-400 font-bold uppercase tracking-widest text-[10px]">Cancel</button>
                    <button onclick="submitNewListing()" class="flex-1 bg-cyan-600 text-white font-bold py-3 rounded-xl uppercase tracking-widest text-[10px] shadow-lg shadow-cyan-600/20">Publish Ad</button>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

async function submitNewListing() {
    const offeredResource = document.getElementById('new-listing-res').value;
    const offeredAmount = parseInt(document.getElementById('new-listing-amount').value);
    const requestedPriceGoldCoins = parseInt(document.getElementById('new-listing-price').value);

    try {
        const res = await fetch('/api/market/list', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: window.currentUserId, offeredResource, offeredAmount, requestedPriceGoldCoins })
        });
        const data = await res.json();
        if (data._id) {
            window.dispatchNotification({ title: 'LISTING ACTIVE', body: 'Your trade offer is now live.', category: 'SYSTEM' });
            document.getElementById('create-listing-modal').remove();
            document.getElementById('marketplace-modal').remove();
            openMarketplace();
        } else {
            alert(data.msg);
        }
    } catch (e) { console.error(e); }
}

window.openMarketplace = openMarketplace;


class MercenaryRecruitment {
    constructor() {
        this.isOpen = false;
        this.selectedCamp = null;
        this.hireAmount = 10;
        this.selectedType = 'infantry';

        this.initDOM();
        this.bindEvents();
    }

    initDOM() {
        const root = document.getElementById('mercenary-recruitment-root');
        if (!root) return;

        root.innerHTML = `
            <div id="mercenary-modal" class="hidden fixed inset-0 bg-black/80 backdrop-blur-md z-[30000] items-center justify-center p-4">
                <div class="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
                    
                    <!-- Header -->
                    <div class="bg-slate-800 px-6 py-4 flex justify-between items-center border-b border-slate-700">
                        <div>
                            <h2 class="text-xl font-black text-amber-500 tracking-tighter uppercase">MERCENARY OUTPOST</h2>
                            <p id="camp-type-label" class="text-slate-400 text-[10px] uppercase font-bold tracking-widest">Bruiser Syndicate</p>
                        </div>
                        <button id="close-mercenary-btn" class="text-slate-500 hover:text-white text-2xl">✕</button>
                    </div>

                    <!-- Content -->
                    <div class="p-8 flex flex-col gap-6">
                        
                        <!-- Unit Selection -->
                        <div class="grid grid-cols-3 gap-4">
                            <button class="unit-type-btn bg-slate-800 border-2 border-transparent p-4 rounded-xl flex flex-col items-center gap-2 hover:bg-slate-700 transition-all active:scale-95" data-type="infantry">
                                <span class="text-3xl">🪓</span>
                                <span class="text-[10px] font-bold uppercase text-slate-400">Infantry</span>
                                <span id="stock-infantry" class="text-xs text-amber-500">0</span>
                            </button>
                            <button class="unit-type-btn bg-slate-800 border-2 border-transparent p-4 rounded-xl flex flex-col items-center gap-2 hover:bg-slate-700 transition-all active:scale-95" data-type="cavalry">
                                <span class="text-3xl">🏇</span>
                                <span class="text-[10px] font-bold uppercase text-slate-400">Cavalry</span>
                                <span id="stock-cavalry" class="text-xs text-amber-500">0</span>
                            </button>
                            <button class="unit-type-btn bg-slate-800 border-2 border-transparent p-4 rounded-xl flex flex-col items-center gap-2 hover:bg-slate-700 transition-all active:scale-95" data-type="archers">
                                <span class="text-3xl">🏹</span>
                                <span class="text-[10px] font-bold uppercase text-slate-400">Archers</span>
                                <span id="stock-archers" class="text-xs text-amber-500">0</span>
                            </button>
                        </div>

                        <!-- Amount Control -->
                        <div class="bg-slate-950/50 p-6 rounded-xl border border-slate-800 flex flex-col gap-4">
                            <div class="flex justify-between items-center text-xs font-bold uppercase tracking-widest">
                                <span class="text-slate-500">Recruitment Quantity</span>
                                <span id="hire-amount-label" class="text-white">10</span>
                            </div>
                            <input type="range" id="hire-range" min="1" max="100" value="10" class="w-full accent-amber-500">
                            <div class="flex justify-between text-[10px] text-slate-600 font-bold">
                                <span>1</span>
                                <span>100</span>
                            </div>
                        </div>

                        <!-- Cost & Confirm -->
                        <div class="flex flex-col gap-3">
                            <div class="flex justify-between items-center px-2">
                                <span class="text-slate-400 text-xs font-bold uppercase">Total Contract Value:</span>
                                <span id="total-cost" class="text-xl font-black text-amber-400">🪙 0</span>
                            </div>
                            <button id="confirm-hire-btn" class="w-full bg-amber-600 hover:bg-amber-500 text-white font-black py-4 rounded-xl shadow-lg shadow-amber-900/20 transition-all uppercase tracking-widest text-sm active:scale-[0.98]">
                                SIGN CONTRACT & ENLIST
                            </button>
                        </div>

                    </div>

                </div>
            </div>
        `;
    }

    bindEvents() {
        document.getElementById('close-mercenary-btn').onclick = () => this.close();
        
        document.getElementById('hire-range').oninput = (e) => {
            this.hireAmount = parseInt(e.target.value);
            document.getElementById('hire-amount-label').textContent = this.hireAmount;
            this.updateCost();
        };

        const btns = document.querySelectorAll('.unit-type-btn');
        btns.forEach(btn => {
            btn.onclick = () => {
                btns.forEach(b => b.classList.remove('border-amber-500', 'bg-slate-700'));
                btn.classList.add('border-amber-500', 'bg-slate-700');
                this.selectedType = btn.dataset.type;
                this.updateCost();
            };
        });

        document.getElementById('confirm-hire-btn').onclick = () => this.recruit();
        
        // Initial select
        document.querySelector('[data-type="infantry"]').click();
    }

    open(camp) {
        this.selectedCamp = camp;
        this.isOpen = true;
        
        document.getElementById('mercenary-modal').classList.remove('hidden');
        document.getElementById('mercenary-modal').classList.add('flex');
        
        document.getElementById('camp-type-label').textContent = camp.campType + ' OUTPOST';
        document.getElementById('stock-infantry').textContent = camp.mercenaryStock.infantry;
        document.getElementById('stock-cavalry').textContent = camp.mercenaryStock.cavalry;
        document.getElementById('stock-archers').textContent = camp.mercenaryStock.archers;
        
        this.updateCost();
    }

    close() {
        this.isOpen = false;
        document.getElementById('mercenary-modal').classList.add('hidden');
        document.getElementById('mercenary-modal').classList.remove('flex');
    }

    updateCost() {
        if (!this.selectedCamp) return;
        const total = this.selectedCamp.costPerUnit * this.hireAmount;
        document.getElementById('total-cost').textContent = '🪙 ' + total.toLocaleString();
    }

    async recruit() {
        const userId = localStorage.getItem('rts_userId');
        if (!userId || !this.selectedCamp) return;

        try {
            const res = await fetch('/api/mercenary/hire-army', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId,
                    campId: this.selectedCamp._id,
                    hireCount: this.hireAmount,
                    troopType: this.selectedType
                })
            });

            if (!res.ok) {
                const err = await res.json();
                alert(err.msg || 'Recruitment failed.');
                return;
            }

            const data = await res.json();
            alert(\`Successfully enlisted \${this.hireAmount} \${this.selectedType}!\`);
            
            // Update stock locally
            this.selectedCamp.mercenaryStock = data.newStock;
            document.getElementById('stock-' + this.selectedType).textContent = data.newStock[this.selectedType.toLowerCase()];
            
            if (window.audioEngine) window.audioEngine.playSound('coin_clink');
            
            this.close();
        } catch (err) {
            console.error('[Recruitment] API Error:', err);
        }
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.mercenaryRecruitment = new MercenaryRecruitment();
});

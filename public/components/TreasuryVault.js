/**
 * TreasuryVault Component
 * Premium dark-mode financial overview interface
 */

window.renderTreasuryVault = async (allianceTag) => {
    const container = document.getElementById('treasury-vault-container');
    if (!container) return;

    try {
        const res = await fetch(`/api/treasury/balance?allianceTag=\${allianceTag}`);
        const { treasury, history } = await res.json();

        container.innerHTML = `
            <div class="max-w-4xl w-full bg-slate-900 border-2 border-indigo-500/30 rounded-[2.5rem] p-10 shadow-[0_0_100px_rgba(99,102,241,0.1)] relative overflow-hidden">
                <div class="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 blur-[120px] -z-10"></div>
                
                <!-- Header -->
                <div class="flex justify-between items-end mb-12">
                    <div>
                        <h1 class="text-4xl font-black text-white tracking-tighter uppercase">Alliance Treasury</h1>
                        <p class="text-indigo-400 text-[10px] font-bold tracking-[0.4em] mt-2">War Chest Management Node</p>
                    </div>
                    <div class="text-right">
                        <span class="text-slate-500 text-[10px] uppercase font-bold block mb-1">Current Tax Rate</span>
                        <span class="text-3xl font-black text-white">\${Math.round(treasury.taxRate * 100)}%</span>
                    </div>
                </div>

                <!-- Asset Widgets -->
                <div class="grid grid-cols-2 gap-8 mb-12">
                    <div class="bg-gradient-to-br from-yellow-500/10 to-transparent p-8 rounded-3xl border border-yellow-500/20 relative overflow-hidden group">
                        <div class="absolute -right-4 -bottom-4 text-8xl opacity-10 grayscale group-hover:grayscale-0 transition-all">💰</div>
                        <span class="text-slate-500 text-[10px] font-bold uppercase tracking-widest block mb-2">Vaulted Gold</span>
                        <span class="text-5xl font-black text-white font-mono">\${treasury.balance.gold.toLocaleString()}</span>
                    </div>
                    <div class="bg-gradient-to-br from-blue-500/10 to-transparent p-8 rounded-3xl border border-blue-500/20 relative overflow-hidden group">
                        <div class="absolute -right-4 -bottom-4 text-8xl opacity-10 grayscale group-hover:grayscale-0 transition-all">⛓️</div>
                        <span class="text-slate-500 text-[10px] font-bold uppercase tracking-widest block mb-2">Vaulted Iron</span>
                        <span class="text-5xl font-black text-white font-mono">\${treasury.balance.iron.toLocaleString()}</span>
                    </div>
                </div>

                <!-- Configuration (Leaders Only Mockup) -->
                <div class="bg-black/30 p-8 rounded-3xl border border-white/5 mb-12">
                    <h3 class="text-white text-xs font-bold uppercase tracking-widest mb-6">Treasury Directives</h3>
                    <div class="flex items-center gap-8">
                        <div class="flex-1">
                            <div class="flex justify-between text-[10px] text-slate-500 mb-2 font-bold">
                                <span>TAX PERCENTAGE</span>
                                <span id="tax-slider-val">\${Math.round(treasury.taxRate * 100)}%</span>
                            </div>
                            <input type="range" min="0" max="30" value="\${Math.round(treasury.taxRate * 100)}" 
                                   class="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                                   oninput="document.getElementById('tax-slider-val').innerText = this.value + '%'">
                        </div>
                        <button onclick="updateTaxRate('\${allianceTag}')" class="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all">Deploy Change</button>
                    </div>
                </div>

                <!-- Transaction Ledger -->
                <div class="space-y-4">
                    <h3 class="text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-2">Audit Logs</h3>
                    <div class="overflow-hidden rounded-2xl border border-white/5">
                        <table class="w-full text-left text-xs">
                            <thead class="bg-white/5 text-slate-500 font-bold uppercase tracking-widest">
                                <tr>
                                    <th class="p-4">Action</th>
                                    <th class="p-4">Amount</th>
                                    <th class="p-4 text-right">Timestamp</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-white/5">
                                \${history.map(log => `
                                    <tr class="hover:bg-white/5 transition-all">
                                        <td class="p-4 text-white font-bold">\${log.type.replace('_', ' ')}</td>
                                        <td class="p-4 font-mono \${log.type === 'TAX_DEPOSIT' ? 'text-green-400' : 'text-red-400'}">
                                            \${log.amount.gold > 0 ? '💰' + log.amount.gold : ''} 
                                            \${log.amount.iron > 0 ? '⛓️' + log.amount.iron : ''}
                                        </td>
                                        <td class="p-4 text-slate-500 text-right">\${new Date(log.timestamp).toLocaleString()}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
    } catch (err) {
        console.error('Treasury Load Error:', err);
    }
};

window.updateTaxRate = async (allianceTag) => {
    const rate = parseInt(document.getElementById('tax-slider-val').innerText) / 100;
    const res = await fetch('/api/treasury/set-tax', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: localStorage.getItem('rts_userId'), allianceTag, taxRate: rate })
    });
    if (res.ok) alert('Alliance Tax Rate Updated');
};


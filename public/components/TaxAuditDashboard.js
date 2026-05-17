class TaxAuditDashboard {
    constructor() {
        this.isOpen = false;
        this.data = null;
        
        this.initDOM();
        this.bindEvents();
    }

    initDOM() {
        const root = document.getElementById('tax-dashboard-root');
        root.innerHTML = `
            <!-- Tax Audit Dashboard Overlay -->
            <div id="tax-dashboard-overlay" class="\${this.isOpen ? 'flex' : 'hidden'} fixed inset-0 bg-slate-950/95 backdrop-blur-md z-[25000] pointer-events-auto items-center justify-center p-8 transition-opacity">
                
                <div class="w-full max-w-7xl h-[90vh] bg-slate-900 border border-slate-700 shadow-2xl rounded-2xl flex flex-col overflow-hidden relative">
                    
                    <!-- Header -->
                    <div class="px-8 py-6 border-b border-slate-800 flex justify-between items-center bg-slate-900 z-10">
                        <div>
                            <h2 class="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-600 tracking-wider">TAX LEDGER AUDIT</h2>
                            <p class="text-slate-400 text-sm mt-1 uppercase tracking-widest font-semibold">Alliance Revenue Intelligence</p>
                        </div>
                        <div class="flex items-center gap-4">
                            <button id="refresh-tax-btn" class="bg-slate-800 hover:bg-slate-700 text-white p-3 rounded-lg shadow transition-colors" title="Refresh Data">
                                🔄
                            </button>
                            <button id="close-tax-dashboard-btn" class="text-slate-500 hover:text-white text-3xl font-light transition-colors">✕</button>
                        </div>
                    </div>

                    <!-- Loading State -->
                    <div id="tax-loading-state" class="absolute inset-0 z-20 bg-slate-900/80 flex items-center justify-center hidden">
                        <div class="text-amber-500 text-2xl font-bold animate-pulse tracking-widest">DECRYPTING LEDGER...</div>
                    </div>

                    <!-- Scrollable Content Body -->
                    <div class="flex-1 overflow-y-auto p-8 flex flex-col gap-8 bg-slate-900 relative">
                        
                        <!-- Metric Cards Array -->
                        <div class="grid grid-cols-1 md:grid-cols-4 gap-6" id="tax-metric-cards">
                            <div class="bg-slate-800/50 border border-slate-700 rounded-xl p-6 flex flex-col justify-center shadow-inner">
                                <span class="text-slate-500 text-xs font-bold uppercase tracking-widest mb-2">Total Gold Siphoned</span>
                                <span id="metric-gold" class="text-3xl font-black text-amber-400">0</span>
                            </div>
                            <div class="bg-slate-800/50 border border-slate-700 rounded-xl p-6 flex flex-col justify-center shadow-inner">
                                <span class="text-slate-500 text-xs font-bold uppercase tracking-widest mb-2">Total Iron Siphoned</span>
                                <span id="metric-iron" class="text-3xl font-black text-slate-300">0</span>
                            </div>
                            <div class="bg-slate-800/50 border border-slate-700 rounded-xl p-6 flex flex-col justify-center shadow-inner">
                                <span class="text-slate-500 text-xs font-bold uppercase tracking-widest mb-2">Total Timber Siphoned</span>
                                <span id="metric-timber" class="text-3xl font-black text-green-600">0</span>
                            </div>
                            <div class="bg-slate-800/50 border border-slate-700 rounded-xl p-6 flex flex-col justify-center shadow-inner relative overflow-hidden">
                                <span class="text-slate-500 text-xs font-bold uppercase tracking-widest mb-2">Foreign Rival Tax</span>
                                <span id="metric-foreign" class="text-3xl font-black text-emerald-400">0%</span>
                                <div class="absolute bottom-0 left-0 h-1 bg-emerald-500 transition-all" id="metric-foreign-bar" style="width: 0%;"></div>
                            </div>
                        </div>

                        <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            
                            <!-- Left Col: Hotspots & Top Contributors -->
                            <div class="lg:col-span-1 flex flex-col gap-8">
                                
                                <!-- Geographic Hotspots -->
                                <div class="bg-slate-800/40 border border-slate-700 rounded-xl overflow-hidden flex flex-col shadow-lg h-96">
                                    <div class="bg-slate-800 p-4 border-b border-slate-700">
                                        <h3 class="text-white font-bold tracking-widest text-sm">GEOGRAPHIC HOTSPOTS</h3>
                                    </div>
                                    <div class="flex-1 overflow-y-auto p-4 space-y-3" id="tax-hotspots-container">
                                        <!-- Hotspots injected here -->
                                    </div>
                                </div>

                                <!-- Top Contributors -->
                                <div class="bg-slate-800/40 border border-slate-700 rounded-xl overflow-hidden flex flex-col shadow-lg h-96">
                                    <div class="bg-slate-800 p-4 border-b border-slate-700">
                                        <h3 class="text-white font-bold tracking-widest text-sm">TOP CONTRIBUTORS</h3>
                                    </div>
                                    <div class="flex-1 overflow-y-auto p-4 space-y-3" id="tax-contributors-container">
                                        <!-- Contributors injected here -->
                                    </div>
                                </div>

                            </div>

                            <!-- Right Col: Historical Revenue Grid -->
                            <div class="lg:col-span-2 bg-slate-800/40 border border-slate-700 rounded-xl overflow-hidden flex flex-col shadow-lg">
                                <div class="bg-slate-800 p-4 border-b border-slate-700 flex justify-between items-center">
                                    <h3 class="text-white font-bold tracking-widest text-sm">RECENT TRANSACTIONS</h3>
                                </div>
                                <div class="flex-1 overflow-auto">
                                    <table class="w-full text-left text-sm text-slate-300">
                                        <thead class="text-xs uppercase bg-slate-800/80 text-slate-400 sticky top-0">
                                            <tr>
                                                <th class="px-6 py-4 font-semibold tracking-widest">Timestamp</th>
                                                <th class="px-6 py-4 font-semibold tracking-widest">Player</th>
                                                <th class="px-6 py-4 font-semibold tracking-widest">Alignment</th>
                                                <th class="px-6 py-4 font-semibold tracking-widest">Resource</th>
                                                <th class="px-6 py-4 font-semibold tracking-widest text-right">Volume</th>
                                                <th class="px-6 py-4 font-semibold tracking-widest text-right">Coords</th>
                                            </tr>
                                        </thead>
                                        <tbody id="tax-transactions-body" class="divide-y divide-slate-700/50">
                                            <!-- Transactions injected here -->
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                        </div>
                    </div>
                </div>
            </div>
        `;

        if (!document.getElementById('open-tax-dashboard-btn')) {
            const openBtn = document.createElement('button');
            openBtn.id = 'open-tax-dashboard-btn';
            openBtn.className = 'absolute left-5 top-20 bg-amber-600 text-white p-3 rounded-xl font-bold pointer-events-auto shadow-lg hover:scale-105 transition-transform z-[15000] flex items-center gap-2';
            openBtn.innerHTML = '<span>📊</span> TAX AUDIT';
            document.body.appendChild(openBtn);
        }
    }

    bindEvents() {
        document.getElementById('open-tax-dashboard-btn').addEventListener('click', () => {
            this.isOpen = true;
            document.getElementById('tax-dashboard-overlay').classList.remove('hidden');
            document.getElementById('tax-dashboard-overlay').classList.add('flex');
            this.fetchAuditData();
        });

        document.getElementById('close-tax-dashboard-btn').addEventListener('click', () => {
            this.isOpen = false;
            document.getElementById('tax-dashboard-overlay').classList.add('hidden');
            document.getElementById('tax-dashboard-overlay').classList.remove('flex');
        });

        document.getElementById('refresh-tax-btn').addEventListener('click', () => {
            this.fetchAuditData();
        });
    }

    async fetchAuditData() {
        if (!window.userId) return; // Need auth

        const loader = document.getElementById('tax-loading-state');
        loader.classList.remove('hidden');

        try {
            const res = await fetch('/api/tax/audit-summary', {
                headers: { 'x-user-id': window.userId }
            });

            if (!res.ok) {
                if (res.status === 403) {
                    alert('Access Denied. Only alliance officers may view the tax ledger.');
                }
                throw new Error('Network response was not ok');
            }

            this.data = await res.json();
            this.renderDashboard();
        } catch (err) {
            console.error('[TaxDashboard] Fetch error:', err);
        } finally {
            loader.classList.add('hidden');
        }
    }

    renderDashboard() {
        if (!this.data) return;

        // 1. Process Metrics
        let totalGold = 0, totalIron = 0, totalTimber = 0;
        this.data.RevenueOverTime.forEach(rev => {
            if (rev._id.resourceType === 'GOLD') totalGold += rev.totalAmount;
            if (rev._id.resourceType === 'IRON') totalIron += rev.totalAmount;
            if (rev._id.resourceType === 'TIMBER') totalTimber += rev.totalAmount;
        });

        const totalAll = totalGold + totalIron + totalTimber;
        const foreignIncomeRow = this.data.ForeignTaxIncome.find(r => r._id.isForeign === true);
        const foreignAmount = foreignIncomeRow ? foreignIncomeRow.totalAmount : 0;
        const foreignPercentage = totalAll > 0 ? ((foreignAmount / totalAll) * 100).toFixed(1) : 0;

        document.getElementById('metric-gold').textContent = Math.floor(totalGold).toLocaleString();
        document.getElementById('metric-iron').textContent = Math.floor(totalIron).toLocaleString();
        document.getElementById('metric-timber').textContent = Math.floor(totalTimber).toLocaleString();
        document.getElementById('metric-foreign').textContent = \`\${foreignPercentage}%\`;
        document.getElementById('metric-foreign-bar').style.width = \`\${foreignPercentage}%\`;

        // 2. Render Hotspots
        const hotspotsContainer = document.getElementById('tax-hotspots-container');
        hotspotsContainer.innerHTML = '';
        if (this.data.Hotspots.length === 0) {
            hotspotsContainer.innerHTML = '<p class="text-slate-500 text-center text-sm mt-10">No active posts generating yield.</p>';
        } else {
            const maxYield = Math.max(...this.data.Hotspots.map(h => h.totalYield));
            this.data.Hotspots.forEach(spot => {
                const efficiency = (spot.totalYield / maxYield) * 100;
                let badgeColor = 'bg-amber-500';
                if (efficiency > 75) badgeColor = 'bg-emerald-500';
                else if (efficiency < 25) badgeColor = 'bg-red-500';

                hotspotsContainer.innerHTML += \`
                    <div class="bg-slate-800 p-3 rounded flex items-center justify-between border border-slate-700/50 hover:border-slate-500 transition-colors cursor-pointer" onclick="if(window.camera) { window.camera.x = \${spot.coordinates.x}; window.camera.y = \${spot.coordinates.y}; }">
                        <div class="flex items-center gap-3">
                            <div class="w-3 h-3 rounded-full \${badgeColor} shadow-[0_0_10px_rgba(0,0,0,0.5)]"></div>
                            <div>
                                <div class="text-white text-sm font-bold">Post [\${Math.floor(spot.coordinates.x)}, \${Math.floor(spot.coordinates.y)}]</div>
                                <div class="text-slate-400 text-xs tracking-widest">\${Math.floor(spot.totalYield).toLocaleString()} UNITS</div>
                            </div>
                        </div>
                        <div class="text-slate-500 hover:text-white transition-colors">📍</div>
                    </div>
                \`;
            });
        }

        // 3. Render Contributors
        const contribContainer = document.getElementById('tax-contributors-container');
        contribContainer.innerHTML = '';
        if (this.data.TopContributors.length === 0) {
            contribContainer.innerHTML = '<p class="text-slate-500 text-center text-sm mt-10">No contributors yet.</p>';
        } else {
            this.data.TopContributors.forEach((c, i) => {
                const isRival = c._id.contributorAllianceTag !== window.playerAllianceTag && c._id.contributorAllianceTag !== 'NONE';
                const tagBadge = c._id.contributorAllianceTag === 'NONE' 
                    ? '<span class="text-slate-500 text-[10px]">IND</span>'
                    : \`<span class="\${isRival ? 'text-red-400' : 'text-blue-400'} text-[10px] font-bold">[\${c._id.contributorAllianceTag}]</span>\`;

                contribContainer.innerHTML += \`
                    <div class="bg-slate-800 p-3 rounded flex items-center justify-between border border-slate-700/50">
                        <div class="flex items-center gap-3">
                            <div class="text-slate-500 font-bold w-4 text-right">\${i + 1}</div>
                            <div>
                                <div class="text-white text-sm font-bold">\${c.username} \${tagBadge}</div>
                                <div class="text-slate-400 text-xs">Siphoned: \${Math.floor(c.totalGenerated).toLocaleString()}</div>
                            </div>
                        </div>
                    </div>
                \`;
            });
        }

        // 4. Render Transactions
        const txBody = document.getElementById('tax-transactions-body');
        txBody.innerHTML = '';
        if (this.data.RecentTransactions.length === 0) {
            txBody.innerHTML = '<tr><td colspan="6" class="px-6 py-8 text-center text-slate-500 uppercase tracking-widest text-sm">No recent transactions</td></tr>';
        } else {
            this.data.RecentTransactions.forEach(tx => {
                const dateObj = new Date(tx.timestamp);
                const timeStr = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                const dateStr = dateObj.toLocaleDateString([], { month: 'short', day: 'numeric' });
                
                const isRival = tx.contributorAllianceTag !== window.playerAllianceTag && tx.contributorAllianceTag !== 'NONE';
                const tagColor = tx.contributorAllianceTag === 'NONE' ? 'text-slate-500' : (isRival ? 'text-red-400' : 'text-blue-400');
                
                let resColor = 'text-amber-400';
                if (tx.resourceType === 'IRON') resColor = 'text-slate-300';
                if (tx.resourceType === 'TIMBER') resColor = 'text-green-500';

                txBody.innerHTML += \`
                    <tr class="hover:bg-slate-800/80 transition-colors">
                        <td class="px-6 py-4 whitespace-nowrap text-xs text-slate-400">\${dateStr} \${timeStr}</td>
                        <td class="px-6 py-4 whitespace-nowrap text-sm font-bold text-white">\${tx.username}</td>
                        <td class="px-6 py-4 whitespace-nowrap text-xs font-bold \${tagColor}">[\${tx.contributorAllianceTag}]</td>
                        <td class="px-6 py-4 whitespace-nowrap text-xs font-bold \${resColor} tracking-widest">\${tx.resourceType}</td>
                        <td class="px-6 py-4 whitespace-nowrap text-sm font-mono text-right text-white">+\${tx.amountTaxed.toFixed(2)}</td>
                        <td class="px-6 py-4 whitespace-nowrap text-xs font-mono text-right text-slate-500 hover:text-cyan-400 cursor-pointer transition-colors" onclick="if(window.camera) { window.camera.x = \${tx.coordinates.x}; window.camera.y = \${tx.coordinates.y}; document.getElementById('close-tax-dashboard-btn').click(); }">
                            [\${Math.floor(tx.coordinates.x)}, \${Math.floor(tx.coordinates.y)}]
                        </td>
                    </tr>
                \`;
            });
        }
    }
}

// Auto-initialize when loaded
window.addEventListener('DOMContentLoaded', () => {
    window.taxAuditDashboard = new TaxAuditDashboard();
});

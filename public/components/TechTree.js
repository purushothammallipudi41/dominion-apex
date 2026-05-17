/**
 * TechTree Component
 * Interactive visual tech upgrade tree
 */

window.renderTechTree = async (allianceTag) => {
    const container = document.getElementById('tech-tree-container');
    if (!container) return;

    try {
        const res = await fetch(`/api/tech/state?allianceTag=\${allianceTag}`);
        const { progress, nodes } = await res.json();

        const getLevel = (id) => progress?.upgrades?.find(u => u.techId === id)?.currentLevel || 0;

        container.innerHTML = `
            <div class="max-w-6xl w-full bg-slate-900/90 backdrop-blur-xl border-2 border-cyan-500/20 rounded-[3rem] p-12 shadow-[0_0_120px_rgba(6,182,212,0.1)] relative">
                <div class="text-center mb-16">
                    <h1 class="text-5xl font-black text-white tracking-tighter uppercase italic">Alliance Tech Matrix</h1>
                    <p class="text-cyan-400 text-[10px] font-bold tracking-[0.5em] mt-4 uppercase">Direct Faction Attribute Multipliers</p>
                </div>

                <div class="grid grid-cols-3 gap-12 relative">
                    <!-- Tree Branches & Connections (Simplified Layout) -->
                    \${Object.values(nodes).map(node => {
                        const level = getLevel(node.techId);
                        const isMax = level >= node.maxLevel;
                        const isUnlocked = node.prerequisites.every(p => getLevel(p) > 0);
                        
                        return `
                            <div onclick="selectTechNode('\${node.techId}', '\${allianceTag}')" 
                                 class="group cursor-pointer p-8 rounded-3xl border-2 transition-all duration-500 
                                 \${isUnlocked ? 'bg-slate-800/50 border-white/5 hover:border-cyan-500/50 hover:bg-slate-800' : 'bg-black/20 border-white/5 opacity-50 grayscale'}
                                 \${isMax ? 'border-yellow-500/50 shadow-[0_0_30px_rgba(234,179,8,0.1)]' : ''}">
                                
                                <div class="flex justify-between items-start mb-6">
                                    <span class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Level \${level} / \${node.maxLevel}</span>
                                    \${isMax ? '<span class="text-yellow-500 text-[10px] font-black uppercase tracking-tighter">MASTERED</span>' : ''}
                                </div>
                                
                                <h3 class="text-white text-xl font-black mb-3 group-hover:text-cyan-400 transition-colors">\${node.name}</h3>
                                <div class="space-y-2">
                                    \${Object.entries(node.modifiersPerLevel).map(([key, val]) => `
                                        <div class="flex justify-between text-[10px]">
                                            <span class="text-slate-500 uppercase">\${key.replace('Multiplier', '')}</span>
                                            <span class="text-cyan-400 font-mono">+\${Math.round(val * level * 100)}%</span>
                                        </div>
                                    `).join('')}
                                </div>

                                <div class="mt-8 h-1 bg-slate-900 rounded-full overflow-hidden">
                                    <div class="h-full bg-cyan-500 transition-all duration-1000" style="width: \${(level / node.maxLevel) * 100}%"></div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>

                <!-- Side Panel Overlay (Research) -->
                <div id="tech-research-panel" class="absolute top-0 right-0 h-full w-96 bg-black/60 backdrop-blur-2xl border-l border-white/10 p-12 translate-x-full transition-transform duration-500 rounded-r-[3rem] hidden flex-col">
                    <button onclick="hideTechPanel()" class="text-slate-500 hover:text-white mb-12 self-end">✕ CLOSE</button>
                    <div id="tech-panel-content"></div>
                </div>
            </div>
        `;
    } catch (err) {
        console.error('Tech Tree Load Error:', err);
    }
};

window.selectTechNode = async (techId, allianceTag) => {
    const res = await fetch(\`/api/tech/state?allianceTag=\${allianceTag}\`);
    const { progress, nodes } = await res.json();
    const node = nodes[techId];
    const level = progress?.upgrades?.find(u => u.techId === techId)?.currentLevel || 0;
    
    const panel = document.getElementById('tech-research-panel');
    const content = document.getElementById('tech-panel-content');
    
    const costMultiplier = Math.pow(node.costMultiplierPerLevel, level);
    const goldCost = Math.floor(node.baseCost.gold * costMultiplier);
    const ironCost = Math.floor(node.baseCost.iron * costMultiplier);

    content.innerHTML = `
        <h2 class="text-3xl font-black text-white uppercase italic tracking-tighter mb-4">\${node.name}</h2>
        <p class="text-slate-500 text-xs mb-12 uppercase tracking-widest leading-loose">Faction-wide attribute enhancement matrix level \${level + 1} optimization.</p>
        
        <div class="space-y-8 mb-12">
            <div class="bg-white/5 p-6 rounded-2xl border border-white/5">
                <span class="text-[10px] text-slate-500 uppercase font-bold block mb-4">Required Investment</span>
                <div class="flex gap-4">
                    <div class="flex items-center gap-2">
                        <span class="text-xl">💰</span>
                        <span class="text-xl font-black text-white">\${goldCost.toLocaleString()}</span>
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="text-xl">⛓️</span>
                        <span class="text-xl font-black text-white">\${ironCost.toLocaleString()}</span>
                    </div>
                </div>
            </div>
        </div>

        <button onclick="commitResearch('\${techId}', '\${allianceTag}')" class="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-black py-5 rounded-2xl shadow-lg transition-all uppercase tracking-[0.3em] text-xs">Authorize Upgrade</button>
    `;
    
    panel.style.display = 'flex';
    setTimeout(() => panel.style.transform = 'translateX(0)', 10);
};

window.hideTechPanel = () => {
    const panel = document.getElementById('tech-research-panel');
    panel.style.transform = 'translateX(100%)';
    setTimeout(() => panel.style.display = 'none', 500);
};

window.commitResearch = async (techId, allianceTag) => {
    const res = await fetch('/api/tech/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: localStorage.getItem('rts_userId'), allianceTag, techId })
    });
    const data = await res.json();
    if (res.ok) {
        alert(\`Success! New Level: \${data.newLevel}\`);
        window.renderTechTree(allianceTag);
    } else {
        alert(\`Error: \${data.msg}\`);
    }
};


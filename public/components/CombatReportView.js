/**
 * CombatReportView Component
 * High-fidelity Tailwind CSS battle summary card
 */

window.renderCombatReport = (report) => {
    const container = document.getElementById('combat-report-modal');
    if (!container) return;

    const isVictory = report.result === 'VICTORY';
    const accentColor = isVictory ? 'text-green-400' : 'text-red-500';
    const bgColor = isVictory ? 'bg-green-500/10' : 'bg-red-500/10';
    const borderColor = isVictory ? 'border-green-500/30' : 'border-red-500/30';

    const atkTotalInit = report.attackerTotals.initial.infantry + report.attackerTotals.initial.cavalry + report.attackerTotals.initial.archers;
    const atkTotalLoss = report.attackerTotals.losses.infantry + report.attackerTotals.losses.cavalry + report.attackerTotals.losses.archers;
    const atkPercent = Math.max(0, 100 - (atkTotalLoss / atkTotalInit * 100));

    const defTotalInit = report.defenderTotals.initial.infantry + report.defenderTotals.initial.cavalry + report.defenderTotals.initial.archers;
    const defTotalLoss = report.defenderTotals.losses.infantry + report.defenderTotals.losses.cavalry + report.defenderTotals.losses.archers;
    const defPercent = Math.max(0, 100 - (defTotalLoss / defTotalInit * 100));

    container.innerHTML = `
        <div class="max-w-2xl w-full bg-slate-900 border-2 \${borderColor} rounded-[2rem] p-8 shadow-2xl overflow-hidden relative">
            <div class="absolute top-0 left-0 w-full h-1 \${isVictory ? 'bg-green-500' : 'bg-red-500'}"></div>
            
            <!-- Header Section -->
            <div class="text-center mb-8">
                <h1 class="text-6xl font-black italic tracking-tighter \${accentColor}">\${report.result}</h1>
                <p class="text-slate-500 text-[10px] uppercase tracking-[0.5em] mt-2">Siege of Shard Sector [\${report.targetCoordinates.x}, \${report.targetCoordinates.y}]</p>
            </div>

            <!-- Force Comparison Bars -->
            <div class="space-y-6 mb-10">
                <div class="relative pt-1">
                    <div class="flex items-center justify-between text-xs mb-1">
                        <span class="text-slate-300 font-bold uppercase">Alliance Expedition Force</span>
                        <span class="text-white">\${Math.round(atkPercent)}% Remaining</span>
                    </div>
                    <div class="overflow-hidden h-2 text-xs flex rounded bg-slate-800">
                        <div style="width:\${atkPercent}%" class="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center \${isVictory ? 'bg-green-500' : 'bg-orange-500'}"></div>
                    </div>
                </div>
                <div class="relative pt-1">
                    <div class="flex items-center justify-between text-xs mb-1">
                        <span class="text-slate-300 font-bold uppercase">Enemy Garrison Defenses</span>
                        <span class="text-white">\${Math.round(defPercent)}% Remaining</span>
                    </div>
                    <div class="overflow-hidden h-2 text-xs flex rounded bg-slate-800">
                        <div style="width:\${defPercent}%" class="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center \${isVictory ? 'bg-red-500' : 'bg-slate-500'}"></div>
                    </div>
                </div>
            </div>

            <!-- Detailed Breakdown Grid -->
            <div class="grid grid-cols-2 gap-4 mb-8">
                <div class="bg-black/30 p-5 rounded-2xl border border-white/5">
                    <h3 class="text-slate-500 text-[10px] font-bold uppercase mb-4 tracking-widest">Attacker Casualties</h3>
                    <div class="space-y-3">
                        <div class="flex justify-between text-xs">
                            <span class="text-slate-400">⚔️ Infantry</span>
                            <span class="text-red-400 font-mono">-\${report.attackerTotals.losses.infantry}</span>
                        </div>
                        <div class="flex justify-between text-xs">
                            <span class="text-slate-400">🐎 Cavalry</span>
                            <span class="text-red-400 font-mono">-\${report.attackerTotals.losses.cavalry}</span>
                        </div>
                        <div class="flex justify-between text-xs">
                            <span class="text-slate-400">🏹 Archers</span>
                            <span class="text-red-400 font-mono">-\${report.attackerTotals.losses.archers}</span>
                        </div>
                    </div>
                </div>
                <div class="bg-black/30 p-5 rounded-2xl border border-white/5">
                    <h3 class="text-slate-500 text-[10px] font-bold uppercase mb-4 tracking-widest">Defender Casualties</h3>
                    <div class="space-y-3">
                        <div class="flex justify-between text-xs">
                            <span class="text-slate-400">⚔️ Infantry</span>
                            <span class="text-green-400 font-mono">-\${report.defenderTotals.losses.infantry}</span>
                        </div>
                        <div class="flex justify-between text-xs">
                            <span class="text-slate-400">🐎 Cavalry</span>
                            <span class="text-green-400 font-mono">-\${report.defenderTotals.losses.cavalry}</span>
                        </div>
                        <div class="flex justify-between text-xs">
                            <span class="text-green-400 font-mono">🏹 Archers</span>
                            <span class="text-green-400 font-mono">-\${report.defenderTotals.losses.archers}</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Animated Battle Playback Engine -->
            <div class="mb-8 bg-black/40 p-6 rounded-2xl border border-white/5">
                <div class="flex justify-between items-center mb-4">
                    <h3 class="text-slate-500 text-[10px] font-bold uppercase tracking-widest">Battle Playback</h3>
                    <div id="playback-round" class="text-cyan-400 font-mono text-xs">ROUND 0</div>
                </div>
                <div class="space-y-4">
                    <div class="relative h-1 bg-slate-800 rounded-full overflow-hidden">
                        <div id="playback-atk-bar" class="absolute left-0 top-0 h-full bg-cyan-500 transition-all duration-300" style="width:100%"></div>
                    </div>
                    <div class="relative h-1 bg-slate-800 rounded-full overflow-hidden">
                        <div id="playback-def-bar" class="absolute left-0 top-0 h-full bg-red-500 transition-all duration-300" style="width:100%"></div>
                    </div>
                </div>
                <div class="flex justify-center mt-6">
                    <button id="playback-btn" onclick="startBattlePlayback()" class="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white text-[10px] font-bold uppercase tracking-widest rounded-full transition-all">▶ Start Simulation</button>
                </div>
            </div>

            <!-- Resource Loot Widget — Gold is NEVER displayed (structurally protected) -->
            \${isVictory ? \`
            <div class="bg-gradient-to-r from-emerald-500/10 to-transparent p-6 rounded-2xl border border-emerald-500/20">
                <span class="text-[10px] text-emerald-400 font-bold uppercase tracking-widest block mb-3">War Spoils Secured</span>
                <div class="flex items-center gap-6 flex-wrap">
                    \${['wood','iron','stone','food'].map(key => {
                        const icons = { wood: '\u{1FAB5}', iron: '\u26CF\uFE0F', stone: '\u{1FAA8}', food: '\u{1F33E}' };
                        const val = report.playerContributions?.[0]?.lootGained?.[key] || 0;
                        return val > 0 ? \`<div class="flex items-center gap-2"><span class="text-xl">\${icons[key]}</span><span class="text-xl font-black text-white font-mono">\${val}</span></div>\` : '';
                    }).join('')}
                </div>
                <div class="mt-4 flex items-center gap-3 text-[10px] text-amber-500 font-black uppercase tracking-widest bg-amber-500/10 p-3 rounded-xl border border-amber-500/20 shadow-inner">
                    <span class="text-xl">🛡️</span>
                    <span>Gold Vault Intact — Gold assets are structurally protected from all city breaches.</span>
                </div>
            </div>
            \` : ''}

            <button onclick="document.getElementById('combat-report-overlay').style.display='none'" class="w-full mt-8 bg-slate-800 hover:bg-slate-700 text-white font-bold py-4 rounded-2xl transition-all uppercase tracking-[0.3em] text-xs">Dismiss Report</button>
        </div>
    `;
    
    document.getElementById('combat-report-overlay').style.display = 'flex';
};


window.activePlaybackReport = null;
window.startBattlePlayback = () => {
    if (!window.activePlaybackReport) return;
    const history = window.activePlaybackReport.roundHistory;
    const btn = document.getElementById('playback-btn');
    btn.disabled = true;
    btn.innerText = '⌛ Simulating...';

    let roundIdx = 0;
    const atkBar = document.getElementById('playback-atk-bar');
    const defBar = document.getElementById('playback-def-bar');
    const roundText = document.getElementById('playback-round');

    const interval = setInterval(() => {
        if (roundIdx >= history.length) {
            clearInterval(interval);
            btn.innerText = '✅ Simulation Complete';
            return;
        }

        const round = history[roundIdx];
        roundText.innerText = `ROUND ${round.roundNumber}`;
        
        // Update bars based on losses (simplified mapping)
        const atkLoss = (round.attackerLosses.infantry + round.attackerLosses.cavalry + round.attackerLosses.archers) / 10;
        const defLoss = (round.defenderLosses.infantry + round.defenderLosses.cavalry + round.defenderLosses.archers) / 10;
        
        atkBar.style.width = `${Math.max(0, parseFloat(atkBar.style.width) - atkLoss)}%`;
        defBar.style.width = `${Math.max(0, parseFloat(defBar.style.width) - defLoss)}%`;

        roundIdx++;
    }, 400);
};

// Update renderCombatReport to store the report for playback
const originalRender = window.renderCombatReport;
window.renderCombatReport = (report) => {
    window.activePlaybackReport = report;
    originalRender(report);
};

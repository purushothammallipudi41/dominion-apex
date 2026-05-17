const CHEST_STATES = { LOCKED: 'LOCKED', CLAIMABLE: 'CLAIMABLE', CLAIMED: 'CLAIMED' };
const TIER_LABELS = ['TIER I', 'TIER II', 'TIER III'];
const TIER_COLORS = ['text-slate-400', 'text-cyan-400', 'text-amber-400'];

function getChestState(tierIndex, currentValue, tiers, claimedUsers, userId) {
    if (currentValue < tiers[tierIndex]) return CHEST_STATES.LOCKED;
    if (claimedUsers.some(c => c.userId === userId && c.tierIndex === tierIndex)) return CHEST_STATES.CLAIMED;
    return CHEST_STATES.CLAIMABLE;
}

function renderQuestCard(quest, userId) {
    const maxTier = quest.tiers[quest.tiers.length - 1];
    const progress = Math.min(100, (quest.currentValue / maxTier) * 100);

    const tierMarkers = quest.tiers.map((threshold, i) => {
        const pct = (threshold / maxTier) * 100;
        const state = getChestState(i, quest.currentValue, quest.tiers, quest.claimedUsers || [], userId);
        const chestIcon = state === CHEST_STATES.CLAIMED ? '📭' : state === CHEST_STATES.CLAIMABLE ? '🎁' : '🔒';
        const pulse = state === CHEST_STATES.CLAIMABLE ? 'animate-bounce cursor-pointer' : '';
        const opacity = state === CHEST_STATES.LOCKED ? 'opacity-30' : '';
        return `
            <div class="absolute flex flex-col items-center -translate-x-1/2" style="left:${pct}%">
                <span class="text-xl ${pulse} ${opacity}" 
                    onclick="${state === CHEST_STATES.CLAIMABLE ? `claimQuestReward('${quest.questId}',${i})` : ''}"
                    title="${TIER_LABELS[i]}: ${threshold.toLocaleString()}">${chestIcon}</span>
                <span class="${TIER_COLORS[i]} text-[8px] font-bold mt-1">${threshold >= 1000 ? (threshold/1000)+'K' : threshold}</span>
            </div>`;
    }).join('');

    return `
        <div class="bg-slate-800/50 border border-white/5 rounded-2xl p-6 hover:border-indigo-500/20 transition-all">
            <div class="flex justify-between items-start mb-4">
                <div>
                    <h4 class="text-white font-black text-lg">${quest.title}</h4>
                    <p class="text-slate-500 text-xs mt-1">${quest.description}</p>
                </div>
                <span class="text-xs text-slate-400 font-mono bg-black/30 px-2 py-1 rounded-lg">
                    ${quest.currentValue?.toLocaleString() || 0} / ${quest.tiers[quest.tiers.length-1].toLocaleString()}
                </span>
            </div>
            <!-- Progress Bar -->
            <div class="relative mt-6 mb-8">
                <div class="w-full h-3 bg-slate-700 rounded-full overflow-hidden">
                    <div class="h-full bg-gradient-to-r from-indigo-600 to-cyan-500 rounded-full transition-all duration-500"
                         style="width:${progress}%"></div>
                </div>
                <div class="absolute top-0 left-0 w-full" style="transform: translateY(-120%)">
                    ${tierMarkers}
                </div>
            </div>
        </div>`;
}

async function openAllianceQuests() {
    const allianceTag = localStorage.getItem('rts_allianceTag');
    const userId = window.currentUserId;
    if (!allianceTag) return alert('Join an alliance to access quests.');

    try {
        const res = await fetch(`/api/quests/status?allianceTag=${allianceTag}`);
        const data = await res.json();

        const existing = document.getElementById('alliance-quests-modal');
        if (existing) existing.remove();

        const modal = document.createElement('div');
        modal.id = 'alliance-quests-modal';
        modal.className = 'fixed inset-0 z-[20000] flex items-center justify-center bg-black/90 backdrop-blur-xl pointer-events-auto';

        const resetMs = data.cycleExpiresAt ? new Date(data.cycleExpiresAt) - Date.now() : 0;
        const resetHrs = Math.max(0, Math.floor(resetMs / 3600000));

        modal.innerHTML = `
            <div class="bg-slate-900 border-2 border-indigo-500/40 rounded-3xl p-8 max-w-3xl w-full max-h-[800px] flex flex-col shadow-[0_0_80px_rgba(99,102,241,0.15)]">
                <div class="flex justify-between items-center mb-8">
                    <div>
                        <h2 class="text-3xl font-black text-white italic tracking-tighter">ALLIANCE QUESTS</h2>
                        <p class="text-[10px] text-indigo-400 uppercase tracking-widest mt-1">Collective faction challenges · Resets in ${resetHrs}h</p>
                    </div>
                    <button onclick="this.closest('#alliance-quests-modal').remove()" class="text-slate-500 hover:text-white text-2xl">&times;</button>
                </div>
                <div class="flex-1 overflow-y-auto space-y-4 pr-2">
                    ${data.activeQuests.length > 0
                        ? data.activeQuests.map(q => renderQuestCard(q, userId)).join('')
                        : '<p class="text-slate-500 text-center py-20">No active quests this cycle.</p>'}
                </div>
            </div>`;

        document.body.appendChild(modal);
    } catch (e) { console.error(e); }
}

async function claimQuestReward(questId, tierIndex) {
    try {
        const res = await fetch('/api/quests/claim-reward', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                userId: window.currentUserId,
                allianceTag: localStorage.getItem('rts_allianceTag'),
                questId, tierIndex
            })
        });
        const data = await res.json();
        if (data.success) {
            window.dispatchNotification({ title: 'REWARD CLAIMED', body: `+${data.reward.quantity}x ${data.reward.itemType}`, category: 'SYSTEM' });
            openAllianceQuests();
        } else {
            alert(data.msg);
        }
    } catch (e) { console.error(e); }
}

window.openAllianceQuests = openAllianceQuests;
window.claimQuestReward = claimQuestReward;

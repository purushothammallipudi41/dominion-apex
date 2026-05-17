/**
 * Dominion Apex - UI Effects & Cinematics Module
 * Handles Victory/Defeat overlays and screen-space feedback.
 */

window.showBattleResult = (isVictory, rewardData) => {
    const overlay = document.createElement('div');
    overlay.id = 'battle-result-overlay';
    overlay.className = 'fixed inset-0 z-[50000] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fadeIn';
    
    const titleColor = isVictory ? '#facc15' : '#ef4444';
    const titleText = isVictory ? 'VICTORY' : 'DEFEAT';
    const subText = isVictory ? 'The Empire Expands' : 'Retreat to the Capital';

    overlay.innerHTML = `
        <div class="relative p-12 rounded-[40px] border-4 border-${titleColor} bg-[#1e293b] shadow-[0_0_100px_rgba(0,0,0,0.9)] max-w-lg w-full text-center animate-popIn">
            <h1 class="text-6xl font-black italic tracking-tighter mb-2" style="color: ${titleColor}; text-shadow: 0 0 30px ${titleColor}66;">${titleText}</h1>
            <p class="text-[#facc15] font-black uppercase tracking-[0.3em] text-xs mb-8">${subText}</p>
            
            <div class="flex flex-col gap-4 mb-10">
                ${rewardData.map(r => `
                    <div class="flex justify-between items-center bg-black/40 p-4 rounded-2xl border border-white/5">
                        <span class="text-white font-bold">${r.label}</span>
                        <span class="text-[#facc15] font-black">+${window.formatResourceAmount(r.value)}</span>
                    </div>
                `).join('')}
            </div>

            <button onclick="this.parentElement.parentElement.remove()" class="bg-[#facc15] text-[#0f172a] font-black px-12 py-4 rounded-full hover:scale-110 transition-all shadow-2xl border-2 border-[#3d2b1f]">
                CONFIRM
            </button>
        </div>
    `;

    document.body.appendChild(overlay);
};

// Screen Shake for Web Preview
window.triggerScreenShake = (intensity = 5) => {
    const canvas = document.getElementById('gameCanvas');
    const originalPos = canvas.style.transform;
    let duration = 300;
    
    const shake = setInterval(() => {
        const x = (Math.random() - 0.5) * intensity;
        const y = (Math.random() - 0.5) * intensity;
        canvas.style.transform = `translate(${x}px, ${y}px)`;
        duration -= 16;
        if (duration <= 0) {
            clearInterval(shake);
            canvas.style.transform = originalPos;
        }
    }, 16);
};

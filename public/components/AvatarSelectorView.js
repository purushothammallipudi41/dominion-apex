/**
 * AvatarSelectorView Component
 * Premium Dark-Mode Avatar Customization Modal
 */

window.openAvatarSelector = async () => {
    const userId = localStorage.getItem('rts_userId');
    if (!userId) return;

    try {
        const response = await fetch(`/api/avatar/catalog?userId=${userId}`);
        const data = await response.json();
        
        if (!data.catalog) throw new Error('Failed to load catalog');

        const existing = document.getElementById('avatar-selector-modal');
        if (existing) existing.remove();

        const modal = document.createElement('div');
        modal.id = 'avatar-selector-modal';
        modal.className = 'fixed inset-0 z-[30000] flex items-center justify-center bg-black/80 backdrop-blur-md p-4';
        
        const currentAvatar = data.catalog.find(a => a.avatarId === data.current);

        modal.innerHTML = `
            <div class="bg-slate-900 border border-white/10 rounded-[2.5rem] w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
                <!-- Header & Profile Preview -->
                <div class="bg-gradient-to-br from-indigo-900/40 to-slate-900 p-8 border-b border-white/5 relative">
                    <button onclick="this.closest('#avatar-selector-modal').remove()" class="absolute top-6 right-8 text-slate-400 hover:text-white transition-colors text-2xl">&times;</button>
                    
                    <div class="flex items-center gap-8">
                        <!-- Large Portrait Frame -->
                        <div class="relative group">
                            <div class="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-cyan-500 rounded-full blur opacity-40 group-hover:opacity-75 transition duration-1000"></div>
                            <div class="relative w-32 h-32 rounded-full border-4 border-slate-800 overflow-hidden bg-black">
                                <img id="selector-preview-img" src="${currentAvatar.assetUrl}" class="w-full h-full object-cover">
                            </div>
                            <div class="absolute -bottom-2 -right-2 bg-indigo-600 text-white text-[10px] font-black px-3 py-1 rounded-full shadow-lg border-2 border-slate-900 uppercase tracking-tighter">Active</div>
                        </div>

                        <div>
                            <h2 class="text-3xl font-black text-white italic tracking-tighter uppercase">${localStorage.getItem('rts_username') || 'COMMANDER'}</h2>
                            <div class="flex items-center gap-3 mt-2">
                                <span class="bg-slate-800 text-slate-400 text-[10px] font-bold px-3 py-1 rounded-md border border-white/5 uppercase tracking-widest">
                                    ${localStorage.getItem('rts_allianceTag') ? `[${localStorage.getItem('rts_allianceTag')}]` : 'NO ALLIANCE'}
                                </span>
                                <span id="selector-gold-balance" class="bg-amber-500/10 text-amber-500 text-[10px] font-black px-3 py-1 rounded-md border border-amber-500/20 uppercase tracking-widest flex items-center gap-2">
                                    🪙 ${window.currentGoldCoins || 0} GOLD
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Avatar Grid -->
                <div class="flex-1 overflow-y-auto p-8">
                    <h3 class="text-slate-500 text-[10px] font-black uppercase tracking-[0.3em] mb-6">Character Portrait Gallery</h3>
                    
                    <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
                        ${data.catalog.map(avatar => {
                            const isUnlocked = data.unlocked.includes(avatar.avatarId);
                            const isActive = data.current === avatar.avatarId;
                            
                            return `
                                <div onclick="selectAvatar('${avatar.avatarId}', ${avatar.isPremium && !isUnlocked}, ${avatar.cost})" 
                                     class="relative group cursor-pointer aspect-square rounded-2xl border-2 transition-all duration-300 overflow-hidden
                                     ${isActive ? 'border-indigo-500 shadow-[0_0_20px_rgba(99,102,241,0.3)]' : 'border-white/5 hover:border-white/20 bg-black/40'}">
                                    
                                    <img src="${avatar.assetUrl}" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110 ${!isUnlocked ? 'grayscale opacity-60' : ''}">
                                    
                                    <!-- Status Overlays -->
                                    ${!isUnlocked ? `
                                        <div class="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-[2px]">
                                            <span class="text-2xl">🔒</span>
                                            <span class="mt-1 text-[10px] font-black text-amber-500 uppercase tracking-tighter">${avatar.cost} Gold</span>
                                        </div>
                                    ` : ''}

                                    ${isActive ? `
                                        <div class="absolute top-2 right-2 w-5 h-5 bg-indigo-500 rounded-full flex items-center justify-center shadow-lg">
                                            <span class="text-white text-[10px]">✓</span>
                                        </div>
                                    ` : ''}

                                    <!-- Hover Label -->
                                    <div class="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black to-transparent p-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <p class="text-[10px] text-white font-bold text-center uppercase tracking-tight">${avatar.displayName}</p>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>

                <!-- Footer Action -->
                <div class="p-6 bg-black/20 border-t border-white/5 flex justify-between items-center px-10">
                    <p class="text-[10px] text-slate-500 italic">Select portraits to update your identity across all communication channels.</p>
                    <button onclick="this.closest('#avatar-selector-modal').remove()" class="text-[10px] font-black text-white uppercase tracking-widest hover:text-indigo-400 transition-colors">Close Terminal</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
    } catch (err) {
        console.error(err);
        alert('Terminal Error: Could not load avatar configuration.');
    }
};

window.selectAvatar = async (avatarId, isPurchase, cost) => {
    const userId = localStorage.getItem('rts_userId');
    
    if (isPurchase) {
        if (!confirm(`Unlock this premium portrait for ${cost} Gold?`)) return;
    }

    try {
        const response = await fetch('/api/avatar/select', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, avatarId })
        });
        
        const result = await response.json();
        
        if (result.success) {
            // Update UI
            document.getElementById('selector-preview-img').src = result.assetUrl;
            if (document.getElementById('selector-gold-balance')) {
                document.getElementById('selector-gold-balance').innerHTML = `🪙 ${result.goldCoins} GOLD`;
            }
            window.currentGoldCoins = result.goldCoins;
            
            // Re-render catalog to update borders/locks
            window.openAvatarSelector();
            
            // Notify system
            if (window.dispatchNotification) {
                window.dispatchNotification({
                    title: 'IDENTITY UPDATED',
                    body: 'Your profile portrait has been successfully synchronized.',
                    category: 'SYSTEM'
                });
            }
        } else {
            alert(result.msg);
        }
    } catch (err) {
        console.error(err);
        alert('Selection Failed: Uplink Interrupted.');
    }
};

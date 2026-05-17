function renderRecruitmentBoard(ads) {
    const modal = document.createElement('div');
    modal.id = 'recruitment-modal';
    modal.className = 'fixed inset-0 z-[20000] flex items-center justify-center bg-black/90 backdrop-blur-md pointer-events-auto';
    
    modal.innerHTML = `
        <div class="bg-slate-900 border-2 border-indigo-500 rounded-3xl p-8 max-w-4xl w-full h-[700px] flex flex-col shadow-[0_0_100px_rgba(99,102,241,0.2)]">
            <div class="flex justify-between items-center mb-8">
                <div>
                    <h2 class="text-3xl font-black text-white italic tracking-tighter">FACTION RECRUITMENT BOARD</h2>
                    <p class="text-[10px] text-slate-500 uppercase tracking-widest mt-1">Join the ranks of the elite</p>
                </div>
                <button onclick="this.closest('#recruitment-modal').remove()" class="text-slate-500 hover:text-white text-2xl">&times;</button>
            </div>

            <div class="flex-1 overflow-y-auto pr-4 space-y-4" id="ads-container">
                ${ads.map(ad => {
                    const userPower = parseInt(localStorage.getItem('rts_power') || 0);
                    const isQualified = userPower >= ad.requirements.minPower;
                    
                    return `
                        <div class="bg-slate-800/50 border border-white/5 rounded-2xl p-6 flex justify-between items-center hover:border-indigo-500/30 transition-all group">
                            <div class="max-w-[70%]">
                                <div class="flex items-center gap-3 mb-2">
                                    <span class="text-indigo-400 font-mono font-bold text-lg">[${ad.allianceTag}]</span>
                                    <h4 class="text-white font-bold text-xl">${ad.allianceName}</h4>
                                </div>
                                <h5 class="text-indigo-500 text-xs font-bold mb-3 uppercase tracking-tighter">${ad.headline}</h5>
                                <p class="text-slate-400 text-sm leading-relaxed">${ad.description}</p>
                                
                                <div class="flex gap-4 mt-4">
                                    <div class="bg-black/30 px-3 py-1 rounded-lg border border-white/5 text-[10px] font-bold">
                                        <span class="text-slate-500">REQ POWER:</span> 
                                        <span class="${isQualified ? 'text-green-400' : 'text-red-400'}">${ad.requirements.minPower}</span>
                                    </div>
                                    <div class="bg-black/30 px-3 py-1 rounded-lg border border-white/5 text-[10px] font-bold">
                                        <span class="text-slate-500">AUTO-ACCEPT:</span> 
                                        <span class="text-white">${ad.autoAccept ? 'YES' : 'OFFICER REVIEW'}</span>
                                    </div>
                                </div>
                            </div>
                            
                            <button onclick="submitApplication('${ad._id}', '${ad.allianceTag}')" 
                                ${!isQualified ? 'disabled' : ''}
                                class="px-8 py-3 rounded-xl font-bold uppercase tracking-widest transition-all ${
                                    isQualified 
                                    ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20' 
                                    : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                                }">
                                ${ad.autoAccept ? 'Join Instantly' : 'Apply Now'}
                            </button>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

async function browseRecruitment() {
    try {
        const res = await fetch('/api/recruitment/browse');
        const ads = await res.json();
        renderRecruitmentBoard(ads);
    } catch (e) { console.error(e); }
}

async function submitApplication(adId, allianceTag) {
    try {
        const res = await fetch('/api/recruitment/apply', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: window.currentUserId, adId })
        });
        const data = await res.json();
        
        if (data.status === 'ACCEPTED') {
            window.dispatchNotification({ title: 'ALLIANCE JOINED', body: `Welcome to [${allianceTag}]!`, category: 'SYSTEM' });
            localStorage.setItem('rts_allianceTag', allianceTag);
            location.reload();
        } else {
            window.socket.emit('submit_alliance_application', { allianceTag });
            window.dispatchNotification({ title: 'APPLICATION SENT', body: 'The faction officers have been notified.', category: 'SYSTEM' });
        }
        document.getElementById('recruitment-modal').remove();
    } catch (e) { console.error(e); }
}

window.browseRecruitment = browseRecruitment;


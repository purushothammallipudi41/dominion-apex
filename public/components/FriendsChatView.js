function renderFriendsChat() {
    const panel = document.createElement('div');
    panel.id = 'friends-chat-panel';
    panel.className = 'fixed right-[-400px] top-20 w-[350px] h-[600px] bg-slate-900/98 border-l-2 border-indigo-500 rounded-l-3xl backdrop-blur-xl transition-all duration-500 pointer-events-auto z-[15000] flex flex-col shadow-2xl';
    
    panel.innerHTML = `
        <div class="p-6 border-b border-white/5 flex justify-between items-center">
            <h3 class="text-white font-bold tracking-widest uppercase text-sm">Social Nexus</h3>
            <button onclick="document.getElementById('friends-chat-panel').style.right='-400px'" class="text-slate-400 hover:text-white">&times;</button>
        </div>

        <div class="flex-1 flex overflow-hidden">
            <!-- Sidebar: Friends Roster -->
            <div id="friends-roster" class="w-1/3 border-r border-white/5 overflow-y-auto p-2 flex flex-col gap-3">
                <!-- Roster items injected here -->
            </div>

            <!-- Main: Chat Window -->
            <div id="direct-chat-window" class="flex-1 flex flex-col bg-black/20">
                <div id="chat-history" class="flex-1 overflow-y-auto p-4 flex flex-col gap-4 text-xs">
                    <div class="text-slate-500 text-center italic mt-20">Select a friend to start chatting</div>
                </div>
                <div id="chat-input-area" class="p-3 bg-black/40 border-t border-white/5 hidden">
                    <input type="text" id="dm-input" placeholder="Message..." class="w-full bg-slate-800 border-none rounded-lg text-white text-xs p-2 focus:ring-1 focus:ring-indigo-500">
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(panel);
    fetchFriendsRoster();
}

let activeFriendRoom = null;

async function fetchFriendsRoster() {
    // Mocking friends for now or using API if available
    const roster = document.getElementById('friends-roster');
    roster.innerHTML = '<div class="text-[8px] text-slate-500 uppercase text-center mt-4">Contacts</div>';
    
    // In real app, fetch /api/friends/list
    const mockFriends = [
        { id: '1', username: 'CommanderAlpha', status: 'ACCEPTED', online: true },
        { id: '2', username: 'SteelViking', status: 'ACCEPTED', online: false },
        { id: '3', username: 'GhostStalker', status: 'PENDING_B_TO_A', online: false }
    ];

    mockFriends.forEach(friend => {
        const item = document.createElement('div');
        item.className = 'p-2 rounded-lg hover:bg-white/5 cursor-pointer flex flex-col items-center gap-1 group';
        item.onclick = () => selectFriend(friend);
        
        const statusColor = friend.online ? 'bg-green-500' : 'bg-slate-600';
        const pulse = friend.online ? 'animate-pulse' : '';
        
        item.innerHTML = `
            <div class="relative">
                <div class="w-10 h-10 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center text-xs text-indigo-400 font-bold">${friend.username[0]}</div>
                <div class="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-slate-900 ${statusColor} ${pulse}"></div>
            </div>
            <span class="text-[9px] text-slate-400 group-hover:text-white truncate w-full text-center">${friend.username}</span>
        `;
        roster.appendChild(item);
    });
}

async function selectFriend(friend) {
    if (friend.status !== 'ACCEPTED') return;
    
    const ids = [window.currentUserId, friend.id].sort();
    activeFriendRoom = `friend_room:${ids[0]}_${ids[1]}`;
    
    document.getElementById('chat-input-area').classList.remove('hidden');
    const history = document.getElementById('chat-history');
    history.innerHTML = '<div class="text-center text-slate-600 animate-pulse">Synchronizing logs...</div>';
    
    window.socket.emit('join_friend_chat', { roomId: activeFriendRoom });
    
    try {
        const res = await fetch(`/api/friends/history?roomId=${activeFriendRoom}`);
        const messages = await res.json();
        renderHistory(messages);
    } catch (e) { console.error(e); }
}

function renderHistory(messages) {
    const history = document.getElementById('chat-history');
    history.innerHTML = '';
    
    messages.forEach(msg => appendMessage(msg));
}

function appendMessage(msg) {
    const history = document.getElementById('chat-history');
    const isMe = msg.senderId._id === window.currentUserId || msg.senderId === window.currentUserId;
    
    const row = document.createElement('div');
    row.className = `flex ${isMe ? 'justify-end' : 'justify-start'}`;
    
    const avatarUrl = msg.senderAvatarUrl || '/assets/avatars/outlaw_01.png';
    
    row.innerHTML = `
        <div class="flex items-end gap-2 max-w-[85%] ${isMe ? 'flex-row-reverse ml-auto' : 'flex-row'}">
            <img src="${avatarUrl}" class="w-7 h-7 rounded-full border border-white/10 object-cover shadow-sm mb-1">
            <div class="${isMe ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300'} p-3 rounded-2xl shadow-lg relative group">
                <div class="text-[8px] opacity-40 mb-1 flex justify-between gap-4">
                    <span>${isMe ? 'YOU' : (msg.senderId.username || 'FRIEND')}</span>
                    <span>${new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                </div>
                <div class="text-[13px] leading-relaxed">${msg.messageText}</div>
            </div>
        </div>
    `;
    
    history.appendChild(row);
    history.scrollTop = history.scrollHeight;
}

// Global listeners
window.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && activeFriendRoom && document.activeElement.id === 'dm-input') {
        const input = document.getElementById('dm-input');
        if (!input.value.trim()) return;
        
        window.socket.emit('send_direct_message', {
            roomId: activeFriendRoom,
            messageText: input.value.trim(),
            senderId: window.currentUserId
        });
        input.value = '';
    }
});

// Socket listeners
if (window.socket) {
    window.socket.on('chat_muted_alert', (data) => {
        const input = document.getElementById('dm-input');
        if (!input) return;

        let secondsLeft = data.lockDurationSeconds;
        input.disabled = true;
        input.classList.add('border-2', 'border-red-500', 'animate-pulse', 'bg-red-900/20');
        
        const updateTimer = () => {
            if (secondsLeft > 0) {
                input.placeholder = `Muted for Spamming... (${secondsLeft}s)`;
                secondsLeft--;
                setTimeout(updateTimer, 1000);
            } else {
                input.disabled = false;
                input.placeholder = 'Message...';
                input.classList.remove('border-2', 'border-red-500', 'animate-pulse', 'bg-red-900/20');
            }
        };
        updateTimer();
    });

    window.socket.on('new_direct_message', (msg) => {
        if (activeFriendRoom === msg.roomId) {
            appendMessage(msg);
        }
    });

    window.socket.on('friend_status_changed', (data) => {
        console.log(`Friend ${data.userId} is now ${data.status}`);
        fetchFriendsRoster(); // Refresh
    });
}

window.renderFriendsChat = renderFriendsChat;


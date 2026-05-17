class MailboxSystem {
    constructor() {
        this.mails = [];
        this.filter = 'ALL';
        this.isOpen = false;
        
        this.initDOM();
        this.bindEvents();
    }

    initDOM() {
        const root = document.getElementById('mailbox-root');
        root.innerHTML = `
            <!-- Toasts Container -->
            <div id="toast-container" class="fixed top-5 right-5 z-[30000] flex flex-col gap-3 pointer-events-none"></div>

            <!-- Mailbox Inbox Panel -->
            <div id="inbox-overlay" class="\${this.isOpen ? 'flex' : 'hidden'} fixed inset-0 bg-slate-900/90 backdrop-blur-sm z-[25000] pointer-events-auto items-center justify-center p-10 transition-opacity">
                <div class="w-full max-w-5xl h-[80vh] bg-slate-900 border border-slate-700 shadow-2xl rounded-2xl flex overflow-hidden">
                    
                    <!-- Sidebar Filters -->
                    <div class="w-64 bg-slate-800/50 border-r border-slate-700 flex flex-col">
                        <div class="p-6 border-b border-slate-700">
                            <h2 class="text-xl font-bold text-white tracking-widest uppercase">INBOX</h2>
                        </div>
                        <div class="flex-1 p-4 flex flex-col gap-2" id="inbox-filters">
                            <button data-filter="ALL" class="filter-btn text-left px-4 py-3 rounded-lg bg-indigo-600 text-white font-bold text-sm tracking-wider hover:bg-indigo-500 transition-colors">All Messages</button>
                            <button data-filter="COMBAT" class="filter-btn text-left px-4 py-3 rounded-lg text-slate-400 font-bold text-sm tracking-wider hover:bg-slate-700 hover:text-white transition-colors">Combat Logs</button>
                            <button data-filter="ECONOMY" class="filter-btn text-left px-4 py-3 rounded-lg text-slate-400 font-bold text-sm tracking-wider hover:bg-slate-700 hover:text-white transition-colors">Economy Alerts</button>
                            <button data-filter="ALLIANCE" class="filter-btn text-left px-4 py-3 rounded-lg text-slate-400 font-bold text-sm tracking-wider hover:bg-slate-700 hover:text-white transition-colors">Alliance News</button>
                            <button data-filter="SYSTEM" class="filter-btn text-left px-4 py-3 rounded-lg text-slate-400 font-bold text-sm tracking-wider hover:bg-slate-700 hover:text-white transition-colors">System</button>
                        </div>
                    </div>

                    <!-- Mail List -->
                    <div class="w-80 bg-slate-800 border-r border-slate-700 flex flex-col">
                        <div class="flex-1 overflow-y-auto p-2 space-y-2" id="mail-list-container">
                            <!-- Mails injected here -->
                        </div>
                    </div>

                    <!-- Reader Pane -->
                    <div class="flex-1 bg-slate-900 flex flex-col relative" id="mail-reader">
                        <button id="close-inbox-btn" class="absolute top-4 right-4 text-slate-500 hover:text-white text-2xl z-10">✕</button>
                        <div class="p-10 flex-1 flex flex-col justify-center items-center text-slate-600" id="mail-placeholder">
                            <span class="text-6xl mb-4">📭</span>
                            <p class="font-bold tracking-widest uppercase text-sm">Select a message to read</p>
                        </div>
                        <div id="mail-content" class="hidden flex-col h-full">
                            <div class="p-8 border-b border-slate-800">
                                <div class="flex items-center gap-3 mb-2">
                                    <span id="reader-category" class="px-2 py-1 text-[10px] rounded uppercase font-bold tracking-widest">CATEGORY</span>
                                    <span id="reader-date" class="text-xs text-slate-500">Date</span>
                                </div>
                                <h2 id="reader-title" class="text-3xl font-bold text-white mb-4">Title</h2>
                            </div>
                            <div class="flex-1 p-8 overflow-y-auto">
                                <p id="reader-body" class="text-slate-300 leading-relaxed text-lg whitespace-pre-wrap"></p>
                                <div id="reader-actions" class="mt-8 pt-8 border-t border-slate-800 hidden">
                                    <button id="jump-coords-btn" class="bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-3 px-6 rounded-xl shadow-lg transition-all flex items-center gap-2">
                                        <span>📍</span> JUMP TO COORDINATES
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Create an open trigger if it doesn't exist natively in index.html
        if (!document.getElementById('mail-open-trigger')) {
            const openBtn = document.createElement('button');
            openBtn.id = 'mail-open-trigger';
            openBtn.className = 'absolute right-5 top-5 bg-indigo-600 text-white p-3 rounded-xl font-bold pointer-events-auto shadow-lg hover:scale-105 transition-transform z-[15000]';
            openBtn.innerHTML = 'INBOX <span id="mail-badge" class="hidden ml-2 bg-red-500 px-2 py-0.5 rounded-full text-xs"></span>';
            document.body.appendChild(openBtn);
        }
    }

    bindEvents() {
        // Mock socket if window.socket isn't ready
        const socket = window.socket || { on: () => {} };

        socket.on('realtime_alert_toast', (mail) => {
            this.mails.unshift(mail);
            this.showToast(mail);
            this.updateBadge();
            if (this.isOpen) this.renderList();
        });

        // Setup filter clicks
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.filter-btn').forEach(b => {
                    b.classList.remove('bg-indigo-600', 'text-white');
                    b.classList.add('text-slate-400');
                });
                e.target.classList.remove('text-slate-400');
                e.target.classList.add('bg-indigo-600', 'text-white');
                this.filter = e.target.dataset.filter;
                this.renderList();
            });
        });

        // Open/Close
        document.getElementById('mail-open-trigger').addEventListener('click', () => {
            this.isOpen = true;
            document.getElementById('inbox-overlay').classList.remove('hidden');
            document.getElementById('inbox-overlay').classList.add('flex');
            this.renderList();
        });

        document.getElementById('close-inbox-btn').addEventListener('click', () => {
            this.isOpen = false;
            document.getElementById('inbox-overlay').classList.add('hidden');
            document.getElementById('inbox-overlay').classList.remove('flex');
        });
    }

    showToast(mail) {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        
        let borderClass = 'border-slate-500';
        let icon = 'ℹ️';
        if (mail.category === 'COMBAT') { borderClass = 'border-red-500'; icon = '⚔️'; }
        if (mail.category === 'ECONOMY') { borderClass = 'border-green-500'; icon = '💰'; }
        if (mail.category === 'ALLIANCE') { borderClass = 'border-yellow-500'; icon = '🛡️'; }

        toast.className = \`bg-slate-900/95 backdrop-blur-xl border-l-4 \${borderClass} p-4 rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.5)] w-80 transform translate-x-full opacity-0 transition-all duration-300 pointer-events-auto cursor-pointer\`;
        toast.innerHTML = \`
            <div class="flex items-center gap-3">
                <div class="text-2xl">\${icon}</div>
                <div>
                    <h4 class="text-white font-bold text-sm">\${mail.title}</h4>
                    <p class="text-slate-400 text-xs truncate">\${mail.body}</p>
                </div>
            </div>
        \`;

        // Click toast to open inbox
        toast.addEventListener('click', () => {
            document.getElementById('mail-open-trigger').click();
            toast.remove();
        });

        container.appendChild(toast);

        // Animate In
        requestAnimationFrame(() => {
            toast.classList.remove('translate-x-full', 'opacity-0');
        });

        // Auto remove
        setTimeout(() => {
            toast.classList.add('opacity-0', 'translate-x-full');
            setTimeout(() => toast.remove(), 300);
        }, 5000);
    }

    updateBadge() {
        const badge = document.getElementById('mail-badge');
        const unread = this.mails.filter(m => !m.isRead).length;
        if (unread > 0) {
            badge.textContent = unread;
            badge.classList.remove('hidden');
        } else {
            badge.classList.add('hidden');
        }
    }

    renderList() {
        const listContainer = document.getElementById('mail-list-container');
        listContainer.innerHTML = '';

        const filtered = this.filter === 'ALL' ? this.mails : this.mails.filter(m => m.category === this.filter);

        if (filtered.length === 0) {
            listContainer.innerHTML = '<div class="text-center p-4 text-slate-500 text-xs uppercase tracking-widest mt-10">No messages</div>';
            return;
        }

        filtered.forEach(mail => {
            const item = document.createElement('div');
            item.className = \`p-4 rounded-lg cursor-pointer transition-all border border-transparent \${mail.isRead ? 'bg-slate-800/50' : 'bg-slate-800 hover:border-slate-600'}\`;
            
            let color = 'text-slate-400';
            if (mail.category === 'COMBAT') color = 'text-red-400';
            if (mail.category === 'ECONOMY') color = 'text-green-400';
            if (mail.category === 'ALLIANCE') color = 'text-yellow-400';

            item.innerHTML = \`
                <div class="flex justify-between items-start mb-1">
                    <span class="\${color} text-[9px] font-bold uppercase tracking-widest">\${mail.category}</span>
                    <span class="text-slate-500 text-[9px]">Just now</span>
                </div>
                <h4 class="\${mail.isRead ? 'text-slate-400 font-normal' : 'text-white font-bold'} text-sm truncate">\${mail.title}</h4>
            \`;

            item.addEventListener('click', () => {
                mail.isRead = true;
                this.updateBadge();
                this.renderList(); // re-render to update read styles
                this.openMail(mail);
            });

            listContainer.appendChild(item);
        });
    }

    openMail(mail) {
        document.getElementById('mail-placeholder').classList.add('hidden');
        const content = document.getElementById('mail-content');
        content.classList.remove('hidden');
        content.classList.add('flex');

        let color = 'bg-slate-700 text-white';
        if (mail.category === 'COMBAT') color = 'bg-red-500/20 text-red-400 border border-red-500/30';
        if (mail.category === 'ECONOMY') color = 'bg-green-500/20 text-green-400 border border-green-500/30';
        if (mail.category === 'ALLIANCE') color = 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30';

        const catEl = document.getElementById('reader-category');
        catEl.className = \`px-2 py-1 text-[10px] rounded uppercase font-bold tracking-widest \${color}\`;
        catEl.textContent = mail.category;

        document.getElementById('reader-title').textContent = mail.title;
        document.getElementById('reader-body').textContent = mail.body;

        const actionsDiv = document.getElementById('reader-actions');
        if (mail.metadata && mail.metadata.coordinates) {
            actionsDiv.classList.remove('hidden');
            const btn = document.getElementById('jump-coords-btn');
            btn.onclick = () => {
                if (window.camera) {
                    window.camera.x = mail.metadata.coordinates.x;
                    window.camera.y = mail.metadata.coordinates.y;
                    this.isOpen = false;
                    document.getElementById('inbox-overlay').classList.add('hidden');
                    document.getElementById('inbox-overlay').classList.remove('flex');
                    // Add a visual ping here if game.js supports it
                }
            };
        } else {
            actionsDiv.classList.add('hidden');
        }
    }
}

// Auto-initialize when loaded
window.addEventListener('DOMContentLoaded', () => {
    window.mailboxSystem = new MailboxSystem();
});

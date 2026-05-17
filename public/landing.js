document.addEventListener('DOMContentLoaded', () => {
    const leadForm = document.getElementById('leadForm');
    const regCountText = document.getElementById('regCount');
    const progressBar = document.getElementById('progressBar');
    const successModal = document.getElementById('successModal');
    const inviteCodeDisplay = document.getElementById('inviteCodeDisplay');
    const feedback = document.getElementById('feedback');

    // 3. FRONTEND DATA COUPLING: Fetch current count
    const urlParams = new URLSearchParams(window.location.search);
    const referralCode = urlParams.get('ref');

    async function updateRegistrationStats() {
        try {
            const res = await fetch('/api/leads/count');
            const data = await res.json();
            const count = data.count;
            const target = 100000;
            const percentage = Math.min((count / target) * 100, 100);

            regCountText.innerText = `${count.toLocaleString()} / ${target.toLocaleString()}`;
            progressBar.style.width = `${percentage}%`;
        } catch (err) {
            console.error('Failed to fetch registration stats');
        }
    }

    updateRegistrationStats();

    // Handle Form Submission
    leadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;

        feedback.innerText = "INITIALIZING SECURE ENLISTMENT...";
        feedback.classList.remove('hidden');

        try {
            const res = await fetch('/api/leads/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, ref: referralCode })
            });

            const data = await res.json();

            if (res.ok) {
                // Success: Show Modal & Update HUD
                inviteCodeDisplay.innerText = data.inviteCode;
                
                // Show Referral Link
                const shareUrl = `${window.location.origin}/landing.html?ref=${data.referralCode}`;
                const referralInfo = document.createElement('div');
                referralInfo.className = "mt-6 pt-6 border-t border-white/10";
                referralInfo.innerHTML = `
                    <p class="text-xs text-slate-500 mb-2 uppercase tracking-widest">Share to unlock Founder Rewards</p>
                    <input readonly value="${shareUrl}" class="bg-slate-900 text-cyan-400 text-xs p-3 rounded-lg w-full text-center border border-cyan-500/30 cursor-pointer" onclick="this.select(); document.execCommand('copy'); alert('Link Copied!')">
                `;
                successModal.querySelector('.glass').appendChild(referralInfo);

                successModal.classList.remove('hidden');
                feedback.classList.add('hidden');
                leadForm.reset();
                updateRegistrationStats();
            } else {
                // Error: Display message
                feedback.innerText = data.msg || 'CONNECTION ERROR';
                feedback.classList.add('text-red-400');
            }
        } catch (err) {
            feedback.innerText = 'SERVER DISCONNECTED. TRY AGAIN LATER.';
            feedback.classList.add('text-red-400');
        }
    });
});


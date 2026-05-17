
let overworldCaravans = {};
let ambushAlerts = [];

socket.on('caravan_update', (data) => {
    overworldCaravans[data.id] = data;
});

socket.on('caravan_plundered', (data) => {
    delete overworldCaravans[data.caravanId];
    // Trigger Ambush Alert
    const c = overworldCaravans[data.caravanId];
    if (c) {
        ambushAlerts.push({ x: c.x, y: c.y, timestamp: Date.now() });
    }
});

socket.on('caravan_arrival', (data) => {
    // Optionally trigger arrival FX
});

function renderCaravans(ctx) {
    Object.values(overworldCaravans).forEach(caravan => {
        const screenX = caravan.x - camera.x;
        const screenY = caravan.y - camera.y;

        if (screenX < -50 || screenX > canvas.width + 50 || screenY < -50 || screenY > canvas.height + 50) return;

        // Render "Heavy Oxen Cart" Sprite
        ctx.fillStyle = '#78350f'; // Amber-900 (Wood Cart)
        ctx.fillRect(screenX - 10, screenY - 5, 20, 10);
        
        ctx.fillStyle = '#a1a1aa'; // Zinc-400 (Wheels)
        ctx.beginPath(); ctx.arc(screenX - 8, screenY + 5, 4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(screenX + 8, screenY + 5, 4, 0, Math.PI * 2); ctx.fill();

        // Render Inventory Badge
        const totalResources = caravan.resources.gold + caravan.resources.iron + caravan.resources.timber;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        roundRect(ctx, screenX - 15, screenY - 25, 30, 12, 2, true, false);
        
        ctx.fillStyle = 'white';
        ctx.font = '8px Mono';
        ctx.textAlign = 'center';
        ctx.fillText(totalResources >= 1000 ? (totalResources/1000).toFixed(1) + 'k' : totalResources, screenX, screenY - 16);
    });

    // Render Ambush Alerts
    const now = Date.now();
    ambushAlerts = ambushAlerts.filter(a => now - a.timestamp < 3000); // 3 sec duration

    ambushAlerts.forEach(alert => {
        const screenX = alert.x - camera.x;
        const screenY = alert.y - camera.y;
        
        const opacity = 1 - ((now - alert.timestamp) / 3000);
        ctx.fillStyle = `rgba(239, 68, 68, ${opacity * 0.5})`; // Red-500
        ctx.beginPath();
        ctx.arc(screenX, screenY, 40 + Math.sin(now / 100) * 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = 'bold 12px Inter';
        ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
        ctx.textAlign = 'center';
        ctx.fillText('⚔️ AMBUSH', screenX, screenY - 20);
    });
}

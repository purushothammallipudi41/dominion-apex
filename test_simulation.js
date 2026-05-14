const { chromium, test, expect } = require('@playwright/test');

(async () => {
  console.log('[Test] Starting Phase 5 Verification Simulation...');
  
  const browser = await chromium.launch({ headless: true });
  
  // Player 1
  const context1 = await browser.newContext();
  const page1 = await context1.newPage();
  await page1.goto('http://localhost:3000');
  
  // Player 2
  const context2 = await browser.newContext();
  const page2 = await context2.newPage();
  await page2.goto('http://localhost:3000');
  
  console.log('[Test] Both players connected.');

  // Simulation: Player 1 selects and moves
  // We'll use page.evaluate to capture the socket events on Player 2
  await page2.evaluate(() => {
    window.lastUpdate = null;
    window.socket.on('battle_state_update', (state) => {
        if (state.units['u1']) {
            window.lastUpdate = state.units['u1'];
            window.lastUpdateTime = Date.now();
        }
    });
  });

  console.log('[Test] Player 1 performing movement...');
  const startTime = Date.now();
  
  // Trigger right-click on Player 1 via JS evaluation for precision
  await page1.evaluate(() => {
    const tx = 500, ty = 500;
    window.socket.emit('update_position', { unitId: 'u1', targetX: tx, targetY: ty });
  });

  // Wait for Player 2 to receive the update
  let received = false;
  let elapsed = 0;
  
  for (let i = 0; i < 20; i++) {
    const update = await page2.evaluate(() => window.lastUpdate);
    if (update && update.targetX === 500) {
        elapsed = Date.now() - startTime;
        received = true;
        break;
    }
    await new Promise(r => setTimeout(r, 10));
  }

  if (received) {
    console.log(`[Test] SUCCESS: Player 2 received update in ${elapsed}ms`);
    if (elapsed <= 50) {
        console.log('[Test] PERFORMANCE CRITERIA MET (<= 50ms)');
    } else {
        console.warn(`[Test] WARNING: Latency (${elapsed}ms) exceeded 50ms target.`);
    }
  } else {
    console.error('[Test] FAILED: Player 2 did not receive update.');
    process.exit(1);
  }

  await browser.close();
  process.exit(0);
})();

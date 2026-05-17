const cron = require('node-cron');
const transporter = require('../config/mailer');
const { generateDailyReport } = require('./DiagnosticsReporter');

// 3. DAILY CHRONICLE SCHEDULER: 08:00 AM server time
cron.schedule('0 8 * * *', async () => {
    console.log('[Diagnostics] Triggering daily performance report...');

    try {
        const stats = await generateDailyReport();
        if (!stats) return;

        // 4. HTML TEMPLATE COMPOSING (Tailwind inline styles)
        const html = `
            <div style="font-family: sans-serif; background-color: #0f172a; color: #cbd5e1; padding: 40px;">
                <div style="max-width: 600px; margin: 0 auto; background-color: #1e293b; border-radius: 12px; overflow: hidden; border: 1px solid #334155;">
                    <div style="padding: 24px; background-color: #6366f1; text-align: center;">
                        <h1 style="color: white; margin: 0; font-size: 24px; letter-spacing: 2px;">DOMINION APEX DIAGNOSTICS</h1>
                        <p style="color: #c7d2fe; margin-top: 4px; font-size: 12px; text-transform: uppercase;">Daily System Performance Chronicle</p>
                    </div>

                    <div style="padding: 24px;">
                        <div style="display: grid; grid-template-cols: 1fr 1fr; gap: 16px; margin-bottom: 24px;">
                            <div style="padding: 16px; background-color: #0f172a; border-radius: 8px;">
                                <p style="font-size: 10px; color: #64748b; text-transform: uppercase; margin: 0;">Server Exceptions</p>
                                <p style="font-size: 20px; font-weight: bold; color: ${stats.errorCount > 10 ? '#ef4444' : '#10b981'}; margin: 4px 0;">${stats.errorCount}</p>
                            </div>
                            <div style="padding: 16px; background-color: #0f172a; border-radius: 8px;">
                                <p style="font-size: 10px; color: #64748b; text-transform: uppercase; margin: 0;">Avg Network Latency</p>
                                <p style="font-size: 20px; font-weight: bold; color: white; margin: 4px 0;">${stats.avgLatency}ms</p>
                            </div>
                        </div>

                        <h3 style="color: white; border-bottom: 1px solid #334155; padding-bottom: 8px; margin-bottom: 16px;">Economic Audit</h3>
                        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                            <tr style="border-bottom: 1px solid #334155;">
                                <td style="padding: 8px 0; color: #94a3b8;">Total Gold Minted</td>
                                <td style="padding: 8px 0; text-align: right; font-weight: bold; color: #fbbf24;">${stats.goldMinted}</td>
                            </tr>
                            <tr style="border-bottom: 1px solid #334155;">
                                <td style="padding: 8px 0; color: #94a3b8;">Total Gold Sunk</td>
                                <td style="padding: 8px 0; text-align: right; font-weight: bold; color: #f87171;">${stats.goldSunk}</td>
                            </tr>
                            <tr style="border-bottom: 1px solid #334155;">
                                <td style="padding: 8px 0; color: #94a3b8;">Active Gold Pool</td>
                                <td style="padding: 8px 0; text-align: right; font-weight: bold; color: #60a5fa;">${stats.activeGoldPool}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; color: #94a3b8;">Inflation Ratio</td>
                                <td style="padding: 8px 0; text-align: right; font-weight: bold; color: ${stats.inflationRatio > 2.5 ? '#f87171' : '#10b981'};">${stats.inflationRatio}x</td>
                            </tr>
                        </table>

                        <div style="margin-top: 24px; padding: 16px; background-color: #0f172a; border-radius: 8px;">
                            <h3 style="color: white; margin: 0 0 12px 0; font-size: 14px;">User Engagement</h3>
                            <div style="display: flex; justify-content: space-between;">
                                <span style="font-size: 12px;">New Registrations: <strong style="color: white;">${stats.newUsers}</strong></span>
                                <span style="font-size: 12px;">DAU (24h): <strong style="color: white;">${stats.activeUsers}</strong></span>
                            </div>
                        </div>

                        ${stats.diskAlerts > 0 ? `
                        <div style="margin-top: 24px; padding: 16px; background-color: #7f1d1d; border: 1px solid #ef4444; border-radius: 8px; color: #fee2e2;">
                            <strong style="display: block; margin-bottom: 4px;">⚠️ CRITICAL: STORAGE WARNING</strong>
                            <p style="font-size: 12px; margin: 0;">Infrastructure monitor detected ${stats.diskAlerts} storage depletion alerts today. Immediate log rotation or volume expansion is required.</p>
                        </div>
                        ` : ''}
                    </div>

                    <div style="padding: 16px; background-color: #0f172a; text-align: center; font-size: 10px; color: #475569;">
                        Dominion Apex Engine v2.4.0 • Automated Operations Pipeline • ${stats.timestamp.toLocaleString()}
                    </div>
                </div>
            </div>
        `;

        await transporter.sendMail({
            from: '"Dominion Apex SRE" <diagnostics@dominion-apex.com>',
            to: 'admin@dominion-apex.com',
            subject: `📊 Daily System Report: ${stats.errorCount} Errors • ${stats.activeUsers} DAU`,
            html
        });

        console.log('[Diagnostics] Report successfully dispatched.');
    } catch (err) {
        console.error('[Diagnostics] Cron execution failure:', err);
    }
});


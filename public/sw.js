/**
 * Dominion Apex - Background Service Worker
 */

self.addEventListener('push', (event) => {
    let data = { title: 'RTS Alert', body: 'Incoming transmission...' };
    if (event.data) {
        data = event.data.json();
    }

    const options = {
        body: data.body,
        icon: '/favicon.ico', // Placeholder for game icon
        badge: '/favicon.ico',
        vibrate: [200, 100, 200],
        data: {
            dateOfArrival: Date.now(),
            primaryKey: '1'
        },
        actions: [
            { action: 'defend', title: 'DEFEND CITY', icon: 'check.png' },
            { action: 'ignore', title: 'IGNORE', icon: 'x.png' }
        ]
    };

    event.waitUntil(
        self.registration.showNotification(data.title, options)
    );
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    if (event.action === 'defend') {
        clients.openWindow('/');
    }
});

// 주방 화면 서비스 워커: 휴대폰 알림(웹 푸시)만 받는다. 아무것도 저장하지 않고 요청도 건드리지 않는다. (2026-12-02)
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: 'Bếp / 주방', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Bếp / 주방', {
    body: d.body || '',
    tag: d.tag || 'order',          // 같은 주문 알림은 겹치지 않게 한 줄로
    renotify: true,                 // 같은 tag 라도 다시 울림
    requireInteraction: true,       // 직원이 누르기 전까지 남아 있음(안드로이드·PC)
    vibrate: [300, 150, 300, 150, 300],
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    data: { url: d.url || '/kitchen/' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/kitchen/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) if (c.url.includes('/kitchen/') && 'focus' in c) return c.focus();
    return self.clients.openWindow(url);
  }));
});

// GONOGO 서비스 워커(12-11): 웹 푸시 알림만 받는다. 파일을 저장(캐시)하지 않는다 — 사이트는 늘 새 파일로 열린다.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data?.text() || '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'GONOGO', {
    body: d.body || '',
    icon: '/img/brand/icon-192.png',
    badge: '/img/brand/icon-192.png',
    tag: d.tag || 'gonogo',
    data: { url: d.url || '/' },
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = e.notification.data?.url || '/';
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of list) { if ('focus' in c) { await c.focus(); if ('navigate' in c) return c.navigate(url); return; } }
    return self.clients.openWindow(url);
  })());
});

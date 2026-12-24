// GONOGO 서비스 워커: 웹 푸시 알림(12-11) + 손님이 저장한 여행을 인터넷이 끊겼을 때 보여 주기(12-24, 아래). 인터넷이 있으면 늘 새 파일로 열린다.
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

/* 비행기 안에서도 보이는 내 여행(12-24): 손님이 여행 화면에서 '오프라인으로 저장'을 눌렀을 때만 그 여행에 필요한 파일을 담는다.
   평소에는 늘 인터넷이 먼저다. 끊겼을 때만 담아 둔 것을 꺼낸다. 담아 둔 여행이 없으면 아무 일도 하지 않는다.
   통 이름 = gt-<여행>-<담은 때>. 다 담으면 안에 /__done 을 넣고 그 여행의 옛 통을 지운다(담다가 끊기면 옛 통이 그대로 남음). */
const HOSTS = /(^|\.)(openfreemap\.org|jsdelivr\.net|unpkg\.com|er-api\.com)$/;
let on = null, rec = null, busy = 0, got = 0, bytes = 0, miss = 0;
const boxes = async () => { const o = []; for (const k of await caches.keys()) if (k.startsWith('gt-') && await (await caches.open(k)).match('/__done')) o.push(k); return o.sort((a, b) => +b.split('-').pop() - +a.split('-').pop()); };
const look = () => boxes().then(l => (on = l.length > 0)).catch(() => (on = false));
look();
const keepable = (r, u) => (u.origin === location.origin ? !/^\/(api\/(?!wx|pre|config)|admin|version\.json|sw\.js)/.test(u.pathname) : HOSTS.test(u.hostname) || r.destination === 'image');
const keyOf = (r, u) => (r.mode === 'navigate' ? new URL(u.pathname, u).href : r.url);   // 화면 주소는 ?뒤를 떼고 담음
async function record(r, u, name) {
  busy++;
  try {
    let q = null; if (r.destination === 'image' && u.origin !== location.origin) { try { q = await fetch(r.url, { mode: 'cors', credentials: 'omit' }); } catch { /* 허락하지 않는 곳의 사진은 담지 않음 */ } }
    const s = q || await fetch(r);
    if (s.ok && s.type !== 'opaque' && !s.redirected) { const b = await s.clone().blob(); await (await caches.open(name)).put(keyOf(r, u), s.clone()); got++; bytes += b.size; } else miss++;
    return s;
  } finally { busy--; }
}
async function saved(r, u) {
  const l = await boxes(), k = keyOf(r, u);
  for (const n of l) { const m = await (await caches.open(n)).match(k); if (m) return m; }
  if (r.mode === 'navigate') for (const n of l) { const m = await (await caches.open(n)).match(new URL('/', u).href); if (m) return m; }
  if (u.origin === location.origin && !u.pathname.startsWith('/api/')) for (const n of l) { const m = await (await caches.open(n)).match(k, { ignoreSearch: true }); if (m) return m; }
  return null;
}
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || r.headers.has('range') || (on === false && !rec)) return;
  let u; try { u = new URL(r.url); } catch { return; } if (!/^https?:$/.test(u.protocol) || !keepable(r, u)) return;
  if (rec) return e.respondWith(record(r, u, rec).catch(async x => (await saved(r, u)) || Promise.reject(x)));
  e.respondWith(fetch(r).catch(async x => { const m = await saved(r, u); if (!m) throw x; return m; }));
});
self.addEventListener('message', e => {
  const m = e.data || {}, say = v => e.ports[0]?.postMessage(v);
  e.waitUntil((async () => {
    try {
      if (m.t === 'rec') { if (rec !== m.name) { rec = m.name; got = bytes = miss = 0; } return say({ busy, got, bytes, miss }); }
      if (m.t === 'done') { rec = null; const c = await caches.open(m.name); await c.put('/__done', new Response(String(Date.now()))); const p = m.name.replace(/\d+$/, ''); for (const k of await caches.keys()) if (k !== m.name && k.startsWith(p)) await caches.delete(k); await look(); return say({ ok: 1, got, bytes, miss }); }
      if (m.t === 'stop') { rec = null; if (m.name) await caches.delete(m.name); return say({ ok: 1 }); }
      if (m.t === 'drop') { for (const k of await caches.keys()) if (k.startsWith(`gt-${m.id}-`)) await caches.delete(k); await look(); return say({ ok: 1 }); }
    } catch (x) { say({ err: String(x?.name || x) }); }
  })());
});

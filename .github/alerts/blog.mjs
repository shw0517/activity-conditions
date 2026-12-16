// 블로그 새 글 알림(12-16): 공개 시각이 지난 새 글(예약 포함)을 '블로그 새 글' 주제(전체·종목)를 고른 사람의 기기로 보낸다.
// 받은 알림함(notes, kind 'blog')에도 남긴다. 같은 글의 한국어·영어 판이 다 있으면 한국어 판으로 한 번만.
// 필요한 저장소 비밀값: CRON_SECRET · VAPID_PUBLIC · VAPID_PRIVATE(갈 만해지면 알림과 같은 값). 없으면 그냥 끝난다.
import webpush from 'web-push';
const SITE = process.env.SITE || 'https://gonogo.kr';
const { CRON_SECRET, VAPID_PUBLIC, VAPID_PRIVATE } = process.env;
const DRY = process.env.DRY === '1';
if (!CRON_SECRET || !VAPID_PUBLIC || !VAPID_PRIVATE) { console.log('비밀값이 없어 블로그 알림을 건너뜁니다'); process.exit(0); }
webpush.setVapidDetails(`${SITE}/`, VAPID_PUBLIC, VAPID_PRIVATE);
const H = { 'x-cron': CRON_SECRET, 'content-type': 'application/json', 'user-agent': 'gonogo-blog-push' };
const { posts = [], subs = [] } = await fetch(`${SITE}/api/push/blogjobs`, { headers: H }).then(r => (r.ok ? r.json() : Promise.reject(new Error(`blogjobs ${r.status}`))));
console.log(`새 글 ${posts.length}개, 기기 ${subs.length}개`);
if (!posts.length) process.exit(0);
const byId = new Map(); for (const p of posts) { const o = byId.get(p.id); if (!o || p.lang === 'ko') byId.set(p.id, p); }
const done = posts.map(p => ({ id: p.id, lang: p.lang })), notes = [], gone = new Set();
for (const p of byId.values()) {
  const to = new Map(); for (const s of subs) if ((s.topic === 'all' || s.topic === p.act) && !to.has(s.endpoint)) to.set(s.endpoint, s);
  const title = p.lang === 'en' ? `GONOGO Blog · ${p.title}` : `GONOGO 블로그 · ${p.title}`;
  const uids = new Set();
  for (const s of to.values()) {
    uids.add(s.uid);
    if (DRY) { console.log('보낼 것', s.uid, title); continue; }
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title, body: p.summary, url: p.url, tag: `blog-${p.id}` }), { TTL: 86400 }); }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) gone.add(s.endpoint); else console.log('보내기 실패', e.statusCode || e.message); }
  }
  for (const uid of uids) notes.push({ uid, title, body: p.summary, url: p.url });
  console.log(`#${p.id} ${p.lang} → ${to.size}대`);
}
if (DRY) process.exit(0);
const r = await fetch(`${SITE}/api/push/blogjobs`, { method: 'POST', headers: H, body: JSON.stringify({ done, notes, gone: [...gone] }) });
console.log('기록', r.status);

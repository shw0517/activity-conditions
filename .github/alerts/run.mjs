// 갈 만해지면 알림(12-11): 하루 한 번 걸린 알림을 받아, 사이트를 화면 없이 열어 같은 엔진으로 판정하고, 조건이 맞으면 웹 푸시를 보낸다.
// 필요한 저장소 비밀값: CRON_SECRET(사이트와 같은 값) · VAPID_PUBLIC · VAPID_PRIVATE. 없으면 아무것도 하지 않고 끝난다.
import webpush from 'web-push';
import puppeteer from 'puppeteer-core';

const SITE = process.env.SITE || 'https://gonogo.kr';
const { CRON_SECRET, VAPID_PUBLIC, VAPID_PRIVATE } = process.env;
if (!CRON_SECRET || !VAPID_PUBLIC || !VAPID_PRIVATE) { console.log('비밀값이 없어 알림을 건너뜁니다'); process.exit(0); }
webpush.setVapidDetails(`${SITE}/`, VAPID_PUBLIC, VAPID_PRIVATE);

const H = { 'x-cron': CRON_SECRET, 'content-type': 'application/json', 'user-agent': 'gonogo-alerts' };
const jobs = await fetch(`${SITE}/api/push/jobs`, { headers: H }).then(r => r.ok ? r.json() : Promise.reject(new Error(`jobs ${r.status}`)));
const { alerts = [], subs = [] } = jobs;
console.log(`알림 ${alerts.length}개, 기기 ${subs.length}개`);
if (!alerts.length) process.exit(0);

// 'YYYY-M-D' 열쇠 → 날짜 값(비교·요일용)
const dayOf = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const T = {
  ko: { today: '오늘', tomorrow: '내일', wd: '일월화수목금토', at: (f, t) => `${f}~${t}시`, more: '자세히 보기' },
  en: { today: 'Today', tomorrow: 'Tomorrow', wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], at: (f, t) => `${f}:00–${t}:00` },
  ja: { today: '今日', tomorrow: '明日', wd: '日月火水木金土', at: (f, t) => `${f}〜${t}時` },
  zh: { today: '今天', tomorrow: '明天', wd: '日一二三四五六', at: (f, t) => `${f}–${t}时` },
  es: { today: 'Hoy', tomorrow: 'Mañana', wd: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], at: (f, t) => `${f}:00–${t}:00` },
};
// 판정 단어는 사이트(한국어) 그대로 받고, 다른 언어는 단계 이름으로
const LV = { en: ['Great', 'Good', 'Marginal', 'Not advised'], ja: ['最適', '可能', '注意', '非推奨'], zh: ['最佳', '可行', '注意', '不建议'], es: ['Ideal', 'Bueno', 'Precaución', 'No recomendado'] };

const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-gpu'] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(() => { try { localStorage.setItem('ac:nostat', '1'); localStorage.setItem('ac:welcomed', '1'); localStorage.setItem('ac:toured', '1'); } catch { /* */ } });
await page.goto(`${SITE}/?nostat=1#/mine`, { waitUntil: 'domcontentloaded', timeout: 90e3 });
await page.waitForFunction(() => typeof window.__gonogoJudge === 'function', { timeout: 90e3 });

// 같은 장소·종목·실력은 한 번만 계산
const groups = new Map();
for (const a of alerts) { const k = `${a.place}|${a.act}|${a.skill}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(a); }
const subsOf = new Map(); for (const s of subs) { if (!subsOf.has(s.uid)) subsOf.set(s.uid, []); subsOf.get(s.uid).push(s); }

const sent = [], gone = new Set();
for (const [k, list] of groups) {
  const [place, act, skill] = k.split('|');
  let r = null;
  try { r = await page.evaluate((p, a, s) => window.__gonogoJudge(p, a, s), place, act, skill); }
  catch (e) { console.log('판정 실패', k, e.message); continue; }
  if (!r?.days?.length) { console.log('판정 없음', k); continue; }
  const days = r.days.slice(0, 3);   // 오늘·내일·모레
  for (const a of list) {
    const ok = days.filter(d => d.level <= a.lvl && (a.days !== 'weekend' || [0, 6].includes(new Date(dayOf(d.key)).getUTCDay())));
    if (!ok.length) continue;
    const d = ok[0];
    // 이미 알린 날이 아직 지나지 않았으면(오늘 이후) 다시 알리지 않는다
    if (a.last_sent && dayOf(a.last_sent) >= dayOf(days[0].key)) continue;
    const L = T[a.lang] || T.en, i = days.indexOf(d);
    const hh = ms => new Date(ms + (r.offset || 0) * 1000).getUTCHours();
    const when = i === 0 ? L.today : i === 1 ? L.tomorrow : (Array.isArray(L.wd) ? L.wd : [...L.wd])[new Date(dayOf(d.key)).getUTCDay()];
    const word = a.lang === 'ko' || !LV[a.lang] ? d.word : LV[a.lang][d.level];
    const payload = JSON.stringify({ title: r.name, body: `${when} ${word} · ${L.at(hh(d.from), hh(d.to))}`, url: `${SITE}/#/detail/${encodeURIComponent(place)}/${act}`, tag: `gonogo-${a.id}` });
    let any = false;
    for (const s of subsOf.get(a.uid) || []) {
      try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 6 * 3600 }); any = true; }
      catch (e) { if ([404, 410].includes(e.statusCode)) gone.add(s.endpoint); else console.log('보내기 실패', e.statusCode || e.message); }
    }
    if (any) sent.push({ id: a.id, date: d.key });
  }
}
await browser.close();
console.log(`보냄 ${sent.length}, 사라진 기기 ${gone.size}`);
if (sent.length || gone.size) await fetch(`${SITE}/api/push/jobs`, { method: 'POST', headers: H, body: JSON.stringify({ sent, gone: [...gone] }) });

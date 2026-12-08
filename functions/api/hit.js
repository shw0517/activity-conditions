import { json, bad } from '../_lib.js';
// 방문 통계: 하루 합계 숫자 + 방문 한 번마다 한 줄(visits 표, 30일 보관). IP·쿠키는 저장하지 않는다. 검색 로봇은 세지 않는다.
// 방문 한 줄: 창(탭)마다 새로 만든 무작위 번호 v 로 묶는다(기기에 오래 남는 번호 아님). 나라·도시·통신망 이름·기기·브라우저 종류·본 장소·검색어·머문 시간.
// 받는 값: { k: [...], s: 머문 초(선택) }
//   pv(앱 열림) spv(장소 소개 페이지 열림) uv(오늘 처음 온 기기) new(처음 온 기기) lang:xx ref:사이트 src:꼬리표
//   place:<id> act:<종목> sp:<id> go:<id> share:link|card dur:구간
//   land:p|a|r:<곳>(처음 도착) q:/qn:<검색어> pdur:<id>(+s 장소별 머문 시간) nf·nfp:<주소>(없는 페이지)
// 서버가 더하는 값(페이지 열림일 때만): hr:시(한국 시간) dev:mobile|tablet|desktop cc:나라(Cloudflare 가 알려 주는 두 글자)
const OK = /^(pv|uv|spv|new|nf|lang:[a-z]{2}|ref:[a-z0-9.-]{1,60}|src:[a-z0-9_-]{1,30}|wantdev|(place|sp|go|pdur|want):[a-z0-9._-]{1,80}|act:[a-z]{2,20}|share:(link|card)|dur:(lt10|lt30|lt60|lt180|lt600|gte600)|land:[par]:[a-z0-9._-]{1,72}|nfp:[a-z0-9/._%-]{1,60})$/;
// 사이트 안 검색어(q:) · 등록 장소가 안 걸린 검색어(qn:): 글자·숫자·공백만, 30자까지
const QOK = /^(q|qn):[\p{L}\p{N} ._-]{1,30}$/u;
const BOT = /bot|crawl|spider|slurp|bing|yandex|baidu|duckduck|facebookexternal|preview|headless|lighthouse|curl|wget|python|axios/i;
let ready = false;
export async function onRequestPost({ request, env }) {
  if (!env.DB) return bad('not ready', 503);
  const ua = request.headers.get('user-agent') || '';
  if (BOT.test(ua)) return json({ ok: true, skip: 'bot' });
  let b = null; try { b = JSON.parse(await request.text()); } catch { /* */ }
  const keys = [...new Set((Array.isArray(b?.k) ? b.k : []).map(x => String(x).toLowerCase().normalize('NFC')).filter(x => OK.test(x) || QOK.test(x)))].slice(0, 9);
  if (!keys.length) return bad('k');
  const now = new Date(Date.now() + 9 * 3600e3), day = now.toISOString().slice(0, 10);   // 한국 날짜
  const add = [];
  if (keys.includes('pv') || keys.includes('spv')) {
    add.push(`hr:${String(now.getUTCHours()).padStart(2, '0')}`);
    add.push(`dev:${/ipad|tablet/i.test(ua) ? 'tablet' : /mobi|android|iphone/i.test(ua) ? 'mobile' : 'desktop'}`);
    const cc = (request.cf?.country || request.headers.get('cf-ipcountry') || '').toLowerCase();
    if (/^[a-z]{2}$/.test(cc)) add.push(`cc:${cc}`);
  }
  const inc = [...keys, ...add].map(k => [k, 1]);
  const s = Math.round(+b?.s);   // 머문 시간: 합계 초와 횟수(평균 계산용)
  if (s > 0 && keys.some(k => k.startsWith('dur:'))) inc.push(['dsec', Math.min(s, 3600)], ['dn', 1]);
  const pd = keys.find(k => k.startsWith('pdur:'));   // 장소별 머문 시간: 합계 초와 횟수
  if (s > 0 && pd) { const id = pd.slice(5); inc.push([`pdsec:${id}`, Math.min(s, 1800)], [`pdn:${id}`, 1]); }
  if (!ready) { await env.DB.prepare('CREATE TABLE IF NOT EXISTS stats (day TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, k))').run(); ready = true; }
  await env.DB.batch(inc.map(([k, n]) => env.DB.prepare('INSERT INTO stats (day, k, n) VALUES (?, ?, ?) ON CONFLICT(day, k) DO UPDATE SET n = n + excluded.n').bind(day, k, n)));
  const v = String(b?.v || '');
  if (/^[a-f0-9]{12}$/.test(v)) { try { await visit(env, request, ua, v, keys, s); } catch { /* 방문 기록 실패가 합계를 막지 않게 */ } }
  return json({ ok: true });
}

// ── 방문 한 줄 기록
const APP = [[/KAKAOTALK/i, 'kakao'], [/Instagram/i, 'instagram'], [/Barcelona|Threads/i, 'threads'], [/FBAN|FBAV|FB_IAB/i, 'facebook'], [/NAVER\(inapp|NAVER/i, 'naver'], [/\bLine\//i, 'line'], [/DaumApps/i, 'daum'],
  [/SamsungBrowser/i, 'samsung'], [/Whale/i, 'whale'], [/Edg(A|iOS)?\//i, 'edge'], [/CriOS|Chrome\//i, 'chrome'], [/FxiOS|Firefox/i, 'firefox'], [/Safari/i, 'safari']];
const OS = [[/iPhone|iPad|iPod/i, 'ios'], [/Android/i, 'android'], [/CrOS/i, 'chromeos'], [/Mac OS X|Macintosh/i, 'mac'], [/Windows/i, 'windows'], [/Linux/i, 'linux']];
const pick = (L, ua) => (L.find(([re]) => re.test(ua)) || [0, 'other'])[1];
const clip = (t, n) => String(t || '').slice(0, n);
let vready = false;
async function visit(env, request, ua, v, keys, s) {
  if (!vready) { await env.DB.prepare(`CREATE TABLE IF NOT EXISTS visits (vid TEXT PRIMARY KEY, day TEXT, t0 INTEGER, t1 INTEGER, host TEXT, cc TEXT, city TEXT, region TEXT, net TEXT, asn INTEGER,
    app TEXT, os TEXT, dev TEXT, lang TEXT, ref TEXT, src TEXT, land TEXT, pages INTEGER DEFAULT 0, places TEXT DEFAULT '', qs TEXT DEFAULT '', dur INTEGER DEFAULT 0)`).run(); vready = true; }
  const now = Date.now(), first = keys.some(k => k === 'pv' || k === 'spv' || k.startsWith('land:'));
  let r = await env.DB.prepare('SELECT * FROM visits WHERE vid=?').bind(v).first();
  if (!r) {
    if (!first) return;   // 페이지 열림 없이 온 신호(떠날 때 머문 시간 등)는 새 줄을 만들지 않는다
    const cf = request.cf || {};
    r = { vid: v, day: new Date(now + 9 * 3600e3).toISOString().slice(0, 10), t0: now, host: clip(new URL(request.url).hostname, 40),
      cc: clip((cf.country || '').toLowerCase(), 2), city: clip(cf.city, 60), region: clip(cf.region, 60), net: clip(cf.asOrganization, 80), asn: +cf.asn || null,
      app: pick(APP, ua), os: pick(OS, ua), dev: /ipad|tablet/i.test(ua) ? 'tablet' : /mobi|android|iphone/i.test(ua) ? 'mobile' : 'desktop',
      lang: '', ref: '', src: '', land: '', pages: 0, places: '', qs: '', dur: 0 };
    if (Math.random() < 0.05) await env.DB.prepare('DELETE FROM visits WHERE t0 < ?').bind(now - 30 * 864e5).run();   // 30일 지난 줄 지우기
  }
  const add = (list, x, n) => { const a = list ? list.split('|') : []; if (!a.includes(x)) a.push(x); return a.slice(-n).join('|'); };
  for (const k of keys) {
    const [t, ...rest] = k.split(':'), val = rest.join(':');
    if (k === 'pv' || k === 'spv') r.pages = (r.pages || 0) + 1;
    else if (t === 'lang' && !r.lang) r.lang = val;
    else if (t === 'ref' && !r.ref) r.ref = val;
    else if (t === 'src' && !r.src) r.src = val;
    else if (t === 'land' && !r.land) r.land = val;
    else if (t === 'place' || t === 'sp') r.places = add(r.places, val, 15);
    else if (t === 'want') r.places = add(r.places, 'want:' + val, 15);
    else if (t === 'q') r.qs = add(r.qs, val, 12);
  }
  if (s > 0 && keys.some(k => k.startsWith('dur:'))) r.dur = Math.min(36000, (r.dur || 0) + Math.min(s, 3600));
  r.t1 = now;
  const cols = ['vid', 'day', 't0', 't1', 'host', 'cc', 'city', 'region', 'net', 'asn', 'app', 'os', 'dev', 'lang', 'ref', 'src', 'land', 'pages', 'places', 'qs', 'dur'];
  await env.DB.prepare(`INSERT OR REPLACE INTO visits (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`).bind(...cols.map(c => r[c] ?? null)).run();
}

import { json, bad } from '../_lib.js';
// 방문 통계: 하루 합계 숫자만 센다. IP·쿠키·위치·기기 정보는 저장하지 않는다. 검색 로봇은 세지 않는다.
// 받는 값: { k: [...], s: 머문 초(선택) }
//   pv(앱 열림) spv(장소 소개 페이지 열림) uv(오늘 처음 온 기기) new(처음 온 기기) lang:xx ref:사이트 src:꼬리표
//   place:<id> act:<종목> sp:<id> go:<id> share:link|card dur:구간
//   land:p|a|r:<곳>(처음 도착) q:/qn:<검색어> pdur:<id>(+s 장소별 머문 시간) nf·nfp:<주소>(없는 페이지)
// 서버가 더하는 값(페이지 열림일 때만): hr:시(한국 시간) dev:mobile|tablet|desktop cc:나라(Cloudflare 가 알려 주는 두 글자)
const OK = /^(pv|uv|spv|new|nf|lang:[a-z]{2}|ref:[a-z0-9.-]{1,60}|src:[a-z0-9_-]{1,30}|(place|sp|go|pdur):[a-z0-9._-]{1,80}|act:[a-z]{2,20}|share:(link|card)|dur:(lt10|lt30|lt60|lt180|lt600|gte600)|land:[par]:[a-z0-9._-]{1,72}|nfp:[a-z0-9/._%-]{1,60})$/;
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
  return json({ ok: true });
}

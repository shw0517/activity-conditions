// 방문 통계 보내기: 하루 합계 숫자만(서버 /api/hit). 개인을 알아볼 값은 보내지 않는다.
// 기기에는 '오늘 왔음' 날짜와 '처음 온 적 있음' 표시만 적어 둔다(방문 기기 수·새 방문 세기용).
const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const local = /^(localhost|127\.|\[::1\])|\.localhost$/.test(location.hostname);
// 운영자 기기 빼기: 스튜디오의 '이 기기 통계에서 빼기' 또는 주소에 ?nostat=1 (?nostat=0 이면 다시 셈)
try { const q = new URLSearchParams(location.search).get('nostat'); if (q != null) localStorage.setItem('ac:nostat', q === '0' ? '0' : '1'); } catch { /* */ }
// 보낼 때마다 다시 읽는다: 이미 열려 있던 창도 스튜디오에서 '빼기'를 누른 순간부터 안 센다(전에는 창을 연 순간 값으로 굳어 있었다)
const isOff = () => { if (window.top !== window) return true; try { return localStorage.getItem('ac:nostat') === '1'; } catch { return false; } };
// ?nostat=1 / ?nostat=0 로 열었을 때 바뀐 걸 눈으로 알 수 있게 잠깐 알림
try {
  const q = new URLSearchParams(location.search).get('nostat');
  if (q != null) addEventListener('load', () => setTimeout(() => {
    const t = document.createElement('div');
    t.textContent = q === '0' ? '이 기기도 다시 통계에 셉니다' : '이 기기는 통계에서 빠졌습니다';
    t.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:9999;background:rgba(31,31,31,.94);color:#fff;padding:10px 16px;border-radius:10px;font:600 14px system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25)';
    document.body.append(t); setTimeout(() => t.remove(), 3500);
  }, 600));
} catch { /* */ }
// 방문 번호: 이 창(탭)에서만 쓰는 무작위 번호. 한 방문의 신호를 한 줄로 묶는 데만 쓰고, 창을 닫으면 사라진다.
const VID = (() => { try { let v = sessionStorage.getItem('ac:vid'); if (!v) { v = [...crypto.getRandomValues(new Uint8Array(6))].map(b => b.toString(16).padStart(2, '0')).join(''); sessionStorage.setItem('ac:vid', v); } return v; } catch { return ''; } })();
export function hit(keys, extra) {
  if (local || isOff() || !keys.length) return;
  const body = JSON.stringify({ k: keys, ...extra, ...(VID ? { v: VID } : {}) });
  try { if (navigator.sendBeacon?.('/api/hit', new Blob([body], { type: 'text/plain' }))) return; } catch { /* */ }
  try { fetch('/api/hit', { method: 'POST', body, keepalive: true }).catch(() => {}); } catch { /* */ }
}
// 들어온 곳: 다른 사이트에서 왔으면 그 주소(도메인만), 아니면 direct
function refKey() {
  try {
    const r = document.referrer && new URL(document.referrer).hostname.replace(/^(www|m)\./, '');
    if (!r || /(^|\.)gonogo\.kr$|(^|\.)getgonogo\.com$/.test(r)) return 'ref:direct';
    return 'ref:' + r.toLowerCase().slice(0, 60);
  } catch { return 'ref:direct'; }
}
// 공유 링크 꼬리표: ?s=threads 또는 ?utm_source=threads
function srcKey() {
  const q = new URLSearchParams(location.search), s = (q.get('s') || q.get('utm_source') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30);
  return s ? [`src:${s}`] : [];
}
// 머문 시간: 화면이 보이던 시간만 더해서, 처음 떠날(숨겨질) 때 한 번 보낸다
let shown = document.visibilityState === 'visible' ? Date.now() : 0, spent = 0, sentDur = false;
function sendDur() {
  if (sentDur) return; if (shown) { spent += Date.now() - shown; shown = 0; }
  const s = Math.round(spent / 1000); if (s < 1) return; sentDur = true;
  const b = s < 10 ? 'lt10' : s < 30 ? 'lt30' : s < 60 ? 'lt60' : s < 180 ? 'lt180' : s < 600 ? 'lt600' : 'gte600';
  hit([`dur:${b}`], { s });
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') sendDur(); else if (!shown) shown = Date.now(); });
addEventListener('pagehide', sendDur);
// 페이지 한 번 열림: first = 'pv'(앱) 또는 'spv'(장소 소개 페이지)
// 사람 기준으로 세려고: 같은 창(탭)에서 새로고침·다시 들어온 건 한 번만, 화면이 2초 넘게 보였을 때만 센다(링크 검사기 거르기)
function whenSeen(ms, cb) {
  let acc = 0, t0 = document.visibilityState === 'visible' ? Date.now() : 0, done = false;
  const tick = () => { if (done) return; const now = Date.now(); if (t0) { acc += now - t0; t0 = now; } if (acc >= ms) { done = true; clearInterval(iv); cb(); } };
  const iv = setInterval(tick, 400);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') t0 = Date.now(); else { tick(); t0 = 0; } });
}
export function pageHit(first, extra = []) {
  whenSeen(2000, () => {
    let once = true; try { const k = 'ac:hit:' + first; if (sessionStorage.getItem(k)) once = false; else sessionStorage.setItem(k, '1'); } catch { /* */ }
    const k = [];
    if (once) k.push(first);
    try {
      if (localStorage.getItem('ac:seen') !== today()) { localStorage.setItem('ac:seen', today()); k.push('uv'); }
      if (!localStorage.getItem('ac:first')) { localStorage.setItem('ac:first', '1'); k.push('new'); }
    } catch { /* */ }
    if (once) k.push(`lang:${window.__lang || document.documentElement.lang.slice(0, 2) || 'ko'}`, refKey(), ...srcKey());
    try { if (!sessionStorage.getItem('ac:land')) { sessionStorage.setItem('ac:land', '1'); k.push(`land:${landKey(first, extra)}`); } } catch { /* */ }
    if (k.length) hit(k.slice(0, 9));
    if (extra.length) hit(extra);
  });
}

// 처음 도착한 곳: 장소 소개 페이지는 그 장소, 앱은 주소(#/...)로 장소·화면 이름
function landKey(first, extra) {
  const sp = (extra || []).find(x => x.startsWith('sp:')); if (sp) return 'p:' + sp.slice(3);
  const h = decodeURIComponent((window.__hash?.() ?? location.hash) || '');   // 장소 자세히 보기는 주소창에 # 이 없다(12-15)
  const m = h.match(/^#\/(?:map\/p|detail|place)\/([^/?]+)/); if (m) return 'a:' + m[1].toLowerCase().slice(0, 70);
  const r = (h.match(/^#\/([a-z-]+)/) || [])[1]; return 'r:' + (r || 'home');
}
// 사이트 안 검색어: 입력을 멈추고 1.5초 지나면 한 번(같은 말은 한 창에서 한 번). 등록 장소가 하나도 안 걸리면 '없던 검색어'로도 센다
const asked = new Set(); let qT;
const qClean = t => String(t || '').toLowerCase().normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, 30);
export function searchHit(term, foundSpots) {
  clearTimeout(qT);
  const t = qClean(term); if (t.length < 2 || /^-?\d/.test(t)) return;   // 한 글자·좌표는 빼기
  qT = setTimeout(() => { if (asked.has(t)) return; asked.add(t); hit([`q:${t}`, ...(foundSpots ? [] : [`qn:${t}`])]); }, 1500);
}
// 장소별 머문 시간: 장소를 연 뒤 화면이 보이던 시간을, 다른 장소로 가거나 떠날 때 한 번 보낸다
let pdId = null, pdT = 0, pdAcc = 0;
function pdFlush() {
  if (!pdId) return; if (pdT) { pdAcc += Date.now() - pdT; pdT = 0; }
  const sec = Math.round(pdAcc / 1000), id = pdId; pdId = null; pdAcc = 0;
  if (sec >= 2) hit([`pdur:${id}`], { s: Math.min(sec, 1800) });
}
export function placeTime(id) {
  if (id === pdId) return; pdFlush();
  if (!id || String(id).startsWith('pt:')) return;
  pdId = String(id).toLowerCase(); pdAcc = 0; pdT = document.visibilityState === 'visible' ? Date.now() : 0;
}
document.addEventListener('visibilitychange', () => { if (!pdId) return; if (document.visibilityState === 'hidden') pdFlush(); else pdT = Date.now(); });
addEventListener('pagehide', pdFlush);
// 장소 카드를 연 횟수(+ 그때 종목): 같은 장소는 한 번 열린 동안 한 번만
const opened = new Set();
export function placeHit(id, act) {
  if (!id || String(id).startsWith('pt:')) return;
  if (opened.has(id)) { placeTime(id); return; }
  opened.add(id); hit([`place:${id}`, ...(act ? [`act:${act}`] : [])]);
  placeTime(id);
}

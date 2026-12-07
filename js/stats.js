// 방문 통계 보내기: 하루 합계 숫자만(서버 /api/hit). 개인을 알아볼 값은 보내지 않는다.
// uv(방문 기기 수)는 이 브라우저가 오늘 처음 왔을 때 한 번만 센다(날짜만 기기에 적어 둠).
const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const local = /^(localhost|127\.|\[::1\])|\.localhost$/.test(location.hostname);
export function hit(keys) {
  if (local || !keys.length) return;
  try { fetch('/api/hit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ k: keys }), keepalive: true }).catch(() => {}); } catch { /* */ }
}
// 들어온 곳: 다른 사이트에서 왔으면 그 주소(도메인만), 아니면 direct
function refKey() {
  try {
    const r = document.referrer && new URL(document.referrer).hostname.replace(/^www\.|^m\./, '');
    if (!r || /(^|\.)gonogo\.kr$|(^|\.)getgonogo\.com$/.test(r)) return 'ref:direct';
    return 'ref:' + r.toLowerCase();
  } catch { return 'ref:direct'; }
}
// 페이지 한 번 열림: first = 'pv'(앱) 또는 'spv'(장소 소개 페이지)
export function pageHit(first, extra = []) {
  let uv = false;
  try { if (localStorage.getItem('ac:seen') !== today()) { localStorage.setItem('ac:seen', today()); uv = true; } } catch { /* */ }
  hit([first, ...(uv ? ['uv'] : []), `lang:${window.__lang || document.documentElement.lang.slice(0, 2) || 'ko'}`, refKey(), ...extra]);
}
// 장소 카드를 연 횟수: 같은 장소는 한 번 열린 동안 한 번만
const opened = new Set();
export function placeHit(id) {
  if (!id || id.startsWith('pt:') || opened.has(id)) return;
  opened.add(id); hit([`place:${id}`]);
}

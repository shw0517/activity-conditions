/* 하루에 되는 이동인지(12-28): 큰 산(하루를 다 쓰는 곳), 다리 없는 섬, 차가 없는 섬, 기차·케이블카로만 오르는 산 위.
   자료 data/nh/day.json {번호 8자리: 'D' | 'D:섬' | 'B:섬' | 'C:섬' | 'R'} 는 tools/day_flags.py 가 만듦(사람이 읽듯 한 줄씩 읽어 가른 것) */
const V = (import.meta.url.match(/v=(\d+)/) || [])[1] || '';
let M = null, _p = null;
const get = () => fetch(`/data/nh/day.json?v=${V}`).then(r => { if (!r.ok) throw 0; return r.json(); }), again = ms => new Promise(ok => setTimeout(ok, ms)).then(get);
/* 안전이 걸린 자료라 못 받으면 두 번 더 받고, 그래도 안 되면 다음에 물을 때 다시(12-28: 한 번 못 받아 백록담 다음에 여섯 곳을 넣던 것) */
export const loadDay = () => (_p ||= get().catch(() => again(600)).catch(() => again(1800)).then(d => (M = d)).catch(() => { _p = null; }));
const g = p => String(M?.[String(p?.id || '').replace(/^w/, '')] || '');
export const isDay = p => g(p)[0] === 'D';
export const isle = p => { const s = g(p), i = s.indexOf(':'); return i > 0 ? s.slice(i + 1) : ''; };
const far = (a, b) => { const R = Math.PI / 180, x = (b.lon - a.lon) * R * Math.cos((a.lat + b.lat) / 2 * R), y = (b.lat - a.lat) * R; return Math.sqrt(x * x + y * y) * 6371; };
/* 두 곳 사이: 'f' 배나 비행기, 'c' 차 없는 섬 안, 'r' 산악열차·케이블카, '' 찻길 */
export function way(a, b) {
  if (!M || a?.lat == null || b?.lat == null) return '';
  const x = isle(a), y = isle(b); if (x !== y) return 'f';
  const d = far(a, b); if (x && (g(a)[0] === 'C' || g(b)[0] === 'C')) return d < 1.4 ? '' : 'c';
  return (g(a)[0] === 'R') !== (g(b)[0] === 'R') && d > .3 || g(a)[0] === 'R' && g(b)[0] === 'R' && d > 1.4 ? 'r' : '';
}
export const WAYT = { f: '배편이나 항공편 시간을 확인하십시오', c: '차가 다니지 않는 섬이라 걷거나 자전거로 갑니다', r: '산악열차나 케이블카 시간을 확인하십시오' }, WAYI = { f: 'boat', c: 'bicycle', r: 'cable-car' };

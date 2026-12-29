/* 여기서 할 수 있는 것(2026-12-28 대표: '성산일출봉이 등산과 해돋이로 나뉘고, 하늘공원이 공원과 억새축제로 갈리고 … 그래야하지않겠니?')
   장소는 하나, 하는 일마다 판정은 따로. 자료는 tools/place_host.py (data/nh/host). 본래 장소가 사이트에 없으면 '그 일 없이 하는 것'(하늘공원 산책)을 이 자리에서 판정하되, 읽어서 갈 만하다고 본 곳만 */
import { PV, GT, placeOf, photoOf, isDark } from './nh.js?v=20261229111813';
const E = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const M = new Map(); export const hostOf = id => { const k = String(id).slice(1), b = (parseInt(k.slice(0, 2), 16) >> 2).toString(16).padStart(2, '0'); if ((window.__lang || 'ko') !== 'ko') return Promise.resolve(null); if (!M.has(b)) M.set(b, fetch(`/data/nh/host/${b}.json?v=20261228021255`).then(r => (r.ok ? r.json() : {})).catch(() => ({}))); return M.get(b).then(j => j[k] || null); };
/* 그 일 없이 하는 것 → 날씨를 볼 종류 */
const KIND = [[/폭포/, 'waterfall'], [/해변|해안|바다|섬/, 'coast'], [/전망|풍경|반영/, 'view'], [/마을|거리|골목/, 'oldtown'], [/성 |성$|궁|요새/, 'castle'], [/사원|사찰|절|성당|교회|수도원/, 'religion'], [/유적/, 'ruin'], [/산책|숲|공원|정원|호수|강|협곡|계곡/, 'park'], [/동굴/, 'cave'], [/시장|도시|시내/, 'city']], kind = t => (KIND.find(k => k[0].test(t)) || [0, 'sight_etc'])[1];
/* 줄 순서: 그곳 자체 → 지금 보는 것 → 나머지 */
export const rowsOf = (e, id) => { const me = { id, d: e.o, me: 1 }, S = (e.s || []).map(([i, d]) => ({ id: 'w' + i, d })), V = e.v ? [{ id: '', d: e.v, v: 1 }] : [], L = [...V, ...S.filter(x => x.d === '둘러보기'), me, ...S.filter(x => x.d !== '둘러보기')]; return e.o === '둘러보기' ? [me, ...S] : L; };
export const html = (e, id) => (!e ? '' : `<section class="a7s" id="doing" data-doing><div class="sec-head"><h2 class="t-h2">여기서 할 수 있는 것</h2></div>${rowsOf(e, id).map(r => { const t = r.me || r.v ? 'div' : 'a'; return `<${t} class="dgr${r.me ? ' me' : ''}"${t === 'a' ? ` href="#/w/${r.id}"` : ''} data-dg="${r.id}" data-d="${E(r.d)}"><span class="im"></span><span class="tx"><b>${E(r.d)}</b><small>&nbsp;</small></span><span class="vv nh${isDark() ? ' dk' : ''}"><span class="gt so wt"></span></span></${t}>`; }).join('')}</section>`);
export async function fill(sec, e, p, day) {
  await Promise.all([...sec.querySelectorAll('.dgr')].map(async el => {
    const id = el.dataset.dg, d = el.dataset.d; let q = null, ph = p.id;
    if (id) { q = await placeOf(id).catch(() => null); ph = id; } else q = { id: `${p.id}~v`, n: e.h, a: kind(d), lat: p.lat, lon: p.lon, zid: p.zid, cc: p.cc, m: [], wa: '', in1: 0 };
    if (!q) return el.remove(); const [v, u] = await Promise.all([PV({ ...q, zid: q.zid || p.zid }, day), photoOf(ph).catch(() => null)]); if (!el.isConnected) return;
    el.querySelector('.vv').innerHTML = GT(v); el.querySelector('small').textContent = v.o ? (v.o === 'na' ? '예보가 닿으면 알려 드립니다' : v.t || '') : v.in ? '실내라 날씨와 상관없습니다' : v.y || v.t || ''; if (u?.u) el.querySelector('.im').style.backgroundImage = `url("${u.u.replace(/"/g, '%22')}")`;
  }));
}

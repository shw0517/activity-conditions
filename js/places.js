// 미리 넣은 장소. 좌표는 대략이다(지도에서 어림한 값). 나중에 사용자가 직접 고친다.
// kinds: 이 장소에서 의미 있는 활동. 바다 자료가 필요한 활동은 sea:true 인 곳에서만 계산한다.
import { OLD, oldOf } from './oldmap.js?v=20261229160413';
// 새 장소(w…)와 합친 옛 장소(12-26, tools/old_merge.py): 목록에서는 빼고, 이름·규정·제한 안내만 새 장소 화면이 가져다 씀
const OLDP = Object.create(null); let gotSpots; const spotsP = new Promise(r => { gotSpots = r; });
export const newOf = id => OLD[id] || OLD[ALIAS[id]] || '';
export const oldPlace = async wid => { const k = oldOf(wid); if (!k) return null; await Promise.race([spotsP, new Promise(r => setTimeout(r, 4000))]); return OLDP[k] || null; };
export const PLACES = [
  { id: 'jeju-munseom', name: '제주 서귀포 문섬', region: '한국', area: '제주 서귀포', lat: 33.227, lon: 126.568, sea: true, acts: ['diving', 'fishing'] },
  { id: 'jeju-hwasun', name: '제주 화순 금모래', region: '한국', area: '제주 서귀포', lat: 33.236, lon: 126.334, sea: true, acts: ['diving', 'astrophoto', 'surf'] },
  { id: 'anbandegi', name: '강릉 안반데기', region: '한국', area: '강원 강릉', lat: 37.627, lon: 128.742, sea: false, acts: ['astrophoto', 'camping', 'drone'] },
  { id: 'moalboal', name: '세부 모알보알', region: '필리핀', area: '세부', lat: 9.948, lon: 123.366, sea: true, acts: ['diving'] },
  { id: 'balicasag', name: '보홀 발리카삭', region: '필리핀', area: '보홀', lat: 9.517, lon: 123.683, sea: true, acts: ['diving'] },
  { id: 'tulamben', name: '발리 툴람벤', region: '인도네시아', area: '발리', lat: -8.275, lon: 115.593, sea: true, acts: ['diving'] },
  { id: 'kohtao', name: '꼬따오', region: '태국', area: '수랏타니', lat: 10.095, lon: 99.825, sea: true, acts: ['diving'] },
];

// 지도에서 찍은 지점은 "pt:위도,경도" 로 주소에 담는다. 바다인지는 자료를 받아 봐야 안다(sea: undefined).
export const pointId = (lat, lon) => `pt:${lat.toFixed(4)},${lon.toFixed(4)}`;

// 추천 장소(data/spots.json)를 합친다. acts 가 있으면 목록에서는 그 종목에만 보인다.
// 주의: 좌표 일부는 OpenStreetMap(ODbL, 동일조건) 출처다. 상업 전환 전에 다른 출처로 바꾼다.
export async function loadSpots(ver) {
  try {
    const [fs, fm, fk, fw] = ['spots', 'placemeta', 'srckind', 'seaward'].map(n => { const q = fetch(`data/${n}.json?v=${ver}`, globalThis.location && /^#?\/?$|^#\/(vs|find|m|go)(\/|$)|^#\/(w|detail)\/w[0-9a-f]{8}/.test(location.hash) && !window.__placePath?.() ? { priority: "low" } : undefined); q.catch(() => {}); return q; });   // 12-25: 하나씩 줄 서서 받던 것을 나란히
    const r = await fs; if (!r.ok) return;
    const list = await r.json(), have = new Set(PLACES.map(p => p.id));
    // 기본 장소의 실제 활동·규정(출처 확인, data/placemeta.json). 근거 있는 활동이 없으면 목록에서 뺀다.
    try { const m = await (await fm).json();
      for (let k = PLACES.length - 1; k >= 0; k--) { const pm = m[PLACES[k].id]; if (!pm) continue;
        if (pm.hidden) { PLACES.splice(k, 1); continue; } Object.assign(PLACES[k], { acts: pm.acts, actsSrc: pm.acts_src, rules: pm.rules }); } } catch { /* 없으면 그대로 */ }
    // 기본 장소와 1km 안에 겹치면 건너뛴다(같은 곳 중복 방지)
    const near = x => { const b = PLACES.find(p => !p.world && Math.abs(p.lat - x.lat) < 0.01 && Math.abs(p.lon - x.lon) < 0.012); if (b && b.id !== x.id) ALIAS[x.id] = b.id; return !!b; };
    // 장소 추가 규칙: 실제로 하는 활동(출처)이 없는 곳(hidden)은 넣지 않는다
    for (const x of list) if (!x.hidden && !have.has(x.id) && !near(x)) PLACES.push({ id: x.id, name: x.name, region: x.region, area: x.area, lat: x.lat, lon: x.lon, sea: !!x.sea, acts: x.acts, note: x.note, src: x.src, rules: x.rules, actsSrc: x.acts_src, aliases: x.aliases, kind: x.kind, radius_km: x.radius_km, tier: x.tier, tierSrc: x.tier_src, status: x.status, approx: x.approx, ...(x.nogo != null ? { nogo: x.nogo } : {}), ...(x.nogo_kind ? { nogoKind: x.nogo_kind, hook: x.hook, alt: x.alt } : {}) });
    // 해안에서 바다 쪽 방향(tools/seaward.py): 바람이 바다에서 부는지 육지에서 부는지 가르는 데 쓴다
    // 근거 출처 종류(tools/classify_sources.py): official·guide·community·report·pending
    try { const sk = await (await fk).json(); for (const p of PLACES) if (sk[p.id]) p.srcKinds = [].concat(sk[p.id]); } catch { /* 없으면 표시 없이 */ }
    try { const sw = await (await fw).json(); for (const p of PLACES) if (sw[p.id] != null) p.seaward = sw[p.id]; } catch { /* 없으면 방향 보정 없이 */ }
  } catch { /* 없으면 기본 장소만 */ } finally { for (let k = PLACES.length - 1; k >= 0; k--) if (OLD[PLACES[k].id]) OLDP[PLACES[k].id] = PLACES.splice(k, 1)[0]; gotSpots(); }
}

// 기본 장소와 겹쳐 합쳐진 장소의 id → 기본 장소 id (정적 페이지 /p/munseom/ 의 '지구본에서 보기' 링크가 열리게)
export const ALIAS = Object.create(null);

export function placeById(id) {
  if (id?.startsWith('pt:')) {
    const [lat, lon] = id.slice(3).split(',').map(Number);
    if (!isFinite(lat) || !isFinite(lon)) return null;
    const ns = lat >= 0 ? `북위 ${lat.toFixed(3)}` : `남위 ${(-lat).toFixed(3)}`;
    const ew = lon >= 0 ? `동경 ${lon.toFixed(3)}` : `서경 ${(-lon).toFixed(3)}`;
    let nm = null; try { nm = JSON.parse(sessionStorage.getItem(`ac:ptname:${id}`)); } catch { /* */ }
    return { id, name: nm?.name || '지도에서 고른 지점', area: nm?.area, region: `${ns}, ${ew}`, lat, lon, sea: undefined, custom: true };
  }
  const hit = PLACES.find(p => p.id === id) || (ALIAS[id] ? PLACES.find(p => p.id === ALIAS[id]) : null);
  if (hit || OLDP[id] || OLDP[ALIAS[id]]) return hit || OLDP[id] || OLDP[ALIAS[id]];
  // 새 지도 장소(w…): 지도에서 연 적이 있으면 그 자료로(새로고침·뒤로 가기에도 자세히 보기가 열리게, 12-20)
  // 새 지도 장소는 사진도 다시 넣기(새로고침해도 자세히 보기에 사진, 12-20)
  if (/^w[0-9a-f]{8}/.test(id || '')) { try { const w = JSON.parse(sessionStorage.getItem(`ac:wp:${id}`) || 'null'); if (w && (w.lg || 'ko') === (window.__lang || 'ko')) {   /* 12-29 이름이 처음 연 언어로 저장돼, 언어를 바꿔도 제목이 그대로 남던 것: 언어가 다르면 저장본을 안 쓰고 새로 읽음 */ PLACES.push(w); try { const ph = JSON.parse(sessionStorage.getItem(`ac:wpm:${id}`) || 'null'); if (ph?.length) import('./ui/placemedia.js?v=20261229160413').then(m => m.addMedia(id, ph)).catch(() => {}); } catch { /* */ } return w; } } catch { /* */ } }
  return null;
}
// 새 지도 장소를 예전 장소 목록에 넣기(예전 카드·자세히 보기 화면을 그대로 쓰려고)
export function addWorldPlace(p) {
  if (!PLACES.some(x => x.id === p.id)) PLACES.push(p);
  try { sessionStorage.setItem(`ac:wp:${p.id}`, JSON.stringify({ ...p, lg: window.__lang || 'ko' })); } catch { /* */ }
  return p;
}
window.__addWorldPlace = addWorldPlace;

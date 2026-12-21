// '좋은 곳' 후보 고르기(s5_map 판 목록과 서버 미리 판정 .github/wx/pre.mjs 가 같이 씀 — 둘이 어긋나지 않게 한 곳에, 12-21)
// C = data/world/index/cand/<달>.json {종류: [[id, 이름, cc, zid, lat, lon, 사진, ex, m목록], ...]}, A = acts.json Map(id → {n, g}), Z = zones.json Map(zid → 이름)
// 고른 종류(pk, 비면 전부)를 돌아가며 max곳. 한국어 화면이면 종류마다 한국 먼저. 체험만(easy)이면 활동 묶음은 업체 체험 있음(y)·업체 없이 가능(f)만.
export const GICON = { water: 'waves', sky: 'cloud', land: 'mountains', scene: 'camera', sight: 'bank' };
export const dispName = n => { const parts = String(n).split(/\s*[·(（)）]\s*/).filter(Boolean); return parts.find(x => /[가-힣]/.test(x)) || parts[0] || n; };
export function pickCands(C, A, Z, { pk = new Set(), easy = false, ko = true, max = 24 } = {}) {
  const lists = Object.keys(C || {}).filter(a => !pk.size || pk.has(a)).map(a => {
    let l = C[a] || [];
    if (easy && A.get(a)?.g && ['water', 'sky', 'land'].includes(A.get(a).g)) l = l.filter(r => r[7] === 'y' || r[7] === 'f');
    if (ko) l = [...l.filter(r => r[2] === 'KR'), ...l.filter(r => r[2] !== 'KR')];
    return l.map(r => ({ a, r }));
  });
  const out = [], seen = new Set();
  for (let i = 0; out.length < max && i < 24; i++) for (const l of lists) { const x = l[i]; if (!x || seen.has(x.r[0])) continue; seen.add(x.r[0]); out.push(x); if (out.length >= max) break; }
  return out.map(({ a, r }) => { const an = A.get(a); return { w: 1, st: 'wait', p: { id: r[0], n0: r[1], m: r[8] || [], name: dispName(r[1]), cc: r[2], zid: r[3], lat: r[4], lon: r[5], ph: r[6], area: Z.get(r[3]) || '', a }, a: { id: a, short: an?.n || a, icon: GICON[an?.g] || 'map-pin' } }; });
}
// 판정에 넘기는 모양(판 목록·미리 판정 같은 값)
export const judgeArg = it => ({ id: it.p.id, n: it.p.n0, a: it.a.id, lat: it.p.lat, lon: it.p.lon, zid: it.p.zid, m: it.p.m });

// '좋은 곳' 후보 고르기(s5_map 판 목록과 서버 미리 판정 .github/wx/pre.mjs 가 같이 씀 — 둘이 어긋나지 않게 한 곳에, 12-21)
// C = data/world/index/cand/<달>.json {종류: [[id, 이름, cc, zid, lat, lon, 사진, ex, m목록], ...]}, A = acts.json Map(id → {n, g}), Z = zones.json Map(zid → 이름)
// 고른 종류(pk, 비면 전부)를 돌아가며 max곳. 한국어 화면이면 종류마다 한국 먼저. 체험만(easy)이면 활동 묶음은 업체 체험 있음(y)·업체 없이 가능(f)만.
export const GICON = { water: 'waves', sky: 'cloud', land: 'mountains', scene: 'camera', sight: 'bank' };
export const dispName = n => { const parts = String(n).split(/\s*[·(（)）]\s*/).filter(Boolean); return parts.find(x => /[가-힣]/.test(x)) || parts[0] || n; };
export function pickCands(C, A, Z, { pk = new Set(), easy = false, ko = true, max = 24 } = {}) {
  const lists = Object.keys(C || {}).filter(a => !pk.size || pk.has(a)).map(a => {
    let l = C[a] || [];
    if (easy && A.get(a)?.g && ['water', 'sky', 'land'].includes(A.get(a).g)) l = l.filter(r => r[7] === 'y' || r[7] === 'f');
    return l.map(r => ({ a, r }));
  });
  // 12-22 대표 '25곳이 다 한국, 외국 화면도 다 한국': 후보 파일이 종목마다 한국 12 → 해외 12 순서라 종목마다 맨 앞 하나씩 뽑으면 전부 한국이었음.
  // 한국·해외를 따로 종목 돌려 뽑고(같은 나라가 몰리지 않게 나라도 돌림) → 한국어 화면은 한국·해외 번갈아, 외국어 화면은 해외만(모자라면 한국으로 채움)
  const seen = new Set();
  const pool = kr => { const ls = lists.map(l => l.filter(x => (x.r[2] === 'KR') === kr)), res = [];
    for (let i = 0; i < 24; i++) for (const l of ls) { const x = l[i]; if (x) res.push(x); }
    if (kr) return res;
    const by = new Map(); res.forEach(x => { if (!by.has(x.r[2])) by.set(x.r[2], []); by.get(x.r[2]).push(x); });   // 나라 돌림: 미국·호주가 줄줄이 붙지 않게
    const qs = [...by.values()], mix = []; for (let i = 0; mix.length < res.length; i++) qs.forEach(q => { if (q[i]) mix.push(q[i]); }); return mix; };
  const K = pool(true), F = pool(false), out = [];
  const take = q => { while (q.length) { const x = q.shift(); if (seen.has(x.r[0])) continue; seen.add(x.r[0]); out.push(x); return true; } return false; };
  if (ko) { while (out.length < max && (K.length || F.length)) { take(K); if (out.length < max) take(F); } }
  else { while (out.length < max && take(F)); while (out.length < max && take(K)); }
  return out.map(({ a, r }) => { const an = A.get(a); return { w: 1, st: 'wait', p: { id: r[0], n0: r[1], m: r[8] || [], name: dispName(r[1]), cc: r[2], zid: r[3], lat: r[4], lon: r[5], ph: r[6], area: Z.get(r[3]) || '', a }, a: { id: a, short: an?.n || a, icon: GICON[an?.g] || 'map-pin' } }; });
}
// 판정에 넘기는 모양(판 목록·미리 판정 같은 값)
export const judgeArg = it => ({ id: it.p.id, n: it.p.n0, a: it.a.id, lat: it.p.lat, lon: it.p.lon, zid: it.p.zid, m: it.p.m });

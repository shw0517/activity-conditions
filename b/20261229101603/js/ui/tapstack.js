/* 겹친 점 차례로 고르기(2026-12-23 대표 '하나를 찍으면 그 다음 게 찍히지가 않아 … 모든 지도에'). 새 지도·여행지 지도·내 여행 지도가 같이 씀
   - 손가락에서 가장 가까운 점부터. 같은 자리를 다시 누르면 겹쳐 있는 다음 점으로 넘어가고, 끝까지 가면 처음으로 돌아온다. */
export const R = 11;   // 이만큼(px) 안이면 겹쳐 보이는 점(점 지름 12~18)
/** @param P [{ id, x, y }] 화면 위 점들  @param pt 누른 자리  @param tol 손가락 여유(px)  @returns 가까운 순, 가장 가까운 점과 겹친 것만 */
export const near = (P, pt, tol = 14) => { const c = P.map(p => ({ ...p, d: Math.hypot(p.x - pt.x, p.y - pt.y) })).filter(p => p.d <= tol).sort((a, b) => a.d - b.d), o = c[0], s = new Set(); return o ? c.filter(p => Math.hypot(p.x - o.x, p.y - o.y) <= R && !s.has(p.id) && s.add(p.id)) : []; };
export const stack = () => {
  let L = [], at = null, i = 0; const out = () => (L.length ? { id: L[i], k: i + 1, n: L.length } : null);
  return {
    /** c: near() 의 결과(첫째가 먼저 고를 것) */
    tap(pt, c) { const again = at && L.length && Math.hypot(at.x - pt.x, at.y - pt.y) <= R + 5 && c.some(o => o.id === L[i]); if (again) i = (i + 1) % L.length; else { L = c.map(o => o.id); i = 0; at = pt; } return out(); },
    next() { if (L.length) i = (i + 1) % L.length; return out(); }, now: out, all: () => [...L], clear() { L = []; at = null; i = 0; },
  };
};

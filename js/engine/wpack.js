// 지역 자료 묶음 읽기(12-21, 파일 수 한도 2만 개): 지역마다 파일 대신 나라마다 묶음(tools/pack_world.py).
// 지역번호(zid) 앞 두 글자가 나라(CC). 한 번 받은 묶음은 기억해 두고 같은 나라 다른 지역에 다시 씀.
const C = new Map();
// 12-22: 도시 경계 묶음은 최근 6개만 들고 있음(지역을 많이 돌아다니면 메모리가 계속 늘어 사무용 PC가 버벅임)
const CQ = [];
const get = u => {
  if (!C.has(u)) {
    C.set(u, fetch(u).then(r => (r.ok ? r.json() : null)).catch(() => null));
    if (u.includes('/cities/') && !u.endsWith('k2.json')) { CQ.push(u); while (CQ.length > 6) C.delete(CQ.shift()); }
  }
  return C.get(u);
};
const ccOf = zid => String(zid || '').slice(0, 2);
// 이야기 재료 {장소id: [사실…]}
export const zoneStory = async zid => ((await get(`/data/world/story/${ccOf(zid)}.json?v=20261226184617`)) || {})[zid] || {};
// 실용 정보(운영시간·요금·예약·주소·가는 법, tools/practical_merge.py) {장소id: {h,off,fee,rsv,ru,ad,go,ou,src,ck,memo}}
export const placePrac = async (zid, id) => ((await get(`/data/world/prac/${ccOf(zid)}.json?v=20261226184617`)) || {})[id] || null;
// 지난 5년 지역 기록(tools/clim_zone.py)
export const zoneClimRec = async zid => ((await get(`/data/clim/z/${ccOf(zid)}.json?v=20261226184617`)) || {})[zid] || null;
// 도시 경계(tools/city_bounds.py): 큰 나라는 여러 묶음 — k.json 이 나라마다 묶음 수
export const zoneCities = async zid => {
  // 12-22: 묶음은 크기 순으로 채워 담음(tools/pack_world.py) — k2.json {나라: {지역: 묶음 번호}}
  const cc = ccOf(zid), b = ((await get('/data/world/cities/k2.json')) || {})[cc]?.[zid];
  if (b == null) return null;
  return ((await get(`/data/world/cities/${cc}/${b}.json`)) || {})[zid] || null;
};

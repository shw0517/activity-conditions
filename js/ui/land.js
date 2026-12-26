/* 땅만 잘라 낸 지도에 같이 쓰는 것(12-25): 지도 탭(nm.js)과 여행지 화면(nh.js)이 같은 모양·같은 색을 쓰게 한곳에 둠 */
export const LAND = { l: { bg: '#ffffff', reg: '#e9edef', edge: '#c9d0d5' }, d: { bg: '#131314', reg: '#3b424a', edge: '#6a727b' } };
export const rings = f => (f.geometry?.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry?.coordinates || []).map(p => p[0]);
/* 가장 큰 땅과, 그 12%보다 큰 섬까지 들어오는 네모. 멀리 떨어진 작은 섬 때문에 본땅이 작아지지 않게 */
export const boxOf = f => {
  const L = rings(f).map(r => { let a = 180, c = 90, d = -180, e = -90; for (const p of r) { a = Math.min(a, p[0]); d = Math.max(d, p[0]); c = Math.min(c, p[1]); e = Math.max(e, p[1]); } return [a, c, d, e, (d - a) * (e - c)]; }).sort((m, n) => n[4] - m[4]); if (!L.length) return null;
  let b = L[0].slice(0, 4); for (const o of L.slice(1)) if (o[4] > L[0][4] * .12) b = [Math.min(b[0], o[0]), Math.min(b[1], o[1]), Math.max(b[2], o[2]), Math.max(b[3], o[3])]; return b;
};
/* 여행지 화면의 작은 지도: 바탕(길·글자) 없이 그 지역 땅 하나와 그림자 */
export const landStyle = (f, dark) => { const D = dark ? LAND.d : LAND.l; return { version: 8, sources: { one: { type: 'geojson', data: { type: 'FeatureCollection', features: [f] }, attribution: '© OpenStreetMap · geoBoundaries' } }, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': D.bg } }, { id: 'sh', type: 'fill', source: 'one', paint: { 'fill-color': '#1c2a36', 'fill-opacity': dark ? 0 : .13, 'fill-translate': [0, 6] } }, { id: 'r2', type: 'fill', source: 'one', paint: { 'fill-color': D.reg } }, { id: 're', type: 'line', source: 'one', paint: { 'line-color': D.edge, 'line-width': 1.1 } }] }; };

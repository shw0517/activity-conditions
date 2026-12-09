// 스쿠버 조류 표류(이해용): 들어간 지점에서 조류를 타고 다이빙하면 어디로 올라오는지(드리프트),
// 올라와서 보트를 기다리는 동안 조류 + 바람에 얼마나 더 밀리는지.
// 단순 모형: 물속에서는 해양 모델의 표층 조류를 그대로 탄다(시간마다 바뀌는 예보 값을 이어 붙임).
// 수면에서는 조류 + 바람의 약 3%(사람·부이가 바람에 밀리는 어림값).
// 무감압 한계·공기 소모 같은 몸 관련 계산은 하지 않는다.
import { shell, place, dn, D2R, initMap, offset } from './common.js';
const S = await shell({
  title: '스쿠버 조류 표류',
  conds: [
    { id: 'cur', label: '조류 세기(시작 시각)', min: 0, max: 2, step: 0.05, unit: 'm/s', def: 0.3, from: (v, i) => v.current?.[i] },
    { id: 'cdir', label: '조류가 흐르는 쪽', min: 0, max: 355, step: 5, def: 45, fmt: d => `${dn(d)}쪽 ${d}°`, from: (v, i) => v.currentDir?.[i] },
    { id: 'wind', label: '수면 바람', min: 0, max: 20, step: 0.5, unit: 'm/s', def: 4, from: (v, i) => v.wind[i] },
    { id: 'wdir', label: '바람이 오는 방향', min: 0, max: 355, step: 5, def: 315, fmt: d => `${dn(d)} ${d}°`, from: (v, i) => v.windDir[i] },
    { id: 'dur', label: '다이빙 시간', min: 10, max: 70, step: 5, unit: '분', def: 45 },
    { id: 'wait', label: '올라와서 보트 기다림', min: 0, max: 30, step: 1, unit: '분', def: 10 },
    { id: 'swim', label: '조류 거슬러 헤엄(평균)', min: 0, max: 0.5, step: 0.05, unit: 'm/s', def: 0, fmt: x => (x ? `${x}m/s` : '안 함(드리프트)') },
  ],
  hud: [{ id: 'up', label: '올라오는 곳', unit: 'm' }, { id: 'dir', label: '방향', unit: '' }, { id: 'pick', label: '보트 만날 곳', unit: 'm' }],
  note: '조류는 해양 모델(Copernicus Marine)의 표층 값이라 연안·암초 주변 실제 조류와 크게 다를 수 있습니다. 시간이 지나며 바뀌는 예보를 이어 붙였고, 조건에서 바꾼 세기·방향은 그 비율·각도만큼 전체를 바꿉니다. 실제 입수 계획은 현지 가이드 브리핑을 따르십시오.',
  credit: '지도 OpenFreeMap © OpenMapTiles © OpenStreetMap · 지형 Mapzen',
});
const map = await initMap(document.getElementById('stage'), { center: [place.lon, place.lat], zoom: 14.5, pitch: 0 });
map.addSource('d', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
map.addLayer({ id: 'ring', type: 'line', source: 'd', filter: ['==', ['get', 'k'], 'ring'], paint: { 'line-color': '#ffffff', 'line-opacity': 0.16, 'line-width': 1, 'line-dasharray': [2, 3] } });
map.addLayer({ id: 'under', type: 'line', source: 'd', filter: ['==', ['get', 'k'], 'under'], paint: { 'line-color': '#35d0c4', 'line-width': 4 } });
map.addLayer({ id: 'surf', type: 'line', source: 'd', filter: ['==', ['get', 'k'], 'surf'], paint: { 'line-color': '#ffc94d', 'line-width': 3, 'line-dasharray': [1.2, 1] } });
map.addLayer({ id: 'pts', type: 'circle', source: 'd', filter: ['all', ['==', ['geometry-type'], 'Point'], ['!=', ['get', 'k'], 'ringl']], paint: { 'circle-radius': 7, 'circle-color': ['match', ['get', 'k'], 'in', '#eef4f6', 'up', '#35d0c4', '#ffc94d'], 'circle-stroke-width': 2, 'circle-stroke-color': '#05090d' } });
map.addLayer({ id: 'pts-l', type: 'symbol', source: 'd', filter: ['any', ['==', ['geometry-type'], 'Point'], ['==', ['get', 'k'], 'ringl']], layout: { 'text-field': ['get', 'label'], 'text-size': 12, 'text-offset': ['case', ['==', ['get', 'k'], 'ringl'], ['literal', [0, -0.6]], ['literal', [0, 1.4]]], 'text-font': ['Noto Sans Regular'], 'text-allow-overlap': true }, paint: { 'text-color': '#eef4f6', 'text-halo-color': '#05090d', 'text-halo-width': 1.6 } });
const diverEl = Object.assign(document.createElement('div'), { className: 'sd-jumper', innerHTML: '<i class="ph ph-person-simple-swim"></i>' });
diverEl.dataset.k = 'cn';
const diver = new maplibregl.Marker({ element: diverEl }).setLngLat([place.lon, place.lat]).addTo(map);

// 시각 t(초, 시작부터)의 조류 벡터. 예보를 시간마다 이어 붙이고, 조건에서 바꾼 만큼 비율·각도를 바꾼다.
function currentAt(V, tSec) {
  const fc = S.fc, i0 = S.i;
  const base = fc?.v.current?.[i0], baseDir = fc?.v.currentDir?.[i0];
  let sp = V.cur, dir = V.cdir;
  if (fc && base != null && baseDir != null) {
    const k = i0 + tSec / 3600, a = Math.floor(k), b = Math.min(a + 1, fc.times.length - 1), f = k - a;
    const ca = fc.v.current[a] ?? base, cb = fc.v.current[b] ?? ca, da = fc.v.currentDir[a] ?? baseDir, db = fc.v.currentDir[b] ?? da;
    const ea = ca * Math.sin(da * D2R), na = ca * Math.cos(da * D2R), eb = cb * Math.sin(db * D2R), nb = cb * Math.cos(db * D2R);
    const e = ea + (eb - ea) * f, n = na + (nb - na) * f, raw = Math.hypot(e, n), rawDir = Math.atan2(e, n) / D2R;
    sp = base > 0.01 ? raw * (V.cur / base) : V.cur; dir = rawDir + (V.cdir - baseDir);
  }
  return { e: sp * Math.sin(dir * D2R), n: sp * Math.cos(dir * D2R), sp, dir };
}
let plan = null;
function compute(V) {
  const under = [[0, 0]], surf = [];
  let e = 0, n = 0;
  const dt = 20;
  for (let t = 0; t < V.dur * 60; t += dt) {
    const c = currentAt(V, t), u = c.sp > 0.01 ? { e: -c.e / c.sp, n: -c.n / c.sp } : { e: 0, n: 0 };
    const sw = Math.min(V.swim, c.sp);   // 거슬러 헤엄쳐도 조류보다 빨리 갈 수는 없다고 둔다
    e += (c.e + u.e * sw) * dt; n += (c.n + u.n * sw) * dt; under.push([e, n]);
  }
  const upE = e, upN = n;
  surf.push([e, n]);
  const wTo = (V.wdir + 180) * D2R, lee = 0.03 * V.wind;
  for (let t = 0; t < V.wait * 60; t += dt) {
    const c = currentAt(V, V.dur * 60 + t);
    e += (c.e + lee * Math.sin(wTo)) * dt; n += (c.n + lee * Math.cos(wTo)) * dt; surf.push([e, n]);
  }
  plan = { under, surf, up: [upE, upN], end: [e, n] };
  const ll = ([x, y]) => offset(place.lat, place.lon, x, y);
  const dUp = Math.hypot(upE, upN), dEnd = Math.hypot(e, n), brg = (Math.atan2(upE, upN) / D2R + 360) % 360;
  const R = Math.max(100, Math.ceil(Math.max(dUp, dEnd) / 100) * 100), step = R <= 400 ? 100 : R <= 1500 ? 500 : 1000;
  const rings = []; for (let r = step; r <= R; r += step) { const pts = []; for (let a = 0; a <= 360; a += 6) pts.push(ll([r * Math.sin(a * D2R), r * Math.cos(a * D2R)])); rings.push({ type: 'Feature', properties: { k: 'ring' }, geometry: { type: 'LineString', coordinates: pts } }, { type: 'Feature', properties: { k: 'ringl', label: r >= 1000 ? `${r / 1000}km` : `${r}m` }, geometry: { type: 'Point', coordinates: ll([0, r]) } }); }
  map.getSource('d').setData({ type: 'FeatureCollection', features: [
    ...rings,
    { type: 'Feature', properties: { k: 'under' }, geometry: { type: 'LineString', coordinates: under.map(ll) } },
    { type: 'Feature', properties: { k: 'surf' }, geometry: { type: 'LineString', coordinates: surf.map(ll) } },
    { type: 'Feature', properties: { k: 'in', label: (window.__tr || (x => x))('입수') }, geometry: { type: 'Point', coordinates: ll([0, 0]) } },
    { type: 'Feature', properties: { k: 'up', label: (window.__tr || (x => x))(`출수 ${V.dur}분`) }, geometry: { type: 'Point', coordinates: ll(plan.up) } },
    ...(V.wait ? [{ type: 'Feature', properties: { k: 'end', label: (window.__tr || (x => x))(`${V.wait}분 뒤`) }, geometry: { type: 'Point', coordinates: ll(plan.end) } }] : []),
  ] });
  const fmtD = d => (d >= 1000 ? `${(d / 1000).toFixed(1)}k` : d.toFixed(0));
  S.hud('up', fmtD(dUp)); S.hud('dir', dUp < 5 ? '-' : `${dn(brg)}쪽`); S.hud('pick', fmtD(dEnd));
  const c0 = currentAt(V, 0), c1 = currentAt(V, V.dur * 60);
  const turn = Math.abs((((c1.dir - c0.dir) % 360) + 540) % 360 - 180);
  S.warn(c0.sp >= 0.8 ? `조류 ${c0.sp.toFixed(2)}m/s: 거슬러 헤엄치기 어렵습니다. 드리프트 다이빙 경험과 가이드가 필요합니다.` : turn > 90 ? '다이빙 중에 조류 방향이 크게 바뀝니다(물때 바뀜). 출수 지점이 예상과 달라질 수 있습니다.' : '');
  const leg = document.getElementById('leg');
  leg.innerHTML = `조류를 타고 ${V.dur}분이면 입수 지점에서 <b>${dn(brg)}쪽 약 ${fmtD(dUp)}m</b> 지점에서 올라옵니다.${V.wait ? `<br>수면에서 ${V.wait}분 기다리면 조류·바람에 더 밀려 <b>약 ${fmtD(dEnd)}m</b> 떨어진 곳에서 보트를 만납니다.` : ''}<br><small>시작 조류 ${c0.sp.toFixed(2)}m/s → 끝 ${c1.sp.toFixed(2)}m/s, ${dn(c1.dir)}쪽</small>`;
  const all = [...under, ...surf].map(ll), b = all.reduce((m, p) => [Math.min(m[0], p[0]), Math.min(m[1], p[1]), Math.max(m[2], p[0]), Math.max(m[3], p[1])], [Infinity, Infinity, -Infinity, -Infinity]);
  if (!anim) map.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: innerWidth < 721 ? { top: 200, bottom: 290, left: 40, right: 40 } : { top: 150, bottom: 150, left: 80, right: 80 }, maxZoom: 16.5, duration: 600 });
  diver.setLngLat(ll([0, 0]));
}
let anim = null;
document.getElementById('play').onclick = () => {
  if (!plan) return;
  const path = [...plan.under, ...plan.surf.slice(1)], nU = plan.under.length, t0 = performance.now(), dur = 8000;
  cancelAnimationFrame(anim);
  const step = now => {
    const k = Math.min(1, (now - t0) / dur), j = k * (path.length - 1), a = Math.floor(j), b = Math.min(a + 1, path.length - 1), f = j - a;
    const p = [path[a][0] + (path[b][0] - path[a][0]) * f, path[a][1] + (path[b][1] - path[a][1]) * f];
    diver.setLngLat(offset(place.lat, place.lon, p[0], p[1]));
    diverEl.dataset.k = a < nU - 1 ? 'cn' : 'ff';
    if (k < 1) anim = requestAnimationFrame(step); else anim = null;
  };
  anim = requestAnimationFrame(step);
};
S.onChange(V => compute(V));
compute(S.V);

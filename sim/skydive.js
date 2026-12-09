// 스카이다이빙 낙하 경로(이해용): 높이별 바람에 자유낙하·캐노피 구간이 얼마나 떠내려가는지, 착륙장에 내리려면 어디서 뛰어야 하는지.
// 단순 모형: 자유낙하 약 55m/s, 캐노피 하강 5m/s. 계획 기준은 "바람에 실려 내려오면 착륙장에 닿는 지점"에서 뛰는 것이고,
// 캐노피 전진 속도 × 캐노피 시간만큼은 원하는 쪽으로 갈 수 있다(원으로 표시). 바람은 높이 구간별 값.
import { shell, place, dn, initMap, offset, windVec } from './common.js';
const S = await shell({
  title: '스카이다이빙 낙하 경로',
  conds: [
    { id: 'w3k', label: '약 3km 바람', min: 0, max: 40, step: 0.5, unit: 'm/s', def: 12, from: (v, i) => v.wind700?.[i] },
    { id: 'w15', label: '약 1.5km 바람', min: 0, max: 35, step: 0.5, unit: 'm/s', def: 8, from: (v, i) => v.wind850?.[i] },
    { id: 'w0', label: '지상 바람', min: 0, max: 20, step: 0.5, unit: 'm/s', def: 4, from: (v, i) => v.wind[i] },
    { id: 'dir', label: '바람이 오는 방향', min: 0, max: 355, step: 5, def: 270, fmt: d => `${dn(d)} ${d}°`, from: (v, i) => v.windDir[i] },
    { id: 'exit', label: '이탈 고도', min: 2500, max: 4500, step: 100, unit: 'm', def: 4000 },
    { id: 'open', label: '캐노피 펴는 고도', min: 700, max: 1800, step: 50, unit: 'm', def: 1500 },
    { id: 'can', label: '캐노피 전진 속도', min: 6, max: 16, step: 0.5, unit: 'm/s', def: 10 },
  ],
  hud: [{ id: 'ff', label: '자유낙하 표류', unit: 'm' }, { id: 'cd', label: '캐노피 표류', unit: 'm' }, { id: 'spot', label: '이탈 지점', unit: '' }],
  credit: '지도 OpenFreeMap © OpenMapTiles © OpenStreetMap · 지형 Mapzen',
});
const map = await initMap(document.getElementById('stage'), { center: [place.lon, place.lat], zoom: 12.4, pitch: 45 });
const tgt = [place.lon, place.lat];
map.addSource('path', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
map.addLayer({ id: 'reach', type: 'fill', source: 'path', filter: ['==', ['get', 'k'], 'reach'], paint: { 'fill-color': '#35d0c4', 'fill-opacity': 0.08, 'fill-outline-color': '#35d0c4' } });
map.addLayer({ id: 'path-ff', type: 'line', source: 'path', filter: ['==', ['get', 'k'], 'ff'], paint: { 'line-color': '#ffc94d', 'line-width': 3, 'line-dasharray': [1.5, 1] } });
map.addLayer({ id: 'path-cn', type: 'line', source: 'path', filter: ['==', ['get', 'k'], 'cn'], paint: { 'line-color': '#35d0c4', 'line-width': 3 } });
map.addLayer({ id: 'pts', type: 'circle', source: 'path', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 7, 'circle-color': ['match', ['get', 'k'], 'exit', '#ffc94d', 'open', '#35d0c4', '#ff5a5f'], 'circle-stroke-width': 2, 'circle-stroke-color': '#05090d' } });
map.addLayer({ id: 'pts-l', type: 'symbol', source: 'path', filter: ['==', ['geometry-type'], 'Point'], layout: { 'text-field': ['get', 'label'], 'text-size': 12, 'text-offset': [0, 1.4], 'text-font': ['Noto Sans Regular'] }, paint: { 'text-color': '#eef4f6', 'text-halo-color': '#05090d', 'text-halo-width': 1.5 } });
const jumper = new maplibregl.Marker({ element: Object.assign(document.createElement('div'), { className: 'sd-jumper', innerHTML: '<i class="ph ph-parachute"></i>' }) });
let plan;
function compute(V) {
  // 높이 구간별 바람(아래→위 보간)
  const wAt = h => (h >= 3000 ? V.w3k : h >= 1500 ? V.w15 + (V.w3k - V.w15) * (h - 1500) / 1500 : V.w0 + (V.w15 - V.w0) * Math.max(0, h) / 1500);
  const dt = 1, pts = [];
  let e = 0, n = 0, h = V.exit;
  // 1) 자유낙하: 바람에 그대로 떠내려간다
  while (h > V.open) { const w = windVec(wAt(h), V.dir); e += w.e * dt; n += w.n * dt; h -= 55 * dt; pts.push([e, n, h, 'ff']); }
  const ffE = e, ffN = n;
  // 2) 캐노피: 바람을 마주 보고 전진 속도로 버틴다(바람이 더 세면 뒤로 밀린다)
  let tc = 0;
  while (h > 0) { const w = windVec(wAt(h), V.dir); e += w.e * dt; n += w.n * dt; h -= 5 * dt; tc += dt; pts.push([e, n, h, 'cn']); }
  // 착륙장에 내리려면 시작점을 표류만큼 거꾸로 옮긴다
  const sx = -e, sy = -n;
  return { pts: pts.map(([a, b, hh, k]) => [a + sx, b + sy, hh, k]), exit: [sx, sy], open: [ffE + sx, ffN + sy], ff: Math.hypot(ffE, ffN), cn: Math.hypot(e - ffE, n - ffN), reach: V.can * tc, back: V.w0 > V.can };
}
function draw() {
  const V = S.V; plan = compute(V);
  const ll = ([e, n]) => offset(place.lat, place.lon, e, n);
  const ff = plan.pts.filter(p => p[3] === 'ff').map(ll), cn = plan.pts.filter(p => p[3] === 'cn').map(ll);
  const dirTo = (a) => dn((Math.atan2(a[0], a[1]) * 180 / Math.PI + 360) % 360);
  map.getSource('path').setData({ type: 'FeatureCollection', features: [
    { type: 'Feature', properties: { k: 'ff' }, geometry: { type: 'LineString', coordinates: ff } },
    { type: 'Feature', properties: { k: 'cn' }, geometry: { type: 'LineString', coordinates: [ff[ff.length - 1], ...cn] } },
    { type: 'Feature', properties: { k: 'exit', label: (window.__tr || (x => x))(`이탈 ${V.exit}m`) }, geometry: { type: 'Point', coordinates: ll(plan.exit) } },
    { type: 'Feature', properties: { k: 'open', label: (window.__tr || (x => x))(`캐노피 ${V.open}m`) }, geometry: { type: 'Point', coordinates: ll(plan.open) } },
    { type: 'Feature', properties: { k: 'tgt', label: (window.__tr || (x => x))('착륙장') }, geometry: { type: 'Point', coordinates: tgt } },
    { type: 'Feature', properties: { k: 'reach' }, geometry: { type: 'Polygon', coordinates: [Array.from({ length: 65 }, (_, k) => ll([Math.sin(k / 64 * 2 * Math.PI) * plan.reach, Math.cos(k / 64 * 2 * Math.PI) * plan.reach]))] } }] });
  S.hud('ff', Math.round(plan.ff)); S.hud('cd', Math.round(plan.cn));
  S.hud('spot', `${dirTo(plan.exit)}쪽 ${(Math.hypot(...plan.exit) / 1000).toFixed(1)}km`);
  document.getElementById('leg').innerHTML = `바람에 실려 착륙장(빨강)에 닿으려면 <b>${dirTo(plan.exit)}쪽 ${(Math.hypot(...plan.exit) / 1000).toFixed(1)}km</b>(노랑)에서 뜁니다. 자유낙하 중 ${Math.round(plan.ff)}m, 캐노피 아래서 ${Math.round(plan.cn)}m 떠내려갑니다. 청록 원은 캐노피 전진으로 갈 수 있는 범위(약 ${(plan.reach / 1000).toFixed(1)}km)입니다.`;
  S.warn(plan.back ? `지상 바람(${V.w0}m/s)이 캐노피 전진 속도(${V.can}m/s)보다 세서 착륙 직전 뒤로 밀립니다.` : V.w0 >= 9 ? '지상 바람이 강합니다. 착륙이 거칠 수 있습니다.' : '');
  const b = new maplibregl.LngLatBounds(); [...ff, ...cn, tgt].forEach(c => b.extend(c)); [[plan.reach, 0], [-plan.reach, 0], [0, plan.reach], [0, -plan.reach]].forEach(d => b.extend(ll(d))); map.fitBounds(b, { padding: { top: 140, bottom: 160, left: 40, right: 40 }, maxZoom: 14, duration: 800, pitch: 45 });
}
let anim = 0;
document.getElementById('play').onclick = () => {
  cancelAnimationFrame(anim); const P = plan.pts, t0 = performance.now(), dur = 9000;
  const step = now => { const f = Math.min(1, (now - t0) / dur), p = P[Math.min(P.length - 1, Math.floor(f * P.length))];
    jumper.setLngLat(offset(place.lat, place.lon, p[0], p[1])).addTo(map); jumper.getElement().dataset.k = p[3];
    jumper.getElement().title = `${Math.round(p[2])}m`; if (f < 1) anim = requestAnimationFrame(step); };
  anim = requestAnimationFrame(step);
};
S.onChange(draw); draw();

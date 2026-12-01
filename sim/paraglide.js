// 패러글라이딩 활공 범위(이해용): 이륙장 높이에서 글라이더 활공비와 바람으로 "어디까지 갈 수 있나".
// 단순 모형: 열기류 없이 그대로 미끄러져 내려간다. 대기 속도(트림) 일정, 침하 = 대기 속도 / 활공비.
import { spec } from '../js/gear.js';
import { shell, place, dn, initMap, offset, windVec } from './common.js';
const g = spec('paraglide', 'wing', 'glide');
const S = await shell({
  title: '패러글라이딩 활공 범위',
  conds: [
    { id: 'w', label: '비행 고도 바람', min: 0, max: 20, step: 0.5, unit: 'm/s', def: 4, from: (v, i) => ((v.wind850?.[i] ?? v.wind[i]) + v.wind[i]) / 2 },
    { id: 'dir', label: '바람이 오는 방향', min: 0, max: 355, step: 5, def: 270, fmt: d => `${dn(d)} ${d}°`, from: (v, i) => v.windDir[i] },
    { id: 'drop', label: '이륙장과 착륙 지면 높이 차', min: 100, max: 1500, step: 50, unit: 'm', def: 600 },
    { id: 'glide', label: '활공비', min: 5, max: 12, step: 0.5, unit: '', def: g?.value || 8.5, fmt: x => `1:${x}` },
    { id: 'vair', label: '대기 속도(트림)', min: 25, max: 50, step: 1, unit: 'km/h', def: 37 },
  ],
  hud: [{ id: 'down', label: '바람 아래로', unit: 'km' }, { id: 'up', label: '바람 위로', unit: 'km' }, { id: 'time', label: '비행 시간', unit: '분' }],
  note: '열기류·지형 상승을 넣지 않은 "그냥 미끄러져 내려갈 때"의 범위입니다. 실제 비행은 강사·이륙장 규칙과 현장 바람을 따르십시오.',
  credit: '지도 OpenFreeMap © OpenMapTiles © OpenStreetMap · 지형 Mapzen',
});
const map = await initMap(document.getElementById('stage'), { center: [place.lon, place.lat], zoom: 11.6, pitch: 55, terrain: true });
map.addSource('reach', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
map.addLayer({ id: 'reach-f', type: 'fill', source: 'reach', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': '#35d0c4', 'fill-opacity': 0.14 } });
map.addLayer({ id: 'reach-l', type: 'line', source: 'reach', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'line-color': '#35d0c4', 'line-width': 2.5 } });
map.addLayer({ id: 'reach-p', type: 'circle', source: 'reach', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 7, 'circle-color': '#ffc94d', 'circle-stroke-width': 2, 'circle-stroke-color': '#05090d' } });
map.addLayer({ id: 'reach-w', type: 'line', source: 'reach', filter: ['==', ['geometry-type'], 'LineString'], paint: { 'line-color': '#ffc94d', 'line-width': 2, 'line-dasharray': [2, 1] } });
const glider = new maplibregl.Marker({ element: Object.assign(document.createElement('div'), { className: 'sd-jumper', innerHTML: '<i class="ph ph-wind"></i>' }) });
let R;
function compute(V) {
  const va = V.vair / 3.6, sink = va / V.glide, tSec = V.drop / sink, w = windVec(V.w, V.dir);
  const ring = []; let down = 0, up = Infinity;
  for (let k = 0; k <= 72; k++) {
    const a = (k / 72) * 2 * Math.PI, ge = va * Math.sin(a) + w.e, gn = va * Math.cos(a) + w.n;
    const e = ge * tSec, n = gn * tSec; ring.push(offset(place.lat, place.lon, e, n));
    const along = (e * w.e + n * w.n) / Math.max(0.01, V.w); down = Math.max(down, along); up = Math.min(up, along);
  }
  return { ring, tSec, down, up, back: V.w >= va, w };
}
function draw() {
  const V = S.V; R = compute(V);
  const wEnd = offset(place.lat, place.lon, R.w.e * 600, R.w.n * 600);
  map.getSource('reach').setData({ type: 'FeatureCollection', features: [
    { type: 'Feature', geometry: { type: 'Polygon', coordinates: [R.ring] } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [place.lon, place.lat] } },
    { type: 'Feature', geometry: { type: 'LineString', coordinates: [[place.lon, place.lat], wEnd] } }] });
  S.hud('down', (R.down / 1000).toFixed(1)); S.hud('up', R.up >= 0 ? '못 감' : (-R.up / 1000).toFixed(1)); S.hud('time', (R.tSec / 60).toFixed(1));
  document.getElementById('leg').innerHTML = `이륙장(노랑)에서 높이 차 ${V.drop}m를 활공비 1:${V.glide}로 내려가면 약 ${(R.tSec / 60).toFixed(1)}분 납니다. 청록 범위 안이 갈 수 있는 곳이고, 바람(${dn(V.dir)}쪽에서 ${V.w}m/s) 때문에 바람 아래쪽으로 길게 늘어납니다.`;
  S.warn(R.back ? `바람(${V.w}m/s)이 대기 속도(${(V.vair / 3.6).toFixed(1)}m/s)보다 세서 바람 위쪽으로는 전혀 나아가지 못하고 뒤로 밀립니다. 비행하지 않는 조건입니다.` : V.w > (V.vair / 3.6) * 0.6 ? '바람이 대기 속도에 가까워 바람 위쪽으로는 거의 나아가지 못합니다.' : '');
  const b = new maplibregl.LngLatBounds(); R.ring.forEach(c => b.extend(c)); map.fitBounds(b, { padding: { top: 140, bottom: 170, left: 30, right: 30 }, maxZoom: 13.5, duration: 800, pitch: 55 });
}
let anim = 0;
document.getElementById('play').onclick = () => {
  cancelAnimationFrame(anim); const V = S.V, va = V.vair / 3.6, t0 = performance.now(), dur = 8000;
  // 바람 아래쪽으로 가장 멀리 가는 방향
  const step = now => { const f = Math.min(1, (now - t0) / dur), t = f * R.tSec, a = windVec(va, V.dir);
    const e = (a.e + R.w.e) * t, n = (a.n + R.w.n) * t; glider.setLngLat(offset(place.lat, place.lon, e, n)).addTo(map); if (f < 1) anim = requestAnimationFrame(step); };
  anim = requestAnimationFrame(step);
};
S.onChange(draw); draw();

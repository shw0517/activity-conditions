// 시안: 지구본에서 장소를 고르고(찍기·지명·주소·좌표) → 확대 전환 → 판정 시트.
// 판정은 앱과 같은 엔진·자료로 계산한다. 이 파일은 시안이라 앱 화면 코드(app.js)를 건드리지 않는다.
import { ACTIVITIES, activityById } from '../js/activities/index.js';
import { PLACES as BASE } from '../js/places.js';
import { fetchConditions } from '../js/sources/openmeteo.js';
import { derive, buildDays, bestWindow, local, hhmm, agreement, LEVELS } from '../js/engine/engine.js';
import { skillInfo } from '../js/engine/skill.js';

const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ico = n => `<i class="ph ph-${n}"></i>`;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SKIN = {
  instrument: { style: 'https://tiles.openfreemap.org/styles/dark', sky: ['#05090d', '#2a6f8f'], dot: '#35d0c4' },
  field: { style: 'https://tiles.openfreemap.org/styles/positron', sky: ['#dfe7ea', '#ffffff'], dot: '#ff4d1a' },
  editorial: { style: 'https://tiles.openfreemap.org/styles/dark', sky: ['#0b0f16', '#c9a46b'], dot: '#ffd166' },
};
const SHOW = ['diving', 'scuba', 'astrophoto', 'surf', 'drone', 'camping', 'hike', 'fishing', 'paraglide', 'skydive', 'aviation'];
let skin = 'instrument', act = activityById('diving'), places = [], chosen = null, spinning = !reduce, idleTimer;

// ---------- 장소 목록(앱과 같은 자료) ----------
async function loadPlaces() {
  const [spots, sw] = await Promise.all([fetch('../data/spots.json').then(r => r.json()).catch(() => []), fetch('../data/seaward.json').then(r => r.json()).catch(() => ({}))]);
  places = [...BASE.filter(p => p.id !== 'jeju-hwasun'), ...spots.filter(x => !x.hidden).map(x => ({ id: x.id, name: x.name, region: x.region, area: x.area, lat: x.lat, lon: x.lon, sea: !!x.sea, acts: x.acts, aliases: x.aliases }))];
  for (const p of places) if (sw[p.id] != null) p.seaward = sw[p.id];
  // 기본 장소와 1km 안에 겹치는 추천 장소는 빼고(앱과 같은 규칙), 지도 출처는 접어 둔다
  const base = places.slice(0, BASE.length - 1);
  places = places.filter((x, k) => k < base.length || !base.some(p => Math.abs(p.lat - x.lat) < 0.01 && Math.abs(p.lon - x.lon) < 0.012));
}
const fitsAct = p => (act.matchActs || [act.id]).some(a => (p.acts || []).includes(a));
const km = (a, b) => { const R = 6371, r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lon - a.lon) * r; const h = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };

// ---------- 지구본 ----------
const map = new maplibregl.Map({ container: 'globe', style: SKIN[skin].style, center: [127.5, 24], zoom: 1.55, attributionControl: { compact: true }, maxPitch: 70 });
const wide = () => innerWidth >= 760, homePad = () => (wide() ? { left: Math.min(620, innerWidth * 0.45), top: 0, right: 0, bottom: 0 } : { left: 0, top: 120, right: 0, bottom: 140 });
const easeIO = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function dress() {
  try { map.setProjection({ type: 'globe' }); } catch { /* 평면 */ }
  const [sky, hz] = SKIN[skin].sky;
  try { map.setSky({ 'sky-color': sky, 'horizon-color': hz, 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0] }); } catch { /* */ }
  for (const l of map.getStyle().layers) {
    if (l.type === 'symbol' && /name/.test(JSON.stringify(l.layout?.['text-field'] || '')) && !/housenumber|ref/.test(l.id)) try { map.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', 'name:ko'], ['get', 'name']]); } catch { /* */ }
    if (skin !== 'field' && l.type === 'fill' && /water|ocean/.test(l.id)) try { map.setPaintProperty(l.id, 'fill-color', skin === 'editorial' ? '#101a28' : '#0c1a24'); } catch { /* */ }
  }
  if (!map.getSource('spots')) map.addSource('spots', { type: 'geojson', data: spotsGeo() });
  map.addLayer({ id: 'spots-glow', type: 'circle', source: 'spots', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 5, 8, 14], 'circle-color': SKIN[skin].dot, 'circle-opacity': 0.18, 'circle-blur': 0.6 } });
  map.addLayer({ id: 'spots', type: 'circle', source: 'spots', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 2.2, 8, 6], 'circle-color': SKIN[skin].dot, 'circle-stroke-width': 1, 'circle-stroke-color': skin === 'field' ? '#fff' : '#000' } });
}
const spotsGeo = () => ({ type: 'FeatureCollection', features: places.filter(fitsAct).map(p => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [p.lon, p.lat] }, properties: { id: p.id } })) });
map.on('style.load', dress);
map.setPadding(homePad());
addEventListener('resize', () => { if (app.dataset.state === 'globe') map.setPadding(homePad()); });
map.getContainer().addEventListener('click', e => { const b = e.target.closest('.maplibregl-ctrl-attrib-button'); if (b) b.closest('.maplibregl-ctrl-attrib')?.classList.toggle('user-open'); });
function spin() {
  if (!spinning || map.isMoving() || app.dataset.state !== 'globe') return;
  const c = map.getCenter(); c.lng -= 5;
  map.easeTo({ center: c, duration: 1000, easing: t => t });
}
map.on('moveend', spin);
const pauseSpin = () => { spinning = false; clearTimeout(idleTimer); idleTimer = setTimeout(() => { if (app.dataset.state === 'globe' && !reduce) { spinning = true; spin(); } }, 5000); };
['mousedown', 'touchstart', 'wheel'].forEach(ev => map.getCanvas().addEventListener(ev, pauseSpin, { passive: true }));
map.on('click', 'spots', e => { e.preventDefault(); const p = places.find(x => x.id === e.features[0].properties.id); if (p) go(p); });
map.on('click', e => { if (e.defaultPrevented || app.dataset.state === 'place') return; go({ lat: e.lngLat.lat, lon: e.lngLat.lng }); });
map.on('mouseenter', 'spots', () => (map.getCanvas().style.cursor = 'pointer'));
map.on('mouseleave', 'spots', () => (map.getCanvas().style.cursor = ''));

// ---------- 종목 ----------
function drawActs() {
  $('.acts').innerHTML = SHOW.map(id => activityById(id)).filter(Boolean).map(a => `<button data-act="${a.id}" class="${a.id === act.id ? 'on' : ''}">${ico(a.icon)}${esc(a.short)}</button>`).join('');
  $('.acts').querySelectorAll('[data-act]').forEach(b => b.onclick = () => { act = activityById(b.dataset.act); drawActs(); map.getSource('spots')?.setData(spotsGeo()); setCover(); if (chosen) show(chosen); });
}
const setCover = () => document.documentElement.style.setProperty('--cover', `url('../img/covers/${act.id}.jpg')`);

// ---------- 찾기: 등록 장소 → 지명(GeoNames) → 엔터 시 주소(OSM) → 좌표 ----------
const q = $('#q'), res = $('#res');
let tq;
const coordOf = s => { const m = s.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/); return m && Math.abs(+m[1]) <= 90 && Math.abs(+m[2]) <= 180 ? { lat: +m[1], lon: +m[2] } : null; };
const hay = x => [x.name, x.area, x.region, ...(x.aliases || [])].join(' ').toLowerCase();
function list(items, note = '') {
  res.hidden = false;
  res.innerHTML = (items.length ? items.map((it, k) => `<li><button type="button" data-k="${k}">${ico(it.kind === 'spot' ? 'star-four' : it.kind === 'coord' ? 'crosshair' : it.kind === 'addr' ? 'house-line' : 'map-pin')}<span><b>${esc(it.name)}</b><small>${esc(it.sub)}</small></span><em>${it.kind === 'spot' ? '등록 장소' : it.kind === 'addr' ? '주소' : it.kind === 'coord' ? '좌표' : '지명'}</em></button></li>`).join('') : '<li class="none">찾지 못했습니다. 엔터를 누르면 주소로도 찾아봅니다.</li>') + (note ? `<li class="note">${note}</li>` : '');
  res.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const it = items[+b.dataset.k]; res.hidden = true; q.blur(); go(it.place || { lat: it.lat, lon: it.lon, name: it.name, area: it.sub }); });
}
async function names(s) {
  // Photon(OpenStreetMap 기반)은 입력 중 검색을 허용한다(과하지 않게). 한국 지명·섬·해변도 잘 찾는다.
  const c = map.getCenter();
  const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(s)}&limit=8&lat=${c.lat.toFixed(2)}&lon=${c.lng.toFixed(2)}`).then(r => r.json()).catch(() => ({}));
  const PLACE = /^(county|city|town|village|hamlet|suburb|island|islet|archipelago|beach|bay|cape|peak|mountain|volcano|reef|strait|state|region|province|district|locality|neighbourhood|nature_reserve|national_park|coastline|water|lake|aerodrome)$/;
  const seen = new Set();
  return (r.features || []).map(f => ({ f, P: f.properties })).filter(({ P }) => P.name && !seen.has(P.name + P.state) && seen.add(P.name + P.state))
    .sort((a, b) => PLACE.test(b.P.osm_value) - PLACE.test(a.P.osm_value)).slice(0, 6)
    .map(({ f, P }) => ({ kind: 'name', name: P.name, sub: [P.county, P.state, P.country].filter(Boolean).join(' · '), lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0] }));
}
q.oninput = () => {
  clearTimeout(tq); const s = q.value.trim(); if (!s) { res.hidden = true; return; }
  const c = coordOf(s); if (c) return list([{ kind: 'coord', name: `${c.lat}, ${c.lon}`, sub: '이 좌표로 이동', ...c }]);
  const local_ = places.filter(p => fitsAct(p) && hay(p).includes(s.toLowerCase())).slice(0, 4).map(p => ({ kind: 'spot', name: p.name, sub: [p.area, p.region].filter(Boolean).join(' · '), place: p }));
  list(local_, '지명 찾는 중…');
  tq = setTimeout(async () => { const n = await names(s); if (q.value.trim() === s) list([...local_, ...n], '지명 © OpenStreetMap (Photon)'); }, 280);
};
$('.search').onsubmit = async e => {
  e.preventDefault(); const s = q.value.trim(); if (!s) return;
  const c = coordOf(s); if (c) { res.hidden = true; return go(c); }
  list([], '주소 찾는 중… (OpenStreetMap)');
  // OSM 주소 검색은 글자 칠 때마다 부르면 안 된다(이용 정책). 엔터 때 한 번만.
  const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=ko&q=${encodeURIComponent(s)}`).then(r => r.json()).catch(() => []);
  const n = await names(s);
  list([...r.map(x => ({ kind: 'addr', name: x.display_name.split(',')[0], sub: x.display_name.split(',').slice(1, 4).join(',').trim(), lat: +x.lat, lon: +x.lon })), ...n], '주소·지명 © OpenStreetMap');
};
document.addEventListener('click', e => { if (!e.target.closest('.search')) res.hidden = true; });

// ---------- 고르기 → 확대 전환 → 시트 ----------
let marker;
function pin(p) {
  if (!marker) { const el = document.createElement('div'); el.className = 'pin'; el.innerHTML = '<i></i><i></i><b></b>'; marker = new maplibregl.Marker({ element: el }); }
  marker.setLngLat([p.lon, p.lat]).addTo(map);
}
async function go(p0) {
  // 등록 장소 3km 안이면 그 장소로(이름·규정·해안 방향이 있다)
  let p = p0.id ? p0 : places.filter(x => fitsAct(x) && km(x, p0) < 3).sort((a, b) => km(a, p0) - km(b, p0))[0] || { id: `pt:${p0.lat.toFixed(4)},${p0.lon.toFixed(4)}`, lat: p0.lat, lon: p0.lon, name: p0.name || '고른 지점', area: p0.area || `${p0.lat.toFixed(3)}, ${p0.lon.toFixed(3)}`, custom: true };
  chosen = p; spinning = false; clearTimeout(idleTimer);
  app.dataset.state = 'flying'; pin(p);
  const job = judge(p);
  if (reduce) map.jumpTo({ center: [p.lon, p.lat], zoom: 10 });
  else map.flyTo({ center: [p.lon, p.lat], zoom: p.custom ? 9.5 : 11, pitch: 52, bearing: -18, duration: 2600, curve: 1.7, easing: easeIO, padding: wide() ? { left: 440, top: 0, right: 0, bottom: 0 } : { left: 0, top: 0, right: 0, bottom: innerHeight * 0.42 } });
  $('#sheet').innerHTML = skeleton(p);
  await Promise.all([new Promise(r => (reduce ? r() : map.once('moveend', r))), job.catch(() => null)]);
  if (chosen !== p) return;
  app.dataset.state = 'place';
  render(p, await job.catch(e => ({ err: e.message })));
}
function back() {
  chosen = null; app.dataset.state = 'globe'; marker?.remove();
  const c = map.getCenter();
  if (reduce) map.jumpTo({ center: [c.lng, 20], zoom: 1.55, pitch: 0, bearing: 0, padding: homePad() });
  else map.flyTo({ center: [c.lng, Math.max(-30, Math.min(30, c.lat))], zoom: 1.55, pitch: 0, bearing: 0, duration: 2200, easing: easeIO, padding: homePad() });
  map.once('moveend', () => { spinning = !reduce; spin(); });
}
const show = p => go(p);

async function judge(p) {
  const data = derive(await fetchConditions(p));
  if (act.needsSea && !data.sea) return { noSea: true, data };
  const pl = { ...p, sea: data.sea }, days = buildDays(act, data, pl);
  const day = days.find(d => d.hours.some(h => h.ms + 3600e3 > Date.now())) || days[0];
  const ahead = day.hours.filter(h => h.ms + 3600e3 > Date.now()), h = ahead[0] || day.hours[0];
  return { data, days, day, h, best: ahead.length ? bestWindow(ahead) : day.best };
}

// ---------- 시트(3층: 결론 한 줄 → 관문 막대 → 7일) ----------
const fmt = x => (x == null ? '-' : Math.abs(x) >= 10 ? Math.round(x) : Math.round(x * 10) / 10);
const fmtIt = it => (it.num == null ? it.value : `${it.lim && it.num < 10 && it.lim.some(l => Math.abs(l - Math.round(it.num * 10) / 10) < 1e-9 && Math.abs(l - it.num) > 1e-9) ? it.num.toFixed(2) : fmt(it.num)}${it.unit || ''}`);
function keyItem(h) {
  if (h.blockedAt >= 0) return h.gates[h.blockedAt].items.find(x => x.level >= 3);
  const all = h.gates.flatMap(g => g.items), top = Math.max(...all.map(x => x.level));
  return all.filter(x => x.level === top).sort((a, b) => !!b.lim - !!a.lim)[0];
}
function limText(it) {
  if (!it?.lim || it.num == null) return ['좋음', '보통', '주의', '나쁨'][it?.level ?? 0];
  const [x, y, z] = it.lim, u = it.unit || '', sk = skillInfo(act.id).name;
  return it.num <= x ? `${sk} 기준 ${x}${u}까지 좋음` : it.num <= y ? `${sk} 기준 ${x}${u} 넘음` : it.num <= z ? `${sk} 기준 ${y}${u} 넘음` : `${sk} 기준 ${z}${u} 넘음`;
}
function gauge(it) {
  if (!it?.lim || it.num == null) return '<span class="gauge none"></span>';
  const [x, y, z] = it.lim, max = Math.max(z * 1.35, it.num * 1.05), pc = v => Math.max(0, Math.min(100, (v / max) * 100));
  return `<span class="gauge" style="--x:${pc(x)}%;--y:${pc(y)}%;--z:${pc(z)}%;--v:${pc(it.num)}%"><i></i><em></em></span>`;
}
const head = p => `<div class="sh-head"><div><p class="eyebrow"><span>02</span> ${esc(act.name)} · ${p.lat.toFixed(3)}°, ${p.lon.toFixed(3)}°</p><h2>${esc(p.name)}</h2><p class="sub">${esc([p.area, p.region].filter(Boolean).join(' · '))}</p></div><button class="close" aria-label="지구본으로 돌아가기">${ico('globe-hemisphere-east')}</button></div>`;
const skeleton = p => `${head(p)}<div class="sk"><span></span><span></span><span></span></div>`;
function render(p, r) {
  const box = $('#sheet');
  if (r.err) { box.innerHTML = `${head(p)}<p class="msg">자료를 받지 못했습니다. ${esc(r.err)}</p>`; return wire(); }
  if (r.noSea) { box.innerHTML = `${head(p)}<p class="msg">${ico('waves')} 이 지점은 바다 자료가 없는 육지입니다. ${esc(act.short)}는 해안이나 바다 위를 눌러 주십시오.</p>`; return wire(); }
  const { h, days, day, data, best } = r, L = local(h.ms, data.offset), k = keyItem(h), ag = agreement(data, h.i, ['astrophoto', 'skydive', 'aviation', 'paraglide', 'camping'].includes(act.id));
  const gates = h.gates.map((g, n) => { const skip = h.blockedAt >= 0 && n > h.blockedAt; const w = g.items.length ? g.items.reduce((a, b) => (b.level > a.level || (b.level === a.level && b.lim && !a.lim) ? b : a)) : null;
    return `<li data-lv="${skip ? '' : g.level}"><span class="gn">${String(n + 1).padStart(2, '0')} ${esc(g.name)}</span><span class="gv">${w ? `${esc(w.label)} <b>${esc(fmtIt(w))}</b>` : '-'}</span><span class="gs">${skip ? '참고' : ['통과', '참고', '주의', '막힘'][g.level]}</span>${w && !skip ? gauge(w) : ''}</li>`; }).join('');
  box.innerHTML = `${head(p)}
    <div class="verdict" data-lv="${h.level}"><span class="vw">${esc(act.verdicts[h.level])}</span><span class="vt">${L.m}/${L.d} ${String(L.h).padStart(2, '0')}:00 기준</span></div>
    ${k ? `<p class="key">${esc(k.label)} <b>${esc(fmtIt(k))}</b> <span>· ${esc(limText(k))}</span></p>` : ''}
    <ul class="gates">${gates}</ul>
    <p class="best">${best.level >= 3 ? '오늘은 계속 좋지 않습니다.' : `오늘 최적 <b>${hhmm(best.from, data.offset)}–${hhmm(best.to, data.offset)}</b> · ${esc(act.verdicts[best.level])}`}</p>
    <div class="days">${days.slice(0, 7).map((d, n) => `<span data-lv="${d.best.level}" class="${n >= 3 ? 'far' : ''}"><small>${n === 0 ? '오늘' : `${d.label.m}/${d.label.d}`}</small><i></i><b>${esc(act.verdicts[d.best.level].split(' ')[1])}</b></span>`).join('')}</div>
    ${ag ? `<p class="trust" data-lv="${ag.level}">${ico(ag.level ? 'git-fork' : 'check-circle')} ${esc(ag.word)} <small>${esc(ag.names)} · ${esc(ag.text)}</small></p>` : ''}
    <a class="cta" href="../#/detail/${encodeURIComponent(p.id)}/${act.id}">시간별 판정·근거·비교표 전체 ${ico('arrow-right')}</a>`;
  wire();
}
function wire() {
  const box = $('#sheet'); box.classList.remove('in');
  box.querySelector('.close').onclick = back;
  requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('in')));
}
$('.grip').onclick = () => app.classList.toggle('tall');

// ---------- 시안 분위기 ----------
document.querySelectorAll('[data-skin]').forEach(b => b.onclick = () => {
  skin = b.dataset.skin; app.dataset.skin = skin;
  document.querySelectorAll('.skins [data-skin]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
  for (const id of ['spots', 'spots-glow']) if (map.getLayer(id)) map.removeLayer(id);
  if (map.getSource('spots')) map.removeSource('spots');
  map.setStyle(SKIN[skin].style);
  document.querySelector('meta[name=theme-color]').content = skin === 'field' ? '#e9eeec' : '#070b0f';
});

await loadPlaces();
drawActs(); setCover();
map.on('load', () => { map.getSource('spots')?.setData(spotsGeo()); document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'); spin(); });

// 지도: MapLibre GL JS 5(BSD-3, 지구 3D·지형 3D) + OpenFreeMap 타일(상업 허용, 키 없음)
// + NASA GIBS 위성·야간광(CC0) + 구름 위성(히마와리·GOES) + AWS Terrain Tiles 지형.
// 근거: reports/ 의 지도·위성·사진, 3D 하늘·지형, 별자리·구름위성·태풍 약관 (2026-12-01).
// 바탕 지도는 지도마다 따로 고른다(라이트 / 다크 / 위성). 앱 화면 모드와 별개다.
import { loadSS } from '../engine/shut.js?v=20261231143923';
import { isIndoor, wantsSea } from './world_judge.js?v=20261231143923';
import { koName } from './pname.js?v=20261231143923';
import { oldPlace } from '../places.js?v=20261231143923';
import { focusOf } from './focus.js?v=20261231143923';
import * as TR from './trips.js?v=20261231143923';
import { wireMapI18n } from './map_i18n.js?v=20261231143923';
import { actsButton, wireActs, mapFilter, zoneFilter, noneOn, rowOk, filtering, easyOf, setScope } from './world_acts.js?v=20261231143923';
import { SUB_ACT } from '../activities/scenic.js?v=20261231143923';
import { polite } from '../engine/polite.js?v=20261231143923';
import { zoneStory, zoneCities, placePrac } from '../engine/wpack.js?v=20261231143923';
import { useTiles } from '../engine/gtiles.js?v=20261231143923';
import { worldSrcPills, worldSrcKinds } from './pointmeta.js?v=20261231143923';
// 12-22 3판 '아는 이름'(산둥성 → 칭다오): 지역 목록 머리는 아는 도시 이름, 원래 이름은 밑에 작게(data/known_names.json)
let KNOWN = {}; fetch('/data/known_names.json').then(r => (r.ok ? r.json() : {})).then(j => { KNOWN = j || {}; }).catch(() => {});
const ML = 'https://unpkg.com/maplibre-gl@5.24.1/dist/maplibre-gl';
const STYLES = { light: 'https://tiles.openfreemap.org/styles/liberty', dark: 'https://tiles.openfreemap.org/styles/dark' };
const GIBS = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best';
const LAYERS = {
  sat: { tiles: [`${GIBS}/BlueMarble_NextGeneration/default/2004-08-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg`], maxzoom: 8, attribution: 'NASA GIBS Blue Marble' },
  lights: { tiles: [`${GIBS}/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png`], maxzoom: 8, attribution: 'NASA GIBS Black Marble' },
};
const CLOUD_IDS = ['Himawari_AHI_Band13_Clean_Infrared', 'GOES-East_ABI_Band13_Clean_Infrared', 'GOES-West_ABI_Band13_Clean_Infrared'];
const cloudTiles = (id, t) => [`${GIBS}/${id}/default/${t}/GoogleMapsCompatible_Level6/{z}/{y}/{x}.png`];
const iso10 = ms => new Date(Math.floor(ms / 600e3) * 600e3).toISOString().slice(0, 17) + '00Z';
const DEM = {
  type: 'raster-dem', encoding: 'terrarium', tileSize: 256, maxzoom: 15,
  tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
  attribution: '지형: Mapzen Terrain Tiles (SRTM, GMTED2010, ETOPO1 외), 항해용 아님',
};

// 가장 최근에 올라온 위성 시각(미래 시각은 404라서 10분씩 거슬러 간다)
export async function latestCloudTime() {
  let t = Date.now() - 20 * 60e3;
  for (let k = 0; k < 12; k++, t -= 600e3) {
    const r = await fetch(cloudTiles(CLOUD_IDS[0], iso10(t))[0].replace('{z}/{y}/{x}', '0/0/0')).catch(() => null);
    if (r?.ok) return Math.floor(t / 600e3) * 600e3;
  }
  return Math.floor((Date.now() - 60 * 60e3) / 600e3) * 600e3;
}
// 지금 활동 중인 열대저기압: GDACS(EC JRC). 상업 이용 문장이 없어 시험용.
async function storms() {
  const r = await fetch('https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?eventlist=TC');
  if (!r.ok) return [];
  const j = await r.json();
  return (j.features || []).filter(f => f.properties?.iscurrent === true || f.properties?.iscurrent === 'true')
    .map(f => ({ type: 'Feature', geometry: f.geometry, properties: { name: f.properties.name || (window.__tr || (x => x))('열대저기압') } }));
}

let loading;
const mlWorkers = () => { try { const n = Math.min(4, Math.max(2, Math.floor((navigator.hardwareConcurrency || 4) / 2))); if (maplibregl.getWorkerCount?.() < n) maplibregl.setWorkerCount(n); } catch { /* 기본값 */ } };   // 12-21 저녁: 지도 계산 일꾼이 1개라 3MB 나라 테두리 계산 뒤에 바탕 지도 타일이 줄 서서 지구본이 8초 비었음 → 2~4개
function loadLib() {
  if (window.maplibregl) return Promise.resolve();
  if (loading) return loading;
  loading = new Promise((ok, fail) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = `${ML}.css`; document.head.appendChild(css);
    const s = document.createElement('script'); s.src = `${ML}.js`; s.onload = () => { mlWorkers(); ok(); }; s.onerror = () => fail(new Error('지도 라이브러리를 불러오지 못했습니다.'));
    document.head.appendChild(s);
  });
  return loading;
}

function dest(lat, lon, az, km) {
  const R = 6371, d = km / R, b = az * Math.PI / 180, p1 = lat * Math.PI / 180, l1 = lon * Math.PI / 180;
  const p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(b));
  const l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2));
  return [l2 * 180 / Math.PI, p2 * 180 / Math.PI];
}

// 다크 바탕: 우주·바다·땅이 전부 검게 뭉치지 않도록 바다를 청회색, 땅을 회색으로 띄우고 대기 테두리를 준다
function tuneDark(map) {
  for (const l of map.getStyle().layers) {
    try {
      if (l.type === 'background') map.setPaintProperty(l.id, 'background-color', '#1c1c1c');
      if (l.type === 'fill' && /water|ocean/.test(l.id)) map.setPaintProperty(l.id, 'fill-color', '#0f1113');
    } catch { /* 스타일마다 이름이 달라도 넘어간다 */ }
  }
}
function setSky(map, base) {
  try {
    map.setSky(base === 'light'
      ? { 'sky-color': '#cfe3ff', 'horizon-color': '#ffffff', 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0] }
      : { 'sky-color': '#0b0b0b', 'horizon-color': '#4a4f53', 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0] });
  } catch { /* 대기 효과를 못 쓰는 브라우저 */ }
}

// 바탕 지도 글자: 한국어 이름(name:ko)이 먼저. 없으면 한국 안에서는 현지 이름(한글), 한국 밖에서는 영어 이름
// (현지 문자—한자·태국어·미얀마어 등—는 읽기 어려우므로). 지도를 옮겨 한국 안팎이 바뀌면 다시 바꾼다.
const inKR = (lng, lat) => lat > 32.8 && lat < 38.9 && lng > 124 && lng < 131.9;
// 다국어(window.__lang): 그 언어 이름(name:en·ja·zh·es)이 먼저, 없으면 영어·라틴 표기
const LBL = { en: 'name:en', ja: 'name:ja', zh: 'name:zh', es: 'name:es' }[window.__lang];
const labelExpr = (kr => LBL ? ['coalesce', ['get', LBL], ['get', 'name:en'], ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']] : kr ? ['coalesce', ['get', 'name:ko'], ['get', 'name']] : ['coalesce', ['get', 'name:ko'], ['get', 'name:en'], ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']]);
// 국경·바다 표기(대표 결정 기본값, 12-20 공사 3단계): 독도는 모든 언어에서 한국 섬 'Dokdo (독도)'(한국어 화면은 '독도'),
// 동해는 한국어 '동해', 다른 언어 'East Sea (Sea of Japan)'. 타일(OSM)의 이름·영어 이름 어느 쪽에 걸려도 바꾼다.
const DOKDO = ['독도', '獨島', '竹島', 'Liancourt Rocks', 'Dokdo', 'Takeshima'];
const EASTSEA = ['동해', '日本海', 'Sea of Japan', 'East Sea', 'Japanese Sea'];
export const fixBorder = (expr) => {
  const ko = !LBL;
  const dok = ko ? '독도' : 'Dokdo (독도)', sea = ko ? '동해' : 'East Sea (Sea of Japan)';
  return ['case',
    ['any', ['in', ['coalesce', ['get', 'name'], ''], ['literal', DOKDO]], ['in', ['coalesce', ['get', 'name:en'], ''], ['literal', DOKDO]]], dok,
    ['any', ['in', ['coalesce', ['get', 'name'], ''], ['literal', EASTSEA]], ['in', ['coalesce', ['get', 'name:en'], ''], ['literal', EASTSEA]]], sea,
    expr];
};
// 지도 점 이름표: '한국어 (원어)' 이름은 한국어만(12-21, 이름 번역 뒤 이름표가 길어져서)
const labName = n => { const a = String(n).split(/\s*[(（]/)[0].trim(); return /[가-힣]/.test(a) ? a : (String(n).split(/\s*[·(（)）]\s*/).find(x => /[가-힣]/.test(x)) || a || n); };
export const KIND_COLOR = { water: '#1670b4', sky: '#9770fd', land: '#a8561b', scene: '#ad4683', sight: '#679a47' };   /* 지도 점 색 1안(12-20 대표 확정, 색맹·대비 검사 통과 — reports/GONOGO 개편 비교 (2026-12-20)/색 고르기판.html) · 옛 가안 기본값) */
function koreanLabels(map) {
  const c = map.getCenter(), kr = inKR(c.lng, c.lat); map.__kr = kr;
  for (const l of map.getStyle().layers) {
    if (l.type !== 'symbol' || !l.layout?.['text-field'] || l.id.startsWith('pl-') || l.id.startsWith('dirs') || l.id.startsWith('storms')) continue;
    const tf = JSON.stringify(l.layout['text-field']);
    if (!/name/.test(tf) || /ref|housenumber/.test(l.id)) continue;
    try { map.setLayoutProperty(l.id, 'text-field', fixBorder(labelExpr(kr))); } catch { /* 그대로 */ }
  }
}
/* 6차: 확대한 곳의 타일이 늦게 오면 빈 바탕만 보이던 것. 0.4초 넘게 못 받으면 지도 위에 '지도 불러오는 중'을 띄우고, 다 받으면 지운다 */
export function tileWait(map, host = map?.getContainer()) {
  if (!map || !host) return;
  let t = 0, el = null;
  const hide = () => { clearTimeout(t); t = 0; el?.remove(); };
  const show = () => {
    if (!el) { el = document.createElement('div'); el.className = 'map-wait'; el.setAttribute('role', 'status'); el.innerHTML = '<i aria-hidden="true"></i><span>지도 불러오는 중</span>'; }
    if (!el.isConnected) host.appendChild(el);
  };
  map.on('dataloading', () => { if (t || el?.isConnected || map.getZoom() < 4) return; t = setTimeout(() => { t = 0; try { if (!map.areTilesLoaded()) show(); } catch { /* */ } }, 400); });
  const check = () => { try { if (map.areTilesLoaded()) hide(); } catch { hide(); } };
  map.on('sourcedata', check); map.on('idle', hide); map.on('remove', hide);
}
// 작은 지도(안전 묶음): 평면, 두 손가락으로만 움직임(화면 스크롤을 뺏지 않게), 글자는 한국어 먼저
export async function mountMini(el, { center, dark, zoom = 10 }) {
  await loadLib();
  wireMapI18n(); const map = new window.maplibregl.Map({ container: el, style: STYLES[dark ? 'dark' : 'light'], center: [center.lon, center.lat], zoom,
    attributionControl: { compact: true }, cooperativeGestures: true, maxPitch: 0, dragRotate: false , locale: Object.fromEntries([['Mobile', '지도는 두 손가락으로 움직입니다'], ['Windows', 'Ctrl을 누른 채 굴리면 커집니다'], ['Mac', '⌘를 누른 채 굴리면 커집니다']].map(([k, v]) => [`CooperativeGesturesHandler.${k}HelpText`, window.__tr?.(v) || v])) });
  el.__map = map; // 디버그용
  tileWait(map, el);
  map.touchZoomRotate.disableRotation();
  map.addControl(new window.maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  // 내 위치: 지금 있는 곳에서 가까운 챔버·응급실을 보려고(12-10)
  map.addControl(new window.maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, fitBoundsOptions: { maxZoom: 12 }, showAccuracyCircle: false }), 'top-right');
  el.addEventListener('click', e => { const b = e.target.closest('.maplibregl-ctrl-attrib'); if (b && !e.target.closest('a')) b.classList.toggle('user-open');   /* 5차 13: 출처 한 줄 글을 누르면 다 펼침(단추 없음) */ });
  await new Promise(r => map.once('load', r));
  if (dark) tuneDark(map);
  koreanLabels(map);
  el.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');
  return map;
}
// 종목 색(점 색). 여러 종목인 장소는 첫 종목 색.
// 종목 색: 11종목이 지도 위에서 서로 헷갈리지 않게 색상환을 고르게 나눴다. 여러 종목이 겹치는 장소는 MULTI_COLOR 하나로.
export const ACT_COLOR = { paraglide: '#ef4444', camping: '#f97316', fishing: '#b45309', drone: '#facc15', surf: '#a3e635', hike: '#22c55e', scuba: '#22d3ee', diving: '#3b82f6', aviation: '#6366f1', astrophoto: '#a78bfa', skydive: '#e879f9' };
export const MULTI_COLOR = '#ffffff';
export async function mountMap(el, { places = [], dark, onPick, onPlace, center, zoom, pickable = true, cluster = false, pixelRatio }) {
  await loadLib();
  let base = dark ? 'dark' : 'light', overlay = '', lightsOn = false, cloudTime = Date.now() - 60 * 60e3;
  let bubbleP = null, lastDirs = null, gridData = { type: 'FeatureCollection', features: [] }, field = null, stormData = { type: 'FeatureCollection', features: [] }, terrainOn = false;
  wireMapI18n(); const map = new window.maplibregl.Map({
    container: el, style: STYLES[base],
    center: center ? [center.lon, center.lat] : [127.5, 34.5], zoom: zoom ?? (center ? 9 : 4.6),
    attributionControl: { compact: true }, maxPitch: 80, ...(pixelRatio ? { pixelRatio } : {}),   /* 6차 perf: 현장 지도는 픽셀 비율 1.5 상한 */
  });
  el.__map = map; // 디버그용
  tileWait(map, el);
  // 출처(i)를 사람이 눌렀을 때만 펼친다(폰). 지도가 바탕을 바꿀 때 저절로 펼치는 것은 CSS 로 막는다
  el.addEventListener('click', e => { const b = e.target.closest('.maplibregl-ctrl-attrib'); if (b && !e.target.closest('a')) b.classList.toggle('user-open');   /* 5차 13: 출처 한 줄 글을 누르면 다 펼침(단추 없음) */ });
  map.addControl(new window.maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
  if (pickable) map.addControl(new window.maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: false } }), 'top-right');

  // 스타일이 (다시) 준비될 때마다 우리 층을 얹는다. 바탕을 바꾸면 스타일이 새로 깔리기 때문이다.
  let readyRes; const ready = new Promise(r => (readyRes = r));
  const setup = () => {
    if (map.getSource('dirs')) return;
    labelOrig.clear();
    try { map.setProjection({ type: 'globe' }); } catch { /* 평면 */ }
    if (base === 'dark') tuneDark(map);
    setSky(map, base);
    el.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');
    // 위성·불빛·구름 사진은 지명 글자 아래에 깐다(광해 지도에서도 나라·지명이 보이게)
    const labelBelow = map.getStyle().layers.find(l => l.type === 'symbol')?.id;
    for (const [id, src] of Object.entries(LAYERS)) {
      map.addSource(id, { type: 'raster', tiles: src.tiles, tileSize: 256, maxzoom: src.maxzoom, attribution: src.attribution });
      map.addLayer({ id, type: 'raster', source: id, layout: { visibility: 'none' }, paint: { 'raster-opacity': id === 'lights' ? 0.92 : 1 } }, labelBelow);
    }
    for (const id of CLOUD_IDS) {
      map.addSource(id, { type: 'raster', tiles: cloudTiles(id, iso10(cloudTime)), tileSize: 256, maxzoom: 6, attribution: 'NASA GIBS, 위성: JMA Himawari / NOAA GOES' });
      map.addLayer({ id, type: 'raster', source: id, layout: { visibility: 'none' }, paint: { 'raster-opacity': 0.75, 'raster-fade-duration': 0 } }, labelBelow);
    }
    map.addSource('field', { type: 'image', url: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', coordinates: [[0, 1], [1, 1], [1, 0], [0, 0]] });
    // 지명 글자는 가리지 않게 첫 글자 층 아래에 깐다
    const firstLabel = map.getStyle().layers.find(l => l.type === 'symbol')?.id;
    map.addLayer({ id: 'field', type: 'raster', source: 'field', layout: { visibility: 'none' }, paint: { 'raster-opacity': 0.6, 'raster-fade-duration': 0, 'raster-resampling': 'linear' } }, firstLabel);
    map.addSource('storms', { type: 'geojson', data: stormData });
    map.addLayer({ id: 'storms', type: 'circle', source: 'storms', layout: { visibility: 'none' }, paint: { 'circle-radius': 9, 'circle-color': '#d93025', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 } });
    map.addLayer({ id: 'storms-label', type: 'symbol', source: 'storms', layout: { visibility: 'none', 'text-field': ['get', 'name'], 'text-size': 12, 'text-offset': [0, 1.4], 'text-font': ['Noto Sans Bold'] },
      paint: { 'text-color': '#d93025', 'text-halo-color': '#ffffff', 'text-halo-width': 2 } });
    map.addSource('dem', DEM);
    map.addSource('dirs', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({ id: 'dirs-line', type: 'line', source: 'dirs', paint: {
      'line-color': ['get', 'color'], 'line-width': ['get', 'width'], 'line-dasharray': ['case', ['get', 'dash'], ['literal', [2, 2]], ['literal', [1, 0]]] } });
    // 손가락으로 누르기 쉽게: 보이지 않는 굵은 선을 깔고 거기서 누르기를 받는다
    map.addLayer({ id: 'dirs-hit', type: 'line', source: 'dirs', filter: ['!=', ['get', 'end'], true], paint: { 'line-color': '#000', 'line-opacity': 0.01, 'line-width': 28 } });
    // 흐름: 선을 따라 움직이는 점과 화살촉(바람·파도는 지점 쪽으로, 해류는 지점에서 바깥으로)
    if (!map.getSource('dirs-flow')) map.addSource('dirs-flow', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({ id: 'dirs-arrow', type: 'line', source: 'dirs-flow', filter: ['==', ['get', 'k'], 'arrow'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': 4 } });
    map.addLayer({ id: 'dirs-dot', type: 'circle', source: 'dirs-flow', filter: ['==', ['get', 'k'], 'dot'], paint: { 'circle-color': ['get', 'color'], 'circle-radius': ['get', 'r'], 'circle-opacity': ['get', 'o'], 'circle-stroke-width': 1, 'circle-stroke-color': base === 'light' ? '#ffffff' : '#141414', 'circle-stroke-opacity': ['get', 'o'] } });
    // 하늘 원(별 사진): 가운데 = 머리 위, 바깥 원 = 지평선. 오늘 밤 은하수 중심·달이 지나가는 길.
    if (!map.getSource('sky')) map.addSource('sky', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    if (!map.getSource('sky-anim')) map.addSource('sky-anim', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({ id: 'sky-ring', type: 'line', source: 'sky', filter: ['==', ['get', 'k'], 'ring'], paint: { 'line-color': ['get', 'color'], 'line-width': ['get', 'w'], 'line-opacity': ['get', 'o'], 'line-dasharray': [2, 3] } });
    map.addLayer({ id: 'sky-path', type: 'line', source: 'sky', filter: ['==', ['get', 'k'], 'path'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': 4, 'line-opacity': 0.85 } });
    map.addLayer({ id: 'sky-hit', type: 'line', source: 'sky', filter: ['==', ['get', 'k'], 'path'], paint: { 'line-color': '#000', 'line-opacity': 0.01, 'line-width': 26 } });
    map.addLayer({ id: 'sky-tick', type: 'circle', source: 'sky', filter: ['==', ['get', 'k'], 'tick'], paint: { 'circle-radius': 3, 'circle-color': ['get', 'color'], 'circle-stroke-width': 1, 'circle-stroke-color': '#141414' } });
    map.addLayer({ id: 'sky-dot', type: 'circle', source: 'sky-anim', paint: { 'circle-radius': 7, 'circle-color': ['get', 'color'], 'circle-blur': 0.2, 'circle-stroke-width': 2, 'circle-stroke-color': '#141414' } });
    map.addLayer({ id: 'sky-now', type: 'circle', source: 'sky', filter: ['==', ['get', 'k'], 'now'], paint: { 'circle-radius': 9, 'circle-color': ['get', 'color'], 'circle-stroke-width': 3, 'circle-stroke-color': '#ffffff' } });
    map.addLayer({ id: 'sky-text', type: 'symbol', source: 'sky', filter: ['has', 'text'], layout: { 'text-field': ['get', 'text'], 'text-size': ['get', 'size'], 'text-font': ['Noto Sans Bold'], 'text-offset': ['get', 'off'], 'text-allow-overlap': true, 'text-ignore-placement': true }, paint: { 'text-color': ['get', 'color'], 'text-halo-color': base === 'light' ? '#ffffff' : '#141414', 'text-halo-width': 2 } });
    if (!map.getSource('field-flow')) map.addSource('field-flow', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({ id: 'field-flow', type: 'line', source: 'field-flow', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 1.6, 'line-opacity': ['get', 'o'] } });
    map.addLayer({ id: 'dirs-label', type: 'symbol', source: 'dirs', filter: ['==', ['get', 'end'], true], layout: {
      'text-field': ['get', 'label'], 'text-size': 13, 'text-font': ['Noto Sans Bold'], 'text-offset': [0, -0.9], 'text-allow-overlap': true },
      paint: { 'text-color': ['get', 'color'], 'text-halo-color': base === 'light' ? '#ffffff' : '#111111', 'text-halo-width': 2 } });
    map.addSource('grid', { type: 'geojson', data: gridData });
    map.addLayer({ id: 'grid-dot', type: 'circle', source: 'grid', paint: {
      'circle-color': ['get', 'color'], 'circle-radius': 7, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 } });
    if (cluster) addPlaceLayers();
    if (cluster && worldOn()) addWorldLayer().catch(e => console.warn('world layer', e));   /* 공사 4단계 미리보기: 새 자료 2,701개 지역 점(대표 결정 전까지 ?world=1 에서만) */
    // 다시 깔린 경우 이전 상태를 되살린다
    applyOverlay(); if (field) placeField(field); if (lastDirs) setDirs(lastDirs.c, lastDirs.dirs); if (skyState) { drawSky(); tickFlow(); }
    if (terrainOn) { terrainOn = false; api.toggleTerrain(true); }
    // 글자 바꾸기는 맨 끝에(바꾸는 순간 styledata 가 다시 불려 setup 이 겹치지 않게, 위에서 우리 층이 이미 있으면 바로 돌아간다)
    koreanLabels(map);
    readyRes();
  };
  map.on('style.load', setup);
  map.on('moveend', () => { const c = map.getCenter(); if (map.isStyleLoaded() && inKR(c.lng, c.lat) !== map.__kr) koreanLabels(map); });
  map.on('styledata', () => { if (map.isStyleLoaded()) setup(); });

  const dirPop = (lngLat, label) => { const d = lastDirs?.dirs.find(x => x.label === label); if (!d) return; new window.maplibregl.Popup({ closeButton: false, maxWidth: '260px' }).setLngLat(lngLat).setHTML(`<b>${d.label}</b><br>${d.info || ''}`).addTo(map); };
  map.on('click', 'dirs-hit', e => { const f = e.features[0]; if (f) dirPop(e.lngLat, f.properties.label); });
  map.on('click', 'dirs-label', e => { const f = e.features[0]; if (f) dirPop(e.lngLat, f.properties.label); });
  for (const id of ['dirs-hit', 'dirs-label']) { map.on('mouseenter', id, () => (map.getCanvas().style.cursor = 'pointer')); map.on('mouseleave', id, () => (map.getCanvas().style.cursor = '')); }
  // 흐름 움직이기(화면에 보일 때만, 움직임 줄이기 설정이면 멈춘 화살표만)
  let flowRaf = 0, flowT0 = performance.now(), flowVisible = true;
  try { new IntersectionObserver(es => { flowVisible = es[0].isIntersecting; if (flowVisible) tickFlow(); }).observe(el); } catch { /* */ }
  function flowFeatures(t) {
    if (!lastDirs) return [];
    const { c, dirs } = lastDirs, out = [];
    for (const d of dirs) {
      if (d.az == null) continue;
      const far = dest(c.lat, c.lon, d.az, d.km || 25), here = [c.lon, c.lat], a = d.inbound ? far : here, b = d.inbound ? here : far;
      const at = f => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      // 화살촉: 흐르는 방향 쪽 70% 지점
      const tip = at(0.72), back = at(0.6), bx = back[0] - tip[0], by = back[1] - tip[1], k = Math.cos(c.lat * Math.PI / 180);
      const rot = (x, y, ang) => { const X = x * k; return [(X * Math.cos(ang) - y * Math.sin(ang)) / k, X * Math.sin(ang) + y * Math.cos(ang)]; };
      const w1 = rot(bx, by, 0.5), w2 = rot(bx, by, -0.5);
      out.push({ type: 'Feature', properties: { k: 'arrow', color: d.color }, geometry: { type: 'LineString', coordinates: [[tip[0] + w1[0], tip[1] + w1[1]], tip, [tip[0] + w2[0], tip[1] + w2[1]]] } });
      const sp = Math.max(0.15, Math.min(1.6, d.speed ?? 0.5)), n = 4;
      for (let j = 0; j < n; j++) {
        const f = ((t * 0.16 * sp) + j / n) % 1;
        out.push({ type: 'Feature', properties: { k: 'dot', color: d.color, r: 3 + (d.width || 3) * 0.5, o: Math.sin(Math.PI * f) * 0.95 }, geometry: { type: 'Point', coordinates: at(f) } });
      }
    }
    return out;
  }
  function tickFlow() {
    cancelAnimationFrame(flowRaf);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = now => {
      if (!map.getSource('dirs-flow') || !el.isConnected) return;
      const tt = still ? 0.3 : (now - flowT0) / 1000, dt = Math.min(0.05, (now - (step.last || now)) / 1000); step.last = now;
      map.getSource('dirs-flow').setData({ type: 'FeatureCollection', features: flowFeatures(tt) });
      map.getSource('sky-anim')?.setData({ type: 'FeatureCollection', features: skyAnim(tt) });
      const ff = still ? [] : fieldFlow(dt); map.getSource('field-flow')?.setData({ type: 'FeatureCollection', features: ff });
      if (!still && flowVisible && (lastDirs || skyState || fp)) flowRaf = requestAnimationFrame(step);
    };
    flowRaf = requestAnimationFrame(step);
  }

  // ----- 장소 점: 묶음(클러스터)으로 그린다. 멀리서 보면 숫자 원, 가까이 가면 종목 색 점과 이름 -----
  let placeList = places, placeFilter = null;
  const gray = p => ['banned', 'closed', 'suspended'].includes(p.status?.type) || p.nogo === true;   // 제한구역(회색): 종목 거르기와 상관없이 목록에 있으면 보인다(12-11)
  const toFeatures = () => ({ type: 'FeatureCollection', features: placeList.filter(p => !placeFilter || gray(p) || (p.acts || []).some(a => placeFilter.includes(a))).map(p => {
    const acts = p.acts || [], main = (placeFilter && acts.find(a => placeFilter.includes(a))) || acts[0];
    return { type: 'Feature', properties: { id: p.id, name: (window.__tr || (x => x))(p.name), color: gray(p) ? '#8a8f98' : ACT_COLOR[main] || '#5f6368' }, geometry: { type: 'Point', coordinates: [p.lon, p.lat] } };
  }) });
  const addWorldLayer = () => addWorldZones(map, base === 'light');
  function addPlaceLayers() {
    if (map.getSource('places')) return;
    map.addSource('places', { type: 'geojson', data: toFeatures(), cluster: true, clusterRadius: 42, clusterMaxZoom: 9 });
    const halo = base === 'light' ? '#ffffff' : '#111418';
    map.addLayer({ id: 'pl-cluster', type: 'circle', source: 'places', filter: ['has', 'point_count'], paint: {
      'circle-color': base === 'light' ? '#ffffff' : '#1f1f1f', 'circle-opacity': 1,   /* 5차 11: 숫자 묶음 = 판 색 원 + 진한 테두리 2 + 글자색 숫자 13 */
      'circle-radius': ['step', ['get', 'point_count'], 17, 10, 19, 30, 21, 100, 23], 'circle-stroke-color': base === 'light' ? '#6b6b6b' : '#949494', 'circle-stroke-width': 2 } });
    map.addLayer({ id: 'pl-count', type: 'symbol', source: 'places', filter: ['has', 'point_count'], layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-size': 13, 'text-font': ['Noto Sans Bold'], 'text-allow-overlap': true },
      paint: { 'text-color': base === 'light' ? '#1f1f1f' : '#e8e8e8' } });
    map.addLayer({ id: 'pl-point', type: 'circle', source: 'places', filter: ['!', ['has', 'point_count']], paint: {
      'circle-color': ['get', 'color'], 'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 6, 10, 9], 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 } });   /* 5차 10: 점 = 종목 색 + 흰 테두리 2 */
    map.addLayer({ id: 'pl-label', type: 'symbol', source: 'places', filter: ['!', ['has', 'point_count']], minzoom: 7, layout: {
      'text-field': ['get', 'name'], 'text-size': 12, 'text-font': ['Noto Sans Regular'], 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-optional': true },
      paint: { 'text-color': base === 'light' ? '#202124' : '#e8eaed', 'text-halo-color': halo, 'text-halo-width': 1.6 } });
  }
  if (cluster) {
    map.on('click', 'pl-cluster', async e => {
      const f = e.features[0]; const z = await map.getSource('places').getClusterExpansionZoom(f.properties.cluster_id);
      quietUntil = Date.now() + 600; map.easeTo({ center: f.geometry.coordinates, zoom: Math.min(z + 0.3, 14) });
    });
    map.on('click', 'pl-point', e => {
      const id = e.features[0].properties.id, p = placeList.find(x => x.id === id); if (!p) return;
      quietUntil = Date.now() + 300; picked?.remove(); (onPlace || onPick)?.({ lat: p.lat, lon: p.lon, place: p });
    });
    for (const l of ['pl-cluster', 'pl-point']) { map.on('mouseenter', l, () => (map.getCanvas().style.cursor = 'pointer')); map.on('mouseleave', l, () => (map.getCanvas().style.cursor = '')); }
  }
  for (const p of (cluster ? [] : places)) {
    const dot = document.createElement('button');
    dot.className = 'pin'; dot.setAttribute('aria-label', p.name); dot.title = p.name;
    dot.addEventListener('click', e => { e.stopPropagation(); picked?.remove(); (onPlace || onPick)?.({ lat: p.lat, lon: p.lon, place: p }); });
    new window.maplibregl.Marker({ element: dot }).setLngLat([p.lon, p.lat]).addTo(map);
  }
  // 내가 고른 지점: 판정 색 점과 헷갈리지 않게 핀 모양
  let picked;
  if (pickable) map.on('click', e => {
    // 추천 장소 점을 누른 경우는 그 점이 처리한다(지도 클릭으로 좌표 핀을 찍지 않는다)
    if (e.originalEvent?.target?.closest?.('.pin')) return;
    if (cluster && map.getLayer('pl-point') && map.queryRenderedFeatures(e.point, { layers: ['pl-point', 'pl-cluster'] }).length) return;
    if (Date.now() < quietUntil) return; // 검색 직후 들어오는 누름은 무시
    // 말풍선이 열려 있으면 이 누름은 '닫기'로만 쓴다(다른 곳으로 이동하지 않는다)
    if (bubbleP && bubbleP.isOpen()) { bubbleP.remove(); return; }
    if (map.getLayer('dirs-hit') && map.queryRenderedFeatures(e.point, { layers: ['dirs-hit', 'dirs-label'] }).length) return;
    const { lat, lng } = e.lngLat;
    if (!picked) { const m = document.createElement('div'); m.className = 'pick-pin'; m.innerHTML = '<i class="ph ph-map-pin"></i>'; picked = new window.maplibregl.Marker({ element: m, anchor: 'bottom' }); }
    picked.setLngLat([lng, lat]).addTo(map);
    onPick?.({ lat, lon: lng, point: e.point });
  });

  function vis(id, on) { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none'); }
  // 폰에서는 바탕을 바꿀 때 저절로 펼쳐지는 출처 상자를 다시 접는다(i 를 누르면 볼 수 있다)
  const foldAttrib = () => { if (innerWidth <= 600) [300, 1200].forEach(t => setTimeout(() => el.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'), t)); };
  const labelOrig = new Map();
  function applyOverlay() {
    foldAttrib();
    vis('sat', overlay === 'sat'); vis('lights', overlay === 'lights' || overlay === 'star' || lightsOn);
    for (const id of CLOUD_IDS) vis(id, overlay === 'clouds' || overlay === 'starfar');
    vis('storms', overlay === 'clouds'); vis('storms-label', overlay === 'clouds');
    vis('field', overlay === 'star' || overlay === 'sea');
    vis('grid-dot', overlay === 'sea');
    // 사진(위성·구름·불빛)을 깔면 지명은 흰 글자 + 어두운 테두리로 바꿔 뭉개지지 않게 한다
    const photo = ['sat', 'clouds', 'starfar', 'lights', 'star'].includes(overlay) || satOn || lightsOn;
    for (const l of map.getStyle().layers) {
      if (l.type !== 'symbol' || !l.layout?.['text-field'] || /^(pl-|dirs|storms)/.test(l.id)) continue;
      if (!labelOrig.has(l.id)) labelOrig.set(l.id, { c: map.getPaintProperty(l.id, 'text-color'), h: map.getPaintProperty(l.id, 'text-halo-color'), w: map.getPaintProperty(l.id, 'text-halo-width') });
      const o = labelOrig.get(l.id);
      try {
        map.setPaintProperty(l.id, 'text-color', photo ? '#f4f8fa' : o.c);
        map.setPaintProperty(l.id, 'text-halo-color', photo ? 'rgba(6,10,14,.85)' : o.h);
        map.setPaintProperty(l.id, 'text-halo-width', photo ? 1.4 : o.w);
      } catch { /* 층마다 다르면 넘어간다 */ }
    }
  }
  function placeField(f) {
    field = f;
    const src = map.getSource('field'); if (!src) return;
    src.updateImage({ url: f.url, coordinates: [[f.w, f.n], [f.e, f.n], [f.e, f.s], [f.w, f.s]] });
  }
  function setDirs(c, dirs) {
    lastDirs = { c, dirs };
    const feats = dirs.filter(d => d.az != null).map(d => {
      const far = dest(c.lat, c.lon, d.az, d.km || 25), here = [c.lon, c.lat];
      return [
        { type: 'Feature', properties: { color: d.color, label: (window.__tr || (x => x))(d.label), info: (window.__tr || (x => x))(d.info || ''), dash: !!d.dash, width: d.width || 3 }, geometry: { type: 'LineString', coordinates: d.inbound ? [far, here] : [here, far] } },
        { type: 'Feature', properties: { color: d.color, label: (window.__tr || (x => x))(d.label), end: true, width: 0, dash: false }, geometry: { type: 'Point', coordinates: far } },
      ];
    }).flat();
    map.getSource('dirs')?.setData({ type: 'FeatureCollection', features: feats });
    tickFlow();
    // 처음 한 번: 선 끝 이름까지 화면 안에 들어오게(위아래 단추 자리를 비운다)
    if (!dirsFitted && feats.length) {
      dirsFitted = true;
      const pts = feats.filter(f => f.geometry.type === 'Point').map(f => f.geometry.coordinates).concat([[c.lon, c.lat]]);
      const b = pts.reduce((m, q) => [Math.min(m[0], q[0]), Math.min(m[1], q[1]), Math.max(m[2], q[0]), Math.max(m[3], q[1])], [Infinity, Infinity, -Infinity, -Infinity]);
      map.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: { top: 70, bottom: 70, left: 40, right: 40 }, maxZoom: 11, duration: 0 });
    }
  }
  // 바다 상태 지도: 너울이 나아가는 쪽으로 흐르는 결(바다 칸에서만). 높을수록 빠르고 길다.
  let fp = null;
  function fieldFlow(dt) {
    const f = field;
    if (!f || f.kind !== 'sea' || overlay !== 'sea' || !f.dirs?.length) { fp = null; return []; }
    const cellOf = (lon, lat) => { const c = Math.floor((lon - f.w) / f.dx), r = Math.floor((f.n - lat) / f.dy); return c < 0 || r < 0 || c >= f.cols || r >= f.rows ? -1 : r * f.cols + c; };
    const spawn = p => { for (let k = 0; k < 12; k++) { const lon = f.w + Math.random() * (f.e - f.w), lat = f.s + Math.random() * (f.n - f.s), i = cellOf(lon, lat); if (i >= 0 && f.vals[i] != null && f.dirs[i] != null) { p.lon = lon; p.lat = lat; p.life = 0.5 + Math.random(); return; } } p.life = 0; };
    if (!fp || fp.f !== f) { fp = { f, P: Array.from({ length: 110 }, () => { const p = {}; spawn(p); p.life *= Math.random(); return p; }) }; }
    const out = [];
    for (const p of fp.P) {
      const i = cellOf(p.lon, p.lat);
      if (p.life <= 0 || i < 0 || f.vals[i] == null) { spawn(p); continue; }
      const h = f.vals[i], to = (f.dirs[i] + 180) * Math.PI / 180, sp = (0.12 + Math.min(3, h) * 0.22) * dt;
      const ex = Math.sin(to), ny = Math.cos(to);
      p.lon += ex * f.dx * sp; p.lat += ny * f.dy * sp; p.life -= dt * 0.5;
      const L = 0.18 + Math.min(3, h) * 0.12;
      out.push({ type: 'Feature', properties: { o: Math.min(1, p.life * 1.5) * 0.6 }, geometry: { type: 'LineString', coordinates: [[p.lon - ex * f.dx * L, p.lat - ny * f.dy * L], [p.lon, p.lat]] } });
    }
    return out;
  }
  let dirsFitted = false, skyState = null, skyFitted = false;
  const skyPt = q => dest(skyState.c.lat, skyState.c.lon, q.az, skyState.R * (1 - Math.max(0, q.alt) / 90));
  function drawSky() {
    if (!skyState || !map.getSource('sky')) return;
    const { c, paths, R } = skyState, F = [], ring = [];
    for (let a = 0; a <= 360; a += 4) ring.push(dest(c.lat, c.lon, a, R));
    F.push({ type: 'Feature', properties: { k: 'ring', color: base === 'light' ? '#33515c' : '#9fc3d1', w: 1.5, o: 0.7 }, geometry: { type: 'LineString', coordinates: ring } });
    const ring2 = []; for (let a = 0; a <= 360; a += 6) ring2.push(dest(c.lat, c.lon, a, R * (1 - 45 / 90)));
    F.push({ type: 'Feature', properties: { k: 'ring', color: base === 'light' ? '#33515c' : '#9fc3d1', w: 1, o: 0.35 }, geometry: { type: 'LineString', coordinates: ring2 } });
    const tc = base === 'light' ? '#33515c' : '#cfe3ea';
    [['북', 0], ['동', 90], ['남', 180], ['서', 270]].forEach(([t, a]) => F.push({ type: 'Feature', properties: { text: (window.__tr || (x => x))(t), color: tc, size: 13, off: [0, 0] }, geometry: { type: 'Point', coordinates: dest(c.lat, c.lon, a, R * 1.08) } }));
    F.push({ type: 'Feature', properties: { text: (window.__tr || (x => x))('지평선'), color: tc, size: 10, off: [0, -0.8] }, geometry: { type: 'Point', coordinates: dest(c.lat, c.lon, 225, R) } });
    F.push({ type: 'Feature', properties: { text: '45°', color: tc, size: 10, off: [0, -0.8] }, geometry: { type: 'Point', coordinates: dest(c.lat, c.lon, 225, R / 2) } });
    for (const P of paths) {
      let seg = [];
      const flush = () => { if (seg.length > 1) F.push({ type: 'Feature', properties: { k: 'path', color: P.color, key: P.key }, geometry: { type: 'LineString', coordinates: seg } }); seg = []; };
      P.pts.forEach(q => { if (q.alt > 0) seg.push(skyPt(q)); else flush(); }); flush();
      P.pts.forEach((q, n) => { if (q.alt > 0 && q.h != null && n % 2 === 0) { F.push({ type: 'Feature', properties: { k: 'tick', color: P.color }, geometry: { type: 'Point', coordinates: skyPt(q) } }); F.push({ type: 'Feature', properties: { text: (window.__tr || (x => x))(`${q.h}시`), color: P.color, size: 11, off: [0, 1.1] }, geometry: { type: 'Point', coordinates: skyPt(q) } }); } });
      if (P.now && P.now.alt > 0) F.push({ type: 'Feature', properties: { text: (window.__tr || (x => x))(P.now.text), color: P.color, size: 12, off: [0, -2.4] }, geometry: { type: 'Point', coordinates: skyPt(P.now) } });
    }
    map.getSource('sky').setData({ type: 'FeatureCollection', features: F });
  }
  function skyAnim(t) {
    if (!skyState) return [];
    return skyState.paths.map(P => {
      const vis = P.pts.filter(q => q.alt > 0); if (vis.length < 2) return null;
      const f = (t * 0.08) % 1, j = f * (vis.length - 1), a = Math.floor(j), b = Math.min(a + 1, vis.length - 1), u = j - a;
      const pa = skyPt(vis[a]), pb = skyPt(vis[b]);
      return { type: 'Feature', properties: { color: P.color }, geometry: { type: 'Point', coordinates: [pa[0] + (pb[0] - pa[0]) * u, pa[1] + (pb[1] - pa[1]) * u] } };
    }).filter(Boolean);
  }
  map.on('click', 'sky-hit', e => { const k = e.features[0]?.properties.key, P = skyState?.paths.find(x => x.key === k); if (P) new window.maplibregl.Popup({ closeButton: false, maxWidth: '270px' }).setLngLat(e.lngLat).setHTML(`<b>${P.label}</b><br>${P.info || ''}`).addTo(map); });

  const api = {
    // 종목 고르기: null 이면 전부. 묶음은 고른 종목 장소만으로 다시 계산된다
    setPlaceFilter(acts) { placeFilter = acts && acts.length ? acts : null; map.getSource('places')?.setData(toFeatures()); },
    setPlaces(list) { placeList = list; map.getSource('places')?.setData(toFeatures()); },
    map, ready,
    get base() { return base; },
    // 바탕 지도: light / dark / sat(위성 사진). 앱 화면 모드와 따로 고른다.
    setBase(b) {
      if (b === 'sat') { satOn = true; ready.then(() => vis('sat', true)); return; }
      satOn = false; ready.then(() => vis('sat', false));
      if (b === base) return;
      base = b; map.setStyle(STYLES[b], { diff: false });
    },
    // 광해(밤 위성 불빛)를 어떤 지도·어떤 덮개 위에든 따로 켜고 끈다. 낚시 섬이 별 보기에도 좋은지 같은 걸 보려고.
    setLights(on) { lightsOn = !!on; ready.then(() => applyOverlay()); },
    get lightsOn() { return lightsOn; },
    setOverlay(o) { overlay = o; ready.then(() => { applyOverlay(); if (satOn) vis('sat', true); fieldFlow(0); tickFlow(); }); },
    setField(f) { ready.then(() => { placeField(f); fp = null; fieldFlow(0); tickFlow(); }); },
    setGrid(features) { gridData = { type: 'FeatureCollection', features }; ready.then(() => map.getSource('grid')?.setData(gridData)); },
    setCloudTime(ms) { cloudTime = ms; ready.then(() => { for (const id of CLOUD_IDS) map.getSource(id)?.setTiles(cloudTiles(id, iso10(ms))); }); },
    async loadStorms() { const f = await storms().catch(() => []); stormData = { type: 'FeatureCollection', features: f }; await ready; map.getSource('storms')?.setData(stormData); return f; },
    toggleTerrain(on = !terrainOn) {
      if (!map.getSource('dem')) return terrainOn;
      terrainOn = on;
      if (on) {
        map.setTerrain({ source: 'dem', exaggeration: 1.5 });
        if (!map.getLayer('hill')) map.addLayer({ id: 'hill', type: 'hillshade', source: 'dem', paint: { 'hillshade-exaggeration': 0.4 } }, 'dirs-line');
        map.easeTo({ pitch: 62, duration: 600 });
      } else {
        map.setTerrain(null); if (map.getLayer('hill')) map.removeLayer('hill');
        map.easeTo({ pitch: 0, duration: 600 });
      }
      return terrainOn;
    },
    setDirections(c, dirs) { lastDirs = { c, dirs }; ready.then(() => setDirs(c, dirs)); },
    // paths: [{ key, label, color, pts: [{ ms, az, alt, h }], now: { az, alt, text } }] · R: 지평선 원 반지름(km)
    setSkyPaths(c, paths, R = 26) { skyState = { c, paths, R }; ready.then(() => { drawSky(); tickFlow(); if (!skyFitted) { skyFitted = true; const n = dest(c.lat, c.lon, 0, R * 1.15), s_ = dest(c.lat, c.lon, 180, R * 1.15), e_ = dest(c.lat, c.lon, 90, R * 1.15), w_ = dest(c.lat, c.lon, 270, R * 1.15); map.fitBounds([[w_[0], s_[1]], [e_[0], n[1]]], { padding: { top: 64, bottom: 64, left: 20, right: 20 }, duration: 0 }); } }); },
    skyLngLat(az, alt) { return skyState && alt > 0 ? skyPt({ az, alt }) : null; },
    focusSky(key) {
      const P = skyState?.paths.find(x => x.key === key); if (!P) return;
      const at = P.now && P.now.alt > 0 ? skyPt(P.now) : (P.pts.find(q => q.alt > 0) ? skyPt(P.pts.find(q => q.alt > 0)) : [skyState.c.lon, skyState.c.lat]);
      new window.maplibregl.Popup({ closeButton: false, maxWidth: '270px' }).setLngLat(at).setHTML(`<b>${P.label}</b><br>${P.info || ''}`).addTo(map);
    },
    focusDirection(key) {
      const d = lastDirs?.dirs.find(x => x.key === key); if (!d || d.az == null) return;
      const far = dest(lastDirs.c.lat, lastDirs.c.lon, d.az, d.km || 25);
      map.fitBounds([[Math.min(far[0], lastDirs.c.lon), Math.min(far[1], lastDirs.c.lat)], [Math.max(far[0], lastDirs.c.lon), Math.max(far[1], lastDirs.c.lat)]], { padding: 60, duration: 600 });
      new window.maplibregl.Popup({ closeButton: false }).setLngLat(far).setHTML(`<b>${d.label}</b><br>${d.info || ''}`).addTo(map);
    },
    clearPick() { picked?.remove(); },
    // 검색으로 이동: 다 날아간 뒤에 콜백(말풍선)을 부른다
    goTo(lat, lon, z, done) { quietUntil = Date.now() + 1500; map.once('moveend', () => setTimeout(done, 50)); map.flyTo({ center: [lon, lat], zoom: z, duration: 1200 }); },
    // 점 옆 말풍선. 내용은 나중에 바꿀 수 있게 팝업을 돌려준다.
    bubble(lngLat, html) {
      if (bubbleP) { bubbleP.off('close', onBubbleClose); bubbleP.remove(); }
      // 작은 지도에서 말풍선이 잘리지 않게: 점을 화면 아래쪽으로 옮겨 위로 펼칠 자리를 만든다
      const h = el.clientHeight; map.easeTo({ center: lngLat, offset: [0, Math.min(110, h * 0.3)], duration: 300 });
      bubbleP = new window.maplibregl.Popup({ closeButton: true, closeOnClick: false, offset: 14, maxWidth: '340px', className: 'bubble', anchor: 'bottom' }).setLngLat(lngLat).setHTML(html).addTo(map);
      bubbleP.on('close', onBubbleClose); return bubbleP;
    },
    zoomTo(z) { map.easeTo({ zoom: z, duration: 900 }); },
    world() { map.flyTo({ center: [127, 25], zoom: 1.4, pitch: 0, duration: 1200 }); },
    popup(lngLat, html) { new window.maplibregl.Popup({ closeButton: false, offset: 30 }).setLngLat(lngLat).setHTML(html).addTo(map); },
    bounds() { const b = map.getBounds(); return { w: b.getWest(), e: b.getEast(), s: b.getSouth(), n: b.getNorth() }; },
    zoom() { return map.getZoom(); },
    onMoveEnd(fn) { map.on('moveend', fn); },
    flyTo(lat, lon, z) { map.flyTo({ center: [lon, lat], zoom: z ?? Math.max(map.getZoom(), 9) }); },
    resize() { map.resize(); },
  };
  let satOn = false, quietUntil = 0;
  const onBubbleClose = () => picked?.remove(); // 말풍선을 닫으면 찍은 핀도 지운다
  return api;
}

// 지도 위 바탕 고르기 단추(라이트 / 다크 / 위성). 모든 지도가 같이 쓴다.
export function baseSwitch(ctl, { lights = true } = {}) {
  const wrap = document.createElement('span'); wrap.className = 'baseswitch';
  const seg = document.createElement('span');
  seg.className = 'seg'; seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', '바탕 지도');
  const opts = [['light', '라이트'], ['dark', '다크'], ['sat', '위성']];
  seg.innerHTML = opts.map(([k, n]) => `<button data-base="${k}" class="${k === ctl.base ? 'on' : ''}">${n}</button>`).join('');
  seg.querySelectorAll('[data-base]').forEach(b => b.onclick = () => {
    seg.querySelectorAll('[data-base]').forEach(x => x.classList.toggle('on', x === b));
    ctl.setBase(b.dataset.base);
  });
  wrap.appendChild(seg);
  // 광해: 바탕과 따로 켜고 끄는 단추(바탕이 무엇이든 위에 밤 불빛을 겹친다)
  if (lights && ctl.setLights) {
    const lb = document.createElement('button');
    lb.className = 'chipbtn lightbtn'; lb.type = 'button'; lb.setAttribute('aria-pressed', 'false'); lb.title = '광해(밤 위성 불빛) 겹쳐 보기';
    lb.innerHTML = '<i class="ph ph-lightbulb" aria-hidden="true"></i>광해';
    lb.onclick = () => { const on = !ctl.lightsOn; ctl.setLights(on); lb.classList.toggle('on', on); lb.setAttribute('aria-pressed', on); };
    wrap.appendChild(lb);
  }
  return wrap;
}

// ----- 새 자료(world) 지역 점 (공사 4단계, 12-20): 지역마다 점 하나, 크기 = 장소 수, 색 = 가장 많은 종류(KIND_COLOR).
// 장소 좌표가 없어 나라 중심에 놓인 지역은 옅게. 대표 결정 전까지 주소에 ?world=1 일 때만 부른다.
export const worldOn = () => {   // 미리보기: 한 번 ?world=1 로 열면 이 브라우저에선 계속(새 판 새로고침이 주소를 ?v= 로 바꿔도), ?world=0 이면 끔
  try {
    // 12-21 대표 결정: 새 지구본이 기본(올릴 때 손님 기본 화면). 옛 화면은 ?world=0 (이 브라우저에선 계속), ?world=1 로 다시 켬
    if (/[?&]world=1/.test(location.search)) localStorage.removeItem('ac:world');
    if (/[?&]world=0/.test(location.search)) localStorage.setItem('ac:world', '0');
    return localStorage.getItem('ac:world') !== '0';
  } catch { return !/[?&]world=0/.test(location.search); }
};
export const thumb = (u, w = 500) => {   /* 원본(수천 px) 대신 작은 사진: 위키미디어 500px 썸네일(640은 거절됨), Pexels·Unsplash 너비 지정 */
  try {
    if (/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/[0-9a-f]\//.test(u || '')) u = String(u).split('?')[0];   // 12-21 저녁: 주소 끝 '?utm_source=…' 꼬리표 때문에 썸네일로 못 바꾸고 원본(2~4MB)을 받던 것 → 카드 느림·지구본 깨짐
    // 12-22 대표 '사이트가 뭐든 오래 걸려': 이미 썸네일 주소(thumb.wikimedia.org·…/thumb/…/1920px-…)는 그대로 받아 48px 칸에 700KB씩 → 크기 숫자만 바꿈
    const t = /^https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\/thumb\/([0-9a-f])\/([0-9a-f]{2})\/([^/?#]+)\/\d+px-([^/?#]+)/.exec(u || '');
    if (t) { const tw = [120, 250, 330, 500, 960, 1280, 1920, 3840].find(x => x >= w) || 3840; return `https://upload.wikimedia.org/wikipedia/commons/thumb/${t[1]}/${t[2]}/${t[3]}/${tw}px-${t[4]}`; }
    const m = /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/([0-9a-f])\/([0-9a-f]{2})\/([^/?#]+)$/.exec(u);
    if (m) { w = [120, 250, 330, 500, 960, 1280, 1920, 3840].find(x => x >= w) || 3840; }   // 위키미디어는 정해진 크기만 줌(720 등은 거절 → 사진 깨짐, 12-20)
    if (m) return `https://upload.wikimedia.org/wikipedia/commons/thumb/${m[1]}/${m[2]}/${m[3]}/${w}px-${m[3]}${/\.(tiff?|svg)$/i.test(m[3]) ? '.jpg' : ''}`;
    if (/^https:\/\/commons\.wikimedia\.org\/wiki\/Special:FilePath\//.test(u)) return u.split('?')[0] + `?width=${[120, 250, 330, 500, 960, 1280, 1920, 3840].find(x => x >= w) || 3840}`;   // 설명 페이지 주소에서 바꾼 것도 작게
    if (/images\.pexels\.com/.test(u)) return u.split('?')[0] + `?auto=compress&w=${w}`;
    if (/images\.unsplash\.com/.test(u)) return u.split('?')[0] + `?w=${w}&q=70&auto=format`;
  } catch { /* 그대로 */ }
  return u;
};
const WP_R = big => big ? ['interpolate', ['linear'], ['zoom'], 3, 2.4, 8, 4.2, 10, 4.4, 13, 5.6, 16, 7] : ['interpolate', ['linear'], ['zoom'], 3, 1.6, 8, 2.8, 10, 3, 13, 4, 16, 5];   // 12-23: 크게 확대할수록 점이 작아져 못 누르던 것 → 확대하면 조금씩 커짐
export const GOLD = '#d4af37';   /* 금속 금색(대표 12-20: 노랑 말고 금색) */   /* 이번 달 좋은 시기(★-19 금색 점) */
export async function addWorldZones(map, light = true) {
  const HOV = v => ['case', ['boolean', ['feature-state', 'h'], false], v, 0];
  if (/^(localhost|127\.)/.test(location.hostname)) window.__gmap = map;   // 로컬 점검용(공개 사이트에선 안 붙음)
  // 12-22 대표 영상(회사 PC) '확대할 때 테두리가 두 겹으로 겹치고 지도 불러오는 중이 10초': 경계선 자료를 확대 18단계까지 매번 다시 잘라 그렸음 → 경계선은 이 단계까지만 자르고 더 확대하면 그 조각을 키워 씀(선은 이미 수십 m 단위로 줄여 둬서 차이 없음)
  const GJ = mz => ({ maxzoom: mz, tolerance: 0.6, buffer: 48 });
  const PT = { maxzoom: 12, buffer: 32 };   // 점·이름 자료도 확대 12까지만 다시 자름(그 뒤는 1m 안쪽 차이)   // 마우스 강조: 칠하기 상태(h)만 바꿈
  if (!map || map.getSource('world')) return;
  const zs = await (window.__zonesJ ||= fetch('/data/world/index/zones.json?v=20261231143923').then(r => r.json()));
  if (map.getSource('world')) return;
  const mon = new Date().getMonth();
  let borderData = null;   // 나라 테두리(고른 나라 확대 범위에도 씀)
  const fc = { type: 'FeatureCollection', features: zs.filter(z => z[3] > 0).map(([id, cc, n, c, lat, lon, k, ph, approx, gm, acts]) => ({ type: 'Feature',   /* 장소 0곳 지역(12-21 빈틈없이 채운 시·도)은 점 없이 구역만 */
    properties: { as: ',' + (acts || []).join(',') + ',', id, cc, n, ln: String(n).replace(/\s*[(（][^()（）]*[)）]\s*$/, '') || n, c, k, ph, approx, gold: (gm >> mon) & 1, color: KIND_COLOR[k] || KIND_COLOR.sight }, geometry: { type: 'Point', coordinates: [lon, lat] } })) };
  map.addSource('world', { type: 'geojson', data: fc, ...PT });
  map.addSource('world-pt', { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, ...PT });
  // 지구본 첫 단계(★-9): 나라 하나 = 점 하나. 이번 달 좋은 지역이 3곳 이상인 나라만 금색, 나머지는 옅은 바탕색. 크기는 다른 점과 같음
  let cps = []; try { cps = await (await fetch('/data/world/index/countries_pt.json')).json(); } catch { /* 나라 점 없이 */ }
  map.addSource('world-c', { type: 'geojson', ...PT, data: { type: 'FeatureCollection', features: cps.map(([cc, n, lat, lon, zc, pc, gm]) => ({ type: 'Feature', properties: { cc, n, zc, pc, gold: gm[mon] >= 3 ? 1 : 0 }, geometry: { type: 'Point', coordinates: [lon, lat] } })) } });
  const fadeOut = ['interpolate', ['linear'], ['zoom'], 2.6, 0, 3.2, 1];   // 지구본에선 숨고, 확대하면 지역 점은 사라지고 장소 점이 나옴
  const gold = ['==', ['get', 'gold'], 1];
  map.addLayer({ id: 'wz-dot', type: 'circle', source: 'world', layout: { 'circle-sort-key': ['get', 'gold'] }, paint: {
    'circle-color': ['case', gold, GOLD, ['get', 'color']],
    'circle-opacity': ['interpolate', ['linear'], ['zoom'], 2.6, 0, 3.2, 1],   /* 확대해도 지역 점은 남김(대표 12-20 '왜 사라져') — 고른 지역 점만 빠지고 그 자리에 장소 점 */   /* 지구본(3 아래)에선 나라 점만, 나라 화면에서 지역 점, 7 넘으면 장소 점 */
    'circle-stroke-opacity': fadeOut,
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 1.2, 4, 1.8, 8, 2.6]   /* 12-21 대표 '징그러워, 다 작게' */,   /* 대표 12-20: 모든 점 같은 크기 = 기존 771곳 점과 같음(장소 수로 키우지 않음) */
    'circle-stroke-color': light ? '#ffffff' : '#141414', 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 1, 0.5, 4, 1] } });
  // 금색 점 아주 약한 반짝임: 뒤에 번진 금색 테두리가 2.4초 주기로 옅게 숨쉼(점 크기는 그대로)
  map.addLayer({ id: 'wz-glow', type: 'circle', source: 'world', filter: gold, minzoom: 3, paint: {
    'circle-color': GOLD, 'circle-blur': 1, 'circle-opacity': 0.35,
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 3, 4, 4.2, 8, 5.5] } }, 'wz-dot');   /* 반짝임 테두리도 점보다 아주 조금만 크게(점이 커 보이지 않게) */
  if (false && !matchMedia('(prefers-reduced-motion: reduce)').matches) {   // 12-21 저녁 끔: 0.12초마다 지도 전체를 다시 그려 CPU 88%·지구본 깨짐·선택 렉의 원인
    const t0 = performance.now();
    const tw = setInterval(() => {   // 금색 점: 뒤 번짐이 천천히 숨쉬고, 점 테두리가 밝은 금빛으로 살짝 반짝(나라 점·지역 점 둘 다)
      let ok = false; try { ok = !!map.getLayer('wz-glow'); } catch { /* 화면 모드를 바꿔 지도를 새로 만들면 옛 지도는 style 이 없어 getLayer 가 오류(12-21) */ }
      if (!ok) return clearInterval(tw);
      const k = (Math.sin((performance.now() - t0) / 2400 * Math.PI * 2) + 1) / 2, edge = `rgba(255, 240, 190, ${(0.35 + 0.6 * k).toFixed(2)})`;
      map.setPaintProperty('wz-glow', 'circle-opacity', 0.1 + 0.45 * k);   // 금색은 작게 + 조금 더 반짝(12-21)
      const base = light ? '#ffffff' : '#141414';
      for (const id of ['wz-dot', 'wc-dot']) if (map.getLayer(id)) map.setPaintProperty(id, 'circle-stroke-color', ['case', ['==', ['get', 'gold'], 1], edge, base]);
    }, 120);
  }
  map.addLayer({ id: 'wc-dot', type: 'circle', source: 'world-c', maxzoom: 4, paint: {
    'circle-color': ['case', ['==', ['get', 'gold'], 1], GOLD, light ? '#5f6b7a' : '#c4ccd6'],
    'circle-opacity': ['interpolate', ['linear'], ['zoom'], 1, 1, 2.6, 1, 3.2, 0],
    'circle-stroke-opacity': ['interpolate', ['linear'], ['zoom'], 2.6, 1, 3.2, 0],
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 1.2, 4, 1.8, 8, 2.6]   /* 12-21 대표 '징그러워, 다 작게' */, 'circle-stroke-color': light ? '#ffffff' : '#141414', 'circle-stroke-width': 0.5 } });
  map.addLayer({ id: 'wz-label', type: 'symbol', source: 'world', minzoom: 4.5, layout: { 'text-field': ['get', 'n'], 'text-size': 12, 'text-font': ['Noto Sans Regular'], 'text-offset': [0, 1], 'text-anchor': 'top', 'text-optional': true },
    paint: { 'text-color': light ? '#202124' : '#e8eaed', 'text-halo-color': light ? '#ffffff' : '#111418', 'text-halo-width': 1.6 } });
  const wpOp = zid => ['interpolate', ['linear'], ['zoom'], 3, ['case', ['==', ['get', 'zid'], zid], 1, 0], 9.3, ['case', ['==', ['get', 'zid'], zid], 1, 0], 9.6, 1];   // 12-21 대표 '징그러워': 나라·시도 높이에선 고른 시·도 점만, 다른 시·도 점은 도시 높이(9.6)부터   // 고른 지역 장소는 확대와 상관없이 보임
  // 12-21 대표 '작게, 대신 색이 확 띄게': 같은 색 계열(1안)을 어두운 지도에선 밝고 진하게
  const VIVID = { [KIND_COLOR.water]: '#3fa2ff', [KIND_COLOR.sky]: '#b48dff', [KIND_COLOR.land]: '#ff8a2e', [KIND_COLOR.scene]: '#ff4fae', [KIND_COLOR.sight]: '#7ee04f' };
  const dotColor = light ? ['get', 'color'] : ['match', ['get', 'color'], ...Object.entries(VIVID).flat(), ['get', 'color']];
  window.__wmap = map;   // 12-22 전체 검수(점 누르기 자동 순회)용 손잡이
  map.on('dragstart', e => { if (e.originalEvent && innerWidth < 760 && document.querySelector('.s5p')?.dataset.s === 'half') window.dispatchEvent(new CustomEvent('s5:stage', { detail: 'peek' })); });   // 12-22 비교 점검표: 지도를 손으로 끌면 반쯤 올린 판은 살짝으로(구글 지도처럼 지도가 넓게 보이게)
  map.addLayer({ id: 'wp-dot', type: 'circle', source: 'world-pt', minzoom: 3, paint: {
    'circle-color': dotColor, 'circle-opacity': wpOp(''),
    'circle-radius': WP_R(false)   /* 12-21 대표 '작게, 색은 또렷하게' → 저녁 '맨 끝 지역(칭다오 같은 곳)까지 골랐을 때만 1.5배'(selZone) */, 'circle-stroke-color': light ? '#ffffff' : '#141414', 'circle-stroke-width': 0.8 } });
  // 12-21 여행 폴더: 여행에 넣은 장소는 금색 테두리(trips.js). 담거나 빼면 바로 다시 그림
  const tripF = () => ['in', ['get', 'id'], ['literal', TR.tripIds()]];
  map.addLayer({ id: 'wp-trip', type: 'circle', source: 'world-pt', minzoom: 3, filter: tripF(), paint: { 'circle-color': 'rgba(0,0,0,0)', 'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 4, 8, 7.5, 13, 8.5], 'circle-stroke-color': GOLD, 'circle-stroke-width': 2 } });
  addEventListener('gonogo:trips', () => { if (map.getLayer('wp-trip')) map.setFilter('wp-trip', tripF()); });
  map.addLayer({ id: 'wp-label', type: 'symbol', source: 'world-pt', minzoom: 7.5, layout: { 'text-field': ['coalesce', ['get', 'ln'], ['get', 'n']], 'text-size': 12, 'text-font': ['Noto Sans Regular'], 'text-offset': [0, 1], 'text-anchor': 'top', 'text-optional': true },
    paint: { 'text-color': light ? '#202124' : '#e8eaed', 'text-halo-color': light ? '#ffffff' : '#111418', 'text-halo-width': 1.6 } });
  // 확대하면 화면 안 지역들의 장소를 받아 점으로 펼침(지역 조각 파일, 한 번 받은 건 다시 안 받음). 좌표 없는 장소는 옆판 목록에만
  const got = new Map(), feats = [];
  const load = async () => {
    if (map.getZoom() < 6) return;
    const b = map.getBounds();
    // 장소들이 퍼진 범위(z[11])가 화면에 걸리는 지역(시·도가 넓어서 대표 좌표만 보면 확대한 곳 점이 안 뜨던 것, 12-20)
    const W = b.getWest(), S = b.getSouth(), E = b.getEast(), N = b.getNorth();
    const hitZ = z => z[11] ? !(z[11][2] < W || z[11][0] > E || z[11][3] < S || z[11][1] > N) : b.contains([z[5], z[4]]);
    const need = zs.filter(z => !got.has(z[0]) && z[8] !== 1 && hitZ(z)).slice(0, 24);
    if (!need.length) return;
    await Promise.all(need.map(async z => {
      got.set(z[0], 1);
      try {
        const list = await (await fetch(`/data/world/pt/${z[1]}/${z[0]}.json?v=20261231143923`)).json();
        for (const p of list) if (p.lat != null) feats.push({ type: 'Feature', properties: { id: p.id, n: labName(p.n), zid: z[0], cc: z[1], color: KIND_COLOR[p.g] || KIND_COLOR.sight, a: p.a, e: easyOf(p), t: p.ph?.[0]?.u || '' }, geometry: { type: 'Point', coordinates: [p.lon, p.lat] } });
      } catch { got.delete(z[0]); }
    }));
    map.getSource('world-pt')?.setData({ type: 'FeatureCollection', features: feats });
  };
  map.on('moveend', load);
  // 종목 고르기 → 지도 장소 점·이름 거르기(아무것도 안 고르면 전부)
  const actsMap = () => { const flt = mapFilter(), zf = zoneFilter(), none = noneOn() ? ['==', 1, 0] : null;
    for (const id of ['wp-dot', 'wp-label']) if (map.getLayer(id)) map.setFilter(id, flt);
    if (map.getLayer('wz-dot')) map.setFilter('wz-dot', zf);
    if (map.getLayer('wz-glow')) map.setFilter('wz-glow', zf ? ['all', ['==', ['get', 'gold'], 1], zf] : ['==', ['get', 'gold'], 1]);
    if (map.getLayer('wc-dot')) map.setFilter('wc-dot', none);   // 아무것도 안 고르면 나라 점도 없음(12-21)
  };
  actsMap();
  addEventListener('wacts', () => { actsMap(); document.querySelectorAll('.wl').forEach(x => x._actsList?.()); });
  // 누르기 한 곳에서 정함(대표 12-20): 장소 점 → 장소 화면 / 나라 화면의 지역 영역·점 → 그 지역 / 지구본의 나라 영역·점 → 그 나라.
  // 지구본에선 점을 눌러도 나라로 감(점으로 바로 들어가지 않음). 마우스를 대면 흰 선(나라·지역), 누르면 선택.
  const hitL = ids => ids.filter(id => map.getLayer(id));
  let selCC = '', hovC = '', hovZ = '';
  window.__wReveal = ll => revealUnderCard(map, ll);   // 홈(등록 장소)도 같은 '카드에 가리면 옆으로'를 씀
  map.on('click', e => {
    if (map.__homeWins?.(e.point)) { document.body.classList.add('wl-card'); return; }   // 예전 등록 장소 점이 더 가까우면 홈(home.js)이 엶
    const z = map.getZoom(), tol = innerWidth < 760 ? 18 : 14, bx = [[e.point.x - tol, e.point.y - tol], [e.point.x + tol, e.point.y + tol]];   // 12-22: 폰은 손가락이라 18px(점이 지름 8~12px)
    const q = ids => map.queryRenderedFeatures(/dot/.test(ids.join()) ? bx : e.point, { layers: hitL(ids) })[0];   // 점은 손가락 둘레 10px까지(12-20 '딱 정확히 맞춰야 해서 힘듦')
    let f;
    const box = bx;   // 손가락·마우스 여유 8px, 점 옆 이름 글자를 눌러도 그 장소(12-20 '누르면 자꾸 초기화')
    { // 붙어 있는 점: 누른 자리에서 가장 가까운 점(전엔 상자 안 아무거나 첫 번째 → 음악광장을 눌러도 옆 5·4광장이 잡힘, 12-21). 열린 장소와 거의 같은 거리면 다른 점 먼저
      const cand = map.queryRenderedFeatures(box, { layers: hitL(['wp-dot', 'wp-label']) }).filter(x => z >= 9.6 || (selZ && x.properties.zid === selZ))   /* 안 보이는(다른 시·도) 점은 안 눌리게 */
        .map(x => { const q = map.project(x.geometry.coordinates); return { x, d: Math.hypot(q.x - e.point.x, q.y - e.point.y) }; })
        .filter((o, i, a) => a.findIndex(y => y.x.properties.id === o.x.properties.id) === i).sort((a, b) => a.d - b.d);
      f = cand[0]?.x;
      const same = (a, b) => Math.abs(a.x.geometry.coordinates[0] - b.x.geometry.coordinates[0]) < 1e-5 && Math.abs(a.x.geometry.coordinates[1] - b.x.geometry.coordinates[1]) < 1e-5;
      if (cand[1] && cardOpen() && cand[0].x.properties.id === curId && cand[1].d - cand[0].d < 4 && !same(cand[0], cand[1])) f = cand[1].x;   // 바로 옆 점은 다른 점 먼저
      else if (cand[1] && same(cand[0], cand[1])) f = (cand.find(o => o.x.properties.id === curId && same(o, cand[0])) || cand[0]).x; 
      // 12-21 순회 검사: 완전히 같은 좌표에 장소가 여럿이면 하나만 눌리고 나머지는 영영 못 열었음 → 작은 고르기 판(누른 게 이미 고른 것이면 그대로)
      const q0 = cand[0] && map.project(cand[0].x.geometry.coordinates), stack = cand.filter(o => same(o, cand[0]) || (z >= 9.6 && (() => { const q = map.project(o.x.geometry.coordinates); return Math.hypot(q.x - q0.x, q.y - q0.y) < 7; })()));   // 12-23 '하나를 찍으면 그 다음 게 안 찍힘': 거의 겹친 점(7px)도 같이
      if (window.__forcePick && stack.some(o => o.x.properties.id === window.__forcePick)) { f = stack.find(o => o.x.properties.id === window.__forcePick).x; window.__forcePick = null; }
      else if (stack.length > 1 && !e.originalEvent?.__pickList) {
        map.getContainer().querySelector('.wstack')?.remove();
        const box = document.createElement('div'); box.className = 'wstack'; box.setAttribute('role', 'menu');
        const ids = [...new Set(stack.map(o => o.x.properties.id))];
        const nm = id => labName(stack.find(o => o.x.properties.id === id).x.properties.n || '');
        box.innerHTML = `<p>이 자리에 ${ids.length}곳</p>` + ids.map(id => `<button type="button" role="menuitem" data-id="${id}" class="${id === curId && cardOpen() ? 'on' : ''}">${String(nm(id)).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))}</button>`).join('');
        const pt = map.project(stack[0].x.geometry.coordinates);
        box.style.left = `${Math.round(pt.x + 12)}px`; box.style.top = `${Math.round(pt.y - 12)}px`;
        box.onclick = ev => { const b2 = ev.target.closest('button'); if (!b2) return; ev.stopPropagation(); box.remove(); window.__forcePick = b2.dataset.id; const q = map.project(stack[0].x.geometry.coordinates); map.fire('click', { point: q, lngLat: map.unproject(q), originalEvent: { __pickList: 1 } }); };
        map.getContainer().appendChild(box);
        { const W0 = map.getContainer().clientWidth, H0 = map.getContainer().clientHeight, r = box.getBoundingClientRect(), c0 = map.getContainer().getBoundingClientRect();   // 폰에서 화면 밖으로 안 나가게
          let L = pt.x + 12, T = pt.y - 12; if (L + r.width > W0 - 8) L = Math.max(8, pt.x - 12 - r.width); if (T + r.height > H0 - 8) T = Math.max(8, H0 - 8 - r.height); box.style.left = `${Math.round(L)}px`; box.style.top = `${Math.round(T)}px`; void c0; }
        const off = () => { box.remove(); map.off('movestart', off); }; map.once('movestart', off);
        return;   // 고르기 판만 띄우고 끝(빈 곳 누르기로 처리되지 않게)
      }
    }   // 완전히 같은 자리에 둘(해저세계·해저세계 겨울 실내)이면 번갈아 열지 않고 열린 걸 그대로(12-21 대표 '카드가 껌뻑임')   // 보이는 장소 점만(안 보이는 점은 누르기 안 받음)
    // 지금 고른 시·도 밖의 점(다른 나라 포함) → 카드 대신 그 점의 시·도로 들어감(12-21 대표 '칭다오에서 한국 점을 누르니 점에서 점으로 바로 감')
    if (f && f.properties.zid !== selZ) { const zz = zs.find(x => x[0] === f.properties.zid);
      if (zz) { if (/^#\/map\/p\//.test(location.hash)) location.hash = '#/map';   /* 앞 장소 카드는 닫음 */ if (zz[1] !== selCC) showBorder(zz[1]); selZone(zz[0]); stepIn({ mode: 'zone', id: zz[0], cc: zz[1], n: zz[2], c: zz[3], ph: zz[7], approx: zz[8] }, { lng: zz[5], lat: zz[4] }); return; } }
    // 12-22 대표 '두바이 아무리 눌러도 포인트 클릭이 하나도 안 됨': 시·도 단계에서 점을 누르면 카드 대신 도시 고르기로 넘기던 것 → 그 점의 도시를 조용히 고르고 바로 카드
    if (f && selZ && wl?._cities?.length && !wl?._city && f.properties.zid === selZ) { const own = wl._cities.find(c => c.ids.has(f.properties.id)); if (own) try { wl._setCity(own.k, { fit: false }); } catch { /* 도시 없이 */ } }
    // 도시 단계(12-21 대표 '시를 바꿔 누를 때마다 점이 찍힘' + '경계 너머 점 확인'): 지금 도시 점은 넉넉히(10px), 옆 도시 점은 정확히 맞혔을 때만(5px) — 맞히면 그 도시로 넘어가며 카드
    if (f && wl?._city && !wl._city.ids.has(f.properties.id) && f.properties.zid === selZ) {
      const pp = map.project(f.geometry.coordinates), near = Math.hypot(pp.x - e.point.x, pp.y - e.point.y) <= tol + 2;   // 12-23 대표 '이 점은 아예 안 눌림'(벨그라데에서 코수트냐크 숲): 5px만 받던 것 → 다른 점과 같은 여유
      if (near) { const other = wl._cities?.find(c => c.ids.has(f.properties.id)); if (other) wl._setCity(other.k, { fit: false }); }
      else f = null;
    }
    if (f) { openCard(f.properties.id, f.properties.zid, f.properties.cc); return; }   // 장소 → 사진 카드(지도 안 움직임, 12-20)   // 장소 → 카드(대표 12-20: 기존처럼 점 누르면 카드)
    // 지역 점: 그 나라를 이미 골랐으면 그 지역으로, 아니면 그 나라부터(지구본 → 나라 → 지역 순서 지키기, 12-20 그린란드)
    if ((f = q(['wz-dot'])) && (z >= 2.6 || f.properties.cc === selCC)) {
      const zz = zs.find(x => x[0] === f.properties.id);
      if (zz && zz[1] !== selCC) { const cp = cps.find(c => c[0] === zz[1]); stepIn({ mode: 'country', cc: zz[1], id: '' }, cp ? { lng: cp[3], lat: cp[2] } : { lng: zz[5], lat: zz[4] }); return; }
      if (zz && zz[0] === selZ) return;   // 고른 지역의 점을 다시 누름 → 그대로
      if (zz) { if (zz[1] !== selCC) showBorder(zz[1]); selZone(zz[0]); stepIn({ mode: 'zone', id: zz[0], cc: zz[1], n: zz[2], c: zz[3], ph: zz[7], approx: zz[8] }, { lng: zz[5], lat: zz[4] }); return; }
    }
    const ccHit = q(['wb-hit'])?.properties.cc || q(['wc-dot'])?.properties.cc || '';
    if (selCC && (ccHit === selCC || (!ccHit && z >= 5)) && (f = q(['wz-dot', 'wr-fill']))) {   // 고른 나라 안 → 지역
      const zid = f.properties.id || f.properties.zid, zz = zs.find(x => x[0] === zid);
      if (zid === selZ) { closeAnyCard(); return; }   // 이미 고른 지역 안(빈 땅·글자)을 누르면 열린 카드만 닫음(12-22 피클 15) — — 지역 전체로 다시 확대되던 것(12-20)
      if (zz) { selZone(zid); stepIn({ mode: 'zone', id: zz[0], cc: zz[1], n: zz[2], c: zz[3], ph: zz[7], approx: zz[8] }, z >= 7 ? e.lngLat : { lng: zz[5], lat: zz[4] }); }
      return;
    }
    if (ccHit && ccHit !== selCC) {   // 다른 나라(지구본이든 나라 화면이든) → 그 나라
      const cp = cps.find(c => c[0] === ccHit);
      stepIn({ mode: 'country', cc: ccHit, id: '' }, cp ? { lng: cp[3], lat: cp[2] } : e.lngLat);
    }
  });
  // 12-21 저녁 대표 '멕시코 누른 적 없는데 선택됨': 지도 밖으로 나가거나 나라를 고르면 마우스 흰 선 지우기 + 마우스 검사는 한 장면에 한 번만(렉)
  // 12-22 대표 '회사 PC에서 계속 버벅여': 마우스 강조를 필터 바꾸기(나라 모양 전체를 다시 계산, 러시아 2MB)에서 칠하기 상태 바꾸기(그리기만 바뀜)로
  const SLY = { wborder: 'c', wregion: 'r', wcities: 'k' };   // 12-22 미리 자른 조각(tools/build_tiles.py)은 층 이름까지 줘야 칠하기 상태가 붙음
  const hovSet = (src, oldId, newId) => { if (!map.getSource(src)) return; const sl = SLY[src]; try { if (oldId) map.setFeatureState({ source: src, sourceLayer: sl, id: oldId }, { h: false }); if (newId) map.setFeatureState({ source: src, sourceLayer: sl, id: newId }, { h: true }); } catch { /* 자료 바뀌는 중 */ } };
  const setHovC = c => { if (c === hovC) return; hovSet('wborder', hovC, c); hovC = c; };
  const setHovZ = z => { if (z === hovZ) return; hovSet('wregion', hovZ, z); hovZ = z; };
  const clearHov = () => { setHovC(''); setHovZ(''); };
  map.getCanvas().addEventListener('mouseleave', clearHov);
  map.on('click', clearHov); map.on('movestart', e => { if (!e.originalEvent) clearHov(); });
  let mvE = null, mvRaf = 0;
  const preAt = e => { try { const pt = e.point; preCC(map.queryRenderedFeatures(pt, { layers: hitL(['wb-hit']) })[0]?.properties.cc || map.queryRenderedFeatures([[pt.x - 18, pt.y - 18], [pt.x + 18, pt.y + 18]], { layers: hitL(['wc-dot']) })[0]?.properties.cc); } catch { /* */ } };
  map.on('touchstart', preAt); map.on('mousedown', preAt);   // 폰은 마우스 대기가 없으니 손가락 닿을 때
  map.on('mousemove', ev => { mvE = ev; if (!mvRaf) mvRaf = requestAnimationFrame(() => { mvRaf = 0; hover(mvE); }); });
  const hover = e => {
    const qq = ids => map.queryRenderedFeatures(e.point, { layers: hitL(ids) })[0];
    const c0 = qq(['wb-hit'])?.properties.cc || '';
    const c = c0 && c0 !== selCC ? c0 : '';   // 고른 나라 말고 다른 나라에 대면 흰 선
    const zr = selCC && c0 === selCC ? (qq(['wr-fill'])?.properties.zid || '') : '';   // 고른 나라 안이면 지역 흰 선
    if (c !== hovC) { preCC(c); setHovC(c); }
    setHovZ(zr);
    map.getCanvas().style.cursor = (c || zr || qq(['wz-dot', 'wp-dot', 'wc-dot'])) ? 'pointer' : '';
  };
  // 지구본까지 멀리 빠지면 고른 나라·지역 풀기
  map.on('zoomend', e => {
    if (!e.originalEvent || map.getZoom() >= 1.9 || !selCC) return;   // 사람이 직접 멀리 뺐을 때만 선택 풀기(나라 고른 직후 자동 확대 끝에 풀리던 것, 12-20)
    selCC = ''; selZone(''); for (const pr of ['circle-opacity', 'circle-stroke-opacity']) map.setPaintProperty('wz-dot', pr, ['interpolate', ['linear'], ['zoom'], 2.6, 0, 3.2, 1]);
    for (const id of ['wb-fill', 'wb-line']) if (map.getLayer(id)) map.setFilter(id, ['==', ['get', 'cc'], '']);
    allLabs = []; if (labKey !== '') { labKey = ''; map.getSource('wrlab')?.setData({ type: 'FeatureCollection', features: [] }); } if (map.getLayer('wz-label')) map.setFilter('wz-label', null); baseCountry('');
    regCC('');
    map.getContainer().querySelector('.wz-panel')?.remove();
    wl?.remove(); wl = null; document.body.classList.remove('wl-on', 'wl-card', 'wl-full'); dispatchEvent(new Event('wl:stage'));
  });
  // 나라 테두리(처음부터 받음 — 지구본에서 마우스 대면 흰 선) + 고른 나라의 지역 영역
  try {
    // 12-22 대표 '회사 PC에서 계속 버벅여': 경계 원본을 통째로 받아 확대할 때마다 브라우저가 자르던 것 → 미리 자른 조각을 받아 그리기만(구글 지도 방식, tools/build_tiles.py)
    useTiles(window.maplibregl);
    fetch('/data/world/t/fit.json').then(r => r.json()).then(j => { borderData = j; }).catch(() => {});   // 나라 누를 때 화면 맞춤용(가장 큰 땅덩이 선, 점 64개)
    map.addSource('wborder', { type: 'vector', tiles: ['gt://c/{z}/{x}/{y}'], minzoom: 0, maxzoom: 7, promoteId: { c: 'cc' } });
    map.addLayer({ id: 'wb-hit', 'source-layer': 'c', type: 'fill', source: 'wborder', maxzoom: 8, paint: { 'fill-color': '#000', 'fill-opacity': 0.001 } }, 'wz-glow');
    map.addLayer({ id: 'wb-hover', 'source-layer': 'c', type: 'line', source: 'wborder', maxzoom: 8, paint: { 'line-color': light ? '#1f1f1f' : '#ffffff', 'line-width': 1.5, 'line-opacity': HOV(0.9) } }, 'wz-glow');
    map.addLayer({ id: 'wb-fill', 'source-layer': 'c', type: 'fill', source: 'wborder', filter: ['==', ['get', 'cc'], ''], paint: { 'fill-color': light ? '#1f1f1f' : '#ffffff', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 6.5, 0.07, 8, 0] } }, 'wz-glow');
    map.addLayer({ id: 'wb-line', 'source-layer': 'c', type: 'line', source: 'wborder', filter: ['==', ['get', 'cc'], ''], paint: { 'line-color': light ? '#1f1f1f' : '#ffffff', 'line-width': ['interpolate', ['linear'], ['zoom'], 2, 2, 8, 3], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 6.5, 1, 8, 0] } }, 'wz-glow');   /* 나라 선은 세계 지도용 1:50m 이라 도시 단위로 확대하면 어긋남 → 8 넘으면 지움 */   /* 고른 나라 선: 굵고 진하게(대표 12-20) */
  } catch { /* 테두리 없이 */ }
  map.addSource('wregion', { type: 'vector', tiles: ['gt://r/{z}/{x}/{y}'], minzoom: 0, maxzoom: 8, promoteId: { r: 'zid' } });   // 12-22 미리 자른 조각(세계 지역 전부) — 고른 나라만 보이게 거름(regCC)
  map.addLayer({ id: 'wr-fill', type: 'fill', source: 'wregion', 'source-layer': 'r', filter: ['==', ['get', 'cc'], ''], paint: { 'fill-color': '#000', 'fill-opacity': 0.001 } }, 'wz-glow');
  if (map.getLayer('boundary_3')) map.setLayoutProperty('boundary_3', 'visibility', 'none');   // 12-21 대표 '선이 몇 개야': 바탕 지도의 시·군 점선이 우리 시·도·도시 선과 겹쳐 세 겹 → 바탕 것은 끔(나라 경계 boundary_2 는 둠)
  map.addLayer({ id: 'wr-base', type: 'line', source: 'wregion', 'source-layer': 'r', filter: ['==', ['get', 'cc'], ''], paint: { 'line-color': light ? '#1f1f1f' : '#ffffff', 'line-width': 0.7, 'line-opacity': ['interpolate', ['linear'], ['zoom'], 8, 0.3, 9.5, 0], 'line-dasharray': [2, 1.5] } }, 'wz-glow');   /* 고른 나라의 지역 경계를 늘 옅게(대표 12-20: 어디서부터 선택되는지 보이게) */
  map.addLayer({ id: 'wr-hover', type: 'fill', source: 'wregion', 'source-layer': 'r', filter: ['==', ['get', 'cc'], ''], paint: { 'fill-color': light ? '#1f1f1f' : '#ffffff', 'fill-opacity': HOV(0.1) } }, 'wz-glow');
  map.addLayer({ id: 'wr-hline', type: 'line', source: 'wregion', 'source-layer': 'r', filter: ['==', ['get', 'cc'], ''], paint: { 'line-color': light ? '#1f1f1f' : '#ffffff', 'line-width': 1.2, 'line-opacity': HOV(0.8) } }, 'wz-glow');
  map.addLayer({ id: 'wr-self', type: 'fill', source: 'wregion', 'source-layer': 'r', filter: ['==', ['get', 'zid'], ''], paint: { 'fill-color': light ? '#1f1f1f' : '#ffffff', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 8, 0.08, 9.5, 0] } }, 'wz-glow');   /* 12-21 대표: 나라 고를 때처럼 시·도도 흰색, 노랑은 도시 */
  map.addLayer({ id: 'wr-sel', type: 'line', source: 'wregion', 'source-layer': 'r', filter: ['==', ['get', 'zid'], ''], paint: { 'line-color': light ? '#1f1f1f' : '#ffffff', 'line-width': 2, 'line-opacity': ['interpolate', ['linear'], ['zoom'], 8, 0.95, 9.5, 0] } }, 'wz-glow');
  const regCC = cc => { const f = ['==', ['get', 'cc'], cc || '']; for (const id of ['wr-fill', 'wr-base', 'wr-hover', 'wr-hline']) if (map.getLayer(id)) map.setFilter(id, f); };   // 고른 나라의 지역만
  map.addSource('wrlab', { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, ...PT });
  // 12-21 대표 '경계선이 바다 쪽으로 엇갈림': 경계 자료가 지도 해안선보다 거칠어서 → 테두리·칠을 바탕 지도 '바다' 층 아래로.
  // 바다가 덮어서 바다로 삐져나온 부분은 안 보이고 육지 쪽 경계만 남음(누르기는 층 순서와 상관없이 그대로)
  const waterId = () => map.getStyle().layers.find(l => l.type === 'fill' && /^water$|^water_|ocean/.test(l.id))?.id;
  // 바다만 덮는 층(wocean): 바탕 '물' 층은 강·호수까지 들어 있어서 그 아래로 깔면 선이 강마다 끊김(12-21 대표 '노란 선이 끊겨') → 바다(ocean)만 따로 같은 색으로 경계선 위에 덮음
  // 12-21 고침: 테두리 자료를 OSM 육지 모양으로 잘라 두어서(tools/land.py) 바다 층 아래로 깔 필요가 없어짐 — 아래로 깔면 도로가 선을 덮어 끊겨 보였음
  const sinkUnderWater = () => {};
  sinkUnderWater(); window.__sinkUnderWater = sinkUnderWater;
  // 지역 이름 층은 바탕 지도의 나라 이름 층 아래에 둠 → 나라 이름이 먼저 자리 잡고 지역 이름이 비켜 감(12-20 대표 '나라 이름은 유지')
  const cLab = map.getStyle().layers.filter(l => /^label_country/.test(l.id)).map(l => [l.id, l.filter]);
  map.addLayer({ id: 'wr-label', type: 'symbol', source: 'wrlab', layout: { 'text-field': ['get', 'n'], 'text-size': 12, 'text-font': ['Noto Sans Bold'], 'text-max-width': 30, 'text-padding': 3 },
    paint: { 'text-color': light ? '#202124' : '#e8eaed', 'text-halo-color': light ? 'rgba(255,255,255,.92)' : 'rgba(17,20,24,.92)', 'text-halo-width': 1.6, 'text-opacity': ['interpolate', ['linear'], ['zoom'], 8, 1, 9.5, 0] } }, cLab[0]?.[0]);
  // 지역을 고르면 그 나라 이름만 숨김(다른 나라 이름은 그대로)
  const baseCountry = cc => { for (const [id, f0] of cLab) try { map.setFilter(id, cc ? (f0 ? ['all', f0, ['!=', ['get', 'iso_a2'], cc]] : ['!=', ['get', 'iso_a2'], cc]) : f0 || null); } catch { /* */ } };
  // 한국 시·군 경계(지역=시·도를 고르면 그 안을 옅게 나눠 이름까지, 12-20 대표 '한국부터'). 누르는 단계는 아님
  map.addSource('wsg', { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, ...GJ(11) });
  map.addSource('wsglab', { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, ...PT });
  map.addLayer({ id: 'ws-line', type: 'line', source: 'wsg', paint: { 'line-color': light ? '#1f1f1f' : '#ffffff', 'line-width': 0.8, 'line-opacity': 0.35, 'line-dasharray': [1, 1.5] } }, 'wz-glow');
  map.addLayer({ id: 'ws-label', type: 'symbol', source: 'wsglab', layout: { 'text-field': ['get', 'n'], 'text-size': 12, 'text-font': ['Noto Sans Regular'], 'text-padding': 2 },
    paint: { 'text-color': light ? '#3c4043' : '#c8cacc', 'text-halo-color': light ? 'rgba(255,255,255,.9)' : 'rgba(17,20,24,.9)', 'text-halo-width': 1.4 } }, map.getStyle().layers.find(l => /^label_country/.test(l.id))?.id);
  let _sg = null, sgFeats = [], sgOn = false, sgKey = '';
  const fitSg = () => { const ppd = 512 * 2 ** map.getZoom() / 360, fs = sgFeats.filter(f => { const r = f.properties.lr * ppd * 1.7, w = [...f.properties.n].length * 6 + 3; return w * w + 81 <= r * r; }), key = fs.map(f => f.properties.n).join(); if (key === sgKey) return; sgKey = key; map.getSource('wsglab')?.setData({ type: 'FeatureCollection', features: fs }); };
  map.on('zoomend', () => { if (sgFeats.length) fitSg(); });
  const showSigun = async zid => {
    const cc = zid ? zid.split('-')[0] : '', zz = zs.find(x => x[0] === zid);
    if (cc !== 'KR' || !zz) { if (sgFeats.length || sgOn) { sgOn = false; sgFeats = []; sgKey = ''; map.getSource('wsg')?.setData({ type: 'FeatureCollection', features: [] }); map.getSource('wsglab')?.setData({ type: 'FeatureCollection', features: [] }); } return; }   /* 12-22 이미 비었으면 또 비우지 않음(비울 때마다 층 조각을 전부 다시 만들어 나라 넘어갈 때 버벅임) */
    if (!_sg) { try { _sg = await (await fetch('/data/world/regions2/KR.json?v=20261231143923')).json(); } catch { _sg = { features: [] }; } }
    if (selZ !== zid) return;
    const fs = _sg.features.filter(f => f.properties.sd === zz[2]);
    map.getSource('wsg')?.setData({ type: 'FeatureCollection', features: fs }); sgOn = true;
    sgFeats = fs.map(f => ({ type: 'Feature', properties: { n: f.properties.n.replace(/^(서울|부산|대구|인천|광주|대전|울산) /, ''), lr: f.properties.lr }, geometry: { type: 'Point', coordinates: [f.properties.lx, f.properties.ly] } }));
    fitSg();
  };
  let selZ = '', countryCam = null;
  const selZone = zid => { savedCam = null; if (map.getLayer('wp-dot')) map.setPaintProperty('wp-dot', 'circle-radius', WP_R(!!zid)); if (map.getLayer('wb-line')) map.setPaintProperty('wb-line', 'line-opacity', zid ? 0 : ['interpolate', ['linear'], ['zoom'], 6.5, 1, 8, 0]); if (map.getLayer('wb-fill')) map.setPaintProperty('wb-fill', 'fill-opacity', zid ? 0 : ['interpolate', ['linear'], ['zoom'], 6.5, 0.07, 8, 0]); if (zid !== selZ && map.getLayer('wcity-line')) cityLine(null); const zCh = zid !== selZ; if (zCh && !zid && map.getSource('wcities')) citiesLayer([]); selZ = zid; if (zCh && zid) citiesLayer([], null, true);   /* 12-22 대표 '지역 쪼개기 0.5초 늦음': 도시 목록 파일을 기다리지 않고 미리 잘라 둔 도시 선부터 바로 켬(이름은 목록이 오면 붙음) */ baseCountry(zid ? zid.split('-')[0] : ''); showSigun(zid); for (const id of ['wz-dot', 'wz-glow', 'wz-label']) if (map.getLayer(id)) map.setFilter(id, id === 'wz-label' && selCC && typeof allLabs !== 'undefined' && allLabs.length ? ['!=', ['get', 'cc'], selCC] : zid ? ['!=', ['get', 'id'], zid] : null);   /* 고른 지역의 지역 점은 숨김(눌러도 반응 없는 점이 되던 것) */ if (map.getLayer('wr-self')) map.setFilter('wr-self', ['==', ['get', 'zid'], zid]);   /* 고른 지역 점도 남김(좌표 있는 장소가 없는 지역에서 점이 통째로 사라지던 것) */ if (map.getLayer('wr-sel')) map.setFilter('wr-sel', ['==', ['get', 'zid'], zid]); if (map.getLayer('wp-dot')) { map.setPaintProperty('wp-dot', 'circle-opacity', wpOp(zid)); map.setPaintProperty('wp-dot', 'circle-stroke-opacity', wpOp(zid)); } };
  // ESC = 한 단계씩 뒤로(대표 12-20): 장소 카드 닫기 → 지역에서 나라로 → 나라에서 지구본으로
  // 12-22 피클 15: 빈 지도를 누르면 열린 장소 카드를 닫음(예전 홈 지도처럼)
  const closeAnyCard = () => { const card = map.getContainer().querySelector('.wp-card'); if (card) { card.remove(); hoverPlace(''); selMk?.remove(); selMk = null; } if (/^#\/map\/p\//.test(location.hash)) { location.hash = '#/map'; document.body.classList.remove('wl-card'); } };
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !map.getContainer().isConnected || /INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
    const host = map.getContainer(), card = host.querySelector('.wp-card');
    if (card) { card.remove(); hoverPlace(''); selMk?.remove(); selMk = null; return; }
    if (/^#\/map\/p\//.test(location.hash)) { location.hash = '#/map'; document.body.classList.remove('wl-card'); return; }   // 기존 장소 카드 닫기
    if (selZ) { selZone(''); wlCountry(selCC); if (countryCam) map.flyTo({ ...countryCam, pitch: 0, bearing: 0, duration: 800 }); return; }
    if (selCC) { wlWorld(); }
  });
  let regData = null, regPend = null;
  // 12-22 대표 '뭐든 오래 걸려': 서버가 자료 파일마다 응답 시작까지 0.4~0.6초 → 손가락이 닿는 순간(누르기 전) 그 나라 경계·지역 목록을 미리 받고, 한 번 받은 건 다시 안 받음
  const _pf = new Map();
  const pre = url => { if (!_pf.has(url)) _pf.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { _pf.delete(url); throw e; })); return _pf.get(url); };
  const preCC = cc => { if (!cc) return; pre(`/data/world/regions/${cc}.json?v=20261231143923`).catch(() => {}); pre(`/data/world/zones/${cc}.json?v=20261231143923`).catch(() => {}); };
  const regionsOf = async cc => {
    regCC(cc); try { regData = await pre(`/data/world/regions/${cc}.json?v=20261231143923`); } catch { regData = null; /* 지역 영역 없는 나라 */ }
    // 고른 나라의 지역 이름을 지역 한가운데에(12-20 대표 '나눠진 게 어떤 지역인지 알고 싶어'). 지역 점 이름표는 그 나라만 끔(같은 이름 두 번)
    allLabs = (regData?.features || []).filter(x => x.properties.lx != null).map(x => { const zz = zs.find(z => z[0] === x.properties.zid); return zz ? { type: 'Feature', properties: { zid: zz[0], n: zz[2], lr: x.properties.lr ?? 0 }, geometry: { type: 'Point', coordinates: [x.properties.lx, x.properties.ly] } } : null; }).filter(Boolean);
    fitLabs();
    if (map.getLayer('wz-label')) map.setFilter('wz-label', allLabs.length ? ['!=', ['get', 'cc'], cc] : null);
  };
  // 지역 이름은 그 칸 안에 다 들어갈 때만(12-20 대표 '칸을 벗어나지 않게'): 칸 안 가장 넓은 자리의 반지름(lr, 도)을 지금 확대 높이의 화면 픽셀로 바꿔 글자 폭과 비교
  let allLabs = [], labKey = '';
  const fitLabs = () => {
    const ppd = 512 * 2 ** map.getZoom() / 360;   // 경도 1도 = 몇 픽셀(위도 쪽은 이보다 넓어서 이 값이면 안전한 쪽)
    const fits = allLabs.filter(f => { const r = f.properties.lr * ppd * 1.7, w = [...f.properties.n].reduce((a, ch) => a + (/[가-힣]/.test(ch) ? 12 : 7), 0) / 2 + 3, h = 9; return w * w + h * h <= r * r; });
    const key = fits.map(f => f.properties.zid).join(); if (key === labKey) return; labKey = key;   // 12-22 같은 이름표면 다시 안 넣음(넣을 때마다 층 조각 전부 다시 만듦)
    map.getSource('wrlab')?.setData({ type: 'FeatureCollection', features: fits });
  };
  map.on('zoomend', () => { if (allLabs.length) fitLabs(); });
  // ★-9 지도 동작(12-17 확정): 지구본 → 나라 → 지역 → 장소, 누를 때마다 한 단계씩.
  // 지구본(줌 4.5 아래)에서 누르면 그 나라 전체가 화면에 차게, 나라 화면에서 누르면 그 지역으로 + 지역 옆판.
  const km = (a, b, c, d) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
  const fit = (pts0, maxZoom, panel, minZoom = 0) => {
    // 날짜변경선을 넘는 나라(뉴질랜드 채텀·피지·러시아 동쪽·알래스카): 경도 폭이 180°를 넘으면 음수 경도를 +360 해서 이어 붙임(12-20 뉴질랜드 → 남대서양으로 날아가던 것)
    let pts = pts0;
    const lons = pts0.map(p => p[0]);
    if (Math.max(...lons) - Math.min(...lons) > 180) pts = pts0.map(([lon, lat]) => [lon < 0 ? lon + 360 : lon, lat]);
    let w = 360, e2 = -180, so = 90, no = -90;
    for (const [lon, lat] of pts) { w = Math.min(w, lon); e2 = Math.max(e2, lon); so = Math.min(so, lat); no = Math.max(no, lat); }
    // 화면을 실제로 가리는 것(위 메뉴·아래 검색판·PC 왼쪽 판·지역 칸)을 재서, 남은 빈 공간 한가운데에 맞춤(12-20 '왜 가운데로 안 오고 쏠려')
    const r = map.getContainer().getBoundingClientRect();
    let L = 0, R = 0, T = 64, B = 0;
    const lp = document.querySelector('.s5p'), lr = lp?.getBoundingClientRect();
    if (lr && lr.width && lr.height && getComputedStyle(lp).visibility !== 'hidden') {
      if (lr.height > r.height * 0.5 && lr.width < r.width * 0.5 && lr.left < r.left + 100 && lr.right > r.left + 40) L = lr.right - r.left;   // 키 큰 왼쪽 판(PC)
      else if (lr.top > r.top + r.height * 0.4) B = Math.max(0, r.bottom - lr.top);   // 아래 검색판
    }
    const wr = map.getContainer().querySelector('.wl:not(.fd)')?.getBoundingClientRect();   // 접어서 화면 밖으로 뺀 목록은 안 셈
    if (wr && wr.width && innerWidth >= 760) L = Math.max(L, wr.right - r.left); else if (wr && wr.width) B = Math.max(B, r.bottom - wr.top);
    const cs = document.body.classList.contains('wl-card') && document.querySelector('.h2-sheet')?.getBoundingClientRect();   // 12-21: 열린 장소 카드도 가리는 것(전엔 목록 판 폭만 빼서 카드 밑으로 들어감)
    if (cs && cs.width && cs.height && cs.top < r.bottom) { if (cs.width < r.width * 0.6) L = Math.max(L, cs.right - r.left); else B = Math.max(B, r.bottom - cs.top); }
    const zp = map.getContainer().querySelector('.wz-panel')?.getBoundingClientRect();
    if (zp && panel) { if (zp.width > r.width * 0.6) T = Math.max(T, zp.bottom - r.top); else R = r.right - zp.left; }
    const pad = { top: T + 16, bottom: B + 16, left: L + 16, right: R + 16 };
    if (r.width - pad.left - pad.right < 160) { pad.left = 16; pad.right = 16; }
    if (r.height - pad.top - pad.bottom < 160) { pad.top = 40; pad.bottom = 40; }
    // 줌은 직접 셈(메르카토르 기준): 빈 공간 가로·세로에 범위가 꽉 차는 높이. cameraForBounds 가 지구본에서 1~1.5단계 덜 확대하던 것(12-20 대표 멕시코 첨1→첨2)
    const my = lat => { const t = Math.sin(Math.max(-85, Math.min(85, lat)) * Math.PI / 180); return 0.5 - Math.log((1 + t) / (1 - t)) / (4 * Math.PI); };
    const aw = Math.max(120, r.width - pad.left - pad.right), ah = Math.max(120, r.height - pad.top - pad.bottom);
    const zx = Math.log2(aw * 360 / (Math.max(0.05, e2 - w) * 512)), zy = Math.log2(ah / (Math.max(0.0002, my(so) - my(no)) * 512));
    const zoom = Math.max(minZoom, Math.min(maxZoom, Math.min(zx, zy) - 0.15));
    // 줌만 cameraForBounds 에서 받고, 가운데는 범위의 한가운데 + flyTo 의 padding 으로 빈 공간 가운데에 놓음(가운데를 둘 다에서 밀면 오른쪽으로 쏠림)
    const cl = (w + e2) / 2, ct = (so + no) / 2;
    map.flyTo({ center: [((cl + 540) % 360) - 180, (Math.atan(Math.sinh(Math.PI * (1 - 2 * (my(so) + my(no)) / 2))) * 180 / Math.PI)], zoom, padding: pad, pitch: 0, bearing: 0, duration: 700 });   // 늘 위에서 내려다보기(12-20). 12-22 대표 '뭐든 오래 걸려': 1.2초 → 0.7초
  };
  // 나라 테두리: 처음 누를 때만 경계 파일(Natural Earth 1:50m, 공공 영역, 1.5MB)을 받고, 고른 나라만 선 + 아주 옅은 칠
  async function showBorder(cc) {   // 고른 나라 테두리 + 그 나라 지역 영역 받기
    selCC = cc;
    // 고른 나라의 지역 점은 확대가 덜 돼도(그린란드·러시아처럼 큰 나라) 바로 보이게
    const op = ['interpolate', ['linear'], ['zoom'], 1, ['case', ['==', ['get', 'cc'], cc], 1, 0], 2.6, ['case', ['==', ['get', 'cc'], cc], 1, 0], 3.2, 1];
    for (const pr of ['circle-opacity', 'circle-stroke-opacity']) map.setPaintProperty('wz-dot', pr, op);
    for (const id of ['wb-fill', 'wb-line']) if (map.getLayer(id)) map.setFilter(id, ['==', ['get', 'cc'], cc]);
    return (regPend = regionsOf(cc));   // 12-21 대표 '아래 칸에서 캘리포니아 누르면 확 확대됨': 경계를 다 받기 전에 확대 계산하던 것 → 부르는 쪽이 기다릴 수 있게
  }
  map.on('zoomend', () => { if (map.getZoom() < 2.8 && map.getLayer('wb-line')) for (const id of ['wb-fill', 'wb-line']) map.setFilter(id, ['==', ['get', 'cc'], '']); });   // 지구본으로 돌아가면 테두리 지움
  // ---------- 왼쪽 목록(12-20 대표 '왼쪽 목록 구조부터'): 경로 줄 + 나라의 지역 목록 / 지역의 장소 목록. 목록에 대면 지도 강조, 누르면 선택·카드 ----------
  const host = map.getContainer();
  const loadZonePts = async zid => {
    const z = zs.find(x => x[0] === zid); if (!z) return [];
    const key = z[1] + '/' + zid;
    let list = _ptc.get(key);
    if (!list) { try { list = await (await fetch(`/data/world/pt/${z[1]}/${zid}.json?v=20261231143923`)).json(); _ptc.set(key, list); } catch { list = []; } }
    if (!got.has(zid)) { got.set(zid, 1); for (const p of list) if (p.lat != null) feats.push({ type: 'Feature', properties: { id: p.id, n: labName(p.n), zid, cc: z[1], color: KIND_COLOR[p.g] || KIND_COLOR.sight, a: p.a, e: easyOf(p), t: p.ph?.[0]?.u || '' }, geometry: { type: 'Point', coordinates: [p.lon, p.lat] } }); map.getSource('world-pt')?.setData({ type: 'FeatureCollection', features: feats }); }
    return list;
  };
  if (!document.getElementById('wl-css')) {
    const c = document.createElement('style'); c.id = 'wl-css';
    c.textContent = `.wl{position:absolute;z-index:35;display:flex;flex-direction:column;background:var(--surface,var(--bg,#fff));color:var(--fg,#1f1f1f);font:15px/1.45 Pretendard,system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.25);overflow:hidden}
@media (min-width:760px){.wl{left:12px;top:76px;bottom:12px;width:360px;border-radius:12px}body.wl-on .s5p{visibility:hidden}}
@media (max-width:759px){.wl{left:0;right:0;top:auto;bottom:var(--s5tab,64px);height:var(--wlh,220px);max-height:none;border-radius:16px 16px 0 0;padding-top:16px;box-sizing:border-box;transition:height .26s cubic-bezier(.2,.8,.2,1)}.wl::before{content:"";position:absolute;z-index:4;top:6px;left:50%;width:40px;height:5px;margin-left:-20px;border-radius:3px;background:rgba(127,127,127,.55)}.wl.drag{transition:none}.wl .fold{display:none!important}.wl-tab{display:none!important}body.wl-full .wl{z-index:60;border-radius:0;padding-top:calc(16px + env(safe-area-inset-top))}body.wl-full .wl::before{top:calc(6px + env(safe-area-inset-top))}body.wl-on:not(.wl-card) .wl .pc{position:absolute;inset:16px 0 0}}
.wl .bc{display:flex;flex-wrap:wrap;align-items:center;gap:2px;padding:10px 12px 0;font-size:13px}.wl .bc button{all:unset;cursor:pointer;opacity:.7;padding:2px 4px;border-radius:6px}.wl .bc button:hover{opacity:1;background:rgba(127,127,127,.15)}.wl .bc b{padding:2px 4px}.wl .bc i{opacity:.4;font-style:normal}
.wl .hd{display:flex;align-items:flex-end;gap:8px;padding:4px 16px 10px;border-bottom:1px solid rgba(127,127,127,.25)}.wl h2{font-size:17px;margin:0;flex:1;line-height:1.3}.wl .sub{font-size:12px;opacity:.7;margin-top:2px}
.wl .fold{all:unset;cursor:pointer;font-size:12px;padding:6px 10px;border-radius:999px;white-space:nowrap;opacity:.75}.wl .fold:hover{opacity:1;background:rgba(127,127,127,.15)}.wl{transition:transform .28s cubic-bezier(.2,.8,.2,1)}
@media (min-width:760px){.wl.fd{transform:translateX(calc(-100% - 20px))}}
.wl-tab{display:none;position:absolute;z-index:34;align-items:center;gap:4px;border:0;cursor:pointer;font:600 13px/1 Pretendard,system-ui,sans-serif;color:var(--fg,#1f1f1f);background:var(--surface,var(--bg,#fff));box-shadow:0 4px 16px rgba(0,0,0,.25);padding:10px 12px}
@media (min-width:760px){.wl-tab{left:0;top:88px;border-radius:0 10px 10px 0}}@media (max-width:759px){.wl-tab{left:8px;bottom:192px;border-radius:10px}.wl-tab b{transform:rotate(-90deg)}}
body.wl-on.wl-fd:not(.wl-card) .wl-tab{display:flex}
.wl .srch.srw{display:flex;gap:8px;align-items:center}.wl li.wa-off{display:none}.wl .srch{padding:8px 12px;border-bottom:1px solid rgba(127,127,127,.25)}.wl .srch input{box-sizing:border-box;width:100%;font:14px Pretendard,system-ui,sans-serif;color:inherit;background:rgba(127,127,127,.12);border:1px solid transparent;border-radius:8px;padding:8px 10px;outline:none}.wl .srch input:focus{border-color:rgba(127,127,127,.5)}
.wl .hd{border-bottom:0!important}
.wl .zoom{all:unset;cursor:pointer;font-size:12px;padding:6px 10px;border:1px solid rgba(127,127,127,.4);border-radius:999px;white-space:nowrap}
.wl ol{list-style:none;margin:0;padding:4px 0;overflow:auto;flex:1}.wl li button{all:unset;box-sizing:border-box;cursor:pointer;display:flex;gap:10px;align-items:center;width:100%;padding:7px 16px}.wl li button:hover,.wl li button:focus-visible{background:rgba(127,127,127,.13)}
.wl li img,.wl li .ni{width:48px;height:48px;border-radius:8px;object-fit:cover;flex:none;background:rgba(127,127,127,.18)}.wl .nm{display:block;font-size:14px;font-weight:600;line-height:1.3}.wl .mt{display:block;font-size:12px;opacity:.72}
.wl .mt .tz{display:block;font-weight:600;opacity:.95}
.wl li.tzh{font-size:12px;font-weight:700;opacity:.75;padding:12px 16px 4px;letter-spacing:.01em}.wl li.tzh small{font-weight:400;opacity:.8;margin-left:4px}
.wl li.dsli{padding:0 0 4px}.wl .hero{position:relative;margin:0 0 4px}.wl .hero .hpl{all:unset;cursor:pointer;position:absolute;z-index:2;right:10px;top:10px;display:flex;align-items:center;gap:5px;max-width:70%;font-size:12px;font-weight:600;color:#fff;background:rgba(0,0,0,.6);border-radius:999px;padding:5px 10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wl .hero .hpl:hover{background:rgba(0,0,0,.8)}.wl .hero .hpl b{opacity:.8}
.wl li .hero img{width:100%;height:auto;border-radius:0;aspect-ratio:16/9;object-fit:cover;display:block;background:rgba(127,127,127,.18)}
.wl .hero:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 45%,rgba(0,0,0,.7))}.wl .hero .ht{position:absolute;left:16px;right:16px;bottom:12px;z-index:1;color:#fff;display:flex;flex-direction:column}.wl .hero .ht b{font-size:22px;line-height:1.2}.wl .hero .ht span{font-size:13px;opacity:.9}
.wl li.dsli h3{font-size:15px;margin:14px 16px 8px;display:flex;align-items:center;gap:6px}.wl li.dsli h3.all{margin-top:18px;padding-top:12px;border-top:1px solid rgba(127,127,127,.25);font-size:13px;opacity:.75}.wl .gdd{width:9px;height:9px;border-radius:50%;background:#d4af37;display:inline-block}
.wl .rail{display:flex;gap:10px;overflow-x:auto;padding:0 16px 4px;scroll-snap-type:x proximity;scrollbar-width:thin}
.wl .rail .tl{all:unset;cursor:pointer;flex:0 0 148px;scroll-snap-align:start;display:flex;flex-direction:column;gap:3px}.wl .rail .ti{position:relative;display:block}.wl li .rail .ti img{width:148px;height:111px;object-fit:cover;border-radius:10px;display:block;background:rgba(127,127,127,.18)}
.wl .rail .ti u{position:absolute;left:6px;bottom:6px;text-decoration:none;background:rgba(0,0,0,.62);color:#fff;font-size:12px;border-radius:6px;padding:0 6px}.wl .rail .ti em{position:absolute;left:6px;top:6px;font-style:normal;background:#d4af37;color:#1b1b1b;font-weight:700;font-size:12px;border-radius:6px;padding:0 6px}.wl .rail .tn{font-size:13px;font-weight:600;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.wl .rail .tk{font-size:12px;opacity:.7;display:flex;align-items:center;gap:5px}.wl .rail .tk i{width:7px;height:7px;border-radius:50%;display:inline-block}.wl .rail .tl:hover .tn{text-decoration:none}
.wl .pc{position:absolute;inset:0;z-index:3;background:var(--surface,var(--bg,#fff));display:flex;flex-direction:column}
.wl .pch{display:flex;align-items:center;gap:6px;padding:8px 8px 8px 10px;border-bottom:1px solid rgba(127,127,127,.25)}.wl .pch .bk{all:unset;cursor:pointer;font-size:13px;padding:6px 8px;border-radius:8px;flex:1;opacity:.85}.wl .pch .bk:hover{background:rgba(127,127,127,.13);opacity:1}
.wl .pch .x{all:unset;cursor:pointer;width:32px;height:32px;display:grid;place-items:center;border-radius:50%;font-size:20px}.wl .pch .x:hover{background:rgba(127,127,127,.15)}
.wl .pcs{overflow:auto;flex:1}.wl .pc .ph{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}.wl .pc .ph figure{margin:0;flex:0 0 100%;position:relative;scroll-snap-align:start}
.wl .pc .ph img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;background:rgba(127,127,127,.18)}.wl .pc .pn{position:absolute;right:10px;bottom:10px;background:rgba(0,0,0,.6);color:#fff;font-size:12px;border-radius:8px;padding:2px 8px}
.wl .pc .noph{aspect-ratio:4/3;display:grid;place-items:center;font-size:13px;opacity:.6;background:rgba(127,127,127,.12)}
.wl .pc .bd{padding:14px 16px 18px}.wl .pc h2{font-size:19px;margin:0;line-height:1.3}.wl .pc .on{font-size:12px;opacity:.6;margin-top:2px}
.wl .pc .k{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:13px;opacity:.85;margin:8px 0 10px}.wl .pc .k i{width:9px;height:9px;border-radius:50%;display:inline-block}
.wl .pc .gdb{background:#d4af37;color:#1b1b1b;font-weight:700;font-size:12px;border-radius:6px;padding:1px 7px}.wl .pc .cl{background:#c0392b;color:#fff;font-size:12px;border-radius:6px;padding:1px 7px}
.wl .pc .jd{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0 0 12px;padding:10px 12px;border-radius:10px;background:rgba(127,127,127,.12)}.wl .pc .jd .lvb{font-size:13px;color:#1b1b1b;border-radius:6px;padding:2px 8px}.wl .pc .jd .jl{font-size:14px;font-weight:600}.wl .pc .jd .jl em{font-style:normal;opacity:.7;font-weight:500;margin-right:2px}.wl .pc .jd small{flex-basis:100%;font-size:12px;opacity:.7}
.wl .rail .ti .jb{position:absolute;right:6px;top:6px;font-style:normal;color:#1b1b1b;font-weight:700;font-size:12px;border-radius:6px;padding:0 6px}
.wl .pc .l{margin:0 0 12px;font-size:15px;line-height:1.55}.wl .pc dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:0 0 12px;font-size:14px}.wl .pc dt{opacity:.6}.wl .pc dd{margin:0}
.wl .pc .jg{all:unset;box-sizing:border-box;cursor:pointer;display:flex;justify-content:space-between;width:100%;padding:11px 14px;border:1.5px solid rgba(127,127,127,.4);border-radius:10px;font-size:14px;font-weight:600;margin:0 0 12px}.wl .pc .jg:hover{border-color:currentColor}
.wl .pc .fx{margin:0 0 12px;padding-left:18px;font-size:14px;line-height:1.55}.wl .pc .fx li{margin:4px 0}.wl .pc .fx a,.wl .pc .src a{color:inherit;opacity:.7}
.wl .pc .src{font-size:12px;opacity:.65;margin:0}
.wl .pc .mob{all:unset;box-sizing:border-box;cursor:pointer;display:block;width:100%;text-align:center;padding:10px;border-radius:10px;background:rgba(127,127,127,.14);font-size:14px;font-weight:600;margin:4px 0 12px}.wl .pc .mob:hover{background:rgba(127,127,127,.22)}
.wl .pc .mo h3{font-size:14px;margin:14px 0 8px}.wl .pc .mm{display:grid;grid-template-columns:repeat(12,1fr);gap:3px}.wl .pc .mm span{text-align:center;font-size:12px;padding:5px 0;border-radius:6px;background:rgba(127,127,127,.14);opacity:.75}.wl .pc .mm span.on{background:#d4af37;color:#1b1b1b;font-weight:700;opacity:1}.wl .pc .mm span.now{outline:2px solid currentColor;outline-offset:-2px}
.wl .pc .lk{display:flex;flex-wrap:wrap;gap:8px}.wl .pc .lk a{font-size:13px;font-weight:600;padding:7px 12px;border:1px solid rgba(127,127,127,.4);border-radius:999px;color:inherit;text-decoration:none}.wl .pc .lk a:hover{border-color:currentColor}
.wl .pc .nr{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.wl .pc .nr button{all:unset;cursor:pointer;display:flex;flex-direction:column;gap:2px;font-size:12px;line-height:1.3}.wl .pc .nr img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px;background:rgba(127,127,127,.18)}.wl .pc .nr small{opacity:.6;font-size:12px}
.wl .pc .cr{margin:0;padding-left:18px;font-size:12px;opacity:.75}.wl .pc .cr a{color:inherit}.wl .pc .nt{font-size:12px;opacity:.65;margin:12px 0 0}
.wl .gd{display:inline-block;width:8px;height:8px;border-radius:50%;background:#d4af37;margin-left:6px;vertical-align:middle}
@media (min-width:760px){body.wl-card .wl,body.wl-card .wl *{visibility:hidden!important;pointer-events:none!important}}body.wl-card:not(.ws-world) .wl,body.wl-card:not(.ws-world) .wl *{visibility:hidden!important;pointer-events:none!important}`;   /* 12-21: 안쪽에 visible 을 따로 준 부분(빵부스러기·목록)이 카드 위로 비쳐 나오던 것 */
    document.head.appendChild(c);
  }
  let wl = null;
  // 12-22 대표: 폰은 지역 판도 아래 카드처럼 손가락으로 끌어 3단(살짝 = 제목·검색·장소 한 줄 / 반 / 전체 화면). 탭 바로 위에 딱 붙임
  const isPh = () => innerWidth < 760;
  let wlS = 'peek';
  const wlAvail = () => host.clientHeight - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s5tab')) || 64);
  const wlH = s => {
    const av = wlAvail();
    if (s === 'full') return av;
    // 12-22 대표(콜로라도 사진): '작게' = 손잡이 + 경로 + 지역 이름만. 장소 카드가 뜨면 판은 여기까지 내려 카드와 안 겹침
    if (s === 'mini') { const h2 = wl?.querySelector('.hd h2'); return h2 ? Math.round(h2.offsetTop + h2.offsetHeight + 4) : 96; }
    if (s === 'half') return Math.round(av * 0.55);
    const ol = wl?.querySelector(':scope > ol'), first = ol && [...ol.children].find(li => !li.hidden && li.offsetHeight);
    const top = ol ? ol.offsetTop : 130;
    return Math.round(Math.min(av * 0.42, top + Math.min(first ? first.offsetHeight : 0, 92) + 4));
  };
  const setWlS = s => {
    if (!wl || !isPh()) return;
    wlS = s; wl.style.setProperty('--wlh', `${wlH(s)}px`);
    document.body.classList.toggle('wl-full', s === 'full'); document.body.dataset.wls = s;
    document.documentElement.style.setProperty('--wlnow', `${wlH(s)}px`);
    dispatchEvent(new Event('wl:stage'));
  };
  const wireSheet = el => {
    let d = null;
    el.addEventListener('touchstart', e => {
      if (!isPh() || e.touches.length > 1 || e.target.closest('input')) { d = null; return; }
      d = { y0: e.touches[0].clientY, x0: e.touches[0].clientX, h0: el.offsetHeight, sc: e.target.closest('ol, .pcs'), m: null, t0: performance.now() };
    }, { passive: true });
    el.addEventListener('touchmove', e => {
      if (!d) return;
      const dy = e.touches[0].clientY - d.y0, dx = e.touches[0].clientX - d.x0;
      if (!d.m) {
        if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
        if (Math.abs(dx) > Math.abs(dy)) { d = null; return; }   // 옆으로 넘기는 사진 줄은 그대로
        if (d.sc && wlS === 'full' && !(dy > 0 && d.sc.scrollTop <= 0)) { d = null; return; }   // 전체일 땐 목록 스크롤, 맨 위에서 내리면 판을 내림
        d.m = 'sheet'; el.classList.add('drag');
      }
      e.preventDefault();
      const lo = wlH('mini') * 0.85, hi = wlAvail();
      el.style.setProperty('--wlh', `${Math.round(Math.max(lo, Math.min(hi, d.h0 - dy)))}px`);
    }, { passive: false });
    const end = () => {
      if (!d || d.m !== 'sheet') { d = null; return; }
      el.classList.remove('drag');
      const h = el.offsetHeight, moved = h - d.h0, fast = Math.abs(moved) / Math.max(1, performance.now() - d.t0) > 0.5;
      const order = ['mini', 'peek', 'half', 'full'], hs = order.map(wlH);
      let i = hs.reduce((b, v, k) => Math.abs(v - h) < Math.abs(hs[b] - h) ? k : b, 0);
      if (fast || Math.abs(moved) > 40) { const cur = order.indexOf(wlS); if (moved > 0 && i <= cur) i = Math.min(order.length - 1, cur + 1); if (moved < 0 && i >= cur) i = Math.max(0, cur - 1); }
      setWlS(order[i]); d = null;
    };
    el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
    // 내용이 바뀌면(나라 → 지역, 다른 지역) 살짝으로 내려 지도를 보이게. 같은 곳 안의 변화면 지금 높이만 다시 잼
    let lastT = '';
    new MutationObserver(() => requestAnimationFrame(() => {
      if (!isPh() || !wl || wl.querySelector(':scope > .pc')) return;
      const t = wl.querySelector('.hd h2')?.textContent || '';
      if (t !== lastT) { lastT = t; setWlS('peek'); } else setWlS(wlS);
    })).observe(el, { childList: true });
    el.addEventListener('focusin', e => { if (isPh() && e.target.matches('.srch input')) setWlS('full'); });
    el.addEventListener('load', () => { if (wlS === 'peek') setWlS('peek'); }, true);
  };
  addEventListener('resize', () => { if (wl) setWlS(wlS); });
  const wlEl = () => { if (!wl) { wl = document.createElement('aside'); wl.className = 'wl'; wl.setAttribute('aria-label', '지역·장소 목록'); host.appendChild(wl); wireSheet(wl); wlS = 'peek'; } document.body.classList.add('wl-on'); return wl; };
  // 12-22 대표 '수단 누르면 SD': 장소를 싣지 않은 23개 나라(여행금지·작은 속령)는 이름표가 없어 코드가 그대로 나오던 것 → 브라우저 내장 나라 이름
  const _dn = (() => { try { return new Intl.DisplayNames([document.documentElement.lang || 'ko'], { type: 'region' }); } catch { return null; } })();
  const cName = cc => cps.find(c => c[0] === cc)?.[1] || _dn?.of(cc) || cc;
  const KN = { water: '물', sky: '하늘', land: '산·땅', scene: '장면', sight: '명소' };
  const crumbs = (cc, zn) => `<nav class="bc" aria-label="경로"><button type="button" data-go="world">세계</button>${cc ? `<i>›</i>${zn ? `<button type="button" data-go="country">${escH(cName(cc))}</button><i>›</i><b>${escH(zn)}</b>` : `<b>${escH(cName(cc))}</b>`}` : ''}</nav>`;
  let wlFold = false;   // 목록 접기(12-20 대표 '이것도 접을 수 있게'): 접으면 경로·제목만 남기고 목록을 숨김. 나라·지역을 옮겨도 접은 채로
  // 접으면 화면 밖으로 완전히 빠지고(12-20 대표 '아예 화면 밖으로'), 가장자리 '목록' 손잡이로 다시 꺼냄
  const setFold = v => { wlFold = v; wl?.classList.toggle('fd', v); document.body.classList.toggle('wl-fd', v); };
  let wlTab = host.querySelector('.wl-tab');
  if (!wlTab) { wlTab = document.createElement('button'); wlTab.type = 'button'; wlTab.className = 'wl-tab'; wlTab.setAttribute('aria-label', '목록 펼치기'); wlTab.innerHTML = '<span>목록</span><b aria-hidden="true">›</b>'; host.appendChild(wlTab); }
  wlTab.onclick = () => setFold(false);
  const wireFold = el => { setFold(wlFold); const b = el.querySelector('.fold'); if (b) b.onclick = () => setFold(true); };
  const wireCrumbs = el => { wireFold(el); el.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => { if (b.dataset.go === 'world') wlWorld(); else { selZone(''); wlCountry(selCC); if (countryCam) map.flyTo({ ...countryCam, pitch: 0, bearing: 0, duration: 800 }); } }; }); };
  // 12-22: 지역에 마우스를 0.15초 대고 있으면 그 지역 도시 경계를 미리 받아 둠(누른 뒤 1~2초 빈 지역으로 있던 것)
  let _hzT = 0;
  const hoverZone = zid => { setHovZ(zid || ''); clearTimeout(_hzT); if (zid) _hzT = setTimeout(() => { try { cityFile(String(zid).slice(0, 2), zid).catch(() => {}); } catch { /* */ } }, 150); };
  const hoverPlace = pid => { if (map.getLayer('wp-hi')) map.setFilter('wp-hi', ['==', ['get', 'id'], pid || '']); };
  addEventListener('world:reset', () => wlWorld(true));   // 지구본 단추·로고(home.js)로 처음 화면에 가면 고른 나라·지역도 풀기(12-20 '초기화 뒤 지역 선택이 남아 있음')
  function wlWorld(noFly) {   // 세계로: 목록 닫고 선택 풀고 지구본으로
    wl?.remove(); wl = null; document.body.classList.remove('wl-on', 'wl-card', 'wl-fd', 'wl-full'); delete document.body.dataset.wls; dispatchEvent(new Event('wl:stage')); setScope(null);
    selCC = ''; selZone('');
    for (const id of ['wb-fill', 'wb-line']) if (map.getLayer(id)) map.setFilter(id, ['==', ['get', 'cc'], '']);
    allLabs = []; if (labKey !== '') { labKey = ''; map.getSource('wrlab')?.setData({ type: 'FeatureCollection', features: [] }); } if (map.getLayer('wz-label')) map.setFilter('wz-label', null); baseCountry('');
    regCC('');
    for (const pr of ['circle-opacity', 'circle-stroke-opacity']) map.setPaintProperty('wz-dot', pr, ['interpolate', ['linear'], ['zoom'], 2.6, 0, 3.2, 1]);
    host.querySelector('.wp-card')?.remove();
    if (!noFly) map.flyTo({ zoom: 1.8, pitch: 0, bearing: 0, duration: 900 });
  }
  async function wlCountry(cc) {
    const el = wlEl(); setScope(null);
    let zl = [];
    try { zl = await pre(`/data/world/zones/${cc}.json?v=20261231143923`); } catch { /* */ }
    if (selCC !== cc) return;
    // 12-22 대표: 임시 처리, 0곳 지역은 결국 장소를 채워 없앨 것 — reports/GONOGO 0곳 지역 채우기 메모 (2026-12-22).md
    // 목록에서 빼지 않고 맨 아래로 내려 흐리게 '아직 장소 없음'(자리는 남겨 둔다)
    zl = [...zl.filter(z => z.c > 0), ...zl.filter(z => !(z.c > 0))];
    if (!zl.length) {   // 12-22: 장소를 싣지 않은 나라 — 여러 정부(3곳 이상)가 나라 전체 최고 단계면 그 이유를, 아니면 모으는 중
      const adv = (await import('./advisory.js?v=20261231143923').then(m => m.advisoryData()).catch(() => null))?.c?.[cc] || {};
      if (selCC !== cc) return;
      const top = Object.values(adv).filter(v => v[0] === 4 && !v[1]).length;
      el.innerHTML = `${crumbs(cc)}<div class="hd"><div style="flex:1"><h2>${escH(cName(cc))}</h2><div class="sub">${top >= 3 ? `여러 나라 정부가 여행 금지 단계로 둔 곳이라 장소를 싣지 않았습니다.` : `아직 장소를 모으는 중입니다.`}</div></div></div>`;
      wireCrumbs(el); return;
    }
    const mon = new Date().getMonth();
    el.innerHTML = `${crumbs(cc)}<div class="hd"><div style="flex:1"><h2>${escH(cName(cc))}</h2><div class="sub">지역 ${zl.length}곳 · 장소 ${zl.reduce((a, z) => a + z.c, 0).toLocaleString()}곳 · 금색 = 이번 달 좋은 시기</div></div><button type="button" class="fold" aria-label="목록 접기">접기</button></div><div class="srch"><input type="search" enterkeyhint="search" autocomplete="off" placeholder="${escH(cName(cc))}에서 지역·장소 찾기" aria-label="${escH(cName(cc))}에서 지역·장소 찾기"></div>
<ol>${zl.map(z => `<li${z.c > 0 ? '' : ' class="z0"'}><button type="button" data-z="${z.id}">${z.cover ? `<img loading="lazy" src="${escH(thumb(z.cover, 120))}" alt="">` : '<span class="ni"></span>'}<span><span class="nm">${escH(KNOWN[z.id] || z.n)}${(z.gm >> mon) & 1 ? '<span class="gd" title="이번 달 좋은 시기"></span>' : ''}</span><span class="mt">${KNOWN[z.id] ? `<span class="tz">${escH(z.n)}</span>` : z.tzs?.length ? `<span class="tz">${escH(z.tzs.slice(0, 3).map(t => t[0]).join(' · '))}</span>` : ''}${z.c > 0 ? `장소 ${z.c}곳` : '아직 장소 없음'}${z.ph ? ` · 사진 ${z.ph}` : ''}</span></span></button></li>`).join('')}</ol>`;   /* 대표 도시를 이름 밑에(12-20 '산둥성에 칭다오가 있는 줄 몰라') */
    wireCrumbs(el);
    el.querySelectorAll('[data-z]').forEach(b => {
      b.onmouseenter = () => hoverZone(b.dataset.z); b.onmouseleave = () => hoverZone('');
      b.onclick = () => { const zz = zs.find(x => x[0] === b.dataset.z); if (zz) { selZone(zz[0]); stepIn({ mode: 'zone', id: zz[0], cc: zz[1], n: zz[2], c: zz[3], ph: zz[7], approx: zz[8] }, { lng: zz[5], lat: zz[4] }); } };
    });
    // 나라 안 찾기(12-20 대표 '여기서도 검색 가능하게'): 지역 이름은 바로 걸러 주고, 장소 이름은 검색 목록(처음 칠 때 한 번 받음)에서 이 나라 것만
    const inp = el.querySelector('.srch input'), ol = el.querySelector('ol');
    let tmr = 0;
    inp.oninput = () => { clearTimeout(tmr); tmr = setTimeout(async () => {
      const q = norm(inp.value);
      ol.querySelectorAll('li:not(.hit):not(.tzh)').forEach(li => { li.hidden = !!q && !norm(li.textContent).includes(q); });
      ol.querySelectorAll('li.hit, li.tzh').forEach(li => li.remove());
      if (q.length < 2) return;
      // 도시·여행지 이름 → 그 시·도('칭다오' → 산둥성). 누르면 그 시·도로 들어가서 그 도시 묶음으로 내려감
      const cityHits = zl.flatMap(z => (z.tzs || []).filter(t => norm(t[0]).includes(q)).map(t => ({ z, t }))).slice(0, 12);
      if (cityHits.length) ol.insertAdjacentHTML('afterbegin', `<li class="tzh hit">도시·여행지</li>` + cityHits.map(({ z, t }) => `<li class="hit"><button type="button" data-cz="${z.id}" data-ct="${escH(t[0])}"><span class="ni"></span><span><span class="nm">${escH(t[0])}</span><span class="mt">${escH(z.n)} · 장소 ${t[1]}곳</span></span></button></li>`).join(''));
      ol.querySelectorAll('[data-cz]').forEach(b => { b.onclick = async () => {
        const zz = zs.find(x => x[0] === b.dataset.cz); if (!zz) return;
        selZone(zz[0]); stepIn({ mode: 'zone', id: zz[0], cc: zz[1], n: zz[2], c: zz[3], ph: zz[7], approx: zz[8] }, { lng: zz[5], lat: zz[4] });
        for (let i = 0; i < 30; i++) { await new Promise(r => setTimeout(r, 100)); const h = [...(wl?.querySelectorAll('li.tzh') || [])].find(x => norm(x.textContent).startsWith(norm(b.dataset.ct))); if (h) { h.scrollIntoView({ block: 'start' }); break; } }
      }; });
      const idx = await searchIdx(); if (selCC !== cc || norm(inp.value) !== q) return;
      const hits = idx.filter(r => r[2] === cc && norm(r[1]).includes(q)).slice(0, 40);
      if (!hits.length) { if (![...ol.children].some(li => !li.hidden)) ol.insertAdjacentHTML('beforeend', '<li class="tzh hit">찾는 곳이 없어요</li>'); return; }
      ol.insertAdjacentHTML('beforeend', `<li class="tzh hit">장소 <small>${hits.length >= 40 ? '40곳 넘음' : hits.length + '곳'}</small></li>` + hits.map(r => { const zz = zs.find(x => x[0] === r[3]); return `<li class="hit"><button type="button" data-sp="${r[0]}" data-sz="${r[3]}"><span class="ni"></span><span><span class="nm">${escH(dispName(r[1]))}</span><span class="mt">${escH(zz?.[2] || '')}</span></span></button></li>`; }).join(''));
      ol.querySelectorAll('[data-sp]').forEach(b => { b.onclick = async () => {
        const zz = zs.find(x => x[0] === b.dataset.sz); if (!zz) return;
        selZone(zz[0]); stepIn({ mode: 'zone', id: zz[0], cc: zz[1], n: zz[2], c: zz[3], ph: zz[7], approx: zz[8] }, { lng: zz[5], lat: zz[4] });
        const list = await loadZonePts(zz[0]), p = list.find(x => x.id === b.dataset.sp); if (!p) return;
        await wlZone({ mode: 'zone', id: zz[0], cc, n: zz[2], c: zz[3], ph: zz[7], approx: zz[8] }); showCard(p, zz);
      }; });
    }, 180); };
  }
  const norm = t => String(t || '').toLowerCase().replace(/[\s·()（）,\-]/g, '');
  let _sidx = null;
  const searchIdx = async () => { if (!_sidx) { try { _sidx = await (await fetch('/data/world/index/search.json')).json(); } catch { _sidx = []; } } return _sidx; };
  // ---------- 카드 넘겨 보기(12-21 대표 '포인트 쭉쭉 눌러 가며 어떤 장소인지') ----------
  // 카드가 떠 있으면 위에 '‹ 이전 · 3/129 칭다오 · 다음 ›'. 키보드 ←→ 도 됨. 지도는 안 움직이고 카드만 바뀜
  let navCtx = null, curId = '';
  document.querySelectorAll('.wnav').forEach(x => x.remove()); const navGen = (window.__wnavGen = (window.__wnavGen || 0) + 1);   // 세계 지도를 다시 세우면(테마 바꿈 등) 앞의 단추 줄은 지움
  const navBar = document.createElement('div'); navBar.className = 'wnav'; navBar.hidden = true;
  navBar.innerHTML = '<button type="button" class="pv" aria-label="이전 장소">‹ 이전</button><span class="pos"></span><button type="button" class="nx" aria-label="다음 장소">다음 ›</button>';
  host.appendChild(navBar);
  const cardOpen = () => document.body.classList.contains('wl-card') || !!wl?.querySelector('.pc');
  function navDraw() {
    const on = !!navCtx && cardOpen() && !!curId; navBar.hidden = !on; if (!on) return;
    const sh = document.querySelector('.h2-sheet'); if (sh?.offsetWidth && innerWidth >= 900) navBar.style.left = `${Math.round(16 + sh.offsetWidth + 12)}px`; else navBar.style.left = '';   // 카드가 미끄러져 들어오는 중에도 맞게: 카드 폭 기준
    const ids = navCtx.ids, i = ids.indexOf(curId);
    navBar.querySelector('.pos').textContent = i >= 0 ? `${i + 1} / ${ids.length} · ${navCtx.label}` : navCtx.label;
    navBar.querySelector('.pv').disabled = i <= 0; navBar.querySelector('.nx').disabled = i < 0 || i >= ids.length - 1;
  }
  const navGo = d => { if (!navCtx || !cardOpen()) return; const ids = navCtx.ids, i = ids.indexOf(curId), j = i + d; if (i < 0 || j < 0 || j >= ids.length) return;
    const p = navCtx.list.find(x => x.id === ids[j]), zz = zs.find(x => x[0] === navCtx.zid); if (p && zz) showCard(p, zz, false); };
  navBar.querySelector('.pv').onclick = () => navGo(-1); navBar.querySelector('.nx').onclick = () => navGo(1);
  addEventListener('keydown', e => { if (navGen !== window.__wnavGen || !cardOpen() || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return; if (e.key === 'ArrowLeft') { navGo(-1); e.preventDefault(); } if (e.key === 'ArrowRight') { navGo(1); e.preventDefault(); } });
  new MutationObserver(() => navDraw()).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  addEventListener('hashchange', () => { const m = /^#\/map\/p\/([^/]+)/.exec(location.hash); if (m) curId = decodeURIComponent(m[1]); setTimeout(navDraw, 0); });
  const navCss = document.createElement('style'); navCss.textContent = `.wnav[hidden]{display:none!important}.wnav{position:fixed;z-index:45;top:62px;left:660px;display:flex;align-items:center;gap:6px;background:rgba(20,20,22,.92);color:#eee;border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:5px;font:13px/1.4 Pretendard,system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.35)}
.wnav button{all:unset;cursor:pointer;padding:6px 11px;border-radius:8px;font-weight:600}.wnav button:hover{background:rgba(255,255,255,.1)}.wnav button:disabled{opacity:.3;cursor:default;background:none}.wnav .pos{padding:0 6px;opacity:.8;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:46vw}.wnav button{white-space:nowrap}
@media (max-width:899px){.wnav{left:50%;transform:translateX(-50%);top:58px}}
.wcity{display:flex;gap:6px;overflow-x:auto;padding:0 12px 8px;scrollbar-width:none}.wcity button{all:unset;cursor:pointer;flex:none;font-size:13px;padding:6px 11px;border-radius:9px;border:1px solid rgba(127,127,127,.35);white-space:nowrap}.wcity button small{opacity:.6;font-size:12px}.wcity button.on{border-color:currentColor;font-weight:700}
.wl li.tzh.oth{display:flex;align-items:center;gap:6px}.wl li.tzh.oth .othb{all:unset;cursor:pointer;margin-left:auto;font-size:12px;padding:3px 9px;border:1px solid rgba(127,127,127,.4);border-radius:8px}.wl li.far{opacity:.7}.wl .mt b.km{font-weight:700}
.wpv{pointer-events:none}.wpv .maplibregl-popup-content{padding:0;border-radius:10px;overflow:hidden;background:#1b1b1d;color:#eee;box-shadow:0 6px 18px rgba(0,0,0,.4)}.wpv .maplibregl-popup-tip{display:none}.wpv img{display:block;width:200px;height:120px;object-fit:cover}.wpv b{display:block;padding:6px 9px 8px;font:600 13px/1.35 Pretendard,system-ui,sans-serif;max-width:200px}`;
  document.head.appendChild(navCss);
  // 점에 마우스를 대면 사진·이름 미리보기(누르기 전에 훑어보기) — 마우스 있는 화면만
  if (matchMedia('(hover: hover)').matches) {
    let pv = null, pvId = '';
    map.on('mousemove', 'wp-dot', e => { const ft = e.features?.[0]; if (!ft || ft.properties.id === pvId) return; pvId = ft.properties.id;
      if (!el0City() && selZ && wl?._cities?.length) return;   // 시·도 단계만 미리보기 없음(옆 도시 점도 미리보기는 됨)
      pv?.remove(); pv = null; const t = ft.properties.t, id0 = pvId, ll = ft.geometry.coordinates, nm = ft.properties.n;
      // 12-22 대표 영상 '빈 검은 네모': 사진을 받기 전에 창부터 띄워 한동안 빈 상자였음 → 사진을 다 받은 뒤 띄움(0.6초 넘게 걸리면 이름만)
      const show = ok => { if (pvId !== id0) return; pv?.remove(); pv = new window.maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 12, className: 'wpv', maxWidth: '220px' }).setLngLat(ll)
        .setHTML(`${ok ? `<img src="${escH(thumb(t, 250))}" alt="">` : ''}<b>${escH(nm)}</b>`).addTo(map); };
      if (!t) { show(false); return; }
      const im = new Image(); let done = false; const fin = ok => { if (done) return; done = true; show(ok); };
      im.onload = () => fin(true); im.onerror = () => fin(false); im.src = thumb(t, 250); if (im.complete && im.naturalWidth) fin(true); else setTimeout(() => { if (!done) { show(false); setTimeout(() => { if (im.complete && im.naturalWidth && pvId === id0) { done = true; show(true); } }, 1500); } }, 600); });
    map.on('mouseleave', 'wp-dot', () => { pv?.remove(); pv = null; pvId = ''; });
  }
  const el0City = () => wl?._city || null;
  // 도시 파일(tools/city_bounds.py) · 도시 경계선 층(12-21 대표 '어디부터 칭다오인지 경계가 안 보임')
  const _cityc = new Map();
  const cityFile = async (cc, zid) => { const k = `${cc}/${zid}`; if (!_cityc.has(k)) _cityc.set(k, zoneCities(zid)); return _cityc.get(k); };   // 나라 묶음(tools/pack_world.py, 12-21 파일 수 한도)
  // 12-22 도시 경계도 미리 자른 조각(세계 도시 전부, ck = 지역|도시) — 고른 지역·도시만 거름
  const kSrc = () => { if (!map.getSource('wcities')) map.addSource('wcities', { type: 'vector', tiles: ['gt://k/{z}/{x}/{y}'], minzoom: 2, maxzoom: 8, promoteId: { k: 'ck' } }); };
  function cityLine(g, ck = '') {
    selGeom = g;   // 12-21: 카드 열 때 이 도시가 통째로 빈 곳에 들어오게(revealUnderCard)
    const flt = ['==', ['get', 'ck'], g && ck ? ck : ''];
    kSrc();
    if (!map.getLayer('wcity-line')) {
      map.addLayer({ id: 'wcity-fill', type: 'fill', source: 'wcities', 'source-layer': 'k', filter: flt, paint: { 'fill-color': '#d4af37', 'fill-opacity': 0.07 } }, map.getLayer('wp-dot') ? 'wp-dot' : undefined);
      map.addLayer({ id: 'wcity-line', type: 'line', source: 'wcities', 'source-layer': 'k', filter: flt, layout: { 'line-join': 'round' }, paint: { 'line-color': '#d4af37', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1.5, 11, 2.5], 'line-opacity': 0.95 } }, map.getLayer('wp-dot') ? 'wp-dot' : undefined);
    } else { map.setFilter('wcity-fill', flt); map.setFilter('wcity-line', flt); }
    window.__sinkUnderWater?.();
    // 도시를 고르면 시·도 금색 테두리·칠은 흐리게(칭다오만 골라진 걸로 보이게, 12-21) — 풀면 원래대로
    if (map.getLayer('wr-sel')) { map.setPaintProperty('wr-sel', 'line-width', g ? 1.2 : 2); map.setPaintProperty('wr-sel', 'line-opacity', g ? 0.5 : ['interpolate', ['linear'], ['zoom'], 8, 0.95, 9.5, 0]); }
    if (map.getLayer('wr-self')) map.setPaintProperty('wr-self', 'fill-opacity', g ? 0 : ['interpolate', ['linear'], ['zoom'], 8, 0.08, 9.5, 0]);
  }
  // 점 보이기(12-21 대표 '시·도에선 점 말고 지역이 눌리게'): 시·도 단계 = 그 시·도 점만 흐리게(누르기 안 됨), 도시 단계 = 그 도시 점만 또렷이
  function dotsMode() {
    if (!map.getLayer('wp-dot')) return;
    const c = wl?._city, parted = !!wl?._cities?.length && !!selZ;
    const op = wpOp(selZ);   // 12-21 대표 '반투명하게 하지 말라니까': 점은 늘 또렷하게(누를 수 있는지는 이름표·눌림으로 구분)
    map.setPaintProperty('wp-dot', 'circle-opacity', op);
    if (map.getLayer('wp-label')) map.setPaintProperty('wp-label', 'text-opacity', c ? ['case', ['in', ['get', 'id'], ['literal', [...c.ids]]], 1, ['step', ['zoom'], 0, 12, 0.6]] : parted ? 0 : 1);   // 12-23: 고른 도시 밖 점도 크게 확대하면 이름이 보여야 무슨 점인지 앎
  }
  // 시·도 안 도시 나눔(12-21 대표 '산둥성에 마우스를 대면 지역별로 나눠지게'): 옅은 점선 + 이름, 대면 밝게, 누르면 그 도시로
  let citiesHover = '', cityHi = '';
  // 12-22: 시가 150개 넘는 지역(브라질 미나스제라이스 853개)은 멀리서 이름 853개를 매번 자리 다툼시키느라 버벅임 → 멀리선 장소 있는 시 이름만, 확대 7.5부터 전부
  const CITY_TXT = n => n > 150 ? ['step', ['zoom'], ['case', ['>', ['get', 'c'], 0], ['get', 'k'], ''], 7.5, ['get', 'k']] : ['get', 'k'];
  function citiesLayer(CS, onPick, early) {
    const nG = (CS || []).filter(c => c.g).length, zf = ['==', ['get', 'z'], nG || early ? selZ : ''];   // 경계 있는 도시만 조각에 있음
    const labs = (CS || []).map(c => ({ type: 'Feature', properties: { k: c.k, n: c.ids.size ? `${c.k} ${c.ids.size}` : c.k, c: c.ids.size }, geometry: { type: 'Point', coordinates: [c.lon, c.lat] } }));
    if (map.getLayer('wcities-hit') && cityHi) { hovSet('wcities', cityHi, ''); cityHi = ''; }
    if (map.getLayer('wcities-label')) map.setLayoutProperty('wcities-label', 'text-field', CITY_TXT(nG));
    if (!map.getLayer('wcities-hit')) {
      kSrc();
      map.addSource('wcitlab', { type: 'geojson', data: { type: 'FeatureCollection', features: labs }, ...PT });
      map.addLayer({ id: 'wcities-hit', 'source-layer': 'k', filter: zf, type: 'fill', source: 'wcities', paint: { 'fill-color': '#000', 'fill-opacity': 0.001 } });
      map.addLayer({ id: 'wcities-hover', 'source-layer': 'k', filter: zf, type: 'fill', source: 'wcities', paint: { 'fill-color': GOLD, 'fill-opacity': HOV(0.22) } });
      map.addLayer({ id: 'wcities-line', 'source-layer': 'k', filter: zf, type: 'line', source: 'wcities', layout: { 'line-join': 'round' }, paint: { 'line-color': light ? '#1f1f1f' : '#ffffff', 'line-width': 1.1, 'line-opacity': 0.6 } });
      map.addLayer({ id: 'wcities-hline', 'source-layer': 'k', filter: zf, type: 'line', source: 'wcities', layout: { 'line-join': 'round' }, paint: { 'line-color': GOLD, 'line-width': 2.2, 'line-opacity': HOV(1) } });
      map.addLayer({ id: 'wcities-label', type: 'symbol', source: 'wcitlab', maxzoom: 11, layout: { 'text-field': CITY_TXT(nG),   /* 12-21 대표: 지도엔 이름만, 장소 수는 왼쪽 판에만 */ 'text-size': 13, 'text-font': ['Noto Sans Bold'], 'text-allow-overlap': false, 'text-padding': 4 },
        paint: { 'text-color': light ? '#202124' : '#f1f1f1', 'text-opacity': ['case', ['>', ['get', 'c'], 0], 1, 0.6], 'text-halo-color': light ? 'rgba(255,255,255,.92)' : 'rgba(17,20,24,.92)', 'text-halo-width': 1.8 } });
      map.on('mousemove', 'wcities-hit', e => { const p0 = e.features?.[0]?.properties, k = p0?.k || '', ck = p0?.ck || ''; if (k === citiesHover) return; citiesHover = k; hovSet('wcities', cityHi, wl?._city?.k === k ? '' : ck); cityHi = wl?._city?.k === k ? '' : ck; map.getCanvas().style.cursor = k ? 'pointer' : ''; });
      map.on('mouseleave', 'wcities-hit', () => { citiesHover = ''; hovSet('wcities', cityHi, ''); cityHi = ''; map.getCanvas().style.cursor = ''; });
      map.on('click', 'wcities-hit', e => {   // 장소 점을 누른 거면 그쪽(카드)이 먼저
        if (wl?._city && map.queryRenderedFeatures([[e.point.x - 10, e.point.y - 10], [e.point.x + 10, e.point.y + 10]], { layers: ['wp-dot', 'wp-label'].filter(id => map.getLayer(id)) }).some(x => wl._city.ids.has(x.properties.id) || (() => { const q = map.project(x.geometry.coordinates); return Math.hypot(q.x - e.point.x, q.y - e.point.y) <= 5; })())) return;   // 지금 도시 점, 또는 옆 도시 점을 정확히 누른 거면 카드가 먼저
        const k = e.features?.[0]?.properties.k; if (k && wl?._city?.k !== k) wl?._setCity?.(k); });
    } else { for (const id of ['wcities-hit', 'wcities-hover', 'wcities-line', 'wcities-hline']) map.setFilter(id, zf); map.getSource('wcitlab').setData({ type: 'FeatureCollection', features: labs }); }
    // 고른 도시는 이름·점선을 빼고(금색 경계가 대신), 나머지 도시는 그대로
    const sel = wl?._city?.k || '';
    map.setFilter('wcities-label', ['!=', ['get', 'k'], sel]);
    window.__sinkUnderWater?.();
    // 12-21 대표 '바오디구가 두 번': 도시 칸이 보이는 동안 그 칸 안의 바탕 지도 도시·마을 이름은 숨김(우리 이름표와 겹침). 칸 밖 이름은 그대로
    // 도시 853개 모양 대신 그 지역 모양 하나로(도시가 지역을 빈틈없이 나누므로 같은 곳, 바탕 이름 검사가 훨씬 가벼움)
    const zg = nG ? regData?.features?.find(x => x.properties.zid === selZ)?.geometry : null;
    const polys = zg ? (zg.type === 'Polygon' ? [zg.coordinates] : zg.coordinates) : nG ? CS.filter(c => c.g).flatMap(c => c.g.type === 'Polygon' ? [c.g.coordinates] : c.g.type === 'MultiPolygon' ? c.g.coordinates : []) : [];
    const bf = (window.__baseLabF ||= {});
    for (const id of ['label_city', 'label_town']) {
      if (!map.getLayer(id)) continue;
      if (!(id in bf)) bf[id] = map.getFilter(id) || null;
      const out = polys.length ? ['!', ['within', { type: 'MultiPolygon', coordinates: polys }]] : null;
      try { map.setFilter(id, out ? (bf[id] ? ['all', bf[id], out] : out) : bf[id]); } catch { /* 바탕 지도 바뀜 */ }
    }
  }
  async function wlZone(f) {
    const el = wlEl();
    el._cities = null; el._city = null; el._setCity = null; el._hd0 = null; el._bc0 = null; el._hero0 = null; navCtx = null; if (map.getLayer('wcity-line')) cityLine(null);   // 앞 지역의 도시 보기 흔적 지우기
    if (map.getLayer('wp-label')) map.setPaintProperty('wp-label', 'text-opacity', 1);
    el.innerHTML = `${crumbs(f.cc, f.n)}<div class="hd"><div style="flex:1"><h2>${escH(f.n)}</h2><div class="sub">불러오는 중…</div></div><button type="button" class="zoom">이 지역 크게 보기</button><button type="button" class="fold" aria-label="목록 접기">접기</button></div><div class="srch srw"><input type="search" enterkeyhint="search" autocomplete="off" placeholder="${escH(f.n)}에서 장소 찾기" aria-label="${escH(f.n)}에서 장소 찾기">${actsButton()}</div><ol></ol>`;
    wireActs(el);
    wireCrumbs(el);
    el.querySelector('.zoom').onclick = () => { const zz = zs.find(x => x[0] === f.id); stepIn({ ...f, mode: 'zoomzone' }, zz ? { lng: zz[5], lat: zz[4] } : map.getCenter()); };
    const list = (await loadZonePts(f.id)).slice();   // 원본(유명도 순)은 그대로 두고 소제목 순으로 다시 세움
    const ranked = list.slice();
    if (selZ !== f.id) return;
    setScope(list, f.n);   // 필터 창 숫자 = 이 지역 장소 수
    const withXY = list.filter(p => p.lat != null).length;
    el.querySelector('.sub').textContent = `장소 ${list.length}곳 · 지도에 점 ${withXY}곳${withXY < list.length ? ` · 나머지 ${list.length - withXY}곳은 아직 지도에 점이 없어요` : ''}`;
    if (!list.length) { el.querySelector('.sub').textContent = '아직 장소를 모으는 중이에요'; el.querySelector('ol').innerHTML = '<li class="tzh">이 지역은 아직 GONOGO가 확인한 장소가 없어요. 곧 채울게요.</li>'; }
    // 여행지역(뮤즈 '○○권')이 여럿이면 소제목으로 묶음(12-20 대표: 지역 칸은 시·도, 권 이름은 그 안 묶음으로)
    const gk = p => p.sg || p.tz || '';   // 소제목: 시·군(한국, 뮤즈 40차) → 없으면 여행지역(권)
    const tzs = [...new Set(list.map(gk))];
    if (tzs.length > 1) { const cnt = new Map(tzs.map(t => [t, list.filter(x => gk(x) === t).length])); tzs.sort((a, b) => (!a) - (!b) || cnt.get(b) - cnt.get(a)); const ord = new Map(tzs.map((t, i) => [t, i])); list.sort((a, b) => ord.get(gk(a)) - ord.get(gk(b))); }   // 장소 많은 소제목부터, '그 밖'은 맨 뒤
    let lastTz = null;
    el.querySelector('ol').innerHTML = list.map(p => `${tzs.length > 1 && gk(p) !== lastTz ? `<li class="tzh">${escH((lastTz = gk(p)) || '그 밖')} <small>${list.filter(x => gk(x) === lastTz).length}</small></li>` : ''}<li data-a="${escH(p.a || '')}" data-e="${easyOf(p)}"><button type="button" data-p="${p.id}">${p.ph?.[0] ? `<img loading="lazy" src="${escH(thumb(p.ph[0].u, 120))}" alt="">` : '<span class="ni"></span>'}<span><span class="nm">${escH(dispName(p.n))}</span><span class="mt">${escH(KN[p.g] || '')}${p.lat == null ? ' · 지도 위치 없음' : ''}${p.l ? ' · ' + escH(p.l.slice(0, 40)) : ''}</span></span></button></li>`).join('');
    // ---------- 도시 보기(12-21 대표 '칭다오 가는데 산둥성 전체가 나와서 칭다오 것이 묻힘') ----------
    // 도시 = 장소의 여행권(tz) 이름에서 뽑은 도시(칭다오권·칭다오·산둥 → 칭다오). 권 이름이 거칠어서(산둥성에 '난닝권'이 섞임) 이름만 믿지 않고
    // 그 도시 장소들의 가운데 지점에서 50km 안을 그 도시로 봄. 좌표 없는 곳은 권 이름이 같으면 그 도시에 넣음.
    { const ckey = t => String(t || '').replace(/[(（].*$/, '').split('·')[0].replace(/권$/, '').trim();
      const base = String(f.n).replace(/(특별자치도|특별자치시|광역시|특별시|성|도|주|현|부|구|시)$/, '');
      const med = a => { const b = a.slice().sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
      const grp = new Map();
      for (const p of ranked) { const k = p.sg ? '' : ckey(p.tz); if (!k || k === base || k.length < 2) continue; if (!grp.has(k)) grp.set(k, []); grp.get(k).push(p); }
      const R = 50; let cities = [];
      const pre = await cityFile(f.cc, f.id); if (selZ !== f.id) return;
      if (pre?.length) cities = pre.map(c => ({ k: c.k, lat: c.lat, lon: c.lon, ids: new Set(c.ids), g: c.g }));   // tools/city_bounds.py: 실제 시(市) 경계 + 그 안 장소
      else for (const [k, ps] of grp) { const xy = ps.filter(p => p.lat != null); if (xy.length < 2) continue;
        const c = { k, lat: med(xy.map(p => p.lat)), lon: med(xy.map(p => p.lon)) };
        c.ids = new Set(ranked.filter(p => (p.lat != null ? km(c.lat, c.lon, p.lat, p.lon) <= R : ckey(p.tz) === k)).map(p => p.id));
        if (c.ids.size >= 5) cities.push(c); }
      cities.sort((a, b) => b.ids.size - a.ids.size);
      const CS = cities;   // 지도엔 전부(빈틈없는 나눔), 단추 줄엔 장소 있는 곳만 8개
      if (CS.length) {
        el.querySelector('.srch').insertAdjacentHTML('afterend', `<div class="wcity" role="group" aria-label="도시로 좁히기"><button type="button" data-city="" class="on">${escH(f.n)} 전체 <small>${ranked.length}</small></button>${CS.filter(c => c.ids.size).slice(0, 8).map(c => `<button type="button" data-city="${escH(c.k)}">${escH(c.k)} <small>${c.ids.size}</small></button>`).join('')}</div>`);
        const ol = el.querySelector('ol');
        const allLis = [...ol.querySelectorAll('li')];   // 처음 그린 '전체' 목록(소제목 포함)
        const setCity = (k, opt = {}) => {
          const c = CS.find(x => x.k === k) || null; el._city = c;
          el.querySelectorAll('.wcity [data-city]').forEach(b => b.classList.toggle('on', b.dataset.city === (c?.k || '')));
          ol.querySelectorAll('li:not(.dsli)').forEach(li => li.remove());
          if (!c) { allLis.forEach(li => ol.appendChild(li)); }
          else {
            const dist = p => (p.lat != null ? km(c.lat, c.lon, p.lat, p.lon) : null);
            const mem = ranked.filter(p => c.ids.has(p.id)).sort((a, b) => (dist(a) ?? 1e9) - (dist(b) ?? 1e9));
            const oth = ranked.filter(p => !c.ids.has(p.id)).sort((a, b) => (dist(a) ?? 1e9) - (dist(b) ?? 1e9));
            const row = (p, far) => { const d = dist(p); const li = allLis.find(x => x.querySelector(`[data-p="${p.id}"]`)); if (!li) return null; const n = li.cloneNode(true); n.classList.toggle('far', !!far); const mt = n.querySelector('.mt'); if (mt && d != null) mt.innerHTML = `<b class="km">${d < 10 ? d.toFixed(1) : Math.round(d)}km</b> · ${mt.innerHTML}`; return n; };
            mem.forEach(p => { const n = row(p); if (n) ol.appendChild(n); });
            if (oth.length) { const h = document.createElement('li'); h.className = 'tzh oth'; h.innerHTML = `${escH(f.n)} 다른 곳 <small>${oth.length} · ${escH(c.k)}에서 멀어요</small> <button type="button" class="othb">펼치기</button>`; ol.appendChild(h);
              oth.forEach(p => { const n = row(p, true); if (n) { n.hidden = true; n.classList.add('othi'); ol.appendChild(n); } });
              h.querySelector('.othb').onclick = () => { const open = h.classList.toggle('open'); ol.querySelectorAll('.othi').forEach(x => (x.hidden = !open)); h.querySelector('.othb').textContent = open ? '접기' : '펼치기'; }; }
          }
          wireRows(); el._actsList?.();
          // 위 사진 줄(꼭 가 볼 곳·이번 달)도 그 도시 것만
          ol.querySelectorAll('.dsli [data-tp]').forEach(b => { if (b.classList.contains('hpl')) return; b.style.display = c && !c.ids.has(b.dataset.tp) ? 'none' : ''; });
          ol.querySelectorAll('.dsli .rail').forEach(r => { const h = r.previousElementSibling; const any = [...r.children].some(x => x.style.display !== 'none'); r.style.display = any ? '' : 'none'; if (h?.tagName === 'H3') h.style.display = any ? '' : 'none'; });
          // 제목도 도시로: '칭다오' + '산둥성 안 · 장소 127곳'
          const h2 = el.querySelector('.hd h2'), sub = el.querySelector('.hd .sub'), ht = el.querySelector('.dsli .ht');
          el._hd0 ||= { h2: h2?.textContent, sub: sub?.textContent, b: ht?.querySelector('b')?.textContent, s: ht?.querySelector('span')?.textContent };
          if (h2) h2.textContent = c ? c.k : el._hd0.h2;
          if (sub) sub.textContent = c ? `${f.n} 안 · ${c.g ? `${c.k} 시 경계 안` : `${c.k} 중심 ${R}km`} · 장소 ${c.ids.size}곳 · 가까운 순` : el._hd0.sub;
          // 큰 사진도 그 도시 장소 사진으로(웨이팡인데 칭다오 잔교가 뜨던 것)
          const hImg = el.querySelector('.dsli .hero > img'), hpl = el.querySelector('.dsli .hpl');
          if (hImg) { el._hero0 ??= { src: hImg.src, o: hImg.dataset.o, pid: hpl?.dataset.tp, txt: hpl?.innerHTML };
            const hp = c ? ranked.find(p => c.ids.has(p.id) && p.ph?.length && !/\.(png|svg)(\?|$)/i.test(p.ph[0].u)) : null;
            const hBox = hImg.closest('.hero'); if (hBox) hBox.style.display = c && !hp ? 'none' : '';   // 12-22 대표 '우레이 카운티에 마룬벨스(핏킨 카운티) 사진': 그 도시에 사진 있는 장소가 없으면 큰 사진을 숨김(다른 곳 사진을 남겨 두지 않음)
            if (c && hp) { hImg.src = thumb(hp.ph[0].u, 960); hImg.dataset.o = hp.ph[0].u; if (hpl) { hpl.dataset.tp = hp.id; hpl.innerHTML = hpl.innerHTML.replace(/<\/svg>.*?<b>/, `</svg>${escH(dispName(hp.n))}<b>`); } }
            else if (!c) { hImg.src = el._hero0.src; hImg.dataset.o = el._hero0.o; if (hpl) { hpl.dataset.tp = el._hero0.pid; hpl.innerHTML = el._hero0.txt; } } }
          const all = el.querySelector('.dsli h3.all'); el._hd0.all ??= all?.textContent; if (all) all.textContent = c ? `${c.k} 장소 ${c.ids.size} · 가까운 순` : el._hd0.all;
          if (ht) { ht.querySelector('b').textContent = c ? c.k : el._hd0.b; ht.querySelector('span').textContent = c ? `${f.n} 안 · ${c.g ? `${c.k} 시 경계 안` : `${c.k} 중심 ${R}km`} 장소 ${c.ids.size}곳` : el._hd0.s;   /* 12-22 피클: '두바이 토후국 · 장소 63곳'이 토후국 전체 67과 다른 숫자처럼 보이던 것 */ }
          // 지도: 그 도시 장소만 또렷이, 나머지는 흐리게 + 그 도시가 화면에 차게
          dotsMode();
          cityLine(c?.g || null, c ? `${selZ}|${c.k}` : ''); citiesLayer(CS);
          // 위 경로: 세계 › 중국 › 산둥성 › 칭다오 (산둥성을 누르면 도시 보기 풀림)
          const bc = el.querySelector('.bc'); el._bc0 ??= bc?.innerHTML;
          if (bc) { bc.innerHTML = el._bc0; if (c) { const b = bc.querySelector('b'); if (b) b.outerHTML = `<button type="button" data-go="zone">${escH(f.n)}</button><i>›</i><b>${escH(c.k)}</b>`; } wireCrumbs(el); bc.querySelector('[data-go="zone"]')?.addEventListener('click', e => { e.stopPropagation(); setCity(''); }); }
          if (c && opt.fit !== false) { const flat = []; const walk = x => (typeof x[0] === 'number' ? flat.push(x) : x.forEach(walk)); if (c.g) mainPts(c.g).forEach(q => flat.push(q));
            const pts = flat.length > 2 ? flat : ranked.filter(p => c.ids.has(p.id) && p.lat != null).map(p => [p.lon, p.lat]);
            if (pts.length >= 2) fit(pts, 12, true, 5); else map.flyTo({ center: [c.lon, c.lat], zoom: 10, pitch: 0, duration: 900 }); }
          navSet();
        };
        el.querySelectorAll('.wcity [data-city]').forEach(b => b.onclick = () => setCity(b.dataset.city));
        el._setCity = setCity; el._cities = CS;
        citiesLayer(CS); dotsMode();   // 시·도를 고르면 안의 도시가 나뉘어 보이고 점은 흐리게
      }
    }
    // 12-22 대표 '왜 1군데만 나오냐, 찍은 포인트와 거리도 작게, 가까운 곳 10군데 정도': 장소 카드가 열려 있으면 목록 맨 위에
    // '이 근처 10곳'(군·시 경계와 상관없이 이 지역 안에서 그 장소에서 가까운 순, 거리 작게). 카드를 닫으면 지움
    el._near = pid => {
      const ol = el.querySelector('ol'); if (!ol) return;
      ol.querySelectorAll('.nearh, .neari').forEach(x => x.remove());
      ol.querySelectorAll('.nearhide').forEach(x => { x.classList.remove('nearhide'); x.style.display = ''; });
      const p0 = pid && ranked.find(p => p.id === pid); if (!p0 || p0.lat == null) return;
      // 카드가 열려 있는 동안: 그 장소 한 줄(카드와 같음)과 '○○ 장소 1 · 가까운 순' 제목은 숨김(같은 것이 두 번)
      const hide = x => { if (x) { x.classList.add('nearhide'); x.style.display = 'none'; } };
      hide(ol.querySelector('.dsli h3.all'));
      ol.querySelectorAll(`li:not(.dsli) [data-p="${CSS.escape(pid)}"]`).forEach(b => hide(b.closest('li')));
      const near = ranked.filter(p => p.id !== pid && p.lat != null).map(p => [p, km(p0.lat, p0.lon, p.lat, p.lon)]).sort((a, b) => a[1] - b[1]).slice(0, 10);
      if (!near.length) return;
      const src = id => [...ol.querySelectorAll('li:not(.nearh):not(.neari)')].find(li => li.querySelector(`[data-p="${CSS.escape(id)}"]`));
      const h = document.createElement('li'); h.className = 'tzh nearh'; h.innerHTML = `이 근처 ${near.length}곳 <small>${escH(dispName(p0.n))}에서 가까운 순</small>`;
      const rows = near.map(([p, d]) => { const li = src(p.id); if (!li) return null; const n = li.cloneNode(true); n.hidden = false; n.classList.remove('far', 'othi'); n.classList.add('neari');
        const mt = n.querySelector('.mt'); if (mt) { mt.querySelector('.km')?.remove(); mt.innerHTML = `<b class="km">${d < 10 ? d.toFixed(1) : Math.round(d)}km</b> · ${mt.innerHTML.replace(/^\s*·\s*/, '')}`; } return n; }).filter(Boolean);
      const at = [...ol.children].find(li => !li.classList.contains('dsli')) || null;
      ol.insertBefore(h, at); rows.forEach(r => ol.insertBefore(r, at));
      wireRows();
    };
    // 여행지 한 장(12-20 저녁 대표 '옆 판을 시안처럼'): 맨 위 큰 사진 + 꼭 가 볼 곳(유명·사진 순) + 이번 달 좋은 곳(금색) → 그 아래 전체 목록
    { const mon = new Date().getMonth() + 1, zz = zs.find(x => x[0] === f.id);
      // 사진 고르기: 뮤즈가 장면을 확인한 사진(한국어 설명)·jpg 먼저, png(도표·지도가 많음)는 뒤로 — 표지판·지도 그림이 맨 위에 뜨던 것(12-20)
      const good = x => /[가-힣]/.test(x.w || '') ? 2 : /\.png(\?|$)/i.test(x.u) ? -1 : 0;
      const pick = p => { const b = (p.ph || []).slice().sort((a, c) => good(c) - good(a))[0]; return b ? { ...p, ph: [b, ...(p.ph || []).filter(x => x !== b)] } : p; };
      const zm = await zoneMeta(f.cc, f.id);   // 뮤즈 41차가 고른 대표 사진·꼭 가 볼 곳 순서가 있으면 그것부터
      if (selZ !== f.id) return;
      const withPh = ranked.filter(p => p.ph?.length).map(p => zm?.top?.includes(p.id) ? p : pick(p)).map((p, i) => ({ p, i, g: good(p.ph[0]), t: zm?.top ? zm.top.indexOf(p.id) : -1 }))
        .sort((a, c) => ((c.t >= 0) - (a.t >= 0)) || (a.t >= 0 && c.t >= 0 ? a.t - c.t : 0) || (c.g > 0) - (a.g > 0) || a.i - c.i).map(x => x.p);
      const top = withPh.slice(0, zm?.top ? Math.max(8, zm.top.length) : 8), now = withPh.filter(p => (p.m || []).includes(mon)).slice(0, 8);
      // 12-22 대표 결정(뮤즈 검수 두바이): '이번 달 좋은 곳'이 전부 '꼭 가 볼 곳'에 이미 있으면 한 칸만(사진에 '${mon}월' 표시가 붙어 있음)
      const tile = p => `<button type="button" class="tl" data-tp="${p.id}"><span class="ti"><img loading="lazy" src="${escH(thumb(p.ph[0].u, 500))}" data-o="${escH(p.ph[0].u)}" alt="">${(p.m || []).includes(mon) ? `<em>${mon}월</em>` : ''}${p.lat == null ? '<u>위치 확인 중</u>' : ''}</span><span class="tn">${escH(dispName(p.n))}</span><span class="tk"><i style="background:${KIND_COLOR[p.g] || KIND_COLOR.sight}"></i>${escH(KN[p.g] || '')}</span></button>`;
      const hero = zm?.hero?.u ? { ph: [zm.hero] } : top[0];
      const heroP = zm?.hero?.u ? ranked.find(x => x.id === zm.hero.pid) : top[0];   // 대표 사진이 찍힌 장소(이름표 · 누르면 카드와 위치)
      const ds = `<li class="dsli">${hero ? `<div class="hero"><img src="${escH(thumb(hero.ph[0].u, 960))}" data-o="${escH(hero.ph[0].u)}" alt="">${heroP ? `<button type="button" class="hpl" data-tp="${heroP.id}"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>${escH(dispName(heroP.n))}<b>›</b></button>` : ''}<div class="ht"><b>${escH(f.n)}</b><span>장소 ${ranked.length}곳${now.length ? ` · ${mon}월에 좋은 곳 ${ranked.filter(p => (p.m || []).includes(mon)).length}` : ''}</span></div></div>` : ''}
${top.length ? `<h3>꼭 가 볼 곳</h3><div class="rail">${top.map(tile).join('')}</div>` : ''}
${now.length && !now.every(p => top.includes(p)) ? `<h3><i class="gdd"></i>${mon}월에 좋은 곳</h3><div class="rail">${now.map(tile).join('')}</div>` : ''}
<h3 class="all">전체 장소 ${ranked.length}</h3></li>`;
      const olx = el.querySelector('ol'); olx.insertAdjacentHTML('afterbegin', ds); olx.scrollTop = 0;
      // 사진 줄 작은 판정 표시(12-20 대표): 여행 날짜 기준 적기·가능·주의·불가
      const badge = async () => { const W = await import('./world_judge.js?v=20261231143923'); const uniq = [...new Map([...top, ...now].map(p => [p.id, p])).values()]; const m = await W.judgeMany(uniq, undefined, f.id); if (selZ !== f.id) return; olx.querySelectorAll('.dsli [data-tp]').forEach(b => { b.querySelector('.jb')?.remove(); const lv = m[b.dataset.tp]; if (lv === '실내') b.querySelector('.ti')?.insertAdjacentHTML('beforeend', '<i class="jb jb-in" title="실내 시설이라 날씨 영향이 거의 없어요">실내</i>'); else if (/^시즌/.test(lv)) b.querySelector('.ti')?.insertAdjacentHTML('beforeend', `<i class="jb jb-in" title="시즌 밖이라 판정하지 않습니다">${lv}</i>`); else if (lv) b.querySelector('.ti')?.insertAdjacentHTML('beforeend', `<i class="jb" style="background:${W.LV_COLOR[lv]}" title="${W.dateLabel(W.tripDate())} 날씨 판정">${W.dateLabel(W.tripDate()).replace(/^\d+\//, '')} ${W.GW[lv]}</i>`);   /* 어느 날 판정인지 같이(12-21: 날짜 없이 '불가'만 떠서 오늘 카드와 엇갈려 보임) */ }); };
      badge(); olx._badge = badge;
      olx.querySelectorAll('.dsli img').forEach(im => { im.onerror = () => { if (im.dataset.o && im.src !== im.dataset.o) im.src = im.dataset.o; }; });
      olx.querySelectorAll('[data-tp]').forEach(b => { b.onmouseenter = () => { hoverPlace(b.dataset.tp); if (!wl?.querySelector('.pc')) markPlace(ranked.find(x => x.id === b.dataset.tp), false); }; b.onmouseleave = () => { hoverPlace(''); if (!wl?.querySelector('.pc')) { selMk?.remove(); selMk = null; } }; b.onclick = () => { const p = ranked.find(x => x.id === b.dataset.tp); if (p && zz) showCard(p, zz); }; });
    }
    // 종목 고르기(world_acts.js): 고른 세부 종목만 목록에 — 소제목은 아래 항목이 다 숨으면 같이 숨김
    const actsList = () => { const on = filtering(); let head = null, any = false;
      for (const li of el.querySelectorAll('ol li')) { if (li.classList.contains('dsli')) continue; if (li.classList.contains('tzh')) { if (head) head.classList.toggle('wa-off', on && !any); head = li; any = false; continue; } const ok = !on || rowOk(li.dataset.a, li.dataset.e); li.classList.toggle('wa-off', !ok); any ||= ok; }
      if (head) head.classList.toggle('wa-off', on && !any); };
    actsList(); el._actsList = actsList;
    const zin = el.querySelector('.srch input');   // 지역 안 장소 찾기: 이름·한 줄 설명으로 거르고, 비는 소제목은 숨김
    zin.oninput = () => { const q = norm(zin.value), lis = [...el.querySelectorAll('ol li')];
      let head = null, any = false;
      for (const li of lis) { if (li.classList.contains('dsli')) { li.hidden = !!q; continue; } if (li.classList.contains('tzh')) { if (head) head.hidden = !!q && !any; head = li; any = false; continue; } const ok = !q || norm(li.textContent).includes(q); li.hidden = !ok; any = any || ok; }
      if (head) head.hidden = !!q && !any; };
    function wireRows() { el.querySelectorAll('ol li:not(.dsli) [data-p]').forEach(b => {
      b.onmouseenter = () => hoverPlace(b.dataset.p); b.onmouseleave = () => hoverPlace('');
      b.onclick = async () => {
        const p = list.find(x => x.id === b.dataset.p); if (!p) return;
        const zz = zs.find(x => x[0] === f.id);
        const q = p.lat != null ? p : { ...p, lat: zz?.[4], lon: zz?.[5], l: (p.l ? p.l + ' · ' : '') + '위치는 지역 대표점' };
        if (p.lat != null && !map.getBounds().contains([p.lon, p.lat])) map.easeTo({ center: [p.lon, p.lat], duration: 600 });
        void q; showCard(p, zz);
      };
    }); }
    wireRows();
    // 카드 '‹ 이전 · 다음 ›' 순서 = 지금 목록에 보이는 순서(도시·종목 거르기 반영)
    function navSet() { navCtx = { zid: f.id, get ids() { return [...el.querySelectorAll('ol li:not(.dsli):not([hidden]):not(.wa-off) [data-p]')].map(b => b.dataset.p); }, list, label: el._city?.k || f.n }; navDraw(); }
    navSet();
  }
  // ---------- 장소 카드(12-20 대표 '사진이 안 나와, 빠르게 눌러서 둘러보고 싶어'): 목록 판 안에 겹쳐 뜸. 사진 먼저, 지도는 안 움직임 ----------
  // 닫으면(× · ← 목록 · ESC) 보던 목록이 스크롤 그대로. 판정은 그 장소에서 실제로 하는 종목만 '판정 보기'로(예전 판정 카드는 그 종목만)
  const JUDGE = { freedive: 'diving', snorkel: 'diving', scuba: 'scuba', surf: 'surf', stars: 'astrophoto', paraglide: 'paraglide', skydive: 'skydive', flight: 'aviation', fish: 'fishing', hike: 'hike', camp: 'camping' };
  const JN = { diving: '프리다이빙·스노클링', scuba: '스쿠버다이빙', surf: '서핑', astrophoto: '별 사진', paraglide: '패러글라이딩', skydive: '스카이다이빙', aviation: '경비행기', fishing: '낚시', hike: '등산', camping: '캠핑' };
  let _anames = null;
  const actNames = async () => { if (!_anames) { try { _anames = Object.fromEntries((await (await fetch('/data/world/index/acts.json')).json()).map(a => [a.id, a.n])); } catch { _anames = {}; } } return _anames; };
  const _stc = new Map();
  const storyOf = async (cc, zid) => { const k = cc + '/' + zid; if (!_stc.has(k)) _stc.set(k, await zoneStory(zid)); return _stc.get(k); };
  async function openCard(id, zid, cc) {
    const zz = zs.find(x => x[0] === zid); if (!zz) return;
    const list = await loadZonePts(zid), p = list.find(x => x.id === id); if (!p) return;
    dispatchEvent(new Event('ws:fold'));
    if (selCC !== cc) { showBorder(cc); }
    if (selZ !== zid || !wl || !wl.querySelector('[data-p]')) { selZone(zid); await wlZone({ mode: 'zone', id: zid, cc, n: zz[2], c: zz[3], ph: zz[7], approx: zz[8] }); }
    showCard(p, zz, false);   // 지도 점에서 눌렀으면 지도는 그대로
  }
  // 고른 장소 위치 표시(12-20 대표 '꼭 가 볼 곳 누르면 그 포인트가 눈에 띄게'): 금색 점 + 퍼지는 고리. 목록·사진에서 눌렀으면 화면 밖일 때만 옆으로 옮김(확대는 그대로)
  let selMk = null;
  const markPlace = (p, pan) => {
    selMk?.remove(); selMk = null;
    if (p?.lat == null) return;
    const el = document.createElement('div'); el.className = 'wsel'; el.innerHTML = '<i></i><b></b>';
    selMk = new window.maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([p.lon, p.lat]).addTo(map);
    if (pan) {
      const pt = map.project([p.lon, p.lat]), r = map.getContainer().getBoundingClientRect(), wr = wl && !wl.classList.contains('fd') ? wl.getBoundingClientRect() : null;
      const left = wr && innerWidth >= 760 ? wr.right - r.left + 20 : 20, bottom = wr && innerWidth < 760 ? r.bottom - wr.top + 20 : 20;
      if (pt.x < left || pt.x > r.width - 20 || pt.y < 80 || pt.y > r.height - bottom) map.easeTo({ center: [p.lon, p.lat], padding: { left: innerWidth >= 760 ? left : 0, bottom: innerWidth < 760 ? bottom : 0, top: 0, right: 0 }, duration: 600 });
    }
  };
  if (!document.getElementById('wsel-css')) { const c = document.createElement('style'); c.id = 'wsel-css'; c.textContent = `.wsel{position:relative;width:14px;height:14px;pointer-events:none}.wsel b{position:absolute;inset:2px;border-radius:50%;background:#d4af37;border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.45),0 1px 4px rgba(0,0,0,.5)}.wsel i{position:absolute;inset:-7px;border-radius:50%;border:2px solid #d4af37;animation:wselp 1.6s ease-out infinite}@keyframes wselp{0%{transform:scale(.3);opacity:1}100%{transform:scale(1.3);opacity:0}}@media (prefers-reduced-motion:reduce){.wsel i{animation:none;opacity:.6}}`; document.head.appendChild(c); }
  async function showCard(p, zz, pan = true) {
    curId = p.id; setTimeout(navDraw, 0);
    markPlace(p, pan);
    // 틀은 하나(12-20 대표 '틀을 만들어 두고 끼워 넣기만'): 좌표 있는 곳은 예전 지도 카드(사진·판정·자세히 보기) 틀에 새 장소 자료를 끼워 씀.
    // 좌표 없는 곳만(날씨를 못 불러와서) 아래 간단 카드
    if (p.lat != null) { wl?.querySelector('.pc')?.remove(); document.body.classList.add('wl-card'); toOldCard(map, { cc: zz[1], zid: zz[0] }, p, cName(zz[1]), zz[2]); return; }
    const el = wlEl(); setFold(false);
    let c = el.querySelector('.pc');
    if (!c) { c = document.createElement('section'); c.className = 'pc wp-card'; c.setAttribute('aria-label', '장소'); el.appendChild(c); }
    if (wlS === 'peek') setWlS('half');
    const mon = new Date().getMonth() + 1, an = await actNames(), st = (await storyOf(zz[1], zz[0]))[p.id] || [];
    const dn = dispName(p.n), ja = JUDGE[p.a];
    const rows = [['좋은 때', p.s], ['처음이어도', p.ft], ['비 오는 날', p.wa]].filter(r => r[1] && !/^(모름|없음|미상|확인 ?못 ?함|-|\?)$/.test(String(r[1]).trim()));
    const ph = p.ph || [];
    c.innerHTML = `<div class="pch"><button type="button" class="bk">‹ ${escH(zz[2])} 목록</button><button type="button" class="x" aria-label="닫기">×</button></div>
<div class="pcs">${ph.length ? `<div class="ph">${ph.map((x, i) => `<figure><img ${i ? 'loading="lazy" ' : ''}src="${escH(thumb(x.u, 720))}" data-o="${escH(x.u)}" alt="${escH(x.w || dn)}">${ph.length > 1 ? `<span class="pn">${i + 1}/${ph.length}</span>` : ''}</figure>`).join('')}</div>` : '<div class="noph">사진을 찾는 중인 곳</div>'}
<div class="bd"><h2>${escH(dn)}</h2>${dn !== p.n ? `<div class="on">${escH(p.n)}</div>` : ''}
<div class="k"><i style="background:${KIND_COLOR[p.g] || KIND_COLOR.sight}"></i>${escH(KN[p.g] || '')}${an[p.a] && !/^그 밖/.test(an[p.a]) ? ` · ${escH(an[p.a])}` : ''}${(p.m || []).includes(mon) ? `<span class="gdb">${mon}월 좋음</span>` : ''}${p.ac?.st === 'closed' ? '<span class="cl">지금 갈 수 없음</span>' : ''}</div>
<div class="wsk"></div>
<div class="jd" aria-live="polite"><span class="jl">날씨 판정 불러오는 중…</span></div>
${p.l ? `<p class="l">${escH(p.l)}</p>` : ''}
${rows.length ? `<dl>${rows.map(r => `<dt>${r[0]}</dt><dd>${escH(r[1])}</dd>`).join('')}</dl>` : ''}
${ja ? `<button type="button" class="jg">${escH(JN[ja] || '')} 날씨 판정 보기 <b>›</b></button>` : ''}
${st.length ? `<ul class="fx">${st.slice(0, 3).map(x => `<li>${escH(x.f)}${x.u ? ` <a href="${escH(x.u)}" target="_blank" rel="noopener nofollow">출처</a>` : ''}</li>`).join('')}</ul>` : ''}
<button type="button" class="mob">자세히 보기 ›</button>
<p class="src">${ph[0] ? `사진 ${escH(ph[0].by || '')} · ${escH(ph[0].lic || '')}` : ''}${p.src ? ` · <a href="${escH(p.src)}" target="_blank" rel="noopener nofollow">자료 출처</a>` : ''}${p.of ? ` · <a href="${escH(p.of)}" target="_blank" rel="noopener nofollow">공식 사이트</a>` : ''}${p.lat == null ? ' · 정확한 위치 확인 중' : ''}</p></div></div>`;
    c.querySelector('.pcs').scrollTop = 0;
    worldSrcPills(p).then(h => { const b = c.querySelector('.wsk'); if (b && h) b.innerHTML = h; else b?.remove(); });   // 출처 종류 칩(12-21)
    // 판정 한 줄(12-20 대표: 장소 카드 사진 아래, 누구에게나): 여행 날짜(첫 화면 '언제?', 안 고르면 이번 주말) 기준
    const fillJudge = async () => {
      const box = c.querySelector('.jd'); if (!box) return;
      const W = await import('./world_judge.js?v=20261231143923');
      const j = await W.judgePlace(p, undefined, zz?.[0]).catch(() => null); if (!c.isConnected || !j) return;
      box.innerHTML = `${j.level ? `<b class="lvb" style="background:${W.LV_COLOR[j.level]}">${W.GW[j.level]}</b>` : ''}<span class="jl"><em>${escH(W.dateLabel(j.date))}</em> ${escH(j.text)}</span>${j.facts ? `<small>${escH(j.facts)}${j.why ? ` · ${escH(j.why)}` : ''}</small>` : ''}${j.split ? `<small class="spl"><span>예보가 갈립니다</span> <span>${W.splitText(j.split)}</span></small>` : ''}`;
    };
    fillJudge(); c._fj = fillJudge;
    c.querySelectorAll('.ph img').forEach(im => { im.onerror = () => { if (im.dataset.o && im.src !== im.dataset.o) im.src = im.dataset.o; else im.closest('figure')?.remove(); }; });   // 썸네일 실패 → 원본 → 그것도 안 되면 그 장 빼기
    hoverPlace(p.id);
    const close = () => { c.remove(); hoverPlace(''); selMk?.remove(); selMk = null; };
    c.querySelector('.x').onclick = close; c.querySelector('.bk').onclick = close;
    // 자세히 보기(12-20 대표 '자세히 보기 안 만들 거야?'): 열두 달 · 이야기 전부 · 길찾기 · 근처 장소 · 출처 전부
    const mob = c.querySelector('.mob');
    mob.onclick = async () => {   // 자세히 보기 → 예전 판정 자세히 보기 화면(12-20 대표 '예전 화면 그대로'). 좌표 없는 곳만 간단 페이지
      if (await openWorldDetail(p, cName(zz[1]), zz[2], zz[1], zz[0])) return;
      const P = await import('./world_page.js?v=20261231143923');
      const list = await loadZonePts(zz[0]), story = ((await storyOf(zz[1], zz[0])) || {})[p.id] || [];
      P.openPage(p, { host, zz, list, story, cName: cName(zz[1]), onOpen: x => showCard(x, zz), onJudge: null });
    };
    const jg = c.querySelector('.jg');
    if (jg) jg.onclick = () => { const q = p.lat != null ? p : { ...p, lat: zz[4], lon: zz[5] }; document.body.classList.add('wl-card'); toOldCard(map, { cc: zz[1], zid: zz[0] }, q, cName(zz[1]), zz[2], [ja]); };
  }
  // 첫 화면(world_entry.js)에서 들어오는 입구(12-20): 나라 열기 · 지역 열기(도시 이름이 있으면 그 묶음으로 내려감)
  window.__world = {
    // 12-21 왼쪽 판 '오늘 좋은 곳'(새 장소)에서 누르면: 지도 점과 같은 카드
    async openPlace(cc, zid, id) {
      const key = cc + '/' + zid; let list = _ptc.get(key);
      if (!list) { try { list = await (await fetch(`/data/world/pt/${cc}/${zid}.json?v=20261231143923`)).json(); _ptc.set(key, list); } catch { return false; } }
      const p = list.find(x => x.id === id); if (!p || p.lat == null) return false;
      let cn = '', zn = '';
      try { cn = (await (window.__ctryJ ||= fetch('/data/world/countries.json?v=20261231143923').then(r => r.json()))).find(c => c.code === cc)?.n || ''; zn = (await (window.__zonesJ ||= fetch('/data/world/index/zones.json?v=20261231143923').then(r => r.json()))).find(z => z[0] === zid)?.[2] || ''; } catch { /* 이름 없이 */ }
      const ok = await toOldCard(map, { cc, zid }, p, cn, zn);
      // 12-22 대표 '눌렀는데 왜 지역으로 확대가 안 돼'(미냐·콜로라도): 검색·목록·공유 링크로 카드를 열면 지도가 그대로였음
      // → 그 나라 지역 선을 그리고, 카드가 가리지 않는 쪽 가운데로 그 장소를 지역 크기(8)로 확대
      if (ok !== false) {
        if (selCC !== cc) showBorder(cc);
        await new Promise(r => setTimeout(r, 120));
        const r0 = map.getContainer().getBoundingClientRect(), sh = document.querySelector('.h2-sheet')?.getBoundingClientRect();
        const left = sh && sh.width && sh.width < r0.width - 80 ? Math.max(0, sh.right - r0.left + 8) : 0;
        const bottom = innerWidth < 760 ? (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s5tab')) || 64) + 40 : 0;
        map.flyTo({ center: [p.lon, p.lat], zoom: Math.max(map.getZoom(), 8), padding: { left, bottom, top: 60, right: 0 }, pitch: 0, bearing: 0, duration: 900 });
      }
      return ok;
    },
    openCountry(cc) { const cp = cps.find(c => c[0] === cc); if (cp) stepIn({ mode: 'country', cc, id: '' }, { lng: cp[3], lat: cp[2] }); },
    async openZone(zid, city) {
      const zz = zs.find(x => x[0] === zid); if (!zz) return;
      if (zz[1] !== selCC) await showBorder(zz[1]); else if (regPend) await regPend;
      selZone(zz[0]); stepIn({ mode: 'zone', id: zz[0], cc: zz[1], n: zz[2], c: zz[3], ph: zz[7], approx: zz[8] }, { lng: zz[5], lat: zz[4] });
      if (!city) return;
      // 도시 이름(칭다오)으로 들어오면 그 도시 보기로 바로(12-21) — 없으면 예전처럼 그 소제목으로 내려감
      for (let i = 0; i < 50; i++) { await new Promise(r => setTimeout(r, 100));
        const c = wl?._cities?.find(x => norm(city).startsWith(norm(x.k)) || norm(x.k).startsWith(norm(city).replace(/권$/, '')));
        if (c && wl?.querySelector('.dsli')) { wl._setCity(c.k); break; }
        if (wl?.querySelector('.dsli') && !wl?._cities) { const h = [...(wl?.querySelectorAll('li.tzh') || [])].find(x => norm(x.textContent).startsWith(norm(city))); if (h) { h.scrollIntoView({ block: 'start' }); break; } } }
    },
  };
  addEventListener('we:date', () => { wl?.querySelector('ol')?._badge?.(); wl?.querySelector('.pc')?._fj?.(); });   // 여행 날짜를 바꾸면 판정 다시
  const _zmc = new Map();
  const zoneMeta = async (cc, zid) => { if (!_zmc.has(cc)) { try { _zmc.set(cc, await pre(`/data/world/zones/${cc}.json?v=20261231143923`)); } catch { _zmc.set(cc, []); } } return _zmc.get(cc).find(z => z.id === zid); };
  const dispName = n => { const parts = String(n).split(/\s*[·(（)）]\s*/).filter(Boolean); return parts.find(x => /[가-힣]/.test(x)) || parts[0] || n; };
  // 카드가 열리면(PC 왼쪽에 카드) 목록은 잠시 숨기고, 카드를 닫으면 다시
  for (const ev of ['hashchange', 'popstate']) addEventListener(ev, () => document.body.classList.toggle('wl-card', /^#\/map\/p\//.test(location.hash)));
  // 12-22 대표 '카드가 나오면 아래 판은 내려가야지': 폰에서 장소 카드가 열리면 지역 판을 '작게'로, 닫히면 원래 단계로
  let wlBefore = null;
  new MutationObserver(() => {
    if (!wl) return;
    if (!isPh()) { syncNear(); return; }   // PC도 '이 근처 10곳'
    const on = document.body.classList.contains('wl-card');
    if (on && wlBefore === null) { wlBefore = wlS === 'mini' ? 'peek' : wlS; setWlS('mini'); }
    else if (!on && wlBefore !== null) { const b = wlBefore; wlBefore = null; setWlS(b); }
    syncNear();
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  function syncNear() {
    const on = document.body.classList.contains('wl-card'), pid = on ? (location.hash.match(/^#\/map\/p\/([^/]+)/) || [])[1] || '' : '';
    if (wl && wl._nearId !== pid) { wl._nearId = pid; try { wl._near?.(pid ? decodeURIComponent(pid) : ''); } catch { /* 목록 없이 */ } }
  }
  addEventListener('hashchange', () => setTimeout(syncNear, 60));   // 카드에서 이전·다음으로 넘길 때도
  document.body.classList.toggle('wl-card', /^#\/map\/p\//.test(location.hash));   // 12-22 피클 03: 공유 링크로 장소 카드를 바로 열면 '이번 달' 칸이 카드를 덮던 것(처음 열 때도 같은 표시)
  for (const ev of ['hashchange', 'popstate']) addEventListener(ev, () => { if (!/^#\/map\/p\//.test(location.hash)) unreveal(map); });
  new MutationObserver(rs => { if (rs.some(r => r.target.dataset?.state === 'globe')) { unreveal(map); if (!/^#\/map\/p\//.test(location.hash)) document.body.classList.remove('wl-card'); } })   /* 12-22 피클 N1: 공유 링크 카드의 '뒤로'는 주소만 바꿔 wl-card 가 남던 것 */.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-state'] });   // 카드의 뒤로 버튼은 주소만 바꾸고(이벤트 없음) 상태를 globe 로 돌림
  // 목록에 댄 장소 강조 고리
  map.addLayer({ id: 'wp-hi', type: 'circle', source: 'world-pt', filter: ['==', ['get', 'id'], ''], paint: { 'circle-radius': 9, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': light ? '#1f1f1f' : '#ffffff', 'circle-stroke-width': 2.5 } });
  function stepIn(f, ll) {
    dispatchEvent(new Event('ws:fold'));   // 나라·지역으로 들어가면 폰 왼쪽 카드 칸은 접어서 지도를 다 보이게
    if (f.mode === 'country') showBorder(f.cc);   // 나라에 들어가면 그 나라 테두리(대표 12-20)
    if (f.mode === 'country') { selZone(''); wlCountry(f.cc); }
    if (f.mode === 'country') {   // 나라 단계: 같은 나라 지역 점(나라 중심에 놓인 것 빼고) 중 누른 곳에서 1,500km 안 — 하와이·알래스카 같은 먼 땅은 따로
      const same = zs.filter(z => z[1] === f.cc && z[8] !== 1 && km(ll.lat, ll.lng, z[4], z[5]) < 1500).map(z => [z[5], z[4]]);
      map.once('moveend', () => { countryCam = { center: map.getCenter(), zoom: map.getZoom() }; });   // ESC 로 돌아올 나라 화면
      const bf = borderData?.[f.cc];   // tools/build_tiles.py fit.json: 가장 큰 땅덩이 바깥 선
      if (bf?.length) return fit(bf, 6, false, 2.8);   // 나라 테두리 전체가 화면에(가장 큰 땅덩이 기준 — 미국 본토·노르웨이 본토. 지역 점 하나에 맞추다 그린란드가 확 들어가던 것)
      if (same.length > 1) return fit(same, 5.8, false, 2.8);   // 큰 나라(미국·중국·러시아)도 지역 점이 보이는 데까지는 확대
      return map.flyTo({ center: ll, zoom: 5.5, pitch: 0, bearing: 0, duration: 1200 });
    }
    if (f.mode === 'zone') { wlZone(f); loadZonePts(f.id); }   // 지역 단계: 옆 판을 여행지 한 장으로 + 그 지역이 화면에 차게 확대(12-20 저녁 대표: 지역 칸이 시·도로 커져서 확대 안 하면 점이 안 보임)
    // 지역 누르기·'이 지역 크게 보기' 단추 둘 다
    const z = zs.find(x => x[0] === f.id);
    // 지역 경계가 있으면 경계 전체가 화면에 들어오게(장소가 한쪽에 몰린 지역에서 너무 확대되던 것, 대표 12-20 호주)
    const reg = regData?.features?.find(x => x.properties.zid === f.id);
    if (reg) {
      // 가장 큰 땅덩이 기준(멀리 떨어진 작은 섬까지 넣으면 산둥성이 작게 보였음, 12-21) — 큰 땅이 전체의 절반이 안 되면(섬나라 등) 전부
      const polys = reg.geometry.type === 'Polygon' ? [reg.geometry.coordinates] : reg.geometry.coordinates;
      const ar = ring => { let a = 0; for (let i = 0, n = ring.length; i < n; i++) { const [x1, y1] = ring[i], [x2, y2] = ring[(i + 1) % n]; a += x1 * y2 - x2 * y1; } return Math.abs(a / 2); };
      const areas = polys.map(p => ar(p[0])), tot = areas.reduce((a, b) => a + b, 0), bi = areas.indexOf(Math.max(...areas));
      const flat = []; const walk = c => (typeof c[0] === 'number' ? flat.push(c) : c.forEach(walk)); polys.forEach((p, i) => { if (areas[i] >= tot * 0.03) walk(p[0]); });   // 전체의 3% 넘는 조각만(작은 섬 빼고) — 육지로 자르면 큰 땅이 여러 조각이 될 수 있어서 가장 큰 것 하나만 쓰면 잘림
      if (flat.length > 2) {
        const z0 = zs.find(x => x[0] === f.id);
        if (z0 && !got.has(z0[0]) && z0[8] !== 1) { got.set(z0[0], 1); fetch(`/data/world/pt/${z0[1]}/${z0[0]}.json?v=20261231143923`).then(r => r.json()).then(list => { for (const p of list) if (p.lat != null) feats.push({ type: 'Feature', properties: { id: p.id, n: labName(p.n), zid: z0[0], cc: z0[1], color: KIND_COLOR[p.g] || KIND_COLOR.sight, a: p.a, e: easyOf(p), t: p.ph?.[0]?.u || '' }, geometry: { type: 'Point', coordinates: [p.lon, p.lat] } }); map.getSource('world-pt')?.setData({ type: 'FeatureCollection', features: feats }); }).catch(() => {}); }
        return fit(flat, 12.5, true, 2.5);   // 12-21 대표 "서울 누르면 꽉 차게": 작은 시·도는 11까지 → 전수검사(3,216곳)에서 작은 섬(쿡 제도 아이투타키 화면 5%)은 11에서도 점, 누나부트·노스웨스트 준은 4에서도 넘침 → 2.5~12.5
      }
    }
    const go = () => { const pts = feats.filter(x => x.properties.zid === f.id).map(x => x.geometry.coordinates).filter(([lon, lat]) => !z || km(z[4], z[5], lat, lon) < 150);   /* 좌표가 엉뚱하게 먼 장소(자료 오류)는 확대 범위에서 뺌 */ if (pts.length >= 3) fit(pts, 10, true, 6.2);   // 장소 점이 펼쳐지는 데까지
      else {   // 좌표 있는 장소가 거의 없는 지역: 확대해 봐야 빈 지도라 지역 점이 보이는 높이에 멈추고 목록을 펼쳐 줌(대표 12-20 '누르면 사라짐')
        map.flyTo({ center: ll, zoom: Math.min(Math.max(map.getZoom(), 4.5), 5.6), pitch: 0, bearing: 0, duration: 1000 });
      } };
    if (z && !got.has(z[0]) && z[8] !== 1) {   // 그 지역 장소를 먼저 받아서 장소들이 화면에 차게
      got.set(z[0], 1);
      fetch(`/data/world/pt/${z[1]}/${z[0]}.json?v=20261231143923`).then(r => r.json()).then(list => { for (const p of list) if (p.lat != null) feats.push({ type: 'Feature', properties: { id: p.id, n: labName(p.n), zid: z[0], cc: z[1], color: KIND_COLOR[p.g] || KIND_COLOR.sight, a: p.a, e: easyOf(p), t: p.ph?.[0]?.u || '' }, geometry: { type: 'Point', coordinates: [p.lon, p.lat] } }); map.getSource('world-pt')?.setData({ type: 'FeatureCollection', features: feats }); go(); }).catch(go);
    } else go();
  }
}

// 지역 옆판(★-20: 폰은 아래에서 올라오는 판, PC는 오른쪽 판). 그 지역 장소를 사진 있는 곳부터, 누르면 장소 화면(/w/<id>)
const ZKIND = { water: '물', sky: '하늘', land: '산·땅', scene: '장면', sight: '명소' };
const escH = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
async function zonePanel(map, f) {
  const host = map.getContainer();
  let el = host.querySelector('.wz-panel');
  if (!el) {
    el = document.createElement('aside'); el.className = 'wz-panel'; el.setAttribute('aria-label', '지역 장소');
    const st = document.createElement('style');
    st.textContent = `.wz-panel{position:absolute;z-index:40;background:var(--surface,var(--bg,#fff));color:var(--fg,#1f1f1f);font:15px/1.5 Pretendard,system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.25);display:flex;flex-direction:column;overflow:hidden}
@media (min-width:760px){.wz-panel{top:76px;right:12px;bottom:12px;width:360px;border-radius:12px}}
@media (max-width:759px){.wz-panel{left:8px;right:8px;top:64px;max-height:40%;border-radius:14px}}
.wz-panel header{display:flex;align-items:flex-start;gap:8px;padding:14px 16px 8px;border-bottom:1px solid rgba(127,127,127,.25)}
.wz-panel h2{font-size:17px;margin:0;flex:1}.wz-panel .sub{font-size:13px;opacity:.75;margin-top:2px}
.wz-panel .x{border:0;background:transparent;color:inherit;font-size:20px;line-height:1;padding:4px 6px;cursor:pointer}
.wz-panel ol{list-style:none;margin:0;padding:4px 0;overflow:auto}
.wz-panel li a{display:flex;gap:10px;padding:8px 16px;text-decoration:none;color:inherit}
.wz-panel li a:hover{background:rgba(127,127,127,.12)}
.wz-panel img,.wz-panel .noimg{width:56px;height:56px;border-radius:8px;object-fit:cover;flex:none;background:rgba(127,127,127,.18)}
.wz-panel .nm{font-size:15px;font-weight:600;line-height:1.35}.wz-panel .ln{font-size:13px;opacity:.75;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.wz-panel .more{display:block;padding:10px 16px 14px;font-size:13px}
.wz-panel.mini ol,.wz-panel.mini .more{display:none}.wz-panel.mini header{border-bottom:0;cursor:pointer}
.wz-panel .tg{border:0;background:transparent;color:inherit;font-size:13px;padding:4px 6px;cursor:pointer;opacity:.8}
@media (min-width:760px){.wz-panel.mini{bottom:auto}}`;   /* 처음엔 지역 이름 한 줄만(대표 12-20: 확대하면 목록이 지도를 덮음), 누르면 펼침 */
    el.appendChild(st);
    el.insertAdjacentHTML('beforeend', '<header><div style="flex:1"><h2></h2><div class="sub"></div></div><button type="button" class="tg" aria-expanded="false">목록 ▾</button><button type="button" class="x" aria-label="닫기">×</button></header><ol></ol><a class="more"></a>');
    const tog = () => { const mini = el.classList.toggle('mini'); el.querySelector('.tg').textContent = mini ? '목록 ▾' : '접기 ▴'; el.querySelector('.tg').setAttribute('aria-expanded', String(!mini)); };
    el.querySelector('header').addEventListener('click', e => { if (!e.target.closest('.x')) tog(); });
    el.querySelector('.x').onclick = () => el.remove();
    host.appendChild(el);
  }
  el.classList.add('mini'); el.querySelector('.tg').textContent = '목록 ▾';
  el.querySelector('h2').textContent = f.n;
  el.querySelector('.sub').textContent = `장소 ${f.c}곳 · 사진 있는 곳 ${f.ph}곳`;
  const ol = el.querySelector('ol'); ol.innerHTML = '<li style="padding:12px 16px;font-size:13px">불러오는 중…</li>';
  const more = el.querySelector('.more'); more.href = `/w/z/${f.id}`; more.textContent = '이 지역 장소 전체 보기';
  try {
    const list = await (await fetch(`/data/world/pt/${f.cc}/${f.id}.json?v=20261231143923`)).json();
    ol.innerHTML = list.slice(0, 40).map(p => `<li><a href="/w/${p.id}" data-pid="${p.id}">${p.ph?.[0] ? `<img loading="lazy" src="${escH(thumb(p.ph[0].u, 120))}" alt="">` : '<span class="noimg"></span>'}<span><span class="nm">${escH(p.n)}</span><br><span class="ln">${escH(ZKIND[p.g] || '')}${p.l ? ' · ' + escH(p.l) : ''}</span></span></a></li>`).join('');
    // 목록에서 장소를 누르면 지도 점과 같은 기존 카드(좌표 없는 곳은 지역 대표점 위치로, 카드에 '위치는 지역 대표점')
    ol.onclick = async e => {
      const a = e.target.closest('a[data-pid]'); if (!a || !window.__worldPick) return; e.preventDefault();
      const p = list.find(x => x.id === a.dataset.pid); if (!p) return;
      const q = p.lat != null ? p : { ...p, lat: f.lat ?? null, lon: f.lon ?? null, l: (p.l ? p.l + ' · ' : '') + '위치는 지역 대표점' };
      if (q.lat == null) { const z = (await (window.__zonesJ ||= fetch('/data/world/index/zones.json?v=20261231143923').then(r => r.json()))).find(x => x[0] === f.id); if (z) { q.lat = z[4]; q.lon = z[5]; } }
      let cn = ''; try { cn = (await (window.__ctryJ ||= fetch('/data/world/countries.json?v=20261231143923').then(r => r.json()))).find(c => c.code === f.cc)?.n || ''; } catch { /* */ }
      el.remove(); toOldCard(map, { cc: f.cc, zid: f.id }, q, cn, f.n);
    };
  } catch { ol.innerHTML = '<li style="padding:12px 16px;font-size:13px">장소 목록을 못 불러왔습니다.</li>'; }
}

// 새 자료 장소 카드: 사진 · 이름 · 묶음 · 한 줄 · 좋은 시기 · 처음이어도 · 비 오는 날 · 출처, 아래 '자세히 보기'(/w/<id>)
const _ptc = new Map();
// 기존 장소 카드(7안)로 열기: 새 자료 장소를 기존 장소 모양(id·name·region·area·lat·lon·acts·사진)으로 바꿔 home.js 의 카드에 넘김(대표 12-20 '이렇게 떠야')
const ACT_RX = [['diving', /프리다이빙|freediv/i], ['scuba', /스쿠버|다이빙|scuba|\bdiv/i], ['surf', /서핑|surf/i], ['hike', /트레킹|등산|하이킹|산행|trek|hik/i], ['camping', /캠핑|camp/i],
  ['astrophoto', /별 ?사진|은하수|천문|오로라|milky|stargaz|aurora/i], ['paraglide', /패러글라이딩|paraglid/i], ['skydive', /스카이다이빙|skydiv/i], ['fishing', /낚시|fishing/i], ['drone', /드론|drone/i]];
// 새 지도 장소 → 예전 장소 틀(예전 카드·자세히 보기 화면·판정 엔진을 그대로 쓰려고, 12-20 대표 '예전 화면 그대로')
// 판정 종목: 세부 종류(p.a) → activities/scenic.js SUB_ACT(구경 종목 또는 원래 종목). 없으면 예전처럼 이름 낱말로.
// 새 장소 이야기 사실(story/<cc>/<zid>.json) → 예전 장소 칸: 소개 탭 이야기(why·see·story), 카드 '알아 둘 것'(highlights), 꼬리표(tags)
const _wst = new Map();
async function worldFacts(cc, zid, id) {
  const k = cc + '/' + zid;
  if (!_wst.has(k)) _wst.set(k, zoneStory(zid));
  return ((await _wst.get(k)) || {})[id] || [];
}
function worldExtra(p, facts) {
  // 12-23 대표 '카드가 왜 저래': 조사 메모 낱말(좋은시기·처음이어도되나=·은(는) 후보로)이 손님 글에 섞이던 것 → 그런 문장은 빼고, 꼬리만 붙은 건 잘라 냄
  const junk = t => /처음이어도되나|후보로|은\(는\)|는\(은\)|=\s*(가능|불가|아니오|예)/.test(t);
  const trim = t => String(t || '').replace(/[;.·]?\s*(좋은\s?시기|처음이어도되나|비와도)\s*[:=]?\s*[^;.]*/g, '').replace(/^[\s.,;·]+/, '').trim();
  facts = (facts || []).map(x => ({ ...x, f: trim(x.f) })).filter(x => x.f && !junk(x.f));
  const uniq = [...new Map(facts.filter(x => x.f && x.f !== p.l).map(x => [x.f, x])).values()];
  const pick = re => uniq.filter(x => re.test(x.t || '')).map(x => x.f);
  const see = pick(/볼거리|장면|체험|방법/), story = pick(/역사|유래|등재|배경|지금상태/), warn = pick(/주의|시기/);
  const why = uniq.filter(x => !/볼거리|장면|체험|방법|역사|유래|등재|배경|지금상태|주의|시기/.test(x.t || '')).map(x => x.f);
  const tags = String(p.d || '').split(/\s*·\s*/).map(x => x.trim()).filter(x => x && x.length <= 14 && !/^(체험|장면|명소)$/.test(x)).filter((x, i, l) => l.indexOf(x) === i).slice(0, 4);   // 같은 태그 두 번(언덕 교회·언덕 교회) 빼기
  // 카드 소개: 한 줄(l)만 두면 너무 짧아 빈자리가 남음(12-21 대표) → 그 장소 사실을 1~2문장 더 이어서 두세 줄로
  const lead = [p.l, ...why, ...see, ...story, ...warn].map(x => String(x || '').trim()).filter((x, i, l) => x && x.length > 3 && !/^[\x00-\x7F]+$/.test(x) && l.indexOf(x) === i);
  let card = '';
  const bg = t => { const k = String(t).replace(/[^가-힣a-z0-9]/gi, ''), o = new Set(); for (let i = 0; i < k.length - 1; i++) o.add(k.slice(i, i + 2)); return o; };
  const near = (a, b) => { const A = bg(a), B = bg(b); if (!A.size || !B.size) return false; let n = 0; for (const x of A) if (B.has(x)) n++; return n / Math.min(A.size, B.size) > 0.5; };   // 같은 말 되풀이(로빈의 종탑 항구 마을 ↔ 로빈 일대의 종탑 항구 마을) 빼기
  const used = [];
  for (const x of lead) { if (used.some(u => near(u, x))) continue; const next = card ? `${card}${/[.!?。]$/.test(card) ? '' : '.'} ${x}` : x; if (card && (next.length > 150 || used.length >= 3)) break; card = next; used.push(x); }
  const P = (window.__lang || 'ko') === 'ko' ? t => String(t).split('\n').map(polite).map(x => (/니다[.] /.test(x) && /니다$/.test(x) ? x + '.' : x)).join('\n') : t => t;   // 말투는 화면에 낼 때만(번역 열쇠는 원문 그대로)
  return {
    extra: { card: (window.__lang || 'ko') !== 'ko' ? p.l || '' : P(card || p.l || ''), rain: /^(실내|비와도 괜찮음|비와도괜찮음|모름|없음|-)$/.test(String(p.wa || '').trim()) ? '' : String(p.wa || '').trim(), tags, highlights: [...new Set([...why, ...see, ...warn])].slice(0, 4).map(t => ({ t: P(t), src: (uniq.find(x => x.f === t) || {}).u || '' })) },
    story: (why.length || see.length || story.length) ? { card: P(p.l || ''), why: P((why.length ? why : see).join('\n')), see: P(why.length ? see.join('\n') : ''), story: P(story.join('\n')), src: [...new Set(uniq.map(x => x.u).filter(Boolean))] } : null,
  };
}
/* 장소 화면 이름. 누른 순간 까는 화면(nh.js cover)도 같은 이름을 써야 열리면서 이름이 바뀌지 않음(12-24)
   12-22 재검: 다른 언어 화면에서 사전에 없는 장소는 한국어 이름 대신 원래 이름의 로마자·현지어 표기. 사전 값이 '아랍어·로마자'처럼 둘이면 로마자(en·es), ja·zh 는 사전 값 그대로 */
export function placeName(n) {
  const cut = s => String(s).split(/\s*[·(（)）]\s*/).filter(Boolean), parts = cut(n), nm = parts.find(x => /[가-힣]/.test(x)) || parts[0] || n, L = window.__lang || 'ko'; if (L === 'ko') return koName(n);
  const K = koName(n); if (K !== nm && /·/.test(K)) { const w = window.__tr?.(K, false) || K; if (w !== K && !/[가-힣]/.test(w)) return w; }   // 12-27 '사이공 동물원·식물원'처럼 가운뎃점이 든 이름은 통째로 먼저
  const t = window.__tr?.(nm, false) || nm, ps = cut(t !== nm ? t : n); const la = ps.find(x => /[A-Za-z]/.test(x) && !/[가-힣]/.test(x)), l2 = la && (L === 'en' || L === 'es') ? la.replace(/[\u0400-\u04FF\u0590-\u06FF\u0900-\u0E7F\u1000-\u109F\u1780-\u17FF\u3040-\u30FF\u3400-\u9FFF\uFF00-\uFFEF々〆ー]+/g, ' ').replace(/\s+/g, ' ').replace(/^[\s・,\-]+|[\s・,\-]+$/g, '') : '';   // 영어·스페인어에선 현지 글자를 뗌(12-25)
  if (L === 'ja') { const j = t !== nm ? t : la || '', c = /^(.*[ぁ-ヺ一-鿿々ー]{2,}[^A-Za-z]*?)[\s(（]+[A-Z][A-Za-z\u00C0-\u024F0-9'’.,&\s\-)）]+$/.exec(j); if (c) return c[1].trim(); }   // 일본어 이름 뒤에 붙은 영어는 뗌(12-25)
  return (L === 'ja' || L === 'zh') && t !== nm ? t : (/[A-Za-z]{3}/.test(l2) ? l2 : la) || ps.find(x => !/[가-힣]/.test(x)) || nm;
}
export function worldToOld(p, cn, zn, force) {
  const txt = [p.n, p.d, p.l].join(' ');
  const rx = ACT_RX.filter(([, r]) => r.test(txt)).map(([a]) => a).filter((a, i, l) => !(a === 'scuba' && l.includes('diving') && !/스쿠버|scuba/i.test(txt)));
  // 12-22 뮤즈·피클 재검: 실내인데 '야외 방문'(몬터레이베이 수족관 wa=실내, 부르즈 할리파 전망대) → 실내 관람
  const inside = isIndoor(p);   // 12-24: 절·사원·성당(religion)과 바깥 유적 박물관이 '실내라 날씨와 상관없이'로 나오던 것 → 목록과 같은 규칙(isIndoor)일 때만 실내
  const acts = force || (inside ? ['indoor'] : SUB_ACT[p.a] ? [SUB_ACT[p.a] === 'indoor' ? 'sightsee' : SUB_ACT[p.a]] : rx.length ? rx : ['sightsee']);
  const nmL = placeName(p.n);
  const place = { id: p.id, name: nmL, region: cn, area: zn, lat: p.lat, lon: p.lon, acts, sea: wantsSea(p) ? undefined : false, m: p.m || null, cx: p.cx || (p.ac?.st === 'closed' ? ['x'] : null), a0: p.a, n0: p.n, in1: p.in1 ?? (inside ? 1 : undefined), tg: p.tg || null,   /* 바다 예보(7일)는 바다 종목일 때만 — 아니면 16일 판정 */ note: p.l || '', src: p.src || '', checked: p.ck || '', world: 1, desc: p.d || '', best: p.s || '', first: p.ft || '', rainy: p.wa || '' };
  const photos = (p.ph || []).map(x => ({ url: thumb(x.u, innerWidth < 760 ? (x.r > 4 ? 1920 : x.r > 2 ? 1280 : 960) : x.r > 4 ? 3840 : x.r > 2 ? 1920 : 960), page: x.pg || x.u, author: x.by || '', license: x.lic || '', caption: (x.w || '').replace(/\s*\(?\d{3,5}\s*[x×]\s*\d{3,5}\)?/g, '').replace(/\s*[(（][^)）]*(대체|특정|아님|미확정|확인|명시|원본|출처|대표 이미지|Commons|검색|위키백과)[^)）]*[)）]/g, '').replace(/^\s*(풍경\s*대체|장소 장면 전경|활동 장면|장소 자체 장면)[^:：—-]*[:：—-]\s*/, '').trim().replace(/^[^:：]{0,20}[:：]\s*File:.*$/i, '').replace(/File:.*$/i, '').trim() }));   /* 12-22 피클 10: 'File:…' 원본 파일 이름(과 그 앞 이름표)은 빼고 사람이 쓴 설명만 */   // 뮤즈 작업 메모는 손님 화면에 안 보이게(12-21)   // 사진 설명의 '(3000x2000)' 크기 숫자 빼기
  if (photos[0] && focusOf(p.id)) photos[0].focus = focusOf(p.id);   // 폰에서 자를 때 볼거리가 남는 자리(12-25 점검 15번)
  return { place, photos };
}
async function toOldCard(map, f, p, cn, zn, force) {
  dispatchEvent(new Event('ws:fold'));   // 카드가 뜨면 폰 왼쪽 금색 판은 접음(카드 위를 덮던 것, 12-20)
  const { place, photos } = worldToOld(p, cn, zn, force);
  place.zid = f.zid;   // 좋은 시기 막대 = 지역 기록(data/clim/z-<zid>.json)
  try { place.trip = (await import('./world_judge.js?v=20261231143923')).tripDate(); } catch { /* */ }   // 12-21 대표 '불가 띄워 놓고 왜 구경 가능': 사진 줄은 여행 날짜 판정 → 카드도 그 날짜 칸으로 열기
  const { extra, story } = worldExtra(p, await worldFacts(f.cc, f.zid, p.id));
  try { place.srcKinds = await worldSrcKinds(p); } catch { /* 칩 없이 */ }
  if (p.cs === 'city') place.approxCity = 1;   // 12-21 출처 종류 칩
  try { const pr = await placePrac(f.zid, p.id); if (pr) place.prac = p.lat < 0 ? { ...pr, _s: 1 } : pr; } catch { /* 실용 정보 없이 */ }   // 12-22 실용 정보 합치기
  keepWorld(place, photos, extra, story);
  const pr = window.__worldPick?.(place, photos, extra);
  // 12-22 대표 'PC 카드 사진 느려': 큰 사진(960)을 받는 동안 이미 받아 둔 작은 사진(목록·카드 줄에서 쓴 것)을 먼저 깔아 둠 → 누르자마자 사진이 보임
  if (p.ph?.[0]?.u) (async () => { const u0 = p.ph[0].u, small = [500, 120].map(w => thumb(u0, w)).find(u => performance.getEntriesByName(u).length) || thumb(u0, 120);
    for (let i = 0; i < 20; i++) { await new Promise(r => setTimeout(r, 30)); const im = document.querySelector('.h2-sheet img'); if (!im) continue; if (!im.complete || !im.naturalWidth) { im.style.background = `center / cover no-repeat url("${small}")`; im.addEventListener('load', () => { im.style.background = ''; }, { once: true }); } break; } })();
  if (place.lat != null) revealUnderCard(map, [place.lon, place.lat]);   // 12-21 순회 검사: 카드 자료(날씨)를 다 받은 뒤에야 옮겨서 받는 동안 점이 카드 밑 → 카드가 뜨자마자
  return await pr;
}
// 12-21 대표 '카드가 왼쪽을 가리니 누른 점이 카드 밑이면 오른쪽 빈 곳으로': 가려질 때만, 확대는 그대로 옆으로만 밀기.
// PC = 왼쪽 카드 → 점을 카드 오른쪽 빈 곳 가운데로 / 폰 = 아래 카드 → 카드 위 빈 곳 가운데로. 이미 보이면 안 움직임(이유 없는 튕김 금지)
function revealUnderCard(map, ll, tries = 0, prev = '') {
  // 12-21 대표: 선택된 도시(금색 선, 먼 작은 섬 조각은 뺀 본토)를 카드 옆 빈 곳 가운데로. 조금 넘치면 살짝 축소, 한참 넘치면(확대해 둔 상태) 점만 옮김(확대는 안 함 — 점 누를 때마다 당겨지면 정신없음).
  // 누른 점이 빈 곳 안이고 도시도 다 보이면 안 움직임. 처음 움직이기 전 화면을 기억해 두고 선택을 풀면 거기로 돌아감
  setTimeout(() => {
    const sh = document.querySelector('.h2-sheet'), host = map.getContainer();
    if (!host.isConnected) return;
    const r0 = sh?.getBoundingClientRect(), key = r0 ? [r0.left, r0.top, r0.width, r0.height].map(Math.round).join() : '';
    if ((!r0 || !r0.width || key !== prev) && tries < 20) { revealUnderCard(map, ll, tries + 1, key); return; }   // 카드가 아직 안 떴거나 움직이는 중이면 멈출 때까지 기다림
    if (!r0 || !r0.width) return;
    const c = host.getBoundingClientRect(), s = sh.getBoundingClientRect();
    if (!s.width || !s.height || s.top >= c.bottom || s.right <= c.left) return;
    const side = s.width < c.width * 0.6, g = 16, top = 72;
    const F = side ? { l: s.right - c.left + g, r: c.width - g, t: top, b: c.height - g } : { l: g, r: c.width - g, t: top, b: s.top - c.top - g };
    // 12-22 대표 '포인트를 누를 때마다 카드 오른쪽 그 자리에': 폰 왼쪽 카드는 빈 곳 = 카드 오른쪽 ~ 화면 끝, 위 막대 아래 ~ 아래 판 위(home.js dockPad와 같은 칸). 아래 판을 빈 곳으로 쳐서 포인트가 아래로 밀렸음
    const phDock = side && innerWidth < 760 && document.body.classList.contains('ws-world');
    if (phDock) { const bp = [document.body.classList.contains('wl-on') && document.querySelector('.wl'), document.querySelector('.s5p')].find(x => x && x.getClientRects().length && x.getBoundingClientRect().height); F.l = s.right - c.left + 12; F.r = c.width; F.t = 70; F.b = (bp ? bp.getBoundingClientRect().top - c.top : c.height - 150) - 10; }
    if (F.r - F.l < 80 || F.b - F.t < 80) return;
    const p = map.project(ll), m = 28;
    const B = { l: p.x, r: p.x, t: p.y, b: p.y };
    if (selGeom) for (const q0 of mainPts(selGeom)) { const q = map.project(q0); B.l = Math.min(B.l, q.x); B.r = Math.max(B.r, q.x); B.t = Math.min(B.t, q.y); B.b = Math.max(B.b, q.y); }
    const pIn = p.x >= F.l + m && p.x <= F.r - m && p.y >= F.t + m && p.y <= F.b - m;
    if (pIn && B.l >= F.l && B.r <= F.r && B.t >= F.t && B.b <= F.b) return;
    const sc = Math.min(1, (F.r - F.l - 2 * m) / Math.max(1, B.r - B.l), (F.b - F.t - 2 * m) / Math.max(1, B.b - B.t));
    let dz = Math.max(-3, Math.log2(sc));
    const pad = map.getPadding(), W = c.width, H = c.height;
    const pc = [pad.left + (W - pad.left - pad.right) / 2, pad.top + (H - pad.top - pad.bottom) / 2];
    let center = map.unproject([(B.l + B.r) / 2, (B.t + B.b) / 2]);
    // 12-21 대표 '확대해서 점 눌렀는데 강제로 축소': 도시가 빈 곳보다 한참 크면(=사용자가 일부러 확대해 둔 상태) 배율은 그대로, 점만 빈 곳으로
    if (dz < -0.6) { if (pIn) return; dz = 0; center = ll; }
    if (phDock) center = ll;   // 폰: 도시 전체보다 포인트 자리가 먼저(늘 같은 자리)
    if (!savedCam) savedCam = { center: map.getCenter(), zoom: map.getZoom() };
    map.easeTo({ center, zoom: map.getZoom() + dz, offset: [(F.l + F.r) / 2 - pc[0], (F.t + F.b) / 2 - pc[1]], duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 500, essential: true });
  }, 80);
}
// 먼 작은 섬 조각은 빼고(가장 큰 조각의 1/10 미만) 도시 본토 좌표만 — 옌타이처럼 섬 때문에 '너무 크다'로 잘못 재던 것(12-21)
function mainPts(geom) {
  const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.type === 'MultiPolygon' ? geom.coordinates : [];
  const area = ring => { let a = 0; for (let k = 0, n = ring.length; k < n; k++) { const [x1, y1] = ring[k], [x2, y2] = ring[(k + 1) % n]; a += x1 * y2 - x2 * y1; } return Math.abs(a / 2); };
  const A = polys.map(pl => area(pl[0] || [])), mx = Math.max(0, ...A);
  return polys.filter((_, k) => A[k] >= mx * 0.1).flatMap(pl => pl[0] || []);
}
let savedCam = null;
let selGeom = null;
// 12-21 대표 '선택을 풀면(뒤로가기·ESC) 다시 가운데로 자연스럽게': 카드 때문에 민 만큼(여러 번이면 합) 되돌림. 지역을 바꾸면 기억을 지움
function unreveal(map) {
  const cam = savedCam; savedCam = null;
  if (cam && map.getContainer().isConnected) map.easeTo({ center: cam.center, zoom: cam.zoom, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 500, essential: true });
}
// 새로고침·자세히 보기에서도 같은 자료가 나오게 이 탭 세션에 둠(places.js · placemedia.js 가 읽음)
function keepWorld(place, photos, extra, story) {
  try { window.__addWorldPlace?.(place); sessionStorage.setItem(`ac:wpm:${place.id}`, JSON.stringify({ photos, ...extra })); if (story) sessionStorage.setItem(`ac:wst:${place.id}`, JSON.stringify(story)); } catch { /* */ }
}
/* 12-28: 페이지가 다 불러와지기 전에 location.hash 를 바꾸면 브라우저가 새 기록을 쌓지 않고 덮어써서, 뒤로 가면 첫 화면 대신 사이트 밖으로 나감 → 그때만 직접 쌓음 */
let WNP; const warnOf = () => (WNP ??= fetch('/data/nh/warn.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).catch(() => (WNP = null)));
export const goHash = h => { if (document.readyState === 'complete') { location.hash = h; return; } history.pushState(null, '', h); setTimeout(() => dispatchEvent(new HashChangeEvent('hashchange')), 0); };
// 자세히 보기 = 예전 '판정 자세히 보기' 화면(#/detail/<id>/<종목>) 그대로
export async function openWorldDetail(p, cn, zn, cc, zid, rep) {   // rep: 지금 주소(#/w/…)를 바꿔 씀(뒤로 가면 누르기 전 화면)
  if (p.lat == null) return false;   // 좌표 없으면 날씨 판정 화면을 못 그림 → 호출한 쪽이 다른 화면으로
  const { place, photos } = worldToOld(p, cn, zn);
  const [[DG, HS], fx, sk, pr, old, wn] = await Promise.all([import('./doing.js?v=20261231143923').then(async m => [m, await m.hostOf(p.id)]).catch(() => [null, null]), cc ? worldFacts(cc, zid, p.id).catch(() => []) : [], worldSrcKinds(p).catch(() => null), zid ? placePrac(zid, p.id).catch(() => null) : null, oldPlace(p.id), warnOf(), loadSS()]);   // 12-23·12-28: 하나씩 기다리던 것 → 한꺼번에
  window.__doing = DG;   // 철의 뜻 · 여기서 할 수 있는 것(12-28)
  if (zid) place.zid = zid; place.host = HS; place.cc = cc || place.cc;
  const { extra, story } = worldExtra(p, fx);
  if (sk) place.srcKinds = sk;
  if (p.cs === 'city') place.approxCity = 1;
  if (pr) place.prac = p.lat < 0 ? { ...pr, _s: 1 } : pr;   // _s: 남반구(운영 시간의 '여름·겨울' 읽기)
  if (old) { place.rules = old.rules; if (old.status) place.status = old.status; }
  if (!place.status && wn?.[p.id]) { const w = wn[p.id]; if (!w.until || w.until >= new Date().toISOString().slice(0, 10)) place.status = { type: 'partial', reason: w.say, src: w.src, ...(w.t ? { ttl: w.t } : {}), ...(w.full ? { lock: '지금은 갈 수 없습니다' } : {}) }; }   // 12-28 갈 수는 있지만 일부가 막힌 곳(화산 통제 등). 원본 tools/warn.json   // 합친 옛 장소의 규정·제한 안내(12-26)
  keepWorld(place, photos, extra, story);
  try { const pm = await import('./placemedia.js?v=20261231143923'); await pm.addMedia(place.id, photos, extra); } catch { /* 사진 없이 */ }
  const to = `#/detail/${encodeURIComponent(place.id)}/${place.acts[0]}`; if (rep) location.replace(to); else goHash(to);
  return true;
}
async function placeCard(map, f) {
  if (window.__worldPick) {
    const key = f.cc + '/' + f.zid;
    let list = _ptc.get(key);
    if (!list) { try { list = await (await fetch(`/data/world/pt/${f.cc}/${f.zid}.json?v=20261231143923`)).json(); _ptc.set(key, list); } catch { list = []; } }
    const p = list.find(x => x.id === f.id);
    if (p && p.lat != null) {
      let cn = '', zn = '';
      try { cn = (await (window.__ctryJ ||= fetch('/data/world/countries.json?v=20261231143923').then(r => r.json()))).find(c => c.code === f.cc)?.n || ''; zn = (await (window.__zonesJ ||= fetch('/data/world/index/zones.json?v=20261231143923').then(r => r.json()))).find(z => z[0] === f.zid)?.[2] || ''; } catch { /* 이름 없이 */ }
      map.getContainer().querySelector('.wz-panel')?.remove();
      if (await toOldCard(map, f, p, cn, zn) !== false) return;
    }
  }
  const host = map.getContainer();
  host.querySelector('.wz-panel')?.remove();
  const el = document.createElement('aside'); el.className = 'wz-panel wp-card'; el.setAttribute('aria-label', '장소 카드');
  const css = document.createElement('style');
  css.textContent = `.wz-panel{position:absolute;z-index:40;background:var(--surface,var(--bg,#fff));color:var(--fg,#1f1f1f);font:15px/1.5 Pretendard,system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.25);display:flex;flex-direction:column;overflow:hidden}
@media (min-width:760px){.wz-panel{top:76px;right:12px;bottom:12px;width:360px;border-radius:12px}}
@media (max-width:759px){.wz-panel{left:8px;right:8px;top:64px;max-height:55%;border-radius:14px}}
.wp-card .ph{display:flex;gap:4px;overflow-x:auto;scroll-snap-type:x mandatory}.wp-card .ph img{flex:0 0 100%;height:180px;object-fit:cover;scroll-snap-align:start;background:rgba(127,127,127,.2)}
.wp-card .bd{padding:12px 16px 14px;overflow:auto}.wp-card h2{font-size:17px;margin:0 0 2px}.wp-card .k{font-size:12px;opacity:.75;margin:0 0 8px}
.wp-card .l{margin:0 0 10px}.wp-card dl{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;margin:0 0 10px;font-size:13px}.wp-card dt{opacity:.7}.wp-card dd{margin:0}
.wp-card .src{font-size:12px;opacity:.75}.wp-card .x{position:absolute;top:8px;right:8px;width:32px;height:32px;border-radius:50%;border:0;background:rgba(0,0,0,.45);color:#fff;font-size:18px;cursor:pointer}
.wp-card .go{display:block;margin-top:10px;padding:10px;border-radius:10px;text-align:center;background:var(--fg,#1f1f1f);color:var(--surface,#fff);text-decoration:none;font-weight:600;font-size:14px}`;
  el.appendChild(css);
  el.insertAdjacentHTML('beforeend', '<button type="button" class="x" aria-label="닫기">×</button><div class="bd">불러오는 중…</div>');
  el.querySelector('.x').onclick = () => el.remove();
  host.appendChild(el);
  const key = f.cc + '/' + f.zid;
  let list = _ptc.get(key);
  if (!list) { try { list = await (await fetch(`/data/world/pt/${f.cc}/${f.zid}.json?v=20261231143923`)).json(); _ptc.set(key, list); } catch { list = []; } }
  const p = list.find(x => x.id === f.id);
  if (!p) { el.querySelector('.bd').textContent = '장소 자료를 못 불러왔습니다.'; return; }
  const KN = { water: '물', sky: '하늘', land: '산·땅', scene: '장면', sight: '명소' };
  const rows = [['좋은 시기', p.s], ['처음이어도', p.ft], ['비 오는 날', p.wa], ['자세히', p.d]].filter(r => r[1]);
  el.querySelector('.bd').outerHTML = `${p.ph?.length ? `<div class="ph">${p.ph.map(x => `<img loading="lazy" src="${escH(thumb(x.u, 500))}" alt="${escH(x.w || '')}">`).join('')}</div>` : ''}
<div class="bd"><h2>${escH(p.n)}</h2><p class="k">${escH(KN[p.g] || '')}${p.ac?.st === 'closed' ? ' · 지금 갈 수 없음' : ''}</p>${p.l ? `<p class="l">${escH(p.l)}</p>` : ''}
<dl>${rows.map(r => `<dt>${r[0]}</dt><dd>${escH(r[1])}</dd>`).join('')}</dl>
<p class="src">${p.ph?.[0] ? `사진 ${escH(p.ph[0].by || '')} · ${escH(p.ph[0].lic || '')}` : ''}${p.src ? ` · <a href="${escH(p.src)}" target="_blank" rel="noopener nofollow">출처</a>` : ''}</p>
<button type="button" class="go" style="width:100%;border:0;cursor:pointer">자세히 보기</button><div class="more-d"></div></div>`;
  el.querySelector('.x').onclick = () => el.remove();
  // 자세히 보기: 카드 안에서 펼침(이야기 재료 · 공식 사이트 · 좌표 · 사진 출처). 서버 장소 페이지(/w/<id>)는 올린 뒤 링크로
  el.querySelector('.go').onclick = async () => {
    const box = el.querySelector('.more-d'), btn = el.querySelector('.go');
    if (box.innerHTML) { box.innerHTML = ''; btn.textContent = '자세히 보기'; el.style.maxHeight = ''; return; }
    btn.textContent = '불러오는 중…';
    let st = {};
    st = await zoneStory(f.zid);
    const facts = st[p.id] || [];
    box.innerHTML = `${facts.length ? `<h3 style="font-size:15px;margin:14px 0 6px">알아 두면 좋은 것</h3><ul style="margin:0;padding-left:18px;font-size:14px">${facts.map(x => `<li style="margin:4px 0">${escH(x.f)}${x.u ? ` <a href="${escH(x.u)}" target="_blank" rel="noopener nofollow" style="font-size:12px;opacity:.75">출처</a>` : ''}</li>`).join('')}</ul>` : '<p style="font-size:13px;opacity:.75;margin:12px 0 0">이야기 재료는 아직 없습니다.</p>'}
<p style="font-size:12px;opacity:.75;margin:12px 0 0">${p.of ? `<a href="${escH(p.of)}" target="_blank" rel="noopener nofollow">공식 사이트</a> · ` : ''}${p.lat != null ? `좌표 ${p.lat}, ${p.lon}` : '좌표는 지역 대표점'} · 확인일 ${escH(p.ck || '-')}</p>
${(p.ph || []).map(x => `<p style="font-size:11.5px;opacity:.7;margin:4px 0 0"><a href="${escH(x.pg || x.u)}" target="_blank" rel="noopener nofollow">사진</a> ${escH(x.by || '')} · ${escH(x.lic || '')}</p>`).join('')}
<p style="font-size:12px;opacity:.75;margin:8px 0 0">운영 시간·가격은 자주 바뀌어 싣지 않습니다. 가기 전에 공식 사이트나 지도 앱에서 확인해 주세요.</p>`;
    btn.textContent = '접기';
    if (innerWidth < 760) el.style.maxHeight = '78%';
  };
}

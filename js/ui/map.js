// 지도: MapLibre GL JS 5(BSD-3, 지구 3D·지형 3D) + OpenFreeMap 타일(상업 허용, 키 없음)
// + NASA GIBS 위성·야간광(CC0) + 구름 위성(히마와리·GOES) + AWS Terrain Tiles 지형.
// 근거: reports/ 의 지도·위성·사진, 3D 하늘·지형, 별자리·구름위성·태풍 약관 (2026-12-01).
// 바탕 지도는 지도마다 따로 고른다(라이트 / 다크 / 위성). 앱 화면 모드와 별개다.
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
function loadLib() {
  if (window.maplibregl) return Promise.resolve();
  if (loading) return loading;
  loading = new Promise((ok, fail) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = `${ML}.css`; document.head.appendChild(css);
    const s = document.createElement('script'); s.src = `${ML}.js`; s.onload = ok; s.onerror = () => fail(new Error('지도 라이브러리를 불러오지 못했습니다.'));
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
function koreanLabels(map) {
  const c = map.getCenter(), kr = inKR(c.lng, c.lat); map.__kr = kr;
  for (const l of map.getStyle().layers) {
    if (l.type !== 'symbol' || !l.layout?.['text-field'] || l.id.startsWith('pl-') || l.id.startsWith('dirs') || l.id.startsWith('storms')) continue;
    const tf = JSON.stringify(l.layout['text-field']);
    if (!/name/.test(tf) || /ref|housenumber/.test(l.id)) continue;
    try { map.setLayoutProperty(l.id, 'text-field', labelExpr(kr)); } catch { /* 그대로 */ }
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
  const map = new window.maplibregl.Map({ container: el, style: STYLES[dark ? 'dark' : 'light'], center: [center.lon, center.lat], zoom,
    attributionControl: { compact: true }, cooperativeGestures: true, maxPitch: 0, dragRotate: false });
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
  const map = new window.maplibregl.Map({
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
      bubbleP = new window.maplibregl.Popup({ closeButton: true, closeOnClick: false, offset: 14, maxWidth: '300px', className: 'bubble', anchor: 'bottom' }).setLngLat(lngLat).setHTML(html).addTo(map);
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

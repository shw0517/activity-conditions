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
    .map(f => ({ type: 'Feature', geometry: f.geometry, properties: { name: f.properties.name || '열대저기압' } }));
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
      if (l.type === 'background') map.setPaintProperty(l.id, 'background-color', '#24272b');
      if (l.type === 'fill' && /water|ocean/.test(l.id)) map.setPaintProperty(l.id, 'fill-color', '#16283a');
    } catch { /* 스타일마다 이름이 달라도 넘어간다 */ }
  }
}
function setSky(map, base) {
  try {
    map.setSky(base === 'light'
      ? { 'sky-color': '#cfe3ff', 'horizon-color': '#ffffff', 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0] }
      : { 'sky-color': '#0d1a2b', 'horizon-color': '#5a7fae', 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0] });
  } catch { /* 대기 효과를 못 쓰는 브라우저 */ }
}

// 바탕 지도 글자를 한글로: 한국어 이름(name:ko)이 있으면 그것, 없으면 현지 이름
function koreanLabels(map) {
  for (const l of map.getStyle().layers) {
    if (l.type !== 'symbol' || !l.layout?.['text-field'] || l.id.startsWith('pl-') || l.id.startsWith('dirs') || l.id.startsWith('storms')) continue;
    const tf = JSON.stringify(l.layout['text-field']);
    if (!/name/.test(tf) || /ref|housenumber/.test(l.id)) continue;
    try { map.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', 'name:ko'], ['get', 'name']]); } catch { /* 그대로 */ }
  }
}
// 종목 색(점 색). 여러 종목인 장소는 첫 종목 색.
export const ACT_COLOR = { diving: '#1a73e8', scuba: '#12b5cb', astrophoto: '#8e6bd8', camping: '#e37400', hike: '#188038', surf: '#00a38c', fishing: '#9c6b4e', paraglide: '#f4511e', skydive: '#d81b60', aviation: '#3f51b5', drone: '#e8a400' };
export async function mountMap(el, { places = [], dark, onPick, onPlace, center, zoom, pickable = true, cluster = false }) {
  await loadLib();
  let base = dark ? 'dark' : 'light', overlay = '', cloudTime = Date.now() - 60 * 60e3;
  let bubbleP = null, lastDirs = null, gridData = { type: 'FeatureCollection', features: [] }, field = null, stormData = { type: 'FeatureCollection', features: [] }, terrainOn = false;
  const map = new window.maplibregl.Map({
    container: el, style: STYLES[base],
    center: center ? [center.lon, center.lat] : [127.5, 34.5], zoom: zoom ?? (center ? 9 : 4.6),
    attributionControl: { compact: true }, maxPitch: 80,
  });
  el.__map = map; // 디버그용
  // 출처(i)를 사람이 눌렀을 때만 펼친다(폰). 지도가 바탕을 바꿀 때 저절로 펼치는 것은 CSS 로 막는다
  el.addEventListener('click', e => { const b = e.target.closest('.maplibregl-ctrl-attrib-button'); if (b) b.closest('.maplibregl-ctrl-attrib')?.classList.toggle('user-open'); });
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
    map.addLayer({ id: 'dirs-label', type: 'symbol', source: 'dirs', filter: ['==', ['get', 'end'], true], layout: {
      'text-field': ['get', 'label'], 'text-size': 13, 'text-font': ['Noto Sans Bold'], 'text-offset': [0, -0.9], 'text-allow-overlap': true },
      paint: { 'text-color': ['get', 'color'], 'text-halo-color': base === 'light' ? '#ffffff' : '#111111', 'text-halo-width': 2 } });
    map.addSource('grid', { type: 'geojson', data: gridData });
    map.addLayer({ id: 'grid-dot', type: 'circle', source: 'grid', paint: {
      'circle-color': ['get', 'color'], 'circle-radius': 7, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 } });
    if (cluster) addPlaceLayers();
    // 다시 깔린 경우 이전 상태를 되살린다
    applyOverlay(); if (field) placeField(field); if (lastDirs) setDirs(lastDirs.c, lastDirs.dirs);
    if (terrainOn) { terrainOn = false; api.toggleTerrain(true); }
    // 글자 바꾸기는 맨 끝에(바꾸는 순간 styledata 가 다시 불려 setup 이 겹치지 않게, 위에서 우리 층이 이미 있으면 바로 돌아간다)
    koreanLabels(map);
    readyRes();
  };
  map.on('style.load', setup);
  map.on('styledata', () => { if (map.isStyleLoaded()) setup(); });

  map.on('click', 'dirs-line', e => {
    const f = e.features[0]; if (!f) return;
    new window.maplibregl.Popup({ closeButton: false }).setLngLat(e.lngLat).setHTML(`<b>${f.properties.label}</b><br>${f.properties.info || ''}`).addTo(map);
  });

  // ----- 장소 점: 묶음(클러스터)으로 그린다. 멀리서 보면 숫자 원, 가까이 가면 종목 색 점과 이름 -----
  let placeList = places, placeFilter = null;
  const toFeatures = () => ({ type: 'FeatureCollection', features: placeList.filter(p => !placeFilter || (p.acts || []).some(a => placeFilter.includes(a))).map(p => {
    const acts = p.acts || [], main = (placeFilter && acts.find(a => placeFilter.includes(a))) || acts[0];
    return { type: 'Feature', properties: { id: p.id, name: p.name, color: ACT_COLOR[main] || '#5f6368' }, geometry: { type: 'Point', coordinates: [p.lon, p.lat] } };
  }) });
  function addPlaceLayers() {
    if (map.getSource('places')) return;
    map.addSource('places', { type: 'geojson', data: toFeatures(), cluster: true, clusterRadius: 42, clusterMaxZoom: 9 });
    const halo = base === 'light' ? '#ffffff' : '#111418';
    map.addLayer({ id: 'pl-cluster', type: 'circle', source: 'places', filter: ['has', 'point_count'], paint: {
      'circle-color': base === 'light' ? '#1f2937' : '#e8eaed', 'circle-opacity': 0.88,
      'circle-radius': ['step', ['get', 'point_count'], 14, 10, 18, 30, 23, 100, 28], 'circle-stroke-color': halo, 'circle-stroke-width': 2 } });
    map.addLayer({ id: 'pl-count', type: 'symbol', source: 'places', filter: ['has', 'point_count'], layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-size': 12, 'text-font': ['Noto Sans Bold'], 'text-allow-overlap': true },
      paint: { 'text-color': base === 'light' ? '#ffffff' : '#111418' } });
    map.addLayer({ id: 'pl-point', type: 'circle', source: 'places', filter: ['!', ['has', 'point_count']], paint: {
      'circle-color': ['get', 'color'], 'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 6, 10, 9], 'circle-stroke-color': halo, 'circle-stroke-width': 2 } });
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
    if (map.getLayer('dirs-line') && map.queryRenderedFeatures(e.point, { layers: ['dirs-line'] }).length) return;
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
    vis('sat', overlay === 'sat'); vis('lights', overlay === 'lights' || overlay === 'star');
    for (const id of CLOUD_IDS) vis(id, overlay === 'clouds' || overlay === 'starfar');
    vis('storms', overlay === 'clouds'); vis('storms-label', overlay === 'clouds');
    vis('field', overlay === 'star' || overlay === 'sea');
    vis('grid-dot', overlay === 'sea');
    // 사진(위성·구름·불빛)을 깔면 지명은 흰 글자 + 어두운 테두리로 바꿔 뭉개지지 않게 한다
    const photo = ['sat', 'clouds', 'starfar', 'lights', 'star'].includes(overlay) || satOn;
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
        { type: 'Feature', properties: { color: d.color, label: d.label, info: d.info || '', dash: !!d.dash, width: d.width || 3 }, geometry: { type: 'LineString', coordinates: d.inbound ? [far, here] : [here, far] } },
        { type: 'Feature', properties: { color: d.color, label: d.label, end: true, width: 0, dash: false }, geometry: { type: 'Point', coordinates: far } },
      ];
    }).flat();
    map.getSource('dirs')?.setData({ type: 'FeatureCollection', features: feats });
  }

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
    setOverlay(o) { overlay = o; ready.then(() => { applyOverlay(); if (satOn) vis('sat', true); }); },
    setField(f) { ready.then(() => placeField(f)); },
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
export function baseSwitch(ctl) {
  const wrap = document.createElement('span');
  wrap.className = 'seg'; wrap.setAttribute('role', 'group'); wrap.setAttribute('aria-label', '바탕 지도');
  const opts = [['light', '라이트'], ['dark', '다크'], ['sat', '위성']];
  wrap.innerHTML = opts.map(([k, n]) => `<button data-base="${k}" class="${k === ctl.base ? 'on' : ''}">${n}</button>`).join('');
  wrap.querySelectorAll('[data-base]').forEach(b => b.onclick = () => {
    wrap.querySelectorAll('[data-base]').forEach(x => x.classList.toggle('on', x === b));
    ctl.setBase(b.dataset.base);
  });
  return wrap;
}

// 지도: MapLibre GL JS 5(BSD-3, 지구 3D·지형 3D 지원) + OpenFreeMap 타일(상업 허용, 키 없음)
// + NASA GIBS 위성·야간광(CC0) + AWS Terrain Tiles 지형(원천별 표기).
// 근거: reports/지도·위성·사진 약관, reports/3D 하늘·지형 자료 약관 (2026-12-01).
const ML = 'https://unpkg.com/maplibre-gl@5.24.1/dist/maplibre-gl';
const STYLES = { day: 'https://tiles.openfreemap.org/styles/liberty', night: 'https://tiles.openfreemap.org/styles/dark' };
const GIBS = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best';
const LAYERS = {
  sat: { tiles: [`${GIBS}/BlueMarble_NextGeneration/default/2004-08-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg`], maxzoom: 8, attribution: 'NASA GIBS Blue Marble' },
  lights: { tiles: [`${GIBS}/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png`], maxzoom: 8, attribution: 'NASA GIBS Black Marble' },
};
// 구름 위성(적외선, 10분 간격, 약 30~40분 지연): 히마와리(아시아·태평양) + GOES 동·서(미주). 근거: reports/별자리·구름위성·태풍 자료 약관
const CLOUD_IDS = ['Himawari_AHI_Band13_Clean_Infrared', 'GOES-East_ABI_Band13_Clean_Infrared', 'GOES-West_ABI_Band13_Clean_Infrared'];
const cloudTiles = (id, t) => [`${GIBS}/${id}/default/${t}/GoogleMapsCompatible_Level6/{z}/{y}/{x}.png`];
const iso10 = ms => new Date(Math.floor(ms / 600e3) * 600e3).toISOString().slice(0, 17) + '00Z';
// 가장 최근에 올라온 위성 시각을 찾는다(미래 시각은 404라서 10분씩 거슬러 간다)
export async function latestCloudTime() {
  let t = Date.now() - 20 * 60e3;
  for (let k = 0; k < 12; k++, t -= 600e3) {
    const r = await fetch(cloudTiles(CLOUD_IDS[0], iso10(t))[0].replace('{z}/{y}/{x}', '0/0/0')).catch(() => null);
    if (r?.ok) return Math.floor(t / 600e3) * 600e3;
  }
  return Math.floor((Date.now() - 60 * 60e3) / 600e3) * 600e3;
}
// 지금 활동 중인 열대저기압(태풍): GDACS(EC JRC) GeoJSON. 상업 이용 문장이 없어 시험용으로만 쓴다.
async function storms() {
  const r = await fetch('https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?eventlist=TC');
  if (!r.ok) return [];
  const j = await r.json();
  return (j.features || []).filter(f => f.properties?.iscurrent === true || f.properties?.iscurrent === 'true')
    .map(f => ({ type: 'Feature', geometry: f.geometry, properties: { name: f.properties.name || f.properties.eventname || '열대저기압', level: f.properties.alertlevel || '' } }));
}

const DEM = {
  type: 'raster-dem', encoding: 'terrarium', tileSize: 256, maxzoom: 15,
  tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
  attribution: '지형: Mapzen Terrain Tiles (SRTM, GMTED2010, ETOPO1 외), 항해용 아님',
};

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

// 위도·경도에서 방위 az(°)로 dist(km) 간 지점
function dest(lat, lon, az, km) {
  const R = 6371, d = km / R, b = az * Math.PI / 180, p1 = lat * Math.PI / 180, l1 = lon * Math.PI / 180;
  const p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(b));
  const l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2));
  return [l2 * 180 / Math.PI, p2 * 180 / Math.PI];
}

export async function mountMap(el, { places = [], dark, onPick, center, zoom, pickable = true }) {
  await loadLib();
  const map = new window.maplibregl.Map({
    container: el, style: STYLES[dark ? 'night' : 'day'],
    center: center ? [center.lon, center.lat] : [125, 22], zoom: zoom ?? (center ? 9 : 2.2),
    attributionControl: { compact: true }, maxPitch: 80,
  });
  el.__map = map; // 디버그용
  map.addControl(new window.maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
  if (pickable) map.addControl(new window.maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: false } }), 'top-right');

  // 타일이 다 받아질 때(load)까지 기다리지 않고, 스타일만 준비되면 바로 층을 얹는다
  const ready = new Promise(res => { let done = false; const go = () => { if (!done && map.isStyleLoaded()) { done = true; res(); } }; map.on('style.load', go); map.on('styledata', go); map.on('load', go); });
  ready.then(() => {
    try { map.setProjection({ type: 'globe' }); } catch { /* 구버전 브라우저는 평면 */ }
    // 출처 표시는 접어 둔다(ⓘ를 누르면 펼쳐짐). 작은 지도를 가리지 않게.
    el.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');
    for (const [id, src] of Object.entries(LAYERS)) {
      map.addSource(id, { type: 'raster', tiles: src.tiles, tileSize: 256, maxzoom: src.maxzoom, attribution: src.attribution });
      map.addLayer({ id, type: 'raster', source: id, layout: { visibility: 'none' }, paint: { 'raster-opacity': id === 'lights' ? 0.85 : 1 } });
    }
    const t0 = iso10(Date.now() - 60 * 60e3);
    for (const id of CLOUD_IDS) {
      map.addSource(id, { type: 'raster', tiles: cloudTiles(id, t0), tileSize: 256, maxzoom: 6, attribution: 'NASA GIBS, 위성: JMA Himawari / NOAA GOES' });
      map.addLayer({ id, type: 'raster', source: id, layout: { visibility: 'none' }, paint: { 'raster-opacity': 0.75, 'raster-fade-duration': 0 } });
    }
    map.addSource('storms', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({ id: 'storms', type: 'circle', source: 'storms', layout: { visibility: 'none' }, paint: { 'circle-radius': 9, 'circle-color': '#d93025', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 } });
    map.addLayer({ id: 'storms-label', type: 'symbol', source: 'storms', layout: { visibility: 'none', 'text-field': ['get', 'name'], 'text-size': 12, 'text-offset': [0, 1.4], 'text-font': ['Noto Sans Bold'] },
      paint: { 'text-color': '#d93025', 'text-halo-color': '#ffffff', 'text-halo-width': 2 } });
    map.addSource('dem', DEM);
    map.addSource('dirs', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({ id: 'dirs-line', type: 'line', source: 'dirs', paint: {
      'line-color': ['get', 'color'], 'line-width': ['get', 'width'], 'line-dasharray': ['case', ['get', 'dash'], ['literal', [2, 2]], ['literal', [1, 0]]] } });
    // 초보용 한눈 지도: 격자 칸(구름 덮개) / 점(바다 상태)
    map.addSource('grid', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({ id: 'grid-fill', type: 'fill', source: 'grid', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': ['get', 'color'], 'fill-opacity': ['get', 'opacity'] } });
    map.addLayer({ id: 'grid-dot', type: 'circle', source: 'grid', filter: ['==', ['geometry-type'], 'Point'], paint: {
      'circle-color': ['get', 'color'], 'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 5, 9, 11], 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1.5 } });
    map.on('click', 'dirs-line', e => {
      const f = e.features[0]; if (!f) return;
      new window.maplibregl.Popup({ closeButton: false }).setLngLat(e.lngLat).setHTML(`<b>${f.properties.label}</b><br>${f.properties.info || ''}`).addTo(map);
    });
    map.on('mouseenter', 'dirs-line', () => (map.getCanvas().style.cursor = 'pointer'));
    map.on('mouseleave', 'dirs-line', () => (map.getCanvas().style.cursor = ''));
    map.addLayer({ id: 'dirs-label', type: 'symbol', source: 'dirs', filter: ['==', ['get', 'end'], true], layout: {
      'text-field': ['get', 'label'], 'text-size': 13, 'text-font': ['Noto Sans Bold'], 'text-offset': [0, -0.9], 'text-allow-overlap': true },
      paint: { 'text-color': ['get', 'color'], 'text-halo-color': dark ? '#0f1115' : '#ffffff', 'text-halo-width': 2 } });
  });

  for (const p of places) {
    const dot = document.createElement('button');
    dot.className = 'pin'; dot.setAttribute('aria-label', p.name);
    dot.addEventListener('click', e => { e.stopPropagation(); onPick?.({ lat: p.lat, lon: p.lon, place: p }); });
    new window.maplibregl.Marker({ element: dot }).setLngLat([p.lon, p.lat]).addTo(map);
  }
  let picked;
  if (pickable) map.on('click', e => {
    const { lat, lng } = e.lngLat;
    if (!picked) { const m = document.createElement('div'); m.className = 'pin picked'; picked = new window.maplibregl.Marker({ element: m }); }
    picked.setLngLat([lng, lat]).addTo(map);
    onPick?.({ lat, lon: lng });
  });

  let terrainOn = false, lastDirs = null;
  return {
    map, ready,
    setLayer(id) {
      ready.then(() => {
        for (const k of Object.keys(LAYERS)) if (map.getLayer(k)) map.setLayoutProperty(k, 'visibility', k === id ? 'visible' : 'none');
        const cl = id === 'clouds' ? 'visible' : 'none';
        for (const k of [...CLOUD_IDS, 'storms', 'storms-label']) if (map.getLayer(k)) map.setLayoutProperty(k, 'visibility', cl);
      });
    },
    // 구름 위성 시각 바꾸기(재생에도 쓴다)
    setCloudTime(ms) { ready.then(() => { for (const id of CLOUD_IDS) map.getSource(id)?.setTiles(cloudTiles(id, iso10(ms))); }); },
    async loadStorms() { const f = await storms().catch(() => []); await ready; map.getSource('storms')?.setData({ type: 'FeatureCollection', features: f }); return f; },
    toggleTerrain(on = !terrainOn) {
      if (!map.getSource('dem')) return terrainOn;
      terrainOn = on;
      if (on) {
        map.setTerrain({ source: 'dem', exaggeration: 1.5 });
        if (!map.getLayer('hill')) map.addLayer({ id: 'hill', type: 'hillshade', source: 'dem', paint: { 'hillshade-exaggeration': 0.4 } }, 'dirs-line');
        map.easeTo({ pitch: 62, duration: 600 });
      } else {
        map.setTerrain(null);
        if (map.getLayer('hill')) map.removeLayer('hill');
        map.easeTo({ pitch: 0, duration: 600 });
      }
      return terrainOn;
    },
    // dirs: [{ az, label, color, km, inbound, dash, width }]
    // inbound=true 는 그쪽에서 들어오는 것(바람·파도): 바깥에서 지점으로 그린다.
    setDirections(c, dirs) {
      lastDirs = { c, dirs };
      const feats = dirs.filter(d => d.az != null).map(d => {
        const far = dest(c.lat, c.lon, d.az, d.km || 25), here = [c.lon, c.lat];
        const coords = d.inbound ? [far, here] : [here, far];
        return [
          { type: 'Feature', properties: { color: d.color, label: d.label, info: d.info || '', dash: !!d.dash, width: d.width || 3 }, geometry: { type: 'LineString', coordinates: coords } },
          { type: 'Feature', properties: { color: d.color, label: d.label, end: true, width: 0, dash: false }, geometry: { type: 'Point', coordinates: far } },
        ];
      }).flat();
      ready.then(() => map.getSource('dirs')?.setData({ type: 'FeatureCollection', features: feats }));
    },
    // 방향선 하나를 화면에 꽉 차게 보여 주고 설명을 띄운다
    focusDirection(key) {
      const d = lastDirs?.dirs.find(x => x.key === key); if (!d || d.az == null) return;
      const far = dest(lastDirs.c.lat, lastDirs.c.lon, d.az, d.km || 25);
      map.fitBounds([[Math.min(far[0], lastDirs.c.lon), Math.min(far[1], lastDirs.c.lat)], [Math.max(far[0], lastDirs.c.lon), Math.max(far[1], lastDirs.c.lat)]], { padding: 60, duration: 600 });
      new window.maplibregl.Popup({ closeButton: false }).setLngLat(far).setHTML(`<b>${d.label}</b><br>${d.info || ''}`).addTo(map);
    },
    setGrid(features) { ready.then(() => map.getSource('grid')?.setData({ type: 'FeatureCollection', features })); },
    bounds() { const b = map.getBounds(); return { w: b.getWest(), e: b.getEast(), s: b.getSouth(), n: b.getNorth() }; },
    onMoveEnd(fn) { map.on('moveend', fn); },
    flyTo(lat, lon, z) { map.flyTo({ center: [lon, lat], zoom: z ?? Math.max(map.getZoom(), 9) }); },
    resize() { map.resize(); },
  };
}

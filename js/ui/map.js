// 지도: MapLibre GL JS(BSD-3) + OpenFreeMap 타일(상업 허용, 키 없음) + NASA GIBS 위성·야간광(CC0).
// 근거: reports/지도·위성·사진 약관 2026-12-01.md. 지도 라이브러리는 지도 화면에서만 불러온다.
const ML = 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl';
const STYLES = { day: 'https://tiles.openfreemap.org/styles/liberty', night: 'https://tiles.openfreemap.org/styles/dark', contrast: 'https://tiles.openfreemap.org/styles/positron' };
const GIBS = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best';
const LAYERS = {
  sat: { tiles: [`${GIBS}/BlueMarble_NextGeneration/default/2004-08-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg`], maxzoom: 8, attribution: 'NASA GIBS Blue Marble' },
  lights: { tiles: [`${GIBS}/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png`], maxzoom: 8, attribution: 'NASA GIBS Black Marble' },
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

export async function mountMap(el, { places, look, onPick, center }) {
  await loadLib();
  const styleKey = look === 'night' ? 'night' : look === 'contrast' ? 'contrast' : 'day';
  const map = new window.maplibregl.Map({
    container: el, style: STYLES[styleKey], center: center || [122, 20], zoom: center ? 8 : 3,
    attributionControl: { compact: true },
  });
  map.addControl(new window.maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  map.addControl(new window.maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: false } }), 'top-right');

  map.on('load', () => {
    for (const [id, src] of Object.entries(LAYERS)) {
      map.addSource(id, { type: 'raster', tiles: src.tiles, tileSize: 256, maxzoom: src.maxzoom, attribution: src.attribution });
      map.addLayer({ id, type: 'raster', source: id, layout: { visibility: 'none' }, paint: { 'raster-opacity': id === 'lights' ? 0.85 : 1 } });
    }
  });

  for (const p of places) {
    const dot = document.createElement('button');
    dot.className = 'pin'; dot.setAttribute('aria-label', p.name);
    dot.addEventListener('click', e => { e.stopPropagation(); onPick({ lat: p.lat, lon: p.lon, place: p }); });
    new window.maplibregl.Marker({ element: dot }).setLngLat([p.lon, p.lat]).addTo(map);
  }

  let picked;
  map.on('click', e => {
    const { lat, lng } = e.lngLat;
    if (!picked) {
      const m = document.createElement('div'); m.className = 'pin picked';
      picked = new window.maplibregl.Marker({ element: m });
    }
    picked.setLngLat([lng, lat]).addTo(map);
    onPick({ lat, lon: lng });
  });

  return {
    map,
    setLayer(id) {
      for (const k of Object.keys(LAYERS)) if (map.getLayer(k)) map.setLayoutProperty(k, 'visibility', k === id ? 'visible' : 'none');
    },
    flyTo(lat, lon) { map.flyTo({ center: [lon, lat], zoom: Math.max(map.getZoom(), 9) }); },
  };
}

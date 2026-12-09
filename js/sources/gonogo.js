// 자료처 어댑터: GONOGO 자체 날씨(ECMWF 공개 예보·DWD ICON·NOAA GFS + 한국 첫 사흘 기상청 단기예보).
// 서버(/api/wx, functions/api/wx.js)가 6시간마다 만든 값을 읽는다. 돌려주는 모양은 openmeteo.js 와 같다.
// 바다(파도·수온·조석)·대기질: 등록 장소는 서버가 붙인 Copernicus Marine·CAMS 값, 지도에서 찍은 지점만 아직 Open-Meteo.
// 12-09부터 사이트 기본 자료처(sources/index.js ACTIVE='gonogo'). 서버 자료가 없거나 범위 밖이면 Open-Meteo 로 대신한다.
import { fetchConditions as fetchOpenMeteo } from './openmeteo.js?v=20261209152630';

export const SOURCE_CREDIT = {
  text: 'Weather: ECMWF open data (CC BY 4.0, processed by GONOGO) · DWD ICON · NOAA GFS · 기상청 단기예보(공공누리 제1유형) · 지도에서 고른 지점 일부: Open-Meteo.com (CC BY 4.0)',
  url: 'https://www.ecmwf.int/en/forecasts/datasets/open-data',
};
export const AIR_CREDIT = { text: 'Air quality: Copernicus Atmosphere Monitoring Service (CAMS)', url: 'https://atmosphere.copernicus.eu/' };
export const MARINE_CREDIT = { text: 'Marine: Copernicus Marine Service (E.U. Copernicus Marine Service Information)', url: 'https://marine.copernicus.eu/' };

const API = '/api/wx';
const MARINE = [
  'wave_height', 'wave_direction', 'wave_period', 'swell_wave_height', 'swell_wave_direction',
  'swell_wave_period', 'sea_surface_temperature', 'ocean_current_velocity', 'ocean_current_direction',
  'sea_level_height_msl',
];
const MREN = {
  wave_height: 'wave', wave_direction: 'waveDir', wave_period: 'wavePeriod',
  swell_wave_height: 'swell', swell_wave_direction: 'swellDir', swell_wave_period: 'swellPeriod',
  sea_surface_temperature: 'sst', ocean_current_velocity: 'current', ocean_current_direction: 'currentDir',
  sea_level_height_msl: 'tide',
};

function parseLocal(iso, offset) {
  const [d, t] = iso.split('T');
  const [y, m, day] = d.split('-').map(Number);
  const [hh, mm] = t.split(':').map(Number);
  return Date.UTC(y, m - 1, day, hh, mm) - offset * 1000;
}
async function getJSON(url) {
  const r = await fetch(url);
  if (!r.ok) { const e = new Error(`자료를 못 받았어 (${r.status})`); e.status = r.status; throw e; }
  return r.json();
}

// 지도에서 찍은 지점의 고도: Mapzen Terrain Tiles(terrarium, z12). 사이트 지형·지평선과 같은 자료. 실패하면 없이 간다.
async function elevAt(lat, lon) {
  try {
    const Z = 12, n = 2 ** Z, x = (lon + 180) / 360 * n, r = lat * Math.PI / 180;
    const y = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n, tx = Math.floor(x), ty = Math.floor(y);
    const im = new Image(); im.crossOrigin = 'anonymous';
    const ok = await Promise.race([new Promise(res => { im.onload = () => res(true); im.onerror = () => res(false); im.src = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${tx}/${ty}.png`; }),
      new Promise(res => setTimeout(() => res(false), 2500))]);
    if (!ok) return null;
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const px = Math.min(255, Math.floor((x - tx) * 256)), py = Math.min(255, Math.floor((y - ty) * 256));
    const d = g.getImageData(px, py, 1, 1).data;
    return Math.max(0, d[0] * 256 + d[1] + d[2] / 256 - 32768);
  } catch { return null; }
}

async function weather(place) {
  if (!place.custom) {
    try { return await getJSON(`${API}?id=${encodeURIComponent(place.id)}`); } catch (e) { if (e.status !== 404) throw e; }
  }
  const elev = await elevAt(place.lat, place.lon);
  const q = `lat=${place.lat.toFixed(4)}&lon=${place.lon.toFixed(4)}${elev != null ? `&elev=${Math.round(elev)}` : ''}${place.sea === true ? '&sea=1' : ''}`;
  return getJSON(`${API}?${q}`);
}

export async function fetchConditions(place) {
  let w;
  try { w = await weather(place); } catch { return fetchOpenMeteo(place); }   // 자체 자료가 없거나 범위 밖이면 지금까지처럼
  const base = `latitude=${place.lat}&longitude=${place.lon}&timezone=auto&forecast_days=7&past_days=2`;
  const mUrl = `https://marine-api.open-meteo.com/v1/marine?${base}&cell_selection=sea&hourly=${MARINE.join(',')}`;
  const aUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${place.lat}&longitude=${place.lon}&timezone=auto&forecast_days=5&hourly=pm10,pm2_5,aerosol_optical_depth`;
  // 등록 장소는 서버가 붙여 준 바다(Copernicus Marine)·대기질(CAMS)을 쓰고, 없을 때만 Open-Meteo 로
  const own = (x, max) => x?.times?.length && x.v && x.times[x.times.length - 1] > Date.now() + max;
  const ownM = own(w.marine, 48 * 3600e3), ownA = own(w.air, 24 * 3600e3);
  const [m, aq] = await Promise.all([
    place.sea === false || ownM ? Promise.resolve(null) : getJSON(mUrl).catch(() => null),
    ownA ? Promise.resolve(null) : getJSON(aUrl).catch(() => null),
  ]);
  const times = w.times, v = { ...w.v };
  const alignOwn = (src, keys, step) => {   // 서버 값(UTC ms 칸) → 날씨 시간 칸. 3시간 값은 가까운 칸으로
    const idx = new Map(src.times.map((t, i) => [t, i]));
    for (const k of keys) {
      const a = src.v[k]; if (!a) continue;
      v[k] = times.map(ms => { let i = idx.get(ms); if (i === undefined && step > 1) { for (let d = 1; d < step && i === undefined; d++) i = idx.get(ms - d * 3600e3) ?? idx.get(ms + d * 3600e3); } return i === undefined || a[i] == null ? null : a[i]; });
    }
  };
  if (ownM) alignOwn(w.marine, ['wave', 'waveDir', 'wavePeriod', 'swell', 'swellDir', 'swellPeriod', 'sst', 'current', 'currentDir', 'tide'], 1);
  if (ownA) alignOwn(w.air, ['pm10', 'pm25', 'aod'], 3);
  const align = (src, keyMap, conv) => {
    if (!src?.hourly) return;
    const idx = new Map(src.hourly.time.map((t, i) => [parseLocal(t, src.utc_offset_seconds), i]));
    for (const [k, name] of keyMap) {
      const a = src.hourly[k]; if (!a) continue;
      v[name] = times.map(ms => { const i = idx.get(ms); return i === undefined || a[i] == null ? null : conv ? conv(k, a[i]) : a[i]; });
    }
  };
  align(m, MARINE.map(k => [k, MREN[k]]), (k, x) => (k === 'ocean_current_velocity' ? x / 3.6 : x));
  align(aq, [['pm10', 'pm10'], ['pm2_5', 'pm25'], ['aerosol_optical_depth', 'aod']]);
  const sea = !!(v.wave && v.wave.some(x => x != null));
  // 시간대: 서버가 아는 이름(등록 장소) → 없으면 바다·대기질 응답의 시간대
  const tzSrc = aq || m;
  return {
    sea, times, offset: w.timezone ? w.offset : (tzSrc?.utc_offset_seconds ?? w.offset), timezone: w.timezone || tzSrc?.timezone || 'UTC',
    fetchedAt: Date.now(), source: w.source,
    grid: { lat: w.grid?.lat, lon: w.grid?.lon, seaLat: m?.latitude, seaLon: m?.longitude },
    v, models: w.models || [], air: ownA || !!aq?.hourly, elevation: w.elevation, run: w.run, kma: w.kma, ext: w.ext || null, marineSrc: ownM ? 'cmems' : m ? 'open-meteo' : null, airSrc: ownA ? 'cams' : aq ? 'open-meteo' : null,
  };
}

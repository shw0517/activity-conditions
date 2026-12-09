// 자료처 어댑터: Open-Meteo (무료판은 비상업 전용 — 혼자 시험하는 동안만 쓴다).
// 다른 자료처로 갈아 끼울 때는 같은 모양을 돌려주면 된다:
//   { times: [UTC ms...], offset: 초, source: '이름', v: { 변수이름: [값...] } }
// 변수 이름과 단위는 아래 VARS 가 기준이다(바람 m/s, 해류 m/s, 온도 °C, 시정 m).

const WEATHER = [
  'temperature_2m', 'relative_humidity_2m', 'dew_point_2m', 'precipitation_probability',
  'precipitation', 'weather_code', 'cloud_cover', 'cloud_cover_low', 'cloud_cover_mid',
  'cloud_cover_high', 'visibility', 'wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m',
  'wind_speed_120m', 'wind_direction_120m', 'cape', 'wind_speed_850hPa', 'wind_speed_700hPa',
  'apparent_temperature', 'snowfall', 'freezing_level_height',
];
const MARINE = [
  'wave_height', 'wave_direction', 'wave_period', 'swell_wave_height', 'swell_wave_direction',
  'swell_wave_period', 'sea_surface_temperature', 'ocean_current_velocity', 'ocean_current_direction',
  'sea_level_height_msl',
];

// 앱 안에서 쓰는 이름
const RENAME = {
  temperature_2m: 'temp', relative_humidity_2m: 'rh', dew_point_2m: 'dew',
  precipitation_probability: 'pop', precipitation: 'rain', weather_code: 'wcode',
  cloud_cover: 'cloud', cloud_cover_low: 'cloudLow', cloud_cover_mid: 'cloudMid', cloud_cover_high: 'cloudHigh',
  visibility: 'vis', wind_speed_10m: 'wind', wind_direction_10m: 'windDir', wind_gusts_10m: 'gust',
  wind_speed_120m: 'wind120', wind_direction_120m: 'windDir120', cape: 'cape', wind_speed_850hPa: 'wind850', wind_speed_700hPa: 'wind700',
  apparent_temperature: 'feels', snowfall: 'snow', freezing_level_height: 'freeze',
  wave_height: 'wave', wave_direction: 'waveDir', wave_period: 'wavePeriod',
  swell_wave_height: 'swell', swell_wave_direction: 'swellDir', swell_wave_period: 'swellPeriod',
  sea_surface_temperature: 'sst', ocean_current_velocity: 'current', ocean_current_direction: 'currentDir',
  sea_level_height_msl: 'tide',
};

export const SOURCE_CREDIT = { text: 'Weather data by Open-Meteo.com (CC BY 4.0) · Marine: E.U. Copernicus Marine Service Information', url: 'https://open-meteo.com/' };
// 대기질(미세먼지·연무)은 CAMS 자료다. Open-Meteo 이용 조건: CAMS와 Open-Meteo를 함께 밝힌다.
export const AIR_CREDIT = { text: 'Air quality: Copernicus Atmosphere Monitoring Service (CAMS)', url: 'https://atmosphere.copernicus.eu/' };
// 예보 모델끼리 맞는지 비교(같은 시각에 모델마다 값이 얼마나 다른지)
const MODELS = [['ecmwf_ifs025', 'ECMWF'], ['gfs_seamless', 'GFS'], ['icon_seamless', 'ICON']];

const PAST_DAYS = 2;   // 지난 48시간 비(시야 추정)에 쓴다
const DAYS = 7;

function parseLocal(iso, offset) {
  // "2026-12-01T13:00" 은 그 장소의 현지 시각이다 → UTC ms 로 바꾼다
  const [d, t] = iso.split('T');
  const [y, m, day] = d.split('-').map(Number);
  const [hh, mm] = t.split(':').map(Number);
  return Date.UTC(y, m - 1, day, hh, mm) - offset * 1000;
}

async function getJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`자료를 못 받았어 (${r.status})`);
  return r.json();
}

export async function fetchConditions(place) {
  const base = `latitude=${place.lat}&longitude=${place.lon}&timezone=auto&forecast_days=${DAYS}&past_days=${PAST_DAYS}`;
  const wUrl = `https://api.open-meteo.com/v1/forecast?${base}&wind_speed_unit=ms&hourly=${WEATHER.join(',')}`;
  const mUrl = `https://marine-api.open-meteo.com/v1/marine?${base}&cell_selection=sea&hourly=${MARINE.join(',')}`;

  const aUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${place.lat}&longitude=${place.lon}&timezone=auto&forecast_days=5&hourly=pm10,pm2_5,aerosol_optical_depth`;
  const eUrl = `https://api.open-meteo.com/v1/forecast?${base}&wind_speed_unit=ms&hourly=wind_speed_10m,precipitation,cloud_cover&models=${MODELS.map(x => x[0]).join(',')}`;
  // 등록 장소: 바다(Copernicus Marine)·대기질(CAMS)은 GONOGO 서버가 하루 한 번 받아 둔 값을 쓴다(같은 원자료, Open-Meteo 호출 줄이기).
  // 날씨(기온·바람·비)는 실측 채점이 끝날 때까지 Open-Meteo 그대로.
  const reg = !place.custom && place.id && !String(place.id).startsWith('pt:');
  const own = reg ? await fetch(`/api/wx?id=${encodeURIComponent(place.id)}`).then(r => (r.ok ? r.json() : null)).catch(() => null) : null;
  const fresh = (x, ahead) => x?.times?.length && x.v && x.times[x.times.length - 1] > Date.now() + ahead;
  const ownM = fresh(own?.marine, 48 * 3600e3) ? own.marine : null, ownA = fresh(own?.air, 24 * 3600e3) ? own.air : null;
  const [w0, m, aq, ens] = await Promise.all([
    getJSON(wUrl).catch(e => { if (own?.times?.length) return null; throw e; }),   // 실패해도 우리 서버 날씨가 있으면 그걸로
    place.sea === false || ownM ? Promise.resolve(null) : getJSON(mUrl).catch(() => null),
    ownA ? Promise.resolve(null) : getJSON(aUrl).catch(() => null),
    getJSON(eUrl).catch(() => null),
  ]);

  // Open-Meteo 날씨가 안 오면(한도·장애) GONOGO 서버 날씨(ECMWF·GFS·ICON + 한국은 기상청)로 대신 보여 준다
  const w = w0 || { utc_offset_seconds: own.offset, timezone: own.timezone || 'UTC', latitude: own.grid?.lat, longitude: own.grid?.lon, elevation: own.elevation, fallback: true };
  const offset = w.utc_offset_seconds;
  const times = w0 ? w.hourly.time.map(t => parseLocal(t, offset)) : own.times;
  const v = {};
  if (w0) { for (const k of WEATHER) v[RENAME[k]] = w.hourly[k]; } else Object.assign(v, own.v);

  if (m && m.hourly) {
    // 바다 자료를 날씨 시간축에 맞춘다
    const idx = new Map(m.hourly.time.map((t, i) => [parseLocal(t, m.utc_offset_seconds), i]));
    for (const k of MARINE) {
      const src = m.hourly[k];
      v[RENAME[k]] = times.map(ms => {
        const i = idx.get(ms);
        if (i === undefined || src[i] == null) return null;
        return k === 'ocean_current_velocity' ? src[i] / 3.6 : src[i]; // km/h → m/s
      });
    }
  }

  // 다른 시간축 자료를 날씨 시간축에 맞춘다
  const align = (src, keyMap) => { if (!src?.hourly) return; const idx = new Map(src.hourly.time.map((t, i) => [parseLocal(t, src.utc_offset_seconds), i]));
    for (const [k, name] of keyMap) { const a = src.hourly[k]; if (!a) continue; v[name] = times.map(ms => { const i = idx.get(ms); return i === undefined ? null : a[i]; }); } };
  align(aq, [['pm10', 'pm10'], ['pm2_5', 'pm25'], ['aerosol_optical_depth', 'aod']]);
  const alignOwn = (src, keys, step) => {   // 서버 값(UTC ms 칸) → 날씨 시간 칸. 3시간 값은 가까운 칸으로
    const idx = new Map(src.times.map((t, i) => [t, i]));
    for (const k of keys) { const a = src.v[k]; if (!a) continue;
      v[k] = times.map(ms => { let i = idx.get(ms); for (let d = 1; i === undefined && d < step; d++) i = idx.get(ms - d * 3600e3) ?? idx.get(ms + d * 3600e3); return i === undefined || a[i] == null ? null : a[i]; }); }
  };
  if (ownM) alignOwn(ownM, ['wave', 'waveDir', 'wavePeriod', 'swell', 'swellDir', 'swellPeriod', 'sst', 'current', 'currentDir', 'tide'], 1);
  if (ownA) alignOwn(ownA, ['pm10', 'pm25', 'aod'], 3);
  const models = w0 ? [] : (own.models || []);
  for (const [id, name] of (w0 ? MODELS : [])) {
    if (!ens?.hourly?.[`wind_speed_10m_${id}`]) continue;
    align(ens, [[`wind_speed_10m_${id}`, `m_wind_${id}`], [`precipitation_${id}`, `m_rain_${id}`], [`cloud_cover_${id}`, `m_cloud_${id}`]]);
    if (v[`m_wind_${id}`]?.some(x => x != null)) models.push({ id, name });
  }
  // 바다 값이 하나도 없으면 육지다(지도에서 찍은 지점은 이걸로 가린다)
  const sea = !!(v.wave && v.wave.some(x => x != null));
  return {
    sea, times, offset, timezone: w.timezone, fetchedAt: Date.now(), source: w0 ? 'Open-Meteo' : (own.source || 'GONOGO'),
    grid: { lat: w.latitude, lon: w.longitude, seaLat: m?.latitude, seaLon: m?.longitude },
    v, models, air: !!ownA || !!aq?.hourly, elevation: w.elevation, marineSrc: ownM ? 'cmems' : m?.hourly ? 'open-meteo' : null, airSrc: ownA ? 'cams' : aq?.hourly ? 'open-meteo' : null,
    ext: own?.ext || null,   // 8~16일 경향(GONOGO 서버, GFS) — 날씨 출처와 상관없이 붙인다
  };
}

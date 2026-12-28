// 자료처 어댑터: GONOGO 자체 날씨(ECMWF 공개 예보·DWD ICON·NOAA GFS + 한국 첫 사흘 기상청 단기예보).
// 서버(/api/wx, functions/api/wx.js)가 6시간마다 만든 값을 읽는다. 돌려주는 모양은 예전 openmeteo.js 와 같다.
// 바다(파도·수온·조석)·대기질: 등록 장소는 서버가 붙인 Copernicus Marine·CAMS 값.
// 지도에서 찍은 지점은 서버가 가까운 등록 장소 값을 붙여 준다(바다 30km·대기질 50km 안). 그보다 멀면 바다·대기질 없이 간다.
// 12-09부터 사이트 기본이자 유일한 자료처. 서버가 실패해도 다른 곳(Open-Meteo 등)으로 가지 않는다:
// 오류에 code('offline'|'outside'|'server')를 붙여 던지고, 화면(app.js loadPlace)이 저장본이나 안내 문구를 보인다.
const KO = () => (globalThis.__lang || 'ko') === 'ko';   // 12-25: 한국어 화면에 영어 이름표가 남지 않게
const WX_CREDIT = 'ECMWF open data (CC BY 4.0, processed by GONOGO) · DWD ICON · NOAA GFS · 기상청 단기예보(공공누리 제1유형)';
export const SOURCE_CREDIT = {
  get text() { return `${KO() ? '날씨' : 'Weather'}: ${WX_CREDIT}`; },
  url: 'https://www.ecmwf.int/en/forecasts/datasets/open-data',
};
export const AIR_CREDIT = { get text() { return `${KO() ? '대기질' : 'Air quality'}: Copernicus Atmosphere Monitoring Service (CAMS)`; }, url: 'https://atmosphere.copernicus.eu/' };
export const MARINE_CREDIT = { get text() { return `${KO() ? '바다' : 'Marine'}: Copernicus Marine Service (E.U. Copernicus Marine Service Information)`; }, url: 'https://marine.copernicus.eu/' };

const API = '/api/wx';
async function getJSON(url) {
  let r;
  try { r = await fetch(url); } catch { const e = new Error('연결 없음'); e.code = 'offline'; throw e; }
  if (!r.ok) {
    let body = null; try { body = await r.json(); } catch { /* 본문 없음 */ }
    const e = new Error(`자료를 못 받음 (${r.status})`); e.status = r.status;
    e.code = r.status === 404 && body?.error === 'outside' ? 'outside' : 'server';
    throw e;
  }
  return r.json();
}

// 지도에서 찍은 지점의 고도: Mapzen Terrain Tiles(terrarium, z12). 사이트 지형·지평선과 같은 자료. 실패하면 없이 간다.
async function elevAt(lat, lon) {
  try {
    const Z = 12, n = 2 ** Z, x = (lon + 180) / 360 * n, r = lat * Math.PI / 180;
    const y = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n, tx = Math.floor(x), ty = Math.floor(y);
    const im = new Image(); im.crossOrigin = 'anonymous';
    const ok = await Promise.race([new Promise(res => { im.onload = () => res(true); im.onerror = () => res(false); im.src = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${tx}/${ty}.png`; }),
      new Promise(res => setTimeout(() => res(false), 1200))]);
    if (!ok) return null;
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const px = Math.min(255, Math.floor((x - tx) * 256)), py = Math.min(255, Math.floor((y - ty) * 256));
    const d = g.getImageData(px, py, 1, 1).data;
    return Math.max(0, d[0] * 256 + d[1] + d[2] / 256 - 32768);
  } catch { return null; }
}

// 새 지도 장소는 높이를 미리 계산해 둠(tools/elev_fill.py, 12-23). 누를 때마다 외국 서버를 0.5~1.2초 기다리던 것을 없앰. 없으면 예전처럼 직접
const ELP = new Map();
export const elevOf = async place => {
  if (place.zk) { const [cc, k] = place.zk.includes('~') ? place.zk.split('~') : [place.zk.slice(0, 2), place.zk], f = `z-${cc}`; if (!ELP.has(f)) ELP.set(f, fetch(`/data/world/index/el/${f}.json`).then(r => (r.ok ? r.json() : {})).catch(() => ({}))); const v = (await ELP.get(f))[k]; if (v != null) return v; }   // 지역·도시(tools/elev_zone.py, 12-24)
  if (/^w[0-9a-f]{8}$/.test(place.id || '')) { const k = place.id.slice(1, 3); if (!ELP.has(k)) ELP.set(k, fetch(`/data/world/index/el/${k}.json`).then(r => (r.ok ? r.json() : {})).catch(() => ({}))); const v = (await ELP.get(k))[place.id]; if (v != null) return v; }
  return elevAt(place.lat, place.lon);
};

// 12-27: 목록이 한꺼번에 부르는 여러 곳을 6곳씩 묶어 한 번에(요청 24번 → 4번). 한 곳뿐이거나 묶음 답이 이상하면 예전처럼 한 곳씩. 한국은 기상청을 기다릴 수 있어 따로 묶음
let MQ = null; const KRQ = q => q.lat > 32.8 && q.lat < 38.8 && q.lon > 124 && q.lon < 132;
const many = s => { if (typeof document === 'undefined') return getJSON(`${API}?${s}`); return new Promise((ok, no) => { if (!MQ) { MQ = []; setTimeout(flush, 16); } const p = new URLSearchParams(s); MQ.push({ s, lat: +p.get('lat'), lon: +p.get('lon'), m: ['lat', 'lon', 'elev', 'sea'].map(k => p.get(k) || '').join(','), ok, no }); }); };
function flush() {
  const L = MQ, one = q => getJSON(`${API}?${q.s}`).then(q.ok, q.no); MQ = null;
  for (const G of [L.filter(KRQ), L.filter(q => !KRQ(q))]) for (let i = 0; i < G.length; i += 6) {
    const g = G.slice(i, i + 6); if (g.length === 1) { one(g[0]); continue; }
    getJSON(`${API}?m=${g.map(q => q.m).join(';')}`).then(r => { if (!Array.isArray(r) || r.length !== g.length) return g.forEach(one);
      g.forEach((q, k) => { const w = r[k]; if (w?.times) q.ok(w); else if (w?.error === 'outside') { const e = new Error('자료를 못 받음 (404)'); e.status = 404; e.code = 'outside'; q.no(e); } else one(q); }); }, e => (e.code === 'offline' ? g.forEach(q => q.no(e)) : g.forEach(one)));
  }
}
async function weather(place) {
  if (!place.custom && !place.world) {   // 새 지도 장소(world)는 등록 번호가 없어서 바로 좌표로(전엔 번호로 한 번 묻고 404 뒤 다시 물어 0.5초 더 걸림, 12-21)
    try { return await getJSON(`${API}?id=${encodeURIComponent(place.id)}`); } catch (e) { if (e.status !== 404) throw e; }
  }
  const elev = place.elev !== undefined ? place.elev : await elevOf(place);   // 고도는 산 기온 보정에 필요(빼지 않음). 12-21 저녁: 기다리는 한도만 2.5→1.2초
  const q = `lat=${place.lat.toFixed(4)}&lon=${place.lon.toFixed(4)}${elev != null ? `&elev=${Math.round(elev)}` : ''}${place.sea === true || (place.world && place.sea !== false) ? '&sea=1' : ''}`;
  return many(q);
}

// 시간대 이름을 모르는 지점(가까운 등록 장소가 없음): 서버가 경도로 어림한 차이를 'UTC+9' 처럼 적는다
const utcName = off => { const m = Math.round((off || 0) / 60), h = Math.floor(Math.abs(m) / 60), r = Math.abs(m) % 60; return `UTC${m < 0 ? '−' : '+'}${h}${r ? ':' + String(r).padStart(2, '0') : ''}`; };

export async function fetchConditions(place) {
  const w = await weather(place);   // 실패하면 그대로 던진다(code 붙음). 다른 자료처로 넘기지 않는다
  // 바다(Copernicus Marine)·대기질(CAMS): 등록 장소는 그 장소 값, 지도 지점은 서버가 붙인 가까운 등록 장소 값
  const own = (x, max) => x?.times?.length && x.v && x.times[x.times.length - 1] > Date.now() + max;
  const ownM = place.sea !== false && own(w.marine, 48 * 3600e3), ownA = own(w.air, 24 * 3600e3);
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
  const sea = !!(v.wave && v.wave.some(x => x != null));
  return {
    sea, times, offset: w.offset, timezone: w.timezone || utcName(w.offset),
    fetchedAt: Date.now(), source: w.source,
    grid: { lat: w.grid?.lat, lon: w.grid?.lon },
    v, models: w.models || [], air: !!ownA, elevation: w.elevation, run: w.run, kma: w.kma, ext: w.ext || null,
    marineSrc: ownM ? 'cmems' : null, airSrc: ownA ? 'cams' : null,
    seaFrom: ownM ? w.seaFrom || null : null, airFrom: ownA ? w.airFrom || null : null,   // 지도 지점: 값을 빌려 온 등록 장소 {id, km}
  };
}

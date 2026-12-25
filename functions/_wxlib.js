// GONOGO 날씨 조각 읽기·지점 값 만들기. Pages Function(api/wx.js)과 자동 작업(.github/wx/places.mjs)이 같이 쓴다.
// 밑줄로 시작하는 파일이라 주소가 되지 않는다.
//
// 조각 형식은 .github/wx/common.py 맨 위 설명 참고(3시간 칸 73개, int16, 결측 -32768).
// 여기서 하는 일과 근거(모두 공개 공식·정의만 쓴다):
//  - 공간 보간: 둘레 4점 쌍선형 보간. 육지 지점은 육지 칸만, 바다 지점은 바다 칸만 쓰는 '마스크 보간'
//    (WRF 전처리 metgrid 의 masked interpolation 과 같은 일반 방법). 해당 칸이 없으면 4점 모두.
//  - 고도 보정: 표준대기 기온감률 6.5 K/km(ICAO 표준대기, ISO 2533). 상대습도는 그대로 두고 이슬점을 다시 계산.
//  - 시간 보간: 순간값은 Catmull-Rom 3차 에르미트(Catmull & Rom 1974), 누적값은 3시간 합을 시간마다 고르게.
//  - 습도·이슬점: Magnus 식(Alduchov & Eskridge 1996, a=17.625, b=243.04 °C).
//  - 바람 120m: 100m 바람에 거듭제곱 법칙(지수 1/7, Hellmann/Peterson & Hennessey 1978).
//  - 체감온도: 호주 기상청(BoM) Steadman 그늘 식 AT = Ta + 0.33e − 0.70ws − 4.00 (ws = 10m 풍속 m/s).
//  - 눈: 물 높이 1mm = 눈 1cm(10:1 비율, 미국 기상청 관행).
//  - 날씨 코드: WMO 4677 코드 뜻(0~3 구름, 45 안개, 61~65 비, 71~75 눈, 80~82 소나기, 85~86 소낙눈, 95 뇌우)에
//    아래 wcode() 의 공개 기준을 붙였다.

export const LAPSE = 0.0065;
const H = 3600e3;

// ---------------- 물리 식 ----------------
const esat = t => 6.1094 * Math.exp(17.625 * t / (t + 243.04));
export const rhFrom = (t, td) => (t == null || td == null ? null : Math.max(0, Math.min(100, 100 * esat(td) / esat(t))));
export function dewFrom(t, rh) {
  if (t == null || rh == null) return null;
  const g = Math.log(Math.max(rh, 0.1) / 100) + 17.625 * t / (t + 243.04);
  return 243.04 * g / (17.625 - g);
}
export const windDir = (u, v) => (u == null || v == null ? null : (Math.atan2(-u, -v) * 180 / Math.PI + 360) % 360);
export function feels(t, rh, ws) {           // BoM, 그늘(복사 항 없음)
  if (t == null || rh == null || ws == null) return null;
  const e = rh / 100 * 6.105 * Math.exp(17.27 * t / (237.7 + t));
  return t + 0.33 * e - 0.70 * ws - 4.00;
}
// 구름량 → 코드 0~3: WMO 운량 옥타(8분위). 1옥타 이하 0, 4옥타 이하 1, 7옥타 이하 2, 8옥타 3
export const cloudCode = c => (c == null ? null : c <= 12.5 ? 0 : c <= 50 ? 1 : c <= 87.5 ? 2 : 3);
// 비 세기: 미국기상학회(AMS) 용어집 'rain' — 약함 2.5mm/h 이하, 보통 7.6mm/h 이하, 강함 그 이상.
// 비 시작: 0.1mm/h(기상청 강수량 최소 범주).
export const rainCode = (r, shower) => (shower ? (r <= 2.5 ? 80 : r <= 7.6 ? 81 : 82) : (r <= 2.5 ? 61 : r <= 7.6 ? 63 : 65));
// 눈 세기: 기상청 단기예보 눈의양 구분(시간당 1cm 미만 '보통 눈', 1cm 이상 '많은 눈'). 0.5cm 미만을 '약한 눈'으로 우리가 나눔.
export const snowCode = (s, shower) => (shower ? (s < 1 ? 85 : 86) : (s < 0.5 ? 71 : s < 1 ? 73 : 75));
// 뇌우: 대류가용잠재에너지 1000 J/kg 이상(미국 SPC 'moderately unstable' 구간 시작)이면서 대류성 강수 1mm/h 이상
export function wcode({ rain, cp, snowWE, snow, cloud, cape, vis }) {
  if (rain == null && cloud == null) return null;
  const r = rain ?? 0, c = cp ?? 0;
  if (cape != null && cape >= 1000 && (cp != null ? c : r) >= 1) return 95;
  if (r >= 0.1) {
    const shower = c >= 0.5 * r;
    if ((snowWE ?? 0) >= 0.5 * r && (snow ?? 0) >= 0.1) return snowCode(snow, shower);
    return rainCode(r, shower);
  }
  if (vis != null && vis < 1000) return 45;       // WMO: 안개 = 시정 1km 미만
  return cloudCode(cloud);
}

// ---------------- 조각 읽기 ----------------
const LE = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
function i16(buf, byteOff, n) {
  if (LE) return new Int16Array(buf, byteOff, n);
  const dv = new DataView(buf, byteOff, n * 2), a = new Int16Array(n);
  for (let i = 0; i < n; i++) a[i] = dv.getInt16(i * 2, true);
  return a;
}
const tileSets = new WeakMap();
function hasTile(G, key) {
  let s = tileSets.get(G); if (!s) { s = new Set(G.tiles); tileSets.set(G, s); }
  return s.has(key);
}
const normLon = lon => ((((lon + 180) % 360) + 360) % 360) - 180;

// 지점 둘레 4점 기록과 쌍선형 가중치
async function corners(store, man, G, kind, lat, lon) {
  const ln = normLon(lon);
  const ti = Math.floor((lat - G.lat0) / G.deg), tj = Math.floor((ln + 180) / G.deg);
  const tkey = `${ti}_${tj}`;
  if (!hasTile(G, tkey)) return null;
  const y = (lat - (G.lat0 + ti * G.deg)) / G.res, x = (ln - (-180 + tj * G.deg)) / G.res;
  const r0 = Math.max(0, Math.min(Math.floor(y), G.n - 2)), c0 = Math.max(0, Math.min(Math.floor(x), G.n - 2));
  const fy = y - r0, fx = x - c0, rec = G.rec, key = `grid/${man.run}/${kind}/${tkey}.bin`;
  const [b0, b1] = await Promise.all([store.range(key, (r0 * G.n + c0) * rec, 2 * rec), store.range(key, ((r0 + 1) * G.n + c0) * rec, 2 * rec)]);
  if (!b0 || !b1) return null;
  const n = rec / 2;
  return {
    recs: [i16(b0, 0, n), i16(b0, rec, n), i16(b1, 0, n), i16(b1, rec, n)],
    w: [(1 - fy) * (1 - fx), (1 - fy) * fx, fy * (1 - fx), fy * fx],
    lat: G.lat0 + ti * G.deg + (r0 + Math.round(fy)) * G.res, lon: -180 + tj * G.deg + (c0 + Math.round(fx)) * G.res,
  };
}

function blend(cs, w, off, scale, M) {
  let s = 0, ws = 0;
  for (let i = 0; i < 4; i++) { const q = cs.recs[i][off]; if (q === M || !w[i]) continue; s += w[i] * q; ws += w[i]; }
  return ws > 1e-9 ? (s / ws) * scale : null;
}

// 3시간 칸 → 1시간
function hourly(slots, kind, nh) {
  const out = new Array(nh).fill(null);
  for (let h = 0; h < nh; h++) {
    if (kind === 'acc' || kind === 'max' || kind === 'int') {
      const k = Math.ceil(h / 3), s = slots[k];
      out[h] = s == null ? null : kind === 'acc' ? s / 3 : s;
      continue;
    }
    const k = Math.floor(h / 3), f = (h % 3) / 3, a = slots[k];
    if (f === 0) { out[h] = a; continue; }
    const b = slots[k + 1];
    if (a == null || b == null) continue;
    if (kind === 'lin') { out[h] = a + (b - a) * f; continue; }
    const p = slots[k - 1], q = slots[k + 2];
    const m0 = p != null ? (b - p) / 2 : b - a, m1 = q != null ? (q - a) / 2 : b - a;
    const f2 = f * f, f3 = f2 * f;
    out[h] = (2 * f3 - 3 * f2 + 1) * a + (f3 - 2 * f2 + f) * m0 + (-2 * f3 + 3 * f2) * b + (f3 - f2) * m1;
  }
  return out;
}

const r1 = x => (x == null || !isFinite(x) ? null : Math.round(x * 10) / 10);
const r2 = x => (x == null || !isFinite(x) ? null : Math.round(x * 100) / 100);
const r0 = x => (x == null || !isFinite(x) ? null : Math.round(x));
const clip = (x, a, b) => (x == null ? null : Math.max(a, Math.min(b, x)));

export const MODELS = [['ecmwf_ifs025', 'ECMWF'], ['gfs_seamless', 'GFS'], ['icon_seamless', 'ICON']];

// store: { json(key) → 객체|null, range(key, offset, length) → ArrayBuffer|null }
// opts: { elev: 지점 고도(m, 없으면 모델 지형), land: true/false(없으면 육지 비율로 판단), mask: false 면 육지·바다 구분 없이 }
export async function readPoint(store, man, lat, lon, opts = {}) {
  const M = man.missing, NT = man.nt;
  const fc = await corners(store, man, man.fine, 'f', lat, lon);
  if (!fc) return null;
  const cc = await corners(store, man, man.coarse, 'c', lat, lon);
  // 육지·바다 구분 가중치
  const lsm = fc.recs.map(r => r[1] * 0.001);
  const land = opts.land ?? (lsm.reduce((s, x, i) => s + x * fc.w[i], 0) >= 0.5);
  let w = opts.mask === false ? fc.w.slice() : fc.w.map((x, i) => ((lsm[i] >= 0.5) === land ? x : 0));
  if (w.reduce((a, b) => a + b, 0) < 1e-9) w = fc.w.slice();
  const zModel = blend(fc, w, 0, 1, M);
  const slotsF = {}, slotsC = {};
  man.fine.vars.forEach(([name, scale], vi) => {
    const a = new Array(NT); for (let k = 0; k < NT; k++) a[k] = blend(fc, w, 2 + vi * NT + k, scale, M); slotsF[name] = a;
  });
  if (cc) man.coarse.vars.forEach(([name, scale], vi) => {
    const a = new Array(NT); for (let k = 0; k < NT; k++) a[k] = blend(cc, cc.w, vi * NT + k, scale, M); slotsC[name] = a;
  });
  const nh = man.kRun * 3 + man.maxHours + 1;
  const kindF = Object.fromEntries(man.fine.vars.map(([n, , k]) => [n, k]));
  const kindC = Object.fromEntries(man.coarse.vars.map(([n, , k]) => [n, k]));
  const hf = n => (slotsF[n] ? hourly(slotsF[n], kindF[n], nh) : new Array(nh).fill(null));
  const hc = n => (slotsC[n] ? hourly(slotsC[n], kindC[n], nh) : new Array(nh).fill(null));

  const T0 = hf('t2m'), D0 = hf('d2m'), u = hf('u10'), v10 = hf('v10'), u1 = hf('u100'), v1 = hf('v100');
  const dz = opts.elev != null && zModel != null ? zModel - opts.elev : 0;
  const temp = [], dew = [], rh = [];
  for (let h = 0; h < nh; h++) {
    const t0 = T0[h], rh0 = rhFrom(t0, D0[h]);
    const t = t0 == null ? null : t0 + LAPSE * dz;
    temp.push(t); rh.push(rh0); dew.push(dz ? dewFrom(t, rh0) : D0[h]);
  }
  const wind = u.map((x, i) => (x == null || v10[i] == null ? null : Math.hypot(x, v10[i])));
  const k120 = Math.pow(120 / 100, 1 / 7);
  const wind120 = u1.map((x, i) => (x == null || v1[i] == null ? null : Math.hypot(x, v1[i]) * k120));
  const rain = hf('tp'), cp = hf('cp'), sf = hf('sf');
  const cloud = hf('tcc'), cape = hf('cape'), vis = hc('vis');
  const V = {
    temp: temp.map(r1), rh: rh.map(r0), dew: dew.map(r1),
    pop: hc('pop').map(x => r0(clip(x, 0, 100))), rain: rain.map(r2),
    cloud: cloud.map(x => r0(clip(x, 0, 100))), cloudLow: hf('lcc').map(x => r0(clip(x, 0, 100))),
    cloudMid: hf('mcc').map(x => r0(clip(x, 0, 100))), cloudHigh: hf('hcc').map(x => r0(clip(x, 0, 100))),
    vis: vis.map(x => r0(clip(x, 0, 1e9))),
    wind: wind.map(r1), windDir: u.map((x, i) => r0(windDir(x, v10[i]))),
    gust: hf('gust').map((g, i) => r1(g == null ? null : Math.max(g, wind[i] ?? 0))),
    wind120: wind120.map(r1), windDir120: u1.map((x, i) => r0(windDir(x, v1[i]))),
    cape: cape.map(x => r0(clip(x, 0, 1e9))), wind850: hc('w850').map(r1), wind700: hc('w700').map(r1),
    snow: sf.map(x => r2(x == null ? null : x * 1.0)), freeze: hc('freeze').map(r0),
  };
  V.feels = temp.map((t, i) => r1(feels(t, rh[i], wind[i])));
  V.wcode = rain.map((r, i) => wcode({ rain: r, cp: cp[i], snowWE: sf[i], snow: sf[i], cloud: cloud[i], cape: cape[i], vis: vis[i] }));
  const models = [];
  for (const [id, name] of MODELS) {
    const mw = hc(`m_wind_${id}`);
    if (!mw.some(x => x != null)) continue;
    V[`m_wind_${id}`] = mw.map(r1); V[`m_rain_${id}`] = hc(`m_rain_${id}`).map(r2); V[`m_cloud_${id}`] = hc(`m_cloud_${id}`).map(r0);
    const mt = hc(`m_temp_${id}`), mg = hc(`m_gust_${id}`), z = opts.elev ?? zModel;   // 12-25 셋을 합친 판정. 기온은 해수면 값으로 저장돼 있어 그 장소 높이로
    if (z != null && mt.some(x => x != null) && mg.some(x => x != null)) { V[`m_temp_${id}`] = mt.map(x => r1(x == null ? null : x - LAPSE * z)); V[`m_gust_${id}`] = mg.map((g, i) => r1(g == null ? null : Math.max(g, mw[i] ?? 0))); }
    models.push({ id, name });
  }
  const times = Array.from({ length: nh }, (_, h) => man.t0Ms + h * H);
  return {
    times, v: V, models, run: man.run,
    grid: { lat: Math.round(fc.lat * 1000) / 1000, lon: Math.round(fc.lon * 1000) / 1000, land, modelElev: r0(zModel) },
    elevation: opts.elev ?? r0(zModel), dz,
  };
}

// 체감·날씨 코드를 다시 계산(기상청 값을 덮어쓴 뒤 쓴다)
export function refeel(V, i) { V.feels[i] = r1(feels(V.temp[i], V.rh[i], V.wind[i])); }

// 시간대 이름 → 지금 시각의 UTC 차이(초). Intl 이 없는 곳은 경도로 어림.
export function offsetFor(tz, lon, at = Date.now()) {
  if (tz) {
    try {
      const s = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'longOffset' }).formatToParts(new Date(at)).find(p => p.type === 'timeZoneName')?.value || '';
      const m = s.match(/GMT([+-])(\d{2}):?(\d{2})?/);
      if (m) return (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 3600 + Number(m[3] || 0) * 60);
      if (s === 'GMT') return 0;
    } catch { /* 아래로 */ }
  }
  return Math.round(lon / 15) * 3600;
}

export const SOURCE_NAME = 'GONOGO (ECMWF·ICON·GFS)';

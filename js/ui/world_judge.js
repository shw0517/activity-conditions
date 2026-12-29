import { shutOn, shutWord, seasonHard, BLOOM, bloomM, loadSS, ssOf, ssAt, ssSay } from '../engine/shut.js?v=20261229122219';
import { derive, evaluateHour, local, setWorldDays } from '../engine/engine.js?v=20261229122219';
import { activityById } from '../activities/index.js?v=20261229122219';
import { SUB_ACT } from '../activities/scenic.js?v=20261229122219';
import { tell, INDOOR, COLD } from './say.js?v=20261229122219';
// 새 지도 장소 판정(12-20 대표 '되는 대로 적용해서 보여 줘'): GONOGO 서버 예보(16일, 12-21부터) + 판정 기준표(reports/GONOGO 구경·활동 판정 기준표 (2026-12-20))
// 2차(12-21): 세부 종류마다 자기 기준. 숫자 기준은 아래 SPEC, 출처는 기준표 md 의 '2차 판정 코드 기준' 절.
//  - 예전 11종목(프리다이빙·스쿠버·서핑·별 사진·등산·캠핑·낚시·패러·스카이다이빙·경비행기)은 site/js/activities/ 의 관문 판정을 그대로 돌린다(engine.js evaluateHour).
//  - 나머지 종류는 SPEC 의 시간별 규칙 → 그날 '가장 좋은 연속 시간대'로 판정(오전 추천 같은 시간대 이유가 여기서 나옴).
// 판정 말 4단계: 적기·가능·주의·불가(대표 12-20 확정). 16일 넘은 날짜는 지난 5년 기록(평년)으로 — 불가는 안 냄(12-21).
const LV = ['적기', '가능', '주의', '불가'];
export const LV_COLOR = { 적기: '#237f48', 가능: '#237f48', 주의: '#96610a', 불가: '#c23a32' };
export const GW = { 적기: 'GO', 가능: 'GO', 주의: '주의', 불가: 'NO-GO' };   // 화면에 찍는 낱말(12-23)
let _J = null;
const _get = u => fetch(u).then(r => (r.ok ? r.json() : {})).catch(() => ({}));
/* 조건 꼬리표(12-25, tools/mode_build.py): 추워야·바람이 있어야·파도가 볼거리·밤에 보는 곳은 보통 기준으로 재면 거꾸로 나와서 따로 잼. MODE_ON 을 false 로 하면 옛 기준으로 돌아감 */
const MODE_ON = true; let _M = {};
let _Jp; const rules = () => _J ? Promise.resolve(_J) : (_Jp ||= Promise.all([_get('/data/world/index/judge.json'), MODE_ON ? _get('/data/nh/mode.json') : {}]).then(([x, m]) => { _M = m || {}; return (_J = x); }));   // 한 번만 받음(12-23)
export const warmRules = () => { rules(); };   // 창문을 고르는 동안 기준표를 미리(12-25)
const ETC = { water_etc: 'outdoor_etc', sky_etc: 'outdoor_etc', land_etc: 'outdoor_etc', scene_etc: 'outdoor_etc', sight_etc: 'outdoor_etc', sightsee: 'outdoor_etc' };
const subOf = p => _M[p.id] || ETC[p.a] || p.a || 'outdoor_etc';

// 여행 날짜: 12-22 대표 결정 — 기본은 오늘, 고르는 곳은 검색칸 옆 달력 하나(하루·기간). 저장은 왼쪽 판과 같은 ac:trip { from, to }
export function trip() {
  const t0 = ymd(new Date()), n0 = baseDay();
  try { const t = JSON.parse(localStorage.getItem('ac:trip')); if (t?.from && (t.to || t.from) >= t0) return { from: t.from < t0 ? t0 : t.from, to: t.to || t.from }; } catch { /* */ }
  return { from: n0, to: n0 };
}
export const baseDay = () => { const d = new Date(); if (d.getHours() >= 20) d.setDate(d.getDate() + 1); return ymd(d); };
export function tripDate() { return trip().from; }
export function setTrip(t) { try { t ? localStorage.setItem('ac:trip', JSON.stringify(t)) : localStorage.removeItem('ac:trip'); localStorage.removeItem('we:date'); } catch { /* */ } dispatchEvent(new CustomEvent('we:date', { detail: t?.from })); dispatchEvent(new CustomEvent('ac:trip', { detail: t })); }
export function setTripDate(v) { setTrip(v ? { from: v, to: v } : null); }
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dateLabel = s => { const d = new Date(s + 'T12:00'); return `${d.getMonth() + 1}/${d.getDate()}(${'일월화수목금토'[d.getDay()]})`; };
const daysAhead = s => Math.round((new Date(s + 'T12:00') - new Date(ymd(new Date()) + 'T12:00')) / 864e5);
const pad = n => String(n).padStart(2, '0');
const addDay = (s, n) => { const d = new Date(s + 'T12:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

// ── 해·달(계산, API 없음). 판정은 '몇 시 칸'만 쓰므로 몇 분 오차는 괜찮다(NOAA 간이식)
function solar(dateStr) {
  const d = new Date(dateStr + 'T12:00Z'), n = Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5);
  const g = 2 * Math.PI / 365 * (n - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  return { eq, dec };
}
// 해 뜨는(rise) / 지는 시각(현지 시, 소수 시간). 백야·극야면 null
function sunHour(dateStr, lat, lon, offSec, rise = false) {
  const { eq, dec } = solar(dateStr), r = Math.PI / 180;
  const c = (Math.cos(90.833 * r) / (Math.cos(lat * r) * Math.cos(dec)) - Math.tan(lat * r) * Math.tan(dec));
  if (c < -1 || c > 1) return null;
  const ha = Math.acos(c) / r, utcMin = 720 - 4 * (lon + (rise ? ha : -ha)) - eq;
  return (((utcMin + offSec / 60) / 60) % 24 + 24) % 24;
}
// 그 시각 해 높이(°)
function sunAltAt(ms, lat, lon) {
  const d = new Date(ms), { eq, dec } = solar(d.toISOString().slice(0, 10)), r = Math.PI / 180;
  const tst = d.getUTCHours() * 60 + d.getUTCMinutes() + eq + 4 * lon, ha = (tst / 4 - 180) * r;
  const cz = Math.sin(lat * r) * Math.sin(dec) + Math.cos(lat * r) * Math.cos(dec) * Math.cos(ha);
  return 90 - Math.acos(Math.max(-1, Math.min(1, cz))) / r;
}
// 달 밝기(0~1): 삭망월 평균으로 근사(±몇 %). 사이트에 astronomy-engine 이 있으면 그걸로(고도까지)
const moonIllumApprox = ms => { const age = ((ms - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % 29.530588853; return (1 - Math.cos(2 * Math.PI * (age < 0 ? age + 29.530588853 : age) / 29.530588853)) / 2; };
function moonAt(ms, lat, lon) {
  const A = typeof window !== 'undefined' ? window.Astronomy : null;
  if (A) {
    try {
      const o = new A.Observer(lat, lon, 0), d = new Date(ms), eq = A.Equator('Moon', d, o, true, true);
      return { il: A.Illumination('Moon', d).phase_fraction, alt: A.Horizon(d, o, eq.ra, eq.dec, 'normal').altitude };
    } catch { /* 아래로 */ }
  }
  return { il: moonIllumApprox(ms), alt: null };
}

// ── 예보 = 우리 서버(/api/wx 지점 모드: ECMWF·ICON·GFS, 한국은 기상청) — 12-09부터 사이트는 Open-Meteo 를 쓰지 않음(비상업 조건).
// sea=true: 바다 격자 + 30km 안 등록 바다 지점의 파고·너울·수온·해류(Copernicus Marine)를 붙여 달라고 묻는다(물·해안 종류만).
// 판정 코드가 읽던 모양(hourly/daily)에 raw(서버 값 그대로 + 파생 값)를 함께 돌려준다. world_page.js 는 forecast(lat, lon) 로 부른다.
const _fc = new Map();
// 다른 예보(미국·독일)의 값으로 바꾼 것(12-25): 바람·비·구름·기온·돌풍을 예보마다 따로. 습도는 유럽 예보의 수증기 양을 같이 쓰고, 파도·수온·시야·비 확률은 원래 하나뿐이라 같은 값.
// 기온·돌풍이 없는 옛 자료면 합치지 않는다: 바람·비·구름만으로 합치면 'GO 인데 실제 NO-GO' 가 1.6→2.1% 로 나빠지고, 다섯을 다 쓰면 1.2% 로 좋아짐(tools/fcscore/verdict2.mjs, SHARE=1)
const MODEL = { gfs: 'gfs_seamless', icon: 'icon_seamless' }, ES = t => 6.105 * Math.exp(17.27 * t / (237.7 + t));
function altV(w, m) {
  const V = w.v || {}, k = MODEL[m], [ws, mm, cl, tp, gu] = ['wind', 'rain', 'cloud', 'temp', 'gust'].map(q => V[`m_${q}_${k}`]); if (![ws, mm, cl, tp, gu].every(a => a?.some(x => x != null))) return null;
  const or = (a, key) => a.map((x, i) => x ?? V[key]?.[i] ?? null), wind = or(ws, 'wind'), temp = or(tp, 'temp');
  const feels = temp.map((t, i) => { const t0 = V.temp?.[i], h = V.rh?.[i]; return t == null || t0 == null || h == null ? V.feels?.[i] ?? null : t + .33 * Math.min(h / 100 * ES(t0), ES(t)) - .7 * (wind[i] || 0) - 4; });
  return { ...V, wind, temp, feels, rain: or(mm, 'rain'), cloud: or(cl, 'cloud'), gust: or(gu, 'gust').map((g, i) => (g == null ? null : Math.max(g, wind[i] || 0))), dew: (V.dew || []).map((x, i) => (x == null || temp[i] == null || V.temp?.[i] == null ? x : temp[i] - (V.temp[i] - x))),
    has: ws.map((x, i) => x != null && mm[i] != null && cl[i] != null && tp[i] != null && gu[i] != null) };
}
const fcOf = async (p, sea) => { const f = await forecast(p.lat, p.lon, sea, p.id); p._f = f; return p._m && p._m !== 'ec' && f?.alt ? f.alt(p._m) : f; };
// 예보를 같이 쓰는 조건(12-24): 1km 안이면서 땅 높이도 100m 안. 전에는 높이를 안 봐서 골짜기 마을이 산꼭대기 예보로 판정되는 일이 있었음
const _fk = new Map();
function forecast(lat, lon, sea = false, id = '', zk = '') {   // id·zk(나라~지역이나 도시 열쇠): 미리 계산해 둔 땅 높이를 찾는 데 씀(12-23)
  const k0 = `${id || zk || `${lat.toFixed(4)},${lon.toFixed(4)}`}${sea ? 's' : 'l'}`;
  if (!_fk.has(k0)) _fk.set(k0, (async () => {
    const { fetchConditions, elevOf } = await import('../sources/gonogo.js?v=20261229122219');
    const elev = await elevOf({ id, zk, lat, lon }), k = `${lat.toFixed(2)},${lon.toFixed(2)},${sea ? 's' : 'l'},${elev == null ? '' : Math.round(elev / 100)}`;
    if (!_fc.has(k)) _fc.set(k, (async () => {
      const w = await fetchConditions({ id, lat, lon, sea, elev, custom: true, world: true });   // custom: 등록 장소 id 로 먼저 묻지 않고 바로 지점으로
      return shape(w, lat, lon);
    })().catch(() => null));
    return _fc.get(k);
  })().catch(() => null));
  return _fk.get(k0);
}
// 서버 값 → 판정 코드가 읽는 모양. 장소 화면(worldDays)도 이미 받은 값으로 같은 모양을 만든다
function shape(w, lat, lon) {
    derive(w);   // rain48·dewSpread(예전 종목 관문이 씀)
    const off = (w.offset || 0) * 1000, V = w.v || {};
    const loc = ms => { const d = new Date(ms + off); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:00`; };
    const time = w.times.map(loc), g = key => w.times.map((_, i) => V[key]?.[i] ?? null);
    const hourly = { time, apparent_temperature: g('feels').map((x, i) => x ?? V.temp?.[i] ?? null), precipitation_probability: g('pop').map(x => x ?? 0), precipitation: g('rain').map(x => x ?? 0),
      weather_code: g('wcode').map(x => x ?? 0), cloud_cover_low: g('cloudLow').map(x => x ?? 0), cloud_cover_mid: g('cloudMid').map(x => x ?? 0), cloud_cover_high: g('cloudHigh').map(x => x ?? 0),
      visibility: g('vis').map(x => x ?? 20000), wind_speed_10m: g('wind').map(x => x ?? 0),
      temperature_2m: g('temp'), wind_gusts_10m: g('gust'), cloud_cover: g('cloud'), snowfall: g('snow'), wave_height: g('wave'), sea_surface_temperature: g('sst') };
    // 하루 칸: 앞 3일(폭포 판정용 지난 비)은 서버에 없으면 빈칸으로 채워 자리를 맞춘다
    const days = [...new Set(time.map(t => t.slice(0, 10)))];
    const dt = [addDay(days[0], -3), addDay(days[0], -2), addDay(days[0], -1), ...days];
    const hm = h => `${pad(Math.floor(h))}:${pad(Math.round((h % 1) * 60) % 60)}`;
    const daily = { time: dt,
      sunset: dt.map(d => `${d}T${hm(sunHour(d, lat, lon, w.offset || 0) ?? 18)}`),
      sunrise: dt.map(d => `${d}T${hm(sunHour(d, lat, lon, w.offset || 0, true) ?? 6)}`),
      precipitation_sum: dt.map(d => { const v = time.map((t, i) => (t.startsWith(d) ? hourly.precipitation[i] : null)).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) : null; }) };
    // 지난 비 합(시간 칸마다 직전 N시간, 자료가 시작된 뒤만): rs[i] = 0..i 합
    const rs = []; let acc = 0; for (const x of g('rain')) { acc += x || 0; rs.push(acc); }
    const alt = new Map();   // 미국·독일 예보로 바꾼 같은 모양(부를 때 만듦)
    return { hourly, daily, source: w.source, raw: w, time, rs, offset: w.offset || 0, seaKm: w.seaFrom?.km ?? null, alt: m => { if (!alt.has(m)) { const v = altV(w, m); alt.set(m, v ? shape({ ...w, v }, lat, lon) : null); } return alt.get(m); } };
}

// 비인지 눈인지: 예보의 눈 값과 날씨 코드로(기온으로 짐작하지 않음, 12-25 대표). 강수량이 아직 없고 확률만 있으면 앞뒤 12시간을 보고, 모르면 영하일 때만 '눈이나 비'
function wetName(V, i) {
  const C = V._wn ||= []; return C[i] ||= wetName1(V, i);   // 같은 예보를 여러 곳이 쓰므로 한 번만
}
function wetName1(V, i) {
  const S = k => (V.snow?.[k] || 0) > 0 && (V.snow[k] >= (V.rain?.[k] || 0) * .5) || [71, 73, 75, 77, 85, 86].includes(V.wcode?.[k]), P = k => (V.rain?.[k] || 0) >= .1;
  if (S(i)) return '눈'; if (P(i)) return '비';
  let s = 0, r = 0; for (let k = Math.max(0, i - 12); k <= i + 12; k++) { if (S(k)) s++; else if (P(k)) r++; }
  return s && !r ? '눈' : s && r ? '눈이나 비' : !r && (V.temp?.[i] ?? 9) <= 0 ? '눈이나 비' : '비';
}
// 그날(현지) from~to 시 칸 → 시간 객체. to <= from 이면 밤(그날 from 시 ~ 다음 날 to 시)
function hoursOf(fc, dateStr, from, to, p, only) {
  const V = fc.raw.v, T = fc.time, out = [];
  const next = addDay(dateStr, 1), night = to <= from;
  const sum = (i, n) => fc.rs[i] - (i - n >= 0 ? fc.rs[i - n] : 0);
  T.forEach((t, i) => {
    const d = t.slice(0, 10), hr = +t.slice(11, 13);
    const ok = only ? only.has(i) : night ? (d === dateStr && hr >= from) || (d === next && hr < to) : d === dateStr && hr >= from && hr < to;
    if (!ok) return;
    let sn24 = 0; for (let k = Math.max(0, i - 23); k <= i; k++) sn24 += V.snow?.[k] || 0;   // 눈(물 환산 mm ≈ 신적설 cm, 10:1)
    out.push({ i, hr, d, ms: fc.raw.times[i], t: V.temp?.[i], at: V.feels?.[i] ?? V.temp?.[i] ?? null, pp: V.pop?.[i] ?? 0, mm: V.rain?.[i] ?? 0, wc: V.wcode?.[i] ?? 0,
      cl: V.cloudLow?.[i] ?? 0, cm: V.cloudMid?.[i] ?? 0, ch: V.cloudHigh?.[i] ?? 0, c: V.cloud?.[i] ?? Math.max(V.cloudLow?.[i] ?? 0, V.cloudMid?.[i] ?? 0, V.cloudHigh?.[i] ?? 0),
      vis: V.vis?.[i] ?? null, ws: V.wind?.[i] ?? 0, g: V.gust?.[i] ?? null, w120: V.wind120?.[i] ?? null, sn: V.snow?.[i] ?? 0,
      wave: V.wave?.[i] ?? null, sst: V.sst?.[i] ?? null,
      r3: sum(i, 3), r12: sum(i, 12), r24: sum(i, 24), r48: sum(i, 48), r72: sum(i, 72), sn24, cov: i + 1, lat: p.lat, lon: p.lon, wn: wetName(V, i) });
  });
  return out;
}

// ── 시간별 규칙 조각. 각 조각은 {lv 0~3, k 무엇, t 이유 글(숫자 포함), c 원인} 을 돌려준다(없으면 null)
const R = (lv, k, t, c, m) => ({ lv, k, t, c, ...m });
const lim = (n, l, u) => (l[2] < 900 && l.every((x, i) => !i || x >= l[i - 1]) ? { n, lim: l, u } : { n, u });   // 숫자와 기준선(장소 화면 막대)
const up = (v, [a, b, c]) => (v == null ? 0 : v <= a ? 0 : v <= b ? 1 : v < c ? 2 : 3);           // 클수록 나쁨: ≤a 적기, ≤b 가능, <c 주의, ≥c 불가
const down = (v, [a, b, c]) => (v == null ? 0 : v >= a ? 0 : v >= b ? 1 : v >= c ? 2 : 3);         // 작을수록 나쁨(시야)
const inr = (v, [lo, hi]) => v >= lo && v <= hi;
const km = v => (v >= 10000 ? `${Math.round(v / 1000)}km` : `${(v / 1000).toFixed(1).replace(/\.0$/, '')}km`);
const STORM = [95, 96, 97, 99];
const rainT = x => (x.mm >= 0.1 ? `${x.wn === '눈' ? '눈' : '비'} 시간당 ${x.mm.toFixed(1)}mm` : `${x.wn || '비'} ${x.pp}%`);
const wetC = x => (x.wn === '눈' ? 'snow' : 'rain');
const tRain = (x, block = 0.5, warn = 0.1) => R(x.mm >= block ? 3 : (x.mm >= warn || x.pp >= 60) ? 2 : x.pp >= 30 ? 1 : 0, 'pp', rainT(x), wetC(x));
const tStorm = x => (STORM.includes(x.wc) ? R(3, 'storm', '천둥·번개', 'storm') : null);
const tFeel = (x, ok = [12, 27], fair = [-5, 33], warn = [-15, 35]) => {
  if (x.at == null) return null;
  const lv = inr(x.at, ok) ? 0 : inr(x.at, fair) ? 1 : inr(x.at, warn) ? 2 : 3;
  return R(lv, 'at', `체감 ${Math.round(x.at)}°C`, x.at > ok[1] ? 'heat' : 'cold');
};
const tWind = (x, s = [5, 8, 14]) => R(up(x.ws, s), 'ws', `바람 ${x.ws.toFixed(0)}m/s`, 'wind', lim(x.ws, s, 'm/s'));
const tGust = (x, s) => (x.g == null ? null : R(up(x.g, s), 'g', `돌풍 ${x.g.toFixed(0)}m/s`, 'wind', lim(x.g, s, 'm/s')));
const tVis = (x, s) => (x.vis == null ? null : R(Math.max(down(x.vis, s), [45, 48].includes(x.wc) ? 3 : 0), 'vis', `시야 ${km(x.vis)}`, 'view'));
const tLow = (x, s) => R(up(x.cl, s), 'cl', `낮은 구름 ${x.cl}%`, 'view', lim(x.cl, s, '%'));
const tCloud = (x, s) => R(up(x.c, s), 'c', `구름 ${x.c}%`, 'cloud', lim(x.c, s, '%'));
const tWave = (x, s) => (x.wave == null ? null : R(up(x.wave, s), 'wave', `파고 ${x.wave.toFixed(1)}m`, 'wave', lim(x.wave, s, 'm')));
const base = (x, o = {}) => [tRain(x, o.block, o.warn), tStorm(x), tFeel(x, o.ok, o.fair, o.warn2), tWind(x, o.ws)];
const ice = x => (x.t != null && x.t <= 0 && (x.mm >= 0.1 || x.sn > 0) ? R(3, 'ice', `기온 ${Math.round(x.t)}°C · 비·눈 결빙 위험`, 'ice') : null);
const rainSum = (x, n) => (x.cov >= n ? x[`r${n}`] : null);   // 자료가 그만큼 거슬러 올라가지 않으면 모름
const rainLite = (x, ok = 20) => R(x.mm >= 0.1 ? 3 : x.pp >= 60 ? 2 : x.pp >= ok ? 1 : 0, 'pp', rainT(x), wetC(x));   // 비가 오면 바로 불가인 종류

// 추위를 좋아하는 곳의 위험한 선(12-25): 캐나다 환경부 체감온도 표 — 영하 28도부터 30분 안에 동상을 입을 수 있어 주의, 영하 40도부터는 10분 안이라 NO-GO
const tChill = x => (x.at == null ? null : R(x.at <= -40 ? 3 : x.at <= -28 ? 2 : 0, 'at', `체감 ${Math.round(x.at)}°C`, 'cold'));
const tMelt = x => (x.t == null ? null : R(x.t > 5 ? 2 : x.t > 2 ? 1 : 0, 't', `기온 ${Math.round(x.t)}°C${x.t > 2 ? ' · 눈과 얼음 녹음' : ''}`, 'melt'));
const tWet = x => (x.mm >= 0.1 && x.wn !== '눈' ? R(x.mm >= 0.5 ? 3 : 2, 'pp', rainT(x), 'rain') : R(0, 'pp', rainT(x), wetC(x)));   // 눈은 점수를 깎지 않음, 비만
// 낮에 하는 것은 해 뜬 뒤부터 해 지기 전까지만(12-25 Fable 11번: 문섬 다이빙이 깜깜한 6시 판정). 해가 너무 짧거나 없는 곳은 원래 시간대
const DAY = new Set(['cave', 'zip', 'bike', 'horse', 'climb', 'ski', 'glacier', 'paddle', 'raft', 'whale', 'boat', 'swim', 'coast', 'view', 'mountain', 'waterfall', 'flower', 'diving', 'scuba', 'surf', 'hike', 'paraglide', 'skydive', 'aviation', 'snowview', 'snowact', 'kite', 'wave']);
const clip = (id, [from, to], c) => { if (!DAY.has(id) || to <= from || c.rise == null || c.set == null) return [from, to]; const w = id === 'diving' || id === 'scuba' ? [8, 16] : [from, to], a = Math.max(w[0], Math.ceil(c.rise)), b = Math.min(w[1], Math.floor(c.set)); return b - a >= 2 ? [a, b] : [from, to]; };
const EVE = c => [Math.min(20, Math.ceil((c.set ?? 18) + .3)), 23];   // 야시장·야경·불꽃: 해 진 뒤부터

// ── 종류별 기준(SPEC). win: [시작, 끝) 시 또는 해 시각으로 정하는 함수, L: 최소 연속 시간, keys: 이유 줄에 늘 보일 것, sea: 바다 자료를 믿는 거리(km)
// 숫자 출처는 기준표 md(기상청 특보·미 기상청 번개·영국동굴협회·미국카누협회·서울시 케이블카·웨더뉴스 리프트 등), 표시 없는 선은 경험칙.
const WALK = { win: [9, 18], L: 3, keys: ['at', 'pp'] };
const SPEC = {
  // 조건 꼬리표로 나눈 것(12-25). 좋아하는 조건과 위험한 선을 따로 둔다
  icefest: { win: [10, 21], L: 3, keys: ['at', 't'], hour: x => [tWet(x), tStorm(x), tChill(x), tMelt(x), tWind(x, [8, 12, 17]), tGust(x, [15, 17, 25])] },
  snowview: { win: [8, 18], L: 2, keys: ['at', 'vis'], hour: x => [tWet(x), tStorm(x), tChill(x), tMelt(x), tWind(x, [8, 12, 17]), tVis(x, [8000, 2000, 500])] },
  snowact: { win: [9, 17], L: 2, keys: ['at', 'ws'], hour: x => [tWet(x), tStorm(x), tChill(x), tMelt(x), tWind(x, [8, 12, 17]), tVis(x, [2000, 1000, 300])] },
  // 카이트서핑·윈드서핑: 국제카이트보딩협회 글의 편한 바람 12~25노트(6~13m/s), 30노트(15.4m/s) 넘으면 NO-GO. 약한 날은 위험이 아니라 아쉬운 날이라 주의
  kite: { win: [8, 19], L: 2, keys: ['ws', 'g'], sea: 30, hour: x => [tStorm(x), R(x.mm >= 2 ? 3 : x.mm >= 0.5 ? 2 : x.pp >= 60 ? 1 : 0, 'pp', rainT(x), wetC(x)),
    R(x.ws < 6 ? 2 : x.ws <= 13 ? 0 : x.ws < 15.4 ? 2 : 3, 'ws', `바람 ${x.ws.toFixed(1)}m/s`, x.ws < 6 ? 'weak' : 'wind', { n: x.ws, u: 'm/s' }), tGust(x, [15, 17, 20]), tVis(x, [2000, 1000, 500])] },
  // 파도 구경: 파도가 높다고 막지 않음. 기상청 풍랑경보 기준 5m(먼바다 파고)부터만 NO-GO
  wave: { win: [8, 18], L: 2, keys: ['wave', 'ws'], sea: 30, hour: x => [tRain(x, 2, 0.5), tStorm(x), tFeel(x, [12, 27], [-5, 33], [-60, 35]), tWind(x, [8, 12, 17]), tVis(x, [5000, 2000, 500]),
    x.wave == null ? null : R(x.wave >= 5 ? 3 : 0, 'wave', `파고 ${x.wave.toFixed(1)}m`, 'wave')] },
  // 운해: 끼는지는 예보로 못 정함(출처 있는 기준 없음) → 구름을 나쁘게 보지 않고, 비·바람·천둥만
  cloudsea: { win: c => [Math.max(3, Math.floor(c.rise ?? 6) - 1), Math.floor(c.rise ?? 6) + 4], L: 2, keys: ['pp', 'ws'], hour: x => [tRain(x), tStorm(x), tFeel(x, [5, 27], [-15, 33], [-60, 35]), tWind(x, [5, 8, 14])] },
  night: { win: EVE, L: 2, keys: ['at', 'pp'], hour: x => base(x, { ws: [7, 10, 14] }) },
  outdoor_etc: { ...WALK, hour: x => base(x) },
  city: { ...WALK, hour: x => base(x, { ws: [7, 10, 14] }) },
  oldtown: { ...WALK, hour: x => [...base(x, { ws: [7, 10, 14] }), x.mm >= 0.1 && x.mm < 0.5 ? R(2, 'pp', `비 시간당 ${x.mm.toFixed(1)}mm · 돌길 미끄럼 주의`, 'rain') : null] },
  castle: { ...WALK, hour: x => [...base(x, { ok: [10, 27], fair: [0, 32], ws: [6, 9, 14] }), tVis(x, [8000, 1000, 0]), ice(x)] },
  ruin: { ...WALK, hour: x => base(x, { ok: [10, 27], fair: [0, 31], ws: [7, 10, 14] }) },
  landmark: { ...WALK, hour: x => [...base(x, { ws: [7, 8.9, 14] }), x.ws >= 9 && x.ws < 14 ? R(2, 'ws', `바람 ${x.ws.toFixed(0)}m/s · 전망대 운영 중단 가능`, 'wind') : null] },
  park: { ...WALK, hour: x => [...base(x, { ws: [6, 10, 14] }), tGust(x, [13.9, 13.9, 20]), x.c > 70 ? R(1, 'c', `구름 ${x.c}%`, 'cloud') : null] },
  zoo: { ...WALK, hour: x => base(x, { ok: [10, 27], fair: [0, 30], ws: [8, 10, 14], block: 9e9, warn: 0.5 }) },
  theme: { ...WALK, hour: x => [...base(x, { ok: [12, 28], fair: [0, 32], ws: [6, 9, 14] }), tGust(x, [13.9, 13.9, 20])] },
  event: { ...WALK, win: [10, 22], hour: x => [...base(x, { ws: [7, 10, 14] }), tGust(x, [13.9, 13.9, 20])] },
  culture: { ...WALK, hour: x => base(x, { ws: [8, 10, 14] }) },
  religion: { ...WALK, hour: x => [tRain(x, 9e9, 0.1), tStorm(x), tFeel(x, [12, 27], [-5, 32.9], [-60, 60]), tWind(x, [8, 10, 14]),
    x.at != null && x.at >= 33 ? R(2, 'at', `체감 ${Math.round(x.at)}°C · 돌바닥 과열`, 'heat') : null] },
  spring: { win: [7, 22], L: 2, keys: ['at', 'ws'], hour: x => [tRain(x, 9e9, 0.5), tStorm(x), tFeel(x, [-5, 10], [-12, 27.9], [-60, 60]),
    x.at != null && x.at >= 28 ? R(2, 'at', `체감 ${Math.round(x.at)}°C · 입욕에 더운 기온`, 'heat') : x.at != null && x.at < -12 ? R(2, 'at', `체감 ${Math.round(x.at)}°C`, 'cold') : null,
    tWind(x, [5, 8, 14]), x.sn24 >= 5 ? R(x.sn24 >= 20 ? 3 : 2, 'sn', `하루 눈 ${Math.round(x.sn24)}cm`, 'snow') : null] },
  cave: { win: [9, 17], L: 2, keys: ['r72'], hour: x => {
    const r12 = x.r12, r72 = rainSum(x, 72);
    return [tStorm(x),
      R(r12 >= 25 ? 3 : r12 >= 10 || x.pp >= 40 ? 2 : x.pp >= 20 || r12 > 0.2 ? 1 : 0, 'r12', r12 >= 1 ? `12시간 비 ${Math.round(r12)}mm` : `비 ${x.pp}%`, 'flood'),
      r72 == null ? null : R(r72 >= 20 ? 2 : r72 >= 5 ? 1 : 0, 'r72', `최근 3일 비 ${Math.round(r72)}mm`, 'flood')];
  } },
  zip: { win: [9, 18], L: 2, keys: ['ws', 'g'], hour: x => [tRain(x), tStorm(x), tFeel(x), tWind(x, [5, 7, 9]), tGust(x, [8, 11, 15]),
    x.vis != null && x.vis < 3000 ? R(2, 'vis', `시야 ${km(x.vis)} · 전망 제한`, 'view') : null] },
  bike: { win: [7, 19], L: 3, keys: ['ws', 'at'], hour: x => {
    const r24 = rainSum(x, 24);
    return [tRain(x), tStorm(x), tFeel(x, [8, 25], [0, 32], [-15, 35]), tWind(x, [5, 8, 14]), tGust(x, [14.9, 14.9, 999]),
      x.t != null && x.t <= 2 ? R(2, 't', `기온 ${Math.round(x.t)}°C · 노면 결빙 가능`, 'ice') : null, ice(x),
      r24 == null ? null : R(r24 >= 10 ? 2 : r24 >= 1 ? 1 : 0, 'r24', `하루 비 ${Math.round(r24)}mm${r24 >= 10 ? ' · 노면 미끄럼 주의' : ''}`, 'rain'), x.vis != null && x.vis < 1000 ? R(2, 'vis', `시야 ${km(x.vis)}`, 'view') : null];
  } },
  horse: { win: [8, 18], L: 2, keys: ['at', 'ws'], hour: x => [tRain(x), tStorm(x), tFeel(x, [8, 25], [0, 32.9], [-12, 34.9]), tWind(x, [5, 8, 14]),
    x.t != null && x.t <= 0 && (x.mm > 0 || x.sn > 0) ? R(2, 'ice', `기온 ${Math.round(x.t)}°C · 비·눈 노면 결빙 위험`, 'ice') : null] },
  climb: { win: [8, 18], L: 3, keys: ['r48', 'at'], hour: x => {
    const r48 = rainSum(x, 48);
    return [rainLite(x), tStorm(x), tFeel(x, [5, 25], [0.1, 32.9], [-60, 60]), tWind(x, [5, 8, 17]),
      r48 == null ? null : R(r48 >= 10 ? 3 : r48 >= 2 ? 2 : r48 > 0.2 ? 1 : 0, 'r48', `이틀 비 ${Math.round(r48 * 10) / 10}mm${r48 >= 2 ? ' · 바위 젖음' : ''}`, 'rain')];
  } },
  ski: { win: [9, 17], L: 3, keys: ['t', 'ws'], hour: x => [tStorm(x),
    x.t == null ? null : R(inr(x.t, [-12, -2]) ? 0 : x.t <= 2.9 ? 1 : 2, 't', `기온 ${Math.round(x.t)}°C${x.t > 2 ? ' · 눈 녹음' : ''}`, x.t > 2 ? 'melt' : 'cold'),
    tChill(x),
    tWind(x, [8, 12, 18]), tGust(x, [14.9, 14.9, 999]), tVis(x, [2000, 1000, 500]),
    x.mm >= 0.1 && x.wn !== '눈' && (x.t ?? 0) > 0 ? R(2, 'pp', rainT(x), 'rain') : null,
    x.sn24 >= 20 ? R(2, 'sn', `하루 눈 ${Math.round(x.sn24)}cm · 운영 중단 가능`, 'snow') : null] },
  glacier: { win: [6, 15], L: 3, keys: ['t', 'vis'], hour: x => {
    const r72 = rainSum(x, 72);
    return [tStorm(x), x.wn === '눈' ? null : tRain(x, 9e9, 0.1), x.t == null ? null : R(inr(x.t, [-10, 2]) ? 0 : inr(x.t, [-15, 5]) ? 1 : 2, 't', `기온 ${Math.round(x.t)}°C${x.t > 5 ? ' · 얼음 녹음' : ''}`, x.t > 5 ? 'melt' : 'cold'),
      tChill(x), tWind(x, [8, 11, 17]), tVis(x, [5000, 2000, 500]),
      x.sn24 >= 20 ? R(3, 'sn', `하루 눈 ${Math.round(x.sn24)}cm`, 'snow') : null,
      r72 == null ? null : R(r72 >= 5 ? 2 : r72 >= 1 ? 1 : 0, 'r72', `최근 3일 비 ${Math.round(r72)}mm`, 'rain')];
  } },
  safari: { win: c => [Math.max(4, Math.floor(c.rise ?? 6) - 1), Math.min(23, Math.ceil(c.set ?? 18) + 1)], L: 2, keys: ['at', 'ws'], hour: (x, c) => [
    ...base(x, { ok: [5, 28], fair: [0, 32], ws: [5, 8, 14] }), tVis(x, [5000, 2000, 1000]),
    c.rise != null && c.set != null && x.hr > c.rise + 3 && x.hr < c.set - 3 ? R(2, 'time', '한낮 · 동물 휴식 시간', 'time') : null] },
  balloon: { win: c => [Math.max(3, Math.floor(c.rise ?? 6) - 1), Math.min(12, Math.floor(c.rise ?? 6) + 3)], L: 1, keys: ['ws', 'g'], hour: x => [
    rainLite(x), tStorm(x), tWind(x, [3, 4, 6.01]), tGust(x, [5, 7, 9.01]), tVis(x, [5000, 3000, 1000]), tLow(x, [30, 60, 101]),
    x.w120 != null && x.w120 >= 2 * Math.max(x.ws, 1) && x.w120 > 6 ? R(2, 'w120', `120m 바람 ${x.w120.toFixed(0)}m/s · 고도별 바람 차이`, 'wind') : null] },
  // 물(바다 자료는 sea=true 로 물었을 때만, 가까운 등록 바다 지점 기준)
  paddle: { win: [8, 18], L: 2, keys: ['ws', 'wave'], sea: 10, hour: x => [tRain(x), tStorm(x), tFeel(x), tWind(x, [5.1, 8.2, 14]), tGust(x, [8, 11.9, 999]), tWave(x, [0.5, 1, 3]),
    x.sst != null && x.sst <= 10 ? R(2, 'sst', `수온 ${Math.round(x.sst)}°C`, 'water') : null, x.vis != null && x.vis < 1000 ? R(2, 'vis', `시야 ${km(x.vis)}`, 'view') : null] },
  raft: { win: [9, 17], L: 3, keys: ['r72', 'at'], hour: x => {
    const r72 = rainSum(x, 72);
    return [tStorm(x), R(x.pp >= 60 ? 2 : x.pp >= 30 || x.mm >= 0.1 ? 1 : 0, 'pp', rainT(x), 'rain'),
      x.r3 >= 60 || x.r12 >= 110 ? R(3, 'r12', `12시간 비 ${Math.round(x.r12)}mm · 호우`, 'flood') : null,
      r72 == null ? null : R(r72 >= 150 ? 3 : r72 >= 100 ? 2 : r72 > 60 ? 1 : r72 >= 20 ? 0 : r72 >= 5 ? 1 : 2, 'r72', `최근 3일 비 ${Math.round(r72)}mm${r72 < 5 ? ' · 수량 적음' : r72 >= 100 ? ' · 수위 상승' : ''}`, r72 < 5 ? 'dry' : 'flood'),
      x.at == null ? null : R(x.at < 15 ? 2 : x.at < 20 ? 1 : 0, 'at', `체감 ${Math.round(x.at)}°C`, 'cold')];
  } },
  whale: { win: [8, 17], L: 2, keys: ['wave', 'ws'], sea: 30, hour: x => [tRain(x), tStorm(x), tWind(x, [5.1, 8.2, 11]), tWave(x, [1, 1.5, 2.5]), tVis(x, [5000, 5000, 1000])] },
  boat: { win: [8, 18], L: 2, keys: ['wave', 'ws'], sea: 10, hour: x => [tRain(x), tStorm(x), tFeel(x), tWind(x, [5.1, 8.3, 14]), tWave(x, [0.5, 1.5, 3]), tVis(x, [3000, 3000, 1000])] },
  swim: { win: [10, 18], L: 2, keys: ['sst', 'wave'], sea: 10, hour: x => [tRain(x), tStorm(x), tWind(x, [7, 10, 12.01]), tWave(x, [0.5, 1, 1.51]),
    x.sst != null ? R(x.sst >= 23 ? 0 : x.sst >= 20 ? 1 : x.sst >= 17 ? 2 : 3, 'sst', `수온 ${Math.round(x.sst)}°C`, 'water')
      : x.at == null ? null : R(x.at >= 27 ? 0 : x.at >= 22 ? 1 : 2, 'at', `체감 ${Math.round(x.at)}°C · 수온 자료 없음`, 'water'),
    x.at != null && x.at >= 33 ? R(2, 'at', `체감 ${Math.round(x.at)}°C`, 'heat') : null] },
  coast: { ...WALK, keys: ['ws', 'wave'], sea: 30, hour: x => [...base(x, { ok: [15, 30], fair: [-5, 33], ws: [7, 10, 14] }), x.c > 50 ? R(1, 'c', `구름 ${x.c}%`, 'cloud') : null,
    x.wave == null ? null : R(x.wave >= 3 ? 3 : x.wave >= 2 ? 2 : 0, 'wave', `파고 ${x.wave.toFixed(1)}m`, 'wave'), tVis(x, [10000, 3000, 1000])] },
  // 장면
  view: { win: [8, 18], L: 2, keys: ['vis', 'cl'], hour: x => [tRain(x), tStorm(x), tFeel(x, [12, 27], [-15, 33], [-60, 35]), tWind(x, [8, 8.9, 14]), x.ws >= 9 && x.ws < 14 ? R(2, 'ws', `바람 ${x.ws.toFixed(0)}m/s · 전망대·곤돌라 운휴 가능`, 'wind') : null,
    tVis(x, [15000, 8000, 1000]), tLow(x, [20, 50, 80.01]), x.pp >= 20 && x.pp < 30 ? R(1, 'pp', `비 ${x.pp}%`, 'rain') : null] },
  mountain: { win: [8, 18], L: 2, keys: ['vis', 'cl'], hour: x => [...base(x, { fair: [-15, 33], warn2: [-60, 35] }), tVis(x, [15000, 8000, 1000]), tLow(x, [20, 50, 80.01]), x.pp >= 20 && x.pp < 30 ? R(1, 'pp', `비 ${x.pp}%`, 'rain') : null] },
  waterfall: { win: [8, 17], L: 2, keys: ['r72', 'at'], hour: x => {
    const r72 = rainSum(x, 72);
    return [tRain(x), tStorm(x), tFeel(x, [5, 28], [-60, 33], [-60, 35]), x.at != null && x.at <= 0 ? R(2, 'at', `체감 ${Math.round(x.at)}°C · 결빙 위험`, 'ice') : null, tWind(x),
      x.r3 >= 60 || x.r12 >= 110 ? R(3, 'r12', `12시간 비 ${Math.round(x.r12)}mm · 호우`, 'flood') : x.r12 >= 25 ? R(2, 'r12', `12시간 비 ${Math.round(x.r12)}mm · 계곡 수위 상승`, 'flood') : null,
      r72 == null ? null : R(r72 >= 100 ? 2 : r72 > 60 ? 1 : r72 >= 20 ? 0 : r72 >= 5 ? 1 : 2, 'r72', `최근 3일 비 ${Math.round(r72)}mm${r72 < 5 ? ' · 수량 적음' : r72 >= 20 && r72 <= 60 ? ' · 수량 많음' : ''}`, r72 < 5 ? 'dry' : 'flood')];
  } },
  flower: { win: [9, 17], L: 3, keys: ['ws', 'pp'], hour: x => [...base(x, { ws: [5, 8, 14] }), x.ws >= 10 && x.ws < 14 ? R(2, 'ws', `바람 ${x.ws.toFixed(0)}m/s · 꽃잎 낙화`, 'wind') : null,
    x.c > 50 ? R(1, 'c', `구름 ${x.c}%`, 'cloud') : null] },
  aurora: { win: [17, 7], L: 2, keys: ['c', 'moon'], hour: x => {
    const alt = sunAltAt(x.ms, x.lat, x.lon);
    if (alt > -12) return [R(3, 'dark', alt > -0.8 ? '주간 시간대' : '박명 시간대', 'dark')];
    const m = moonAt(x.ms, x.lat, x.lon), above = m.alt == null || m.alt > 0, il = Math.round(m.il * 100);
    return [x.mm >= 0.1 || x.sn > 0 ? R(3, 'pp', '비·눈', 'rain') : null, tStorm(x), tCloud(x, [15, 35, 60]), tChill(x), tWind(x, [8, 12, 17]),   // 12-25 대표: 밤새 밖에서 기다리는 곳이라 추위와 바람도 봄
      R(!above ? 0 : il > 70 ? 2 : il > 50 ? 1 : 0, 'moon', above ? `달 밝기 ${il}%` : `달 없음 · 밝기 ${il}%`, 'moon')];
  } },
};

const sunOf = (p, d, off) => ({ rise: sunHour(d, p.lat, p.lon, off, true), set: sunHour(d, p.lat, p.lon, off) });
const lvOf = rs => (rs.length > 2 && rs.every(r => r.lv > 1) ? 3 : rs.reduce((m, r) => Math.max(m, r.lv), 0));   // 12-26 Fable: 셋 이상 보는데 하나도 통과 못 하면 주의가 아니라 NO-GO(한라산 4가지 중 0가지)
// 그날 가장 좋은 연속 시간대: 가장 낮은 단계가 L시간 이상 이어지는 곳(가장 긴 것)
function bestRun(ev, L) {
  const need = Math.min(L, ev.length);
  for (let lv = 0; lv <= 3; lv++) {
    let best = null, s = -1;
    ev.forEach((e, k) => { if (e.lv <= lv) { if (s < 0) s = k; if (k - s + 1 >= need && (!best || k - s > best[1] - best[0])) best = [s, k]; } else s = -1; });
    if (best) return { lv, s: best[0], e: best[1] };
  }
  return { lv: 3, s: 0, e: ev.length - 1 };
}
const partOf = h => (h < 5 ? '새벽' : h < 9 ? '아침' : h < 12 ? '오전' : h < 17 ? '오후' : h < 20 ? '저녁' : '밤');
// 이유 줄: 시간대 추천 + 나쁜 이유(큰 것부터) + 그 종류가 늘 보는 값. 최대 3조각
function whyLine(ev, run, keys, extra = []) {
  const inRun = ev.slice(run.s, run.e + 1), rep = inRun.reduce((a, b) => (b.lv > a.lv ? b : a), inRun[0]);
  const parts = [...extra];
  const has = t => { const w = t.split(' ')[0] + ' '; return parts.some(p => p.includes(t) || p.startsWith(w) || p.includes(' ' + w)); };   // 같은 값(체감·비…)은 한 번만
  if (ev.some((e, k) => (k < run.s || k > run.e) && e.lv > run.lv) && inRun.length <= ev.length * 0.7) {   // 거의 하루 종일 좋으면 시간대는 안 붙임
    const h0 = inRun[0].x.hr, h1 = (inRun[inRun.length - 1].x.hr + 1) % 24;
    const after = ev.slice(run.e + 1).find(e => e.lv > run.lv), before = ev.slice(0, run.s).reverse().find(e => e.lv > run.lv);
    const cause = (e, pre) => { const r = e.rs.filter(z => z.lv > run.lv).sort((a, b) => b.lv - a.lv)[0]; return r ? `${e.x.hr}시 ${pre} ${r.t}` : ''; };
    parts.push(run.e === ev.length - 1 ? `${h0}시 이후 추천` : run.s === 0 ? `${h1}시 전 추천` : `${partOf(h0)} 추천 ${h0}~${h1}시`);
    const cz = after ? cause(after, '이후') : before ? cause(before, '이전') : '';
    if (cz) parts.push(cz);
  }
  for (const r of rep.rs.filter(z => z.lv >= 1).sort((a, b) => b.lv - a.lv)) if (parts.length < 3 && !has(r.t)) parts.push(r.t);
  for (const k of keys) { const r = rep.rs.find(z => z.k === k); if (r && parts.length < 3 && !has(r.t)) parts.push(r.t); }
  return { why: parts.slice(0, 3).join(' · '), rep };
}
const factsOf = hs => {
  const pp = Math.max(...hs.map(x => x.pp ?? 0)), at = hs.map(x => x.at).filter(x => x != null), ws = Math.max(...hs.map(x => x.ws ?? 0));
  return [`비 ${pp}%`, at.length ? `체감 ${Math.round(Math.min(...at))}~${Math.round(Math.max(...at))}°C` : '', `바람 ${ws.toFixed(0)}m/s`].filter(Boolean).join(' · ');
};
// 오늘이면 이미 지난 시간은 빼고(남은 시간이 없으면 그대로)
// 시간별 예보(7일)가 안 닿는 날: 8~16일은 서버 '경향'(GFS 6시간 간격, fc.raw.ext) + 지난 5년 기록, 그 뒤는 기록만(12-21 대표 '1~7일 확정, 8~16일 바뀔 수 있음')
const SKY = new Set(['aurora', 'sunset', 'stars', 'view', 'balloon']);
async function trendOf(p, dateStr, zid, fc, sub) {
  const e = fc?.raw?.ext; if (!e?.t?.length) return null;
  const off = (fc.offset || 0) * 1000, n = e.t.length, at = k => new Date(e.t0Ms + k * e.dtMs + off);
  const all = [...Array(n).keys()].filter(k => at(k).toISOString().slice(0, 10) === dateStr); if (!all.length) return null;
  const day = all.filter(k => { const h = at(k).getUTCHours(); return h >= 6 && h <= 21; }), ks = day.length ? day : all;
  const v = (key, f, sc = 10) => { const l = ks.map(k => e[key]?.[k]).filter(x => x != null).map(x => x / sc); return l.length ? f(...l) : null; };
  const rain = v('r', Math.max), wind = v('w', Math.max), gust = v('g', Math.max), tmin = v('t', Math.min), tmax = v('t', Math.max), cloud = v('c', Math.max, 1);
  const bad = [];
  const cold = COLD.has(sub);
  if (rain != null && rain >= 3 && !(cold && (tmax ?? 9) <= 1)) bad.push([rain >= 10 ? 2 : 1, 'rain', `6시간 강수 ${Math.round(rain)}mm`]);
  if ((gust != null && gust >= 17) || (wind != null && wind >= 8)) bad.push([(gust ?? 0) >= 17 || (wind ?? 0) >= 12 ? 2 : 1, 'wind', `바람 ${Math.round(wind ?? 0)}m/s`]);
  if (tmax != null && tmax >= 35) bad.push([2, 'heat', `기온 ${Math.round(tmax)}°C`]);
  if (tmin != null && tmin <= (cold ? -28 : -15) && !['mountain', 'view'].includes(sub)) bad.push([2, 'cold', `기온 ${Math.round(tmin)}°C`]);
  if (sub === 'kite') { for (const b of bad) if (b[1] === 'wind' && (wind ?? 0) < 14) b[0] = 0; }
  if (SKY.has(sub) && cloud != null && cloud >= 50) bad.push([cloud >= 80 ? 2 : 1, 'view', `구름 ${Math.round(cloud)}%`]);
  bad.sort((a, b) => b[0] - a[0]);
  const c = await climLevel(p, dateStr, zid), ci = c ? LV.indexOf(c.level) : 1, worst = bad[0]?.[0] || 0;
  const r = Math.min(2, Math.max(ci, worst));   // 경향만으로 '불가'는 안 냄, 날씨가 좋아도 기록보다 좋게는 안 올림
  const facts = [rain != null && rain >= 1 ? `6시간 강수 ${Math.round(rain)}mm` : '', wind != null ? `바람 ${Math.round(wind)}m/s` : '', tmin != null ? `기온 ${Math.round(tmin)}~${Math.round(tmax)}°C` : ''].filter(Boolean);
  const why = ['경향 예보', ...bad.map(b => b[2]), ...facts.filter(f => !bad.some(b => b[2].split(' ')[0] === f.split(' ')[0]))].slice(0, 3).join(' · ');
  const level = LV[r], word = worst >= r && r >= 2 ? { rain: '비가 올 수 있습니다', wind: '바람이 셉니다', heat: '많이 덥습니다', cold: '많이 춥습니다', view: '구름에 가릴 수 있습니다' }[bad[0]?.[1]] : r >= 2 ? '이맘때는 궂은 날이 많습니다' : '큰비나 강한 바람 소식이 없습니다';
  return { level, text: word, say: { list: word, say: `${word}.` }, facts: facts.join(' · ') + (c ? ` · ${c.facts}` : ''), why, date: dateStr, trend: 1 };
}
const noFc = async (p, dateStr, zid, fc, sub) => (await trendOf(p, dateStr, zid, fc, sub).catch(() => null)) || (await climLevel(p, dateStr, zid)) || { level: '', text: `${dateLabel(dateStr)} 예보 전`, date: dateStr, nodata: 1 };
const restOf = hs => { const now = Date.now(), r = hs.filter(x => x.ms + 3600e3 > now); return r.length ? r : hs; };

// 문장: 좋은 날은 판정표 문구, 나쁜 날은 '왜 나쁜지'에 맞는 문구 — 비·추위 때문인데 더위 문구가 붙던 것(12-20)
const KW = { rain: /비|폭우|젖|우산|호우/, storm: /천둥|번개|뇌우/, heat: /더위|더운|덥|달궈|뜨거|폭염/, cold: /추위|추운|춥|얼|한파|차가/, wind: /바람|강풍|풍랑/, view: /구름|안개|시야|뿌옇|흐린|가려/,
  wave: /파도|풍랑|물결/, cloud: /구름/, flood: /불어|범람|침수|호우|폭우/, dry: /적거나|수량/, melt: /녹/, water: /수온|물이 차/, ice: /결빙|얼|미끄/, snow: /눈/, season: /시즌/, dark: /낮이|밝/, moon: /달빛/, time: /한낮|숨/ };
const GEN = { rain: ['비 소식 있어 우산 챙길 날', '비가 많이 와 미루는 게 좋은 날'], storm: ['천둥·번개 예보, 야외는 조심', '천둥·번개 예보, 야외는 피할 날'], wind: ['바람이 꽤 부는 날', '바람이 세서 피하는 게 좋은 날'],
  heat: ['더워서 한낮은 피할 날', '폭염 수준, 야외는 피할 날'], cold: ['춥고 바람 차가운 날', '한파 수준, 야외는 피할 날'], view: ['뿌옇거나 구름이 가려 흐린 날', '안개로 거의 안 보이는 날'],
  wave: ['파도가 높아 물가는 조심할 날', '파도가 높아 물에 나가지 않는 날'], cloud: ['구름이 많아 하늘이 가릴 수 있는 날', '구름 가득해 보기 어려운 날'], flood: ['최근 비로 물이 불었을 수 있는 날', '폭우로 물이 위험한 날'],
  dry: ['최근 비가 적어 물이 적을 수 있는 날', '물이 너무 적은 날'], ice: ['길이 얼 수 있어 조심할 날', '결빙으로 위험한 날'], snow: ['눈이 많이 와 운영이 바뀔 수 있는 날', '폭설로 위험한 날'],
  season: ['시즌 끝물이거나 아직 이를 수 있는 때', '시즌이 아닌 때'], dark: ['어두운 시간이 짧은 날', '어두운 시간이 없어 못 보는 날'], moon: ['달빛이 밝아 희미한 건 묻히는 날', '달빛이 너무 밝은 날'],
  time: ['한낮엔 동물이 쉬어 아침·저녁이 나은 날', '한낮엔 동물이 쉬어 아침·저녁이 나은 날'], melt: ['기온이 올라 눈·얼음이 녹을 수 있는 날', '기온이 높아 눈·얼음이 위험한 날'], water: ['물이 차가워 오래 있기 힘든 날', '물이 차가워 들어가기 어려운 날'] };
const DEF = { 적기: '나들이하기 좋은 날', 가능: '다니기 무난한 날', 주의: '날씨 확인하고 가야 하는 날', 불가: '날씨가 나빠 피하는 게 좋은 날' };
function sentence(rule, level, r, cause) {
  let text = rule?.copy?.[level];
  if (r >= 2 && cause && GEN[cause] && !(text && KW[cause]?.test(text))) text = GEN[cause][r - 2];
  return text || DEF[level];
}
const PRI = ['storm', 'flood', 'wave', 'water', 'season', 'dark', 'dry', 'melt', 'ice', 'snow', 'view', 'cloud', 'moon', 'time', 'rain', 'wind', 'heat', 'cold'];
const mainCause = (rep, r) => (rep?.rs || []).filter(z => z.lv >= r && z.c).map(z => z.c).sort((a, b) => PRI.indexOf(a) - PRI.indexOf(b))[0] || '';

// ── 예전 11종목(관문 판정 그대로). 새 종류 → 예전 종목 id, 이유 줄에 늘 보일 관문 항목
const OLD = { freedive: 'diving', snorkel: 'diving', scuba: 'scuba', surf: 'surf', stars: 'astrophoto', hike: 'hike', camp: 'camping', fish: 'fishing', paraglide: 'paraglide', skydive: 'skydive', flight: 'aviation' };
const OLD_KEYS = { diving: ['파도', '바람'], scuba: ['파도', '바람'], surf: ['너울', '주기', '바람'], astrophoto: ['구름', '달'], hike: ['체감온도', '돌풍'], camping: ['돌풍', '기온'],
  fishing: ['파도', '바람'], paraglide: ['이륙장 바람', '상층 바람'], skydive: ['낮은 구름', '지상 바람'], aviation: ['시정', '낮은 구름', '지상 바람'] };
const OLD_SEA = { diving: 30, scuba: 30, surf: 30, fishing: 10 };   // 바다 자료를 믿는 가까운 등록 바다 지점 거리(km)
const SKIP = /^(은하수 중심|비행 구역|물때|열기류|수온|내 기종|일광)$/;   // 판정이 아닌 안내 항목(이유 줄에서만 뺌, 단계 계산은 그대로)
function oldReason(it, x, act) {
  const v = String(it.value), first = v.replace(/\s*\(.*?\)\s*/g, ' ').split(/,| · /)[0].replace(/^순간 /, '').trim(), br = (v.match(/밝기 \d+%/) || [''])[0];
  if (/^-(\D|$)/.test(first)) return null;   // 값 없음('-m')
  const nums = v.match(/-?[\d.]+/g) || [];
  const t = it.label === '강수' ? rainT(x) : it.label === '달' ? (/지평선 아래/.test(v) ? `달 없음 · ${br}` : `달 ${br || first}`) : it.label === '구름' ? `밤 구름 ${first}`
    : it.label === '파도' ? `파고 ${first}` : it.label === '체감온도' ? `체감 ${first}` : it.label === '바다 자료' ? '파고 자료 없음' : it.label === '돌풍 차' ? `돌풍 ${nums[1] ?? '-'}m/s · 평균 ${nums[0] ?? '-'}m/s` : `${it.label} ${first}`;
  const q = it.label, val = +(first.match(/-?[\d.]+/) || [NaN])[0], c = /^강수/.test(q) ? wetC(x) : q === '눈' ? 'snow' : /뇌우/.test(q) ? 'storm' : /해류/.test(q) ? 'cur' : /수온|냉수대/.test(q) ? 'water' : /미세먼지|연무/.test(q) ? 'haze' : /이슬|결로|습도/.test(q) ? 'dew' : /하늘 밝기/.test(q) ? 'dark'
    : /주기/.test(q) ? 'period' : /대기 불안정/.test(q) ? 'unst' : /바다 자료|파도 자료/.test(q) ? 'nowave' : /바람|돌풍|강풍/.test(q) ? (act?.id === 'paraglide' && x.ws < 2 ? 'weak' : 'wind') : /파도|너울/.test(q) ? (act?.id === 'surf' && (x.wave ?? 9) < 1 ? 'lowwave' : 'wave')
    : /시정|해무|시야/.test(q) ? 'vis' : /낮은 구름/.test(q) ? 'low' : /구름|하늘/.test(q) ? 'cloud' : /달/.test(q) ? 'moon' : /체감|기온/.test(q) ? (val < 18 ? 'cold' : 'heat') : '';
  return R(it.level, it.label, t.replace(/(-?\d+(?:\.\d+)?)°C/g, (_, n) => `${Math.round(+n)}°C`), c);
}
const hoursAt = (fc, all, p) => hoursOf(fc, all[0].d, 0, 24, p, new Set(all.map(x => x.i)));   // 다른 예보에서 같은 시간 칸들
/* 예보 셋을 합친 판정(12-25 대표 '너 추천대로'): 시간 칸마다 유럽·독일·미국을 따로 판정한 뒤 — NO-GO 둘 이상이면 NO-GO, NO-GO 하나거나 주의 이상이 둘이면 주의, 나머지 GO.
   이유와 숫자는 최종 판정과 같은 말을 한 예보 것(유럽 먼저). 하나만 NO-GO 라 주의로 낮춘 칸은 그 예보의 이유를 주의로 적는다.
   안 합치는 것: 별·오로라(좋은 밤을 놓치는 비율이 46→62%로 나빠짐)·일출·일몰, 한국의 기상청 예보 시간, 셋이 다 없는 시간 */
const SOLO = new Set(['stars', 'aurora', 'sunset']);
const kmaEnd = fc => (fc.raw.kma?.until ? new Date(fc.raw.kma.until).getTime() : -Infinity);
function mix(p, sub, fc, all, one, fix = f => f) {
  const A = p._m || SOLO.has(sub) ? [] : ['icon', 'gfs'].map(m => [m, fc.alt?.(m)]); if (A.length < 2 || A.some(a => !a[1])) return all.map(x => ({ ...one(x, fc), o: x }));
  const end = kmaEnd(fc), M = A.map(([m, f]) => { const g = fix(f), L = new Map(hoursAt(g, all, p).map(x => [x.i, x])); return [m, g, L]; });
  return all.map(x => {
    const b = { ...one(x, fc), o: x, m: 'ec' }; if (x.ms <= end || M.some(([, g, L]) => !g.raw.v.has?.[x.i] || !L.has(x.i))) return b;
    const L = [b, ...M.map(([m, g, H]) => ({ ...one(H.get(x.i), g), o: x, m }))], n3 = L.filter(z => z.lv > 2).length, n2 = L.filter(z => z.lv > 1).length, lv = n3 > 1 ? 3 : n3 || n2 > 1 ? 2 : 1;
    const z = L.find(q => (lv === 1 ? q.lv < 2 : q.lv === lv)) || L.find(q => q.lv > 2), cut = z.lv > lv && lv > 1;
    return { ...z, votes: L.map(q => q.lv), ...(cut ? { cut: 1, lv: 2, rs: z.rs.map(q => (q.lv > 2 ? { ...q, lv: 2 } : q)), h: z.h && soft(z.h) } : null) };
  });
}
const soft = h => { const gates = h.gates.map(g => (g.level > 2 ? { ...g, level: 2, items: g.items.map(i => (i.level > 2 ? { ...i, level: 2 } : i)) } : g)); return { ...h, level: Math.min(h.level, 2), gates, blockedAt: -1 }; };
const farSea = (fc, max) => (max && fc.seaKm != null && fc.seaKm > max);
function evOld(p, dateStr, sub, fc) {
  const id = OLD[sub], act = activityById(id), want = OLD_SEA[id];
  const noSea = !!farSea(fc, want), clean = raw => {   // 너무 먼 바다 지점 값은 쓰지 않는다
    if (!noSea) return raw; const d = { ...raw, sea: false, v: { ...raw.v } };
    for (const k of ['wave', 'waveDir', 'wavePeriod', 'swell', 'swellDir', 'swellPeriod', 'sst', 'current', 'currentDir', 'tide']) delete d.v[k]; return d;
  }, dm = new Map(), dataOf = f => { if (!dm.has(f)) dm.set(f, clean(f.raw)); return dm.get(f); }, data = dataOf(fc);
  const [wf, wt] = clip(id, [act.window.from, act.window.to], sunOf(p, dateStr, fc.offset)), all = hoursOf(fc, dateStr, wf, wt, p); if (!all.length) return null;
  const place = { id: p.id, lat: p.lat, lon: p.lon, name: p.n, sea: data.sea, fresh: isFresh(p) };
  const one = (x, f) => {
    const h = evaluateHour(act, dataOf(f), x.i, place);
    const rs = h.gates.flatMap(g => g.items).filter(it => !SKIP.test(it.label)).map(it => oldReason(it, x, act)).filter(Boolean);
    /* 12-26 Fable 3·4차: 등산은 추위·바람·눈이 함께 걸리면 하나하나는 주의라도 위험함 → 절반을 못 넘기면 NO-GO */
    const it = id === 'hike' && h.level === 2 ? h.gates.flatMap(g => g.items).filter(q => !SKIP.test(q.label)) : [], ng = it.filter(q => q.level >= 2).length;
    if (ng > 2 && ng * 2 > it.length) return { x, rs, lv: 3, h: { ...h, level: 3, half: 1 } };
    return { x, rs, lv: h.level, h };
  };
  const noWave = want && !isFresh(p) && (noSea || !(data.v.wave || []).some(v => v != null));
  const evAll = mix(p, sub, fc, all, one), left = new Set(restOf(all)), ev = evAll.filter(e => left.has(e.o));
  const run = bestRun(ev, 2), r = noWave ? Math.max(run.lv, 2) : run.lv;   // 12-23 파도 자료가 없으면 GO 라고 하지 않음
  return { ev, evAll, run, r, noWave, floor: noWave ? 2 : 0 };
}
async function judgeOld(p, dateStr, sub, rule, zid) {
  const id = OLD[sub], fc = await fcOf(p, !!OLD_SEA[id] && !isFresh(p)); if (!fc?.raw) return { level: '', text: '날씨를 불러오지 못했습니다', date: dateStr, nodata: 1 };
  const e = evOld(p, dateStr, sub, fc); if (!e) return noFc(p, dateStr, zid, fc, sub);   // 시간별 예보가 그 날짜까지 안 닿음 → 경향·기록
  const { ev, run, r, noWave } = e, hs = ev.map(z => z.x), level = LV[r];
  const { why, rep } = whyLine(ev, run, OLD_KEYS[id] || []);
  const say = sayDay(p, dateStr, sub, fc, e, r); return { level, text: say?.list || sentence(rule, level, r, mainCause(rep, r)), say, facts: factsOf(hs), why, date: dateStr, kind: id, near: r === 1 ? nearOf(ev, run, 1) : '' };
}

// ── 일출·일몰: 해 뜨고 지는 그 시각의 구름 층(이름에 일출/일몰이 있으면 그것만, 없으면 둘 중 나은 쪽)
/* 이름에는 없지만 해돋이로 이름난 곳(정동진, 간절곶, 향일암 등, 12-27): 해넘이 날씨로 GO 라고 하지 않게 해 뜰 때만 봄. tools/_rise.json */
export const RISE = new Set('w24bf5d68 w9fad3f12 we9549100 w3ab8b65a wbd91937e w385e7684 wacf2f37a w6cdfea4e w082c122d w32008eab w40dc79e9 wb979df9d we29255ec webb4dc5b wf6974239 w3eb0d78a w60836e24 w9058c694 wee078823 wbeef5143 wed2e0881 w21323c22 wbefd749c w18613abc wed0cf726 w08b16780 w6bf87f51 waefba01f wdf911638 wbe0fb2ea wd63347a8 w9817b5fb we6cc201b we56e5e55 wf360b8af w555fd568 w4c678b3a wfa27918b w89af37c4 wb577e13e w36bdcb12 wb3a634c6 w590ee3ba wf343468e w2c209261 w5917ba58 w42254fd6 w28d65bf8 w342a4373 wb726d4ab w442cc050 w8806a7e6 w176d4b40 w35f6813b w19c2aecc w4315a0b0 w6b81adcf we7d78908 w7863b439 wcc24f0cb w3344b1ac wf900b079 w1155e06b wd1653ea2 wde307814 wea192840 w3a51ddba waa0e2298'.split(' '));
function evSunset(fc, p, dateStr) {
  const di = fc.daily.time.indexOf(dateStr); if (di < 0) return null;
  const nm = String(p.n || ''), want = /(일출|해돋이).{0,3}(일몰|노을|해넘이)|(일몰|노을|해넘이).{0,3}(일출|해돋이)/.test(nm) ? ['set', 'rise'] : /일출|해돋이|sunrise/i.test(nm) || RISE.has(p.id) ? ['rise'] : /일몰|노을|낙조|sunset/i.test(nm) ? ['set'] : ['set', 'rise'];
  const score = (x, vis = x.vis ?? 1e9, mh = Math.min(100, x.cm + x.ch), tot = Math.max(x.cl, x.cm, x.ch, x.c)) => Math.max((x.cl > 70 || tot > 90 || x.mm >= 0.5 || (x.mm >= 0.1 && x.cl > 40) || vis < 1000) ? 3 : (x.cl > 40 || vis < 5000 || x.pp >= 40 || x.mm >= 0.1) ? 2 : (x.cl <= 20 && mh >= 30 && mh <= 70 && vis >= 10000) ? 0 : 1, STORM.includes(x.wc) ? 3 : 0);
  let opts = want.map(w => {
    const hm = (w === 'rise' ? fc.daily.sunrise : fc.daily.sunset)[di].slice(11, 16), sh = +hm.slice(0, 2);
    const x = hoursOf(fc, dateStr, sh, sh + 1, p)[0]; if (!x) return null;
    const mh = Math.min(100, x.cm + x.ch), r = score(x);
    return { w, hm, x, r, why: `${w === 'rise' ? '일출' : '일몰'} ${hm} · 낮은 구름 ${x.cl}% · 중·상층 구름 ${mh}%${x.mm >= 0.1 || x.pp >= 40 ? ` · ${rainT(x)}` : x.vis != null && x.vis < 10000 ? ` · 시야 ${km(x.vis)}` : ''}` };
  }).filter(Boolean);
  if (!opts.length) return null;
  const left = opts.filter(o => o.x.ms + 3600e3 > Date.now()); if (left.length) opts = left;   // 이미 지난 일출은 빼고 고름
  return { opts, score, b: opts.reduce((a, c) => (c.r < a.r ? c : a)) };
}
const sunSay = (b, d, fc, one) => { const x = b.x, wet = x.mm >= .1 || x.pp >= 40; return tell({ sub: 'sunset', rise: b.w === 'rise', lv: b.r, x, today: !one && d === loc10(Date.now() + (fc.offset || 0) * 1000), rs: b.r < 2 ? [] : [STORM.includes(x.wc) ? R(3, 'storm', '', 'storm') : wet ? R(b.r, 'pp', '', wetC(x)) : x.cl > 40 ? R(b.r, 'cl', '', 'view') : Math.max(x.cl, x.cm, x.ch, x.c) > 90 ? R(b.r, 'c', '', 'cloud') : R(b.r, 'vis', '', 'view')] }); };
function judgeSunset(fc, p, dateStr, rule) {
  const e = evSunset(fc, p, dateStr); if (!e) return null;
  const b = e.b, level = LV[b.r];
  const cause = b.r >= 2 ? (b.x.mm >= 0.1 || b.x.pp >= 40 ? 'rain' : 'view') : '';
  const say = sunSay(b, dateStr, fc);
  return { level, text: say.list, say, facts: factsOf([b.x]), why: b.why, date: dateStr, kind: 'sunset', near: b.r === 1 ? 'view' : '' };
}

// ── 실내: 날씨 상관없음. 예보가 있으면 '비·더위·추위 피하기 좋음', 폭우·뇌우면 '오가는 길 조심'
async function judgeIndoor(p, dateStr) {
  const plain = { level: '', text: '실내 시설 · 날씨 영향 없음', facts: '', why: '실내 시설 · 날씨 영향 없음', date: dateStr, kind: 'indoor', say: { lead: INDOOR, say: '', list: INDOOR.slice(0, -1) } };
  if (p.lat == null || daysAhead(dateStr) > 15) return plain;
  const fc = await forecast(p.lat, p.lon, false, p.id); if (!fc?.raw) return plain;
  const hs = hoursOf(fc, dateStr, 9, 18, p); if (!hs.length) return plain;
  const pp = Math.max(...hs.map(x => x.pp)), mm = Math.max(...hs.map(x => x.mm)), at = hs.map(x => x.at).filter(x => x != null);
  const hot = at.length && Math.max(...at) >= 33, cold = at.length && Math.min(...at) <= -5, storm = hs.some(x => STORM.includes(x.wc)), heavy = mm >= 10;
  if (storm || heavy) return { ...plain, text: '실내 관람은 괜찮고 오가는 길만 조심할 날', facts: factsOf(hs), why: `실내 시설 · ${storm ? '천둥·번개 예보' : `시간당 강수 ${mm.toFixed(0)}mm`}` };
  const tag = pp >= 60 || mm >= 0.1 ? ['우천 시에도 관람 가능', `비 ${pp}%`] : hot ? ['더위를 피하기 좋은 실내 시설', `체감 ${Math.round(Math.max(...at))}°C`] : cold ? ['추위를 피하기 좋은 실내 시설', `체감 ${Math.round(Math.min(...at))}°C`] : null;
  return { ...plain, text: tag ? tag[0] : plain.text, facts: factsOf(hs), why: tag ? `실내 시설 · ${tag[1]}` : plain.why };
}

// 지난 5년 기록 판정(평년): data/clim/z-<zid>.json(tools/clim_zone.py) 의 종목별 반달 24칸 '갈 만했던 날 %'.
// 기록만으로는 위험을 못 알아서 '불가'는 내지 않는다(대표 결정 ②: 불가는 진짜 위험할 때만).
const _zc = new Map();
const zoneClim = zid => { if (!_zc.has(zid)) _zc.set(zid, import('../engine/wpack.js?v=20261229122219').then(m => m.zoneClimRec(zid))); return _zc.get(zid); };   // 나라 묶음(tools/pack_world.py)
const climMode = k => (['ski', 'icefest', 'snowview', 'snowact'].includes(k) ? 'snow' : k === 'kite' ? 'kite' : k === 'aurora' ? 'astrophoto' : '');
const climAct = async (p, z) => { await rules(); const k = climMode(subOf(p)); return k && z?.a?.[k] ? k : ''; };   // 12-25: 추워야·바람이 있어야 하는 곳
// 12-25: 지역 기록은 평지 한 점의 것이라, 한 해 내내 눈이 거의 없던 지역의 산 위 스키장·눈꽃은 그 숫자로 말할 수 없음(레자르크·코르티나·1100고지가 '갈 만했던 날 0%'이던 것)
const lowland = (z, k) => k === 'snow' && Math.max(...z.a[k].b.map(x => x ?? 0)) <= 10;
const ownClim = async id => (/^w/.test(id || '') ? (await import('../engine/climate.js?v=20261229122219')).ownClim(id) : null);   // 옛 장소와 합친 곳: 그 자리로 계산한 5년 기록(장소 화면과 같은 숫자)
export async function binsOf(p, zid) { if (p.a === 'balloon') return null; const own = await ownClim(p.id); if (own) return own[3]; const z = zid && await zoneClim(zid), mk = await climAct(p, z); if (mk) return lowland(z, mk) ? null : z.a[mk].b; const a0 = SUB_ACT[p.a] || 'sightsee', act = a0 === 'indoor' && !isIndoor(p) ? 'sightsee' : a0; return (z?.a?.[act] || z?.a?.sightsee)?.b || null; }   // 비교 화면(12-24)
async function climPct(p, dateStr, zid) {
  if (p.a === 'balloon') return null;   // 12-28 열기구가 뜬 날의 기록이 없음
  { const o = await ownClim(p.id); if (o) { const d = new Date(dateStr + 'T12:00'); return o[3][d.getMonth() * 2 + (d.getDate() <= 15 ? 0 : 1)] ?? null; } }
  if (!zid) return null;
  const z = await zoneClim(zid); if (!z?.a) return null;
  const a0 = SUB_ACT[p.a] || 'sightsee', act = a0 === 'indoor' && !isIndoor(p) ? 'sightsee' : a0 /* 12-23 룩소르: 야외 신전이 실내처럼 100% 로 나오던 것 */, d = new Date(dateStr + 'T12:00'), k = d.getMonth() * 2 + (d.getDate() <= 15 ? 0 : 1);
  const mk = await climAct(p, z); if (mk && lowland(z, mk)) { p._low = 1; return null; }
  const v = (z.a[mk] || z.a[act] || z.a.sightsee)?.b?.[k];   // experience(체험)는 기록이 없어 야외 구경 기록을 씀(기준 같음)
  return v == null ? null : v;
}
async function climLevel(p, dateStr, zid) {
  const v = await climPct(p, dateStr, zid); if (v == null) return null;
  const level = v >= 75 ? '적기' : v >= 55 ? '가능' : '주의';
  const text = { 적기: '보통 이맘때 날씨가 좋은 편', 가능: '보통 이맘때 무난한 편', 주의: '보통 이맘때 날씨가 궂은 날이 많은 편' }[level];
  return { level, text, facts: `지난 5년 이맘때 갈 만한 날 ${v}%`, why: '16일 전부터 예보로 판정', date: dateStr, clim: 1 };
}

// 장소의 좋은 달(p.m)과 고른 날짜: 0 시즌 안 · 1 앞뒤 한 달 · 2 밖 · null 모름(없거나 12달 전부)
function seasonFit(p, dateStr) {
  const m = (p.m || []).map(Number).filter(x => x >= 1 && x <= 12); if (!m.length || m.length >= 12) return null;
  const mo = +dateStr.slice(5, 7); { const q = ssAt(p, dateStr); if (q != null) return q; }
  if (m.includes(mo)) return 0;
  /* 꽃·단풍·반딧불·고래·산란은 그때가 전부라 한 달을 통째로 봐주지 않음(12-28 대표 '철이 지나면 주의로 할거야?'): 시즌 앞뒤 보름까지만 주의, 그 밖은 시즌 밖. 날짜로 보니 때가 되면 저절로 바뀜 */
  if (!ssOf(p) && BLOOM.test(p.n)) { const dd = +dateStr.slice(8, 10); return (dd <= 15 && m.includes(mo === 1 ? 12 : mo - 1)) || (dd > 15 && m.includes(mo % 12 + 1)) ? 1 : 2; }
  return m.some(x => Math.min((x - mo + 12) % 12, (mo - x + 12) % 12) === 1) ? 1 : 2;
}
const monthsTxt = p => `보통 ${(p.m || []).join('·')}월`;
// 12-22 대표 결정(고르기 판 C2): 좋은 달에서 한 달 넘게 벗어나면 날씨 판정 대신 회색 '시즌은 6~8월입니다'. 앞뒤 한 달은 날씨로 판정 + 이유 줄에 시즌.
// 12달 중 10달 넘게 좋은 곳은 시즌을 안 봄(사실상 연중). 실내는 안 봄. '철 아님'·'제철'은 쓰지 않음.
function seasonTxt(p) {
  const s = new Set((p.m || []).map(Number).filter(x => x >= 1 && x <= 12)), runs = [];
  for (const x of [...s].sort((a, b) => a - b)) {
    if (s.has(x === 1 ? 12 : x - 1) && s.size < 12) continue;
    let e = x; while (s.has(e % 12 + 1) && e % 12 + 1 !== x) e = e % 12 + 1;
    runs.push(x === e ? `${x}` : `${x}~${e}`);
  }
  return runs.length ? runs.join('·') + '월' : '';
}
/* 뜻을 읽고 나눈 곳(ss.json): 그때가 아니면 볼 것도 할 것도 없는 곳만 막음 */
const onlyThen = p => { const s = ssOf(p); return s ? 'NEO'.includes(s[0]) && !s[2] : null; };
function seasonGate(p, dateStr, sub) {
  { const s = ssOf(p), o = onlyThen(p); if (o === true) { const q = ssAt(p, dateStr); if (q !== 2) return null; const t = seasonTxt(p), say = ssSay(p, t) || `시즌은 ${t}입니다`; return { level: '', nodata: 1, season: 1, ev: s[0] === 'E' ? 1 : 0, text: say, short: `시즌 ${t}`, why: '시즌 밖이라 판정하지 않습니다', date: dateStr, kind: sub }; } if (o === false && s[0] !== 'W') return null; }
  const m = (p.m || []).map(Number).filter(x => x >= 1 && x <= 12);
  if (!m.length || m.length > 9 || !seasonHard(sub === 'indoor_etc' ? '' : p.a || sub, p.n) || seasonFit(p, dateStr) !== 2) return null;   // 12-23 대표: GO 는 날씨대로, 시즌은 따로 적음(꽃·눈·축제·산길 등만 여기서 막음)
  const t = seasonTxt(p);
  return { level: '', nodata: 1, season: 1, text: `시즌은 ${t}입니다`, short: `시즌 ${t}`, why: '시즌 밖이라 판정하지 않습니다', date: dateStr, kind: sub };
}
export { seasonTxt };
const shutGate = (p, dateStr) => { const t = shutOn(p.cx, dateStr); return t ? { level: '', nodata: 1, shut: 1, text: t, short: shutWord(t), why: t, date: dateStr } : null; };   // 12-23 닫는 때엔 날씨가 좋아도 GO 라고 하지 않음

// 12-23 자료의 wa '실내'는 '비 오는 날엔 실내로'라는 뜻이라 열기구·패러글라이딩·바다 다이빙에도 붙어 있음 → 이름·설명까지 보고 진짜 실내만(같은 규칙: tools/nh_index.py)
const IN_ANY = /실내|수족관|아쿠아리움|aquarium|아쿠아플라넷|박물관|미술관|museum|과학관|과학 ?체험|돌피나리움|플라네타[륨리]|천문관|planetari|콘서트홀|극장|도서관|갤러리|온실|컨서버토리/i, IN_WATER = /실내|딥 ?다이브|deep ?dive/i, IN_NIGHT = /반딧불|글로우 ?웜|글로웜|glow ?worm/i;
const A_WATER = new Set(['freedive', 'scuba', 'snorkel', 'surf', 'paddle', 'raft', 'fish']), A_OUT = new Set(['swim', 'boat', 'whale', 'hike', 'mountain', 'coast', 'waterfall', 'bike', 'paraglide', 'skydive', 'balloon', 'flower', 'glacier', 'ski', 'sunset', 'camp', 'stars', 'aurora', 'horse', 'climb', 'zip', 'safari', 'flight', 'park', 'view', 'city', 'ruin', 'oldtown', 'scene_etc', 'sky_etc', 'water_etc', 'spring']);
// 민물(샘·세노테·호수·맑은 강): 파도 자료가 원래 없으니 '파도 자료 없음 → 주의' 규칙에서 뺌(12-23 지니 스프링스)
const FRESH1 = new Set('w6cfee475 w59c3155d wfcbadd4a w29babb41 w4b1c148b w94a909a1 w89a83908 w82216018 wc742c669'.split(' '));   // 12-26 이름으로는 못 알아보는 민물·갇힌 물(실프라·말라위호 만·남한강·젤리피시레이크)
export const isFresh = p => FRESH1.has(p.id) || (p.a === 'fish' && /호수|강(?!릉|진|화|정|원)|하천|계곡|저수지|댐|\blake\b|\briver\b|\bloch\b|\blago\b/i.test(`${p.n || ''} ${p.d || ''} ${p.l || ''}`)) || A_WATER.has(p.a) && /용천|스프링스|\bsprings?\b|세노테|cenote|맑은 강|강 스노클|동굴 ?호수|해파리 ?호수|호수 다이빙|\blagoa? |tanganyika|말라위호|그레벨링언|\briver\b.*스노클/i.test(`${p.n || ''} ${p.d || ''}`);
/* 판정에 쓰는 종류: 목록·장소 화면·미리 판정·알림이 모두 이것 하나 */
export const kindSub = p => { if (isIndoor(p)) return 'indoor_etc'; const s = subOf(p); return s === 'museum' || s === 'indoor_etc' ? 'outdoor_etc' : s; };
export function isIndoor(p) {
  if (p.in1 != null) return !!p.in1;
  if (p.a === 'museum') return true;   // 12-26 박물관은 실내가 기본, 바깥 박물관(야외 박물관·성·유적)은 in1=0 으로 하나씩 정해 둠(목록은 실내·장소 화면은 야외로 갈리던 것)
  const n = String(p.n || ''), t = `${n} ${p.d || ''}`, wa = String(p.wa || '').trim() === '실내';
  if (A_WATER.has(p.a)) return wa && IN_WATER.test(t);
  if (/수족관|아쿠아리움|aquarium|아쿠아플라넷|박물관|미술관|museum/i.test(n) || (/전망대|observ|at the top|sky ?deck/i.test(n) && /타워|tower|빌딩|building|할리파|khalifa|스카이|sky/i.test(n))) return true;
  return wa && (!A_OUT.has(p.a) || IN_ANY.test(t) || (p.a === 'stars' && IN_NIGHT.test(t)));
}
/* 해설(12-25): 장소 화면도 목록도 이 함수 하나로. e = evOld·evSpec 결과, h = 장소 화면에서 고른 시간 하나면 그 칸 */
function sayDay(p, dateStr, sub, fc, e, r, one) {
  if (p._one) return null;   // 단계만 쓰는 미리 계산
  const dk = z => z.rs.some(q => q && q.c === 'dark' && q.lv >= 2), dusk = !e.ev.every(dk);   // 밤새 안 어두운 것(백야)과 초저녁이라 아직 밝은 것을 가름(12-25 브로모)
  let L = one ? [one] : e.ev.slice(e.run.s, e.run.e + 1); if (!one && dusk && L.some(dk)) { const q = L.filter(z => !dk(z)); L = q.length ? q : e.ev.filter(z => !dk(z)); } const rep = L.find(z => z.lv === Math.max(...L.map(y => y.lv))) || L[0]; if (!rep) return null;
  const rs = [...rep.rs, ...(e.add || []), ...(e.noWave ? [R(2, 'wave', '파고 자료 없음', 'nowave')] : [])], all = e.ev, lv = one ? Math.max(rep.lv, e.floor || 0) : r, last = L[L.length - 1].x;
  const today = !one && dateStr === loc10(Date.now() + (fc.offset || 0) * 1000), night = all.length && all[0].x.d !== all[all.length - 1].x.d;
  const z0 = z => z.ms <= Date.now();   // 12-25 이미 지난 비 시각은 적지 않고, 지금 오는 비는 '지금'으로
  const NOW = Date.now(), WL = night || one ? [] : hoursOf(fc, dateStr, last.hr + 1, 24, p), wz = WL.find(z => (!today || z.ms + 3600e3 > NOW) && (z.mm >= .3 || (z.pp >= 70 && !(today && z0(z))))), wp = !wz && today && WL.findLast(z => z.ms + 3600e3 <= NOW && z.mm >= .3), wetAt = wz && today && z0(wz) ? { ...wz, now: 1 } : wz || (wp ? { ...wp, past: 1 } : null), part = !one && !(today && last.ms + 3600e3 <= NOW) && L.length < all.length * .7 && all.some((z, k) => (k < e.run.s || k > e.run.e) && z.lv > lv) ? [L[0].x.hr, (last.hr + 1) % 24 || 24] : null;
  return tell({ sub, lv, x: rep.x, rs, today, part, late: wetAt, fresh: isFresh(p), dusk });
}
export async function judgePlace(p0, dateStr = tripDate(), zid = p0.zid) {
  const p = { ...p0 }, r = await judge1(p, dateStr, zid), f = p._f;
  if (p0._one || !r?.level || r.nodata || r.clim || r.kind === 'indoor' || !f?.alt || daysAhead(dateStr) > 7) return r;
  const day = f.time.map((t, i) => (t.startsWith(dateStr) ? i : -1)).filter(i => i >= 0); if (day.length < 12) return r;
  if (f.raw.times[day[day.length - 1]] <= kmaEnd(f)) return r;   // 한국은 기상청 예보 그대로(대표 결정)
  const by = {}; for (const m of ['ec', 'icon', 'gfs']) { if (m !== 'ec') { const a = f.alt(m); if (!a || day.filter(i => a.raw.v.has[i]).length < day.length * .8) return r; } const q = await judge1({ ...p0, _m: m }, dateStr, zid); if (q?.level) by[m] = GW[q.level]; }
  if (Object.keys(by).length > 2 && new Set(Object.values(by)).size > 1) { r.split = by; r.solo = SOLO.has(r.kind) ? 1 : 0; }   // solo: 유럽 예보만으로 판정하는 종류
  return r;
}
async function judge1(p, dateStr, zid) {
  await loadSS();
  const sh = shutGate(p, dateStr); if (sh) return sh;
  if (!p.m?.length && BLOOM.test(p.n)) p.m = bloomM(p.n, p.cc || String(zid || '').slice(0, 2));
  const J = await rules();
  const sub = kindSub(p);
  const rule = J[sub] || J.outdoor_etc, inh = rule?.inh || (sub === 'museum' || sub === 'indoor_etc' ? 'indoor' : 'outdoor');
  const ahead = daysAhead(dateStr);
  if (inh === 'indoor') return (onlyThen(p) && seasonGate(p, dateStr, sub)) || judgeIndoor(p, dateStr);
  const sg = seasonGate(p, dateStr, sub); if (sg) return sg;   // 12-22 시즌 밖
  if (ahead > 15) {   // 16일 넘은 날짜: 예보 대신 지난 5년 그 반달 기록(지역 대표 지점, 12-21 — 대표 결정 ① '16일 안 예보 + 그 뒤 평년')
    const c = await climLevel(p, dateStr, zid);
    if (c) return c;
    return { level: '', norec: p._low, text: `${dateLabel(dateStr)} 예보 전 · 16일 전부터 판정${(p.m || []).length ? ` · 보통 ${p.m.join('·')}월이 좋은 시기` : ''}`, date: dateStr, nodata: 1 };
  }
  if (p.lat == null) return { level: '', text: '정확한 위치가 없어 날씨를 판정하지 않습니다', date: dateStr, nodata: 1 };
  if (OLD[sub]) return judgeOld(p, dateStr, sub, rule, zid);
  const S = SPEC[sub] || SPEC.outdoor_etc;
  const fc0 = await fcOf(p, !!S.sea && !isFresh(p)); if (!fc0?.hourly) return { level: '', text: '날씨를 불러오지 못했습니다', date: dateStr, nodata: 1 };
  if (sub === 'sunset' && fc0.time.some(t => t.startsWith(dateStr))) { const s = judgeSunset(fc0, p, dateStr, rule); if (s) return s; }
  const E = evSpec(p, dateStr, sub, inh, fc0); if (!E) return noFc(p, dateStr, zid, fc0, sub);   // 시간별 예보(7일)가 안 닿음 → 8~16일 경향·그 뒤 기록
  const { ev, run, r, extra, sf } = E, hs = ev.map(z => z.x), level = LV[r];
  let { why, rep } = whyLine(ev, run, S.keys || [], extra);
  if (sub === 'aurora' && !/백야/.test(why)) why += ' · 태양 활동 예보는 아직 넣지 않았습니다';
  let cause = mainCause(rep, r);
  if ((ssOf(p) ? onlyThen(p) : sub === 'flower' || BLOOM.test(p.n)) && sf >= 1 && r === [0, 2, 3][sf] && r > run.lv) cause = 'season';
  const say = sayDay(p, dateStr, sub, fc0, E, r); return { level, text: say?.list || sentence(rule, level, r, cause), say, facts: factsOf(hs), why, date: dateStr, kind: sub, near: r === 1 ? nearOf(ev, run) : '' };
}
/* 아랫단계 GO('가능')에서 기준에 가장 자주 가까운 항목. 추위·더위는 하루 사이 잘 안 바뀌어 새 종류에서는 세지 않음(짐작, 적중 기록이 쌓이면 다시 볼 것) */
function nearOf(ev, run, old) {
  const n = {}; for (const e of ev.slice(run.s, run.e + 1)) for (const c of new Set(e.rs.filter(z => z.lv === 1).map(z => z.c))) if (c && c !== 'season' && (old || !/^(cold|heat|melt)$/.test(c))) n[c] = (n[c] || 0) + 1;
  return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
}
function evSpec(p, dateStr, sub, inh, fc0) {
  const S = SPEC[sub] || SPEC.outdoor_etc;
  const fix = f => (farSea(fc0, S.sea) ? { ...f, raw: { ...f.raw, v: { ...f.raw.v, wave: null, sst: null } } } : f), fc = fix(fc0);   // 너무 먼 바다 지점 값은 안 씀
  const ctx = { rise: sunHour(dateStr, p.lat, p.lon, fc.offset, true), set: sunHour(dateStr, p.lat, p.lon, fc.offset) };
  const [from, to] = clip(sub, typeof S.win === 'function' ? S.win(ctx) : S.win, ctx);
  const all = hoursOf(fc, dateStr, from, to, p); if (!all.length) return null;
  const evAll = mix(p, sub, fc, all, x => { const rs = S.hour(x, ctx).filter(Boolean); return { x, rs, lv: lvOf(rs) }; }, fix), left = new Set(restOf(all)), ev = evAll.filter(e => left.has(e.o)), hs = ev.map(e => e.x);
  const run = bestRun(ev, S.L || 2);
  let r = run.lv, floor = 0;
  const extra = [], add = [];
  // 시즌(꽃·단풍): 장소의 좋은 달 밖이면 그만큼 낮춤. 고래·행사·오로라·야생동물은 판정은 날씨로만, 시즌은 이유 줄에
  const sf = seasonFit(p, dateStr);
  if (onlyThen(p) && sf == null) { if (r < 2) r = 2; floor = 2; add.push(R(2, 'season', '시기 확인 필요', 'season')); }   // 그때가 전부인데 언제인지 모르는 곳은 GO 라고 하지 않음
  if ((ssOf(p) ? onlyThen(p) : sub === 'flower' || BLOOM.test(p.n)) && sf != null) { const s = [0, 2, 3][sf]; if (s > r) r = s; if (s) { floor = s; add.push(R(s, 'season', `시즌 ${monthsTxt(p)}`, 'season')); } extra.push(sf === 0 ? `시즌 ${monthsTxt(p)}` : `시즌 밖 · ${monthsTxt(p)}`); }
  else if (['whale', 'event', 'aurora', 'safari', 'raft', 'swim', 'ski', 'glacier'].includes(sub) && sf >= 1) extra.push(`${sub === 'event' ? '행사는' : '시즌은'} ${monthsTxt(p)}`);
  if (sub === 'aurora') {
    if (ev.every(e => e.rs.some(z => z.k === 'dark'))) extra.unshift('백야라 어두운 시간 없음');
  }
  if (S.sea && (S.keys || []).includes('wave') && !hs.some(x => x.wave != null) && ['snorkel', 'whale', 'wave'].includes(sub)) { r = Math.max(r, 2); floor = 2; add.push(R(2, 'wave', '파고 자료 없음', 'nowave')); extra.push('파고 자료 없음'); }   // 강·호수 카약처럼 파도가 원래 없는 곳은 말하지 않음
  const cap = (inh === 'indoor_like' && sub !== 'cave') || inh === 'mixed' ? 2 : 3; r = Math.min(r, cap);   // 실내 비중 큰 곳은 '불가'까지 안 내림(동굴은 침수로 닫을 수 있어 예외)
  return { ev, evAll, run, r, extra, add, sf, floor, cap, from, to };
}
/* ── 장소 화면(12-23 대표 '목록과 장소 화면 판정이 다르다 → 싹 바꿔'): 목록·지도와 같은 계산(evOld·evSpec·evSunset)을 시간 칸으로 풀어 준다.
   engine.js buildDays 가 새 장소(place.world)면 이걸 부른다 → 장소 화면·카드·비교·공유 그림이 모두 같은 판정. 기준을 고칠 땐 SPEC 한 곳만 */
export const ready = () => rules();
const qOf = x => ({ id: x.id, lat: x.lat, lon: x.lon, a: x.a0, n: x.n0, d: x.desc, l: x.note, wa: x.rainy, m: x.m, cx: x.cx, in1: x.in1 });
const kindOf = q => { const sub = kindSub(q), rule = _J?.[sub] || _J?.outdoor_etc, inh = rule?.inh || (sub === 'museum' || sub === 'indoor_etc' ? 'indoor' : 'outdoor'); return { sub, inh, act: inh === 'indoor' ? 'indoor' : OLD[sub] || SUB_ACT[q.a] || 'sightsee' }; };
export const wantsSea = q => !isFresh(q) && !!(OLD[subOf(q)] ? OLD_SEA[OLD[subOf(q)]] : SPEC[subOf(q)]?.sea) && !isIndoor(q);
const GATE = [['weather', '날씨', ['rain', 'storm', 'snow']], ['past', '지난 비와 물', ['flood', 'dry']], ['sea', '바다', ['wave', 'water']], ['wind', '바람', ['wind']], ['view', '하늘과 시야', ['view', 'cloud', 'moon', 'dark']], ['temp', '기온', ['heat', 'cold', 'melt', 'ice']], ['time', '시기와 시간', ['season', 'time']]];
const EFF = ['좋습니다.', '무난합니다.', '주의할 수준입니다.', '기준을 넘어 피하는 편이 좋습니다.'];
// '체감 31°C · 돌바닥 과열' → 이름 '체감', 값 '31°C', 풀이 '돌바닥 과열'
function itemOf(r, cap) {
  const [head, ...rest] = r.t.split(' · '), m = /^(.*?)\s((?:시간당 )?-?[\d.]+\S*)$/.exec(head), level = Math.min(r.lv, cap);
  const [label, value] = m ? [m[1], m[2]] : r.c === 'storm' ? ['천둥·번개', '예보됨'] : r.c === 'moon' ? ['달', rest[0] || head] : r.c === 'dark' ? ['시간대', head] : r.c === 'time' ? ['시간대', head] : r.c === 'season' ? ['시즌', head.replace(/^시즌 /, '')] : r.k === 'wave' ? ['파고', '자료 없음'] : [r.c === 'rain' ? '강수' : head, head];
  return { label, value, level, num: r.n, unit: r.u, lim: r.lim, effect: (m && rest.length ? `${rest.join(' · ')}. ` : '') + EFF[level] };
}
function gatesOf(rs, cap) {
  const by = new Map(); for (const r of rs) { const o = by.get(r.k); if (!o || r.lv > o.lv) by.set(r.k, r); }   // 같은 값(바람 둘)은 나쁜 쪽 하나만
  const L = [...by.values()], of = r => (/^r\d+$/.test(r.k) ? 'past' : (GATE.find(g => g[2].includes(r.c)) || GATE[0])[0]);
  return GATE.map(([id, name]) => { const items = L.filter(r => of(r) === id).map(r => itemOf(r, cap)); return { id, name, items, level: items.reduce((m, x) => Math.max(m, x.level), 0) }; }).filter(g => g.items.length);
}
const hourOf = (x, gates) => ({ i: x.i, ms: x.ms, level: gates.reduce((m, g) => Math.max(m, g.level), 0), gates, blockedAt: gates.findIndex(g => g.level >= 3) });
const bestOfRun = (H, lv) => ({ level: lv, from: H[0].ms, to: H[H.length - 1].ms + 3600e3, count: H.length, at: (H.find(h => h.level === lv) || H[0]).ms });
const sunItems = (x, near, w) => [
  { id: 'sun', name: '해 뜨고 지는 때', items: [{ label: '시간대', value: near ? (w === 'rise' ? '일출 무렵' : '일몰 무렵') : '일출·일몰 아님', level: near ? 0 : 2, effect: near ? '해가 뜨고 지는 무렵입니다.' : '해가 뜨고 지는 시간이 아닙니다.' }] },
  { id: 'weather', name: '날씨', items: [...(STORM.includes(x.wc) ? [{ label: '천둥·번개', value: '예보됨', level: 3, effect: EFF[3] }] : []), itemOf(R(x.mm >= 0.5 || (x.mm >= 0.1 && x.cl > 40) ? 3 : x.mm >= 0.1 || x.pp >= 40 ? 2 : 0, 'pp', rainT(x), 'rain'), 3)] },
  { id: 'view', name: '구름과 시야', items: (() => { const mh = Math.min(100, x.cm + x.ch), tot = Math.max(x.cl, x.cm, x.ch, x.c), vis = x.vis ?? 1e9, pretty = x.cl <= 20 && mh >= 30 && mh <= 70 && vis >= 10000;
    return [{ label: '낮은 구름', value: `${x.cl}%`, num: x.cl, unit: '%', lim: [20, 40, 70], level: x.cl > 70 ? 3 : x.cl > 40 ? 2 : pretty ? 0 : 1, effect: x.cl > 40 ? '수평선 쪽 구름이 해를 가릴 수 있습니다.' : pretty ? '높은 구름이 빛을 받아 붉게 물들 수 있습니다.' : '해는 보이고 노을 색은 단조로울 수 있습니다.' },
      { label: '전체 구름', value: `${tot}%`, num: tot, unit: '%', level: tot > 90 ? 3 : 0, effect: tot > 90 ? '구름이 하늘을 덮어 해가 보이지 않습니다.' : EFF[0] }, ...(x.vis == null ? [] : [{ label: '시야', value: km(x.vis), level: vis < 1000 ? 3 : vis < 5000 ? 2 : 0, effect: EFF[vis < 1000 ? 3 : vis < 5000 ? 2 : 0] }])]; })() }].map(g => ({ ...g, level: g.items.reduce((m, i) => Math.max(m, i.level), 0) }));
export function worldDays(place, activity, data) {
  if (!_J || !data?.times?.length || place.lat == null) return null; const q = qOf(place), { sub, inh, act } = kindOf(q); if (activity.id !== act) return null;   // 그 장소의 종목이 아니면 예전 계산
  const fc = shape(data, q.lat, q.lon), today = loc10(Date.now() + fc.offset * 1000), out = [];
  for (const d of new Set(fc.time.map(t => t.slice(0, 10)))) {
    if (d < today) continue; let hours, best;
    if (inh === 'indoor') {
      const hs = hoursOf(fc, d, 9, 18, q); if (!hs.length) continue;
      hours = hs.map(x => { const h = evaluateHour(activityById('indoor'), data, x.i, place), gates = h.gates.map(g => ({ ...g, level: Math.min(g.level, 1), items: g.items.map(i => ({ ...i, level: Math.min(i.level, 1) })) })); return hourOf(x, gates); });
      const left = restOf(hours); best = bestOfRun(left, Math.max(...left.map(h => h.level)));
    } else if (sub === 'sunset') {
      const e = evSunset(fc, q, d); if (!e) continue; const near = x => e.opts.find(o => Math.abs(o.x.ms - x.ms) <= 3600e3), hs = hoursOf(fc, d, 0, 24, q).filter(x => (x.hr >= 4 && x.hr < 21) || near(x));
      hours = hs.map(x => { const n = near(x); return hourOf(x, sunItems(x, !!n, n?.w)); }); const h = hours.find(z => z.ms === e.b.x.ms); if (!h) continue; best = { ...bestOfRun([h], e.b.r), sun: e.b.w, hm: e.b.hm, say: sunSay(e.b, d, fc) };
    } else {
      const old = OLD[sub], e = old ? evOld(q, d, sub, fc) : evSpec(q, d, sub, inh, fc); if (!e || !e.evAll.length) continue;
      hours = e.evAll.map(z => ({ ...hourAt(z), votes: z.votes, model: z.votes ? z.m : '' })); function hourAt(z) {
        if (!old) return hourOf(z.x, gatesOf([...z.rs, ...e.add], e.cap));
        if (!e.floor || z.h.level >= e.floor) return z.h; const g0 = { id: 'nosea', name: '바다 자료', level: 2, items: [{ label: '파고', value: '자료 없음', level: 2, effect: '파고와 수온 자료가 없어 날씨만 반영했습니다.' }] }; return { ...z.h, level: 2, gates: [...z.h.gates, g0] };
      }
      const k0 = e.evAll.indexOf(e.ev[0]); best = bestOfRun(hours.slice(k0 + e.run.s, k0 + e.run.e + 1), e.r); best.say = sayDay(q, d, sub, fc, e, e.r); hours.forEach((h, k) => { h.say = () => sayDay(q, d, sub, fc, e, 0, e.evAll[k]); });
    }
    out.push({ key: d, label: local(Date.parse(d + 'T12:00Z') - fc.offset * 1000, fc.offset), hours, best, w: 1 });
  }
  return out;
}
const loc10 = ms => new Date(ms).toISOString().slice(0, 10);
setWorldDays(worldDays);
// 장소 화면이 쓰는 종목: 이름은 그대로, 시간대·기준표·그림은 그 종류 것으로. 기준표는 SPEC 을 실제로 돌려서 뽑으므로 숫자가 어긋날 수 없다
const PROBE = [['ws', '바람', 'm/s', 0, 30, .1, ['ws']], ['g', '돌풍', 'm/s', 0, 40, .1, ['g']], ['at', '체감온도', '°C', -50, 50, 1, ['at']], ['t', '기온', '°C', -40, 45, 1, ['t']], ['mm', '비', 'mm', 0, 20, .1, ['pp', 'r12']], ['pp', '비 올 확률', '%', 0, 100, 1, ['pp', 'r12']], ['wave', '파고', 'm', 0, 6, .1, ['wave']], ['sst', '수온', '°C', 0, 35, 1, ['sst']],
  ['vis', '시야', 'km', 0, 30, .1, ['vis']], ['cl', '낮은 구름', '%', 0, 100, 1, ['cl']], ['c', '구름', '%', 0, 100, 1, ['c']], ['r72', '최근 3일 비', 'mm', 0, 200, 1, ['r72']], ['r48', '이틀 비', 'mm', 0, 60, .1, ['r48']], ['r24', '하루 비', 'mm', 0, 60, 1, ['r24']], ['sn24', '하루 눈', 'cm', 0, 60, 1, ['sn']]];
const _pr = new Map();
/* 항목 하나씩만 바꿔 가며 SPEC 을 실제로 돌려 본 결과: 어디까지 GO 이고 어디부터 NO-GO 인지. 기준표(critOf)와 장소 화면 판정 항목(itemsAt)이 같이 씀 */
function probeOf(sub) {
  if (_pr.has(sub)) return _pr.get(sub); const S = SPEC[sub] || SPEC.outdoor_etc, rows = [], dark = sub === 'aurora';
  const x0 = { hr: 9, ms: dark ? Date.UTC(2027, 0, 8, 0) : Date.UTC(2027, 5, 1, 9), t: 18, at: 18, pp: 0, mm: 0, wc: 0, cl: 0, cm: 0, ch: 0, c: 0, vis: 3e4, ws: 0, g: 0, w120: null, sn: 0, wave: 0, sst: 26, r3: 0, r12: 0, r24: 0, r48: 0, r72: 30, sn24: 0, cov: 999, lat: dark ? 69 : 0, lon: 0 };
  const lvAt = (k, v, ks, o) => Math.max(0, ...S.hour({ ...x0, ...o, [k]: k === 'vis' ? v * 1000 : v }, { rise: 6, set: 18 }).filter(r => r && ks.includes(r.k)).map(r => r.lv));
  for (const [k, label, u, lo, hi, st, ks] of PROBE) {
    const n = Math.round((hi - lo) / st), V = []; for (let j = 0; j <= n; j++) { const v = Math.round((lo + j * st) * 10) / 10; V.push([v, lvAt(k, v, ks)]); }
    const go = V.filter(z => z[1] < 2), bad = V.filter(z => z[1] === 3); if (!go.length || go.length === V.length) continue; const a = go[0][0], b = go[go.length - 1][0], low = bad.filter(z => z[0] < a), high = bad.filter(z => z[0] > b);
    rows.push({ k, label, u, lo, hi, a, b, ks, bl: low.length ? low[low.length - 1][0] : null, bh: high.length ? high[0][0] : null, at: (v, o) => lvAt(k, v, ks, o) });
  }
  const o = { rows, storm: S.hour({ ...x0, wc: 95 }, { rise: 6, set: 18 }).some(r => r?.lv === 3 && r.c === 'storm') }; _pr.set(sub, o); return o;
}
const _crit = new Map();
function critOf(sub) {
  if (_crit.has(sub)) return _crit.get(sub); const P = probeOf(sub), rows = P.rows.map(({ label, u, lo, hi, a, b, bl, bh }) => { const parts = [a === lo ? `GO ${b}${u}까지` : b === hi ? `GO ${a}${u}부터` : `GO ${a}~${b}${u}`]; if (bl != null) parts.push(`NO-GO ${bl}${u}까지`); if (bh != null) parts.push(`NO-GO ${bh}${u}부터`); return { label, parts }; });
  if (P.storm) rows.push({ label: '천둥·번개', parts: ['예보되면 NO-GO'] });
  _crit.set(sub, rows); return rows;
}
/* 장소 화면 판정 항목(12-24 대표 '판정하는 기준을 항목별로 쫘르륵'): 이 종류가 실제로 보는 것만, 고른 시간의 값·단계·기준선. 예전 11종목·실내·일몰은 null(화면이 관문 항목을 그대로 씀) */
export function itemsAt(place, data, key, i) {
  if (!_J || !place?.world || place.lat == null || !data?.times?.length) return null; const q = qOf(place), { sub, inh } = kindOf(q); if (inh === 'indoor' || OLD[sub] || sub === 'sunset') return null;
  const S = SPEC[sub] || SPEC.outdoor_etc, w0 = shape(data, q.lat, q.lon), fc = S.sea && w0.seaKm != null && w0.seaKm > S.sea ? { ...w0, raw: { ...w0.raw, v: { ...w0.raw.v, wave: null, sst: null } } } : w0;
  const ctx = { rise: sunHour(key, q.lat, q.lon, fc.offset, true), set: sunHour(key, q.lat, q.lon, fc.offset) }, [from, to] = clip(sub, typeof S.win === 'function' ? S.win(ctx) : S.win, ctx), x0 = hoursOf(fc, key, from, to, q).find(z => z.i === i); if (!x0) return null;
  const z = mix(q, sub, fc, [x0], y => { const rs = S.hour(y, ctx).filter(Boolean); return { x: y, rs, lv: lvOf(rs) }; }, f => (fc === w0 ? f : { ...f, raw: { ...f.raw, v: { ...f.raw.v, wave: null, sst: null } } }))[0], x = z.x, rs = z.rs;
  const cap = z.cut || (inh === 'indoor_like' && sub !== 'cave') || inh === 'mixed' ? 2 : 3, P = probeOf(sub), out = [];
  for (const r of P.rows) {
    let v = /^r\d+$/.test(r.k) ? (x.cov >= +r.k.slice(1) ? x[r.k] : null) : x[r.k]; if (v == null) continue; if (r.k === 'vis') v = Math.min(v / 1000, 30); if (!isFinite(v)) continue;
    let lv = r.at(v, (r.k === 'mm' || r.k === 'pp') && sub !== 'aurora' ? { wn: x.wn, t: x.t } : null); if (r.k === 'vis' && [45, 48].includes(x.wc)) lv = 3;
    out.push({ k: r.k, label: r.k === 'mm' ? (x.wn === '눈' ? '눈' : r.label) : r.k === 'pp' && x.wn !== '비' ? `${x.wn} 올 확률` : r.label, v, u: r.u, lv: Math.min(lv, cap), lo: r.lo, hi: r.hi, a: r.a, b: r.b, bl: cap > 2 ? r.bl : null, bh: cap > 2 ? r.bh : null, c: rs.find(z => r.ks.includes(z.k))?.c || '' });
  }
  if (P.storm) out.push({ k: 'storm', label: '천둥·번개', t: STORM.includes(x.wc) ? '예보됨' : '예보 없음', lv: STORM.includes(x.wc) ? Math.min(3, cap) : 0, c: 'storm' });
  if (onlyThen(q) ?? sub === 'flower') { const sf = seasonFit(q, key), l = [0, 2, 3][sf] || 0; if (l) out.push({ k: 'season', label: '시즌', t: seasonTxt(q), lv: l, c: 'season', sub: '시즌이 아닌 때입니다' }); }   // 날씨는 다 통과인데 시즌 때문에 주의인 꽃·단풍(12-25 '모두 통과했습니다'와 어긋나던 것)
  const seen = new Set(P.rows.flatMap(r => r.ks)), top = k => Math.max(0, ...out.filter(o => P.rows.find(r => r.k === o.k)?.ks.includes(k)).map(o => o.lv));
  for (const r of rs) { if (r.k === 'storm' || (seen.has(r.k) && Math.min(r.lv, cap) <= top(r.k))) continue; const it = itemOf(r, cap); out.push({ k: r.k, label: it.label, t: it.value, lv: it.level, c: r.c, add: 1 }); }   // 값 둘이 겹쳐 생기는 것(영하에 비 = 결빙)과 달빛·시간대
  return out;
}
/* 고른 시간에 예보 셋이 갈리면 누가 뭐라고 했고 왜 이 판정인지(12-25). 셋이 같으면 null */
export function votesSay(h) {
  const L = h?.votes?.map(l => (l < 2 ? 'GO' : l === 2 ? '주의' : 'NO-GO')); if (!L || new Set(L).size < 2) return null;
  const n = L.filter(x => x === 'NO-GO').length, c = L.filter(x => x !== 'GO').length, w = n > 1 ? 3 : n || c > 1 ? 2 : 1;
  if (Math.max(1, h.level || 1) !== w) return null;   // 시즌·파도 자료 없음처럼 예보 밖의 까닭으로 판정이 바뀐 때: '셋 중 둘을 따랐다'가 틀린 말이 됨(12-25)
  return { who: splitText({ ec: L[0], icon: L[1], gfs: L[2] }), why: L.filter(x => x === 'NO-GO').length === 1 ? '하나라도 NO-GO면 GO로 하지 않습니다' : '셋 중 둘의 판정을 따랐습니다', from: h.model === 'icon' ? '숫자는 독일 예보 값입니다' : h.model === 'gfs' ? '숫자는 미국 예보 값입니다' : '' };
}
/* 항목 밑 한 줄(ui/why.js)이 고르는 종류 이름: 새 종류는 SPEC 이름, 예전 종목은 종목 id */
export const whyKind = (place, a) => { if (!_J || !place?.world) return a?.id || ''; const { sub, inh } = kindOf(qOf(place)); return inh === 'indoor' ? 'indoor' : OLD[sub] || sub; };
const SEA_CH = { key: 'wave', label: '파고', unit: 'm', max: 4, lines: [1, 2] };
export function actFor(place, a) {
  if (!_J || !place?.world || !a) return a; const q = qOf(place), { sub, inh, act } = kindOf(q); if (a.id === act && sub === 'sunset' && a.id !== 'sunset') { const s = activityById('sunset'); return { ...a, window: s.window, criteria: s.criteria, charts: s.charts || a.charts }; } if (a.id !== act || inh === 'indoor' || OLD[sub] || sub === 'sunset') return a;
  const S = SPEC[sub] || SPEC.outdoor_etc, w = typeof S.win === 'function' ? S.win({ rise: 6, set: 18 }) : S.win;
  return { ...a, window: { from: w[0], to: w[1] }, criteria: critOf(sub), charts: S.sea ? [SEA_CH, ...a.charts] : a.charts };
}

// 여러 곳 한 번에(사진 줄 작은 표시용): 종류별 기준 그대로(judgePlace), 최대 30곳. 실내는 표시 없음
export async function judgeMany(list, dateStr = tripDate(), zid) {
  const J = await rules(), out = {}; await loadSS();
  const inhOf = p => J[kindSub(p)]?.inh || 'outdoor';
  for (const p of list) { const sh = shutGate(p, dateStr); if (sh) { out[p.id] = sh.short; continue; } if (inhOf(p) === 'indoor' && !onlyThen(p)) continue; const sg = seasonGate(p, dateStr, subOf(p)); if (sg) out[p.id] = sg.short; }   // 12-22 시즌 밖 = 회색 '시즌 6~8월'
  if (daysAhead(dateStr) > 15) {   // 평년: 같은 지역이면 종목별로 한 값
    for (const p of list) { if (out[p.id]) continue; if (inhOf(p) === 'indoor') { out[p.id] = '실내'; continue; } const c = await climLevel(p, dateStr, zid || p.zid); if (c) out[p.id] = c.level; }
    return out;
  }
  for (const p of list) if (!out[p.id] && inhOf(p) === 'indoor') out[p.id] = '실내';   // 12-22 뮤즈 '미래박물관은 판정 없이 12월만': 빈칸 대신 '실내' 표시
  const pts = list.filter(p => p.lat != null && inhOf(p) !== 'indoor' && !out[p.id]).slice(0, 30);
  await Promise.all(pts.map(async p => { try { const j = await judgePlace({ ...p, _one: 1 }, dateStr, zid || p.zid); if (j?.level) out[p.id] = j.level; } catch { /* 표시 없이 */ } }));
  return out;
}
/* 예보마다 판정이 다를 때 보여 줄 한 줄(12-23 대표: 작게, 알아볼 수는 있게) */
export const splitText = s => (s ? [['ec', '유럽'], ['icon', '독일'], ['gfs', '미국']].filter(([k]) => s[k]).map(([k, n]) => `${n} ${s[k]}`).join(', ') : '');
export const dropFc = () => { _fc.clear(); _fk.clear(); };   // 4만 곳 미리 판정(.github/wx/pre_all.mjs)에서 메모리 비우기
export { forecast };   // 장소 페이지(world_page.js) 시간별 표

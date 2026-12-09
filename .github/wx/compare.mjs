// 새 자료(fc/<id>.json) vs Open-Meteo(지금 사이트가 쓰는 값): 같은 장소·같은 시각 판정 일치율 → cmp/<run>.json
// 바다 값(파도 등)은 Open-Meteo 바다 값을 양쪽에 똑같이 넣어 날씨 차이만 본다.
// 사용: node compare.mjs  (WX_CMP_N: 비교할 장소 수, 기본 36 / WX_CMP_DAYS: 앞으로 며칠, 기본 6)
// 주의: Open-Meteo 무료 API 는 비상업 조건이다. 사이트가 새 자료로 넘어가 상업 운영을 시작하면 이 단계를 끈다(WX_CMP_OFF=1).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadJudge } from './judge.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(HERE, '..', '..');
const OUT = process.env.WX_OUT || path.join(HERE, '_out');
const N = Number(process.env.WX_CMP_N || 36), DAYS = Number(process.env.WX_CMP_DAYS || 6);
const UA = 'gonogo.kr data pipeline (https://gonogo.kr/)';
const WEATHER = ['temperature_2m', 'relative_humidity_2m', 'dew_point_2m', 'precipitation_probability', 'precipitation', 'weather_code', 'cloud_cover', 'cloud_cover_low', 'cloud_cover_mid', 'cloud_cover_high', 'visibility', 'wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m', 'wind_speed_120m', 'wind_direction_120m', 'cape', 'wind_speed_850hPa', 'wind_speed_700hPa', 'apparent_temperature', 'snowfall', 'freezing_level_height'];
const MARINE = ['wave_height', 'wave_direction', 'wave_period', 'swell_wave_height', 'swell_wave_direction', 'swell_wave_period', 'sea_surface_temperature', 'ocean_current_velocity', 'ocean_current_direction', 'sea_level_height_msl'];
const RENAME = { temperature_2m: 'temp', relative_humidity_2m: 'rh', dew_point_2m: 'dew', precipitation_probability: 'pop', precipitation: 'rain', weather_code: 'wcode', cloud_cover: 'cloud', cloud_cover_low: 'cloudLow', cloud_cover_mid: 'cloudMid', cloud_cover_high: 'cloudHigh', visibility: 'vis', wind_speed_10m: 'wind', wind_direction_10m: 'windDir', wind_gusts_10m: 'gust', wind_speed_120m: 'wind120', wind_direction_120m: 'windDir120', cape: 'cape', wind_speed_850hPa: 'wind850', wind_speed_700hPa: 'wind700', apparent_temperature: 'feels', snowfall: 'snow', freezing_level_height: 'freeze', wave_height: 'wave', wave_direction: 'waveDir', wave_period: 'wavePeriod', swell_wave_height: 'swell', swell_wave_direction: 'swellDir', swell_wave_period: 'swellPeriod', sea_surface_temperature: 'sst', ocean_current_velocity: 'current', ocean_current_direction: 'currentDir', sea_level_height_msl: 'tide' };
const sleep = ms => new Promise(ok => setTimeout(ok, ms));
async function getJSON(url) {
  for (let k = 0; k < 3; k++) {
    try { const r = await fetch(url, { headers: { 'User-Agent': UA } }); if (r.ok) return await r.json(); } catch { /* 다시 */ }
    await sleep(2000 * (k + 1));
  }
  return null;
}
const isoMs = t => Date.parse(t + 'Z');

if (process.env.WX_CMP_OFF === '1') { console.log('compare off'); process.exit(0); }
const t0 = Date.now();
const { judge, ACTIVITIES } = await loadJudge();
const actsFor = p => ACTIVITIES.filter(a => a.ready && a.gates && (a.matchActs || [a.id]).some(x => (p.acts || []).includes(x))).map(a => a.id);
const places = JSON.parse(fs.readFileSync(path.join(OUT, 'places.json'), 'utf8')).filter(p => fs.existsSync(path.join(OUT, 'fc', `${p.id}.json`)) && actsFor(p).length);
let seaward = {}; try { seaward = JSON.parse(fs.readFileSync(path.join(SITE, 'data/seaward.json'), 'utf8')); } catch { /* */ }
// 고르는 법: 기본 장소 전부 + 한국 절반·해외 절반을 일정 간격으로
const isKr = p => p.region === '한국';
const pickEvery = (arr, n) => (arr.length <= n ? arr : Array.from({ length: n }, (_, i) => arr[Math.floor(i * arr.length / n)]));
const head = places.slice(0, 7), rest = places.slice(7);
const sample = [...head, ...pickEvery(rest.filter(isKr), Math.ceil((N - head.length) / 2)), ...pickEvery(rest.filter(p => !isKr(p)), Math.floor((N - head.length) / 2))];

const now = Date.now(), end = now + DAYS * 864e5, end72 = now + 3 * 864e5;
// 12-09: Open-Meteo 무료 API 는 비상업 조건이라 기본은 부르지 않는다(WX_CMP_OM=1 일 때만 비교). 이때는 우리 예보만 스냅샷으로 남겨
// verify.mjs 가 공항 관측(METAR)으로 우리 예보 오차만 채점한다.
if (process.env.WX_CMP_OM !== '1') {
  const SN = [], run0 = sample.length ? JSON.parse(fs.readFileSync(path.join(OUT, 'fc', `${sample[0].id}.json`), 'utf8')).run : null;
  for (const p of sample) {
    const ours = JSON.parse(fs.readFileSync(path.join(OUT, 'fc', `${p.id}.json`), 'utf8')), times = ours.times;
    const o = {}; for (const k of ['temp', 'wind', 'gust', 'vis', 'cloud', 'rain', 'pop']) o[k] = times.map((t, i) => (t >= now && t <= end72 ? ours.v[k]?.[i] ?? null : null));
    SN.push({ id: p.id, lat: p.lat, lon: p.lon, kr: isKr(p), times, ours: o, om: {} });
  }
  if (process.env.WX_CACHE && run0) { const vd = path.join(process.env.WX_CACHE, 'verify'); fs.mkdirSync(vd, { recursive: true }); fs.writeFileSync(path.join(vd, `${run0}.json`), JSON.stringify({ run: run0, made: now, places: SN })); }
  fs.mkdirSync(path.join(OUT, 'cmp'), { recursive: true });
  fs.writeFileSync(path.join(OUT, 'cmp', `${run0}.json`), JSON.stringify({ run: run0, made: new Date().toISOString(), note: 'Open-Meteo 비교 끔(WX_CMP_OM=1 로 켬). 우리 예보 스냅샷만', places: SN.length }));
  console.log('compare: Open-Meteo 비교 끔, 스냅샷', SN.length); process.exit(0);
}
const res = [], SNAP = [];   // SNAP: 실제 관측(공항 METAR)과 나중에 채점할 예보(verify.mjs)
for (const p of sample) {
  const ours = JSON.parse(fs.readFileSync(path.join(OUT, 'fc', `${p.id}.json`), 'utf8'));
  const base = `latitude=${p.lat}&longitude=${p.lon}&timezone=auto&forecast_days=7&past_days=2`;
  const w = await getJSON(`https://api.open-meteo.com/v1/forecast?${base}&wind_speed_unit=ms&hourly=${WEATHER.join(',')}`);
  await sleep(400);
  const m = p.sea === false ? null : await getJSON(`https://marine-api.open-meteo.com/v1/marine?${base}&cell_selection=sea&hourly=${MARINE.join(',')}`);
  await sleep(400);
  if (!w?.hourly) { res.push({ id: p.id, error: 'open-meteo' }); continue; }
  const off = w.utc_offset_seconds ?? ours.offset;
  const omT = w.hourly.time.map(t => isoMs(t) - off * 1000), omI = new Map(omT.map((t, i) => [t, i]));
  const times = ours.times.filter(t => omI.has(t));
  const oi = new Map(ours.times.map((t, i) => [t, i]));
  const marine = {};
  if (m?.hourly) {
    const mo = m.utc_offset_seconds ?? off, mi = new Map(m.hourly.time.map((t, i) => [isoMs(t) - mo * 1000, i]));
    for (const k of MARINE) marine[RENAME[k]] = times.map(t => { const i = mi.get(t); const x = i == null ? null : m.hourly[k][i]; return x == null ? null : k === 'ocean_current_velocity' ? x / 3.6 : x; });
  }
  const sea = !!(marine.wave && marine.wave.some(x => x != null));
  const om = { times, offset: off, sea, v: { ...marine } };
  for (const k of WEATHER) om.v[RENAME[k]] = times.map(t => w.hourly[k][omI.get(t)]);
  const ou = { times, offset: om.offset, sea, v: { ...marine } };
  for (const k of WEATHER) ou.v[RENAME[k]] = times.map(t => ours.v[RENAME[k]]?.[oi.get(t)] ?? null);
  for (const k of Object.keys(ours.v)) if (k.startsWith('m_')) ou.v[k] = times.map(t => ours.v[k][oi.get(t)]);
  ou.models = ours.models;
  const place = { id: p.id, lat: p.lat, lon: p.lon, sea: p.sea, seaward: seaward[p.id] };
  const acts = {};
  for (const a of actsFor(p)) {
    const A = judge(a, ou, place), B = judge(a, om, place);
    const tally = (lim) => {
      let n = 0, same = 0, near = 0;
      times.forEach((t, i) => {
        if (t < now || t > lim || A[i] == null || B[i] == null) return;
        const lh = new Date(t + off * 1000).getUTCHours(); if (lh < 6 || lh >= 18) return;
        n++; if (A[i] === B[i]) same++; if (Math.abs(A[i] - B[i]) <= 1) near++;
      });
      return { n, same: n ? +(100 * same / n).toFixed(1) : null, within1: n ? +(100 * near / n).toFixed(1) : null };
    };
    acts[a] = { all: tally(end), first72h: tally(end72) };
  }
  const diff = k => { const d = []; times.forEach((t, i) => { if (t < now || t > end) return; const a = ou.v[k][i], b = om.v[k][i]; if (a != null && b != null) d.push(Math.abs(a - b)); }); return d.length ? +(d.reduce((s, x) => s + x, 0) / d.length).toFixed(2) : null; };
  const pick = v => { const o = {}; for (const k of ['temp', 'wind', 'gust', 'vis', 'cloud', 'rain', 'pop']) o[k] = times.map((t, i) => (t >= now && t <= end72 ? v[k]?.[i] ?? null : null)); return o; };
  SNAP.push({ id: p.id, lat: p.lat, lon: p.lon, kr: isKr(p), times, ours: pick(ou.v), om: pick(om.v) });
  res.push({ id: p.id, region: p.region, kr: isKr(p), kma: !!ours.kma, acts, mae: Object.fromEntries(['temp', 'wind', 'gust', 'rain', 'cloud', 'pop', 'rh', 'vis'].map(k => [k, diff(k)])) });
  process.stdout.write('.');
}
const agg = (rows, key = 'all') => {
  let n = 0, s = 0, w1 = 0;
  for (const r of rows) for (const a of Object.values(r.acts || {})) { const x = a[key]; if (!x.n) continue; n += x.n; s += x.same * x.n / 100; w1 += x.within1 * x.n / 100; }
  return { n, same: n ? +(100 * s / n).toFixed(1) : null, within1: n ? +(100 * w1 / n).toFixed(1) : null };
};
const ok = res.filter(r => !r.error);
const report = {
  run: ok.length ? JSON.parse(fs.readFileSync(path.join(OUT, 'fc', `${ok[0].id}.json`), 'utf8')).run : null,
  made: new Date().toISOString(), note: '판정 일치: 활동 시간(현지 6~18시), 지금부터 DAYS일. 기준 = Open-Meteo 기본값(best_match)',
  places: res.length, errors: res.length - ok.length,
  overall: agg(ok), overall72h: agg(ok, 'first72h'),
  korea: agg(ok.filter(r => r.kr)), korea72h: agg(ok.filter(r => r.kr), 'first72h'),
  abroad: agg(ok.filter(r => !r.kr)), abroad72h: agg(ok.filter(r => !r.kr), 'first72h'),
  rows: res, sec: Math.round((Date.now() - t0) / 1000),
};
// 계산 검사(같은 모델끼리): 우리가 ECMWF 원자료로 계산한 값 vs Open-Meteo 가 같은 ECMWF 로 낸 값. 모델이 같으니 거의 같아야 하고,
// 크게 다르면 모델 차이가 아니라 우리 계산(격자 고르기·단위·누적 강수 빼기·시간대) 문제다. 기상청을 덮어쓰지 않은 해외 장소만.
// 회차가 다르면(우리 06시 vs Open-Meteo 12시처럼) 같은 모델이어도 값이 크게 갈려 계산 검사로 쓸 수 없다 → 표시하고 건너뛴다(12-09)
const omMeta = await getJSON('https://api.open-meteo.com/data/ecmwf_ifs025/static/meta.json').catch(() => null);
const ymdh = ms => new Date(ms).toISOString().slice(0, 13).replace(/[-T]/g, '');
const omRun = omMeta?.last_run_initialisation_time ? ymdh(omMeta.last_run_initialisation_time * 1000) : null, ourRun = String(report.run || '');
report.runs = { ours: ourRun, openMeteo: omRun, same: !!omRun && ourRun.startsWith(omRun) };
console.log('runs', JSON.stringify(report.runs));
const SM = { ifs025: { n: 0 }, ifs: { n: 0 } }, smAdd = (g, k, d, at) => { const x = (SM[g][k] ||= { n: 0, sum: 0, max: 0 }); x.n++; x.sum += d; if (d > x.max) { x.max = d; x.at = at; } };
for (const p of (report.runs.same ? sample.filter(q => !isKr(q)).slice(0, 20) : [])) {
  const ours = JSON.parse(fs.readFileSync(path.join(OUT, 'fc', `${p.id}.json`), 'utf8')), oi = new Map(ours.times.map((t, i) => [t, i]));
  const base = `latitude=${p.lat}&longitude=${p.lon}&timezone=GMT&forecast_days=6&wind_speed_unit=ms`;
  for (const [g, model, pairs] of [['ifs025', 'ecmwf_ifs025', [['wind_speed_10m', 'm_wind_ecmwf_ifs025'], ['precipitation', 'm_rain_ecmwf_ifs025'], ['cloud_cover', 'm_cloud_ecmwf_ifs025']]],
                                   ['ifs', 'ecmwf_ifs', [['temperature_2m', 'temp'], ['wind_speed_10m', 'wind'], ['cloud_cover', 'cloud'], ['precipitation', 'rain']]]]) {
    const w = await getJSON(`https://api.open-meteo.com/v1/forecast?${base}&models=${model}&hourly=${pairs.map(x => x[0]).join(',')}`); await sleep(400);
    if (!w?.hourly) continue; SM[g].n++;
    w.hourly.time.forEach((t, j) => {
      const tm = isoMs(t), i = oi.get(tm); if (i == null || tm < now) return;
      for (const [ok, mine] of pairs) { const a = ours.v[mine]?.[i], b = w.hourly[ok][j]; if (a != null && b != null) smAdd(g, ok, Math.abs(a - b), `${p.id} ${t} 우리 ${a} / OM ${b} (고도 우리 ${ours.elevation} / OM ${w.elevation})`); }
    });
  }
}
const sameModel = Object.fromEntries(Object.entries(SM).map(([g, o]) => [g, { places: o.n, ...Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'n').map(([k, x]) => [k, { n: x.n, mae: +(x.sum / x.n).toFixed(3), max: +x.max.toFixed(2), at: x.at }])) }]));
if (!report.runs.same) sameModel.skipped = `회차 다름(우리 ${ourRun} / Open-Meteo ${omRun})`;
console.log('\nsameModel', JSON.stringify(sameModel));
// 항목별: 변수 평균 오차(한국·해외)와 활동별 일치율 — 어디서 어긋나는지 보려고
const meanMae = rows => Object.fromEntries(['temp', 'wind', 'gust', 'rain', 'cloud', 'pop', 'rh', 'vis'].map(k => { const v = rows.map(r => r.mae?.[k]).filter(x => x != null); return [k, v.length ? +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2) : null]; }));
const byAct = {};
for (const r of ok) for (const [a, x] of Object.entries(r.acts || {})) { const b = (byAct[a] ||= { n: 0, s: 0 }); if (x.all.n) { b.n += x.all.n; b.s += x.all.same * x.all.n / 100; } }
report.sameModel = sameModel;
const worst = ok.filter(r => r.mae?.temp != null).sort((a, b) => b.mae.temp - a.mae.temp).slice(0, 8).map(r => `${r.id}(${r.region}${r.kma ? '·기상청' : ''}) 기온 ${r.mae.temp} 바람 ${r.mae.wind}`);
console.log('worst', JSON.stringify(worst)); report.worst = worst;
report.detail = { maeKr: meanMae(ok.filter(r => r.kr)), maeAbroad: meanMae(ok.filter(r => !r.kr)), acts: Object.fromEntries(Object.entries(byAct).map(([a, b]) => [a, { n: b.n, same: b.n ? +(100 * b.s / b.n).toFixed(1) : null }])) };
console.log('\ndetail', JSON.stringify(report.detail));
if (process.env.WX_CACHE && report.run) { const vd = path.join(process.env.WX_CACHE, 'verify'); fs.mkdirSync(vd, { recursive: true }); fs.writeFileSync(path.join(vd, `${report.run}.json`), JSON.stringify({ run: report.run, made: now, places: SNAP })); }
fs.mkdirSync(path.join(OUT, 'cmp'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'cmp', `${report.run}.json`), JSON.stringify(report));
console.log('\ncompare', JSON.stringify({ overall: report.overall, overall72h: report.overall72h, korea: report.korea, korea72h: report.korea72h, abroad: report.abroad, sec: report.sec }));

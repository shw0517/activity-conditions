// 판정 적중 기록(12-16): 하루 한 번(.github/workflows/verify.yml).
// 1) 주요 장소(아래 T, 32곳)마다 사이트와 같은 예보(/api/wx, js/sources/gonogo.js)·같은 엔진(js/engine + js/activities)으로 '내일' 판정을 저장한다(전날 판정).
// 2) 저장해 둔 지난 판정은, 그날이 지나면 실제에 가까운 값으로 같은 엔진을 다시 돌려 맞았는지 적는다.
//    실제 값: 날씨 = Open-Meteo 과거 값(past_days, 모델 첫 시간대를 이어 붙인 값, 무료·열쇠 없음, CC BY 4.0),
//            바다·대기질 = 사이트 서버가 하루 한 번 받는 Copernicus Marine·CAMS 의 지난 시간 값(분석).
//    판정 엔진 코드는 바꾸지 않고 불러 쓴다. 지난날은 buildDays 가 '오늘부터'만 돌려주므로 그 순간만 Date.now 를 그날 정오로 둔다.
// 3) 적중 = 갈 수 있음(적합·가능) / 없음(주의·비권장)이 같은 쪽. 단계까지 같은지도 따로 센다.
// 결과(작게, 파일 수 고정): data/verify/YYYY-MM.json(그 달 날짜별 [전날 판정, 실제 판정]) + data/verify/summary.json(지난 30일 요약, 화면이 읽음)
// 환경: SITE(기본 https://gonogo.kr), VERIFY_DIR(기본 저장소 data/verify, 시험할 때 다른 폴더)
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const ORIGIN = process.env.SITE || 'https://gonogo.kr';
const DIR = process.env.VERIFY_DIR || path.join(ROOT, 'data', 'verify');
const UA = { 'User-Agent': 'gonogo.kr verdict check (https://gonogo.kr/)' };
const DAY = 864e5, KEEP = 30;

// 대표 장소(12-16): 별 사진·등산·서핑·스쿠버 각 8곳(한국 위주 + 해외 대표). 모두 사이트 등록 장소이고 그 종목을 실제로 하는 곳
const T = {
  astrophoto: ['anbandegi', 'cheongoksan', 'yeongyang-firefly', 'jo-gyeongcheol', 'manhangjae', 'hwangmaesan', 'mauna-kea', 'tekapo'],
  hike: ['hallasan', 'daecheongbong', 'cheonwangbong', 'baegundae', 'sobaeksan-birobong', 'deogyusan-hyangjeok', 'fuji-yoshida-5th', 'kinabalu-timpohon'],
  surf: ['jukdo-yangyang', 'surfyy-beach', 'songjeong-busan', 'jungmun-saekdal', 'woljeong-jeju', 'kuta-bali', 'siargao', 'tsurigasaki-chiba'],
  scuba: ['jeju-munseom', 'uljin-wangdolcho', 'goseong-munam', 'tongyeong-hongdo', 'busan-oryukdo', 'kerama-zamami', 'panglao-alona', 'palau-blue-corner'],
};

// ---------- 사이트 코드를 node 에서 그대로(.github/wx/judge.mjs 와 같은 방식) ----------
globalThis.window = globalThis;
globalThis.localStorage ||= { getItem: () => null, setItem: () => {}, removeItem: () => {} };   /* 실력 = 기본(보통) */
globalThis.document ||= { querySelector: () => null, createElement: () => ({}) };
const realFetch = globalThis.fetch;
globalThis.fetch = (u, o) => {   /* 사이트 코드의 상대 주소: /api/* 는 사이트 서버, 나머지(data/…)는 저장소 파일 */
  if (typeof u === 'string' && !/^https?:/.test(u)) {
    if (u.startsWith('/api/')) return realFetch(ORIGIN + u, { headers: UA });
    const f = path.join(ROOT, u.replace(/^\//, '').split('?')[0]);
    return Promise.resolve(fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response('', { status: 404 }));
  }
  return realFetch(u, o);
};
if (!globalThis.Astronomy) vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'vendor/astronomy.browser.min.js'), 'utf8'));
const imp = f => import(pathToFileURL(path.join(ROOT, f)).href);
const { ACTIVITIES } = await imp('js/activities/index.js');
const { derive, buildDays, local } = await imp('js/engine/engine.js');
const { loadSpots, placeById } = await imp('js/places.js');
const gonogo = await imp('js/sources/gonogo.js');
await loadSpots('verify');

// ---------- 날짜 ----------
const pad = n => String(n).padStart(2, '0');
const ymd = L => `${L.y}-${pad(L.m)}-${pad(L.d)}`;   /* engine local() 의 key(앞 0 없음) → 2026-12-17 */
const keyOf = s => { const [y, m, d] = s.split('-').map(Number); return `${y}-${m}-${d}`; };
const utc = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const sleep = ms => new Promise(ok => setTimeout(ok, ms));
const atNow = (ms, fn) => { const real = Date.now; Date.now = () => ms; try { return fn(); } finally { Date.now = real; } };

// ---------- 기록 파일(월 1개) ----------
fs.mkdirSync(DIR, { recursive: true });
const files = new Map(), dirty = new Set();
const month = m => {
  if (!files.has(m)) { const f = path.join(DIR, `${m}.json`); let j = null; try { j = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { /* 없음 */ } files.set(m, j?.rows ? j : { v: 1, rows: {} }); }
  return files.get(m);
};
const rowsOf = date => { const M = month(date.slice(0, 7)); return (M.rows[date] ||= {}); };
const peek = date => month(date.slice(0, 7)).rows[date] || {};   /* 읽기만(빈 날짜 줄을 만들지 않게) */
const write = (f, o) => {   /* 날짜 한 줄씩(깃 차이가 읽히게) */
  const rows = Object.keys(o.rows).sort().map(k => `  ${JSON.stringify(k)}: ${JSON.stringify(Object.fromEntries(Object.entries(o.rows[k]).sort()))}`);
  fs.writeFileSync(f, `{"v": 1, "about": "날짜 → '장소|종목': [전날 판정, 실제 판정] (0 적합 1 가능 2 주의 3 비권장, 실제 판정이 없으면 아직 채점 전)", "rows": {\n${rows.join(',\n')}\n}}\n`);
};

// ---------- 실제 값: Open-Meteo 과거 날씨 + 사이트 서버의 바다·대기질 지난 시간 ----------
// 변수 이름·단위는 js/sources/openmeteo.js 와 같다(그 파일은 사이트 화면에서 빠졌지만 내부 비교용으로 남아 있음)
const OM = {
  temperature_2m: 'temp', relative_humidity_2m: 'rh', dew_point_2m: 'dew', precipitation_probability: 'pop', precipitation: 'rain', weather_code: 'wcode',
  cloud_cover: 'cloud', cloud_cover_low: 'cloudLow', cloud_cover_mid: 'cloudMid', cloud_cover_high: 'cloudHigh', visibility: 'vis',
  wind_speed_10m: 'wind', wind_direction_10m: 'windDir', wind_gusts_10m: 'gust', wind_speed_120m: 'wind120', wind_direction_120m: 'windDir120',
  cape: 'cape', wind_speed_850hPa: 'wind850', wind_speed_700hPa: 'wind700', apparent_temperature: 'feels', snowfall: 'snow', freezing_level_height: 'freeze',
};
async function getJSON(url, tries = 3) {
  for (let k = 0; k < tries; k++) {
    try { const r = await realFetch(url, { headers: UA }); if (r.ok) return await r.json(); if (r.status === 404) return null; } catch { /* 다시 */ }
    await sleep(2000 * (k + 1));
  }
  return null;
}
const parseLocal = (iso, off) => { const [d, t] = iso.split('T'), [y, m, dd] = d.split('-').map(Number), [hh, mm] = t.split(':').map(Number); return Date.UTC(y, m - 1, dd, hh, mm) - off * 1000; };
async function truthOf(p, own) {
  const w = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&timezone=auto&past_days=5&forecast_days=1&wind_speed_unit=ms&hourly=${Object.keys(OM).join(',')}`);
  if (!w?.hourly?.time?.length) return null;
  const times = w.hourly.time.map(t => parseLocal(t, w.utc_offset_seconds)), v = {};
  for (const [k, n] of Object.entries(OM)) v[n] = w.hourly[k] || times.map(() => null);
  const align = (src, keys, step) => {   /* gonogo.js 와 같은 맞추기: 서버 값(UTC ms 칸) → 시간 칸, 3시간 값은 가까운 칸 */
    if (!src?.times?.length || !src.v) return;
    const idx = new Map(src.times.map((t, i) => [t, i]));
    for (const k of keys) { const a = src.v[k]; if (!a) continue; v[k] = times.map(ms => { let i = idx.get(ms); for (let d = 1; i === undefined && d < step; d++) i = idx.get(ms - d * 3600e3) ?? idx.get(ms + d * 3600e3); return i === undefined || a[i] == null ? null : a[i]; }); }
  };
  /* own = gonogo.fetchConditions 결과: 바다·대기질이 이미 사이트 시간 칸(1시간)에 맞춰 v 에 들어 있다 */
  if (p.sea !== false) align(own, ['wave', 'waveDir', 'wavePeriod', 'swell', 'swellDir', 'swellPeriod', 'sst', 'current', 'currentDir', 'tide'], 1);
  align(own, ['pm10', 'pm25', 'aod'], 1);
  return { sea: !!(v.wave && v.wave.some(x => x != null)), times, offset: own?.offset ?? w.utc_offset_seconds, v, models: [] };
}

// ---------- 그날 판정(단계) ----------
const placeFor = (p, data) => ({ ...p, sea: data.sea, fresh: p.sea === false && !p.custom });   /* home.js judgeFrom 과 같은 장소 값 */
const canJudge = (a, p, data) => !(a.needsSea && !data.sea && !(p.sea === false && !p.custom && (p.acts || []).some(x => (a.matchActs || [a.id]).includes(x))));
function levelOn(a, p, data, date, past = false) {
  if (!canJudge(a, p, data)) return null;
  const key = keyOf(date);
  const noon = utc(date) + 12 * 3600e3 - data.offset * 1000;
  const days = past ? atNow(noon, () => buildDays(a, data, placeFor(p, data))) : buildDays(a, data, placeFor(p, data));
  const d = days.find(x => x.key === key);
  if (!d) return null;
  if (past) {   /* 그날 시간이 다 지났고, 값이 대부분 있어야 채점 */
    if (d.hours[d.hours.length - 1].ms + 3600e3 > Date.now() - 3600e3) return undefined;   /* 아직 안 끝남(다음 실행에) */
    const have = k => d.hours.filter(h => data.v[k]?.[h.i] != null).length / d.hours.length;
    if (have('temp') < 0.8 || have('cloud') < 0.8 || have('wind') < 0.8) return null;
    if (a.needsSea && have('wave') < 0.8) return null;
  }
  return d.best.level;
}

// ---------- 돌리기 ----------
const now = Date.now(), log = { saved: 0, scored: 0, wait: 0, miss: [], err: [] };
const jobs = [];
for (const [act, ids] of Object.entries(T)) for (const id of ids) {
  const p = placeById(id); if (!p) { log.miss.push(id); continue; }
  const a = ACTIVITIES.find(x => x.id === act && x.gates) || null; if (!a) continue;
  const aid = act === 'scuba' && !(p.acts || []).includes('scuba') ? 'diving' : act;   /* 문섬처럼 '다이빙'으로 등록된 곳은 그 이름으로(엔진·관문은 같음) */
  jobs.push({ p, a: ACTIVITIES.find(x => x.id === aid) || a, k: `${id}|${aid}` });
}
for (const { p, a, k } of jobs) {
  let own = null, data = null;
  try { own = await gonogo.fetchConditions(p); data = derive(structuredClone(own)); } catch (e) { log.err.push(`${k} 예보 ${e.message}`); }
  // 1) 내일 판정(그 장소 현지 날짜). 이미 적었으면 그대로 둔다(예비 실행이 덮지 않게)
  if (data) {
    const tom = ymd(local(now + DAY, data.offset)), R = rowsOf(tom);
    if (!R[k]) { const lv = levelOn(a, p, data, tom); if (lv != null) { R[k] = [lv]; dirty.add(tom.slice(0, 7)); log.saved++; } }
  }
  // 2) 채점 전인 지난 판정(최근 5일): 실제 값으로 다시 판정
  const today = data ? ymd(local(now, data.offset)) : new Date(now).toISOString().slice(0, 10);
  const pend = [];
  for (let n = 1; n <= 5; n++) { const d = new Date(utc(today) - n * DAY).toISOString().slice(0, 10), r = peek(d)[k]; if (r && r.length === 1) pend.push(d); }
  if (!pend.length) continue;
  const truth = await truthOf(p, own);
  if (!truth) { log.err.push(`${k} 실제 값 없음`); continue; }
  derive(truth);
  for (const d of pend) {
    const lv = levelOn(a, p, truth, d, true);
    if (lv === undefined) { log.wait++; continue; }
    if (lv == null) continue;
    rowsOf(d)[k] = [rowsOf(d)[k][0], lv]; dirty.add(d.slice(0, 7)); log.scored++;
  }
  await sleep(300);
}
for (const m of dirty) write(path.join(DIR, `${m}.json`), month(m));

// ---------- 지난 30일 요약(화면이 읽는 파일) ----------
const end = new Date(now + DAY).toISOString().slice(0, 10), from = new Date(now - KEEP * DAY).toISOString().slice(0, 10);   /* 채점된 날만 센다(동쪽 나라는 UTC 날짜보다 하루 앞) */
const S = { updated: new Date(now).toISOString(), from, to: end, rule: 'hit = 적합·가능 / 주의·비권장 같은 쪽', places: {}, acts: {}, all: [0, 0, 0], go: [0, 0], no: [0, 0] };   /* go = 전날 GO(적합·가능)라고 한 것, no = 주의·비권장이라고 한 것의 [맞음, 전체] (12-26 대표 결정: 나눠 적기) */
const ms = new Set([from.slice(0, 7), end.slice(0, 7)]);
for (const m of ms) for (const [d, row] of Object.entries(month(m).rows)) {
  if (d < from || d > end) continue;
  for (const [k, r] of Object.entries(row)) {
    if (r.length < 2 || r[1] == null) continue;
    const hit = (r[0] <= 1) === (r[1] <= 1) ? 1 : 0, same = r[0] === r[1] ? 1 : 0, act = k.split('|')[1];
    for (const x of [(S.places[k] ||= [0, 0, 0]), (S.acts[act] ||= [0, 0, 0]), S.all]) { x[0] += hit; x[1]++; x[2] += same; }
    { const x = r[0] <= 1 ? S.go : S.no; x[0] += hit; x[1]++; }
  }
}
S.nPlaces = Object.keys(S.places).length;   /* [적중, 채점한 날, 단계까지 같음] */
{ const f = path.join(DIR, 'summary.json'), strip = o => JSON.stringify({ ...o, updated: null });   /* 예비 실행처럼 내용이 같으면 고치지 않는다(빈 커밋 막기) */
  let old = null; try { old = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { /* 없음 */ }
  if (!old || strip(old) !== strip(S)) fs.writeFileSync(f, JSON.stringify(S) + '\n'); }
if (log.miss.length > 3) { console.error('장소를 못 찾음', log.miss.length); process.exitCode = 1; }   // 12-26: 장소 목록이 안 읽혀 32곳 중 2곳만 적히고도 '성공'이던 것
console.log('verify', JSON.stringify({ ...log, all: S.all, nPlaces: S.nPlaces, months: [...dirty] }));

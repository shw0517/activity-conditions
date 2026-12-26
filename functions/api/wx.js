// 날씨 값: GET /api/wx?id=<등록 장소 id>  또는  /api/wx?lat=..&lon=..[&elev=지점 고도 m][&sea=1|0]
//   지점(lat/lon)에는 가까운 등록 장소의 바다(30km 안, 바다 지점만)·대기질(50km 안) 값을 붙인다(sea/index.json, sea-air 작업이 만든다).
//   붙였으면 seaFrom/airFrom = {id, km}. 범위 밖이면 marine/air 없음.
// 한눈 지도: GET /api/wx?field=cloud&box=서,남,동,북&cols=10&rows=8  → 칸마다 '그 지역 오늘 밤 23시' 구름량(%)
//           GET /api/wx?seamap=1  → 등록 바다 장소의 파고·파향 3시간 묶음(sea/map.json 그대로)
//   지점에는 8~16일 경향 ext = {run, t0Ms, dtMs, src, t, w, g, r, c} 도 붙인다(등록 장소 fc 의 ext 와 같은 모양, 자료 없으면 빠짐).
// 응답 모양은 site/js/sources/openmeteo.js 의 날씨 부분과 같다: { times:[UTC ms], offset, source, v:{temp,...}, models, grid, elevation }
// 필요한 설정(Cloudflare Pages): R2 바인딩 GRID(버킷 gonogo-grid), (선택) DATA_GO_KR_KEY(기상청), (선택) DB(D1, 기상청 하루 호출 수 세기)
import { readPoint, offsetFor, SOURCE_NAME, dewFrom, cloudCode, rainCode, snowCode, refeel } from '../_wxlib.js';
import { tzAt, offAt } from '../_tz.js';
import { inKorea, toGrid, baseTime, fetchVilage, parseVilage, packKma, unpackKma, overlayKma } from '../_kma.js';

const KMA_DAILY_SOFT = 5000;      // 공공데이터포털 개발계정 하루 10,000회 중 자동 작업 몫을 남긴다
const LIB = { dewFrom, cloudCode, rainCode, snowCode, refeel };

const out = (data, status = 200, maxAge = 0) => new Response(typeof data === 'string' ? data : JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': maxAge ? `public, max-age=${maxAge}` : 'no-store', 'access-control-allow-origin': '*' },
});

// 같은 작업자(isolate) 안 메모리 보관: latest 는 1분, 목록은 실행마다 바뀌지 않는다
const mem = { latest: null, latestAt: 0, man: new Map() };
const r2store = env => ({
  async json(key) { const o = await env.GRID.get(key); return o ? o.json() : null; },
  async range(key, offset, length) { const o = await env.GRID.get(key, { range: { offset, length } }); return o ? o.arrayBuffer() : null; },
});

async function manifest(store) {
  if (!mem.latest || Date.now() - mem.latestAt > 60e3) { mem.latest = await store.json('grid/latest.json'); mem.latestAt = Date.now(); }
  const run = mem.latest?.run; if (!run) return null;
  const id = `${run}-${mem.latest.made || 0}`;   // 12-25 같은 실행을 다시 만들면(force) 칸 수가 달라져 옛 목록으로는 엉뚱한 자리를 읽음 → 만든 시각까지 같아야 같은 것
  if (!mem.man.has(id)) { const m = await store.json(`grid/${run}/index.json`); if (!m) return null; m.id = id; mem.man.clear(); mem.man.set(id, m); }
  return mem.man.get(id);
}

const cacheApi = () => (typeof caches !== 'undefined' ? caches.default : null);
async function cGet(key) { const c = cacheApi(); if (!c) return null; const r = await c.match(key); return r ? r.text() : null; }
function cPut(ctx, key, body, ttl) {
  const c = cacheApi(); if (!c) return;
  const p = c.put(key, new Response(body, { headers: { 'cache-control': `public, max-age=${ttl}`, 'content-type': 'application/json' } }));
  ctx?.waitUntil ? ctx.waitUntil(p) : p.catch(() => {});
}

async function kmaBudgetOk(env) {
  if (!env.DB) return true;
  try {
    // 12-26: 예전엔 부를 때마다 hits 표를 처음부터 끝까지 세어 D1 하루 읽기 한도(500만 줄)를 넘김 → 한국 날짜마다 한 줄에 더하기만
    if (!mem.kmaT) { await env.DB.prepare('CREATE TABLE IF NOT EXISTS kma_use (day TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)').run(); mem.kmaT = 1; }
    const r = await env.DB.prepare('INSERT INTO kma_use (day, n) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET n = n + 1 RETURNING n').bind(new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10)).first();
    if (r?.n > KMA_DAILY_SOFT) return false;
  } catch { /* 표가 없으면 세지 않고 진행 */ }
  return true;
}

// 12-27: 자동 작업(.github/wx/pre_kr.mjs)이 발표마다 한국 장소 칸을 미리 받아 묶어 둔 것(kma/<발표>.json 차례표 + .bin). 첫 손님이 기상청 답을 3초씩 기다리던 것
async function kmaPre(env, base, nx, ny) {
  const b = base.date + base.time; if (mem.kmaI?.b !== b || (!mem.kmaI.x && Date.now() - mem.kmaI.at > 300e3)) { const o = await env.GRID.get(`kma/${b}.json`); mem.kmaI = { b, x: o ? await o.json().catch(() => null) : null, at: Date.now() }; }
  const c = mem.kmaI.x?.[`${nx}_${ny}`]; if (!c) return null; const o = await env.GRID.get(`kma/${b}.bin`, { range: { offset: c[0], length: c[1] } }); return o ? new TextDecoder().decode(await o.arrayBuffer()) : null;
}
// 같은 격자·같은 발표시각은 캐시 하나로(4시간)
async function kmaFor(env, ctx, origin, lat, lon) {
  if (!env.DATA_GO_KR_KEY || !inKorea(lat, lon)) return null;
  const { nx, ny } = toGrid(lat, lon), base = baseTime();
  const key = `${origin}/__wxcache/kma/${base.date}${base.time}/${nx}/${ny}`;
  const hit = await cGet(key);
  if (hit) return unpackKma(JSON.parse(hit));
  const pre = await kmaPre(env, base, nx, ny).catch(() => null);
  if (pre) { cPut(ctx, key, pre, 4 * 3600); return unpackKma(JSON.parse(pre)); }
  if (!(await kmaBudgetOk(env))) return null;
  const r = await fetchVilage(env.DATA_GO_KR_KEY, base, nx, ny).catch(e => ({ error: String(e) }));
  if (r.error || !r.items?.length) return null;
  const k = parseVilage(r.items);
  cPut(ctx, key, JSON.stringify(packKma(k)), 4 * 3600);
  return k;
}

// 등록 장소 좌표 목록: [[id, lat, lon, 바다 1|0, 대기질 1|0, 시간대 이름]]. 하루 한 번 바뀌므로 작업자 메모리에 10분
const SEA_KM = 30, AIR_KM = 50, TZ_KM = 200;
async function seaIndex(env) {
  if (mem.seaIdx && Date.now() - mem.seaIdxAt < 600e3) return mem.seaIdx;
  const o = await env.GRID.get('sea/index.json');
  mem.seaIdx = o ? await o.json().catch(() => null) : null; mem.seaIdxAt = Date.now();
  return mem.seaIdx;
}
const kmBetween = (a, b, c, d) => {
  const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
};
function nearestPlace(rows, lat, lon, col, maxKm) {
  let best = null;
  for (const p of rows) {
    if (!p[col] || Math.abs(p[1] - lat) > maxKm / 100) continue;   // 위도 1° ≈ 111km: 먼 것은 거리 계산 전에 거른다
    const k = kmBetween(lat, lon, p[1], p[2]);
    if (k <= maxKm && (!best || k < best.km)) best = { id: p[0], km: Math.round(k * 10) / 10 };
  }
  return best;
}
// 전 세계 바다 장소가 든 0.1도 칸 값(.github/wx/sea_world.py 가 하루 한 번). 이틀 넘게 묵은 값은 쓰지 않음(12-26: 옛 등록 장소 30km 밖 바다 5천 곳에 파도 자료가 없던 것)
async function seaCell(env, lat, lon) {
  const o = await env.GRID.get(`sea/g/${Math.round(lat * 10) || 0}_${Math.round(lon * 10) || 0}.json`).catch(() => null), j = o ? await o.json().catch(() => null) : null;
  return j?.marine && Date.now() - j.made < 48 * 3600e3 ? j : null;
}
// 지점에 가까운 등록 장소의 바다·대기질·시간대. isSea 가 아니면 바다 값은 붙이지 않는다(육지에 파도가 붙지 않게).
// 시간대: 지점은 시간대 이름을 모르니 200km 안 등록 장소의 시간대를 빌린다(국경 근처는 틀릴 수 있음, 없으면 경도로 어림).
async function nearSeaAir(env, lat, lon, isSea) {
  const idx = await seaIndex(env).catch(() => null);
  if (!idx?.places?.length) return {};
  const t = nearestPlace(idx.places, lat, lon, 5, TZ_KM), tz = t ? idx.places.find(p => p[0] === t.id)?.[5] || null : null;
  const cell = isSea ? await seaCell(env, lat, lon) : null, m = isSea && !cell ? nearestPlace(idx.places, lat, lon, 3, SEA_KM) : null, a = nearestPlace(idx.places, lat, lon, 4, AIR_KM);
  const ids = [...new Set([m?.id, a?.id].filter(Boolean))];
  const files = Object.fromEntries(await Promise.all(ids.map(async id => {
    const o = await env.GRID.get(`sea/${id}.json`); return [id, o ? await o.json().catch(() => null) : null];
  })));
  const r = tz ? { tz } : {};
  if (cell) { r.marine = cell.marine; r.seaFrom = { id: '', km: cell.marine.cellKm ?? 0 }; }   // km: 장소에서 값을 읽은 바다 칸까지
  else if (m && files[m.id]?.marine) { r.marine = files[m.id].marine; r.seaFrom = m; }
  if (a && files[a.id]?.air) { r.air = files[a.id].air; r.airFrom = a; }
  if (r.marine || r.air) r.seaMade = cell?.made ?? files[(m || a).id]?.made ?? idx.made;
  return r;
}

// 8~16일 경향(전 지구 0.5° 격자): ext.py 가 만들고 upload.py 가 grid/<run>/ext.bin·ext.json 으로 올린다.
// 지점 하나 = 범위 읽기 1번(칸 기록 = int16 [t k칸, w, g, r, c]). 모양은 등록 장소 fc/<id>.json 의 ext 와 같다(places.mjs extOf).
// 설명 파일이 없으면(옛 실행·ext 실패) null → 지점 응답에 ext 를 붙이지 않는다. 없을 때는 10분마다 다시 확인.
async function extMeta(env, run) {
  const c = mem.ext;
  if (c && c.run === run && (c.meta || Date.now() - c.at < 600e3)) return c.meta;
  const o = await env.GRID.get(`grid/${run}/ext.json`);
  const meta = o ? await o.json().catch(() => null) : null;
  mem.ext = { run, meta: meta?.rec && meta?.vars ? meta : null, at: Date.now() };
  return mem.ext.meta;
}
async function extPoint(env, run, m, lat, lon) {
  const i = Math.round((lat - m.lat0) / m.dlat), j = ((Math.round((lon - m.lon0) / m.dlon) % m.nlon) + m.nlon) % m.nlon;
  if (i < 0 || i >= m.nlat) return null;
  const o = await env.GRID.get(`grid/${run}/ext.bin`, { range: { offset: (i * m.nlon + j) * m.rec, length: m.rec } });
  if (!o) return null;
  const buf = await o.arrayBuffer();
  if (buf.byteLength < m.rec) return null;
  const dv = new DataView(buf), K = m.k, r = { run: m.run, t0Ms: m.t0Ms, dtMs: m.dtMs, src: m.src };
  let any = false;
  m.vars.forEach((v, vi) => {
    const a = new Array(K);
    for (let k = 0; k < K; k++) { const x = dv.getInt16((vi * K + k) * 2, true); a[k] = x === m.missing ? null : (any = true, x); }
    r[v] = a;
  });
  return any ? r : null;
}

// 한눈 지도 구름: 칸 가운데에서 가장 가까운 고운 격자점 하나의 총운량(tcc)을 '그 지역 오늘 23시'에 맞춰 두 칸 사이 직선 보간.
// 칸 하나 = R2 범위 읽기 1회(4바이트). 같은 화면·같은 시각은 캐시 1시간.
async function cloudField(store, man, box, cols, rows) {
  const G = man.fine, NT = man.nt, M = man.missing, vi = G.vars.findIndex(v => v[0] === 'tcc');
  if (vi < 0) return null;
  const scale = G.vars[vi][1], [w, s0, e, n0] = box;
  const s = Math.max(-70, s0), n = Math.min(70, n0), dx = (e - w) / cols, dy = (n - s) / rows, now = Date.now();
  const tiles = new Set(G.tiles), out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const lat = n - dy * (r + 0.5), lon = ((w + dx * (c + 0.5) + 540) % 360) - 180;
    out.push((async () => {
      const ti = Math.floor((lat - G.lat0) / G.deg), tj = Math.floor((lon + 180) / G.deg), tkey = `${ti}_${tj}`;
      if (!tiles.has(tkey)) return null;
      const ri = Math.max(0, Math.min(G.n - 1, Math.round((lat - (G.lat0 + ti * G.deg)) / G.res)));
      const ci = Math.max(0, Math.min(G.n - 1, Math.round((lon - (-180 + tj * G.deg)) / G.res)));
      const off = offsetFor(inKorea(lat, lon) ? 'Asia/Seoul' : null, lon, now) * 1000, L = new Date(now + off);
      const at = Date.UTC(L.getUTCFullYear(), L.getUTCMonth(), L.getUTCDate(), 23) - off;
      const x = (at - man.t0Ms) / man.dtMs, k = Math.max(0, Math.min(NT - 2, Math.floor(x))), f = Math.max(0, Math.min(1, x - k));
      const buf = await store.range(`grid/${man.run}/f/${tkey}.bin`, (ri * G.n + ci) * G.rec + (2 + vi * NT + k) * 2, 4);
      if (!buf) return null;
      const dv = new DataView(buf), a = dv.getInt16(0, true), b = dv.getInt16(2, true);
      const v = a === M ? (b === M ? null : b) : b === M ? a : a + (b - a) * f;
      return v == null ? null : Math.max(0, Math.min(100, Math.round(v * scale)));
    })());
  }
  return { cols, rows, vals: await Promise.all(out) };
}

export async function onRequestGet({ request, env, waitUntil }) {
  const ctx = { waitUntil };
  if (!env.GRID) return out({ error: 'GRID(R2) 바인딩이 없습니다' }, 503);
  const url = new URL(request.url), q = url.searchParams, store = r2store(env);

  // 12-27 여러 곳을 한 번에: m=위도,경도,높이,바다;…(8곳까지) → [답, 답, …]. 목록 화면이 장소마다 따로 불러 요청 수가 많던 것. 못 준 곳은 {error, status}
  if (q.get('m')) {
    const L = q.get('m').split(';').slice(0, 8).map(t => t.split(','));
    const B = await Promise.all(L.map(async ([a, o, e, s]) => { try { const r = await onRequestGet({ request: new Request(`${url.origin}/api/wx?lat=${encodeURIComponent(a)}&lon=${encodeURIComponent(o)}${e ? `&elev=${encodeURIComponent(e)}` : ''}${s ? `&sea=${encodeURIComponent(s)}` : ''}`), env, waitUntil }), t = await r.text(); return r.ok ? [1, t] : [0, `{"error":${JSON.stringify(JSON.parse(t).error || '')},"status":${r.status}}`]; } catch { return [0, '{"error":"server","status":500}']; } }));
    return out(`[${B.map(b => b[1]).join(',')}]`, 200, B.every(b => b[0]) ? 1800 : 0);
  }

  // 한눈 지도 '파도': 등록 바다 장소 묶음(하루 한 번 바뀐다)
  if (q.get('seamap')) {
    const key = `${url.origin}/__wxcache/seamap`;
    const hit = await cGet(key);
    if (hit) return out(hit, 200, 1800);
    const o = await env.GRID.get('sea/map.json');
    if (!o) return out({ error: '자료 준비 중' }, 503);
    const body = await o.text();
    cPut(ctx, key, body, 1800);
    return out(body, 200, 1800);
  }
  // 한눈 지도 '오늘 밤 구름': 화면을 cols x rows 칸으로 나눈 값
  if (q.get('field') === 'cloud') {
    const box = (q.get('box') || '').split(',').map(Number), cols = Math.round(Number(q.get('cols')) || 10), rows = Math.round(Number(q.get('rows')) || 8);
    if (box.length !== 4 || !box.every(isFinite) || box[2] <= box[0] || box[3] <= box[1] || box[2] - box[0] > 400 || cols < 1 || rows < 1 || cols * rows > 120) return out({ error: 'box' }, 400);
    const man = await manifest(store);
    if (!man) return out({ error: '자료 준비 중' }, 503);
    const key = `${url.origin}/__wxcache/cloud/${man.id}/${Math.floor(Date.now() / 3600e3)}/${box.map(x => x.toFixed(2)).join(',')}/${cols}x${rows}`;
    const hit = await cGet(key);
    if (hit) return out(hit, 200, 1800);
    const f = await cloudField(store, man, box, cols, rows);
    if (!f) return out({ error: '자료 준비 중' }, 503);
    const body = JSON.stringify({ kind: 'cloud', run: man.run, ...f });
    cPut(ctx, key, body, 3600);
    return out(body, 200, 1800);
  }

  // 등록 장소: 자동 작업이 만든 파일 그대로
  const id = q.get('id');
  if (id) {
    if (!/^[a-z0-9-]{1,80}$/.test(id)) return out({ error: 'id' }, 400);
    const [o, sea] = await Promise.all([env.GRID.get(`fc/${id}.json`), env.GRID.get(`sea/${id}.json`)]);
    if (!o) return out({ error: 'not found' }, 404);
    if (!sea) return out(await o.text(), 200, 900);
    // 하루 한 번 만든 바다(Copernicus Marine)·대기질(CAMS) 값을 붙여 준다(sea-air 작업)
    const body = await o.json(), s = await sea.json().catch(() => null);
    if (s) { body.marine = s.marine || null; body.air = s.air || null; body.seaMade = s.made; }
    return out(JSON.stringify(body), 200, 900);
  }

  const lat = Number(q.get('lat')), lon = Number(q.get('lon'));
  if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return out({ error: 'lat/lon' }, 400);
  const e = q.get('elev'), elev = e == null || e === '' ? null : Number(e);
  const sea = q.get('sea'), land = sea === '1' ? false : sea === '0' ? true : (elev != null && isFinite(elev) ? elev > 0 : undefined);
  const la = Math.round(lat * 1000) / 1000, lo = Math.round(lon * 1000) / 1000;
  const man = await manifest(store);
  if (!man) return out({ error: '자료 준비 중' }, 503);
  const kr = inKorea(la, lo), base = kr ? baseTime() : null;
  const em = await extMeta(env, man.run).catch(() => null);
  const ckey = `${url.origin}/__wxcache/pt3/${man.id}/${em?.run || '-'}/${base ? base.date + base.time : '-'}/${la}/${lo}/${elev != null && isFinite(elev) ? Math.round(elev / 10) * 10 : '-'}/${land ?? '-'}`;
  const hit = await cGet(ckey);
  if (hit) return out(hit, 200, 1800);

  const [s, ext] = await Promise.all([
    readPoint(store, man, la, lo, { elev: elev != null && isFinite(elev) ? elev : null, land }),
    em ? extPoint(env, man.run, em, la, lo).catch(() => null) : null,
  ]);
  if (!s) return out({ error: 'outside', note: '이 지점은 아직 자료 범위 밖입니다' }, 404);
  /* 12-25 점검 17번: 8일째부터 쓰는 자료에도 앞 7일과 같은 높이 보정(100m에 0.65도). 산속 마을에서 하루 만에 7도 떨어져 보이던 것 */
  if (ext?.t && Math.abs(s.dz || 0) >= 50) ext.t = ext.t.map(x => (x == null ? null : Math.round(x + s.dz * 0.065)));
  if (kr) {
    const k = await kmaFor(env, ctx, url.origin, la, lo).catch(() => null);
    if (k) overlayKma(s, k, LIB);
  }
  // 바다 지점이면 가까운 등록 바다 장소, 어디든 가까운 등록 장소 대기질(없으면 빠진 채로)
  const { tz: tzNear, ...near } = await nearSeaAir(env, la, lo, s.grid?.land === false).catch(() => ({}));
  const tz = kr ? 'Asia/Seoul' : tzAt(la, lo) || tzNear || null;   // 12-26: 장소 좌표로 만든 시간대 표 먼저(옛 등록 장소에서 먼 곳은 경도로 어림해 파리 1시간, 델리 30분이 틀렸음)
  const body = JSON.stringify({
    times: s.times, offset: offAt(tz) ?? offsetFor(tz, lo), timezone: tz, source: SOURCE_NAME + (s.kma ? '·기상청' : ''),
    v: s.v, models: s.models, grid: s.grid, elevation: s.elevation, run: s.run, kma: s.kma || null, made: Date.now(), ...near,
    ...(ext ? { ext } : {}),
  });
  cPut(ctx, ckey, body, 1800);
  return out(body, 200, 1800);
}

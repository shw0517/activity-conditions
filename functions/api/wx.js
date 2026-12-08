// 날씨 값: GET /api/wx?id=<등록 장소 id>  또는  /api/wx?lat=..&lon=..[&elev=지점 고도 m][&sea=1|0]
// 응답 모양은 site/js/sources/openmeteo.js 의 날씨 부분과 같다: { times:[UTC ms], offset, source, v:{temp,...}, models, grid, elevation }
// 필요한 설정(Cloudflare Pages): R2 바인딩 GRID(버킷 gonogo-grid), (선택) DATA_GO_KR_KEY(기상청), (선택) DB(D1, 기상청 하루 호출 수 세기)
import { readPoint, offsetFor, SOURCE_NAME, dewFrom, cloudCode, rainCode, snowCode, refeel } from '../_wxlib.js';
import { inKorea, toGrid, baseTime, fetchVilage, parseVilage, packKma, unpackKma, overlayKma } from '../_kma.js';

const KMA_DAILY_SOFT = 8000;      // 공공데이터포털 개발계정 하루 10,000회 중 자동 작업 몫을 남긴다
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
  if (!mem.man.has(run)) { const m = await store.json(`grid/${run}/index.json`); if (!m) return null; mem.man.clear(); mem.man.set(run, m); }
  return mem.man.get(run);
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
    const { c } = await env.DB.prepare("SELECT COUNT(*) c FROM hits WHERE kind='kma' AND ts>?").bind(Date.now() - 864e5).first();
    if (c >= KMA_DAILY_SOFT) return false;
    await env.DB.prepare("INSERT INTO hits (iph, kind, ts) VALUES ('kma','kma',?)").bind(Date.now()).run();
  } catch { /* 표가 없으면 세지 않고 진행 */ }
  return true;
}

// 같은 격자·같은 발표시각은 캐시 하나로(4시간)
async function kmaFor(env, ctx, origin, lat, lon) {
  if (!env.DATA_GO_KR_KEY || !inKorea(lat, lon)) return null;
  const { nx, ny } = toGrid(lat, lon), base = baseTime();
  const key = `${origin}/__wxcache/kma/${base.date}${base.time}/${nx}/${ny}`;
  const hit = await cGet(key);
  if (hit) return unpackKma(JSON.parse(hit));
  if (!(await kmaBudgetOk(env))) return null;
  const r = await fetchVilage(env.DATA_GO_KR_KEY, base, nx, ny).catch(e => ({ error: String(e) }));
  if (r.error || !r.items?.length) return null;
  const k = parseVilage(r.items);
  cPut(ctx, key, JSON.stringify(packKma(k)), 4 * 3600);
  return k;
}

export async function onRequestGet({ request, env, waitUntil }) {
  const ctx = { waitUntil };
  if (!env.GRID) return out({ error: 'GRID(R2) 바인딩이 없습니다' }, 503);
  const url = new URL(request.url), q = url.searchParams, store = r2store(env);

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
  const ckey = `${url.origin}/__wxcache/pt/${man.run}/${base ? base.date + base.time : '-'}/${la}/${lo}/${elev != null && isFinite(elev) ? Math.round(elev / 10) * 10 : '-'}/${land ?? '-'}`;
  const hit = await cGet(ckey);
  if (hit) return out(hit, 200, 1800);

  const s = await readPoint(store, man, la, lo, { elev: elev != null && isFinite(elev) ? elev : null, land });
  if (!s) return out({ error: 'outside', note: '이 지점은 아직 자료 범위 밖입니다' }, 404);
  if (kr) {
    const k = await kmaFor(env, ctx, url.origin, la, lo).catch(() => null);
    if (k) overlayKma(s, k, LIB);
  }
  const body = JSON.stringify({
    times: s.times, offset: offsetFor(kr ? 'Asia/Seoul' : null, lo), timezone: kr ? 'Asia/Seoul' : null, source: SOURCE_NAME + (s.kma ? '·기상청' : ''),
    v: s.v, models: s.models, grid: s.grid, elevation: s.elevation, run: s.run, kma: s.kma || null, made: Date.now(),
  });
  cPut(ctx, ckey, body, 1800);
  return out(body, 200, 1800);
}

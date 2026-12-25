// 등록 장소마다 fc/<id>.json 만들기. 사이트 함수와 같은 코드(functions/_wxlib.js, _kma.js)로 조각을 읽는다.
// 사용: node places.mjs   (WX_OUT 에 build.py 결과가 있어야 함)
// 환경: DATA_GO_KR_KEY(있으면 한국 장소에 기상청 단기예보를 덮음), WX_KMA_MAX(한 번 실행의 기상청 호출 상한, 기본 400)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(HERE, '..', '..');
const OUT = process.env.WX_OUT || path.join(HERE, '_out');
const lib = await import(pathToFileURL(path.join(SITE, 'functions/_wxlib.js')).href);
const kma = await import(pathToFileURL(path.join(SITE, 'functions/_kma.js')).href);

export function localStore(root) {
  const fds = new Map();
  return {
    json(key) { const p = path.join(root, key); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null; },
    range(key, offset, length) {
      const p = path.join(root, key); if (!fs.existsSync(p)) return null;
      let fd = fds.get(p); if (fd == null) { fd = fs.openSync(p, 'r'); fds.set(p, fd); }
      const b = Buffer.alloc(length); fs.readSync(fd, b, 0, length, offset);
      return b.buffer.slice(b.byteOffset, b.byteOffset + length);
    },
  };
}

async function main() {
  const t0 = Date.now();
  const store = localStore(OUT);
  const latest = fs.readdirSync(path.join(OUT, 'grid')).filter(x => /^\d{10}$/.test(x)).sort().pop();
  const man = store.json(`grid/${latest}/index.json`);
  const places = JSON.parse(fs.readFileSync(path.join(OUT, 'places.json'), 'utf8'));
  const KEY = process.env.DATA_GO_KR_KEY || '';
  const KMAX = Number(process.env.WX_KMA_MAX || 400);
  const LIB = { dewFrom: lib.dewFrom, cloudCode: lib.cloudCode, rainCode: lib.rainCode, snowCode: lib.snowCode, refeel: lib.refeel };
  const kmaCache = new Map(); let kmaCalls = 0, kmaErr = 0, kmaFirstErr = null;
  const base = kma.baseTime();
  async function kmaGet(lat, lon) {
    const { nx, ny } = kma.toGrid(lat, lon), k = `${nx},${ny}`;
    if (kmaCache.has(k)) return kmaCache.get(k);
    if (kmaCalls >= KMAX) return null;
    kmaCalls++;
    const p = (async () => {
      for (let tryN = 0; tryN < 3; tryN++) {
        const r = await kma.fetchVilage(KEY, base, nx, ny).catch(e => ({ error: String(e) }));
        if (r.items?.length) return kma.parseVilage(r.items);
        if (tryN === 2) { kmaErr++; kmaFirstErr ||= r.error; }
        await new Promise(ok => setTimeout(ok, 1500 * (tryN + 1)));
      }
      return null;
    })();
    kmaCache.set(k, p); return p;
  }
  fs.mkdirSync(path.join(OUT, 'fc'), { recursive: true });
  // 8~16일 경향(ext.py 결과, 없으면 빼고)
  let EXT = null; try { EXT = JSON.parse(fs.readFileSync(path.join(OUT, 'ext.json'), 'utf8')); } catch { /* 없음 */ }
  const liftExt = (e, dz) => (e?.t && Math.abs(dz || 0) >= 50 ? { ...e, t: e.t.map(x => (x == null ? null : Math.round(x + dz * 0.065))) } : e);   // 앞 7일과 같은 높이 보정(12-25 점검 17번)
  const extOf = id => (EXT?.p?.[id] ? { run: EXT.run, t0Ms: EXT.t0Ms, dtMs: EXT.dtMs, src: EXT.src, ...EXT.p[id] } : null);
  let n = 0, miss = [], withKma = 0, bytes = 0;
  // 기상청은 동시 4개까지만(서버 예의)
  const queue = places.slice(); const work = async () => {
    for (let p; (p = queue.shift());) {
      // 바다 장소(다이빙 등)는 바다 칸 바람·기온을 쓴다. WX_SEA_MASK=0 이면 육지·바다 구분 없이 둘레 4점(비교 시험용)
      const land = p.sea === true ? false : (p.elev != null ? p.elev > 0 : undefined);
      const s = await lib.readPoint(store, man, p.lat, p.lon, { elev: p.elev ?? null, land, mask: process.env.WX_SEA_MASK !== '0' });
      if (!s) { miss.push(p.id); continue; }
      if (KEY && kma.inKorea(p.lat, p.lon)) {
        const k = await kmaGet(p.lat, p.lon);
        if (k) { kma.overlayKma(s, k, LIB); withKma++; }
      }
      const body = JSON.stringify({
        times: s.times, offset: lib.offsetFor(p.tz || (kma.inKorea(p.lat, p.lon) ? 'Asia/Seoul' : null), p.lon), timezone: p.tz || (kma.inKorea(p.lat, p.lon) ? 'Asia/Seoul' : null),
        source: lib.SOURCE_NAME + (s.kma ? '·기상청' : ''), v: s.v, models: s.models, grid: s.grid, elevation: s.elevation,
        run: s.run, kma: s.kma || null, made: Date.now(), id: p.id, ext: liftExt(extOf(p.id), s.dz),
      });
      fs.writeFileSync(path.join(OUT, 'fc', `${p.id}.json`), body); bytes += body.length; n++;
    }
  };
  await Promise.all(Array.from({ length: 4 }, work));
  const rep = { run: man.run, places: places.length, written: n, outside: miss, kma: { calls: kmaCalls, errors: kmaErr, firstError: kmaFirstErr, withKma, base: `${base.date}${base.time}` }, mb: +(bytes / 1e6).toFixed(1), sec: Math.round((Date.now() - t0) / 1000) };
  fs.writeFileSync(path.join(OUT, 'places_report.json'), JSON.stringify(rep));
  console.log('places', JSON.stringify(rep));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();

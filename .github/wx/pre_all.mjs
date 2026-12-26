// 4만 곳 미리 판정(12-23 대표 '전부 보고 싶다'): 세계 장소 전부(data/nh/idx.json 순서)를 앞으로 며칠 날짜마다 사이트와 같은 코드(world_judge.js)로 판정.
// 결과 WX_OUT/pre/all.json = { made, n, h(목록 지문), days, d:{날짜: '한 글자씩 n개'} }  글자: g GO · h 주의 · x NO-GO · i 실내 · s 시즌 밖 · - 모름
// 화면은 곳 수·고르기·순서에 쓰고, 눈에 보이는 카드는 그 자리에서 다시 정확히 판정한다(여기선 가까운 곳끼리 예보 한 번: CELL 도).
// 예보 읽기: WX_LOCAL=1 이면 방금 만든 조각(WX_OUT, 사이트 함수 functions/api/wx.js 를 파일로 돌림), 아니면 사이트 API(WX_HOST).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { AsyncLocalStorage } from 'node:async_hooks';
import { fileURLToPath, pathToFileURL } from 'node:url';
const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), HOST = process.env.WX_HOST || 'https://getgonogo.com';
const OUT = process.env.WX_OUT || path.join(SITE, '.github/wx/_out'), CELL = Number(process.env.PRE_CELL || 0.1), ND = Number(process.env.PRE_DAYS || 8), LOCAL = process.env.WX_LOCAL === '1', CON = Number(process.env.PRE_CON || (LOCAL ? 16 : 8));
globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.dispatchEvent = () => true;
globalThis.CustomEvent ||= class { constructor(t, o) { this.type = t; this.detail = o?.detail; } };
vm.runInThisContext(fs.readFileSync(path.join(SITE, 'vendor/astronomy.browser.min.js'), 'utf8'));
// '오늘' 판정은 남은 시간만 보고 내므로 시간이 지나면 바뀐다(12-24: 저녁에 지역 화면 13곳, 비교 화면 17곳) → 앞으로 NH 시간을 시간마다 하나씩 미리 판정(pre/h/all-<시각%48>.json). 판정 코드의 Date.now 만 그 시각으로 돌린다.
const NH = Number(process.env.PRE_HOURS || 14), AT = new AsyncLocalStorage(), now0 = Date.now.bind(Date); Date.now = () => AT.getStore() ?? now0();
const H0 = Math.floor(now0() / 36e5), HS = Array.from({ length: NH }, (_, k) => k), nowAt = k => (k ? (H0 + k) * 36e5 + 1000 : now0());
const real = globalThis.fetch; let api = 0, bad = 0, wxFn = null;
const files = new Map(), rd = p => { if (!files.has(p)) files.set(p, fs.existsSync(p) ? fs.readFileSync(p) : null); return files.get(p); };
if (LOCAL && !fs.existsSync(path.join(OUT, 'grid/latest.json'))) { const run = fs.readdirSync(path.join(OUT, 'grid')).filter(x => /^\d{10}$/.test(x)).sort().pop(); if (!run) throw new Error('방금 만든 격자가 없음'); fs.writeFileSync(path.join(OUT, 'grid/latest.json'), JSON.stringify({ run })); }
if (LOCAL) wxFn = (await import(pathToFileURL(path.join(SITE, 'functions/api/wx.js')).href)).onRequestGet;
const obj = b => ({ json: async () => JSON.parse(b.toString('utf8')), text: async () => b.toString('utf8'), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) });
const GRID = { async get(k, o) { const p = path.join(OUT, k), r = o?.range; if (r) { if (!fs.existsSync(p)) return null; const f = await fs.promises.open(p), b = Buffer.alloc(r.length); const { bytesRead } = await f.read(b, 0, r.length, r.offset); await f.close(); return obj(b.subarray(0, bytesRead)); } const b = rd(p); return b ? obj(b) : null; } };
globalThis.fetch = async (u, o) => {
  u = String(u);
  if (u.startsWith('/data/')) { const b = rd(path.join(SITE, decodeURIComponent(u.split('?')[0]))); return b ? new Response(b) : new Response('', { status: 404 }); }
  if (u.startsWith('/api/wx')) {
    api++; if (LOCAL) return wxFn({ request: new Request('https://local' + u), env: { GRID }, waitUntil() {} });
    for (let k = 0; ; k++) { try { const r = await real(HOST + u, { headers: { 'user-agent': 'gonogo-pre/2' } }); if (r.ok || k >= 2) { if (!r.ok) bad++; return r; } } catch (e) { if (k >= 2) { bad++; throw e; } } await new Promise(z => setTimeout(z, 1500 * (k + 1))); }
  }
  if (u.startsWith('/')) return new Response('', { status: 404 });
  return real(u, o);
};
const { judgePlace, dropFc } = await import(pathToFileURL(path.join(SITE, 'js/ui/world_judge.js')).href);
const X = JSON.parse(rd(path.join(SITE, 'data/nh/idx.json'))), N = X.r.length, h = crypto.createHash('sha1').update(X.r.map(r => r[0]).join('')).digest('hex').slice(0, 10);
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const days = process.env.PRE_ONLY ? process.env.PRE_ONLY.split(',') : Array.from({ length: ND }, (_, k) => { const d = new Date(); d.setDate(d.getDate() + k); return ymd(d); });
const res = Object.fromEntries(days.map(d => [d, new Array(N).fill('-')])), snap = v => +(Math.round(v / CELL) * CELL).toFixed(3);
// 가까운 곳끼리 묶어 차례로(예보 기억칸이 끝없이 커지지 않게 묶음이 끝나면 잊는 건 판정 코드 몫이라, 순서만 모아 둔다)
const cells = new Map(); X.r.forEach((r, i) => { if (r[4] == null) return; const k = snap(r[4]) + ',' + snap(r[5]); (cells.get(k) || cells.set(k, []).get(k)).push(i); });
const CODE = v => (v.shut ? 'c' : v.season ? 's' : v.kind === 'indoor' ? 'i' : { 적기: 'g', 가능: 'g', 주의: 'h', 불가: 'x' }[v.level] || '-');
const hres = HS.slice(1).map(() => days.slice(0, 2).map(() => new Map()));   // [시각-1][0·1번째 날] = Map(번호 → 글자) 달라진 것만
async function hourly(p, i) {   // 하루가 시작돼 남은 시간이 줄어드는 날(오늘·내일)만 시각마다 다시
  const z = p.lon / 15;
  for (let q = 0; q < Math.min(2, days.length); q++) {
    const b = res[days[q]][i]; if ('sci-'.includes(b)) continue; const st = Date.parse(days[q] + 'T00:00Z') - z * 36e5; let end = null;
    for (const k of HS.slice(1)) {
      const t = nowAt(k); if (t < st - 2 * 36e5) continue;   // 그 땅에서 아직 그날이 시작되지 않음(시차 어림 여유 2시간)
      let c = end; if (c == null) { try { c = await AT.run(t, async () => CODE(await judgePlace(p, days[q], p.zid))); } catch { c = b; } if (t > st + 27 * 36e5) end = c; }   // 다 지나간 날은 더 안 바뀜
      if (c !== b && c !== '-') hres[k - 1][q].set(i, c);
    }
  }
}
// 첫 화면 창문 39곳: 판정 결과를 통째로(이유·숫자까지) → pre/win.json → /api/pre?win=1. 화면은 예보를 안 기다리고 바로 그림
const W = JSON.parse(rd(path.join(SITE, 'data/nh/win.json'))), wd = Object.fromEntries(days.map(d => [d, {}])), wh = HS.slice(1).map(() => ({}));
const winAt = async (id, w, d, o) => { try { const r = await judgePlace({ id, ...w, zn: w.c }, d, w.zid); if (r && !r.shut && (r.season || !r.nodata) && (r.level || r.season || r.kind === 'indoor')) (o[d] ||= {})[id] = { season: r.season, kind: r.kind === 'indoor' ? 'indoor' : undefined, level: r.level, text: r.text, say: r.say, why: r.why, facts: r.facts, clim: r.clim, split: r.split }; } catch { /* 화면이 그 자리에서 판정 */ } };
await Promise.all(Object.entries(W.win).map(async ([id, w]) => { for (const d of days) await winAt(id, w, d, wd); for (const k of HS.slice(1)) for (const d of days.slice(0, 2)) await AT.run(nowAt(k), () => winAt(id, w, d, wh[k - 1])); }));
fs.mkdirSync(path.join(OUT, 'pre', 'h'), { recursive: true }); HS.forEach(k => fs.writeFileSync(path.join(OUT, 'pre', 'h', `win-${(H0 + k) % 48}.json`), JSON.stringify({ made: now0(), hour: H0 + k, d: k ? { ...wd, ...wh[k - 1] } : wd }))); fs.writeFileSync(path.join(OUT, 'pre', 'win.json'), JSON.stringify({ made: Date.now(), d: wd })); console.log('창문', Object.values(wd).map(o => Object.keys(o).length).join(' '));
if (process.env.PRE_WIN) process.exit(0);
// 둘러보기 묶음에 고른 곳(ex.json)은 제자리 좌표로 판정: 묶음 카드의 GO 수와 안쪽 목록이 같게(12-24)
const FE = new Set(Object.values(JSON.parse(rd(path.join(SITE, 'data/nh/ex.json')) || '{"g":{}}').g).flatMap(g => g.L.map(x => x[0])));
const t0 = Date.now(), Q = process.env.PRE_LIMIT ? [...cells].slice(0, +process.env.PRE_LIMIT) : [...cells]; let done = 0;
await Promise.all(Array.from({ length: CON }, async () => {
  for (;;) {
    const c = Q.pop(); if (!c) return; const [la, lo] = c[0].split(',').map(Number);
    for (const i of c[1]) { const r = X.r[i], m = r[6] & 4095, a = X.a[r[3]]; if (r[6] & 4096) { for (const d of days) res[d][i] = 'i'; continue; } const p = { _one: 1, id: r[0], n: r[1], a, lat: LOCAL || FE.has(r[0]) ? r[4] : la, lon: LOCAL || FE.has(r[0]) ? r[5] : lo, zid: X.z[r[2]][0], m: m ? Array.from({ length: 12 }, (_, k) => k + 1).filter(k => m & (1 << (k - 1))) : [], wa: '', in1: 0,   /* 실내는 위에서 끝남: 표에 적힌 값 하나로만 가름(12-26) */ cx: X.cx?.[i] };
      for (const d of days) { try { res[d][i] = CODE(await judgePlace(p, d, p.zid)); } catch { bad++; } } if (NH > 1) await hourly(p, i); }
    if (++done % 200 === 0) dropFc();
    if (done % 1000 === 0) console.log(done, '/', cells.size, '묶음', api, '번 받음 실패', bad, Math.round((Date.now() - t0) / 1000) + '초');
  }
}));
const out = { made: Date.now(), n: N, h, days, d: Object.fromEntries(days.map(d => [d, res[d].join('')])) };
fs.mkdirSync(path.join(OUT, 'pre'), { recursive: true }); const f = path.join(OUT, 'pre', 'all.json'); fs.writeFileSync(f, JSON.stringify(out));
HS.forEach(k => { const o = { ...out, hour: H0 + k, d: { ...out.d } }; if (k) days.slice(0, 2).forEach((d, q) => { const m = hres[k - 1][q]; if (m.size) { const a = [...o.d[d]]; m.forEach((c, i) => { a[i] = c; }); o.d[d] = a.join(''); } }); fs.writeFileSync(path.join(OUT, 'pre', 'h', `all-${(H0 + k) % 48}.json`), JSON.stringify(o)); });
console.log('시각마다 달라진 곳', hres.map(x => x.map(m => m.size).join('/')).join(' '));
const cnt = s => { const o = {}; for (const ch of s) o[ch] = (o[ch] || 0) + 1; return o; };
console.log('저장', Math.round(fs.statSync(f).size / 1024) + 'KB', days[0], cnt(out.d[days[0]]), '예보', api, '실패', bad, Math.round((Date.now() - t0) / 1000) + '초');
if ((cnt(out.d[days[0]])['-'] || 0) > N * .5) process.exit(1);

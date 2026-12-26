// 한국 장소만 다시 판정해 미리 해 둔 판정(pre/all, pre/win, pre/h/*)에 덮어쓰기(12-26).
// 까닭: pre_all.mjs 는 유럽 예보 조각만 읽는데 장소 화면은 한국에 기상청 단기예보(3시간마다)를 덮어 쓴다 → 한국 목록 100곳 중 16곳이 장소 화면과 달랐음.
// 그래서 사이트와 똑같은 /api/wx(기상청 포함)로, 기상청 발표가 바뀔 때마다 한 번 돈다. 목록이 새로 올라간 뒤(X.ch: 종류·위치·실내가 바뀐 곳)도 같이 다시 판정.
// 순서: pre_kr_io.py get → 이 파일 → pre_kr_io.py put.  결과 WX_OUT/prekr/*.json (바뀐 파일만), 할 일이 없으면 아무것도 안 만듦
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { AsyncLocalStorage } from 'node:async_hooks';
import { fileURLToPath, pathToFileURL } from 'node:url';
const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), HOST = process.env.WX_HOST || 'https://getgonogo.com', CON = Number(process.env.PRE_CON || 6);
const DIR = path.join(process.env.WX_OUT || path.join(SITE, '.github/wx/_out'), 'prekr'), IN = path.join(DIR, 'in'), PUT = path.join(DIR, 'out');
globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.dispatchEvent = () => true;
globalThis.CustomEvent ||= class { constructor(t, o) { this.type = t; this.detail = o?.detail; } };
vm.runInThisContext(fs.readFileSync(path.join(SITE, 'vendor/astronomy.browser.min.js'), 'utf8'));
const AT = new AsyncLocalStorage(), now0 = Date.now.bind(Date); Date.now = () => AT.getStore() ?? now0();
const real = globalThis.fetch; let api = 0, bad = 0, wxFn = null, grid = null; const KM = new Map();
// 12-27: 사이트 함수(하루 10만 번 한도)를 부르지 않고 같은 코드(functions/api/wx.js)를 여기서 직접 돌림. 저장소(R2)는 읽기만. 기상청 값은 KM 에 모아 kma/<발표>.json·.bin 으로 올려 손님 화면이 씀. 열쇠가 없거나 저장소가 안 되면 예전처럼 사이트에 물음
const rd = p => (fs.existsSync(p) ? fs.readFileSync(p) : null), J = p => { const b = rd(p); return b ? JSON.parse(b) : null; };
globalThis.fetch = async (u, o) => {
  u = String(u);
  if (u.startsWith('/data/')) { const b = rd(path.join(SITE, decodeURIComponent(u.split('?')[0]))); return b ? new Response(b) : new Response('', { status: 404 }); }
  if (wxFn && u.startsWith('/api/wx')) { api++; const w = []; const r = await wxFn({ request: new Request('https://local' + u), env: { GRID: grid, DATA_GO_KR_KEY: EV.DATA_GO_KR_KEY }, waitUntil: p => w.push(p) }); await Promise.all(w); if (!r.ok && r.status !== 404) bad++; return r; }
  if (u.startsWith('/api/wx')) for (let k = 0; ; k++) { api++; try { const r = await real(HOST + u, { headers: { 'user-agent': 'gonogo-pre/2' }, signal: AbortSignal.timeout(20000) }); if (r.ok || k >= 2) { if (!r.ok) bad++; return r; } } catch (e) { if (k >= 2) { bad++; throw e; } } await new Promise(z => setTimeout(z, 1500 * (k + 1))); }
  if (u.startsWith('/')) return new Response('', { status: 404 });
  return real(u, o);
};
const EV = process.env; if (EV.R2_ACCESS_KEY_ID && EV.DATA_GO_KR_KEY && EV.PRE_HTTP !== '1') try {
  const { r2grid } = await import('./r2get.mjs'), g = r2grid({ account: EV.R2_ACCOUNT_ID, id: EV.R2_ACCESS_KEY_ID, key: EV.R2_SECRET_ACCESS_KEY, bucket: EV.R2_BUCKET || 'gonogo-grid', fetchFn: real });
  if (!(await (await g.get('grid/latest.json'))?.json())?.run) throw new Error('격자 가리킴이 없음');
  globalThis.caches = { default: { match: async k => (KM.has(String(k)) ? new Response(KM.get(String(k))) : undefined), put: async (k, r) => { if (String(k).includes('/kma/')) KM.set(String(k), await r.text()); } } };
  wxFn = (await import(pathToFileURL(path.join(SITE, 'functions/api/wx.js')).href)).onRequestGet; grid = g; console.log('직접 계산(사이트를 부르지 않음)');
} catch (e) { wxFn = null; console.log('직접 계산 안 됨 → 사이트에 물음:', e.message); }
const { judgePlace } = await import(pathToFileURL(path.join(SITE, 'js/ui/world_judge.js')).href);
const { baseTime } = await import(pathToFileURL(path.join(SITE, 'functions/_kma.js')).href), B = baseTime(), BASE = B.date + B.time;
const X = J(path.join(SITE, 'data/nh/idx.json')), H0 = Math.floor(now0() / 36e5), all = J(path.join(IN, 'all.json'));
if (!all) { console.log('올라간 판정이 없음'); process.exit(0); }
const same = all.h === X.h, old = !same && X.pv?.[1] === all.h && X.pv[0] === all.n;
if (!same && !old) { console.log('목록과 판정의 번호가 서로 달라 다음 전체 판정까지 기다림'); process.exit(0); }
const mark = `${BASE}/${X.h}/${X.ch?.length || 0}`; if (all.kr === mark && process.env.PRE_FORCE !== '1') { console.log('이미 한 것', mark); process.exit(0); }
const chm = X.ch?.length ? `${X.h}/${X.ch.length}` : all.ch, no = new Set(X.dl || []), at = same ? null : Array.from({ length: all.n }, (_, i) => i).filter(i => !no.has(i)), pos = i => (same ? i : i < at.length ? at[i] : all.n + i - at.length);   // 목록 끝에 새로 붙은 곳(12-26: 오사카·교토)은 판정 글자 뒤에 이어 두었다가 nw 로 따로 올림
const NEW = same ? 0 : Math.max(0, X.r.length - at.length), nwOk = all.nw?.h === X.h, ext = (o, d, f) => [...o].concat(f.nw?.h === X.h && f.nw.d[d]?.length === NEW ? [...f.nw.d[d]] : Array(NEW).fill('-'));   // 새 목록 자리 → 판정 글자 자리
const kr = r => X.z[r[2]][1] === 'KR', L = X.r.map((r, i) => i).filter(i => X.r[i][4] != null && pos(i) != null && (kr(X.r[i]) || (!nwOk && pos(i) >= all.n) || (all.ch !== chm && X.ch?.includes(i))));
const HF = []; for (let k = 0; k < 14; k++) { const f = J(path.join(IN, `h/all-${(H0 + k) % 48}.json`)); if (f?.hour === H0 + k && f.h === all.h) HF.push([k, f]); }
const CODE = v => (v.shut ? 'c' : v.season ? 's' : v.kind === 'indoor' ? 'i' : { 적기: 'g', 가능: 'g', 주의: 'h', 불가: 'x' }[v.level] || '-');
const set = (o, i, c) => { if (c !== '-') o[pos(i)] = c; }, A = Object.fromEntries(all.days.map(d => [d, ext(all.d[d], d, all)])), F = HF.map(([k, f]) => [k, f, Object.fromEntries(f.days.map(d => [d, ext(f.d[d], d, f)]))]);
const t0 = now0(), Q = [...L]; let diff = 0;
await Promise.all(Array.from({ length: CON }, async () => { for (;;) {
  const i = Q.pop(); if (i == null) return; const r = X.r[i], m = r[6] & 4095;
  const p = { _one: 1, id: r[0], n: r[1], a: X.a[r[3]], lat: r[4], lon: r[5], zid: X.z[r[2]][0], m: m ? Array.from({ length: 12 }, (_, k) => k + 1).filter(k => m & (1 << (k - 1))) : [], wa: '', in1: 0, cx: X.cx?.[i] };
  const st = d => Date.parse(d + 'T00:00Z') - p.lon / 15 * 36e5;
  for (const [q, d] of all.days.entries()) {
    let c; try { c = r[6] & 4096 ? 'i' : CODE(await judgePlace(p, d, p.zid)); } catch { bad++; continue; }
    if (c !== '-' && A[d][pos(i)] !== c) diff++; set(A[d], i, c); let end = null;
    for (const [k, , o] of F) { if (!o[d]) continue; let v = c; if (k && q < 2 && !'sci-'.includes(c)) { const t = (H0 + k) * 36e5 + 1000; if (t >= st(d) - 72e5) { v = end; if (v == null) { try { v = await AT.run(t, async () => CODE(await judgePlace(p, d, p.zid))); } catch { v = c; } if (t > st(d) + 27 * 36e5) end = v; } if (v === '-') v = c; } } set(o[d], i, v); }
  }
} }));
if (bad > L.length * .1) { console.log('받지 못한 것이 많아 올리지 않음', bad); process.exit(1); }
const w1 = (f, o) => { const p = path.join(PUT, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(o)); }, join = o => Object.fromEntries(Object.entries(o).map(([d, a]) => [d, a.slice(0, all.n).join('')])), nw = o => (NEW ? { nw: { h: X.h, d: Object.fromEntries(Object.entries(o).map(([d, a]) => [d, a.slice(all.n).join('')])) } } : {});
w1('all.json', { ...all, kr: mark, ch: chm, d: join(A), ...nw(A) }); F.forEach(([k, f, o]) => w1(`h/all-${(H0 + k) % 48}.json`, { ...f, kr: mark, ch: chm, d: join(o), ...nw(o) }));
// 첫 화면 창문 가운데 한국 것
const W = J(path.join(SITE, 'data/nh/win.json')), kw = Object.entries(W.win).filter(([, w]) => w.cc === 'KR');
const one = async (id, w, d) => { const r = await judgePlace({ id, ...w, zn: w.c }, d, w.zid); return r && !r.shut && (r.season || !r.nodata) && (r.level || r.season || r.kind === 'indoor') ? { season: r.season, kind: r.kind === 'indoor' ? 'indoor' : undefined, level: r.level, text: r.text, say: r.say, why: r.why, facts: r.facts, clim: r.clim, split: r.split } : null; };
const wf = [[0, 'win.json', J(path.join(IN, 'win.json'))]]; for (let k = 0; k < 14; k++) { const n = `h/win-${(H0 + k) % 48}.json`, f = J(path.join(IN, n)); if (f?.hour === H0 + k) wf.push([k, n, f]); }
for (const [k, n, f] of wf) { if (!f) continue; await Promise.all(kw.map(async ([id, w]) => { for (const [q, d] of Object.keys(f.d).entries()) { if (k && q > 1) { const z = wf[0][2]?.d[d]?.[id]; if (z) f.d[d][id] = z; continue; } try { const o = await (k ? AT.run((H0 + k) * 36e5 + 1000, () => one(id, w, d)) : one(id, w, d)); if (o) f.d[d][id] = o; else delete f.d[d][id]; } catch { /* 그대로 둠 */ } } })); w1(n, f); }
if (wxFn) { const x = {}, B = []; let at = 0; for (const [k, t] of KM) { const m = k.match(/\/kma\/(\d+)\/(\d+)\/(\d+)$/); if (!m || m[1] !== BASE) continue; const b = Buffer.from(t); x[`${m[2]}_${m[3]}`] = [at, b.length]; B.push(b); at += b.length; }
  if (B.length > 50) { const d = path.join(DIR, 'kma'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, `${BASE}.bin`), Buffer.concat(B)); fs.writeFileSync(path.join(d, `${BASE}.json`), JSON.stringify(x)); } console.log('기상청 칸', B.length, Math.round(at / 1024) + 'KB', '· 저장소 읽기', grid.n); }
console.log('한국 다시 판정', L.length, '곳 · 시각', F.length, '개 · 달라진 글자', diff, '· 받음', api, '실패', bad, '· 창문', kw.length, '·', mark, Math.round((now0() - t0) / 1000) + '초');

// 첫 화면 '좋은 곳' 미리 판정(12-21 대표 '처음 들어온 사람이 몇 초 기다리면 안 됨').
// 필터 안 건 기본 목록(한국어 화면·다른 언어 화면)에 뜨는 장소를 앞으로 10일 날짜마다 사이트와 같은 코드(js/ui/world_judge.js)로 판정해
// WX_OUT/pre/latest.json 에 쓴다 → pre_up.py 가 R2 pre/latest.json 으로 → functions/api/pre.js 가 돌려줌 → s5_map 이 먼저 씀(없는 곳만 그 자리 판정).
// 예보는 방금 올린 실행을 사이트 API(WX_HOST, 기본 https://getgonogo.com)에서 받는다 — 화면과 똑같은 값. 날짜는 TZ(워크플로에서 Asia/Seoul) 기준.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(HERE, '..', '..');
const HOST = process.env.WX_HOST || 'https://getgonogo.com';
const OUT = process.env.WX_OUT || path.join(HERE, '_out');

// 브라우저 흉내: 자료(/data/…)는 저장소 파일, /api/… 는 사이트
globalThis.window = globalThis;
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.dispatchEvent = () => true;
globalThis.CustomEvent ||= class { constructor(t, o) { this.type = t; this.detail = o?.detail; } };
try { vm.runInThisContext(fs.readFileSync(path.join(SITE, 'vendor/astronomy.browser.min.js'), 'utf8')); } catch (e) { console.log('astronomy 못 불러옴', e.message); }
const realFetch = globalThis.fetch;
let api = 0, apiMs = 0;
globalThis.fetch = async (u, o) => {
  u = String(u);
  if (u.startsWith('/data/')) { const p = path.join(SITE, decodeURIComponent(u.split('?')[0])); return fs.existsSync(p) ? new Response(fs.readFileSync(p), { status: 200 }) : new Response('', { status: 404 }); }
  if (u.startsWith('/')) { const t = Date.now(); api++; for (let k = 0; ; k++) { try { const r = await realFetch(HOST + u, { ...o, headers: { 'user-agent': 'gonogo-pre/1' } }); apiMs += Date.now() - t; return r; } catch (e) { if (k >= 2) throw e; await new Promise(z => setTimeout(z, 1500)); } } }
  return realFetch(u, o);
};

const { judgePlace } = await import(pathToFileURL(path.join(SITE, 'js/ui/world_judge.js')).href);
const { pickCands, judgeArg } = await import(pathToFileURL(path.join(SITE, 'js/ui/world_cands.js')).href);
const J = f => JSON.parse(fs.readFileSync(path.join(SITE, 'data/world/index', f), 'utf8'));
const A = new Map(J('acts.json').map(a => [a.id, a])), Z = new Map(J('zones.json').map(z => [z[0], z[2]]));
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const days = Array.from({ length: Number(process.env.PRE_DAYS || 10) }, (_, k) => { const d = new Date(); d.setDate(d.getDate() + k - 1); return ymd(d); });   // 어제(시간대 차이)부터

// 날짜마다 그 달 후보로 기본 목록(한국어·다른 언어) → 장소·종류 묶음
const C = {}, jobs = new Map();   // key id|a → { it, dates: [] }
for (const d of days) {
  const mm = d.slice(5, 7); C[mm] ||= J(`cand/${mm}.json`);
  for (const ko of [true, false]) for (const it of pickCands(C[mm], A, Z, { ko, max: 24 })) {
    const k = `${it.p.id}|${it.a.id}`; if (!jobs.has(k)) jobs.set(k, { it, dates: new Set() }); jobs.get(k).dates.add(d);
  }
}
console.log(`미리 판정: 날짜 ${days[0]}~${days.at(-1)}, 장소·종류 ${jobs.size}개`);
const out = { made: Date.now(), host: HOST, days, d: Object.fromEntries(days.map(d => [d, {}])) };
const list = [...jobs.entries()];
let fail = 0;
const N = 6; for (let i = 0; i < list.length; i += N) {   // 한 번에 6곳(사이트 함수에 몰리지 않게)
  await Promise.all(list.slice(i, i + N).map(async ([k, { it, dates }]) => {
    for (const d of dates) {
      try { const r = await judgePlace(judgeArg(it), d, it.p.zid); if (r?.nodata && !r.level) { fail++; continue; } out.d[d][k] = [r?.level || '', r?.why || '', !r?.why && !r?.level ? r?.text || '' : '']; }
      catch (e) { fail++; }
    }
  }));
}
fs.mkdirSync(path.join(OUT, 'pre'), { recursive: true });
const f = path.join(OUT, 'pre', 'latest.json');
fs.writeFileSync(f, JSON.stringify(out));
const n = Object.values(out.d).reduce((a, x) => a + Object.keys(x).length, 0);
console.log(`저장 ${f} ${Math.round(fs.statSync(f).size / 1024)}KB · 판정 ${n}개 · 실패 ${fail} · 예보 요청 ${api}번 평균 ${api ? Math.round(apiMs / api) : 0}ms`);
if (!n) process.exit(1);

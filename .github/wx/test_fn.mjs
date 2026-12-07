// Pages Function(functions/api/wx.js)을 로컬에서 돌려 본다. R2 대신 폴더(WX_R2_LOCAL 또는 WX_OUT)를 쓴다.
// 사용: node test_fn.mjs [위도 경도 [고도]] ...
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(HERE, '..', '..');
const ROOT = process.env.WX_R2_LOCAL || process.env.WX_OUT || path.join(HERE, '_out');
const { onRequestGet } = await import(pathToFileURL(path.join(SITE, 'functions/api/wx.js')).href);

let reads = 0, readBytes = 0;
const GRID = {
  async get(key, opts = {}) {
    const p = path.join(ROOT, key); if (!fs.existsSync(p)) return null;
    reads++;
    let buf;
    if (opts.range) { const fd = fs.openSync(p, 'r'); buf = Buffer.alloc(opts.range.length); fs.readSync(fd, buf, 0, opts.range.length, opts.range.offset); fs.closeSync(fd); }
    else buf = fs.readFileSync(p);
    readBytes += buf.length;
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
    return { arrayBuffer: async () => ab, text: async () => buf.toString('utf8'), json: async () => JSON.parse(buf.toString('utf8')) };
  },
};
// grid/latest.json 이 없으면(올리기 전 상태) 가장 최근 실행을 가리키게 만든다
if (!fs.existsSync(path.join(ROOT, 'grid/latest.json'))) {
  const run = fs.readdirSync(path.join(ROOT, 'grid')).filter(x => /^\d{10}$/.test(x)).sort().pop();
  fs.writeFileSync(path.join(ROOT, 'grid/latest.json'), JSON.stringify({ run }));
}
const env = { GRID };
const call = async qs => {
  const t = performance.now(); reads = 0; readBytes = 0;
  const r = await onRequestGet({ request: new Request(`https://gonogo.kr/api/wx?${qs}`), env, waitUntil: () => {} });
  const body = await r.text();
  return { status: r.status, ms: +(performance.now() - t).toFixed(1), reads, readBytes, bytes: body.length, j: r.status === 200 ? JSON.parse(body) : body };
};

const args = process.argv.slice(2).map(Number);
const pts = args.length >= 2 ? [[args[0], args[1], args[2]]] : [[37.627, 128.742, 1000], [9.948, 123.366, 0], [35.86, 127.7465, 1500], [10.095, 99.825]];
const fmt = (j, i) => ['temp', 'dew', 'rh', 'wind', 'gust', 'rain', 'pop', 'cloud', 'vis', 'freeze', 'wcode', 'feels'].map(k => `${k}=${j.v[k][i]}`).join(' ');
await call(`lat=${pts[0][0]}&lon=${pts[0][1]}`);   // 첫 호출은 목록(index.json)을 읽는다
for (const [la, lo, el] of pts) {
  const r = await call(`lat=${la}&lon=${lo}${el != null ? `&elev=${el}` : ''}`);
  if (r.status !== 200) { console.log(la, lo, r.status, r.j); continue; }
  const j = r.j, i = j.times.findIndex((t, k) => t >= Date.now() - 3600e3 && j.v.temp[k] != null);
  console.log(`(${la}, ${lo}, elev ${el ?? '-'}) ${r.status} ${r.ms}ms R2읽기 ${r.reads}회 ${r.readBytes}B 응답 ${(r.bytes / 1024).toFixed(0)}KB grid=${JSON.stringify(j.grid)} elevation=${j.elevation} models=${j.models.map(m => m.name)}`);
  if (i >= 0) console.log('  ', new Date(j.times[i]).toISOString().slice(0, 13), fmt(j, i));
}
// 등록 장소 경로
const fcs = fs.existsSync(path.join(ROOT, 'fc')) ? fs.readdirSync(path.join(ROOT, 'fc')) : [];
if (fcs.length) { const r = await call(`id=${fcs[0].replace('.json', '')}`); console.log(`id=${fcs[0]}: ${r.status} ${r.ms}ms ${(r.bytes / 1024).toFixed(0)}KB`); }
console.log('bad', (await call('lat=abc&lon=1')).status, (await call('id=../x')).status, (await call('lat=-70&lon=0')).status);

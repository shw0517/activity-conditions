// 경계선 미리 자른 조각 읽기(12-22 대표 '회사 PC에서 계속 버벅여' → 구글 지도처럼).
// 나라·지역·도시 경계를 확대 단계별 조각으로 미리 잘라 두었다(tools/build_tiles.py). 지도는 보이는 조각만 받아 그리기만 한다.
// Cloudflare Pages 는 큰 파일 일부만 받기·파일 2만 개 넘기가 안 돼서, 이웃한 조각을 묶음 파일에 담아 둠:
//   [4바이트 목차 길이][목차 JSON {"x,y":[시작,길이]}][조각들(gzip)]
// 지도 주소: gt://<c|r|k>/{z}/{x}/{y}  (c 나라, r 지역, k 도시)
const V = (import.meta.url.match(/\/b\/(\d+)\//) || [])[1] || String(Date.now()).slice(0, 8);
let META = null;
const meta = () => (META ||= fetch(`/data/world/t/meta.json?v=${V}`).then(r => r.json()).then(m => {
  for (const s of ['c', 'r', 'k']) if (m[s]) m[s].set = Object.fromEntries(Object.entries(m[s].b).map(([z, ks]) => [z, new Set(ks)]));
  return m;
}).catch(() => { META = null; return null; }));
// 받은 묶음은 최근 12개만 들고 있음(사무용 PC 메모리 — 한 화면은 묶음 몇 개면 됨)
const B = new Map(), BQ = [];
const bundle = url => {
  if (!B.has(url)) {
    B.set(url, fetch(url).then(r => (r.ok ? r.arrayBuffer() : null)).then(buf => {
      if (!buf) return null;
      const n = new DataView(buf).getUint32(0, true);
      return { buf, at: 4 + n, idx: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) };
    }).catch(() => { B.delete(url); return null; }));
    BQ.push(url); while (BQ.length > 12) B.delete(BQ.shift());
  }
  return B.get(url);
};
const unzip = async u8 => (u8[0] === 0x1f && u8[1] === 0x8b
  ? new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  : u8.slice().buffer);
const EMPTY = () => ({ data: new ArrayBuffer(0) });
let on = false;
export function useTiles(ml) {
  if (on) return; on = true;
  ml.addProtocol('gt', async params => {
    const m = /^gt:\/\/(\w)\/(\d+)\/(\d+)\/(\d+)/.exec(params.url); if (!m) return EMPTY();
    const s = m[1], z = +m[2], x = +m[3], y = +m[4];
    const M = await meta(), set = M?.[s]?.set?.[z]; if (!set) return EMPTY();
    for (let t = 0; t <= z; t++) {   // 이 조각이 든 묶음 찾기(작은 칸부터)
      const key = `${t}-${x >> t}_${y >> t}`;
      if (!set.has(key)) continue;
      const b = await bundle(`/data/world/t/${s}/${z}/${key}.bin?h=${M.h}`);
      const e = b?.idx[`${x},${y}`]; if (!e) return EMPTY();
      return { data: await unzip(new Uint8Array(b.buf, b.at + e[0], e[1])) };
    }
    return EMPTY();
  });
}
// 미리 받기(나라에 마우스를 대면): 묶음 목록 먼저
export const tilesReady = () => meta();

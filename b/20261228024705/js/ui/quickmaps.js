// 한눈 지도. 수치를 몰라도 색만 보고 고른다. 칸을 네모로 그리지 않고, 작은 그림 한 장을
// 지도 범위에 늘려 붙여 부드럽게 번지게 한다(지도가 선형 보간). 누르면 그 자리 값을 알려 준다.
//  star: 오늘 밤 23시 구름을 흰 막으로(야간 불빛 층과 함께). 어둡고 막이 없는 곳 = 별 보기 좋은 곳.
//        자체 예보 격자(ECMWF 0.1°)에서 서버가 칸마다 한 점씩 읽어 준다: 화면 한 번 = 요청 1회(/api/wx?field=cloud).
//        격자는 육지가 있는 조각만 있어서 먼 바다 한가운데는 비어 보인다.
//  sea:  파도 높이를 바다 면 색으로(초록 잔잔 → 빨강 높음). 전 지구 파도 격자는 아직 없어서
//        등록한 바다 장소(Copernicus Marine 값) 둘레만 칠한다. 묶음 하나를 한 번 받아 두고 화면마다 여기서 칠한다(/api/wx?seamap=1).
export const MIN_ZOOM = 4;
const COLS = 10, ROWS = 8;          // 구름: 화면 한 번에 80칸(서버가 칸마다 R2 읽기 1회)
const SCOLS = 24, SROWS = 20;       // 파도: 장소 둘레만 칠하므로 칸을 잘게
const SEA_KM = 30;                  // 장소에서 이 거리(또는 칸 반지름) 안의 칸만 칠한다
const KEEP = 30 * 60e3;             // 같은 화면 결과를 다시 쓰는 시간
const cache = new Map();

function cells(b, cols, rows) {
  const s = Math.max(-70, b.s), n = Math.min(70, b.n), w = b.w, e = b.e;
  const dx = (e - w) / cols, dy = (n - s) / rows, out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
    out.push({ r, c, lat: n - dy * (r + 0.5), lon: ((w + dx * (c + 0.5) + 540) % 360) - 180, dx, dy });
  return { out, box: { w, e, s, n }, dx, dy };
}

function paint(vals, colorOf, cols, rows) {
  const cv = document.createElement('canvas'); cv.width = cols; cv.height = rows;
  const g = cv.getContext('2d'), img = g.createImageData(cols, rows);
  vals.forEach((v, k) => { const [r, gg, b, a] = v == null ? [0, 0, 0, 0] : colorOf(v); img.data.set([r, gg, b, a], k * 4); });
  g.putImageData(img, 0, 0);
  // 작은 그림을 부드럽게 키워 네모 칸이 보이지 않게
  const k = Math.max(8, Math.round(160 / cols));
  const big = document.createElement('canvas'); big.width = cols * k; big.height = rows * k;
  const bg = big.getContext('2d'); bg.imageSmoothingEnabled = true; bg.imageSmoothingQuality = 'high';
  bg.filter = 'blur(6px)'; bg.drawImage(cv, 0, 0, big.width, big.height);
  return big.toDataURL();
}

const WAVE_STEPS = [[0.5, [24, 128, 56], '잔잔'], [1.0, [249, 171, 0], '약간 출렁임'], [1.5, [232, 113, 10], '거침'], [99, [217, 48, 37], '높음']];
export const waveWord = h => WAVE_STEPS.find(s => h <= s[0])[2];

async function getJSON(url) {
  const r = await fetch(url);
  if (!r.ok) { const e = new Error('자료를 잠시 못 받았습니다.'); e.status = r.status; throw e; }
  return r.json();
}

// 파도 묶음: 하루 한 번 바뀐다. 30분 동안 다시 받지 않는다(실패하면 다음에 다시)
let seaP = null, seaAt = 0;
const seaMap = () => {
  if (!seaP || Date.now() - seaAt > KEEP) { seaAt = Date.now(); seaP = getJSON('/api/wx?seamap=1'); seaP.catch(() => { seaP = null; }); }
  return seaP;
};
const km = (a, b, c, d) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };

// 그 장소 현지 시각(경도로 어림)으로 낮(6~18시)이면 지금, 밤이면 다음 낮 12시 칸
function seaSlot(M, lon) {
  const off = Math.round(lon / 15) * 3600e3, now = Date.now(), L = new Date(now + off), H = L.getUTCHours();
  let at = now;
  if (H < 6 || H >= 18) at = Date.UTC(L.getUTCFullYear(), L.getUTCMonth(), L.getUTCDate() + (H >= 18 ? 1 : 0), 12) - off;
  const k = Math.round((at - M.t0) / M.step);
  return k < 0 || k >= M.n ? -1 : k;
}

export async function buildField(kind, b0) {
  const cols = kind === 'star' ? COLS : SCOLS, rows = kind === 'star' ? ROWS : SROWS;
  // 범위를 격자 칸 크기에 맞춰 반올림해서, 조금 옮긴 정도면 받아 둔 결과를 다시 쓴다
  const step = Math.max(0.25, (b0.e - b0.w) / COLS);
  const snap = (x, f) => f(x / step) * step;
  const b = { w: snap(b0.w, Math.floor), e: snap(b0.e, Math.ceil), s: snap(b0.s, Math.floor), n: snap(b0.n, Math.ceil) };
  const key = `${kind}:${[b.w, b.e, b.s, b.n].map(x => x.toFixed(2)).join(',')}`;
  const old = cache.get(key);
  if (old && Date.now() - old.made < KEEP) return old;
  const { out, box, dx, dy } = cells(b, cols, rows);
  let vals; const dirs = [];
  if (kind === 'star') {
    const j = await getJSON(`/api/wx?field=cloud&box=${[box.w, box.s, box.e, box.n].map(x => x.toFixed(2)).join(',')}&cols=${cols}&rows=${rows}`);
    if (!Array.isArray(j.vals) || j.vals.length !== out.length) throw new Error('자료를 잠시 못 받았습니다.');
    vals = j.vals;
  } else {
    const M = await seaMap();
    // 화면 근처(1° 여유) 장소만 추려 둔다. 경도는 날짜변경선을 넘는 화면도 있게 360으로 돌려 잰다
    const pad = 1, wid = box.e - box.w;
    const near = (M.p || []).filter(([la, lo]) => la >= box.s - pad && la <= box.n + pad && (wid >= 358 || (((lo - box.w + pad) % 360) + 360) % 360 <= wid + 2 * pad));
    vals = out.map((c, k) => {
      const reach = Math.max(SEA_KM, km(c.lat, c.lon, c.lat + dy / 2, c.lon + dx / 2));
      let best = null, bd = Infinity;
      for (const p of near) { if (Math.abs(p[0] - c.lat) * 111 > reach) continue; const d = km(c.lat, c.lon, p[0], p[1]); if (d <= reach && d < bd) { bd = d; best = p; } }
      if (!best) return null;
      const i = seaSlot(M, best[1]), h = i < 0 ? null : best[2][i];
      if (h == null) return null;
      dirs[k] = best[3]?.[i] ?? null;
      return h / 10;
    });
  }
  const url = kind === 'star'
    ? paint(vals, v => [255, 255, 255, Math.round(Math.min(0.9, v / 100) * 235)], cols, rows)
    : paint(vals, v => [...WAVE_STEPS.find(s => v <= s[0])[1], 200], cols, rows);
  const f = { ...box, url, vals, dirs, kind, dx, dy, cols, rows, made: Date.now(),
    at(lat, lon) {
      const c = Math.floor((lon - box.w) / dx), r = Math.floor((box.n - lat) / dy);
      if (c < 0 || r < 0 || c >= cols || r >= rows) return null;
      return vals[r * cols + c];
    } };
  cache.set(key, f);
  return f;
}

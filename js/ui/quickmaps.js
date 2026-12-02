// 한눈 지도. 수치를 몰라도 색만 보고 고른다. 칸을 네모로 그리지 않고, 작은 그림 한 장을
// 지도 범위에 늘려 붙여 부드럽게 번지게 한다(지도가 선형 보간). 누르면 그 자리 값을 알려 준다.
//  star: 오늘 밤 23시 구름을 흰 막으로(야간 불빛 층과 함께). 어둡고 막이 없는 곳 = 별 보기 좋은 곳.
//  sea:  파도 높이를 바다 면 색으로(초록 잔잔 → 빨강 높음). 육지는 비운다.
// Open-Meteo 는 한 번에 여러 지점을 받는다. 좌표 하나가 호출 하나로 세어진다(무료 하루 1만).
export const MIN_ZOOM = 4;
const COLS = 10, ROWS = 8; // 지도 한 번에 80곳(무료 분당 한도를 넘지 않게)
const cache = new Map();

function cells(b) {
  const s = Math.max(-70, b.s), n = Math.min(70, b.n), w = b.w, e = b.e;
  const dx = (e - w) / COLS, dy = (n - s) / ROWS, out = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++)
    out.push({ r, c, lat: n - dy * (r + 0.5), lon: ((w + dx * (c + 0.5) + 540) % 360) - 180, dx, dy });
  return { out, box: { w, e, s, n }, dx, dy };
}
const q = list => `latitude=${list.map(c => c.lat.toFixed(3)).join(',')}&longitude=${list.map(c => c.lon.toFixed(3)).join(',')}`;
const asList = j => (Array.isArray(j) ? j : [j]);

function paint(vals, colorOf) {
  const cv = document.createElement('canvas'); cv.width = COLS; cv.height = ROWS;
  const g = cv.getContext('2d'), img = g.createImageData(COLS, ROWS);
  vals.forEach((v, k) => { const [r, gg, b, a] = v == null ? [0, 0, 0, 0] : colorOf(v); img.data.set([r, gg, b, a], k * 4); });
  g.putImageData(img, 0, 0);
  // 작은 그림을 부드럽게 키워 네모 칸이 보이지 않게
  const big = document.createElement('canvas'); big.width = COLS * 16; big.height = ROWS * 16;
  const bg = big.getContext('2d'); bg.imageSmoothingEnabled = true; bg.imageSmoothingQuality = 'high';
  bg.filter = 'blur(6px)'; bg.drawImage(cv, 0, 0, big.width, big.height);
  return big.toDataURL();
}

const WAVE_STEPS = [[0.5, [24, 128, 56], '잔잔'], [1.0, [249, 171, 0], '약간 출렁임'], [1.5, [232, 113, 10], '거침'], [99, [217, 48, 37], '높음']];
export const waveWord = h => WAVE_STEPS.find(s => h <= s[0])[2];

export async function buildField(kind, b0) {
  // 범위를 격자 칸 크기에 맞춰 반올림해서, 조금 옮긴 정도면 받아 둔 결과를 다시 쓴다
  const step = Math.max(0.25, (b0.e - b0.w) / COLS);
  const snap = (x, f) => f(x / step) * step;
  const b = { w: snap(b0.w, Math.floor), e: snap(b0.e, Math.ceil), s: snap(b0.s, Math.floor), n: snap(b0.n, Math.ceil) };
  const key = `${kind}:${[b.w, b.e, b.s, b.n].map(x => x.toFixed(2)).join(',')}`;
  if (cache.has(key)) return cache.get(key);
  const { out, box, dx, dy } = cells(b);
  let vals; const dirs = [];
  if (kind === 'star') {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?${q(out)}&hourly=cloud_cover&forecast_days=2&timezone=auto`);
    if (!r.ok) throw new Error('구름 예보를 받지 못했습니다.');
    vals = asList(await r.json()).map(d => { const h = d?.hourly; if (!h) return null; const i = h.time.findIndex(t => t.endsWith('T23:00')); return h.cloud_cover[i] ?? null; });
  } else {
    const r = await fetch(`https://marine-api.open-meteo.com/v1/marine?${q(out)}&hourly=wave_height,wave_direction&forecast_days=2&timezone=auto&cell_selection=sea`);
    if (!r.ok) throw new Error('바다 예보를 받지 못했습니다.');
    vals = asList(await r.json()).map((d, k) => {
      const h = d?.hourly, c = out[k]; if (!h) return null;
      if (Math.abs(d.latitude - c.lat) > dy * 0.3 || Math.abs(d.longitude - c.lon) > dx * 0.3) return null; // 육지 칸
      const now = new Date(Date.now() + d.utc_offset_seconds * 1000), H = now.getUTCHours();
      const keyT = H >= 6 && H < 18 ? `${now.toISOString().slice(0, 11)}${String(H).padStart(2, '0')}:00` : null;
      const i = keyT ? h.time.indexOf(keyT) : h.time.findIndex((t, j) => j > 12 && t.endsWith('T12:00'));
      dirs[k] = h.wave_direction?.[i] ?? null;
      return h.wave_height[i] ?? null;
    });
  }
  const url = kind === 'star'
    ? paint(vals, v => [255, 255, 255, Math.round(Math.min(0.9, v / 100) * 235)])
    : paint(vals, v => [...WAVE_STEPS.find(s => v <= s[0])[1], 200]);
  const f = { ...box, url, vals, dirs, kind, dx, dy, cols: COLS, rows: ROWS,
    at(lat, lon) {
      const c = Math.floor((lon - box.w) / dx), r = Math.floor((box.n - lat) / dy);
      if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return null;
      return vals[r * COLS + c];
    } };
  cache.set(key, f);
  return f;
}

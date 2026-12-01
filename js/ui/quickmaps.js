// 초보용 한눈 지도. 수치를 몰라도 색만 보고 고른다.
//  starGrid: 오늘 밤 23시 구름을 흰 막으로 덮는다(야간 불빛 층과 함께 쓴다). 어둡고 막이 없는 곳 = 별 보기 좋은 곳.
//  seaGrid:  지금(밤이면 내일 낮 12시) 파도 높이를 바다 지점마다 색 점으로 찍는다.
// Open-Meteo 는 한 번에 여러 지점을 받는다(쉼표로 이은 좌표). 무료판은 비상업 시험용.
const COLS = 9, ROWS = 9;

function grid(b) {
  const s = Math.max(-70, b.s), n = Math.min(70, b.n);
  let w = b.w, e = b.e; if (e - w > 360) { w = -180; e = 180; }
  const dx = (e - w) / COLS, dy = (n - s) / ROWS, cells = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const lat = s + dy * (r + 0.5), lon = ((w + dx * (c + 0.5) + 540) % 360) - 180;
    cells.push({ lat, lon, dx, dy, w: w + dx * c, s: s + dy * r });
  }
  return cells;
}
const q = cells => `latitude=${cells.map(c => c.lat.toFixed(3)).join(',')}&longitude=${cells.map(c => c.lon.toFixed(3)).join(',')}`;
const asList = j => (Array.isArray(j) ? j : [j]);

export async function starGrid(b) {
  const cells = grid(b);
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?${q(cells)}&hourly=cloud_cover&forecast_days=2&timezone=auto`);
  if (!r.ok) throw new Error('구름 예보를 받지 못했습니다.');
  const list = asList(await r.json());
  return cells.map((c, k) => {
    const h = list[k]?.hourly; if (!h) return null;
    const i = h.time.findIndex(t => t.endsWith('T23:00'));
    const cl = h.cloud_cover[i] ?? 0;
    return { type: 'Feature', properties: { color: '#ffffff', opacity: Math.min(0.85, (cl / 100) * 0.9), cloud: cl },
      geometry: { type: 'Polygon', coordinates: [[[c.w, c.s], [c.w + c.dx, c.s], [c.w + c.dx, c.s + c.dy], [c.w, c.s + c.dy], [c.w, c.s]]] } };
  }).filter(Boolean);
}

const WAVE = h => (h <= 0.5 ? '#188038' : h <= 1.0 ? '#f9ab00' : h <= 1.5 ? '#e8710a' : '#d93025');
export async function seaGrid(b) {
  const cells = grid(b);
  const r = await fetch(`https://marine-api.open-meteo.com/v1/marine?${q(cells)}&hourly=wave_height&forecast_days=2&timezone=auto&cell_selection=sea`);
  if (!r.ok) throw new Error('바다 예보를 받지 못했습니다.');
  const list = asList(await r.json());
  return cells.map((c, k) => {
    const d = list[k], h = d?.hourly; if (!h) return null;
    // 육지 칸은 가장 가까운 바다 칸으로 옮겨진다: 칸 반 이상 옮겨졌으면 버린다
    if (Math.abs(d.latitude - c.lat) > c.dy / 2 || Math.abs(d.longitude - c.lon) > c.dx / 2) return null;
    const now = new Date(Date.now() + d.utc_offset_seconds * 1000);
    const H = now.getUTCHours();
    const key = H >= 6 && H < 18 ? `${now.toISOString().slice(0, 11)}${String(H).padStart(2, '0')}:00` : null;
    let i = key ? h.time.indexOf(key) : h.time.findIndex((t, j) => j > 12 && t.endsWith('T12:00'));
    const wv = h.wave_height[i]; if (wv == null) return null;
    return { type: 'Feature', properties: { color: WAVE(wv), wave: wv }, geometry: { type: 'Point', coordinates: [d.longitude, d.latitude] } };
  }).filter(Boolean);
}

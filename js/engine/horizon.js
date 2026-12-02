// 실제 지평선(산 능선): 그 지점에서 5°마다 둘러보며 30km 안 지형이 하늘을 몇 도까지 가리는지.
// 지형 높이: Mapzen Terrain Tiles(AWS, terrarium 형식) z10(한 칸 약 120m). 지구가 둥근 만큼(대기 굴절 포함) 먼 곳은 낮춰 본다.
const Z = 10, TILE = 256, R_EFF = 6371000 / 0.87, EYE = 2;
const DIST = [0.25, 0.5, 0.8, 1.2, 1.6, 2, 2.6, 3.3, 4, 5, 6, 7.5, 9, 11, 13.5, 16, 19, 22.5, 26, 30];   // km
const cache = new Map();

function tileXY(lat, lon) {
  const n = 2 ** Z, x = (lon + 180) / 360 * n, r = lat * Math.PI / 180;
  const y = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n;
  return [x, y];
}
function dest(lat, lon, az, km) {
  const d = km / 6371, b = az * Math.PI / 180, p1 = lat * Math.PI / 180, l1 = lon * Math.PI / 180;
  const p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(b));
  const l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2));
  return [p2 * 180 / Math.PI, l2 * 180 / Math.PI];
}
async function tile(x, y) {
  const key = `${x},${y}`; if (cache.has(key)) return cache.get(key);
  const p = new Promise(ok => {
    const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = TILE; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); try { ok(g.getImageData(0, 0, TILE, TILE).data); } catch { ok(null); } };
    im.onerror = () => ok(null);
    im.src = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`;
  });
  cache.set(key, p); return p;
}
async function elevAt(lat, lon) {
  const [fx, fy] = tileXY(lat, lon), x = Math.floor(fx), y = Math.floor(fy);
  const d = await tile(x, y); if (!d) return null;
  const px = Math.min(TILE - 1, Math.floor((fx - x) * TILE)), py = Math.min(TILE - 1, Math.floor((fy - y) * TILE)), i = (py * TILE + px) * 4;
  return d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768;
}

// 72칸(5°마다) 가림 각도(도). 바다·평지는 0 근처.
export async function horizonProfile(lat, lon) {
  const k = `ac:hz:${lat.toFixed(3)},${lon.toFixed(3)}`;
  try { const c = JSON.parse(sessionStorage.getItem(k)); if (c) return c; } catch { /* */ }
  const h0 = (await elevAt(lat, lon)) ?? 0, eye = Math.max(0, h0) + EYE;
  const out = await Promise.all(Array.from({ length: 72 }, async (_, i) => {
    let best = -2;
    for (const km of DIST) {
      const [la, lo] = dest(lat, lon, i * 5, km), h = await elevAt(la, lo); if (h == null) continue;
      const m = km * 1000, drop = (m * m) / (2 * R_EFF), ang = Math.atan2(Math.max(0, h) - drop - eye, m) * 180 / Math.PI;
      if (ang > best) best = ang;
    }
    return Math.round(best * 10) / 10;
  }));
  try { sessionStorage.setItem(k, JSON.stringify(out)); } catch { /* */ }
  return out;
}

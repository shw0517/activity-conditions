// 등산 높이별 날씨(이해용): 산을 오를수록 기온·바람·체감온도가 어떻게 바뀌는지, 구름 바닥(운해) 높이, 어는 높이.
// 단순 모형: 기온은 1km에 6.5°C씩 내려가고, 바람은 지상 예보와 약 1.5km(850hPa) 예보 사이를 높이로 잇는다.
// 구름 바닥 ≈ 지면 + 125 × (기온 - 이슬점) m. 체감온도는 기상청·캐나다 바람 냉각 식(10°C 이하, 바람 1.3m/s 이상).
import { shell, canvasStage, COL, label, leg, bottomSafe } from './common.js';
const S = await shell({
  title: '높이별 날씨',
  conds: [
    { id: 'base', label: '출발 높이(해발)', min: 0, max: 2500, step: 10, unit: 'm', def: 300, from: (v, i, fc) => fc.elevation },
    { id: 'peak', label: '정상 높이(해발)', min: 100, max: 4000, step: 10, unit: 'm', def: 1100, from: (v, i, fc) => (fc.elevation != null ? fc.elevation + 700 : null) },
    { id: 'temp', label: '출발 기온', min: -25, max: 38, step: 0.5, unit: '°C', def: 8, from: (v, i) => v.temp[i] },
    { id: 'dew', label: '출발 이슬점', min: -30, max: 30, step: 0.5, unit: '°C', def: 2, from: (v, i) => v.dew?.[i] },
    { id: 'w0', label: '출발 바람', min: 0, max: 20, step: 0.5, unit: 'm/s', def: 3, from: (v, i) => v.wind[i] },
    { id: 'w15', label: '약 1.5km 바람', min: 0, max: 40, step: 0.5, unit: 'm/s', def: 10, from: (v, i) => v.wind850?.[i] },
    { id: 'low', label: '낮은 구름 양', min: 0, max: 100, step: 5, unit: '%', def: 30, from: (v, i) => v.cloudLow?.[i] },
  ],
  hud: [{ id: 'pt', label: '정상 기온', unit: '°C' }, { id: 'pf', label: '정상 체감', unit: '°C' }, { id: 'cb', label: '구름 바닥', unit: 'm' }],
  note: '높이에 따른 기온은 평균 감률(6.5°C/km)로 어림했습니다. 실제 산에서는 역전층·골바람으로 크게 다를 수 있습니다. 정상 높이는 직접 맞추십시오(처음 값은 예보 지점 높이 + 700m).',
});
const st = canvasStage();
let t0 = -1e9; document.getElementById('play').onclick = () => (t0 = performance.now());
const chill = (T, ms) => { const k = ms * 3.6; return T <= 10 && k >= 4.8 ? 13.12 + 0.6215 * T - 11.37 * k ** 0.16 + 0.3965 * T * k ** 0.16 : T; };
const at = (V, z) => { const T = V.temp - 6.5 * (z - V.base) / 1000, w = z <= V.base ? V.w0 : V.w0 + (V.w15 - V.w0) * Math.min(1, (z - V.base) / Math.max(200, 1500 - V.base)); return { T, w, f: chill(T, w) }; };

st.onDraw((ctx, W, H, t) => {
  const V = S.V, peak = Math.max(V.peak, V.base + 100), cb = V.base + 125 * Math.max(0, V.temp - V.dew), freeze = V.base + V.temp / 6.5 * 1000;
  const top = at(V, peak);
  S.hud('pt', top.T.toFixed(0)); S.hud('pf', top.f.toFixed(0)); S.hud('cb', cb >= 5000 ? '높음' : Math.round(cb));
  const sea = V.low >= 60 && cb < peak && cb > V.base;
  S.warn(top.f <= -10 ? `정상 체감 ${top.f.toFixed(0)}°C: 손·얼굴이 빨리 얼 수 있는 추위입니다. 방풍·보온 장비를 챙기십시오.` : top.w >= 14 ? `정상 부근 바람 약 ${top.w.toFixed(0)}m/s: 능선에서 몸이 흔들릴 정도입니다.` : '');
  leg(`출발 ${V.temp.toFixed(0)}°C → 정상 <b>${top.T.toFixed(0)}°C</b>, 바람 ${top.w.toFixed(0)}m/s면 체감 <b>${top.f.toFixed(0)}°C</b>.<br>${cb < peak ? `${Math.round(cb)}m쯤부터 구름 속입니다${sea ? ` — 그 위로 올라서면 <b>운해</b>를 볼 수 있는 조건` : (V.low < 30 ? '(낮은 구름이 적어 조각구름 정도)' : '')}.` : '구름 바닥이 정상보다 높아 시야가 트입니다.'}${freeze < peak ? ` ${Math.round(Math.max(V.base, freeze))}m 위로는 영하(길 얼음 주의).` : ''}`);
  ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, W, H);
  const mob = innerWidth < 721, yt = mob ? 160 : 120, yb = bottomSafe(H), zMin = V.base - (peak - V.base) * 0.08, zMax = peak + (peak - V.base) * 0.25;
  const Y = z => yb - (z - zMin) / (zMax - zMin) * (yb - yt);
  const sky = ctx.createLinearGradient(0, yt, 0, yb); sky.addColorStop(0, '#0b1724'); sky.addColorStop(1, '#1a3346'); ctx.fillStyle = sky; ctx.fillRect(0, yt - 10, W, yb - yt + 10);
  // 산 모양(출발 → 정상 → 반대편)
  const prof = x => { const u = x / W; const m = Math.exp(-((u - 0.62) ** 2) / 0.05); return V.base + (peak - V.base) * (0.06 + 0.94 * m) + Math.sin(u * 23) * (peak - V.base) * 0.02 * m; };
  // 구름층
  if (V.low > 0 && cb < zMax) { const th = Math.max(80, (peak - V.base) * 0.18); const g = ctx.createLinearGradient(0, Y(cb + th), 0, Y(cb)); g.addColorStop(0, 'rgba(210,222,232,0)'); g.addColorStop(0.5, `rgba(210,222,232,${0.15 + V.low / 220})`); g.addColorStop(1, `rgba(210,222,232,${0.08 + V.low / 400})`);
    ctx.fillStyle = g; for (let k = 0; k < 5; k++) { const ox = ((t * 8 + k * W / 4) % (W + 200)) - 100; ctx.beginPath(); ctx.ellipse(ox, Y(cb + th * 0.45), W * 0.28, Math.max(10, (Y(cb) - Y(cb + th)) * 0.6), 0, 0, Math.PI * 2); ctx.fill(); } }
  ctx.fillStyle = '#10202a'; ctx.beginPath(); ctx.moveTo(0, yb + 10); for (let x = 0; x <= W; x += 4) ctx.lineTo(x, Y(prof(x))); ctx.lineTo(W, yb + 10); ctx.fill();
  ctx.strokeStyle = 'rgba(77,143,163,.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let x = 0; x <= W; x += 4) x ? ctx.lineTo(x, Y(prof(x))) : ctx.moveTo(x, Y(prof(x))); ctx.stroke(); ctx.lineWidth = 1;
  // 선: 구름 바닥, 0°C
  const hline = (z, c, txt) => { if (z < zMin || z > zMax) return; ctx.strokeStyle = c; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(0, Y(z)); ctx.lineTo(W, Y(z)); ctx.stroke(); ctx.setLineDash([]); label(ctx, txt, 10, Y(z) - 6, c, 'left', 600); };
  hline(cb, 'rgba(210,222,232,.8)', `구름 바닥 ${Math.round(cb)}m`); hline(freeze, '#8ab4f8', `0°C ${Math.round(freeze)}m`);
  // 높이 눈금(오른쪽): 높이마다 기온·체감
  const step = (peak - V.base) > 1200 ? 500 : (peak - V.base) > 500 ? 200 : 100;
  for (let z = Math.ceil(V.base / step) * step; z <= peak; z += step) { const a = at(V, z); label(ctx, `${z}m  ${a.T.toFixed(0)}° / 체감 ${a.f.toFixed(0)}°`, W - 10, Y(z) + 4, COL.fg3, 'right'); }
  // 등산객: 출발점에서 정상까지 오른다
  const u0 = 0.06, u1 = 0.62, T = (performance.now() - t0) / 1000, k = T < 0 ? 0 : Math.min(1, T / 9), ux = (u0 + (u1 - u0) * k) * W, uz = prof(ux), a = at(V, uz);
  ctx.fillStyle = '#ffc94d'; ctx.beginPath(); ctx.arc(ux, Y(uz) - 10, 5, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(ux - 2, Y(uz) - 6, 4, 8);
  label(ctx, `${Math.round(uz)}m · ${a.T.toFixed(0)}°C · 바람 ${a.w.toFixed(0)}m/s · 체감 ${a.f.toFixed(0)}°C`, Math.min(ux + 10, W - 250), Y(uz) - 22, '#ffc94d', 'left', 650);
  ctx.fillStyle = '#e8eef1'; ctx.beginPath(); ctx.moveTo(u1 * W, Y(peak) - 4); ctx.lineTo(u1 * W - 5, Y(peak) + 5); ctx.lineTo(u1 * W + 5, Y(peak) + 5); ctx.fill(); label(ctx, `정상 ${Math.round(peak)}m`, u1 * W, Y(peak) - 10, '#e8eef1', 'center', 650);
});

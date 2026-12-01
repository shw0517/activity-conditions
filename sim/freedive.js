// 프리다이빙(이해용) 두 가지 보기.
// 1) 부력: 슈트·웨이트·폐 공기가 깊이에 따라 눌리며 부력이 어떻게 바뀌는지, 몇 m부터 가라앉는지(중성 깊이).
//    단순 모형: 폐 공기와 슈트 기포는 수압에 반비례해 줄어든다(보일 법칙, 1기압 = 10m). 몸 자체는 약간 가라앉는 값으로 둔다.
// 2) 조류: 부이 줄이 조류에 얼마나 눕는지(줄 길이만큼 깊이 못 내려감), 줄을 놓치면 한 번 잠수에 얼마나 밀리는지,
//    부이를 고정하지 않으면 얼마나 흘러가는지.
// 숨 참기·몸 안전 계산은 하지 않는다.
import { spec } from '../js/gear.js';
import { shell, canvasStage, COL, label, leg, modes, dn, bottomSafe } from './common.js';
const suit = spec('diving', 'suit', 'thick_mm');
const S = await shell({
  title: '프리다이빙',
  conds: [
    { id: 'suit', label: '슈트 두께', min: 0, max: 7, step: 0.5, unit: 'mm', def: suit?.value ?? 3, from: (v, i) => (suit ? null : v.sst?.[i] == null ? null : v.sst[i] >= 26 ? 1.5 : v.sst[i] >= 22 ? 3 : 5) },
    { id: 'wt', label: '웨이트', min: 0, max: 8, step: 0.5, unit: 'kg', def: 2 },
    { id: 'lung', label: '들이쉰 폐 공기', min: 3, max: 8, step: 0.5, unit: 'L', def: 6 },
    { id: 'body', label: '몸 자체(가라앉는 정도)', min: 2, max: 9, step: 0.5, unit: 'kg', def: 5.5 },
    { id: 'cur', label: '조류 세기', min: 0, max: 1.5, step: 0.05, unit: 'm/s', def: 0.2, from: (v, i) => v.current?.[i] },
    { id: 'cdir', label: '조류가 흐르는 쪽', min: 0, max: 355, step: 5, def: 90, fmt: d => `${dn(d)}쪽 ${d}°`, from: (v, i) => v.currentDir?.[i] },
    { id: 'line', label: '부이 줄 길이', min: 5, max: 60, step: 1, unit: 'm', def: 20 },
    { id: 'bw', label: '줄 끝 추', min: 1, max: 10, step: 0.5, unit: 'kg', def: 3 },
    { id: 'dt', label: '한 번 잠수 시간', min: 20, max: 180, step: 5, unit: '초', def: 60 },
  ],
  hud: [{ id: 'a', label: '', unit: '' }, { id: 'b', label: '', unit: '' }, { id: 'c', label: '', unit: '' }],
  note: '부력은 어림값입니다(슈트 1mm ≈ 0.9kg, 바닷물 기준 단순화). 보통 10m 전후에서 중성이 되게 웨이트를 맞추라고 배웁니다. 조류는 해양 모델의 표층 값이라 깊이·지형에 따라 실제와 크게 다를 수 있습니다. 줄 기울기는 지름 10mm 줄로 어림했습니다. 웨이트 조절·줄 설치는 강사와 함께 하십시오.',
});
const f = (V, d) => { const p = 1 / (1 + d / 10); return V.lung * p + V.suit * 0.9 * p - V.wt - V.body; };
const neutral = V => { if (f(V, 0) <= 0) return 0; if (f(V, 60) > 0) return null; let a = 0, b = 60; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; f(V, m) > 0 ? (a = m) : (b = m); } return a; };
// 줄 모양: 아래(추)에서 위로 올라가며 그 아래 줄이 받는 조류 힘이 쌓인다. 기울기 = 쌓인 힘 ÷ 추의 물속 무게.
// pts는 부이(0,0)에서 추까지 [가로 m, 깊이 m].
const lineShape = V => {
  const perM = 0.5 * 1025 * 1.2 * 0.010 * V.cur * V.cur, Wt = V.bw * 9.81 * 0.91, N = 60, ds = V.line / N;
  const seg = []; for (let k = 0; k < N; k++) { const s = V.line - (k + 0.5) * ds, a = Math.atan(perM * s / Wt); seg.push([ds * Math.sin(a), ds * Math.cos(a)]); }
  // seg[0]은 부이 바로 아래(가장 누운 곳)
  const pts = [[0, 0]]; let x = 0, z = 0; for (const [dx, dz] of seg) { x += dx; z += dz; pts.push([x, z]); }
  return { pts, off: x, depth: z, topDeg: Math.atan(perM * V.line / Wt) / (Math.PI / 180) };
};
let mode = modes([['buoy', '부력'], ['cur', '조류']], m => { mode = m; setMode(); });
const play = document.getElementById('play');
function setMode() {
  if (mode === 'buoy') { S.hudLabel('a', '수면에서', 'kg'); S.hudLabel('b', '중성 깊이', 'm'); S.hudLabel('c', '30m에서', 'kg'); play.innerHTML = '<i class="ph ph-arrow-down"></i>내려가 보기'; }
  else { S.hudLabel('a', '줄 기울기(위쪽)', '°'); S.hudLabel('b', '추가 닿는 깊이', 'm'); S.hudLabel('c', '놓치면 밀림', 'm'); play.innerHTML = '<i class="ph ph-arrow-down"></i>잠수해 보기'; }
}
setMode();
const st = canvasStage();
let t0 = -1e9; play.onclick = () => (t0 = performance.now());
const parts = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random() }));

st.onDraw((ctx, W, H, t, dt) => {
  const V = S.V;
  ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, W, H);
  if (mode === 'buoy') drawBuoy(ctx, W, H, V); else drawCurrent(ctx, W, H, V, dt);
});

function drawBuoy(ctx, W, H, V) {
  const nd = neutral(V), top = 170, bot = bottomSafe(H), D = 40, y = d => top + d / D * (bot - top);
  S.hud('a', `${f(V, 0) >= 0 ? '+' : ''}${f(V, 0).toFixed(1)}`); S.hud('b', nd == null ? '60+' : nd.toFixed(0)); S.hud('c', f(V, 30).toFixed(1));
  S.warn(f(V, 0) < 0 ? '수면에서부터 가라앉습니다. 웨이트가 너무 무겁습니다.' : nd != null && nd < 5 ? '아주 얕은 곳에서 가라앉기 시작합니다. 올라올 때 힘이 많이 듭니다.' : '');
  leg(nd == null ? '60m까지 계속 뜹니다. 내려가기 힘든 설정입니다.' : `<b>${nd.toFixed(0)}m</b>부터는 힘을 빼도 가라앉습니다(중성 깊이). 그 위에서는 떠오르려 하고, 그 아래에서는 가라앉으려 합니다.`);
  const g = ctx.createLinearGradient(0, top, 0, H); g.addColorStop(0, '#13708a'); g.addColorStop(1, '#03121a'); ctx.fillStyle = g; ctx.fillRect(0, top, W, H - top);
  for (let d = 0; d <= D; d += 10) { ctx.strokeStyle = COL.line; ctx.beginPath(); ctx.moveTo(0, y(d)); ctx.lineTo(W, y(d)); ctx.stroke(); label(ctx, `${d}m`, 8, y(d) - 4, COL.fg3); }
  if (nd != null) { ctx.strokeStyle = COL.warn; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(0, y(nd)); ctx.lineTo(W, y(nd)); ctx.stroke(); ctx.setLineDash([]); label(ctx, `중성 깊이 약 ${nd.toFixed(0)}m`, W - 10, y(nd) - 6, COL.warn, 'right', 650); }
  const gx = W * 0.68, sc = W * 0.025; ctx.strokeStyle = COL.fg3; ctx.beginPath(); ctx.moveTo(gx, top); ctx.lineTo(gx, bot); ctx.stroke();
  ctx.strokeStyle = COL.acc; ctx.lineWidth = 2; ctx.beginPath(); for (let d = 0; d <= D; d += 0.5) { const x = gx + f(V, d) * sc; d ? ctx.lineTo(x, y(d)) : ctx.moveTo(x, y(d)); } ctx.stroke(); ctx.lineWidth = 1;
  label(ctx, '← 가라앉음 | 뜸 →', gx, top - 8, COL.fg3, 'center');
  const T = (performance.now() - t0) / 1000, dive = T < 0 || T > 24 ? 0 : T < 12 ? T * (D / 12) : (24 - T) * (D / 12), dy = y(dive), dx = W * 0.3, net = f(V, dive);
  diver(ctx, dx, dy);
  ctx.strokeStyle = net >= 0 ? COL.ok : COL.bad; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(dx + 18, dy); ctx.lineTo(dx + 18, dy - net * 6); ctx.stroke(); ctx.lineWidth = 1;
  label(ctx, `${dive.toFixed(0)}m · ${net >= 0 ? '뜨는 힘' : '가라앉는 힘'} ${Math.abs(net).toFixed(1)}kg`, dx + 26, dy + 4, net >= 0 ? COL.ok : COL.bad, 'left', 600);
}

function drawCurrent(ctx, W, H, V, dt) {
  const L = lineShape(V), drift = V.cur * V.dt, drift30 = V.cur * 1800;
  S.hud('a', L.topDeg.toFixed(0)); S.hud('b', L.depth.toFixed(0)); S.hud('c', drift.toFixed(0));
  S.warn(V.cur >= 0.5 ? `조류 ${V.cur.toFixed(2)}m/s: 수영으로 거슬러 가기 어려운 세기입니다. 줄을 잡고 움직이고, 보트·부이 위치를 늘 확인하십시오.` : L.topDeg > 35 ? '줄이 많이 눕습니다. 줄 길이만큼 깊이 내려가지 못하고, 줄을 따라가면 비스듬히 내려갑니다.' : '');
  leg(`조류가 <b>${dn(V.cdir)}쪽</b>으로 ${V.cur.toFixed(2)}m/s. 줄 ${V.line}m를 내려도 실제로는 <b>${L.depth.toFixed(0)}m</b>까지만 닿습니다.<br>줄을 놓치면 ${V.dt}초 잠수 동안 약 <b>${drift.toFixed(0)}m</b> 밀리고, 부이를 고정하지 않으면 30분에 약 ${drift30 >= 1000 ? (drift30 / 1000).toFixed(1) + 'km' : drift30.toFixed(0) + 'm'} 흘러갑니다.`);
  const top = 170, bot = bottomSafe(H), D = Math.max(20, Math.ceil((V.line + 5) / 10) * 10), sc = (bot - top) / D, y = d => top + d * sc;
  const bx = W * 0.26, xm = x => bx + x * sc;
  const g = ctx.createLinearGradient(0, top, 0, H); g.addColorStop(0, '#13708a'); g.addColorStop(1, '#03121a'); ctx.fillStyle = g; ctx.fillRect(0, top, W, H - top);
  for (let d = 0; d <= D; d += 10) { ctx.strokeStyle = COL.line; ctx.beginPath(); ctx.moveTo(0, y(d)); ctx.lineTo(W, y(d)); ctx.stroke(); label(ctx, `${d}m`, 8, y(d) - 4, COL.fg3); }
  // 조류 입자(화면에서는 오른쪽으로 흐르게 그린다. 실제 방향은 글로)
  ctx.strokeStyle = 'rgba(255,255,255,.35)';
  for (const p of parts) { p.x += V.cur * sc * dt / W; if (p.x > 1) { p.x -= 1; p.y = Math.random(); }
    const px = p.x * W, py = top + 10 + p.y * (H - top - 20); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 4 - V.cur * 24, py); ctx.stroke(); }
  label(ctx, `조류 → ${dn(V.cdir)}쪽 ${V.cur.toFixed(2)}m/s`, W - 10, top + 20, '#e8eef1', 'right', 650);
  // 줄 길이만큼 곧게 내렸다면(점선)
  ctx.strokeStyle = COL.fg3; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.moveTo(bx, top); ctx.lineTo(bx, y(V.line)); ctx.stroke(); ctx.setLineDash([]);
  label(ctx, `줄 ${V.line}m`, bx - 8, y(V.line) + 4, COL.fg3, 'right');
  // 실제 줄: 부이가 위, 추가 아래. 조류 쪽으로 눕는 건 부이가 끌려가기 때문 → 추가 부이보다 거슬러 쪽(왼쪽)
  ctx.strokeStyle = '#ffd9a8'; ctx.lineWidth = 2; ctx.beginPath(); L.pts.forEach(([x, z], k) => { const px = xm(-x), py = y(z); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.stroke(); ctx.lineWidth = 1;
  const wx = xm(-L.off), wy = y(L.depth);
  ctx.fillStyle = '#9aa7ad'; ctx.fillRect(wx - 7, wy - 2, 14, 12);
  label(ctx, `실제 ${L.depth.toFixed(0)}m`, wx + 12, wy + 8, COL.warn, 'left', 650);
  ctx.fillStyle = '#ff8a3d'; ctx.beginPath(); ctx.ellipse(bx, top - 4, 18, 9, 0, 0, Math.PI * 2); ctx.fill();
  // 잠수: 줄을 잡은 사람(줄 따라)과 놓친 사람(조류에 밀림)
  const T = (performance.now() - t0) / 1000, dur = Math.max(8, Math.min(16, V.dt / 6)), k = T < 0 || T > dur ? 0 : T / dur, down = k < 0.5 ? k * 2 : (1 - k) * 2;
  const tgt = L.depth * 0.85 * down, at = L.pts.find(([, z]) => z >= tgt) || L.pts[L.pts.length - 1];
  const hx = xm(-at[0]) - 12, hy = y(tgt);
  diver(ctx, hx, hy);
  if (k > 0) {
    const gx = bx + 14 + drift * k * sc, gy = y(L.depth * 0.85 * down);
    ctx.globalAlpha = 0.55; diver(ctx, gx, gy); ctx.globalAlpha = 1;
    label(ctx, `놓치면 ${(drift * k).toFixed(0)}m`, gx + 14, gy - 22, COL.bad, 'left', 600);
    label(ctx, '줄 잡음', hx - 12, hy + 4, COL.ok, 'right', 600);
  }
}

function diver(ctx, x, y) {
  ctx.fillStyle = '#e8eef1'; ctx.beginPath(); ctx.ellipse(x, y, 6, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1f2a33'; ctx.fillRect(x - 7, y + 15, 14, 16);
}

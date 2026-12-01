// 프리다이빙 부력(이해용): 슈트·웨이트·폐 공기가 깊이에 따라 눌리며 부력이 어떻게 바뀌는지, 몇 m부터 가라앉는지(중성 깊이).
// 단순 모형: 폐 공기와 슈트 기포는 수압에 반비례해 줄어든다(보일 법칙, 1기압 = 10m). 몸 자체는 약간 가라앉는 값으로 둔다.
// 숨 참기·몸 안전 계산은 하지 않는다.
import { spec } from '../js/gear.js';
import { shell, canvasStage, COL, label } from './common.js';
const suit = spec('diving', 'suit', 'thick_mm');
const S = await shell({
  title: '프리다이빙 부력',
  conds: [
    { id: 'suit', label: '슈트 두께', min: 0, max: 7, step: 0.5, unit: 'mm', def: suit?.value ?? 3, from: (v, i) => (suit ? null : v.sst?.[i] == null ? null : v.sst[i] >= 26 ? 1.5 : v.sst[i] >= 22 ? 3 : 5) },
    { id: 'wt', label: '웨이트', min: 0, max: 8, step: 0.5, unit: 'kg', def: 2 },
    { id: 'lung', label: '들이쉰 폐 공기', min: 3, max: 8, step: 0.5, unit: 'L', def: 6 },
    { id: 'body', label: '몸 자체(가라앉는 정도)', min: 2, max: 9, step: 0.5, unit: 'kg', def: 5.5 },
  ],
  hud: [{ id: 'surf', label: '수면에서', unit: 'kg' }, { id: 'neu', label: '중성 깊이', unit: 'm' }, { id: 'd30', label: '30m에서', unit: 'kg' }],
  note: '부력은 어림값입니다(슈트 1mm ≈ 0.9kg, 바닷물 기준 단순화). 보통 10m 전후에서 중성이 되게 웨이트를 맞추라고 배웁니다. 웨이트 조절은 강사와 함께 하십시오.',
});
const f = (V, d) => { const p = 1 / (1 + d / 10); return V.lung * p + V.suit * 0.9 * p - V.wt - V.body; };
const neutral = V => { if (f(V, 0) <= 0) return 0; if (f(V, 60) > 0) return null; let a = 0, b = 60; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; f(V, m) > 0 ? (a = m) : (b = m); } return a; };
const st = canvasStage();
let t0 = -1e9; document.getElementById('play').onclick = () => (t0 = performance.now());
st.onDraw((ctx, W, H) => {
  const V = S.V, nd = neutral(V), top = 150, bot = H - 40, D = 40, y = d => top + d / D * (bot - top);
  S.hud('surf', `${f(V, 0) >= 0 ? '+' : ''}${f(V, 0).toFixed(1)}`); S.hud('neu', nd == null ? '60+' : nd.toFixed(0)); S.hud('d30', f(V, 30).toFixed(1));
  S.warn(f(V, 0) < 0 ? '수면에서부터 가라앉습니다. 웨이트가 너무 무겁습니다.' : nd != null && nd < 5 ? '아주 얕은 곳에서 가라앉기 시작합니다. 올라올 때 힘이 많이 듭니다.' : '');
  ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, top, 0, bot); g.addColorStop(0, '#13708a'); g.addColorStop(1, '#03121a'); ctx.fillStyle = g; ctx.fillRect(0, top, W, bot - top);
  for (let d = 0; d <= D; d += 10) { ctx.strokeStyle = COL.line; ctx.beginPath(); ctx.moveTo(0, y(d)); ctx.lineTo(W, y(d)); ctx.stroke(); label(ctx, `${d}m`, 8, y(d) - 4, COL.fg3); }
  if (nd != null) { ctx.strokeStyle = COL.warn; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(0, y(nd)); ctx.lineTo(W, y(nd)); ctx.stroke(); ctx.setLineDash([]); label(ctx, `중성 깊이 약 ${nd.toFixed(0)}m: 여기부터 가라앉음`, W - 10, y(nd) - 6, COL.warn, 'right', 650); }
  // 부력 곡선(오른쪽): +는 뜨는 힘, -는 가라앉는 힘
  const gx = W * 0.68, sc = W * 0.025; ctx.strokeStyle = COL.fg3; ctx.beginPath(); ctx.moveTo(gx, top); ctx.lineTo(gx, bot); ctx.stroke();
  ctx.strokeStyle = COL.acc; ctx.lineWidth = 2; ctx.beginPath(); for (let d = 0; d <= D; d += 0.5) { const x = gx + f(V, d) * sc; d ? ctx.lineTo(x, y(d)) : ctx.moveTo(x, y(d)); } ctx.stroke(); ctx.lineWidth = 1;
  label(ctx, '← 가라앉음 | 뜸 →', gx, top - 8, COL.fg3, 'center');
  // 다이버: 내려갔다가 올라온다
  const T = (performance.now() - t0) / 1000, dive = T < 0 || T > 24 ? 0 : T < 12 ? T * 2.5 : (24 - T) * 2.5, dy = y(dive), dx = W * 0.32, net = f(V, dive);
  ctx.fillStyle = '#e8eef1'; ctx.beginPath(); ctx.ellipse(dx, dy, 6, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1f2a33'; ctx.fillRect(dx - 7, dy + 15, 14, 16);
  ctx.strokeStyle = net >= 0 ? COL.ok : COL.bad; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(dx + 18, dy); ctx.lineTo(dx + 18, dy - net * 6); ctx.stroke(); ctx.lineWidth = 1;
  label(ctx, `${dive.toFixed(0)}m · ${net >= 0 ? '뜨는 힘' : '가라앉는 힘'} ${Math.abs(net).toFixed(1)}kg`, dx + 26, dy + 4, net >= 0 ? COL.ok : COL.bad, 'left', 600);
});

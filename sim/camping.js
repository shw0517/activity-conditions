// 캠핑 밤(이해용): 오늘 밤 기온이 어떻게 내려가는지, 침낭 컴포트 온도와 비교, 이슬점에 가까워지는 시각(결로),
// 돌풍이 텐트를 얼마나 흔드는지. 몸 상태(저체온 등) 계산은 하지 않고 장비 표기와 예보만 비교한다.
import { spec } from '../js/gear.js';
import { shell, canvasStage, COL, label, leg, qs, bottomSafe } from './common.js';
const bag = spec('camping', 'bag', 'comfort_c');
const S = await shell({
  title: '캠핑 밤',
  conds: [
    { id: 'temp', label: '지금 기온', min: -25, max: 35, step: 0.5, unit: '°C', def: 8, from: (v, i) => v.temp[i] },
    { id: 'dew', label: '지금 이슬점', min: -30, max: 30, step: 0.5, unit: '°C', def: 3, from: (v, i) => v.dew?.[i] },
    { id: 'wind', label: '바람', min: 0, max: 20, step: 0.5, unit: 'm/s', def: 3, from: (v, i) => v.wind[i] },
    { id: 'gust', label: '돌풍', min: 0, max: 35, step: 0.5, unit: 'm/s', def: 8, from: (v, i) => Math.max(v.gust[i], v.wind[i]) },
    { id: 'bag', label: '침낭 컴포트 온도', min: -20, max: 20, step: 1, unit: '°C', def: bag?.value ?? 5 },
    { id: 'tent', label: '텐트가 버티는 돌풍(어림)', min: 8, max: 30, step: 1, unit: 'm/s', def: 15 },
  ],
  hud: [{ id: 'min', label: '밤 최저', unit: '°C' }, { id: 'bag', label: '침낭 여유', unit: '°C' }, { id: 'dew', label: '결로 시작', unit: '' }],
  note: '밤 기온은 고른 시각부터 14시간 예보입니다. 지금 기온·이슬점을 바꾸면 그만큼 곡선 전체를 옮깁니다. 침낭 컴포트 온도는 제조사 표기(ISO 23537 등) 기준이며, 매트 단열(R값)·옷·바람막이에 따라 크게 달라집니다. 텐트가 버티는 돌풍은 제품마다 달라 어림값입니다.',
});
// 처음 열 때 고른 시각이 새벽 3시~오후 5시면 오늘 저녁 18시부터 본다(밤 곡선이 보이게). 주소에 시각(t)이 있으면 그대로.
if (S.fc && !qs.get('t')) { const sel = S.root.querySelector('.cond-when select'), off = S.fc.offset;
  const opt = [...sel.options].find(o => { const h = new Date(S.fc.times[+o.value] + off * 1000).getUTCHours(); return h === 18; });
  const h0 = new Date(S.fc.times[S.i] + off * 1000).getUTCHours();
  if (opt && h0 >= 3 && h0 < 17) { sel.value = opt.value; sel.dispatchEvent(new Event('change')); } }
const st = canvasStage();
let burst = -1e9; document.getElementById('play').onclick = () => (burst = performance.now());
const parts = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random() }));
const drops = Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random() }));

function night(V) {
  const fc = S.fc, i0 = S.i, out = [];
  const dT = fc ? V.temp - fc.v.temp[i0] : 0, dD = fc && fc.v.dew?.[i0] != null ? V.dew - fc.v.dew[i0] : 0;
  for (let k = 0; k < 14; k++) {
    const i = i0 + k;
    if (fc && i < fc.times.length) out.push({ ms: fc.times[i], t: fc.v.temp[i] + dT, d: (fc.v.dew?.[i] ?? fc.v.temp[i] - 5) + dD, g: Math.max(fc.v.gust[i], fc.v.wind[i]) * (V.gust / Math.max(0.5, Math.max(fc.v.gust[i0], fc.v.wind[i0]))), rain: fc.v.rain?.[i] || 0 });
    else out.push({ ms: Date.now() + k * 3600e3, t: V.temp - 0.6 * k, d: V.dew - 0.2 * k, g: V.gust, rain: 0 });
  }
  return out;
}
const hh = ms => { const d = new Date(ms + (S.fc?.offset ?? 32400) * 1000); return d.getUTCHours(); };

st.onDraw((ctx, W, H, t, dt) => {
  const V = S.V, N = night(V), min = N.reduce((a, b) => (b.t < a.t ? b : a)), dewAt = N.find(x => x.t - x.d <= 1.5), maxG = Math.max(...N.map(x => x.g));
  const spare = V.bag - min.t;
  S.hud('min', min.t.toFixed(0)); S.hud('bag', spare <= 0 ? `+${(-spare).toFixed(0)}` : `-${spare.toFixed(0)}`); S.hud('dew', dewAt ? `${hh(dewAt.ms)}시쯤` : '없음');
  S.warn(maxG > V.tent ? `밤사이 돌풍 최대 ${maxG.toFixed(0)}m/s: 텐트가 버티는 어림(${V.tent}m/s)을 넘습니다. 바람 막힌 자리·팩·스트링을 다시 보십시오.` : spare > 0 ? `밤 최저 ${min.t.toFixed(0)}°C가 침낭 컴포트 온도(${V.bag}°C)보다 ${spare.toFixed(0)}°C 낮습니다. 더 따뜻한 침낭·매트·옷이 필요합니다.` : '');
  leg(`밤 최저 <b>${min.t.toFixed(0)}°C</b>(${hh(min.ms)}시쯤) · 침낭 컴포트 ${V.bag}°C → ${spare <= 0 ? `<b style="color:${COL.ok}">${(-spare).toFixed(0)}°C 여유</b>` : `<b style="color:${COL.bad}">${spare.toFixed(0)}°C 부족</b>`}<br>${dewAt ? `${hh(dewAt.ms)}시쯤 기온이 이슬점에 닿아 텐트 안팎에 물이 맺힙니다(환기 구멍을 여십시오).` : '밤새 이슬점과 거리가 있어 결로는 적겠습니다.'}`);
  ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, W, H);
  // 위: 텐트와 바람
  const sTop = innerWidth < 721 ? 150 : 110, BS = bottomSafe(H), sBot = Math.round(sTop + (BS - sTop) * 0.45), gy = sBot - 16, cx = W * 0.5;
  const sky = ctx.createLinearGradient(0, sTop, 0, sBot); sky.addColorStop(0, '#07101a'); sky.addColorStop(1, '#122332'); ctx.fillStyle = sky; ctx.fillRect(0, sTop, W, sBot - sTop);
  ctx.fillStyle = '#1b2a20'; ctx.fillRect(0, gy, W, sBot - gy);
  const T = (performance.now() - burst) / 1000, inBurst = T >= 0 && T < 4, gNow = inBurst ? maxG * Math.sin(Math.PI * T / 4) : V.wind + (V.gust - V.wind) * Math.max(0, Math.sin(t * 1.3) * Math.sin(t * 0.37)) ;
  const flex = Math.min(1.2, gNow / V.tent), wob = Math.sin(t * 9) * flex * 3;
  for (const p of parts) { p.x += (2 + gNow) * dt * 0.05; if (p.x > 1) { p.x -= 1; p.y = Math.random(); }
    const px = p.x * W, py = sTop + 6 + p.y * (gy - sTop - 10); ctx.strokeStyle = `rgba(255,255,255,${0.15 + Math.min(0.5, gNow / 30)})`; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 6 - gNow * 1.6, py); ctx.stroke(); }
  const tw = Math.min(150, W * 0.36), th = tw * 0.55, lean = flex * th * 0.35 + wob;
  ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.moveTo(cx - tw / 2 - 26, gy); ctx.lineTo(cx - tw * 0.1 + lean, gy - th); ctx.moveTo(cx + tw / 2 + 26, gy); ctx.lineTo(cx + tw * 0.1 + lean, gy - th); ctx.stroke();
  ctx.fillStyle = flex > 1 ? '#c7514f' : '#2f9e8f'; ctx.beginPath(); ctx.moveTo(cx - tw / 2, gy); ctx.quadraticCurveTo(cx - tw * 0.32 + lean * 0.6, gy - th * 1.05, cx + lean, gy - th); ctx.quadraticCurveTo(cx + tw * 0.32 + lean * 0.6, gy - th * 1.05, cx + tw / 2, gy); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.moveTo(cx - tw * 0.12, gy); ctx.lineTo(cx + lean * 0.6, gy - th * 0.62); ctx.lineTo(cx + tw * 0.12, gy); ctx.fill();
  if (dewAt && N.indexOf(dewAt) <= 1) for (const d of drops) { ctx.fillStyle = 'rgba(190,225,255,.75)'; ctx.beginPath(); ctx.arc(cx - tw * 0.4 + d.x * tw * 0.8 + lean * (1 - d.y) * 0.5, gy - 6 - d.y * th * 0.8, 1.6, 0, Math.PI * 2); ctx.fill(); }
  label(ctx, `바람 ${gNow.toFixed(1)}m/s${inBurst ? ' · 밤사이 최대 돌풍' : ''}`, 12, sTop + 18, flex > 1 ? COL.bad : '#e8eef1', 'left', 650);
  // 아래: 밤 기온 곡선
  const cTop = sBot + 34, cBot = BS, cl = 40, cr = W - 14;
  const lo = Math.min(min.t, V.bag, ...N.map(x => x.d)) - 2, hi = Math.max(...N.map(x => x.t)) + 2;
  const X = k => cl + k / (N.length - 1) * (cr - cl), Y = v => cBot - (v - lo) / (hi - lo) * (cBot - cTop);
  label(ctx, '밤 기온(°C)', cl, cTop - 12, COL.fg2, 'left', 650);
  ctx.strokeStyle = COL.line; for (let v = Math.ceil(lo / 5) * 5; v <= hi; v += 5) { ctx.beginPath(); ctx.moveTo(cl, Y(v)); ctx.lineTo(cr, Y(v)); ctx.stroke(); label(ctx, `${v}`, cl - 6, Y(v) + 4, COL.fg3, 'right'); }
  N.forEach((x, k) => { if (k % 2 === 0) label(ctx, `${hh(x.ms)}시`, X(k), cBot + 16, COL.fg3, 'center'); });
  ctx.strokeStyle = COL.warn; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(cl, Y(V.bag)); ctx.lineTo(cr, Y(V.bag)); ctx.stroke(); ctx.setLineDash([]); label(ctx, `침낭 컴포트 ${V.bag}°C`, cr, Y(V.bag) - 6, COL.warn, 'right', 600);
  ctx.strokeStyle = 'rgba(140,190,255,.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); N.forEach((x, k) => (k ? ctx.lineTo(X(k), Y(x.d)) : ctx.moveTo(X(k), Y(x.d)))); ctx.stroke();
  ctx.strokeStyle = COL.acc; ctx.lineWidth = 2.5; ctx.beginPath(); N.forEach((x, k) => (k ? ctx.lineTo(X(k), Y(x.t)) : ctx.moveTo(X(k), Y(x.t)))); ctx.stroke(); ctx.lineWidth = 1;
  label(ctx, '기온', X(0) + 4, Y(N[0].t) - 8, COL.acc, 'left', 650); label(ctx, '이슬점', X(0) + 4, Y(N[0].d) + 16, 'rgba(140,190,255,.9)', 'left', 600);
  const mk = N.indexOf(min); ctx.fillStyle = COL.acc; ctx.beginPath(); ctx.arc(X(mk), Y(min.t), 4, 0, Math.PI * 2); ctx.fill();
  if (dewAt) { const k = N.indexOf(dewAt); ctx.fillStyle = 'rgba(140,190,255,.9)'; ctx.beginPath(); ctx.arc(X(k), Y(dewAt.t), 4, 0, Math.PI * 2); ctx.fill(); label(ctx, '결로', X(k), Y(dewAt.t) - 10, 'rgba(140,190,255,.9)', 'center', 600); }
});

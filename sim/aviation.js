// 경비행기 측풍 착륙(이해용): 바람을 활주로 방향으로 나눠 측풍·정풍을 보이고, 비행기가 기수를 바람 쪽으로 틀어(크랩) 내려오는 모습.
import { spec } from '../js/gear.js';
import { shell, dn, D2R, canvasStage, COL, label, qs, leg } from './common.js';
const lim = spec('aviation', 'aircraft', 'xwind_kt');
const S = await shell({
  title: '측풍 착륙',
  conds: [
    { id: 'w', label: '바람', min: 0, max: 40, step: 1, unit: 'kt', def: 10, from: (v, i) => v.wind[i] * 1.944 },
    { id: 'g', label: '돌풍', min: 0, max: 50, step: 1, unit: 'kt', def: 15, from: (v, i) => Math.max(v.gust[i], v.wind[i]) * 1.944 },
    { id: 'dir', label: '바람이 오는 방향', min: 0, max: 350, step: 10, def: 270, fmt: d => `${dn(d)} ${String(d).padStart(3, '0')}°`, from: (v, i) => v.windDir[i] },
    { id: 'rwy', label: '활주로 방향', min: 10, max: 360, step: 10, def: +qs.get('rwy') || 360, fmt: d => `RWY ${String(Math.round(d / 10)).padStart(2, '0')} (${d}°)` },
    { id: 'lim', label: '내 기종 측풍 한계', min: 8, max: 30, step: 1, unit: 'kt', def: lim?.value || 15 },
    { id: 'vapp', label: '접근 속도', min: 45, max: 90, step: 1, unit: 'kt', def: 65 },
  ],
  hud: [{ id: 'xw', label: '측풍', unit: 'kt' }, { id: 'hw', label: '정풍(+)/배풍(-)', unit: 'kt' }, { id: 'crab', label: '틀어야 할 각', unit: '°' }],
  note: '측풍 = 바람 × sin(바람과 활주로 각도). 활주로 방향은 실제 공항 자료(AIP)로 맞추십시오. 판단은 교관·기종 교범과 METAR를 따르십시오.',
});
const st = canvasStage();
let t0 = 0; document.getElementById('play').onclick = () => (t0 = performance.now());
const parts = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random() }));
st.onDraw((ctx, W, H, t, dt) => {
  const V = S.V, ang = (V.dir - V.rwy) * D2R, xw = V.w * Math.sin(ang), hw = V.w * Math.cos(ang), gx = V.g * Math.sin(ang);
  const crab = Math.asin(Math.max(-1, Math.min(1, xw / V.vapp))) / D2R;
  S.hud('xw', `${Math.abs(xw).toFixed(0)} ${xw > 0.5 ? '오른쪽에서' : xw < -0.5 ? '왼쪽에서' : ''}`); S.hud('hw', hw.toFixed(0)); S.hud('crab', Math.abs(crab).toFixed(0));
  const over = Math.abs(gx) > V.lim || Math.abs(xw) > V.lim;
  S.warn(over ? `측풍(돌풍 포함 ${Math.abs(gx).toFixed(0)}kt)이 기종 한계 ${V.lim}kt를 넘습니다. 다른 활주로나 다른 시간을 고르십시오.` : hw < -5 ? `배풍 ${(-hw).toFixed(0)}kt. 착륙 거리가 크게 늘어납니다. 반대 방향 활주로를 쓰십시오.` : '');
  ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, W, H);
  // 화면 위쪽이 착륙 방향(활주로 방향)
  const cx = W / 2, rwTop = H * 0.18, rwBot = H * 0.52, rwW = Math.min(70, W * 0.16);
  ctx.fillStyle = '#1a242d'; ctx.fillRect(cx - rwW / 2, rwTop, rwW, rwBot - rwTop);
  ctx.strokeStyle = '#e8eef1'; ctx.setLineDash([14, 12]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, rwTop + 10); ctx.lineTo(cx, rwBot - 10); ctx.stroke(); ctx.setLineDash([]);
  for (let k = -3; k <= 3; k++) if (k) { ctx.fillStyle = '#e8eef1'; ctx.fillRect(cx + k * rwW / 8 - 2, rwBot - 26, 4, 18); }
  label(ctx, String(Math.round(V.rwy / 10)).padStart(2, '0'), cx, rwBot - 34, '#e8eef1', 'center', 700, 16);
  ctx.strokeStyle = COL.line; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(cx, rwBot); ctx.lineTo(cx, H); ctx.stroke(); ctx.setLineDash([]);
  // 바람 입자: 화면 기준 바람 방향(활주로 기준으로 돌린 각)
  const wa = (V.dir - V.rwy + 180) * D2R, vx = Math.sin(wa), vy = -Math.cos(wa);
  for (const p of parts) { p.x += vx * V.w * 0.0009 * 60 * dt; p.y += vy * V.w * 0.0009 * 60 * dt; if (p.x < 0) p.x += 1; if (p.x > 1) p.x -= 1; if (p.y < 0) p.y += 1; if (p.y > 1) p.y -= 1;
    ctx.strokeStyle = COL.acc; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.moveTo(p.x * W, p.y * H); ctx.lineTo(p.x * W - vx * (6 + V.w), p.y * H - vy * (6 + V.w)); ctx.stroke(); }
  ctx.globalAlpha = 1;
  // 비행기: 최종 접근선 위를 따라 올라가며, 마지막에 기수를 활주로 방향으로 편다
  const f = ((performance.now() - t0) / 7000) % 1.15, fy = Math.min(1, f), y = H * 0.98 - fy * (H * 0.98 - rwBot + 20);
  const decrab = fy > 0.85 ? (fy - 0.85) / 0.15 : 0, a = -crab * (1 - decrab) * D2R;
  ctx.save(); ctx.translate(cx, y); ctx.rotate(a); ctx.fillStyle = over ? COL.bad : '#f4f8fa';
  ctx.beginPath(); ctx.ellipse(0, 0, 5, 22, 0, 0, Math.PI * 2); ctx.fill();           // 동체
  ctx.fillRect(-30, -6, 60, 7);                                                    // 주날개
  ctx.fillRect(-11, 15, 22, 4);                                                    // 꼬리날개
  ctx.restore();
  leg(`바람 ${dn(V.dir)} ${V.dir}° ${V.w}kt (돌풍 ${V.g}kt)<br><b style="color:${over ? COL.bad : COL.ok}">측풍 ${Math.abs(xw).toFixed(0)}kt / 한계 ${V.lim}kt</b>`);
});

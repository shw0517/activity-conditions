// 서핑 세트(이해용): 너울 높이·주기로 파도가 무리(세트)로 들어오는 모습. 주기가 길수록 파도 사이가 길고 힘이 세다.
import { shell, dn, canvasStage, COL, label, qs, leg } from './common.js';
const sw = qs.get('sw') != null ? +qs.get('sw') : null;   // 해안에서 바다 쪽 방향(있으면 바람 방향을 온쇼어/오프쇼어로 읽는다)
const S = await shell({
  title: '서핑 세트',
  conds: [
    { id: 'h', label: '너울 높이', min: 0.2, max: 4, step: 0.1, unit: 'm', def: 1, from: (v, i) => v.swell?.[i] ?? v.wave?.[i] },
    { id: 'p', label: '주기', min: 3, max: 18, step: 1, unit: '초', def: 8, from: (v, i) => v.swellPeriod?.[i] ?? v.wavePeriod?.[i] },
    { id: 'w', label: '바람', min: 0, max: 15, step: 0.5, unit: 'm/s', def: 3, from: (v, i) => v.wind[i] },
    { id: 'dir', label: '바람이 오는 방향', min: 0, max: 355, step: 5, def: 270, fmt: d => `${dn(d)} ${d}°`, from: (v, i) => v.windDir[i] },
  ],
  hud: [{ id: 'gap', label: '파도 사이', unit: '초' }, { id: 'set', label: '세트 간격', unit: '초' }, { id: 'face', label: '면 높이(어림)', unit: 'm' }],
  note: '세트는 주기가 조금씩 다른 너울이 겹쳐 생깁니다. 면 높이는 너울 높이에서 어림한 값이고 지형에 따라 크게 다릅니다.',
});
const st = canvasStage();
st.onDraw((ctx, W, H, t) => {
  const V = S.V, L = 1.56 * V.p * V.p, c = 1.56 * V.p, setN = V.p < 7 ? 5 : V.p < 11 ? 7 : 9;
  S.hud('gap', V.p); S.hud('set', Math.round(setN * V.p)); S.hud('face', (V.h * (V.p >= 10 ? 1.6 : 1.25)).toFixed(1));
  const ang = sw == null ? null : Math.abs((((V.dir - sw) % 360) + 540) % 360 - 180), on = ang != null && ang <= 60, off = ang != null && ang >= 120;
  ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, W, H);
  const sea = H * 0.58, pxm = Math.min(70, H * 0.22 / Math.max(0.8, V.h)), span = 320, pxx = (W * 0.82) / span;
  const sky = ctx.createLinearGradient(0, 0, 0, sea); sky.addColorStop(0, '#0b1621'); sky.addColorStop(1, '#14303f'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, sea);
  ctx.fillStyle = '#3a3426'; ctx.beginPath(); ctx.moveTo(W * 0.8, H); ctx.lineTo(W, sea - 34); ctx.lineTo(W, H); ctx.fill();
  // 세트: 진폭이 무리 지어 커졌다 작아진다
  const yAt = x => { const m = x / pxx, ph = (m - c * t) / L, grp = 0.35 + 0.65 * Math.abs(Math.sin(Math.PI * ph / setN)), shoal = 1 + Math.max(0, (x - W * 0.5) / (W * 0.32)) * 0.9;
    return sea - Math.max(0, Math.cos(ph * 2 * Math.PI)) ** 3 * (V.h / 2) * pxm * 2 * grp * shoal * (on ? 0.9 + 0.1 * Math.sin(x / 9 + t * 7) : 1); };
  ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W * 0.86; x += 3) ctx.lineTo(x, yAt(x)); ctx.lineTo(W * 0.86, H); ctx.closePath();
  const g = ctx.createLinearGradient(0, sea - 80, 0, H); g.addColorStop(0, '#2bb7ad'); g.addColorStop(1, '#06222c'); ctx.fillStyle = g; ctx.fill();
  // 높이 눈금(1m)
  ctx.strokeStyle = COL.fg3; ctx.beginPath(); ctx.moveTo(14, sea); ctx.lineTo(14, sea - pxm); ctx.moveTo(10, sea - pxm); ctx.lineTo(18, sea - pxm); ctx.moveTo(10, sea); ctx.lineTo(18, sea); ctx.stroke();
  label(ctx, '1m', 22, sea - pxm + 4, COL.fg3);
  // 부서지는 거품
  for (let x = W * 0.68; x < W * 0.86; x += 5) { const y = yAt(x); if (y < sea - V.h * pxm * 0.9) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(x, y + 2, 2.5 + Math.random() * 2.5, 0, Math.PI * 2); ctx.fill(); } }
  leg(`<b style="color:${on ? COL.warn : off ? COL.ok : COL.fg2}">${on ? '바다에서 부는 바람 → 파도 면이 흐트러짐' : off ? '← 육지에서 부는 바람 → 파도 면이 깨끗함' : `바람 ${dn(V.dir)}쪽에서 ${V.w}m/s`}</b><br>${V.p < 5 ? '주기 짧음: 힘이 약하고 흐트러짐' : V.p < 6 ? '강습·연습용 주기' : V.p < 10 ? '정돈된 파도(중급까지 무난)' : '긴 주기: 힘이 세고 조류 강해짐'}`);
});

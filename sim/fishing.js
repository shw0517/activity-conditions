// 낚시 찌 흐름·물때(이해용): 던진 찌가 조류·바람에 몇 분 동안 어디로 흘러가는지(위에서 본 그림)와,
// 오늘 물때(밀물·썰물) 곡선에서 지금이 어디쯤인지.
// 단순 모형: 찌는 표층 조류 + 바람의 약 2%로 흐른다. 조위는 해양 모델 값(Copernicus Marine)이라 항구 조석표와 다를 수 있다.
import { shell, canvasStage, COL, label, leg, dn, D2R, qs, bottomSafe } from './common.js';
const sw = qs.get('sw') != null ? +qs.get('sw') : null;   // 해안에서 바다 쪽 방향
const S = await shell({
  title: '찌 흐름·물때',
  conds: [
    { id: 'cur', label: '조류 세기', min: 0, max: 1.5, step: 0.05, unit: 'm/s', def: 0.15, from: (v, i) => v.current?.[i] },
    { id: 'cdir', label: '조류가 흐르는 쪽', min: 0, max: 355, step: 5, def: 90, fmt: d => `${dn(d)}쪽 ${d}°`, from: (v, i) => v.currentDir?.[i] },
    { id: 'wind', label: '바람', min: 0, max: 20, step: 0.5, unit: 'm/s', def: 4, from: (v, i) => v.wind[i] },
    { id: 'wdir', label: '바람이 오는 방향', min: 0, max: 355, step: 5, def: 315, fmt: d => `${dn(d)} ${d}°`, from: (v, i) => v.windDir[i] },
    { id: 'sea', label: '바다 쪽 방향', min: 0, max: 355, step: 5, def: sw ?? 90, fmt: d => `${dn(d)} ${d}°` },
    { id: 'cast', label: '던지는 거리', min: 5, max: 80, step: 1, unit: 'm', def: 30 },
    { id: 'mins', label: '흘리는 시간', min: 1, max: 20, step: 1, unit: '분', def: 5 },
  ],
  hud: [{ id: 'drift', label: '찌 흐름', unit: 'm' }, { id: 'side', label: '흐르는 쪽', unit: '' }, { id: 'tide', label: '물때', unit: '' }],
  note: '찌는 표층 조류 + 바람의 약 2%로 흐른다고 둔 어림입니다. 조류는 해양 모델 값이라 방파제·갯바위 주변 실제 흐름과 크게 다를 수 있습니다. 조위도 모델 값이니 항구 조석표(국립해양조사원)로 확인하십시오.',
});
const st = canvasStage();
let t0 = -1e9; document.getElementById('play').onclick = () => (t0 = performance.now());
const hhmm = ms => { const d = new Date(ms + (S.fc?.offset ?? 32400) * 1000); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };

function tideInfo() {
  const fc = S.fc, i0 = S.i; const tide = fc?.v.tide; if (!tide || tide[i0] == null) return null;
  const from = Math.max(0, i0 - 12), to = Math.min(tide.length - 1, i0 + 12), pts = [];
  for (let i = from; i <= to; i++) if (tide[i] != null) pts.push({ i, ms: fc.times[i], h: tide[i] });
  const ext = []; for (let k = 1; k < pts.length - 1; k++) { const a = pts[k - 1].h, b = pts[k].h, c = pts[k + 1].h; if (b >= a && b > c) ext.push({ ...pts[k], hi: true }); if (b <= a && b < c) ext.push({ ...pts[k], hi: false }); }
  const rising = (tide[i0 + 1] ?? tide[i0]) > (tide[i0 - 1] ?? tide[i0]);
  const next = ext.find(e => e.i > i0);
  return { pts, ext, rising, next, now: tide[i0] };
}

st.onDraw((ctx, W, H, t) => {
  const V = S.V, sec = V.mins * 60, wTo = (V.wdir + 180) * D2R;
  const ve = V.cur * Math.sin(V.cdir * D2R) + 0.02 * V.wind * Math.sin(wTo), vn = V.cur * Math.cos(V.cdir * D2R) + 0.02 * V.wind * Math.cos(wTo);
  // 화면: 위 = 바다 쪽(sea 방향), 아래 = 내가 선 해안
  const rel = (e, n) => { const b = V.sea * D2R; return { x: e * Math.cos(b) - n * Math.sin(b), y: e * Math.sin(b) + n * Math.cos(b) }; };   // x: 오른쪽, y: 바다 쪽
  const d = rel(ve * sec, vn * sec), dist = Math.hypot(d.x, d.y);
  const side = dist < 2 ? '거의 제자리' : Math.abs(d.x) > Math.abs(d.y) ? (d.x > 0 ? '오른쪽' : '왼쪽') : d.y > 0 ? '먼바다 쪽' : '발밑 쪽';
  const T = tideInfo();
  S.hud('drift', dist.toFixed(0)); S.hud('side', side); S.hud('tide', T ? (T.rising ? '들물' : '날물') : '-');
  S.warn(dist > 60 ? `${V.mins}분에 ${dist.toFixed(0)}m 흐릅니다. 찌가 빨리 흘러 채비가 뜨거나 옆 사람과 엉킬 수 있습니다.` : d.y < -V.cast * 0.6 ? '찌가 발밑으로 밀려옵니다(바다에서 부는 바람·밀려오는 흐름). 갯바위에 걸리기 쉽습니다.' : '');
  leg(`던진 찌는 ${V.mins}분 동안 <b>${side} ${dist.toFixed(0)}m</b> 흐릅니다(조류 ${V.cur.toFixed(2)}m/s ${dn(V.cdir)}쪽 + 바람 ${V.wind}m/s).${T ? `<br>지금 <b>${T.rising ? '들물(물 들어오는 중)' : '날물(물 빠지는 중)'}</b>${T.next ? ` · ${T.next.hi ? '만조' : '간조'} ${hhmm(T.next.ms)}` : ''}` : '<br>이 지점은 조위 자료가 없습니다.'}${sw == null ? '<br><small>바다 쪽 방향은 조건에서 맞추십시오.</small>' : ''}`);
  ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, W, H);
  const mob = innerWidth < 721, top = mob ? 150 : 110, BS = bottomSafe(H), mapBot = Math.round(top + (BS - top) * (T ? 0.58 : 1)), shoreY = mapBot - 30, ax = W / 2;
  const span = Math.max(V.cast + Math.max(0, d.y) + 20, Math.abs(d.x) * 1.2 + 20, 60), sc = Math.min((shoreY - top - 20) / span, (W / 2 - 20) / Math.max(30, Math.abs(d.x) + 15));
  const sea = ctx.createLinearGradient(0, top, 0, shoreY); sea.addColorStop(0, '#0a2433'); sea.addColorStop(1, '#14495a'); ctx.fillStyle = sea; ctx.fillRect(0, top, W, shoreY - top);
  ctx.fillStyle = '#2a2a22'; ctx.beginPath(); ctx.moveTo(0, shoreY); for (let x = 0; x <= W; x += 10) ctx.lineTo(x, shoreY + Math.sin(x / 37) * 4 + Math.sin(x / 13) * 2); ctx.lineTo(W, mapBot); ctx.lineTo(0, mapBot); ctx.fill();
  // 흐름 입자(화면 기준으로 돌린 찌 흐름 방향)
  const ux = dist ? d.x / dist : 0, uy = dist ? d.y / dist : 0;
  ctx.strokeStyle = 'rgba(255,255,255,.18)';
  for (let k = 0; k < 40; k++) { const fx = ((k * 0.137 + t * 0.03 * (0.3 + V.cur)) % 1), fy = (k * 0.61) % 1; const px = ((fx * W + ux * t * 30 * V.cur) % W + W) % W, py = top + ((fy * (shoreY - top) - uy * t * 30 * V.cur) % (shoreY - top) + (shoreY - top)) % (shoreY - top); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - ux * 10, py + uy * 10); ctx.stroke(); }
  // 사람·찌
  const cast = { x: ax, y: shoreY - V.cast * sc };
  ctx.fillStyle = '#e8eef1'; ctx.beginPath(); ctx.arc(ax, shoreY + 8, 6, 0, Math.PI * 2); ctx.fill();
  const k = Math.min(1, Math.max(0, (performance.now() - t0) / 6000)), fx = cast.x + d.x * sc * (t0 < 0 ? 1 : k), fy = cast.y - d.y * sc * (t0 < 0 ? 1 : k);
  ctx.strokeStyle = 'rgba(232,238,241,.35)'; ctx.beginPath(); ctx.moveTo(ax, shoreY + 2); ctx.quadraticCurveTo((ax + fx) / 2, (shoreY + fy) / 2 + 10, fx, fy); ctx.stroke();
  ctx.strokeStyle = COL.warn; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.moveTo(cast.x, cast.y); ctx.lineTo(cast.x + d.x * sc, cast.y - d.y * sc); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(cast.x, cast.y, 4, 0, Math.PI * 2); ctx.fill(); label(ctx, '던진 곳', cast.x + 8, cast.y + 4, COL.fg3);
  ctx.fillStyle = '#ff5a3d'; ctx.beginPath(); ctx.arc(fx, fy, 6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(fx - 1, fy - 12, 2, 7);
  label(ctx, `${V.mins}분 뒤`, cast.x + d.x * sc + 10, cast.y - d.y * sc - 8, COL.warn, 'left', 650);
  label(ctx, `↑ 바다 쪽 (${dn(V.sea)})`, 12, top + 18, COL.fg2, 'left', 600);
  // 물때 곡선
  if (!T) return;
  const cTop = mapBot + 34, cBot = BS, cl = 40, cr = W - 14;
  const hs = T.pts.map(p => p.h), lo = Math.min(...hs) - 0.1, hi = Math.max(...hs) + 0.1, n = T.pts.length;
  const X = j => cl + j / (n - 1) * (cr - cl), Y = h => cBot - (h - lo) / (hi - lo) * (cBot - cTop);
  label(ctx, '물때(조위, m)', cl, cTop - 12, COL.fg2, 'left', 650);
  ctx.fillStyle = 'rgba(53,208,196,.12)'; ctx.beginPath(); ctx.moveTo(X(0), cBot); T.pts.forEach((p, j) => ctx.lineTo(X(j), Y(p.h))); ctx.lineTo(X(n - 1), cBot); ctx.fill();
  ctx.strokeStyle = COL.acc; ctx.lineWidth = 2; ctx.beginPath(); T.pts.forEach((p, j) => (j ? ctx.lineTo(X(j), Y(p.h)) : ctx.moveTo(X(j), Y(p.h)))); ctx.stroke(); ctx.lineWidth = 1;
  for (const e of T.ext) { const j = T.pts.findIndex(p => p.i === e.i); label(ctx, `${e.hi ? '만조' : '간조'} ${hhmm(e.ms)}`, X(j), e.hi ? Y(e.h) - 8 : Y(e.h) + 16, e.hi ? COL.fg : COL.fg2, 'center', 600); }
  const jn = T.pts.findIndex(p => p.i === S.i); if (jn >= 0) { ctx.strokeStyle = COL.warn; ctx.beginPath(); ctx.moveTo(X(jn), cTop); ctx.lineTo(X(jn), cBot); ctx.stroke(); ctx.fillStyle = COL.warn; ctx.beginPath(); ctx.arc(X(jn), Y(T.now), 4, 0, Math.PI * 2); ctx.fill(); label(ctx, '고른 시각', X(jn) + 6, cTop + 10, COL.warn, 'left', 600); }
});

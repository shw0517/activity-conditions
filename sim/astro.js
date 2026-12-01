// 별 사진 노출 미리보기(이해용): 초점 거리·노출 시간에 따라 별이 점으로 찍히는지 선으로 늘어나는지, 달·구름이 하늘을 얼마나 밝히는지.
import { spec } from '../js/gear.js';
import { moonIllum, moonPos } from '../js/engine/astro.js';
import { shell, place, canvasStage, COL, leg } from './common.js';
const pitch = spec('astrophoto', 'camera', 'pitch_um'), crop = spec('astrophoto', 'camera', 'crop'), fl = spec('astrophoto', 'lens', 'focal'), ap = spec('astrophoto', 'lens', 'aperture');
const moonAt = (fc, i) => { const ms = fc.times[i], m = moonPos(ms, place.lat, place.lon); return m.altitude > 0 ? Math.round(moonIllum(ms) * 100) : 0; };
const S = await shell({
  title: '별 사진 노출',
  conds: [
    { id: 'fl', label: '초점 거리', min: 10, max: 85, step: 1, unit: 'mm', def: fl?.value || 20 },
    { id: 'crop', label: '센서(크롭 배율)', min: 1, max: 2, step: 0.1, unit: '', def: crop?.value || 1, fmt: x => (x === 1 ? '풀프레임' : `크롭 ${x}`) },
    { id: 'N', label: '조리개', min: 1.2, max: 5.6, step: 0.1, unit: '', def: ap?.value || 1.8, fmt: x => `F${x}` },
    { id: 'exp', label: '노출 시간', min: 1, max: 120, step: 1, unit: '초', def: 15 },
    { id: 'cloud', label: '구름', min: 0, max: 100, step: 5, unit: '%', def: 10, from: (v, i) => v.cloud[i] },
    { id: 'moon', label: '떠 있는 달 밝기', min: 0, max: 100, step: 5, unit: '%', def: 0, from: (v, i, fc) => moonAt(fc, i) },
  ],
  hud: [{ id: 'npf', label: '별이 점으로(NPF)', unit: '초' }, { id: 'look', label: '이 노출이면', unit: '' }, { id: 'fov', label: '화각', unit: '°' }],
  note: 'NPF 규칙: 최대 노출(초) = (35×조리개 + 30×화소 크기㎛) ÷ 초점 거리. 별 위치는 예시로 뿌린 것이고 실제 하늘은 시뮬 하늘 보기(3D)에서 봅니다.',
});
const st = canvasStage();
let rnd = 7; const R = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
const stars = Array.from({ length: 1400 }, () => ({ x: R(), y: R(), m: R() ** 3, c: R() }));
st.onDraw((ctx, W, H, t) => {
  const V = S.V, pu = pitch?.value || 5.9, npf = (35 * V.N + 30 * pu) / V.fl, fov = 2 * Math.atan(36 / V.crop / (2 * V.fl)) * 180 / Math.PI;
  const trail = V.exp / npf;
  S.hud('npf', npf.toFixed(1)); S.hud('fov', Math.round(fov)); S.hud('look', trail <= 1 ? '점' : trail <= 2 ? '살짝 늘어짐' : '선(궤적)');
  // 하늘 밝기: 달이 밝을수록, 노출이 길수록, 조리개가 밝을수록 밝아진다
  const sky = Math.min(1, (V.moon / 100) * 0.55 + V.exp / 600 * (2.8 / V.N) ** 2);
  const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, `rgb(${8 + sky * 60},${12 + sky * 70},${24 + sky * 90})`); bg.addColorStop(1, `rgb(${14 + sky * 80},${16 + sky * 70},${22 + sky * 60})`);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // 은하수 띠(달이 밝으면 묻힌다)
  const mw = Math.max(0, 0.55 - V.moon / 140) * (1 - V.cloud / 120);
  if (mw > 0.03) { ctx.save(); ctx.translate(W * 0.5, H * 0.55); ctx.rotate(-0.9); const g = ctx.createLinearGradient(0, -90, 0, 90); g.addColorStop(0, 'rgba(255,240,220,0)'); g.addColorStop(0.5, `rgba(255,240,220,${mw * 0.35})`); g.addColorStop(1, 'rgba(255,240,220,0)'); ctx.fillStyle = g; ctx.fillRect(-W, -90, W * 2, 180); ctx.restore(); }
  // 별: 노출 동안 지구 자전으로 그리는 호(화면 아래 바깥 북극 쪽을 중심으로 돈다고 단순화)
  const cx = W * 0.5, cy = H * 1.6, degPerSec = 360 / 86164, pxPerDeg = W / fov, dA = V.exp * degPerSec * (pxPerDeg / (H * 1.2)) * (Math.PI / 180) * 60;
  const limMag = 0.15 + 0.5 * (V.exp / 30) ** 0.5 * (2.8 / V.N) - sky * 0.4;
  ctx.lineCap = 'round';
  for (const s of stars) { if (s.m > limMag) continue; const x = s.x * W, y = s.y * H * 0.9, r = Math.hypot(x - cx, y - cy), a0 = Math.atan2(y - cy, x - cx);
    const b = Math.max(0.15, 1 - s.m / Math.max(0.01, limMag)), col = s.c < 0.15 ? '255,210,170' : s.c > 0.85 ? '190,215,255' : '255,255,255';
    ctx.strokeStyle = `rgba(${col},${b})`; ctx.lineWidth = 0.8 + (1 - s.m) * 1.6;
    ctx.beginPath(); ctx.arc(cx, cy, r, a0, a0 + Math.max(0.0004, dA * (V.fl / 20)), false); ctx.stroke(); }
  // 구름: 흐르며 별을 가린다
  if (V.cloud > 0) for (let k = 0; k < 7; k++) { const x = ((k * 0.19 + t * 0.012) % 1.3 - 0.15) * W, y = (0.15 + (k % 4) * 0.2) * H; const g = ctx.createRadialGradient(x, y, 10, x, y, W * 0.35); g.addColorStop(0, `rgba(${90 + sky * 80},${96 + sky * 80},${110 + sky * 70},${V.cloud / 110})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  // 땅
  ctx.fillStyle = '#05080b'; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 8) ctx.lineTo(x, H * 0.88 - Math.sin(x / 60) * 14 - Math.sin(x / 23) * 6); ctx.lineTo(W, H); ctx.fill();
  leg(`<b style="color:${trail <= 1 ? COL.ok : COL.warn}">${V.fl}mm F${V.N} ${V.exp}초 · ${trail <= 1 ? '별이 점으로 찍힘' : `최대 ${npf.toFixed(0)}초를 넘어 별이 늘어남`}</b>${V.moon > 30 ? `<br>달 밝기 ${V.moon}%: 하늘이 밝아 은하수가 묻힘` : ''}`);
});

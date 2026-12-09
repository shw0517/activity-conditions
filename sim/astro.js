// 은하수 촬영 미리보기(이해용): 이 장소·이 시각에 고른 방향으로 이 렌즈를 겨누면 실제 하늘이 사진 틀에 어떻게 들어오는지.
// 별·은하수 그림은 NASA SVS Deep Star Maps 2020(Gaia DR2) 적도 좌표 지도를 그 시각 하늘로 돌려 찍어 낸다(가짜로 뿌린 별 아님).
// 노출 시간 동안 지구가 도는 만큼 여러 번 겹쳐 찍어 별 궤적을 만들고, 달·박명·구름 밝기를 더한다.
// 좌표 변환은 세차(약 0.35°)·대기 굴절을 무시한 단순 계산이다.
import { spec } from '../js/gear.js';
import { sunAlt, moonPos, moonIllum, gcPos, galacticToHorizon } from '../js/engine/astro.js';
import { shell, place, canvasStage, COL, label, leg, dn, D2R, bottomSafe } from './common.js';
const pitchUm = spec('astrophoto', 'camera', 'pitch_um'), crop = spec('astrophoto', 'camera', 'crop'), fl = spec('astrophoto', 'lens', 'focal'), ap = spec('astrophoto', 'lens', 'aperture');
const S = await shell({
  title: '은하수 촬영 미리보기',
  conds: [
    { id: 'az', label: '카메라 방향', min: 0, max: 359, step: 1, def: 180, fmt: d => `${dn(d)} ${d}°` },
    { id: 'alt', label: '카메라 올려 본 각', min: 0, max: 85, step: 1, def: 20, unit: '°' },
    { id: 'roll', label: '세로 사진', min: 0, max: 1, step: 1, def: 0, fmt: x => (x ? '세로' : '가로') },
    { id: 'fl', label: '초점 거리', min: 10, max: 85, step: 1, unit: 'mm', def: fl?.value || 20 },
    { id: 'crop', label: '센서(크롭 배율)', min: 1, max: 2, step: 0.1, unit: '', def: crop?.value || 1, fmt: x => (x === 1 ? '풀프레임' : `크롭 ${x}`) },
    { id: 'N', label: '조리개', min: 1.2, max: 5.6, step: 0.1, unit: '', def: ap?.value || 1.8, fmt: x => `F${x}` },
    { id: 'exp', label: '노출 시간', min: 1, max: 120, step: 1, unit: '초', def: 15 },
    { id: 'iso', label: 'ISO', min: 800, max: 12800, step: 400, unit: '', def: 3200 },
    { id: 'cloud', label: '구름', min: 0, max: 100, step: 5, unit: '%', def: 10, from: (v, i) => v.cloud[i] },
  ],
  hud: [{ id: 'npf', label: '별이 점으로(NPF)', unit: '초' }, { id: 'look', label: '이 노출이면', unit: '' }, { id: 'gc', label: '은하수 중심', unit: '' }],
  note: 'NPF 규칙: 최대 노출(초) = (35×조리개 + 30×화소 크기㎛) ÷ 초점 거리. 밝기는 노출·조리개·ISO로 어림한 미리보기라 실제 카메라와 다릅니다. 땅·산 모양은 그리지 않았습니다(지평선 아래는 검게).',
  credit: '별 지도 NASA SVS Deep Star Maps 2020 (Gaia DR2: ESA/Gaia/DPAC) · 천체 계산 astronomy-engine',
});
const A = window.Astronomy;
const st = canvasStage();

// 별 지도: 2048×1024로 줄여 픽셀 값을 들고 있는다
const MAP = await new Promise(ok => {
  const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 2048, 1024); ok({ d: x.getImageData(0, 0, 2048, 1024).data, w: 2048, h: 1024 }); }; im.onerror = () => ok(null); im.src = '../vendor/sky/starmap_4k.jpg';
});
// 별 지도는 3D 화면용으로 어둡게 맞춰져 있어 사진처럼 보이게 밝기 곡선을 준다
const LUT = new Float32Array(256).map((_, v) => Math.max(0, Math.min(255, 255 * (v / 255) ** 0.58 * 1.38 - 14)));
const lat = place.lat * D2R, sinLat = Math.sin(lat), cosLat = Math.cos(lat);
const msNow = () => (S.fc ? S.fc.times[S.i] : Date.now()) + extraMs;
let extraMs = 0;
const lstDeg = ms => (A.SiderealTime(new Date(ms)) * 15 + place.lon + 360) % 360;

// 사진 한 장 계산(바뀔 때만)
const off = document.createElement('canvas'), octx = off.getContext('2d');
let frame = null, dirty = true, busy = false;
S.onChange(() => { dirty = true; });
function render(W, H, quick) {
  const V = S.V, ms = msNow();
  const sensW = 36 / V.crop, sensH = 24 / V.crop, portrait = V.roll === 1;
  const hfov = 2 * Math.atan((portrait ? sensH : sensW) / 2 / V.fl), vfov = 2 * Math.atan((portrait ? sensW : sensH) / 2 / V.fl);
  const aspect = Math.tan(hfov / 2) / Math.tan(vfov / 2);
  const availH = bottomSafe(H) - (innerWidth < 721 ? 150 : 110) - 24, availW = W - 24;
  let fw = Math.min(availW, availH * aspect), fh = fw / aspect;
  const rs = quick ? 0.5 : 1, rw = Math.max(60, Math.round(fw * rs)), rh = Math.max(40, Math.round(fh * rs));
  off.width = rw; off.height = rh;
  const img = octx.createImageData(rw, rh), out = img.data;
  // 카메라 축(동·북·위)
  const az = V.az * D2R, al = V.alt * D2R;
  const f = [Math.sin(az) * Math.cos(al), Math.cos(az) * Math.cos(al), Math.sin(al)], r = [Math.cos(az), -Math.sin(az), 0], u = [-Math.sin(az) * Math.sin(al), -Math.cos(az) * Math.sin(al), Math.cos(al)];
  const tx = Math.tan(hfov / 2), ty = Math.tan(vfov / 2);
  // 밝기: 기준(20mm F1.8 15초 ISO3200)을 1로
  const gain = (V.exp / 15) * (1.8 / V.N) ** 2 * (V.iso / 3200);
  const sAlt = sunAlt(ms, place.lat, place.lon), mp = moonPos(ms, place.lat, place.lon), mi = moonIllum(ms);
  const twi = sAlt > -18 ? Math.min(1, ((sAlt + 18) / 12) ** 2) : 0, moonUp = mp.altitude > 0 ? mi * Math.min(1, mp.altitude / 15 + 0.2) : 0;
  const glow = (0.02 + twi * 0.9 + moonUp * 0.45) * gain;
  const cl = V.cloud / 100;
  // 노출 동안 겹쳐 찍는 횟수: 궤적 길이(화면 픽셀)만큼
  const rotDeg = V.exp * 360 / 86164, pxPerDeg = rw / (hfov / D2R), K = quick ? 1 : Math.max(1, Math.min(18, Math.ceil(rotDeg * pxPerDeg)));
  const L0 = lstDeg(ms), mw = MAP?.w, mh = MAP?.h, md = MAP?.d;
  const mvx = Math.sin(mp.azimuth * D2R) * Math.cos(mp.altitude * D2R), mvy = Math.cos(mp.azimuth * D2R) * Math.cos(mp.altitude * D2R), mvz = Math.sin(mp.altitude * D2R);
  for (let py = 0; py < rh; py++) {
    const y = (1 - 2 * (py + 0.5) / rh) * ty;
    for (let px = 0; px < rw; px++) {
      const x = (2 * (px + 0.5) / rw - 1) * tx;
      let e = f[0] + x * r[0] + y * u[0], n = f[1] + x * r[1] + y * u[1], z = f[2] + x * r[2] + y * u[2];
      const len = Math.hypot(e, n, z); e /= len; n /= len; z /= len;
      const o = (py * rw + px) * 4;
      if (z < 0) { const g = Math.max(0, 6 + z * 30) * (1 + glow * 4); out[o] = g * 1.1; out[o + 1] = g; out[o + 2] = g * 0.9; out[o + 3] = 255; continue; }
      // 지평 → 적도(적위, 시간각)
      const sinDec = sinLat * z + cosLat * n, dec = Math.asin(sinDec);
      const ha = Math.atan2(-e, cosLat * z - sinLat * n) / D2R;
      let R = 0, G = 0, B = 0;
      if (md) for (let k = 0; k < K; k++) {
        const ra = ((L0 + (K > 1 ? k / (K - 1) - 0.5 : 0) * rotDeg - ha) % 360 + 360) % 360;
        let uu = 0.5 - ra / 360; uu -= Math.floor(uu);
        const vv = (90 - dec / D2R) / 180;
        const i = ((Math.min(mh - 1, (vv * mh) | 0) * mw) + ((uu * mw) | 0)) * 4;
        const r0 = LUT[md[i]], g0 = LUT[md[i + 1]], b0 = LUT[md[i + 2]]; if (r0 > R) R = r0; if (g0 > G) G = g0; if (b0 > B) B = b0;
      }
      // 대기: 지평선 쪽이 흐리고 밝다
      const air = 1 / Math.max(0.08, z + 0.05);
      const ext = Math.exp(-0.06 * air);
      const sg = Math.min(1, Math.pow(gain, 0.6));
      R = R * ext * sg * 1.15; G = G * ext * sg * 1.15; B = B * ext * sg * 1.15;
      // 하늘 빛(박명·달) + 달 가까운 쪽이 더 밝게 + 구름(빛을 받아 회색, 별을 가림)
      const near = moonUp ? Math.max(0, e * mvx + n * mvy + z * mvz) ** 8 * moonUp * gain * 2 : 0;
      const sky = Math.min(1, glow + near + 0.05 * Math.min(4, air) * glow);
      const cloud = cl > 0 ? cl * (0.55 + 0.45 * Math.sin(e * 9 + n * 7 + z * 5) * Math.cos(e * 4 - n * 11)) : 0;
      const cf = Math.max(0, Math.min(1, cloud));
      R = R * (1 - cf) + sky * 120 + cf * (14 + sky * 140);
      G = G * (1 - cf) + sky * 140 + cf * (15 + sky * 140);
      B = B * (1 - cf) + sky * 185 + cf * (18 + sky * 150);
      out[o] = R; out[o + 1] = G; out[o + 2] = B; out[o + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  // 화면에서 사진 틀 위치와, 표시할 천체(틀 안이면)
  const proj = (azD, altD) => {
    const a = azD * D2R, b = altD * D2R, d = [Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), Math.sin(b)];
    const df = d[0] * f[0] + d[1] * f[1] + d[2] * f[2]; if (df <= 0.05) return null;
    const X = (d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / df / tx, Y = (d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / df / ty;
    return Math.abs(X) <= 1.05 && Math.abs(Y) <= 1.05 ? [X, Y] : null;
  };
  const gc = gcPos(ms, place.lat, place.lon), band = [];
  for (let l = 0; l <= 360; l += 2) { const h = galacticToHorizon(l, 0, ms, place.lat, place.lon); band.push(h.altitude > 0 ? proj(h.azimuth, h.altitude) : null); }
  frame = { band, best: bestBand(ms), fw, fh, gcIn: proj(gc.azimuth, gc.altitude), moonIn: mp.altitude > -1 ? proj(mp.azimuth, mp.altitude) : null, gc, mp, mi, sAlt, ms, K, hfov, vfov };
}

// 은하수 띠에서 밝은 곳(은하 경도, 밝기 무게). 겨울처럼 중심이 안 뜨는 밤에도 보이는 쪽을 고른다.
const BAND = [[0, '은하수 중심(궁수자리)', 1], [20, '방패자리', 0.8], [-25, '전갈자리', 0.85], [75, '백조자리', 0.6], [120, '카시오페이아', 0.35], [165, '마차부자리', 0.28], [205, '오리온·외뿔소', 0.3], [285, '용골자리', 0.75]];
function bestBand(ms) {
  let best = null;
  for (const [l, name, w] of BAND) { const h = galacticToHorizon(l, 0, ms, place.lat, place.lon); if (h.altitude < 8) continue; const sc = w * Math.min(1, h.altitude / 25); if (!best || sc > best.sc) best = { l, name, sc, az: h.azimuth, alt: h.altitude }; }
  return best;
}
let playT0 = 0;
document.getElementById('aim').onclick = () => {
  const b = bestBand(msNow());
  if (!b) { S.warn('이 시각엔 은하수 띠가 거의 지평선 근처입니다. 다른 시각을 고르거나 "밤 흐름"으로 보십시오.'); setTimeout(() => S.warn(''), 4000); return; }
  setV('az', Math.round(b.az / 5) * 5 % 360); setV('alt', Math.max(0, Math.min(85, Math.round(b.alt - (frame ? frame.vfov / D2R * 0.15 : 5)))));
};
function setV(id, v) { const el = S.root.querySelector(`[data-c="${id}"]`); el.value = v; el.dispatchEvent(new Event('input')); }
document.getElementById('play').onclick = () => { playT0 = playT0 ? 0 : performance.now(); if (!playT0) { extraMs = 0; dirty = true; } };
// 처음: 은하수 중심이 떠 있으면 그쪽을 본다
{ const b = bestBand(msNow()); if (b) { setV('az', Math.round(b.az / 5) * 5 % 360); setV('alt', Math.max(0, Math.round(b.alt - 8))); } }

const fmtT = ms => { const d = new Date(ms + (S.fc?.offset || 32400) * 1000); return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
st.onDraw((ctx, W, H) => {
  const V = S.V;
  let quick = false;
  if (playT0) { const k = (performance.now() - playT0) / 12000; extraMs = Math.floor(k * 10 * 3600e3 / 600e3) * 600e3; if (k >= 1) { playT0 = 0; extraMs = 0; } dirty = true; quick = !!playT0; }
  if (dragging) quick = true;   // 끄는 동안은 가볍게(놓으면 다시 또렷하게)
  if ((dirty || !frame || frame.W !== W || frame.H !== H) && !busy) { busy = true; render(W, H, quick); frame.W = W; frame.H = H; dirty = false; busy = false; }
  const F = frame; if (!F) return;
  ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, W, H);
  const top = innerWidth < 721 ? 150 : 110, fx = (W - F.fw) / 2, fy = top + 14 + Math.max(0, (bottomSafe(H) - top - 24 - F.fh) / 2);
  ctx.imageSmoothingEnabled = true; ctx.drawImage(off, fx, fy, F.fw, F.fh);
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.strokeRect(fx + 0.5, fy + 0.5, F.fw - 1, F.fh - 1);
  // 3분할 선
  ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.beginPath(); for (const k of [1 / 3, 2 / 3]) { ctx.moveTo(fx + F.fw * k, fy); ctx.lineTo(fx + F.fw * k, fy + F.fh); ctx.moveTo(fx, fy + F.fh * k); ctx.lineTo(fx + F.fw, fy + F.fh * k); } ctx.stroke();
  const at = ([X, Y]) => [fx + (X + 1) / 2 * F.fw, fy + (1 - Y) / 2 * F.fh];
  ctx.strokeStyle = 'rgba(255,201,77,.28)'; ctx.setLineDash([4, 6]); ctx.beginPath(); let pen = false;
  for (const p of F.band) { if (!p) { pen = false; continue; } const [x, y] = at(p); pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y); pen = true; } ctx.stroke(); ctx.setLineDash([]);
  if (F.gcIn) { const [x, y] = at(F.gcIn); ctx.strokeStyle = '#ffc94d'; ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.stroke(); label(ctx, '은하수 중심', x + 18, y + 4, '#ffc94d', 'left', 650); }
  if (F.moonIn) { const [x, y] = at(F.moonIn); ctx.fillStyle = '#f4f0dc'; ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill(); label(ctx, `달 ${Math.round(F.mi * 100)}%`, x + 12, y + 4, '#f4f0dc', 'left', 650); }
  label(ctx, `${dn(V.az)} ${V.az}° · 올려 ${V.alt}° · ${fmtT(F.ms)}`, fx, fy - 8, COL.fg2, 'left', 600);
  if (playT0) label(ctx, '밤 흐름 재생 중 · 10분씩(빠른 미리보기)', fx, fy + F.fh + 18, COL.warn, 'left', 600);
  else { ctx.font = '500 12px Pretendard, "Apple SD Gothic Neo", system-ui, sans-serif'; ctx.fillStyle = COL.fg3; ctx.textAlign = 'right'; ctx.fillText((window.__tr || (q => q))(matchMedia('(pointer: coarse)').matches ? '사진을 끌면 방향·각도 · 두 손가락으로 초점 거리' : '사진을 끌면 방향·각도 · 휠로 초점 거리'), fx + F.fw, fy + F.fh + 18); ctx.textAlign = 'left'; }
  view = { fx, fy, fw: F.fw, fh: F.fh, hfov: F.hfov };
  // 계기·설명
  const pu = pitchUm?.value || 5.9, npf = (35 * V.N + 30 * pu) / V.fl, trail = V.exp / npf;
  S.hud('npf', npf.toFixed(1)); S.hud('look', trail <= 1 ? '점' : trail <= 2 ? '살짝 늘어짐' : '선(궤적)');
  S.hud('gc', F.gc.altitude > 0 ? `${dn(F.gc.azimuth)} ${Math.round(F.gc.altitude)}°` : '지평선 아래');
  const dark = F.sAlt < -18, moonUp = F.mp.altitude > 0;
  leg(`<b style="color:${trail <= 1 ? COL.ok : COL.warn}">${V.fl}mm F${V.N} ${V.exp}초 ISO${V.iso} · ${trail <= 1 ? '별이 점으로 찍힘' : `NPF ${npf.toFixed(0)}초를 넘어 별이 늘어남`}</b><br>${!dark ? `해가 지평선 아래 ${Math.max(0, -F.sAlt).toFixed(0)}°: 아직 하늘이 밝습니다(완전한 밤은 18°부터). ` : ''}${moonUp ? `달이 떠 있음(밝기 ${Math.round(F.mi * 100)}%, ${dn(F.mp.azimuth)}쪽 ${Math.round(F.mp.altitude)}°). ` : '달 없음. '}${F.gc.altitude > 0 ? (F.gcIn ? '은하수 중심이 사진 틀 안에 있습니다.' : '은하수 중심은 틀 밖입니다("은하수 쪽"을 누르면 맞춥니다).') : `은하수 중심은 지평선 아래${F.best ? `, 대신 <b>${F.best.name}</b> 쪽 띠가 ${dn(F.best.az)} ${Math.round(F.best.alt)}°에 있습니다(점선이 은하수 띠).` : '입니다.'}`}`);
  S.warn(!MAP ? '별 지도를 불러오지 못했습니다.' : '');
});

// 끌어서 겨누기: 사진(하늘)을 손으로 잡아 끌듯이 움직이면 카메라 방향·올려 본 각이 따라오고 조건 막대도 같이 움직인다.
// 오른쪽으로 끌면 하늘이 오른쪽으로 가니 카메라는 왼쪽(방향 각 감소), 아래로 끌면 카메라는 위로(올려 본 각 증가). 휠·두 손가락 벌리기 = 초점 거리.
let view = null, dragging = false, grab = null;
const cvEl = document.querySelector('#stage canvas'), pts = new Map();
cvEl.style.touchAction = 'none'; cvEl.style.cursor = 'grab';
const inFrame = (x, y) => view && x >= view.fx - 20 && x <= view.fx + view.fw + 20 && y >= view.fy - 20 && y <= view.fy + view.fh + 20;
const regrab = () => { const v = [...pts.values()]; if (v.length >= 2) grab = { pinch: Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]) || 1, fl: S.V.fl }; else if (v.length === 1) grab = { x: v[0][0], y: v[0][1], az: S.V.az, alt: S.V.alt }; else grab = null; };
cvEl.addEventListener('pointerdown', e => {
  const r = cvEl.getBoundingClientRect(); if (!pts.size && !inFrame(e.clientX - r.left, e.clientY - r.top)) return;
  try { cvEl.setPointerCapture(e.pointerId); } catch { /* */ }
  pts.set(e.pointerId, [e.clientX, e.clientY]); regrab(); dragging = true; cvEl.style.cursor = 'grabbing';
});
cvEl.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) { const r = cvEl.getBoundingClientRect(); cvEl.style.cursor = inFrame(e.clientX - r.left, e.clientY - r.top) ? 'grab' : ''; return; }
  pts.set(e.pointerId, [e.clientX, e.clientY]); if (!grab || !view) return;
  if (grab.pinch != null) { const v = [...pts.values()]; if (v.length < 2) return; S.set({ fl: Math.round(grab.fl * Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]) / grab.pinch) }); return; }
  const dpp = (view.hfov / D2R) / view.fw;
  S.set({ az: Math.round(((grab.az - (e.clientX - grab.x) * dpp) % 360 + 360) % 360) % 360, alt: Math.round(grab.alt + (e.clientY - grab.y) * dpp) });
});
const release = e => { if (!pts.delete(e.pointerId)) return; regrab(); if (!pts.size) { dragging = false; dirty = true; cvEl.style.cursor = 'grab'; } };
cvEl.addEventListener('pointerup', release); cvEl.addEventListener('pointercancel', release);
let wheelT = 0;
cvEl.addEventListener('wheel', e => {
  const r = cvEl.getBoundingClientRect(); if (!inFrame(e.clientX - r.left, e.clientY - r.top)) return;
  e.preventDefault(); dragging = true; clearTimeout(wheelT); wheelT = setTimeout(() => { dragging = false; dirty = true; }, 220);
  S.set({ fl: Math.round(S.V.fl * (e.deltaY > 0 ? 1 / 1.06 : 1.06)) });
}, { passive: false });

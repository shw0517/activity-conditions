// 움직이는 그림: 판정 근거를 눈으로 보여 준다(꾸밈이 아니다). 모두 그 시간의 예보 값으로 움직인다.
// 화면에 보일 때만 움직이고, '움직임 줄이기' 설정이면 멈춘 한 장으로 그린다.
import { coldUpwelling, shoreWind } from '../engine/sea.js?v=20261210124833';

const DIRS = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'], dn = d => (d == null ? '-' : DIRS[Math.round(d / 45) % 8]);
const f1 = x => (x == null ? '-' : (Math.round(x * 10) / 10).toString());
const KIND = { drone: 'wind', aviation: 'wind', diving: 'sea', scuba: 'sea', surf: 'waves', paraglide: 'thermal', hike: 'cloud', skydive: 'wind', camping: 'wind', fishing: 'sea' };
const TITLE = { wind: '높이별 바람', sea: '바다 단면', waves: '파도가 들어오는 모습', thermal: '이륙장 바람과 열기류', cloud: '구름 바닥 높이' };

export function motionPanel(act, data, h) {
  const k = KIND[act.id]; if (!k) return '';
  if ((k === 'sea' || k === 'waves') && !data.sea) return '';
  return `<section class="panel motion" data-pane="why" data-motion="${k}"><div class="panel-h"><h2>${TITLE[k]}</h2><small>이 시간 예보 값으로 움직입니다</small></div>
    <canvas class="mo-c" aria-hidden="true"></canvas><p class="mo-cap"></p></section>`;
}

export function startMotion(root, act, data, h, place) {
  const sec = root.querySelector('.motion'); if (!sec) return () => {};
  const cv = sec.querySelector('canvas'), cap = sec.querySelector('.mo-cap'), ctx = cv.getContext('2d');
  const css = getComputedStyle(document.documentElement), C = n => css.getPropertyValue(n).trim();
  const col = { fg: C('--fg'), fg3: C('--fg-3'), line: C('--line'), acc: C('--accent'), ok: C('--ok'), fair: C('--fair'), warn: C('--warn'), bad: C('--bad'), surf: C('--surface'), bg: C('--bg') };
  const v = data.v, i = h.i, kind = sec.dataset.motion;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, raf = 0, last = 0, t = 0, visible = false;
  const size = () => { const r = devicePixelRatio || 1; W = cv.clientWidth; H = cv.clientHeight; cv.width = W * r; cv.height = H * r; ctx.setTransform(r, 0, 0, r, 0, 0); };
  const speedCol = (s, lim) => { const x = s / lim; return x < 0.5 ? col.ok : x < 0.75 ? col.fair : x < 1 ? col.warn : col.bad; };
  // 그림 안 글씨(12-10): 번역이 길어지면 글씨를 줄여 그림 안에 넣고, 먼저 쓴 글씨와 겹치면 아래(안 되면 위)로 비킨다. 테두리(배경색)로 구름·선 위에서도 읽히게.
  let boxes = [];
  const txt = (s, x, y, c = col.fg3, al = 'left', w = 500, sz = 11) => {
    s = (window.__tr || (q => q))(s);
    const f = n => `${w} ${n}px "IBM Plex Mono", ui-monospace, monospace`;
    ctx.font = f(sz); let tw = ctx.measureText(s).width;
    while (tw > W - 12 && sz > 8) { sz -= 1; ctx.font = f(sz); tw = ctx.measureText(s).width; }
    let x0 = al === 'center' ? x - tw / 2 : al === 'right' ? x - tw : x;
    if (x0 < 4) { x += 4 - x0; x0 = 4; }
    if (x0 + tw > W - 4) { x -= x0 + tw - (W - 4); x0 = W - 4 - tw; }
    const hit = yy => boxes.some(b => x0 < b.x + b.w + 6 && x0 + tw + 6 > b.x && yy - sz < b.y + 3 && yy + 3 > b.y - b.h);
    let y2 = y;
    for (let k = 0; k < 4 && hit(y2); k++) y2 += sz + 5;
    if (hit(y2) || y2 > H - 2) { y2 = y; for (let k = 0; k < 4 && hit(y2); k++) y2 -= sz + 5; }
    y = y2; boxes.push({ x: x0, y, w: tw, h: sz });
    ctx.textAlign = al; ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = col.bg; ctx.strokeText(s, x, y);
    ctx.fillStyle = c; ctx.fillText(s, x, y);
  };
  let P = [];

  // ---------- 높이별 바람(드론·스카이다이빙·캠핑) ----------
  const w10 = v.wind?.[i] ?? 0, w120 = v.wind120?.[i] ?? w10 * 1.5, gust = v.gust?.[i] ?? w10;
  const windAt = hm => { const z0 = 0.05, hh = Math.max(hm, 0.5); return hh <= 10 ? w10 * Math.log(hh / z0) / Math.log(10 / z0) : w10 + (w120 - w10) * Math.min(1.3, Math.log(hh / 10) / Math.log(12)); };
  const drawWind = dt => {
    const top = 160, base = H - 26, left = 46, right = W - 12, y = hm => base - (hm / top) * (base - 14), lim = act.id === 'drone' ? 10 : 12;
    ctx.clearRect(0, 0, W, H);
    for (const hm of [0, 50, 100, 150]) { ctx.strokeStyle = col.line; ctx.setLineDash(hm === 150 ? [4, 4] : []); ctx.beginPath(); ctx.moveTo(left, y(hm)); ctx.lineTo(right, y(hm)); ctx.stroke(); txt(`${hm}m`, left - 6, y(hm) + 4, col.fg3, 'right'); }
    ctx.setLineDash([]);
    if (act.id === 'drone') txt('비행 승인 없이 날릴 수 있는 높이 150m', right, y(150) - 5, col.fg3, 'right');
    ctx.fillStyle = col.line; ctx.fillRect(left, base, right - left, 2);
    if (!P.length) P = Array.from({ length: 110 }, () => ({ x: left + Math.random() * (right - left), hm: 2 + Math.random() * 155, a: Math.random() }));
    for (const p of P) {
      const s = windAt(p.hm), len = 6 + s * 2.4;
      p.x += s * 9 * dt; p.a += dt * 0.5; if (p.x > right + len) { p.x = left - len; p.hm = 2 + Math.random() * 155; }
      ctx.strokeStyle = speedCol(s, lim); ctx.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(p.a)); ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(Math.max(left, p.x - len), y(p.hm)); ctx.lineTo(Math.min(right, p.x), y(p.hm)); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const [hm, val] of [[10, w10], [120, w120]]) { ctx.fillStyle = col.surf; ctx.fillRect(right - 86, y(hm) - 11, 84, 18); txt(`${hm}m ${f1(val)}m/s`, right - 4, y(hm) + 3, speedCol(val, lim), 'right', 650, 12); }
    txt(`바람: ${dn(v.windDir?.[i])}쪽에서 → 오른쪽으로 흐르게 그림`, left, H - 8);
  };
  const capWind = () => `지상 10m ${f1(w10)}m/s, 120m ${f1(w120)}m/s, 돌풍 ${f1(gust)}m/s. ${w120 > w10 * 1.1 ? `높이 올라갈수록 바람이 세집니다(120m가 지상보다 ${Math.round((w120 / Math.max(0.1, w10) - 1) * 100)}% 셈). 지상에서 괜찮아도 위에서는 밀릴 수 있습니다.` : w120 < w10 * 0.9 ? '이 시간은 위쪽이 오히려 약합니다.' : '높이에 따른 차이가 작습니다.'} 색은 ${act.id === 'drone' ? '보통 기체 한계 10m/s' : '12m/s'} 대비입니다.`;

  // ---------- 파도(서핑) ----------
  const Hs = v.swell?.[i] ?? v.wave?.[i] ?? 0, Tp = v.swellPeriod?.[i] ?? v.wavePeriod?.[i] ?? 6;
  const sh = shoreWind(place, v.windDir?.[i], v.wind?.[i]);
  const drawWaves = () => {
    ctx.clearRect(0, 0, W, H);
    const sea = H * 0.55, pxm = Math.min(22, (H * 0.3) / Math.max(0.6, Hs)), L = 1.56 * Tp * Tp, pxx = (W * 0.8) / 160, c = 1.56 * Tp;
    // 해변(오른쪽)
    ctx.fillStyle = col.fair; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.moveTo(W * 0.78, H); ctx.lineTo(W, sea - 30); ctx.lineTo(W, H); ctx.fill(); ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W * 0.86; x += 3) {
      const m = x / pxx, shoal = 1 + Math.max(0, (x - W * 0.55) / (W * 0.3)) * 0.8;
      const yv = sea - Math.max(0, Math.cos(((m - c * t) / L) * Math.PI * 2)) ** 3 * (Hs / 2) * pxm * 2 * shoal;
      ctx.lineTo(x, yv);
    }
    ctx.lineTo(W * 0.86, H); ctx.closePath();
    const g = ctx.createLinearGradient(0, sea - 60, 0, H); g.addColorStop(0, col.acc); g.addColorStop(1, col.bg); ctx.fillStyle = g; ctx.globalAlpha = 0.85; ctx.fill(); ctx.globalAlpha = 1;
    // 바람 화살표
    const wd = sh === 'off' ? -1 : sh === 'on' ? 1 : 0;
    txt(sh === 'off' ? '← 육지에서 부는 바람(파도 면이 깨끗)' : sh === 'on' ? '바다에서 부는 바람(파도가 흐트러짐) →' : `바람 ${dn(v.windDir?.[i])}쪽에서 ${f1(v.wind?.[i])}m/s`, wd < 0 ? W - 8 : 8, 16, wd ? (sh === 'off' ? col.ok : col.warn) : col.fg3, wd < 0 ? 'right' : 'left', 600);
    txt(`높이 ${f1(Hs)}m · 주기 ${Math.round(Tp)}초 · 파도 사이 약 ${Math.round(Tp)}초`, 8, H - 8);
  };
  const capWaves = () => `너울 ${f1(Hs)}m가 ${Math.round(Tp)}초마다 들어옵니다. ${Tp < 5 ? '주기가 짧아 힘이 약합니다.' : Tp < 6 ? '강습·연습용 주기입니다.' : Tp < 10 ? '정돈된 파도 주기입니다.' : '주기가 길어 힘이 세고 조류가 강해질 수 있습니다.'} 해변에 가까워질수록 높아지며 부서집니다.`;

  // ---------- 바다 단면(다이빙·스쿠버·낚시) ----------
  const cur = v.current?.[i] ?? 0, wave = v.wave?.[i] ?? 0, sst = v.sst?.[i], r48 = v.rain48?.[i] ?? 0;
  const cold = coldUpwelling(place, h.ms, data.offset);
  const drawSea = dt => {
    ctx.clearRect(0, 0, W, H);
    const top = 34, D = 30, y = d => top + (d / D) * (H - top - 22);
    const g = ctx.createLinearGradient(0, top, 0, H); g.addColorStop(0, col.acc); g.addColorStop(1, col.bg); ctx.fillStyle = g; ctx.globalAlpha = 0.55; ctx.fillRect(0, top, W, H - top); ctx.globalAlpha = 1;
    if (cold) { ctx.fillStyle = '#4aa3ff'; ctx.globalAlpha = 0.18; ctx.fillRect(0, y(8), W, H - y(8)); ctx.globalAlpha = 1; txt('여름 동해: 아래쪽 찬물(냉수대) 가능', W - 8, y(8) + 14, '#7fc0ff', 'right'); }
    // 수면 물결
    ctx.strokeStyle = col.fg; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let x = 0; x <= W; x += 4) ctx.lineTo(x, top + Math.sin(x / 26 + t * 2) * Math.min(10, wave * 5));
    ctx.stroke();
    // 탁도(지난 48시간 비)
    const haze = Math.min(0.45, r48 / 70); if (haze > 0.02) { ctx.fillStyle = '#a08a5a'; ctx.globalAlpha = haze; ctx.fillRect(0, top + 4, W, y(12) - top); ctx.globalAlpha = 1; }
    for (const d of [10, 20, 30]) { ctx.strokeStyle = col.line; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.moveTo(0, y(d)); ctx.lineTo(W, y(d)); ctx.stroke(); txt(`${d}m`, 4, y(d) - 3); }
    ctx.setLineDash([]);
    // 해류 입자
    if (!P.length) P = Array.from({ length: 70 }, () => ({ x: Math.random() * W, d: 1 + Math.random() * 28 }));
    for (const p of P) { p.x += (cur * 60 + 4) * dt; if (p.x > W) { p.x = 0; p.d = 1 + Math.random() * 28; } ctx.fillStyle = col.fg; ctx.globalAlpha = 0.35; ctx.fillRect(p.x, y(p.d), 2 + cur * 8, 1.5); }
    ctx.globalAlpha = 1;
    // 부이와 줄: 해류에 밀린다
    const bx = W * 0.5 + Math.sin(t * 0.6) * 4 + cur * 40;
    ctx.strokeStyle = col.fg3; ctx.beginPath(); ctx.moveTo(bx, top); ctx.quadraticCurveTo(bx - cur * 60, y(14), W * 0.5, y(24)); ctx.stroke();
    ctx.fillStyle = col.warn; ctx.beginPath(); ctx.arc(bx, top - 4, 7, 0, Math.PI * 2); ctx.fill();
    txt(`수면 ${sst == null ? '-' : f1(sst)}°C · 해류 ${(cur).toFixed(2)}m/s · 파도 ${f1(wave)}m`, 8, 16, col.fg, 'left', 600);
  };
  const capSea = () => `해류 ${cur.toFixed(2)}m/s로 부이 줄이 ${cur < 0.25 ? '거의 밀리지 않습니다' : cur < 0.5 ? '조금 끌립니다' : '크게 끌립니다'}. ${r48 >= 10 ? `지난 48시간 비 ${Math.round(r48)}mm로 위쪽이 흐려질 수 있습니다. ` : ''}${sst != null ? `수면 수온 ${f1(sst)}°C이며 아래는 더 찰 수 있습니다(깊이별 수온 자료는 없음).` : ''}`;

  // ---------- 이륙장 바람과 열기류(패러) ----------
  const cape = v.cape?.[i] ?? 0, w850 = v.wind850?.[i] ?? 0, wpg = v.wind?.[i] ?? 0;
  const drawThermal = dt => {
    ctx.clearRect(0, 0, W, H);
    const ground = x => H - 24 - (x < W * 0.55 ? (W * 0.55 - x) / (W * 0.55) * (H * 0.55) : 0);
    ctx.fillStyle = col.line; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 6) ctx.lineTo(x, ground(x)); ctx.lineTo(W, H); ctx.fill();
    txt('이륙장', 10, ground(10) - 8, col.fg, 'left', 650);
    if (!P.length) P = Array.from({ length: 60 }, () => ({ x: Math.random() * W, y: Math.random() * H, up: false }));
    const th = Math.min(30, Math.round(cape / 40));
    P.forEach((p, k) => {
      const isTh = k < th;
      if (isTh) { p.y -= (20 + cape / 30) * dt; p.x += wpg * 2 * dt; if (p.y < 10) { p.y = H - 30; p.x = W * 0.5 + Math.random() * W * 0.4; } ctx.fillStyle = col.warn; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill(); }
      else { const hi = p.y < H * 0.35, s = hi ? w850 : wpg; p.x += s * 10 * dt; if (p.x > W) { p.x = 0; p.y = 10 + Math.random() * (H - 60); } ctx.strokeStyle = s > (hi ? 12 : 6) ? col.bad : col.acc; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(p.x - 6 - s * 1.5, p.y); ctx.lineTo(p.x, p.y); ctx.stroke(); }
    });
    ctx.globalAlpha = 1;
    txt(`위(약 1.5km) ${f1(w850)}m/s`, W - 8, 16, w850 > 12 ? col.bad : col.fg3, 'right', 600);
    txt(`이륙장 ${f1(wpg)}m/s · 열기류 ${cape < 100 ? '약함' : cape < 800 ? '좋음' : '강함'}`, 8, H - 8, col.fg3);
  };
  const capThermal = () => `이륙장 바람 ${f1(wpg)}m/s, 위쪽 ${f1(w850)}m/s. 주황 점은 데워진 공기가 떠오르는 열기류이고 대기 불안정(CAPE ${Math.round(cape)})이 클수록 많아집니다.`;

  // ---------- 구름 바닥 높이(등산) ----------
  const T = v.temp?.[i], Td = v.dew?.[i], elev = data.elevation ?? 0, low = v.cloudLow?.[i] ?? 0;
  const baseM = T != null && Td != null ? elev + Math.max(0, 125 * (T - Td)) : null;
  const drawCloud = () => {
    ctx.clearRect(0, 0, W, H);
    const top = Math.max(elev * 1.5, (baseM ?? elev) * 1.25, 400), y = m => H - 20 - (m / top) * (H - 40);
    ctx.fillStyle = col.line; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 4) { const u = x / W; const m = elev * Math.max(0, 1 - Math.abs(u - 0.5) * 2.2) ** 0.9 + elev * 0.15 * Math.sin(u * 9); ctx.lineTo(x, y(Math.max(0, m))); }
    ctx.lineTo(W, H); ctx.fill();
    if (baseM != null && low > 25) {
      for (let k = 0; k < 9; k++) { const cx = ((k * W) / 8 + t * 12) % (W + 80) - 40; ctx.fillStyle = col.fg; ctx.globalAlpha = 0.16 + low / 600; ctx.beginPath(); ctx.ellipse(cx, y(baseM) - 6, 46, 11, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    if (baseM != null) { ctx.strokeStyle = col.acc; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(0, y(baseM)); ctx.lineTo(W, y(baseM)); ctx.stroke(); ctx.setLineDash([]); txt(`구름 바닥 약 ${Math.round(baseM / 10) * 10}m`, 8, y(baseM) - 6, col.acc, 'left', 600); }
    txt(`이 지점 약 ${Math.round(elev)}m`, W / 2, y(elev) - 8, col.fg, 'center', 650);
  };
  const capCloud = () => (baseM == null ? '기온·이슬점 자료가 없어 계산하지 못했습니다.'
    : low <= 25 ? `낮은 구름이 적습니다(${Math.round(low)}%). 구름 바닥 추정 약 ${Math.round(baseM / 10) * 10}m.`
    : baseM < elev + 50 ? `낮은 구름 ${Math.round(low)}%에 구름 바닥이 이 지점 높이와 비슷합니다. 안개나 구름 속일 가능성이 큽니다. 더 높은 정상이면 운해 위로 나올 수 있습니다.`
    : `낮은 구름 ${Math.round(low)}%, 구름 바닥 약 ${Math.round(baseM / 10) * 10}m. 이보다 높은 능선·정상에서는 운해를 내려다볼 수 있습니다.`) + ' 구름 바닥은 기온과 이슬점 차이로 어림한 값입니다(예보 격자 높이 기준).';

  const DRAW = { wind: [drawWind, capWind], waves: [drawWaves, capWaves], sea: [drawSea, capSea], thermal: [drawThermal, capThermal], cloud: [drawCloud, capCloud] }[kind];
  if (!DRAW) return () => {};
  cap.textContent = DRAW[1]();
  const draw = dt => { boxes = []; DRAW[0](dt); };
  const frame = now => { const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; t += dt; draw(dt); if (visible && !reduce) raf = requestAnimationFrame(frame); };
  size(); draw(0.016);
  const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; cancelAnimationFrame(raf); if (visible && !reduce) { last = performance.now(); raf = requestAnimationFrame(frame); } });
  io.observe(cv);
  const ro = new ResizeObserver(() => { size(); draw(0); }); ro.observe(cv);
  return () => { io.disconnect(); ro.disconnect(); cancelAnimationFrame(raf); };
}

// 활동 화면 타일: 사진 위에 그 종목의 "지금 조건"을 은은하게 움직여 보인다(꾸밈이 아니라 값으로 움직임).
// 타일마다 data-kind(wind·waves·sea·stars·cloud)와 data-v(세기 0~1), data-dir(흐르는 방향, 도)을 읽는다.
// 화면에 보이는 타일만, 초당 약 30번 그린다. '움직임 줄이기'면 한 장만 그린다.
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function startTiles(root) {
  const tiles = [...root.querySelectorAll('.atile canvas')].map(cv => ({ cv, ctx: cv.getContext('2d'), el: cv.closest('.atile'), seen: false, P: null }));
  const io = new IntersectionObserver(es => es.forEach(e => { const t = tiles.find(x => x.cv === e.target); if (t) t.seen = e.isIntersecting; }), { rootMargin: '40px' });
  tiles.forEach(t => io.observe(t.cv));
  let raf = 0, last = 0, T = 0, alive = true;
  const size = t => { const r = Math.min(2, devicePixelRatio || 1), w = t.cv.clientWidth, h = t.cv.clientHeight; if (t.w === w && t.h === h) return; t.w = w; t.h = h; t.cv.width = w * r; t.cv.height = h * r; t.ctx.setTransform(r, 0, 0, r, 0, 0); t.P = null; };
  const frame = now => {
    if (!alive || !root.isConnected) return stop();
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    if (now - last >= 32) { last = now; T += dt; for (const t of tiles) if (t.seen) { size(t); draw(t, T, dt); } }
    if (!reduce()) raf = requestAnimationFrame(frame);
  };
  const stop = () => { alive = false; cancelAnimationFrame(raf); io.disconnect(); };
  if (reduce()) { requestAnimationFrame(() => tiles.forEach(t => { size(t); draw(t, 3, 0.03); })); } else raf = requestAnimationFrame(frame);
  return { stop, redraw: () => { if (reduce()) tiles.forEach(t => { t.P = null; size(t); draw(t, 3, 0.03); }); } };
}

function draw(t, T, dt) {
  const { ctx, w: W, h: H, el } = t, kind = el.dataset.kind, v = Math.max(0, Math.min(1, +el.dataset.v || 0.3)), dir = (+el.dataset.dir || 270) * Math.PI / 180;
  ctx.clearRect(0, 0, W, H);
  const rnd = Math.random;
  if (kind === 'wind') {
    // 바람결: 세기만큼 빠르고 길게. 방향은 화면 기준(위 = 북)으로 바람이 불어 가는 쪽.
    const ux = Math.sin(dir + Math.PI), uy = -Math.cos(dir + Math.PI);
    t.P ||= Array.from({ length: 34 }, () => ({ x: rnd() * W, y: rnd() * H, l: rnd() }));
    ctx.lineCap = 'round';
    for (const p of t.P) {
      const sp = (14 + v * 120) * dt; p.x += ux * sp; p.y += uy * sp; p.l -= dt * 0.4;
      if (p.l <= 0 || p.x < -20 || p.x > W + 20 || p.y < -20 || p.y > H + 20) { p.x = rnd() * W; p.y = rnd() * H; p.l = 0.6 + rnd() * 0.4; }
      const len = 8 + v * 30, a = Math.min(1, p.l * 2) * (0.25 + v * 0.45);
      ctx.strokeStyle = `rgba(230,245,250,${a})`; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - ux * len, p.y - uy * len); ctx.stroke();
    }
  } else if (kind === 'waves') {
    // 너울: 겹친 물결이 세기만큼 높게, 주기만큼 천천히
    for (let k = 0; k < 3; k++) {
      const base = H * (0.62 + k * 0.12), amp = (4 + v * 16) * (1 - k * 0.2), wl = W * (0.55 + k * 0.2), sp = 0.6 + k * 0.2;
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 4) ctx.lineTo(x, base - Math.max(0, Math.sin((x / wl) * Math.PI * 2 - T * sp * 2)) ** 1.6 * amp);
      ctx.lineTo(W, H); ctx.closePath(); ctx.fillStyle = `rgba(200,240,245,${0.1 + k * 0.05})`; ctx.fill();
    }
  } else if (kind === 'sea') {
    // 물속: 올라가는 기포와 조류 쪽으로 흐르는 작은 입자
    t.P ||= Array.from({ length: 26 }, () => ({ x: rnd() * W, y: rnd() * H, r: 1 + rnd() * 2.5, s: 0.5 + rnd() }));
    const drift = (Math.sin(dir) * (6 + v * 50)) * dt;
    for (const p of t.P) { p.y -= (10 + p.s * 18) * dt; p.x += drift + Math.sin(T * 2 + p.s * 9) * 0.2; if (p.y < -6) { p.y = H + 6; p.x = rnd() * W; } if (p.x > W + 6) p.x = -6; if (p.x < -6) p.x = W + 6;
      ctx.strokeStyle = 'rgba(220,245,255,.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke(); }
    // 위에서 비치는 빛
    const g = ctx.createLinearGradient(0, 0, 0, H * 0.5); g.addColorStop(0, `rgba(180,240,255,${0.10 + 0.05 * Math.sin(T)})`); g.addColorStop(1, 'rgba(180,240,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * 0.5);
  } else if (kind === 'stars') {
    // 별: 하늘이 어두울수록(v가 클수록) 많이·또렷하게 반짝인다
    t.P ||= Array.from({ length: 70 }, () => ({ x: rnd() * W, y: rnd() * H * 0.8, m: rnd(), ph: rnd() * 6 }));
    for (const p of t.P) { if (p.m > 0.35 + v * 0.65) continue; const a = (0.35 + 0.65 * Math.abs(Math.sin(T * (0.8 + p.m) + p.ph))) * (0.4 + v * 0.6);
      ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.arc(p.x, p.y, 0.6 + (1 - p.m) * 1.1, 0, Math.PI * 2); ctx.fill(); }
  } else if (kind === 'cloud') {
    // 구름: 낮은 구름이 많을수록 짙게 흘러간다
    t.P ||= Array.from({ length: 4 }, (_, k) => ({ x: rnd() * W, y: H * (0.2 + k * 0.12), r: W * (0.25 + rnd() * 0.15) }));
    for (const p of t.P) { p.x += (6 + v * 12) * dt; if (p.x - p.r > W) p.x = -p.r;
      const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r); g.addColorStop(0, `rgba(235,242,248,${0.12 + v * 0.25})`); g.addColorStop(1, 'rgba(235,242,248,0)'); ctx.fillStyle = g; ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); }
  }
}

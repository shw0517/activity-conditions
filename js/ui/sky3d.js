// 3D 하늘: 그 자리에 서서 올려다본 하늘. 끌면 둘러보고, 벌리거나 휠로 확대한다.
// 별 배경: NASA SVS Deep Star Maps 2020(4K, 적경·적위 좌표, 0h 가운데, 적경은 왼쪽으로 증가). three.js(MIT).
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
const D = Math.PI / 180;
const DIRS = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];

// 고도·방위 → 장면 좌표(x 동, y 위, -z 북)
const vec = (THREE, alt, az, r = 1) => new THREE.Vector3(r * Math.cos(alt * D) * Math.sin(az * D), r * Math.sin(alt * D), -r * Math.cos(alt * D) * Math.cos(az * D));

function label(THREE, text, color, size = 64) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  g.font = `600 ${size}px "Pretendard Variable", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,.65)'; g.strokeText(text, 256, 64);
  g.fillStyle = color; g.fillText(text, 256, 64);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.scale.set(26, 6.5, 1); s.renderOrder = 5;
  return s;
}
function disc(THREE, color, r, ring = false) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.beginPath(); g.arc(64, 64, r, 0, Math.PI * 2);
  if (ring) { g.lineWidth = 8; g.strokeStyle = color; g.stroke(); } else { g.fillStyle = color; g.fill(); }
  const tex = new THREE.CanvasTexture(c);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.renderOrder = 4; return s;
}

export async function mountSky(el, { lat, lon, ms }) {
  const THREE = await import(THREE_URL);
  const A = window.Astronomy, obs = new A.Observer(lat, lon, 0);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(75, 1, 0.1, 500);

  // 별 하늘
  const tex = await new THREE.TextureLoader().loadAsync('vendor/sky/starmap_4k.jpg');
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 96, 48), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, depthWrite: false }));
  sky.matrixAutoUpdate = false; scene.add(sky);
  // 낮·박명 하늘빛(해 고도에 따라 덮는다)
  const glow = new THREE.Mesh(new THREE.SphereGeometry(98, 32, 16), new THREE.MeshBasicMaterial({ color: 0x5b88c2, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false }));
  scene.add(glow);
  // 땅(지평선 아래)
  const ground = new THREE.Mesh(new THREE.SphereGeometry(97, 64, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x0b0d0c, side: THREE.BackSide, transparent: true, opacity: 0.94, depthWrite: false }));
  ground.renderOrder = 2; scene.add(ground);
  // 지평선과 고도 30°, 60° 선
  const ring = (alt, color, opacity) => {
    const pts = []; for (let a = 0; a <= 360; a += 3) pts.push(vec(THREE, alt, a, 96));
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
    l.renderOrder = 3; scene.add(l);
  };
  ring(0, 0x9fb3c8, 0.9); ring(30, 0x9fb3c8, 0.18); ring(60, 0x9fb3c8, 0.18);
  DIRS.forEach((t, k) => { const s = label(THREE, t, k % 2 ? '#c9d3de' : '#ffffff', k % 2 ? 44 : 60); s.position.copy(vec(THREE, 3, k * 45, 90)); scene.add(s); });
  const moon = disc(THREE, '#f3f1e6', 40); moon.scale.set(5, 5, 1); scene.add(moon);
  const moonL = label(THREE, '달', '#f3f1e6', 48); scene.add(moonL);
  const gc = disc(THREE, '#ffb35c', 40, true); gc.scale.set(7, 7, 1); scene.add(gc);
  const gcL = label(THREE, '은하수 중심', '#ffb35c', 48); scene.add(gcL);

  let yaw = 180, pitch = 25, fov = 75;
  const hud = document.createElement('div'); hud.className = 'sky-hud'; el.appendChild(hud);
  const aim = () => {
    cam.fov = fov; cam.updateProjectionMatrix();
    cam.lookAt(vec(THREE, pitch, yaw));
    hud.textContent = `보는 방향 ${DIRS[Math.round(((yaw % 360) + 360) % 360 / 45) % 8]} ${Math.round(((yaw % 360) + 360) % 360)}°, 고도 ${Math.round(pitch)}°`;
  };
  const horiz = (ra, dec, t) => { const h = A.Horizon(t, obs, ra, dec); return vec(THREE, h.altitude, h.azimuth); };
  const setTime = t0 => {
    const t = new Date(t0);
    // 텍스처의 구 좌표: +x=적경 0h, +z=적경 6h, +y=천구 북극 → 지평 좌표로 돌린다
    const ex = horiz(0, 0, t), ez = horiz(6, 0, t), ey = horiz(0, 90, t);
    sky.matrix.makeBasis(ex, ey, ez); sky.matrixWorldNeedsUpdate = true;
    const mEq = A.Equator('Moon', t, obs, true, true), mh = A.Horizon(t, obs, mEq.ra, mEq.dec, 'normal');
    moon.position.copy(vec(THREE, mh.altitude, mh.azimuth, 80)); moonL.position.copy(vec(THREE, mh.altitude - 4, mh.azimuth, 80));
    const il = A.Illumination('Moon', t).phase_fraction; moon.material.opacity = 0.35 + il * 0.65;
    const g = A.Horizon(t, obs, 17.7611, -29.0078, 'normal');
    gc.position.copy(vec(THREE, g.altitude, g.azimuth, 80)); gcL.position.copy(vec(THREE, g.altitude - 5, g.azimuth, 80));
    const sEq = A.Equator('Sun', t, obs, true, true), sAlt = A.Horizon(t, obs, sEq.ra, sEq.dec, 'normal').altitude;
    glow.material.opacity = Math.min(0.97, Math.max(0, (sAlt + 18) / 20));
    draw();
  };
  const draw = () => renderer.render(scene, cam);
  const size = () => {
    const w = el.clientWidth, h = el.clientHeight || 300;
    renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    cam.aspect = w / h; aim(); draw();
  };

  // 둘러보기: 끌기 = 방향, 두 손가락·휠 = 확대
  const pts = new Map(); let pinch0 = 0, fov0 = fov;
  const cv = renderer.domElement; cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); fov0 = fov; } });
  cv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    const p = pts.get(e.pointerId), dx = e.clientX - p.x, dy = e.clientY - p.y; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { const [a, b] = [...pts.values()]; fov = Math.min(100, Math.max(15, fov0 * pinch0 / Math.hypot(a.x - b.x, a.y - b.y))); }
    else { const k = fov / el.clientHeight; yaw -= dx * k; pitch = Math.min(89, Math.max(-10, pitch + dy * k)); }
    aim(); draw();
  });
  const up = e => pts.delete(e.pointerId);
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); fov = Math.min(100, Math.max(15, fov * (e.deltaY > 0 ? 1.1 : 0.9))); aim(); draw(); }, { passive: false });

  const ro = new ResizeObserver(size); ro.observe(el);
  size(); setTime(ms);
  return {
    setTime,
    lookAt(alt, az) { yaw = az; pitch = Math.max(5, Math.min(70, alt)); aim(); draw(); },
    resize: size,
    dispose() { ro.disconnect(); renderer.dispose(); el.innerHTML = ''; },
  };
}

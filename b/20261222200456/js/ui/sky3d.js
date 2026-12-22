// 3D 하늘. 세 가지 보기:
//  look  올려다보기: 그 자리에 서서 본 하늘. 끌면 둘러보고 두 손가락으로 확대.
//  dome  하늘 전체: 밖에서 본 반구. 지평선 원판 위로 은하수 띠·중심·달이 지나간다. 돌려 볼 수 있다.
//  ar    카메라로 보기: 폰 방향 센서로 하늘을 돌리고 뒤 카메라 화면 위에 겹친다.
// 지평선 아래(지구 반대편 하늘)는 흙빛으로 가라앉혀 보여 준다.
// 별 배경: NASA SVS Deep Star Maps 2020(적경·적위, 0h 가운데, 적경은 왼쪽으로 증가). three.js(MIT).
import { galacticToHorizon } from '../engine/astro.js?v=20261222200456';
import { horizonProfile } from '../engine/horizon.js?v=20261222200456';

const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
const D = Math.PI / 180;
const DIRS = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
const COL = { gc: '#fbbc04', moon: '#e8eaed', band: 0xe8dcc0, ground: 0x2b241c };

const vec = (THREE, alt, az, r = 1) => new THREE.Vector3(r * Math.cos(alt * D) * Math.sin(az * D), r * Math.sin(alt * D), -r * Math.cos(alt * D) * Math.cos(az * D));

function label(THREE, text, color, size = 64) {
  text = (window.__tr || (x => x))(text);   // 캔버스 글씨는 화면 번역이 못 건드려서 여기서 번역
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
// 달: 오늘 위상대로 밝은 부분을 그린다(phase 0 = 삭, 180 = 보름; 차는 달은 오른쪽이 밝다)
function drawMoon(g, phase) {
  const c = 64, r = 46, k = Math.cos(phase * D), waxing = phase < 180;
  g.clearRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(70,76,84,.55)'; g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.fill();
  g.save(); if (!waxing) { g.translate(128, 0); g.scale(-1, 1); }
  g.fillStyle = '#f3f0e4'; g.beginPath(); g.arc(c, c, r, -Math.PI / 2, Math.PI / 2, false);
  g.ellipse(c, c, Math.max(0.01, Math.abs(k) * r), r, 0, Math.PI / 2, k > 0 ? -Math.PI / 2 : Math.PI * 1.5, k > 0);
  g.fill(); g.restore();
}
function disc(THREE, color, r, ring = false) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.beginPath(); g.arc(64, 64, r, 0, Math.PI * 2);
  if (ring) { g.lineWidth = 8; g.strokeStyle = color; g.stroke(); } else { g.fillStyle = color; g.fill(); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true }));
  s.renderOrder = 4; return s;
}

async function floorMap(THREE, lat, lon) {
  const z = 8, KM = 60, n = 2 ** z;
  const tx = (lon + 180) / 360 * n, ty = (1 - Math.log(Math.tan(lat * D) + 1 / Math.cos(lat * D)) / Math.PI) / 2 * n;
  const mpp = 156543.03 * Math.cos(lat * D) / n;             // 미터/픽셀
  const half = Math.round(KM * 1000 / mpp), size = half * 2;
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const g = cv.getContext('2d'), sc = 512 / size;
  const x0 = tx * 256 - half, y0 = ty * 256 - half;
  const jobs = [];
  for (let X = Math.floor(x0 / 256); X <= Math.floor((x0 + size) / 256); X++) for (let Y = Math.floor(y0 / 256); Y <= Math.floor((y0 + size) / 256); Y++) {
    jobs.push(new Promise(res => {
      const im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = () => { g.drawImage(im, (X * 256 - x0) * sc, (Y * 256 - y0) * sc, 256 * sc, 256 * sc); res(); };
      im.onerror = res;
      im.src = `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_NextGeneration/default/2004-08-01/GoogleMapsCompatible_Level8/${z}/${((Y % n) + n) % n}/${((X % n) + n) % n}.jpeg`;
    }));
  }
  await Promise.all(jobs);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export async function mountSky(el, { lat, lon, ms }) {
  const THREE = await import(THREE_URL);
  const A = window.Astronomy, obs = new A.Observer(lat, lon, 0);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));   /* 6차 perf: 2 → 1.5 상한(스크롤 버벅임) */
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x05070b, 1);
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);

  // 별 하늘(올려다보기·카메라)
  const tex = await new THREE.TextureLoader().loadAsync('vendor/sky/starmap_4k.jpg');
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const skyMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, depthWrite: false, transparent: true });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 96, 48), skyMat);
  sky.matrixAutoUpdate = false; scene.add(sky);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(98, 32, 16), new THREE.MeshBasicMaterial({ color: 0x6d8fb8, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false }));
  scene.add(glow);
  // 땅 아래 하늘: 흙빛으로 덮되 별이 비치게(지구 반대편 하늘이라는 표시)
  const below = new THREE.Mesh(new THREE.SphereGeometry(97, 64, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x04070b, side: THREE.BackSide, transparent: true, opacity: 0.9, depthWrite: false }));
  below.renderOrder = 2; scene.add(below);
  const ring = (alt, color, opacity, r = 96) => {
    const pts = []; for (let a = 0; a <= 360; a += 3) pts.push(vec(THREE, alt, a, r));
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
    l.renderOrder = 3; scene.add(l); return l;
  };
  const horizon = ring(0, 0xd7c9a8, 0.95);
  // 실제 산 능선(지형 자료로 계산): 하늘을 가리는 만큼 어둡게 세운다
  const ridge = new THREE.Group(); scene.add(ridge);
  horizonProfile(lat, lon).then(prof => {
    if (!prof || Math.max(...prof) < 0.3) return;
    const N = prof.length, pos = [], top = [], idx = [];
    for (let i = 0; i <= N; i++) { const az = (i % N) * 5, alt = Math.max(0, prof[i % N]); const a = vec(THREE, alt, az, 95), b = vec(THREE, -4, az, 95); pos.push(a.x, a.y, a.z, b.x, b.y, b.z); top.push(vec(THREE, alt, az, 94.8)); }
    for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x0a0e12, side: THREE.DoubleSide, transparent: true, opacity: 0.97, depthWrite: false })); m.renderOrder = 3; ridge.add(m);
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(top), new THREE.LineBasicMaterial({ color: 0x8fb3c2, transparent: true, opacity: 0.85 })); l.renderOrder = 3; ridge.add(l);
    ridge.userData.ok = true; ridge.visible = mode !== 'dome'; draw();
  }).catch(() => {});
  const rings = [ring(30, 0xbdc1c6, 0.16), ring(60, 0xbdc1c6, 0.16)];
  const cards = DIRS.map((t, k) => { const s = label(THREE, t, k % 2 ? '#bdc1c6' : '#ffffff', k % 2 ? 44 : 60); s.position.copy(vec(THREE, 3, k * 45, 90)); scene.add(s); return s; });

  // 하늘 전체(돔) 보기 전용: 지평선 원판, 반구 윤곽, 은하수 띠
  const dome = new THREE.Group(); dome.visible = false; scene.add(dome);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(100, 96), new THREE.MeshBasicMaterial({ color: COL.ground, transparent: true, opacity: 0.95, side: THREE.DoubleSide }));
  floor.rotation.x = -Math.PI / 2; dome.add(floor);
  // 바닥에 주변 위성 지도(반경 약 60km, NASA GIBS Blue Marble, CC0): 은하수가 바다 쪽인지 산 쪽인지 보이게
  floorMap(THREE, lat, lon).then(t => { if (t) { floor.material.map = t; floor.material.color.set(0xffffff); floor.material.needsUpdate = true; draw(); } }).catch(() => {});
  const shell = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x8ab4f8, wireframe: true, transparent: true, opacity: 0.1 }));
  dome.add(shell);
  const me = new THREE.Mesh(new THREE.ConeGeometry(2.4, 7, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  me.position.y = 3.5; dome.add(me);
  let bandUp, bandDown;

  const moonCv = document.createElement('canvas'); moonCv.width = moonCv.height = 128; const moonG = moonCv.getContext('2d'); drawMoon(moonG, 180);
  const moonTex = new THREE.CanvasTexture(moonCv); moonTex.colorSpace = THREE.SRGBColorSpace;
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, depthTest: false, transparent: true })); moon.renderOrder = 4; moon.scale.set(7, 7, 1); scene.add(moon);
  let moonPh = -999;
  const moonL = label(THREE, '달', COL.moon, 48); scene.add(moonL);
  const gc = disc(THREE, COL.gc, 40, true); gc.scale.set(7, 7, 1); scene.add(gc);
  const gcL = label(THREE, '은하수 중심', COL.gc, 48); scene.add(gcL);

  let mode = 'look', yaw = 180, pitch = 25, fov = 75, orbitAz = 200, orbitEl = 32, orbitR = 360, t0 = ms;
  const hud = document.createElement('div'); hud.className = 'sky-hud'; el.appendChild(hud);
  const video = document.createElement('video'); video.className = 'sky-video'; video.playsInline = true; video.muted = true; video.setAttribute('playsinline', '');
  let arQuat = null, stream = null;

  const aim = () => {
    cam.fov = mode === 'dome' ? 45 : fov; cam.updateProjectionMatrix();
    if (mode === 'dome') {
      cam.position.copy(vec(THREE, orbitEl, orbitAz, orbitR)); cam.up.set(0, 1, 0); cam.lookAt(0, 28, 0);
      hud.textContent = '하늘 전체: 끌어서 돌리기';
    } else if (mode === 'ar' && arQuat) {
      cam.position.set(0, 0, 0); cam.quaternion.copy(arQuat);
      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(arQuat);
      const az = (Math.atan2(dir.x, -dir.z) / D + 360) % 360, alt = Math.asin(Math.max(-1, Math.min(1, dir.y))) / D;
      hud.textContent = `카메라 방향 ${DIRS[Math.round(az / 45) % 8]} ${Math.round(az)}°, 고도 ${Math.round(alt)}°`;
    } else {
      cam.position.set(0, 0, 0); cam.lookAt(vec(THREE, pitch, yaw));
      const y = ((yaw % 360) + 360) % 360;
      hud.textContent = `보는 방향 ${DIRS[Math.round(y / 45) % 8]} ${Math.round(y)}°, 고도 ${Math.round(pitch)}°`;
    }
  };
  const draw = () => renderer.render(scene, cam);

  function buildBand(t) {
    for (const b of [bandUp, bandDown]) if (b) { dome.remove(b); b.geometry.dispose(); }
    const up = [], down = [];
    let cur = null, curUp = null;
    const flush = () => { if (cur && cur.length > 1) (curUp ? up : down).push(cur); };
    for (let l = 0; l <= 360; l += 2) {
      const h = galacticToHorizon(l, 0, t, lat, lon), isUp = h.altitude >= 0;
      const p = vec(THREE, h.altitude, h.azimuth, 99);
      if (curUp !== isUp) { flush(); cur = cur ? [cur[cur.length - 1]] : []; curUp = isUp; }
      cur.push(p);
    }
    flush();
    const tube = (segs, opacity) => {
      const g = new THREE.Group();
      for (const s of segs) g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(s), s.length * 2, 4.5, 8, false),
        new THREE.MeshBasicMaterial({ color: COL.band, transparent: true, opacity, depthWrite: false })));
      g.geometry = { dispose() {} }; return g;
    };
    bandUp = tube(up, 0.6); bandDown = tube(down, 0.12);
    dome.add(bandUp); dome.add(bandDown);
  }

  const horiz = (ra, dec, t) => { const h = A.Horizon(t, obs, ra, dec); return vec(THREE, h.altitude, h.azimuth); };
  const place = (sprite, lab, alt, az, off) => {
    sprite.position.copy(vec(THREE, alt, az, 80)); lab.position.copy(vec(THREE, alt - off, az, 80));
    const dim = alt < 0 ? 0.45 : 1; sprite.material.opacity = sprite.userData.base * dim; lab.material.opacity = dim;
  };
  moon.userData.base = 1; gc.userData.base = 1;
  const setTime = tms => {
    t0 = tms; const t = new Date(tms);
    sky.matrix.makeBasis(horiz(0, 0, t), horiz(0, 90, t), horiz(6, 0, t)); sky.matrixWorldNeedsUpdate = true;
    const mEq = A.Equator('Moon', t, obs, true, true), mh = A.Horizon(t, obs, mEq.ra, mEq.dec, 'normal');
    moon.userData.base = 1;
    const ph = A.MoonPhase(t); if (Math.abs(ph - moonPh) > 1.5) { moonPh = ph; drawMoon(moonG, ph); moonTex.needsUpdate = true; }
    place(moon, moonL, mh.altitude, mh.azimuth, 4);
    const g = A.Horizon(t, obs, 17.7611, -29.0078, 'normal');
    place(gc, gcL, g.altitude, g.azimuth, 5);
    const sEq = A.Equator('Sun', t, obs, true, true), sAlt = A.Horizon(t, obs, sEq.ra, sEq.dec, 'normal').altitude;
    glow.material.opacity = mode === 'ar' ? 0 : Math.min(0.97, Math.max(0, (sAlt + 18) / 20));
    if (mode === 'dome') buildBand(t);
    draw();
  };

  function setMode(m) {
    mode = m;
    const domeOn = m === 'dome', arOn = m === 'ar';
    dome.visible = domeOn;
    sky.visible = !domeOn; below.visible = !domeOn; glow.visible = !domeOn; rings.forEach(r => (r.visible = !domeOn)); ridge.visible = !domeOn;
    skyMat.opacity = arOn ? 0.45 : 1;
    below.material.opacity = arOn ? 0.25 : 0.9;
    renderer.setClearColor(0x05070b, arOn ? 0 : 1);
    video.style.display = arOn ? 'block' : 'none';
    setTime(t0); aim(); draw();
  }

  // ----- 손 조작 -----
  const pts = new Map(); let pinch0 = 0, fov0 = fov, r0 = orbitR;
  const cv = renderer.domElement; cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); fov0 = fov; r0 = orbitR; } });
  cv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId) || mode === 'ar') return;
    const p = pts.get(e.pointerId), dx = e.clientX - p.x, dy = e.clientY - p.y; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {
      const [a, b] = [...pts.values()], k = pinch0 / Math.hypot(a.x - b.x, a.y - b.y);
      if (mode === 'dome') orbitR = Math.min(500, Math.max(140, r0 * k)); else fov = Math.min(100, Math.max(15, fov0 * k));
    } else if (mode === 'dome') { orbitAz -= dx * 0.4; orbitEl = Math.min(88, Math.max(5, orbitEl + dy * 0.3)); }
    else { const k = fov / el.clientHeight; yaw -= dx * k; pitch = Math.min(89, Math.max(-60, pitch + dy * k)); }
    aim(); draw();
  });
  const up = e => pts.delete(e.pointerId);
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => {
    e.preventDefault(); const k = e.deltaY > 0 ? 1.1 : 0.9;
    if (mode === 'dome') orbitR = Math.min(500, Math.max(140, orbitR * k)); else fov = Math.min(100, Math.max(15, fov * k));
    aim(); draw();
  }, { passive: false });

  // ----- 카메라로 보기(AR): 방향 센서 + 뒤 카메라 -----
  const euler = new THREE.Euler(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)), zee = new THREE.Vector3(0, 0, 1);
  function onOrient(e) {
    // 북쪽 기준 방위: 아이폰은 webkitCompassHeading(시계방향), 안드로이드는 absolute alpha(반시계방향)
    let alpha = e.webkitCompassHeading != null ? 360 - e.webkitCompassHeading : e.alpha;
    if (alpha == null || e.beta == null) return;
    const orient = (screen.orientation?.angle || window.orientation || 0) * D;
    euler.set(e.beta * D, alpha * D, -e.gamma * D, 'YXZ');
    const q = new THREE.Quaternion().setFromEuler(euler);
    q.multiply(q1); q.multiply(q0.setFromAxisAngle(zee, -orient));
    arQuat = q; aim(); draw();
  }
  async function startAR() {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      const r = await DeviceOrientationEvent.requestPermission();
      if (r !== 'granted') throw new Error('방향 센서 사용이 허용되지 않았습니다.');
    }
    if (!('ondeviceorientation' in window) && !('ondeviceorientationabsolute' in window)) throw new Error('이 기기에는 방향 센서가 없습니다. 휴대폰에서 사용해 주십시오.');
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      video.srcObject = stream; el.prepend(video); await video.play();
    } catch { /* 카메라 없이도 센서로 하늘은 돌아간다 */ }
    window.addEventListener('deviceorientationabsolute', onOrient);
    window.addEventListener('deviceorientation', onOrient);
    fov = 60; setMode('ar');
  }
  function stopAR() {
    window.removeEventListener('deviceorientationabsolute', onOrient);
    window.removeEventListener('deviceorientation', onOrient);
    stream?.getTracks().forEach(t => t.stop()); stream = null; video.remove(); arQuat = null; fov = 75;
    setMode('look');
  }

  const size = () => {
    const w = el.clientWidth, h = el.clientHeight || 300;
    renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    cam.aspect = w / h; aim(); draw();
  };
  const ro = new ResizeObserver(size); ro.observe(el);
  size(); setTime(ms);
  return {
    setTime, setMode, startAR, stopAR,
    get mode() { return mode; },
    lookAt(alt, az) { if (mode === 'dome') { orbitAz = az + 180; } else { yaw = az; pitch = Math.max(5, Math.min(70, alt)); } aim(); draw(); },
    resize: size,
    dispose() { stopAR(); ro.disconnect(); renderer.dispose(); renderer.forceContextLoss?.(); el.innerHTML = ''; },
  };
}

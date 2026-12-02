// 드론 비행 시뮬(이해용): 실제 3D 지형 위에서 예보 바람(10m·120m)과 돌풍을 받으며 날린다.
// 기체는 그리지 않고 코드로 만든 3D 모델이다(three.js). 바람은 높이에 따라 이어 붙인 값.
// 핵심 체험: 바람이 기체 최대 속도를 넘으면 밀려나고, 맞바람 귀환에 배터리가 빨리 닳는다.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';
import { spec } from '../js/gear.js';
import { shell, place, dn } from './common.js';

const $ = s => document.querySelector(s), sim = $('#sim');
const R2D = 180 / Math.PI, D2R = Math.PI / 180;
const lat0 = place.lat, lon0 = place.lon;
const myD = { spd: spec('drone', 'drone', 'speed_ms'), t: spec('drone', 'drone', 'flight_min') };
const S0 = await shell({
  title: '드론 비행 시뮬',
  conds: [
    { id: 'w10', label: '지상(10m) 바람', min: 0, max: 25, step: 0.5, unit: 'm/s', def: 4, from: (v, i) => v.wind[i] },
    { id: 'w120', label: '120m 바람', min: 0, max: 30, step: 0.5, unit: 'm/s', def: 7, from: (v, i) => v.wind120?.[i] ?? v.wind[i] * 1.6 },
    { id: 'dir', label: '바람이 오는 방향', min: 0, max: 355, step: 5, def: 270, fmt: d => `${dn(d)} ${d}°`, from: (v, i) => v.windDir120?.[i] ?? v.windDir[i] },
    { id: 'gust', label: '돌풍', min: 0, max: 30, step: 0.5, unit: 'm/s', def: 8, from: (v, i) => Math.max(v.gust[i] ?? 0, v.wind[i] ?? 0) },
    { id: 'temp', label: '기온', min: -20, max: 40, step: 1, unit: '°C', def: 10, from: (v, i) => v.temp[i] },
    { id: 'vmax', label: '기체 최대 속도', min: 6, max: 25, step: 0.5, unit: 'm/s', def: myD.spd?.value || 16 },
    { id: 'tmin', label: '비행 시간(배터리)', min: 8, max: 45, step: 1, unit: '분', def: myD.t?.value || 30 },
  ],
  hud: [{ id: 'agl', label: '고도', unit: 'm' }, { id: 'spd', label: '속도', unit: 'm/s' }, { id: 'wind', label: '이 높이 바람', unit: 'm/s' }, { id: 'dist', label: '거리', unit: 'm' }, { id: 'bat', label: '배터리', unit: '%' }],
  note: '바람은 지상과 120m 예보 사이를 높이에 따라 이어 붙인 값이고, 돌풍은 그 범위에서 무작위로 흔듭니다. 기체는 보이게 크게 그렸습니다. 비행 판단은 기체 설명서와 현장 확인을 따르십시오.',
  credit: '지형 Mapzen Terrain Tiles(AWS) · 지도 OpenFreeMap © OpenMapTiles © OpenStreetMap · 3D three.js',
});
S0.root.insertAdjacentHTML('beforeend', '<p class="scale-note">기체는 실제보다 크게 그림<br><b>노란 선</b> = 지나온 길<span class="long">(바람에 밀린 만큼 휘어짐)</span></p>');
const C = S0.V;
// ---------- 바람: 높이별(로그 분포) + 돌풍 ----------
let gustT = 0, gustV = 0, gustDir = 0;
function windAt(h, dt = 0) {
  const z0 = 0.05, hh = Math.max(h, 0.5);
  const base = hh <= 10 ? C.w10 * Math.log(hh / z0) / Math.log(10 / z0) : C.w10 + (C.w120 - C.w10) * Math.min(1.3, Math.log(hh / 10) / Math.log(12));
  // 돌풍: 평균보다 (돌풍-평균)만큼 위로 가끔 튄다(높을수록 조금 더)
  if (dt) { gustT -= dt; if (gustT <= 0) { gustT = 1.5 + Math.random() * 4; gustV = Math.random() < 0.45 ? Math.random() : 0; gustDir = (Math.random() - 0.5) * 30; } }
  const g = Math.max(0, C.gust - C.w10) * gustV * (0.7 + Math.min(1, hh / 120) * 0.5);
  const sp = Math.max(0, base + g), to = (C.dir + 180 + gustDir * gustV) * D2R;   // 바람이 "불어 가는" 방향
  return { sp, e: sp * Math.sin(to), n: sp * Math.cos(to) };
}

// ---------- 지도(3D 지형) ----------
const DEM = { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 14, attribution: 'Mapzen Terrain Tiles' };
const map = new maplibregl.Map({ container: 'map', style: 'https://tiles.openfreemap.org/styles/dark', center: [lon0, lat0], zoom: 17.4, pitch: 66, bearing: 0, maxPitch: 85, attributionControl: { compact: true } });
{ const el = document.getElementById('map'); el.insertAdjacentHTML('afterend', '<p class="map-wait" role="status"><i class="ph ph-circle-notch"></i>지도·지형 불러오는 중…</p>'); const w = el.parentElement.querySelector('.map-wait'), done = () => w?.remove(); map.once('idle', done); setTimeout(done, 20000); }
map.on('style.load', () => {
  map.addSource('dem', DEM); map.addSource('dem-hs', DEM);
  map.setTerrain({ source: 'dem', exaggeration: 1 });
  const firstSym = map.getStyle().layers.find(l => l.type === 'symbol')?.id;
  map.addLayer({ id: 'hs', type: 'hillshade', source: 'dem-hs', paint: { 'hillshade-shadow-color': '#02060a', 'hillshade-highlight-color': '#4d8fa3', 'hillshade-accent-color': '#0c2230', 'hillshade-exaggeration': 0.75 } }, firstSym);
  for (const l of map.getStyle().layers) {
    if (l.type === 'background') try { map.setPaintProperty(l.id, 'background-color', '#0d1820'); } catch { /* */ }
    if (l.type === 'fill' && /water/.test(l.id)) try { map.setPaintProperty(l.id, 'fill-color', '#0a2233'); } catch { /* */ }
    if (l.type === 'symbol' && /name/.test(JSON.stringify(l.layout?.['text-field'] || ''))) try { map.setLayoutProperty(l.id, 'text-field', (place.lat > 32.8 && place.lat < 38.9 && place.lon > 124 && place.lon < 131.9 ? ['coalesce', ['get', 'name:ko'], ['get', 'name']] : ['coalesce', ['get', 'name:ko'], ['get', 'name:en'], ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']])); } catch { /* */ }
  }
  try { map.setSky({ 'sky-color': '#07121b', 'horizon-color': '#2f6d86', 'fog-color': '#0b1a24', 'fog-ground-blend': 0.6, 'horizon-fog-blend': 0.6, 'sky-horizon-blend': 0.7, 'atmosphere-blend': 0 }); } catch { /* */ }
  map.addLayer(layer);
});

// ---------- 기체 상태 ----------
const S = { e: 0, n: 0, agl: 0, ve: 0, vn: 0, vu: 0, hdg: 0, bat: 1, flying: false, rth: false, landed: true, tiltP: 0, tiltR: 0, maxDist: 0, cam: 'chase' };
const IN = { fwd: 0, right: 0, up: 0, yaw: 0 };
let groundH0 = null;   // 이륙 지점 지면 높이(해발 m)
const m2ll = (e, n) => [lon0 + e / (111320 * Math.cos(lat0 * D2R)), lat0 + n / 111320];
const groundAt = (e, n) => map.queryTerrainElevation?.(m2ll(e, n)) ?? groundH0 ?? 0;

// ---------- three.js 층 ----------
const K = 48;   // 화면에서 보이게 기체를 크게 그린다(실제 약 0.3m)
const layer = {
  id: 'drone3d', type: 'custom', renderingMode: '3d',
  onAdd(m, gl) {
    this.cam = new THREE.Camera(); this.scene = new THREE.Scene();
    this.scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x0b1a24, 1.4));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(60, 120, 40); this.scene.add(sun);
    this.drone = buildDrone(); this.scene.add(this.drone);
    this.tether = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineDashedMaterial({ color: 0x35d0c4, dashSize: 3, gapSize: 3, transparent: true, opacity: 0.6 }));
    this.scene.add(this.tether);
    this.home = new THREE.Mesh(new THREE.RingGeometry(10, 12, 48), new THREE.MeshBasicMaterial({ color: 0x35d0c4, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }));
    this.home.rotation.x = -Math.PI / 2; this.scene.add(this.home);
    this.ceiling = new THREE.Mesh(new THREE.RingGeometry(0, 80, 64), new THREE.MeshBasicMaterial({ color: 0xff5a5f, side: THREE.DoubleSide, transparent: true, opacity: 0.06, depthWrite: false }));
    this.ceiling.rotation.x = -Math.PI / 2; this.scene.add(this.ceiling);
    this.wind = buildWind(); this.scene.add(this.wind.mesh);
    // 지나온 길(최근 약 2천 점): 바람에 얼마나 밀렸는지 눈에 보이게
    this.trackPos = new Float32Array(2000 * 3); this.trackN = 0;
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(this.trackPos, 3)); tg.setDrawRange(0, 0);
    this.track = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: 0xffc94d, transparent: true, opacity: 0.75 })); this.track.frustumCulled = false; this.scene.add(this.track);
    this.renderer = new THREE.WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: true });
    this.renderer.autoClear = false;
  },
  render(gl, args) {
    if (groundH0 == null) { const g = map.queryTerrainElevation?.([lon0, lat0]); if (g == null) return; groundH0 = g; }
    const mc = maplibregl.MercatorCoordinate.fromLngLat([lon0, lat0], groundH0), s = mc.meterInMercatorCoordinateUnits();
    const M = new THREE.Matrix4().fromArray(args?.defaultProjectionData?.mainMatrix || args);
    const L = new THREE.Matrix4().makeTranslation(mc.x, mc.y, mc.z).scale(new THREE.Vector3(s, -s, s)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
    this.cam.projectionMatrix = M.multiply(L);
    // 모델 좌표: x=동, y=위, z=남 (m, 이륙 지점 지면 기준)
    const gh = groundAt(S.e, S.n) - groundH0, y = gh + S.agl;
    this.drone.position.set(S.e, y + 0.15 * K, -S.n);
    this.drone.rotation.set(0, 0, 0); this.drone.rotateY(-S.hdg * D2R); this.drone.rotateX(-S.tiltP); this.drone.rotateZ(-S.tiltR);
    for (const r of this.drone.userData.rotors) r.rotation.y += S.flying ? 0.9 : 0.05;
    this.tether.geometry.setFromPoints([new THREE.Vector3(S.e, gh, -S.n), new THREE.Vector3(S.e, y, -S.n)]); this.tether.computeLineDistances();
    this.ceiling.position.set(S.e, gh + 150, -S.n); this.ceiling.visible = S.agl > 90; this.ceiling.material.opacity = 0.04 + 0.16 * Math.min(1, Math.max(0, (S.agl - 90) / 60));
    if (S.flying) {
      const n = this.trackN, lp = n ? [this.trackPos[(n - 1) * 3], this.trackPos[(n - 1) * 3 + 1], this.trackPos[(n - 1) * 3 + 2]] : null;
      if (!lp || Math.hypot(lp[0] - S.e, lp[1] - y, lp[2] + S.n) > 1.5) {
        if (n >= 2000) { this.trackPos.copyWithin(0, 3); this.trackN = 1999; }
        this.trackPos.set([S.e, y, -S.n], this.trackN * 3); this.trackN++;
        this.track.geometry.attributes.position.needsUpdate = true; this.track.geometry.setDrawRange(0, this.trackN);
      }
    }
    stepWind(this.wind, S, gh);
    this.renderer.resetState(); this.renderer.render(this.scene, this.cam);
    map.triggerRepaint();
  },
};

// 코드로 만든 쿼드콥터: 몸통·팔·모터·프로펠러 원판·앞뒤 불빛
function buildDrone() {
  const g = new THREE.Group(), k = K;
  const body = new THREE.MeshStandardMaterial({ color: 0x3a4650, metalness: 0.4, roughness: 0.45 }), dark = new THREE.MeshStandardMaterial({ color: 0x14191e, metalness: 0.3, roughness: 0.6 });
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.16 * k, 0.06 * k, 0.24 * k), body); g.add(core);
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.12 * k, 0.03 * k, 0.16 * k), dark); top.position.y = 0.045 * k; g.add(top);
  const cam = new THREE.Mesh(new THREE.SphereGeometry(0.03 * k, 16, 12), dark); cam.position.set(0, -0.03 * k, -0.13 * k); g.add(cam);
  g.userData.rotors = [];
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.012 * k, 0.012 * k, 0.22 * k, 8), body);
    arm.rotation.z = Math.PI / 2; arm.rotation.y = Math.atan2(sz, sx); arm.position.set(sx * 0.09 * k, 0, sz * 0.1 * k); g.add(arm);
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.022 * k, 0.022 * k, 0.03 * k, 16), dark); motor.position.set(sx * 0.17 * k, 0.02 * k, sz * 0.18 * k); g.add(motor);
    const rot = new THREE.Group(); rot.position.set(sx * 0.17 * k, 0.04 * k, sz * 0.18 * k);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.1 * k, 28), new THREE.MeshBasicMaterial({ color: 0x9fd8e0, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })); disc.rotation.x = -Math.PI / 2; rot.add(disc);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2 * k, 0.004 * k, 0.018 * k), dark); rot.add(blade);
    g.add(rot); g.userData.rotors.push(rot);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.012 * k, 8, 8), new THREE.MeshBasicMaterial({ color: sz < 0 ? 0x3dff9a : 0xff3b3b })); led.position.set(sx * 0.17 * k, -0.005 * k, sz * 0.18 * k); g.add(led);
  }
  return g;
}

// 바람 입자: 기체 주변 상자 안의 짧은 선이 그 높이 바람으로 흐른다(색: 청록→노랑→빨강)
function buildWind() {
  const N = 520, pos = new Float32Array(N * 6), col = new Float32Array(N * 6), P = [];
  for (let i = 0; i < N; i++) P.push({ x: (Math.random() - 0.5) * 360, y: Math.random() * 200, z: (Math.random() - 0.5) * 360, life: Math.random(), g: null });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
  mesh.frustumCulled = false;
  return { mesh, P, pos, col, t: performance.now() };
}
const cA = new THREE.Color(0x35d0c4), cB = new THREE.Color(0xffc94d), cC = new THREE.Color(0xff5a5f), tmpC = new THREE.Color();
function stepWind(W, S, gh) {
  const now = performance.now(), dt = Math.min(0.05, (now - W.t) / 1000); W.t = now; W.k = ((W.k || 0) + 1) % 40;
  const cx = S.e, cz = -S.n;
  W.P.forEach((p, i) => {
    const h = p.y, w = windAt(h);
    p.x += w.e * dt * 3; p.z -= w.n * dt * 3; p.life -= dt * 0.35;   // 3배 빠르게 보여 흐름이 읽히게
    if (p.life <= 0 || Math.abs(p.x - cx) > 180 || Math.abs(p.z - cz) > 180) { p.x = cx + (Math.random() - 0.5) * 360; p.z = cz + (Math.random() - 0.5) * 360; p.y = Math.random() * 200; p.life = 0.6 + Math.random() * 0.4; p.g = null; }
    // 입자 높이는 그 자리 지면 기준(산을 넘는 바람이 땅을 뚫지 않게). 지면 높이는 태어날 때와 가끔만 다시 잰다.
    if (p.g == null || (i + W.k) % 40 === 0) p.g = groundAt(p.x, -p.z) - groundH0;
    const len = 4 + w.sp * 2.2, ux = w.sp ? w.e / w.sp : 0, uz = w.sp ? -w.n / w.sp : 0, y = p.g + h;
    W.pos.set([p.x, y, p.z, p.x + ux * len, y, p.z + uz * len], i * 6);
    const t = Math.min(1, w.sp / Math.max(8, C.vmax)); t < 0.5 ? tmpC.copy(cA).lerp(cB, t * 2) : tmpC.copy(cB).lerp(cC, (t - 0.5) * 2);
    const a = Math.min(1, p.life * 2) * (0.35 + 0.65 * Math.min(1, w.sp / 6));
    W.col.set([tmpC.r * a * 0.2, tmpC.g * a * 0.2, tmpC.b * a * 0.2, tmpC.r * a, tmpC.g * a, tmpC.b * a], i * 6);
  });
  W.mesh.geometry.attributes.position.needsUpdate = true; W.mesh.geometry.attributes.color.needsUpdate = true;
}

// ---------- 조종(막대 두 개·키보드) ----------
function stick(el, onMove) {
  const knob = el.querySelector('i'); let id = null, r = 0;
  const move = (x, y) => { const b = el.getBoundingClientRect(); r = b.width / 2; let dx = x - (b.left + r), dy = y - (b.top + r); const d = Math.hypot(dx, dy); if (d > r * 0.8) { dx *= r * 0.8 / d; dy *= r * 0.8 / d; } knob.style.transform = `translate(${dx}px, ${dy}px)`; onMove(dx / (r * 0.8), -dy / (r * 0.8)); };
  el.addEventListener('pointerdown', e => { id = e.pointerId; el.setPointerCapture(id); el.classList.add('on'); move(e.clientX, e.clientY); });
  el.addEventListener('pointermove', e => { if (e.pointerId === id) move(e.clientX, e.clientY); });
  const end = e => { if (e.pointerId !== id) return; id = null; el.classList.remove('on'); knob.style.transform = ''; onMove(0, 0); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
stick($('#stickL'), (x, y) => { IN.yaw = x; IN.up = y; });
stick($('#stickR'), (x, y) => { IN.right = x; IN.fwd = y; });
const KEYS = new Set();
addEventListener('keydown', e => { if (e.target.closest?.('input,select')) return; KEYS.add(e.code); if (e.code === 'Space') { e.preventDefault(); toggleFly(); } if (e.code === 'KeyH') S.rth = S.flying; });
addEventListener('keyup', e => KEYS.delete(e.code));
const keyAxis = (a, b) => (KEYS.has(a) ? 1 : 0) - (KEYS.has(b) ? 1 : 0);

function toggleFly() {
  if (!S.flying) { if (S.bat <= 0.02) return; S.flying = true; S.landed = false; S.rth = false; IN.up = 0; S.vu = 2.5; sim.dataset.state = 'air'; $('#takeoff span').textContent = '착륙'; $('#takeoff i').className = 'ph ph-arrow-line-down'; }
  else { S.landing = true; }
}
$('#takeoff').onclick = toggleFly;
$('#rth').onclick = () => { if (S.flying) S.rth = true; };
$('#camBtn').onclick = () => { S.cam = S.cam === 'chase' ? 'top' : S.cam === 'top' ? 'free' : 'chase'; $('#camBtn span').textContent = { chase: '뒤에서', top: '위에서', free: '자유' }[S.cam]; };

// ---------- 물리(초당 60번) ----------
let last = performance.now(), warnMsg = '';
function step() {
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
  const fwd = IN.fwd || keyAxis('KeyW', 'KeyS'), right = IN.right || keyAxis('KeyD', 'KeyA'), up = IN.up || keyAxis('ArrowUp', 'ArrowDown'), yaw = IN.yaw || keyAxis('ArrowRight', 'ArrowLeft');
  const w = windAt(Math.max(0, S.agl), dt), vmax = C.vmax;
  let want = { e: 0, n: 0 }, climb = 0;
  if (S.flying) {
    S.hdg = (S.hdg + yaw * 70 * dt + 360) % 360;
    const h = S.hdg * D2R;
    if (S.rth) {   // 귀환: 집 쪽으로 최고 속도, 가까우면 내려앉는다
      const d = Math.hypot(S.e, S.n);
      if (d > 3) { want = { e: -S.e / d * vmax, n: -S.n / d * vmax }; S.hdg = (Math.atan2(-S.e, -S.n) * R2D + 360) % 360; climb = S.agl < 30 ? 3 : 0; }
      else { S.landing = true; }
    } else {
      want = { e: vmax * (fwd * Math.sin(h) + right * Math.cos(h)), n: vmax * (fwd * Math.cos(h) - right * Math.sin(h)) };
      climb = up > 0 ? up * 5 : up * 4;
    }
    if (S.landing) { climb = -Math.min(3, Math.max(0.6, S.agl * 0.6)); }
    // 기체가 낼 수 있는 대기 속도는 최대 속도까지. 바람이 그보다 세면 밀린다.
    let ae = want.e - w.e, an = want.n - w.n; const a = Math.hypot(ae, an);
    if (a > vmax) { ae *= vmax / a; an *= vmax / a; }
    const ge = ae + w.e, gn = an + w.n, k = 1 - Math.exp(-dt / 0.7);
    S.ve += (ge - S.ve) * k; S.vn += (gn - S.vn) * k; S.vu += (climb - S.vu) * (1 - Math.exp(-dt / 0.4));
    S.e += S.ve * dt; S.n += S.vn * dt; S.agl = Math.max(0, S.agl + S.vu * dt);
    // 기울기: 공기에 대해 미는 만큼(보기용)
    const h2 = S.hdg * D2R, fa = ae * Math.sin(h2) + an * Math.cos(h2), ra = ae * Math.cos(h2) - an * Math.sin(h2);
    S.tiltP += (Math.atan(fa / 40) - S.tiltP) * k * 2; S.tiltR += (Math.atan(ra / 40) - S.tiltR) * k * 2;
    // 배터리: 대기 속도가 빠를수록, 오를수록 많이 쓴다. 추우면 용량이 준다.
    const cold = C.temp < 0 ? 0.75 : C.temp < 10 ? 0.9 : 1;
    const p = 0.55 + 0.45 * (Math.hypot(ae, an) / vmax) ** 2 + 0.12 * Math.max(0, S.vu) / 5;
    S.bat = Math.max(0, S.bat - p / (0.72 * C.tmin * 60 * cold) * dt);
    if (S.bat <= 0 && !S.landing) { S.landing = true; warn('배터리가 다 떨어져 그 자리에 내려앉습니다. 바다나 숲이면 기체를 잃습니다.'); }
    if (S.landing && S.agl <= 0.05) { S.flying = false; S.landing = false; S.rth = false; S.agl = 0; S.ve = S.vn = S.vu = 0; S.tiltP = S.tiltR = 0; sim.dataset.state = 'ground'; $('#takeoff span').textContent = '이륙'; $('#takeoff i').className = 'ph ph-arrow-line-up'; }
  }
  hud(w);
  camera();
  requestAnimationFrame(step);
}

// 귀환 계산: 집 쪽으로 낼 수 있는 대지 속도(옆바람은 빼고 앞뒤 바람은 더하고 뺀다)
function homeNeed(w) {
  const d = Math.hypot(S.e, S.n); if (d < 5) return { d, need: 0, ok: true };
  const ue = -S.e / d, un = -S.n / d, along = w.e * ue + w.n * un, cross = Math.abs(w.e * -un + w.n * ue);
  const vg = Math.sqrt(Math.max(0, C.vmax ** 2 - cross ** 2)) + along;
  if (vg <= 0.3) return { d, need: Infinity, ok: false, vg };
  const tSec = d / vg + S.agl / 3, cold = C.temp < 0 ? 0.75 : C.temp < 10 ? 0.9 : 1;
  const need = tSec * 1.0 / (0.72 * C.tmin * 60 * cold);
  return { d, need, ok: need < S.bat - 0.1, vg };
}
function warn(t) { warnMsg = t; S0.warn(t); }
function hud(w) {
  const sp = Math.hypot(S.ve, S.vn), H = homeNeed(w);
  S0.hud('agl', Math.round(S.agl)); S0.hud('spd', sp.toFixed(1)); S0.hud('wind', w.sp.toFixed(1)); S0.hud('dist', Math.round(H.d)); S0.hud('bat', `${Math.round(S.bat * 100)}${H.need > 0 && isFinite(H.need) ? ` (귀환 ${Math.round(H.need * 100)})` : ''}`);
  sim.classList.toggle('lowbat', S.bat < 0.25);
  let m = '';
  if (S.flying) {
    if (w.sp > C.vmax * 0.98) m = `이 높이 바람(${w.sp.toFixed(1)}m/s)이 기체 최대 속도(${C.vmax}m/s)를 넘어 제자리를 지키지 못하고 밀립니다.`;
    else if (!H.ok && H.need === Infinity) m = '맞바람이 너무 세서 집 쪽으로 나아가지 못합니다. 고도를 낮추면 바람이 약해집니다.';
    else if (!H.ok) m = `지금 돌아가도 배터리가 빠듯합니다(귀환에 약 ${Math.round(H.need * 100)}% 필요). 귀환을 누르십시오.`;
    else if (S.agl > 150) m = '지면에서 150m를 넘었습니다. 한국은 비행승인 대상 고도입니다.';
  }
  if (m !== warnMsg && !(S.bat <= 0)) warn(m);
}
function camera() {
  const ll = m2ll(S.e, S.n);
  if (S.cam === 'chase') map.jumpTo({ center: ll, bearing: S.hdg, pitch: 66, zoom: 17.6 - Math.min(1.6, S.agl / 110) });
  else if (S.cam === 'top') map.jumpTo({ center: ll, bearing: 0, pitch: 0, zoom: 16.8 });
}

map.on('load', () => requestAnimationFrame(step));

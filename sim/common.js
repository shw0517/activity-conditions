// 시뮬 공통 틀: 머리줄 · 계기 표시 · 조건 판(지금/날짜 고르기 + 슬라이더) · 예보 받기.
// 쓰는 법: const S = await shell({ title, conds: [{ id, label, min, max, step, unit, from: (v, i) => 값 }], hud: [{ id, label, unit }] })
import { fetchConditions } from '../js/sources/index.js?v=20261209165139';
export const qs = new URLSearchParams(location.search);
// id 가 오면 등록 장소(서버가 만든 그 장소 예보·바다·대기질), 없으면 지점(가까운 등록 장소 바다·대기질을 서버가 붙인다)
export const place = (() => { const [lat, lon] = (qs.get('p') || '37.627,128.742').split(',').map(Number), id = qs.get('id'); return { id: id || undefined, custom: !id, lat, lon, name: qs.get('n') || (qs.get('p') ? '고른 지점' : '강릉 안반데기'), sea: undefined }; })();
const DIRS = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
export const dn = d => DIRS[Math.round(((d % 360) + 360) % 360 / 45) % 8];
export const D2R = Math.PI / 180;

export async function shell({ title, conds, hud = [], note = '', credit = '' }) {
  const root = document.getElementById('sim');
  root.insertAdjacentHTML('afterbegin', `
    <header class="bar">
      <button class="back" aria-label="뒤로"><i class="ph ph-arrow-left"></i></button>
      <div class="ttl"><span class="eyebrow">${title} · 이해용</span><b>${place.name}</b></div>
      <button class="cond-btn" aria-expanded="false"><i class="ph ph-sliders-horizontal"></i><span>조건</span></button>
    </header>
    <section class="hud">${hud.map(h => `<div class="g"><small>${h.label}</small><b data-h="${h.id}">-</b><em>${h.unit || ''}</em></div>`).join('')}</section>
    <p class="warn" hidden></p>
    <aside class="cond" hidden>
      <div class="cond-h"><b>조건</b><small>값을 바꾸면 바로 반영됩니다</small></div>
      <div class="cond-when"><select aria-label="예보 시각"><option>예보 받는 중…</option></select><button data-now>지금</button></div>
      ${conds.map(c => `<label>${c.label} <output data-o="${c.id}"></output><input type="range" data-c="${c.id}" min="${c.min}" max="${c.max}" step="${c.step}"></label>`).join('')}
      <p class="cond-foot">${note || '예보 값을 바탕으로 한 이해용 시뮬입니다. 실제 판단은 교육과 현장 확인을 따르십시오.'}</p>
    </aside>
    <p class="credit">이해용 시뮬 · 예보 GONOGO(ECMWF·ICON·GFS) · 바다 Copernicus Marine${credit ? ' · ' + credit : ''}</p>`);
  root.querySelector('.back').onclick = () => (history.length > 1 ? history.back() : (location.href = '../#/map'));
  const cb = root.querySelector('.cond-btn'), cp = root.querySelector('.cond');
  cb.onclick = () => { cp.hidden = !cp.hidden; cb.setAttribute('aria-expanded', !cp.hidden); };
  const V = {}, listeners = [];
  conds.forEach(c => { V[c.id] = c.def ?? c.min; });
  const show = () => conds.forEach(c => { const el = root.querySelector(`[data-c="${c.id}"]`); el.value = V[c.id]; root.querySelector(`[data-o="${c.id}"]`).textContent = c.fmt ? c.fmt(V[c.id]) : `${V[c.id]}${c.unit || ''}`; });
  conds.forEach(c => root.querySelector(`[data-c="${c.id}"]`).oninput = e => { V[c.id] = +e.target.value; show(); listeners.forEach(f => f(V)); });
  show();
  let fc = null, curI = 0;
  const sel = root.querySelector('.cond-when select');
  const apply = i => { curI = i; conds.forEach(c => { if (c.from) { const x = c.from(fc.v, i, fc); if (x != null && isFinite(x)) V[c.id] = Math.min(c.max, Math.max(c.min, Math.round(x / c.step) * c.step)); } }); show(); listeners.forEach(f => f(V)); };
  try {
    fc = await fetchConditions({ ...place });
    const fmt = ms => { const d = new Date(ms + fc.offset * 1000); return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${String(d.getUTCHours()).padStart(2, '0')}:00`; };
    const idx = fc.times.map((t, i) => ({ t, i })).filter(x => x.t + 3600e3 > Date.now()).slice(0, 96);
    const want = +qs.get('t') || 0, pick = want ? idx.reduce((a, b) => (Math.abs(b.t - want) < Math.abs(a.t - want) ? b : a), idx[0]) : idx[0];
    sel.innerHTML = idx.map(x => `<option value="${x.i}" ${x === pick ? 'selected' : ''}>${fmt(x.t)}${x === idx[0] ? ' (지금)' : ''}</option>`).join('');
    sel.onchange = () => apply(+sel.value);
    root.querySelector('[data-now]').onclick = () => { sel.selectedIndex = 0; apply(+sel.value); };
    apply(+sel.value);
  } catch { sel.innerHTML = '<option>예보를 못 받음 · 값을 직접 정하세요</option>'; }
  const warnEl = root.querySelector('.warn');
  return {
    V, fc, root, get i() { return curI; },
    onChange: f => listeners.push(f),
    // 화면에서 직접 조작(끌기·휠)한 값을 조건 막대에 반영: 범위 안으로 맞추고 막대·표시를 따라 움직인다
    set: patch => { for (const [k, v] of Object.entries(patch)) { const c = conds.find(x => x.id === k); if (c && isFinite(v)) V[k] = Math.min(c.max, Math.max(c.min, v)); } show(); listeners.forEach(f => f(V)); },
    hud: (id, val) => { const el = root.querySelector(`[data-h="${id}"]`); if (el) el.textContent = val; },
    hudLabel: (id, label, unit) => { const b = root.querySelector(`[data-h="${id}"]`); if (!b) return; b.previousElementSibling.textContent = label; if (unit != null) b.nextElementSibling.textContent = unit; },
    warn: t => { warnEl.textContent = t || ''; warnEl.hidden = !t; },
  };
}

// 지도 시뮬용: 어두운 지도 + (선택) 3D 지형·음영. 다 준비되면 map을 돌려준다.
export function initMap(el, { center, zoom = 12, pitch = 0, terrain = false } = {}) {
  const DEM = { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 14 };
  const map = new maplibregl.Map({ container: el, style: 'https://tiles.openfreemap.org/styles/dark', center, zoom, pitch, maxPitch: 80, attributionControl: { compact: true } });
  // 지도 타일이 늦게 오면 까만 화면만 보인다. 처음 다 그릴 때까지 안내를 띄운다.
  el.insertAdjacentHTML('afterend', '<p class="map-wait" role="status"><i class="ph ph-circle-notch"></i>지도·지형 불러오는 중…</p>');
  const wait = el.parentElement.querySelector('.map-wait'), done = () => wait?.remove();
  map.once('idle', done); setTimeout(done, 20000);
  return new Promise(ok => map.on('style.load', () => {
    const firstSym = map.getStyle().layers.find(l => l.type === 'symbol')?.id;
    if (terrain) { map.addSource('dem', DEM); map.addSource('dem-hs', DEM); map.setTerrain({ source: 'dem', exaggeration: 1.2 }); }
    else map.addSource('dem-hs', DEM);
    map.addLayer({ id: 'hs', type: 'hillshade', source: 'dem-hs', paint: { 'hillshade-shadow-color': '#02060a', 'hillshade-highlight-color': '#4d8fa3', 'hillshade-exaggeration': 0.6 } }, firstSym);
    for (const l of map.getStyle().layers) {
      if (l.type === 'fill' && /water/.test(l.id)) try { map.setPaintProperty(l.id, 'fill-color', '#0a2233'); } catch { /* */ }
      if (l.type === 'symbol' && /name/.test(JSON.stringify(l.layout?.['text-field'] || ''))) try { map.setLayoutProperty(l.id, 'text-field', (place.lat > 32.8 && place.lat < 38.9 && place.lon > 124 && place.lon < 131.9 ? ['coalesce', ['get', 'name:ko'], ['get', 'name']] : ['coalesce', ['get', 'name:ko'], ['get', 'name:en'], ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']])); } catch { /* */ }
    }
    try { map.setSky({ 'sky-color': '#07121b', 'horizon-color': '#2f6d86', 'fog-color': '#0b1a24', 'atmosphere-blend': 0 }); } catch { /* */ }
    ok(map);
  }));
}
// 미터 → 경위도(작은 거리용)
export const offset = (lat, lon, e, n) => [lon + e / (111320 * Math.cos(lat * D2R)), lat + n / 111320];
// 바람이 "불어 가는" 방향 벡터(m/s): dir 은 불어오는 방향
export const windVec = (sp, dir) => ({ e: -sp * Math.sin(dir * D2R), n: -sp * Math.cos(dir * D2R) });

// 그림 시뮬용 캔버스: 크기 맞추기·매 프레임 그리기·색
export function canvasStage() {
  const el = document.getElementById('stage'), cv = document.createElement('canvas'); el.appendChild(cv); document.body.classList.add('cv');
  // 경고와 설명판을 아래에 한 묶음으로 쌓는다(그림은 bottomSafe 위까지만 그린다)
  const lg = document.getElementById('leg'), wn = document.querySelector('#sim .warn');
  if (lg && !lg.parentElement.classList.contains('bstack')) { const bs = document.createElement('div'); bs.className = 'bstack'; lg.before(bs); if (wn) bs.append(wn); bs.append(lg); }
  const ctx = cv.getContext('2d'); let W = 0, H = 0;
  const size = () => { const r = devicePixelRatio || 1; W = cv.clientWidth; H = cv.clientHeight; cv.width = W * r; cv.height = H * r; ctx.setTransform(r, 0, 0, r, 0, 0); };
  size(); addEventListener('resize', size);
  let draw = null, last = performance.now(), t = 0;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frame = now => { const dt = Math.min(0.05, (now - last) / 1000); last = now; t += reduce ? 0 : dt; draw?.(ctx, W, H, t, dt); requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
  return { ctx, get W() { return W; }, get H() { return H; }, onDraw: f => (draw = f) };
}
// 아래 설명 줄(캔버스 위에 글자를 그리지 않고 읽히는 판에 쓴다). 바뀔 때만 다시 쓴다.
let legLast = '';
export const leg = html => { if (html === legLast) return; legLast = html; const el = document.getElementById('leg'); if (el) el.innerHTML = html; };
// 캔버스 그림이 아래 경고·설명판과 겹치지 않게 쓸 수 있는 가장 아래 y
export const bottomSafe = H => { const b = document.querySelector('.bstack'); const top = b && b.offsetHeight ? b.getBoundingClientRect().top : H - 90; return Math.min(H - 110, top - 30); };
export const COL = { bg: '#070b0f', panel: '#0e141c', fg: '#eef4f6', fg2: '#a7b7bf', fg3: '#6f828b', line: 'rgba(255,255,255,.1)', acc: '#35d0c4', ok: '#3ddc97', fair: '#e3cf5f', warn: '#ffc94d', bad: '#ff5a5f', sea: '#0a2a3a' };
// 그림 글씨(12-10): 번역이 길면 글씨를 줄여 그림 폭 안에, 같은 그리기 한 번 안에서 먼저 쓴 글씨와 겹치면 아래(안 되면 위)로 비킨다.
const BOX = new WeakMap();
export const label = (ctx, s, x, y, c = COL.fg2, al = 'left', w = 500, sz = 12) => {
  s = (window.__tr || (q => q))(s);
  const f = n => `${w} ${n}px "IBM Plex Mono", ui-monospace, monospace`, cw = ctx.canvas.clientWidth || ctx.canvas.width, ch = ctx.canvas.clientHeight || ctx.canvas.height;
  ctx.font = f(sz); let tw = ctx.measureText(s).width;
  while (tw > cw - 12 && sz > 8) { sz -= 1; ctx.font = f(sz); tw = ctx.measureText(s).width; }
  let x0 = al === 'center' ? x - tw / 2 : al === 'right' ? x - tw : x;
  if (x0 < 4) { x += 4 - x0; x0 = 4; }
  if (x0 + tw > cw - 4) { x -= x0 + tw - (cw - 4); x0 = cw - 4 - tw; }
  let boxes = BOX.get(ctx); if (!boxes) { boxes = []; BOX.set(ctx, boxes); queueMicrotask(() => BOX.delete(ctx)); }
  const hit = yy => boxes.some(b => x0 < b.x + b.w + 2 && x0 + tw + 2 > b.x && yy - sz < b.y + 1 && yy + 1 > b.y - b.h);
  let y2 = y;
  for (let k = 0; k < 3 && hit(y2); k++) y2 += sz + 4;
  if (hit(y2) || y2 > ch - 2) { y2 = y; for (let k = 0; k < 3 && hit(y2); k++) y2 -= sz + 4; }
  y = y2; boxes.push({ x: x0, y, w: tw, h: sz });
  ctx.textAlign = al; ctx.fillStyle = c; ctx.fillText(s, x, y);
};

// 보기 바꾸기(예: 부력 | 조류). 아래 버튼 줄 왼쪽에 붙는다. 고른 값은 주소에 남겨 새로고침해도 같은 보기.
export function modes(list, onChange) {
  const row = document.querySelector('.ctl-row'); if (!row) return list[0][0];
  let cur = list.some(m => m[0] === qs.get('m')) ? qs.get('m') : list[0][0];
  row.insertAdjacentHTML('afterbegin', `<span class="mseg" role="tablist">${list.map(([id, name]) => `<button role="tab" data-m="${id}" aria-selected="${id === cur}">${name}</button>`).join('')}</span>`);
  row.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
    cur = b.dataset.m; row.querySelectorAll('[data-m]').forEach(x => x.setAttribute('aria-selected', x === b));
    const u = new URL(location.href); u.searchParams.set('m', cur); history.replaceState(null, '', u); onChange(cur);
  });
  return cur;
}

/* 새 지도(2026-12-23 대표 '지도를 4번 그림대로 만들어봐'): #/m 지구본 · #/m/<나라> 그 나라만 잘라 냄 · #/m/<지역> 그 지역만 잘라 내고 점·사진
   - 지도는 한 장. 고른 땅만 남기고 나머지는 사라지게 하면서 확대한다. 바탕 지도(길·글자)는 쓰지 않는다.
   - 땅 색 = 그 지역에서 바깥 장소가 오늘 얼마나 GO 인지(4만 곳 미리 판정, STAT 와 같은 자료). 동그라미 숫자는 쓰지 않음(대표가 싫어함).
   - 별 보기·오로라를 고르면 광해(도시 불빛, NASA)로 바꿔 볼 수 있고, 지역에서는 응급실을 켤 수 있다.
   - 경계: data/world/t(gtiles.js) · 지역 모양: data/world/regions/<나라>.json · 응급실: data/world/safety/<나라>.json */
import { useTiles } from '../engine/gtiles.js?v=20261223163626';

const GRP = [['', '모두'], ['dive', '다이빙', ['scuba', 'freedive']], ['snorkel', '스노클링', ['snorkel']], ['surf', '서핑', ['surf']], ['hike', '하이킹', ['hike', 'mountain']], ['stars', '별 보기', ['stars']], ['aurora', '오로라', ['aurora']], ['balloon', '열기구', ['balloon']], ['view', '전망', ['view']], ['sight', '명소', ['landmark', 'castle', 'ruin', 'oldtown', 'religion']]];
const PAL = { l: { g1: '#74bd8f', g2: '#c3e3cd', y: '#f5d999', r: '#e9a79c', n: '#dfe3e6', bg: '#ffffff', sea: '#e6eef2', line: '#ffffff', reg: '#e9edef', edge: '#c9d0d5', tx: '#17181a', halo: 'rgba(255,255,255,.85)' }, d: { g1: '#3b8a5c', g2: '#2b5a42', y: '#8a6c2c', r: '#8c4a42', n: '#303338', bg: '#131314', sea: '#1b2229', line: '#131314', reg: '#26292d', edge: '#4a4f55', tx: '#f2f2f2', halo: 'rgba(15,16,18,.85)' } };
const PT = { g: '#2B9A57', h: '#F2A51A', x: '#D8453C', i: '#2B9A57', s: '#b4babf' };
const GIBS = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png';
const SHORT = { 제주특별자치도: '제주', 강원특별자치도: '강원', 강원도: '강원', 경기도: '경기', 경상북도: '경북', 경상남도: '경남', 전라북도: '전북', 전북특별자치도: '전북', 전라남도: '전남', 충청북도: '충북', 충청남도: '충남' };
const FIT = ['US', 'ES', 'PT', 'EC'];   // 멀리 떨어진 섬이 많은 나라는 본토 기준(t/fit.json)
let act = '', lights = false, er = false;   // 화면을 나갔다 와도 고른 것은 남음

export async function mapPage(run, C, x) {
  const { ROOT, E, I, J, alive } = C, D = C.isDark() ? PAL.d : PAL.l, tr = s => ((window.__lang || 'ko') === 'ko' ? s : window.__tr?.(s) || s);
  document.body.classList.add('nm-on');
  ROOT.innerHTML = `<div class="nmx"><div class="nmh"><div class="nmt"><a class="bk" hidden aria-label="뒤로">${I('arrow-left')}</a><h1></h1><button class="sc" aria-label="찾기">${I('magnifying-glass')}</button></div><nav class="nma" aria-label="종목">${GRP.map(([k, n]) => `<button data-a="${k}">${n}</button>`).join('')}</nav></div>
  <div class="nmm"><div class="nmc" aria-label="지도"></div><div class="nmb"><button data-ly aria-label="지도에 보일 것">${I('stack')}</button><button data-me aria-label="내 위치">${I('crosshair')}</button></div><div class="nmy" hidden></div></div>
  <div class="nmp"><div class="nmk"></div><p class="nml"></p><div class="nmd"></div><div class="nmr"></div></div></div>`;
  const $ = s => ROOT.querySelector(s), box = $('.nmx'), el = $('.nmc');
  const [X, P, cs, zs] = await Promise.all([C.IDX(), C.PRE(), C.CTRY(), C.ZONES(), C.lib()]); if (!alive(run)) return;
  const ml = window.maplibregl; useTiles(ml);
  const days = P?.days || [], ok = P && P.n === X.r.length && P.h === X.h; let day = days.includes(C.D()) ? C.D() : days[0] || C.D();
  const Z = new Map(zs.map(z => [z[0], z])), cn = Object.fromEntries(cs.map(c => [c.code, c.n])), zShort = n => tr(SHORT[n] || n.replace(/(특별자치시|특별시|광역시)$/, '')), byZ = new Map(), byC = new Map();
  X.r.forEach((r, i) => { const z = X.z[r[2]]; (byZ.get(z[0]) || byZ.set(z[0], []).get(z[0])).push(i); (byC.get(z[1]) || byC.set(z[1], []).get(z[1])).push(i); });
  const S = () => (ok ? P.d[day] || '' : ''), inA = i => { const g = GRP.find(q => q[0] === act)?.[2]; return !g || g.includes(X.a[X.r[i][3]]); };
  const cnt = L => { const s = S(), o = { g: 0, h: 0, x: 0, i: 0, s: 0, n: 0 }; for (const i of L) if (inA(i)) { o.n++; if (o[s[i]] != null) o[s[i]]++; } return o; };
  const code = c => { const n = c.g + c.h + c.x; if (!n) return 0; const g = c.g / n; return g >= .7 ? 1 : g >= .45 ? 2 : c.x >= c.h ? 4 : 3; };
  const HOME = { ko: 'KR', ja: 'JP', zh: 'TW', es: 'ES' }[window.__lang || 'ko'] || '';
  let LK = '';
  let lv = 0, cc = '', zid = '', sel = '', shown = 20, marks = [], REG = null;

  /* ---------- 지도 ---------- */
  const M = new ml.Map({ container: el, center: [118, 18], zoom: 1, minZoom: .2, maxZoom: 13, attributionControl: false, dragRotate: false, pitchWithRotate: false, localIdeographFontFamily: 'SUITv, "Apple SD Gothic Neo", sans-serif', style: { version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf', projection: { type: ['interpolate', ['linear'], ['zoom'], 3.6, 'vertical-perspective', 5.2, 'mercator'] }, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': D.sea, 'background-color-transition': { duration: 500 } } }] } });
  C.keep(M); M.touchZoomRotate.disableRotation(); M.keyboard.disableRotation?.(); el.__map = M;
  const fc = f => ({ type: 'FeatureCollection', features: f }), pt = (c, p) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: c }, properties: p }), NO = ['==', ['get', 'cc'], '-'];
  await new Promise(r => M.once('style.load', r)); if (!alive(run)) return;
  const COL = ['match', ['coalesce', ['feature-state', 'c'], 0], 1, D.g1, 2, D.g2, 3, D.y, 4, D.r, D.n], DK = ['match', ['coalesce', ['feature-state', 'c'], 0], 99, '#14171d', '#14171d'], fade = { duration: 450 };
  M.addSource('c', { type: 'vector', tiles: ['gt://c/{z}/{x}/{y}'], minzoom: 0, maxzoom: 7 }); M.addSource('r', { type: 'vector', tiles: ['gt://r/{z}/{x}/{y}'], minzoom: 0, maxzoom: 9, promoteId: { r: 'zid' } });
  M.addSource('lt', { type: 'raster', tiles: [GIBS], tileSize: 256, maxzoom: 8 }); for (const k of ['one', 'names', 'pts', 'er']) M.addSource(k, { type: 'geojson', data: fc([]) });
  const V = (id, src, lay, type, paint, filter, layout) => M.addLayer({ id, source: src, ...(lay ? { 'source-layer': lay } : {}), type, paint, ...(filter ? { filter } : {}), ...(layout ? { layout } : {}) });
  V('c0', 'c', 'c', 'fill', { 'fill-color': D.n, 'fill-opacity': 1, 'fill-opacity-transition': fade });
  V('r0', 'r', 'r', 'fill', { 'fill-color': COL, 'fill-opacity': 1, 'fill-opacity-transition': fade });
  V('cl', 'c', 'c', 'line', { 'line-color': D.line, 'line-width': .9, 'line-opacity': 1, 'line-opacity-transition': fade });
  V('sh', 'one', '', 'fill', { 'fill-color': '#1c2a36', 'fill-opacity': C.isDark() ? 0 : .13, 'fill-translate': [0, 7] });
  V('r1', 'r', 'r', 'fill', { 'fill-color': COL }, NO); V('r2', 'one', '', 'fill', { 'fill-color': D.reg });
  V('lt', 'lt', '', 'raster', { 'raster-opacity': .95, 'raster-saturation': -.15 }, null, { visibility: 'none' });
  V('rl', 'r', 'r', 'line', { 'line-color': D.line, 'line-width': 1.4 }, NO); V('re', 'one', '', 'line', { 'line-color': D.edge, 'line-width': 1.1 });
  V('pts', 'pts', '', 'circle', { 'circle-color': ['match', ['get', 'v'], 'g', PT.g, 'h', PT.h, 'x', PT.x, 'i', PT.i, PT.s], 'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, ['match', ['get', 'v'], ['g', 'h', 'x', 'i'], 3, 1.9], 5, ['match', ['get', 'v'], ['g', 'h', 'x'], 5, 3.1], 10, ['match', ['get', 'v'], ['g', 'h', 'x'], 7.5, 4.7]], 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.4 }, null, { 'circle-sort-key': ['match', ['get', 'v'], 'g', 5, 'h', 4, 'x', 3, 1] });
  V('ps', 'pts', '', 'circle', { 'circle-color': ['match', ['get', 'v'], 'g', PT.g, 'h', PT.h, 'x', PT.x, 'i', PT.i, PT.s], 'circle-radius': 12, 'circle-stroke-color': '#fff', 'circle-stroke-width': 3 }, ['==', ['get', 'id'], '']);
  V('er', 'er', '', 'circle', { 'circle-color': ['match', ['get', 't'], 'ch', '#17181a', '#fff'], 'circle-radius': 8, 'circle-stroke-color': '#D8453C', 'circle-stroke-width': 2 }); V('ert', 'er', '', 'symbol', { 'text-color': ['match', ['get', 't'], 'ch', '#fff', '#D8453C'] }, null, { 'text-field': '+', 'text-size': 19, 'text-font': ['Noto Sans Bold'], 'text-offset': [0, -.05], 'text-allow-overlap': true, 'text-ignore-placement': true });
  V('nm', 'names', '', 'symbol', { 'text-color': D.tx, 'text-halo-color': D.halo, 'text-halo-width': 1.6 }, null, { 'text-field': ['get', 'n'], 'text-size': ['get', 'z'], 'text-font': ['Noto Sans Bold'], 'text-max-width': 7, 'symbol-sort-key': ['get', 'k'], 'text-padding': 6 });

  /* ---------- 색·점·이름 ---------- */
  const paint = () => { for (const [k, L] of byZ) M.setFeatureState({ source: 'r', sourceLayer: 'r', id: k }, { c: code(cnt(L)) }); };
  const narrow = () => act && ['stars', 'aurora', 'dive', 'surf', 'balloon'].includes(act);
  const dots = () => { const L = lv === 2 ? byZ.get(zid) || [] : narrow() ? (lv ? byC.get(cc) || [] : X.r.keys()) : [], s = S(), f = []; for (const i of L) { const r = X.r[i]; if (r[4] != null && inA(i)) f.push(pt([r[5], r[4]], { id: r[0], i, v: s[i] || '-' })); } M.getSource('pts').setData(fc(f)); };
  const names = async () => {
    let f = []; if (!lv) f = cs.map(c => pt([c.lon, c.lat], { n: tr(c.n), z: c.c > 700 ? 14 : 12.5, k: c.code === HOME ? -1e6 : -c.c }));
    else if (lv === 1) { const R = await region(); if (!alive(run) || lv !== 1) return; f = (R?.features || []).filter(q => q.properties.lx != null && byZ.has(q.properties.zid)).map(q => pt([q.properties.lx, q.properties.ly], { n: zShort(Z.get(q.properties.zid)?.[2] || ''), z: 15, k: -(byZ.get(q.properties.zid)?.length || 0) })); }
    M.getSource('names').setData(fc(f)); const w = lights || C.isDark(); M.setPaintProperty('nm', 'text-color', w ? '#fff' : D.tx); M.setPaintProperty('nm', 'text-halo-color', w ? 'rgba(8,10,14,.8)' : D.halo);
  };
  const region = async () => { const k = cc; if (REG?.k !== k) REG = { k, p: J(`/data/world/regions/${k}.json`).catch(() => null) }; return REG.p; };
  const rings = f => (f.geometry?.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry?.coordinates || []).map(p => p[0]);
  const land = async () => { let f = null; const k = zid; if (lv === 2) { const R = await region(); if (!alive(run) || k !== zid) return; f = R?.features.find(q => q.properties.zid === k); } M.getSource('one').setData(fc(f ? [f] : [])); };
  /* 광해: 도시 불빛 사진(NASA)을 고른 땅 모양으로 오려서 붙임. 지구본에서는 통째로 */
  const cutLight = async () => {
    const R = await region(); if (!RB || !R) return null; const turn = RB[1][0] > 180, L = R.features.filter(f => lv === 1 || f.properties.zid === zid).flatMap(rings).map(r => (turn ? r.map(p => (p[0] < 0 ? [p[0] + 360, p[1]] : p)) : r));
    const gx = (RB[1][0] - RB[0][0]) * .5, gy = (RB[1][1] - RB[0][1]) * .5; let a = 999, b = 90, c = -999, d = -90; for (const r of L) for (const p of r) { a = Math.min(a, p[0]); c = Math.max(c, p[0]); b = Math.min(b, p[1]); d = Math.max(d, p[1]); }
    a = Math.max(a, RB[0][0] - gx); c = Math.min(c, RB[1][0] + gx); b = Math.max(b, RB[0][1] - gy, -84); d = Math.min(d, RB[1][1] + gy, 84);
    const mx = v => (v + 180) / 360, my = v => .5 - Math.log(Math.tan(Math.PI / 4 + v * Math.PI / 360)) / (2 * Math.PI), W = mx(c) - mx(a), H = my(b) - my(d), z = Math.max(1, Math.min(8, Math.floor(Math.log2(5.5 / Math.max(W, H))))), n = 2 ** z, sc = Math.min(4, Math.max(1, Math.floor(1500 / (Math.max(W, H) * n * 256)))), px = n * 256 * sc;
    const cv = document.createElement('canvas'); cv.width = Math.ceil(W * px); cv.height = Math.ceil(H * px); const g = cv.getContext('2d'), X0 = mx(a) * px, Y0 = my(d) * px, S2 = 256 * sc, jobs = [];
    g.beginPath(); for (const r of L) { r.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](mx(p[0]) * px - X0, my(Math.max(-84.9, Math.min(84.9, p[1]))) * px - Y0)); g.closePath(); } g.clip('nonzero'); g.fillStyle = '#0b0d12'; g.fillRect(0, 0, cv.width, cv.height);
    for (let x = Math.floor(X0 / S2); x <= (X0 + cv.width) / S2; x++) for (let y = Math.max(0, Math.floor(Y0 / S2)); y <= Math.min(n - 1, (Y0 + cv.height) / S2); y++) jobs.push(new Promise(ok => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { g.drawImage(im, x * S2 - X0, y * S2 - Y0, S2 + .5, S2 + .5); ok(); }; im.onerror = ok; im.src = GIBS.replace('{z}', z).replace('{y}', y).replace('{x}', ((x % n) + n) % n); }));
    await Promise.race([Promise.all(jobs), new Promise(r => setTimeout(r, 9000))]); return { url: cv.toDataURL('image/webp', .9), coordinates: [[a, d], [c, d], [c, b], [a, b]] };
  };
  const light = async () => {
    const key = lights ? `${lv}:${cc}:${zid}` : ''; LK = key; M.setPaintProperty('bg', 'background-color', lv ? D.bg : lights ? '#0e1016' : D.sea); M.setLayoutProperty('lt', 'visibility', lights && !lv ? 'visible' : 'none'); if (M.getLayer('lc')) M.setLayoutProperty('lc', 'visibility', 'none');
    M.setPaintProperty('rl', 'line-color', lights ? 'rgba(255,255,255,.35)' : D.line); M.setPaintProperty('cl', 'line-color', lights ? 'rgba(255,255,255,.28)' : D.line); M.setPaintProperty('r1', 'fill-color', lights ? DK : COL); M.setPaintProperty('r2', 'fill-color', lights ? '#14171d' : D.reg);
    if (!lights || !lv || !RB) return; const o = await cutLight(); if (!o || !alive(run) || LK !== key) return;
    if (M.getSource('lc')) M.getSource('lc').updateImage(o); else { M.addSource('lc', { type: 'image', ...o }); M.addLayer({ id: 'lc', type: 'raster', source: 'lc', paint: { 'raster-fade-duration': 300 } }, 'rl'); } M.setLayoutProperty('lc', 'visibility', 'visible');
  };
  /* 응급실: 고른 지역 안의 응급실·감압챔버 */
  const hosp = async () => {
    let f = []; if (er && lv === 2) { const d = await J(`/data/world/safety/${cc}.json?v=${C.VQ}`).catch(() => null); if (!alive(run) || lv !== 2) return; const b = bounds(); if (d && b) { const inb = d.f.filter(q => q.lon > b[0][0] - .15 && q.lon < b[1][0] + .15 && q.lat > b[0][1] - .15 && q.lat < b[1][1] + .15), e = inb.filter(q => q.t !== 'hos'); f = (e.some(q => q.t === 'er') ? e : inb).map(q => pt([q.lon, q.lat], { t: q.t, n: q.k || q.n, tel: q.tel || '' })); if (!f.length) C.say('이 지역은 응급실 자료가 아직 없습니다'); } else C.say('이 지역은 응급실 자료가 아직 없습니다'); }
    M.getSource('er').setData(fc(f));
  };

  /* ---------- 자리 잡기 ---------- */
  let RB = null; const q = (a, p) => a[Math.min(a.length - 1, Math.max(0, Math.round((a.length - 1) * p)))];
  const bounds = () => RB;
  const setB = async () => {
    RB = null; if (lv === 1) {
      if (FIT.includes(cc)) { const f = await J('/data/world/t/fit.json').catch(() => ({})), L = (Array.isArray(f[cc]?.[0]?.[0]) ? f[cc].flat() : f[cc]) || []; if (L.length) RB = [[Math.min(...L.map(p => p[0])), Math.min(...L.map(p => p[1]))], [Math.max(...L.map(p => p[0])), Math.max(...L.map(p => p[1]))]]; }
      if (!RB) { let L = (byC.get(cc) || []).map(i => X.r[i]).filter(r => r[4] != null), lo = L.map(r => r[5]); if (Math.max(...lo) - Math.min(...lo) > 190) lo = lo.map(v => (v < 0 ? v + 360 : v)); lo.sort((a, b) => a - b); const la = L.map(r => r[4]).sort((a, b) => a - b); RB = [[q(lo, .015), q(la, .015)], [q(lo, .985), q(la, .985)]]; const mx = Math.max(.15, (RB[1][0] - RB[0][0]) * .06), my = Math.max(.12, (RB[1][1] - RB[0][1]) * .06); RB = [[RB[0][0] - mx, RB[0][1] - my], [RB[1][0] + mx, RB[1][1] + my]]; }
    } else if (lv === 2) {
      const R = await region(), f = R?.features.find(k => k.properties.zid === zid); let b = null; if (f) { const L = rings(f).map(r => { let a = 180, c = 90, d = -180, e = -90; for (const p of r) { a = Math.min(a, p[0]); d = Math.max(d, p[0]); c = Math.min(c, p[1]); e = Math.max(e, p[1]); } return [a, c, d, e, (d - a) * (e - c)]; }).sort((m, n) => n[4] - m[4]); b = L[0].slice(0, 4); for (const o of L.slice(1)) if (o[4] > L[0][4] * .12) b = [Math.min(b[0], o[0]), Math.min(b[1], o[1]), Math.max(b[2], o[2]), Math.max(b[3], o[3])]; }
      const z = Z.get(zid)?.[11]; b ||= z; if (b) RB = [[b[0], b[1]], [b[2], b[3]]];
    }
  };
  const pad = () => { const w = C.wide(); return { top: w ? 60 : 26, left: w ? 70 : 26, right: w ? 90 : 26, bottom: w ? 60 : 30 }; };
  const place = first => {
    const dur = first || C.calm() ? 0 : 1150; M.resize();
    if (!lv) { const w = el.clientWidth, h = el.clientHeight, R = Math.min(w, h) * (C.wide() ? .46 : .47), z = Math.log2(R * 2 * Math.PI / 512 * Math.cos(20 * Math.PI / 180) * 1.02); M.easeTo({ center: [first ? 118 : M.getCenter().lng, 20], zoom: z, duration: dur }); }
    else if (RB) M.fitBounds(RB, { padding: pad(), duration: dur, maxZoom: 12, linear: false });
  };

  /* ---------- 아래(폰)·왼쪽(PC) 판 ---------- */
  const VB = { g: 'GO', h: '주의', x: 'NO-GO' };
  const sw = c => `<i class="sq" style="background:${[D.n, D.g1, D.g2, D.y, D.r][c]}"></i>`;
  const lg = (b, t) => `<span class="lg1">${b}<span${/[가-힣]/.test(t) ? '' : ' data-noi18n'}>${t}</span></span>`, dt = c => `<i class="sq o" style="background:${PT[c]}"></i>`;
  const legend = () => { $('.nml').innerHTML = lights ? `<span>${I('lightbulb')}밝은 곳이 도시 불빛입니다. 어두울수록 별이 잘 보입니다</span>` : !ok ? '<span>판정을 준비하고 있습니다</span>' : lv === 2 ? lg(dt('g'), 'GO') + lg(dt('h'), '주의') + lg(dt('x'), 'NO-GO') + lg(dt('s'), '시즌 밖') + (er ? lg('<i class="sq o er"></i>', '응급실') : '') : lg(sw(1), '대부분 GO') + lg(sw(2), '절반쯤 GO') + lg(sw(3), '주의 많음') + lg(sw(4), 'NO-GO 많음'); };
  const dayBar = () => { if (!lv) $('.nmt h1').innerHTML = `<span>${C.ahead(day) ? '지도' : '오늘의 지도'}</span>`; $('.nmd').innerHTML = days.map((d, k) => `<button data-dd="${d}" class="${d === day ? 'on' : ''}">${k === 0 && C.ahead(d) === 0 ? '오늘' : `<span>${C.wd(d)}</span> <span data-noi18n>${+d.slice(8)}</span>`}</button>`).join(''); };
  const goTxt = c => (c.g ? `<b class="gt" data-noi18n>GO</b> <span>${C.NN(c.g)}곳</span>` : c.h ? `<b class="gt so2 cu">주의</b> <span>${C.NN(c.h)}곳</span>` : c.x ? `<b class="gt no" data-noi18n>NO-GO</b> <span>${C.NN(c.x)}곳</span>` : `<span class="mu">${c.i ? '실내' : '시즌 밖'}</span>`);
  const list = () => {
    const box = $('.nmr'), k = $('.nmk'); k.innerHTML = '';
    if (lv < 2) {
      const L = (lv ? [...byZ].filter(([z]) => Z.get(z)?.[1] === cc).map(([z, l]) => ({ k: z, n: zShort(Z.get(z)[2]), c: cnt(l) })) : [...byC].map(([z, l]) => ({ k: z, n: tr(cn[z] || z), c: cnt(l) }))).filter(o => o.c.n).sort((a, b) => b.c.g - a.c.g || b.c.n - a.c.n);
      box.innerHTML = `<h2>${lv ? '지역 고르기' : 'GO가 많은 나라'}</h2><div class="nmg">${L.slice(0, lv ? 80 : 24).map(o => `<a href="#/m/${o.k}">${sw(code(o.c))}<b>${E(o.n)}</b><span class="c">${goTxt(o.c)}</span></a>`).join('')}</div>`; return;
    }
    const s = S(), top = new Map((rank || []).map((id, i) => [id, i])), V = { g: 0, i: 1, h: 2, x: 3, s: 4 }, L = (byZ.get(zid) || []).filter(inA).sort((a, b) => (V[s[a]] ?? 5) - (V[s[b]] ?? 5) || (top.get(X.r[a][0]) ?? 99) - (top.get(X.r[b][0]) ?? 99)), c = cnt(byZ.get(zid) || []);
    if (sel) { const p = L.map(i => C.fromIdx(X, i)).find(p => p.id === sel); if (p) k.innerHTML = C.row(p); }
    box.innerHTML = L.length ? `<div class="hd"><h2>${c.g ? `<span>${C.DL()}</span> <b class="gt" data-noi18n>GO</b> <span>${c.g}곳</span>` : `<span>${C.DL()}</span> <span>${c.n}곳</span>`}</h2><a class="lk" href="#/go/${zid}">여행지 정보</a></div>${L.slice(0, shown).map(i => C.row(C.fromIdx(X, i), { dot: 1 })).join('')}${L.length > shown ? `<button class="bt l" data-mr>${L.length - shown}곳 더 보기</button>` : ''}` : '<p class="sub">이 종목으로 갈 만한 곳이 아직 없습니다</p>';
    C.wire(box); C.wire(k);
  };
  let rank = null;
  /* 대표 사진 몇 장을 지도 위에: 서로 겹치지 않게, 오늘 GO 인 곳부터 */
  const photos = async () => {
    marks.forEach(m => m.remove()); marks = []; if (lv !== 2 || lights || er) return; const k = zid, s = S(), top = new Map((rank || []).map((id, i) => [id, i])), L = (byZ.get(zid) || []).filter(i => inA(i) && X.r[i][4] != null && (s[i] === 'g' || !ok)).sort((a, b) => (top.get(X.r[a][0]) ?? 99) - (top.get(X.r[b][0]) ?? 99)).slice(0, 26), at = [], used = new Set(), W = el.clientWidth, H = el.clientHeight;
    for (const i of L) {
      if (marks.length >= (C.wide() ? 6 : 4)) break; const r = X.r[i], q2 = M.project([r[5], r[4]]); if (q2.x < 34 || q2.x > W - 34 || q2.y < 66 || q2.y > H - 10 || at.some(a => Math.hypot(a.x - q2.x, a.y - q2.y) < 78)) continue;
      let u = ''; try { u = (await J(`/data/nh/ph/${Math.floor(i / 200)}.json?v=${C.VQ}`))[i % 200]; } catch { /* 사진 없음 */ } if (!alive(run) || zid !== k || lv !== 2) return; if (!u || used.has(u)) continue; used.add(u); at.push(q2);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'nmf'; b.setAttribute('aria-label', C.nameOf({ n: r[1] })); b.innerHTML = `<img src="${E(C.thumb(u, 330))}" alt="">`; b.onclick = e => { e.stopPropagation(); pick(r[0]); }; b.firstElementChild.onerror = () => m.remove();
      const m = new ml.Marker({ element: b, anchor: 'bottom', offset: [0, -9] }).setLngLat([r[5], r[4]]).addTo(M); marks.push(m);
    }
  };
  const pick = id => {
    sel = id; M.setFilter('ps', ['==', ['get', 'id'], id || '']); if (!id) return list();
    const i = X.r.findIndex(r => r[0] === id); if (i < 0) return; const r = X.r[i]; if (lv !== 2) { location.hash = `#/m/${X.z[r[2]][0]}`; return; }
    const k = $('.nmk'); k.innerHTML = C.row(C.fromIdx(X, i)); C.wire(k); $('.nmp').scrollTop = 0;
  };

  /* ---------- 단계 바꾸기 ---------- */
  const go = async (v, first) => {
    v = v || ''; const z = Z.get(v); sel = ''; shown = 20;
    if (z) { lv = 2; zid = z[0]; cc = z[1]; } else if (byC.has(v)) { cc = v; zid = ''; lv = 1; const L = [...byZ.keys()].filter(k => Z.get(k)?.[1] === v); if (L.length === 1) { lv = 2; zid = L[0]; } } else { lv = 0; cc = zid = ''; }
    box.dataset.lv = lv; const bk = $('.bk'), one = lv === 2 && [...byZ.keys()].filter(k => Z.get(k)?.[1] === cc).length === 1; bk.hidden = !lv; bk.href = lv === 2 && !one ? `#/m/${cc}` : '#/m';
    $('.nmt h1').innerHTML = lv === 0 ? '<span>오늘의 지도</span>' : lv === 1 ? `<span>${E(tr(cn[cc] || cc))}</span>` : `<span>${E(zShort(Z.get(zid)[2]))}</span>${zShort(Z.get(zid)[2]) !== tr(cn[cc]) ? `<small>${E(tr(cn[cc] || ''))}</small>` : ''}`;
    er = er && lv === 2; tabs(); legend(); dayBar(); menu(false); $('.nmp').scrollTop = 0;
    M.setPaintProperty('bg', 'background-color', lv ? D.bg : lights ? '#0e1016' : D.sea); for (const [l, p] of [['c0', 'fill-opacity'], ['r0', 'fill-opacity'], ['cl', 'line-opacity']]) M.setPaintProperty(l, p, lv ? 0 : 1);
    const FC = ['==', ['get', 'cc'], cc || '-']; M.setFilter('r1', lv === 1 ? FC : NO); M.setFilter('rl', lv === 1 ? FC : NO); land(); M.setFilter('ps', ['==', ['get', 'id'], '']);
    marks.forEach(m => m.remove()); marks = []; dots(); names(); if (!lv || !lights) light(); else M.getLayer('lc') && M.setLayoutProperty('lc', 'visibility', 'none'); M.setLayoutProperty('lt', 'visibility', lights && !lv ? 'visible' : 'none'); list(); const t = v; await setB(); if (!alive(run) || (lv === 2 ? zid : cc) !== (lv === 2 ? zid : t)) return; hosp(); if (lv && lights) light(); place(first);
    if (lv === 2) { const me = zid; rank = (await J(`/data/world/zones/${cc}.json`).catch(() => [])).find(k => k.id === me)?.top || []; if (!alive(run) || zid !== me) return; list(); if (M.isMoving()) M.once('moveend', photos); else photos(); }
  };
  const tabs = () => { ROOT.querySelectorAll('.nma button').forEach(b => b.classList.toggle('on', b.dataset.a === act)); };
  const redo = () => { paint(); dots(); legend(); dayBar(); list(); photos(); };
  const menu = o => {
    const y = $('.nmy'); y.hidden = !o; if (!o) return; const on = '<i class="ph ph-check"></i>';
    y.innerHTML = `<button data-l="v"><span>${I('sun')}판정 색</span>${lights ? '' : on}</button><button data-l="l"><span>${I('lightbulb')}광해 지도</span>${lights ? on : ''}</button><button data-l="e"${lv === 2 ? '' : ' class="off"'}><span>${I('first-aid')}응급실</span>${er ? on : ''}</button><a href="${lv === 2 ? `#/map/z/${zid}` : '#/map'}"><span>${I('map-trifold')}길이 나오는 지도</span></a><p data-noi18n>© OpenStreetMap · geoBoundaries · NASA GIBS</p>`;
  };
  ROOT.querySelector('.nmx').addEventListener('click', e => {
    const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset;
    if (d.a != null) { act = d.a; lights = ['stars', 'aurora'].includes(act); tabs(); light(); names(); redo(); b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }
    else if (d.dd) { day = d.dd; C.setDay(day); redo(); } else if ('mr' in d) { shown += 30; list(); } else if (b.classList.contains('sc')) C.search();
    else if ('ly' in d) menu($('.nmy').hidden);
    else if (d.l) { if (d.l === 'e') { if (lv !== 2) return C.say('지역을 고르시면 응급실을 보여 드립니다'); er = !er; hosp(); legend(); photos(); } else { lights = d.l === 'l'; light(); names(); legend(); photos(); } menu(false); }
    else if ('me' in d) { if (!navigator.geolocation) return C.say('이 기기에서는 위치를 쓸 수 없습니다'); navigator.geolocation.getCurrentPosition(p => { let m = 1e9, z = ''; X.r.forEach(r => { if (r[4] == null) return; const k = Math.hypot(r[4] - p.coords.latitude, (r[5] - p.coords.longitude) * Math.cos(p.coords.latitude * Math.PI / 180)); if (k < m) { m = k; z = X.z[r[2]][0]; } }); if (z) location.hash = `#/m/${z}`; }, () => C.say('위치를 알 수 없습니다. 기기 설정에서 위치를 켜 주십시오')); }
  });
  const near = (p, L, w) => M.queryRenderedFeatures([[p.x - w, p.y - w], [p.x + w, p.y + w]], { layers: L });
  M.on('click', e => {
    menu(false); const h = near(e.point, ['er'], 12)[0]; if (h) { const q3 = h.properties; new ml.Popup({ closeButton: false, className: 'nmo', maxWidth: '260px' }).setLngLat(h.geometry.coordinates).setHTML(`<b>${E(q3.n)}</b><span>${q3.t === 'ch' ? '감압챔버' : q3.t === 'er' ? '응급실' : '병원'}</span>${q3.tel ? `<a href="tel:${E(String(q3.tel).split(/[;,/]/)[0].replace(/[^0-9+]/g, ''))}" data-noi18n>${E(String(q3.tel).split(';')[0])}</a>` : ''}`).addTo(M); return; }
    const d = near(e.point, ['pts'], lv === 2 ? 14 : 9)[0]; if (d) return pick(d.properties.id); if (lv === 2) return sel ? pick('') : null;
    if (lv === 1) { const f = near(e.point, ['r1'], 0)[0] || near(e.point, ['r1'], 14)[0]; if (f && byZ.has(f.properties.zid)) location.hash = `#/m/${f.properties.zid}`; return; }
    const f = near(e.point, ['r0'], 0)[0] || near(e.point, ['r0'], 12)[0] || near(e.point, ['c0'], 6)[0]; if (f && byC.has(f.properties.cc)) location.hash = `#/m/${f.properties.cc}`; else if (f) C.say('이 나라는 아직 넣은 장소가 없습니다');
  });
  M.on('mousemove', e => { M.getCanvas().style.cursor = near(e.point, lv === 2 ? ['pts', 'er'] : lv ? ['r1', 'pts'] : ['r0', 'pts'], 2).length ? 'pointer' : ''; });
  ROOT.querySelector('.nmr').addEventListener('mouseover', e => { const r = e.target.closest('.rw[data-pt]'); if (r && C.wide()) M.setFilter('ps', ['==', ['get', 'id'], r.dataset.pt]); });
  let rs = 0; new ResizeObserver(() => { clearTimeout(rs); rs = setTimeout(() => { if (alive(run)) { M.resize(); place(true); } }, 180); }).observe(el);
  box.__go = v => go(v); paint(); await go(x, true); box.classList.add('rd');
}

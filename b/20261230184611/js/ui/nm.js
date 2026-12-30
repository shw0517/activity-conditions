/* 새 지도(2026-12-23 대표 '지도를 4번 그림대로 만들어봐'): #/m 지구본 · #/m/<나라> 그 나라만 잘라 냄 · #/m/<지역> 그 지역만 잘라 내고 점·사진
   - 지도는 한 장. 고른 땅만 남기고 나머지는 사라지게 하면서 확대한다. 바탕 지도(길·글자)는 쓰지 않는다.
   - 도시 단계(12-28 대표 '왜 산둥성까지만 들어가지고 칭다오까지 안들어가지냐'): 도시가 둘 넘는 지역은 도시 경계와 이름을 보이고, 누르면 #/m/<지역>:<도시>. 장소 하나로 바로 가는 주소는 #/m/@<장소>
   - 땅 색 = 그 지역에서 바깥 장소가 오늘 얼마나 GO 인지(4만 곳 미리 판정, STAT 와 같은 자료). 동그라미 숫자는 쓰지 않음(대표가 싫어함).
   - 별 보기·오로라를 고르면 광해(도시 불빛, NASA)로 바꿔 볼 수 있고, 지역에서는 응급실을 켤 수 있다.
   - 경계: data/world/t(gtiles.js) · 지역 모양: data/world/regions/<나라>.json · 응급실: data/world/safety/<나라>.json */
import { useTiles } from '../engine/gtiles.js?v=20261230184611';
import { stack, near as nearPts } from './tapstack.js?v=20261230184611';
import { advisoryData, GOV } from './advisory.js?v=20261230184611';
import { zoneCities } from '../engine/wpack.js?v=20261230184611';
import { rings, boxOf } from './land.js?v=20261230184611';

const GRP = [['', '모두'], ['dive', '다이빙', ['scuba', 'freedive']], ['snorkel', '스노클링', ['snorkel']], ['surf', '서핑', ['surf']], ['hike', '하이킹', ['hike', 'mountain']], ['stars', '별 보기', ['stars']], ['aurora', '오로라', ['aurora']], ['balloon', '열기구', ['balloon']], ['view', '전망', ['view']], ['sight', '명소', ['landmark', 'castle', 'ruin', 'oldtown', 'religion']]];
const PAL = { l: { g1: '#74bd8f', g2: '#c3e3cd', y: '#f5d999', r: '#e9a79c', n: '#dfe3e6', bg: '#ffffff', sea: '#e6eef2', line: '#ffffff', reg: '#e9edef', edge: '#c9d0d5', tx: '#17181a', halo: 'rgba(255,255,255,.85)' }, d: { g1: '#3b8a5c', g2: '#2b5a42', y: '#8a6c2c', r: '#8c4a42', n: '#303338', bg: '#131314', sea: '#1b2229', line: '#131314', reg: '#26292d', edge: '#4a4f55', tx: '#f2f2f2', halo: 'rgba(15,16,18,.85)' } };
const PT = { g: '#2B9A57', h: '#F2A51A', x: '#D8453C', i: '#2B9A57', s: '#b4babf' };
const GIBS = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png';
const SHORT = { 제주특별자치도: '제주', 강원특별자치도: '강원', 강원도: '강원', 경기도: '경기', 경상북도: '경북', 경상남도: '경남', 전라북도: '전북', 전북특별자치도: '전북', 전라남도: '전남', 충청북도: '충북', 충청남도: '충남' };
const FIT = ['US', 'ES', 'PT', 'EC'];   // 멀리 떨어진 섬이 많은 나라는 본토 기준(t/fit.json)
let act = '', lights = false, er = false, road = false, ME = null, KEEP = false;   // 화면을 나갔다 와도 고른 것은 남음. 지구본을 새로 열면 '모두'부터(12-23)

/* 지도 이름은 그림으로 한 번 찍히고 다시 안 바뀌므로 글꼴 묶음(12-26부터 나뉨, css/nh.css)을 먼저 받아 둠. 한글 이름만 이 글꼴을 씀. all: 드문 글자까지(길 이름) */
const suit = all => Promise.race([Promise.all([...document.fonts].filter(f => /SUITv/.test(f.family) && (all || f.unicodeRange.includes(','))).map(f => f.load().catch(() => {}))), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
let suitAll = false;
export async function mapPage(run, C, x) {
  const { ROOT, E, I, J, alive } = C, D = C.isDark() ? PAL.d : PAL.l, tr = s => ((window.__lang || 'ko') === 'ko' ? s : window.__tr?.(s) || s);
  document.body.classList.add('nm-on'); if (!x && !KEEP) { act = ''; lights = er = false; } KEEP = false;
  ROOT.innerHTML = `<div class="nmx"><div class="nmh"><div class="nmt"><a class="bk" hidden aria-label="뒤로">${I('arrow-left')}</a><h1></h1><button class="sc" aria-label="찾기">${I('magnifying-glass')}</button><div class="bar-r">${window.__mapTop?.() || ''}</div></div><nav class="nma" aria-label="활동">${GRP.map(([k, n]) => `<button data-a="${k}">${n}</button>`).join('')}</nav></div>
  <div class="nmm"><div class="nmc" aria-label="지도"></div><div class="nmb"><button data-ly aria-label="지도에 보일 것">${I('stack')}</button><button data-me aria-label="내 위치">${I('crosshair')}</button></div><div class="nmy" hidden></div><p class="nmo2" data-noi18n hidden><a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a></p></div>
  <div class="nmp"><button class="nmg0" type="button" aria-label="목록 올리기"><i></i></button><div class="nmk"></div><p class="nml"></p><div class="nmd"></div><div class="nmr"></div></div></div>`;
  const $ = s => ROOT.querySelector(s), box = $('.nmx'), el = $('.nmc');
  const [X, P, cs, zs, , em, LAB] = await Promise.all([C.IDX(), C.PRE(), C.CTRY(), C.ZONES(), Promise.all([C.lib(), (window.__lang || 'ko') === 'ko' ? suit() : 0]), J(`/data/world/empty.json?v=${C.VQ}`).catch(() => []), J(`/data/world/t/lab.json?v=${C.VQ}`).catch(() => ({}))]); if (!alive(run)) return;
  const ml = window.maplibregl; useTiles(ml);
  const days = P?.days || [], ok = P && P.n === X.r.length && P.h === X.h; let day = days.includes(C.D()) ? C.D() : days[0] || C.D();
  const Z = new Map(zs.map(z => [z[0], z])), cn = Object.fromEntries(cs.map(c => [c.code, c.n])), zShort = n => tr(SHORT[n] || n.replace(/(특별자치시|특별시|광역시)$/, '')), byZ = new Map(), byC = new Map(), EM = new Map(em.map(c => [c.code, c]));
  /* 장소가 0곳인 나라도 이름을 보이고 눌리게(12-23 대표). 이름은 기기의 나라 이름표에서 */
  const DN = new Intl.DisplayNames([{ zh: 'zh-Hans' }[window.__lang] || window.__lang || 'ko'], { type: 'region' }); EM.forEach((c, k) => { try { cn[k] = DN.of(k) || k; } catch { cn[k] = k; } }); let ADV = null;
  X.r.forEach((r, i) => { const z = X.z[r[2]]; (byZ.get(z[0]) || byZ.set(z[0], []).get(z[0])).push(i); (byC.get(z[1]) || byC.set(z[1], []).get(z[1])).push(i); });
  const SC = new Map(), S = () => { if (!ok) return ''; if (!SC.has(day)) SC.set(day, C.CXS(X, P.d[day], day) || ''); return SC.get(day); }, inA = i => { const g = GRP.find(q => q[0] === act)?.[2]; return !g || g.includes(X.a[X.r[i][3]]); };
  const cnt = L => { const s = S(), o = { g: 0, h: 0, x: 0, i: 0, s: 0, n: 0 }; for (const i of L) if (inA(i)) { o.n++; if (o[s[i]] != null) o[s[i]]++; } return o; };
  const code = c => { const n = c.g + c.h + c.x; if (!n) return 0; const g = c.g / n; return g >= .7 ? 1 : g >= .45 ? 2 : c.x >= c.h ? 4 : 3; };
  const HOME = { ko: 'KR', ja: 'JP', zh: 'TW', es: 'ES' }[window.__lang || 'ko'] || '';
  let LK = '';
  let lv = 0, cc = '', zid = '', sel = '', shown = 20, marks = [], REG = null, ph = 0, G = 0, hold = false, big = false, CT = [], ct = null, LF = null, auto = false; const ST = stack(), EASE = t => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

  /* 도시(12-28 대표 '사람들은 산둥성을 모른다'): 나라 지도에서부터 지역 이름 대신 사람들이 아는 도시 이름. 목록은 regions/<나라>.json 의 ct(tools/map_cities.py) */
  const at0 = new Map(X.r.map((q, i) => [q[0], i])), LI = { en: 2, ja: 3, zh: 4, es: 5 }[window.__lang] || 1, CTS = new Map();
  const regs = k => J(`/data/world/regions/${k}.json?v=20261230184611`).catch(() => null);
  const ctOf = async k => { if (!CTS.has(k)) { const R = await regs(k); if (!R) return []; CTS.set(k, (R.ct || []).map(c => ({ z: c[0], k: c[1], nm: c[LI] || c[2], x: c[6], y: c[7], L: (c[8].match(/.{8}/g) || []).map(q => at0.get('w' + q)).filter(i => i != null), u: c[9], w: c[10], p: c[11] })).filter(c => c.L.length)); } return CTS.get(k); };
  const cities = async z => {
    const [A, U] = await Promise.all([ctOf(z.slice(0, 2)), zoneCities(z).catch(() => null)]), C1 = A.filter(c => c.z === z), G = new Map((U || []).filter(c => c.g).map(c => [c.k, c])), poly = L => ({  type: 'MultiPolygon', coordinates: L.flatMap(([k]) => { const g = G.get(k)?.g; return !g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.coordinates; }) });
    const O = C1.some(c => c.w && c.u.length > 1) ? C1.flatMap(c => { let a = 0; return c.u.map(([k, n, m]) => ({ z, k, nm: LI === 1 ? k : n, g: poly([[k]]), L: c.L.slice(a, a += m) })); }) : C1.map(c => ({ ...c, g: poly(c.u) }));   // 한 도시가 지역의 거의 전부면(서울·베이징) 그 안의 구로 나눔
    return O.filter(c => c.L.length && (c.g.type === 'Polygon' || c.g.coordinates.length)).length > 1 ? O.filter(c => c.L.length).sort((a, b) => b.L.length - a.L.length) : [];
  };
  const cName = c => { if (LI === 1 || c.rg) return c.k; const q = tr(c.k); return q !== c.k && LI !== 2 ? q : c.nm || q; };
  const cHref = c => (c.w ? `#/m/${c.z}` : `#/m/${c.z}:${encodeURIComponent(c.k)}`);
  let CN = [];   // 지금 나라의 이름표: 도시, 도시 자료가 없는 지역은 지역 이름
  const setCN = async () => { const k = cc, A = await ctOf(k), has = new Set(A.map(c => c.z)); if (k !== cc) return; const R = has.size === [...byZ.keys()].filter(z => Z.get(z)?.[1] === k).length ? null : await regs(k); CN = [...A, ...(R?.features || []).filter(q => q.properties.lx != null && byZ.has(q.properties.zid) && !has.has(q.properties.zid)).map(q => ({ z: q.properties.zid, k: zShort(Z.get(q.properties.zid)[2]), rg: 1, w: 1, p: byZ.get(q.properties.zid).length * .6, x: q.properties.lx, y: q.properties.ly, L: byZ.get(q.properties.zid) }))]; };
  const pool = () => (ct ? ct.L : byZ.get(zid) || []), split = () => lv === 2 && !ct && CT.length > 1;

  /* ---------- 지도 ---------- */
  const M = new ml.Map({ container: el, center: [118, 18], zoom: 1, minZoom: .2, maxZoom: 13, attributionControl: false, dragRotate: false, pitchWithRotate: false, localIdeographFontFamily: 'SUITv, "Apple SD Gothic Neo", sans-serif', style: { version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf', projection: { type: ['interpolate', ['linear'], ['zoom'], 3.6, 'vertical-perspective', 5.2, 'mercator'] }, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': D.sea, 'background-color-transition': { duration: 500 } } }] } });
  C.keep(M); M.touchZoomRotate.disableRotation(); M.keyboard.disableRotation?.(); el.__map = M;
  const fc = f => ({ type: 'FeatureCollection', features: f }), pt = (c, p) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: c }, properties: p }), NO = ['==', ['get', 'cc'], '-'];
  await new Promise(r => M.once('style.load', r)); if (!alive(run)) return;
  const COL = ['match', ['coalesce', ['feature-state', 'c'], 0], 1, D.g1, 2, D.g2, 3, D.y, 4, D.r, D.n], DK = ['match', ['coalesce', ['feature-state', 'c'], 0], 99, '#14171d', '#14171d'], fade = { duration: 450 };
  M.addSource('c', { type: 'vector', tiles: ['gt://c/{z}/{x}/{y}'], minzoom: 0, maxzoom: 7 }); M.addSource('r', { type: 'vector', tiles: ['gt://r/{z}/{x}/{y}'], minzoom: 0, maxzoom: 9, promoteId: { r: 'zid' } });
  M.addSource('lt', { type: 'raster', tiles: [GIBS], tileSize: 256, maxzoom: 8 }); for (const k of ['one', 'ct', 'names', 'pts', 'er']) M.addSource(k, { type: 'geojson', data: fc([]) });
  const V = (id, src, lay, type, paint, filter, layout) => M.addLayer({ id, source: src, ...(lay ? { 'source-layer': lay } : {}), type, paint, ...(filter ? { filter } : {}), ...(layout ? { layout } : {}) });
  V('c0', 'c', 'c', 'fill', { 'fill-color': D.n, 'fill-opacity': 1, 'fill-opacity-transition': fade });
  V('r0', 'r', 'r', 'fill', { 'fill-color': COL, 'fill-opacity': 1, 'fill-opacity-transition': fade });
  V('cl', 'c', 'c', 'line', { 'line-color': D.line, 'line-width': .9, 'line-opacity': 1, 'line-opacity-transition': fade });
  V('ce', 'c', 'c', 'fill', { 'fill-color': D.n }, NO);
  V('sh', 'one', '', 'fill', { 'fill-color': '#1c2a36', 'fill-opacity': 0, 'fill-translate': [0, 7] });
  V('r1', 'r', 'r', 'fill', { 'fill-color': COL, 'fill-opacity': 1, 'fill-opacity-transition': fade }, NO); V('r2', 'one', '', 'fill', { 'fill-color': D.reg });
  V('lt', 'lt', '', 'raster', { 'raster-opacity': .95, 'raster-saturation': -.15 }, null, { visibility: 'none' });
  V('rl', 'r', 'r', 'line', { 'line-color': D.line, 'line-width': 1.4, 'line-opacity': 1, 'line-opacity-transition': fade }, NO); V('re', 'one', '', 'line', { 'line-color': D.edge, 'line-width': 1.1, 'line-opacity': 0 });
  V('ctf', 'ct', '', 'fill', { 'fill-color': D.reg, 'fill-opacity': 0 }); V('ctl', 'ct', '', 'line', { 'line-color': C.isDark() ? D.edge : '#fff', 'line-width': 1.5, 'line-opacity': 0 });
  V('ps', 'pts', '', 'circle', { 'circle-color': ['match', ['get', 'v'], 'g', PT.g, 'h', PT.h, 'x', PT.x, 'i', PT.i, PT.s], 'circle-radius': 12, 'circle-stroke-color': '#fff', 'circle-stroke-width': 3 }, ['==', ['get', 'id'], '']);
  V('pts', 'pts', '', 'circle', { 'circle-color': ['match', ['get', 'v'], 'g', PT.g, 'h', PT.h, 'x', PT.x, 'i', PT.i, PT.s], 'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, ['match', ['get', 'v'], ['g', 'h', 'x', 'i'], 3, 1.9], 5, ['match', ['get', 'v'], ['g', 'h', 'x'], 5, 3.1], 10, ['match', ['get', 'v'], ['g', 'h', 'x'], 7.5, 4.7]], 'circle-stroke-color': C.isDark() ? D.bg : '#fff', 'circle-stroke-width': 1.4 }, null, { 'circle-sort-key': ['match', ['get', 'v'], 'g', 5, 'h', 4, 'x', 3, 1] });
  V('er', 'er', '', 'circle', { 'circle-color': ['match', ['get', 't'], 'ch', '#17181a', '#fff'], 'circle-radius': 8, 'circle-stroke-color': '#D8453C', 'circle-stroke-width': 2 }); V('ert', 'er', '', 'symbol', { 'text-color': ['match', ['get', 't'], 'ch', '#fff', '#D8453C'] }, null, { 'text-field': '+', 'text-size': 19, 'text-font': ['Noto Sans Bold'], 'text-offset': [0, -.05], 'text-allow-overlap': true, 'text-ignore-placement': true });
  V('nm', 'names', '', 'symbol', { 'text-color': D.tx, 'text-halo-color': D.halo, 'text-halo-width': 1.6, 'text-opacity': 1 }, null, { 'text-field': ['case', ['!=', ['coalesce', ['get', 'q'], ''], ''], ['format', ['get', 'n'], {}, '\n', {}, ['get', 'q'], { 'font-scale': .82 }], ['get', 'n']], 'text-size': ['get', 'z'], 'text-font': ['Noto Sans Bold'], 'text-max-width': 7, 'symbol-sort-key': ['get', 'k'], 'text-padding': 3 });

  /* ---------- 색·점·이름 ---------- */
  const paint = () => {   // 지구본에서 종목을 고르면 나라째 칠함(12-23 대표: 회색 땅에 점만 있으니 오류로 보임)
    const W = !lv && act ? new Map([...byC].map(([k, L]) => [k, code(cnt(L))])) : null; for (const z of X.z) M.setFeatureState({ source: 'r', sourceLayer: 'r', id: z[0] }, { c: W ? W.get(z[1]) || 0 : byZ.has(z[0]) ? code(cnt(byZ.get(z[0]))) : 0 });
  };
  const narrow = () => act && ['stars', 'aurora', 'dive', 'surf', 'balloon'].includes(act);
  const dots = () => { const L = lv === 2 ? pool() : lv && narrow() ? byC.get(cc) || [] : [], s = S(), f = []; for (const i of L) { const r = X.r[i]; if (r[4] != null && inA(i)) f.push(pt([r[5], r[4]], { id: r[0], i, v: s[i] || '-' })); } M.getSource('pts').setData(fc(f)); };
  /* 나라 이름은 지금 화면에 보이는 그 나라 땅의 한가운데(12-24 대표 '러시아는 저 큰데 두고 절로 해놨냐'). 자리 후보: t/lab.json(tools/country_labels.py) */
  const AT = {}; let nmk = '';
  const labs = () => {
    const o = M.getCenter(), r = Math.PI / 180, z = M.getZoom(), W = el.clientWidth, H = el.clientHeight - ph, dg = 512 * 2 ** z / 360 / Math.cos(o.lat * r), so = Math.sin(o.lat * r), ko = Math.cos(o.lat * r), glb = z < 5.2;
    const cosA = (x, y) => (glb ? so * Math.sin(y * r) + ko * Math.cos(y * r) * Math.cos((x - o.lng) * r) : 1);
    return (k, lon, lat) => {
      const L = LAB[k] || [[lon, lat, 0]]; if (L.length === 1) return cosA(L[0][0], L[0][1]) > .26 ? L[0] : null;
      let b = null, was = null; for (const a of L) { const c = cosA(a[0], a[1]); if (c < .3) continue; const q = M.project([a[0], a[1]]), m = Math.min(q.x - 34, W - 34 - q.x, q.y - 14, H - 14 - q.y); if (m < 0) continue; const s = Math.min(m, a[2] * dg * c); if (AT[k] === a) was = s; if (!b || s > b[1]) b = [a, s]; }
      if (!b) return cosA(L[0][0], L[0][1]) > .3 ? L[0] : null; if (was != null && was > b[1] * .7) return AT[k]; return AT[k] = b[0];   // 조금 나은 자리로는 옮기지 않음(이름이 튀지 않게)
    };
  };
  /* 도시 이름 자리: 그 도시 장소들의 가운데. 장소가 한쪽 바닷가에 몰려 있으면 거기가 도시로 읽힘 */
  const mid = c => { const L = c.L.map(i => X.r[i]).filter(q => q[4] != null), m = k => L.map(q => q[k]).sort((a, b) => a - b)[L.length >> 1]; return [m(5), m(4)]; };
  const ctys = () => { const on = split(); M.getSource('ct').setData(fc(on ? CT.map(c => ({ type: 'Feature', geometry: c.g, properties: { ck: c.k } })) : [])); M.setPaintProperty('ctl', 'line-opacity', on && !lights ? 1 : 0); };
  /* 나라 화면 이름표: 순위대로 놓고, 이미 놓은 이름과 겹치면 뺌. 지도 조각마다 따로 놓여 큰 도시(베이징)가 작은 도시에 밀리지 않게 직접 고름. 확대하면 더 나옴 */
  const fitN = Q => {
    const still = fz != null && !M.isMoving(), z = still ? 0 : (RB && M.cameraForBounds(RB, { padding: pad(), maxZoom: 12 })?.zoom) || M.getZoom(), W = 512 * 2 ** z, PI = Math.PI, ko = (window.__lang || 'ko') === 'ko', B = [], o = [];
    const P = (x, y) => { if (still) { const q = M.project([x, y]); return [q.x, q.y]; } return [(x + 180) / 360 * W, (.5 - Math.log(Math.tan(PI / 4 + y * PI / 360)) / (2 * PI)) * W]; };
    const back = (x, y) => { if (still) { const q = M.unproject([x, y]); return [q.lng, q.lat]; } return [x / W * 360 - 180, Math.atan(Math.exp((.5 - y / W) * 2 * PI)) * 360 / PI - 90]; };
    for (const [c, n] of Q) {
      const i = o.length, s = i < 4 ? 16.5 : i < 14 ? 15 : 13.5, t = cName(c), em = t.length * (/[가-힣ぁ-ん一-龥]/.test(t) ? .95 : .56), w = Math.min(7.5, Math.max(2.4, em)) * s / 2 + 3, h = (em > 7.5 ? 1.75 : 1.15) * s, [x, y] = P(c.x, c.y);
      const hit = (u, v) => B.some(b => Math.abs(b[0] - u) < b[2] + w && Math.abs(b[1] - v) < b[3] + h), d = (i < 14 ? [[0, 0], [0, 13], [0, -13], [20, 0], [-20, 0], [20, 13], [20, -13], [-20, 13], [-20, -13]] : [[0, 0]]).find(q => !hit(x + q[0], y + q[1])); if (!d) continue;   // 큰 도시는 자리가 겹치면 조금 비켜 놓음(베이징과 칭다오)
      B.push([x + d[0], y + d[1], w, h]); o.push(pt(d[0] || d[1] ? back(x + d[0], y + d[1]) : [c.x, c.y], { n: t, h: cHref(c), z: s, q: `${n.toLocaleString('en-US')}${ko ? '곳' : ''}`, k: i })); if (i > 60) break;
    }
    return o;
  };
  const names = async () => {
    let f = []; if (!lv) { const at = labs(), big = k => (LAB[k]?.[0]?.[2] || 0), sz = (k, n) => (big(k) > 7 ? 16 : n > 700 || big(k) > 3.4 ? 14 : 12.5); f = [...cs.map(c => [c.code, at(c.code, c.lon, c.lat), { n: tr(c.n), c: c.code, z: sz(c.code, c.c), k: c.code === HOME ? -1e6 : big(c.code) > 5 ? -1e5 * big(c.code) : -c.c }]), ...em.map(c => [c.code, at(c.code, c.lon, c.lat), { n: cn[c.code], c: c.code, z: 12.5, k: -Math.min(60, c.a) }])].filter(q => q[1]).map(q => pt([q[1][0], q[1][1]], q[2])); const key = f.map(q => q.properties.c + q.geometry.coordinates[0]).join(); if (key === nmk) return; nmk = key; }
    else if (lv === 1 && !EM.has(cc)) { await setCN(); if (!alive(run) || lv !== 1) return; f = fitN(CN.map(c => [c, cnt(c.L).n]).filter(q => q[1]).sort((a, b) => b[0].p - a[0].p)); }
    else if (split()) f = CT.map(c => [c, cnt(c.L).n]).filter(q => q[1]).map(([c, n], i) => { const b = mid(c); return pt(b, { n: cName(c), ck: c.k, z: i < 3 ? 16 : 14, q: `${n.toLocaleString('en-US')}${(window.__lang || 'ko') === 'ko' ? '곳' : ''}`, k: -n }); });
    if (lv) nmk = ''; M.setLayoutProperty('nm', 'text-allow-overlap', lv === 1); M.setLayoutProperty('nm', 'text-ignore-placement', lv === 1); M.getSource('names').setData(fc(f)); const w = lights || C.isDark(); M.setPaintProperty('nm', 'text-color', w ? '#fff' : D.tx); M.setPaintProperty('nm', 'text-halo-color', w ? 'rgba(8,10,14,.8)' : D.halo);
  };
  const region = async () => { const k = cc; if (REG?.k !== k) REG = { k, p: J(`/data/world/regions/${k}.json?v=20261230184611`).catch(() => null) }; return REG.p; };
  const land = async () => { let f = null; const k = zid; if (lv === 2) { const R = await region(); if (!alive(run) || k !== zid) return; f = R?.features.find(q => q.properties.zid === k); if (ct) f = { type: 'Feature', geometry: ct.g, properties: { zid: k } }; } 
    LF = f; if (!f) return; const got = new Promise(ok => { const h = e => { if (e.sourceId === 'one' && e.isSourceLoaded && e.sourceDataType !== 'metadata') { M.off('sourcedata', h); ok(); } }; M.on('sourcedata', h); setTimeout(() => { M.off('sourcedata', h); ok(); }, 350); }); M.getSource('one').setData(fc([f])); await got; };
  const T = (l, k, v, duration = 0, delay = 0) => { M.setPaintProperty(l, `${k}-transition`, { duration, delay }); M.setPaintProperty(l, k, v); };
  const zcol = z => (lights ? '#14171d' : [D.n, D.g1, D.g2, D.y, D.r][code(cnt(byZ.get(z) || []))]);
  const edge = (on, d = 0, w = 0) => { T('sh', 'fill-opacity', on && !C.isDark() ? .13 : 0, d, w); T('re', 'line-opacity', on ? 1 : 0, d, w); };
  const ptsO = (o, d = 0, w = 0) => { T('pts', 'circle-opacity', o, d, w); T('pts', 'circle-stroke-opacity', o, d, w); };
  /* 광해: 도시 불빛 사진(NASA)을 고른 땅 모양으로 오려서 붙임. 지구본에서는 통째로 */
  const cutLight = async () => {
    const R = await region(); if (!RB || !R) return null; const turn = RB[1][0] > 180, L = (lv === 2 && ct && LF ? [LF] : R.features.filter(f => lv === 1 || f.properties.zid === zid)).flatMap(rings).map(r => (turn ? r.map(p => (p[0] < 0 ? [p[0] + 360, p[1]] : p)) : r));
    const gx = (RB[1][0] - RB[0][0]) * .5, gy = (RB[1][1] - RB[0][1]) * .5; let a = 999, b = 90, c = -999, d = -90; for (const r of L) for (const p of r) { a = Math.min(a, p[0]); c = Math.max(c, p[0]); b = Math.min(b, p[1]); d = Math.max(d, p[1]); }
    a = Math.max(a, RB[0][0] - gx); c = Math.min(c, RB[1][0] + gx); b = Math.max(b, RB[0][1] - gy, -84); d = Math.min(d, RB[1][1] + gy, 84);
    const mx = v => (v + 180) / 360, my = v => .5 - Math.log(Math.tan(Math.PI / 4 + v * Math.PI / 360)) / (2 * Math.PI), W = mx(c) - mx(a), H = my(b) - my(d), z = Math.max(1, Math.min(8, Math.floor(Math.log2(5.5 / Math.max(W, H))))), n = 2 ** z, sc = Math.min(4, Math.max(1, Math.floor(1500 / (Math.max(W, H) * n * 256)))), px = n * 256 * sc;
    const cv = document.createElement('canvas'); cv.width = Math.ceil(W * px); cv.height = Math.ceil(H * px); const g = cv.getContext('2d'), X0 = mx(a) * px, Y0 = my(d) * px, S2 = 256 * sc, jobs = [];
    g.beginPath(); for (const r of L) { r.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](mx(p[0]) * px - X0, my(Math.max(-84.9, Math.min(84.9, p[1]))) * px - Y0)); g.closePath(); } g.clip('nonzero'); g.fillStyle = '#0b0d12'; g.fillRect(0, 0, cv.width, cv.height);
    for (let x = Math.floor(X0 / S2); x <= (X0 + cv.width) / S2; x++) for (let y = Math.max(0, Math.floor(Y0 / S2)); y <= Math.min(n - 1, (Y0 + cv.height) / S2); y++) jobs.push(new Promise(ok => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { g.drawImage(im, x * S2 - X0, y * S2 - Y0, S2 + .5, S2 + .5); ok(); }; im.onerror = ok; im.src = GIBS.replace('{z}', z).replace('{y}', y).replace('{x}', ((x % n) + n) % n); }));
    await Promise.race([Promise.all(jobs), new Promise(r => setTimeout(r, 9000))]); return { url: cv.toDataURL('image/webp', .9), coordinates: [[a, d], [c, d], [c, b], [a, b]] };
  };
  const light = async () => {
    const key = lights ? `${lv}:${cc}:${zid}:${ct?.k || ''}` : ''; LK = key; M.setPaintProperty('bg', 'background-color', lv ? D.bg : lights ? '#0e1016' : D.sea); M.setLayoutProperty('lt', 'visibility', lights && !lv ? 'visible' : 'none'); if (M.getLayer('lc')) M.setLayoutProperty('lc', 'visibility', 'none');
    M.setPaintProperty('rl', 'line-color', lights ? 'rgba(255,255,255,.35)' : D.line); M.setPaintProperty('cl', 'line-color', lights ? 'rgba(255,255,255,.28)' : D.line); M.setPaintProperty('r1', 'fill-color', lights ? DK : COL); if (!hold) T('r2', 'fill-color', lights ? '#14171d' : D.reg, 300);
    if (!lights || !lv || !RB) return; const o = await cutLight(); if (!o || !alive(run) || LK !== key) return;
    if (M.getSource('lc')) M.getSource('lc').updateImage(o); else { M.addSource('lc', { type: 'image', ...o }); M.addLayer({ id: 'lc', type: 'raster', source: 'lc', paint: { 'raster-fade-duration': 300 } }, 'rl'); } M.setLayoutProperty('lc', 'visibility', 'visible');
  };
  /* 응급실: 고른 지역 안의 응급실·감압챔버 */
  const hosp = async () => {
    let f = []; if (er && lv === 2) { const d = await J(`/data/world/safety/${cc}.json?v=${C.VQ}`).catch(() => null); if (!alive(run) || lv !== 2) return; const b = bounds(); if (d && b) { const inb = d.f.filter(q => q.lon > b[0][0] - .15 && q.lon < b[1][0] + .15 && q.lat > b[0][1] - .15 && q.lat < b[1][1] + .15), e = inb.filter(q => q.t !== 'hos'); f = (e.some(q => q.t === 'er') ? e : inb).map(q => pt([q.lon, q.lat], { t: q.t, n: q.k || q.n, tel: q.tel || '' })); if (!f.length) C.say('이 지역은 응급실 자료가 아직 없습니다'); } else C.say('이 지역은 응급실 자료가 아직 없습니다'); }
    M.getSource('er').setData(fc(f));
  };

  /* 길(12-23 대표 '길이나오는지도는 예전 지도야??'): 옛 지도로 보내지 않고 이 지도 위에 길·물·역·이름을 얹음 */
  const RD = [];
  const roads = () => {
    const on = road && lv === 2, dk = C.isDark(); $('.nmo2').hidden = !on; M.setMaxZoom(on ? 17 : 13); if (!on && !RD.length) return;
    if (!RD.length) {
      if (!suitAll) { suit(1).then(() => { suitAll = true; if (alive(run)) roads(); }); return; }
      M.addSource('omt', { type: 'vector', url: 'https://tiles.openfreemap.org/planet' }); const c = dk ? { w: '#1d2b36', p: '#1f2a22', b: '#202327', a: '#3a3f45', m: '#4c5259', h: '#666d75', t: '#c9cdd1' } : { w: '#cfe0ea', p: '#e1ecdf', b: '#e4e7e9', a: '#fff', m: '#fff', h: '#f7e2ad', t: '#4a4f55' }, LN = { zh: 'zh-Hans' }[window.__lang] || window.__lang || 'ko', nm = ['coalesce', ['get', `name:${LN}`], ['get', 'name:en'], ['get', 'name']], w = (...z) => ['interpolate', ['exponential', 1.5], ['zoom'], ...z], cls = (...k) => ['match', ['get', 'class'], k, true, false], rl = { 'line-cap': 'round', 'line-join': 'round' };
      const add = (id, lay, type, paint, filter, layout, minzoom) => { RD.push(id); M.addLayer({ id, source: 'omt', 'source-layer': lay, type, paint, ...(filter ? { filter } : {}), ...(layout ? { layout } : {}), ...(minzoom ? { minzoom } : {}) }, 're'); };
      add('k-p', 'park', 'fill', { 'fill-color': c.p }); add('k-l', 'landcover', 'fill', { 'fill-color': c.p }, cls('wood', 'grass')); add('k-w', 'water', 'fill', { 'fill-color': c.w }); add('k-s', 'waterway', 'line', { 'line-color': c.w, 'line-width': w(8, .6, 14, 3) }); add('k-b', 'building', 'fill', { 'fill-color': c.b }, null, null, 14);
      if (!dk) add('k-0', 'transportation', 'line', { 'line-color': '#c3c9ce', 'line-width': w(7, 1.2, 12, 4, 17, 22) }, cls('motorway', 'trunk', 'primary', 'secondary'), rl); if (!dk) add('k-00', 'transportation', 'line', { 'line-color': '#cdd2d6', 'line-width': w(12, 1.4, 17, 13) }, cls('tertiary', 'minor', 'service', 'path'), rl, 11.5);
      add('k-1', 'transportation', 'line', { 'line-color': c.a, 'line-width': w(12, .8, 17, 11) }, cls('tertiary', 'minor', 'service', 'path'), rl, 11.5); add('k-2', 'transportation', 'line', { 'line-color': c.m, 'line-width': w(7, .7, 12, 2.8, 17, 19) }, cls('primary', 'secondary'), rl); add('k-3', 'transportation', 'line', { 'line-color': c.h, 'line-width': w(5, .7, 12, 3.2, 17, 20) }, cls('motorway', 'trunk'), rl); add('k-4', 'transportation', 'line', { 'line-color': c.t, 'line-width': 1, 'line-opacity': .5, 'line-dasharray': [4, 3] }, cls('rail', 'transit'), null, 10);
      const tx = { 'text-color': c.t, 'text-halo-color': dk ? 'rgba(15,16,18,.85)' : 'rgba(255,255,255,.9)', 'text-halo-width': 1.4 }, F = ['Noto Sans Regular'];
      add('k-5', 'transportation_name', 'symbol', tx, null, { 'symbol-placement': 'line', 'text-field': nm, 'text-size': 12, 'text-font': F }, 13); add('k-6', 'poi', 'symbol', tx, cls('railway', 'bus', 'airport'), { 'text-field': nm, 'text-size': 12, 'text-font': F, 'text-max-width': 7 }, 13); add('k-7', 'place', 'symbol', tx, cls('city', 'town', 'village', 'suburb', 'neighbourhood'), { 'text-field': nm, 'text-size': ['match', ['get', 'class'], 'city', 15, 'town', 13.5, 12], 'text-font': F, 'text-max-width': 7, 'symbol-sort-key': ['coalesce', ['get', 'rank'], 20] });
    }
    for (const id of RD) M.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
  };
  /* 내 위치(12-23 대표 '갑자기 미친듯이 빨려들어가고 위치도 안떠'): 점부터 찍고 그 자리로 천천히 돌림. 들어갈지는 손님이 고름 */
  let mk = null;
  const pin = () => { mk?.remove(); mk = null; if (!ME || (lv === 1 && ME.cc !== cc) || (lv === 2 && ME.z !== zid)) return; const e = document.createElement('div'); e.className = 'nmme'; e.setAttribute('aria-label', tr('내 위치')); mk = new ml.Marker({ element: e }).setLngLat([ME.lon, ME.lat]).addTo(M); };
  const meCard = () => { const z = ME && Z.get(ME.z); if (!z || lv === 2) return; const n = zShort(z[2]), c2 = tr(cn[ME.cc] || ''); $('.nmk').innerHTML = `<a class="nmw" href="#/m/${ME.z}"><i></i><span><small>지금 계신 곳</small><b>${E(n)}${n !== c2 ? `<small>${E(c2)}</small>` : ''}</b></span><em>이 지역 보기</em></a>`; sizeP(); };
  const inside = (f, x1, y1) => rings(f).some(r => { let k = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y1) !== (r[j][1] > y1) && x1 < (r[j][0] - r[i][0]) * (y1 - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) k = !k; return k; });
  const locate = () => {
    if (!navigator.geolocation) return C.say('이 기기에서는 위치를 쓸 수 없습니다'); const bt = $('[data-me]'); bt.classList.add('ld');
    navigator.geolocation.getCurrentPosition(async p => {
      const la = p.coords.latitude, lo = p.coords.longitude; let m = 1e9, z = ''; X.r.forEach(r => { if (r[4] == null) return; const k = Math.hypot(r[4] - la, (r[5] - lo) * Math.cos(la * Math.PI / 180)); if (k < m) { m = k; z = X.z[r[2]][0]; } });
      const c2 = Z.get(z)?.[1], R = await J(`/data/world/regions/${c2}.json?v=20261230184611`).catch(() => null), f = R?.features.find(q => byZ.has(q.properties.zid) && inside(q, lo, la)); if (f) z = f.properties.zid; bt.classList.remove('ld'); if (!alive(run)) return; ME = { lat: la, lon: lo, z, cc: c2 };
      if (lv && !((lv === 1 && cc === c2) || (lv === 2 && zid === z))) { location.hash = `#/m/${z}`; return; }
      pin(); meCard(); if (lv === 2) { if (!M.getBounds().contains([lo, la])) M.easeTo({ center: [lo, la], offset: [0, -ph / 2], duration: C.calm() ? 0 : 900 }); return; }
      if (!lv) M.easeTo({ center: [lo, Math.max(-50, Math.min(50, la * .8))], zoom: M.getZoom() + .35, offset: [0, -ph / 2], duration: C.calm() ? 0 : 1500, easing: EASE });
    }, () => { bt.classList.remove('ld'); C.say('위치를 알 수 없습니다. 기기 설정에서 위치를 켜 주십시오'); }, { timeout: 12000, maximumAge: 300000 });
  };

  /* ---------- 자리 잡기 ---------- */
  let RB = null; const q = (a, p) => a[Math.min(a.length - 1, Math.max(0, Math.round((a.length - 1) * p)))];
  const bounds = () => RB;
  const setB = async () => {
    RB = null; if (lv === 1 && EM.has(cc)) { const b = EM.get(cc).b; RB = [[b[0], b[1]], [b[2], b[3]]]; } else if (lv === 1) {
      if (FIT.includes(cc)) { const f = await J('/data/world/t/fit.json').catch(() => ({})), L = (Array.isArray(f[cc]?.[0]?.[0]) ? f[cc].flat() : f[cc]) || []; if (L.length) RB = [[Math.min(...L.map(p => p[0])), Math.min(...L.map(p => p[1]))], [Math.max(...L.map(p => p[0])), Math.max(...L.map(p => p[1]))]]; }
      if (!RB) { let L = (byC.get(cc) || []).map(i => X.r[i]).filter(r => r[4] != null), lo = L.map(r => r[5]).sort((a, b) => a - b);
        /* 바다 건너 땅이 멀리 있는 나라(프랑스): 경도가 25도 넘게 비면 나누고 장소가 가장 많은 덩어리에 맞춤. 전에는 빈 바다가 나왔음(12-28). 날짜 변경선에 걸친 나라(러시아·피지)는 아래처럼 이어 붙임 */
        let one9 = false; if (lo.at(-1) - lo[0] > 60) { const S9 = [[]]; lo.forEach((v, i) => { if (i && v - lo[i - 1] > 25) S9.push([]); S9.at(-1).push(v); }); const g = S9.reduce((a, b) => (b.length > a.length ? b : a)), wrap = lo[0] + 360 - g.at(-1) < 25 || g[0] + 360 - lo.at(-1) < 25; if (!wrap && g.length > lo.length * .6) { one9 = true; lo = g; L = L.filter(r => r[5] >= g[0] && r[5] <= g.at(-1)); } }
        if (!one9 && lo.at(-1) - lo[0] > 190) lo = lo.map(v => (v < 0 ? v + 360 : v)).sort((a, b) => a - b);
        const la = L.map(r => r[4]).sort((a, b) => a - b); RB = [[q(lo, .015), q(la, .015)], [q(lo, .985), q(la, .985)]]; const mx = Math.max(.15, (RB[1][0] - RB[0][0]) * .06), my = Math.max(.12, (RB[1][1] - RB[0][1]) * .06); RB = [[RB[0][0] - mx, RB[0][1] - my], [RB[1][0] + mx, RB[1][1] + my]]; }
    } else if (lv === 2 && ct) {   // 도시: 땅 전체가 아니라 장소가 모인 곳에 맞춤(외딴 산 몇 곳 때문에 시내가 작아지지 않게)
      const L = ct.L.map(i => X.r[i]).filter(q => q[4] != null), lo = L.map(q => q[5]).sort((a, b) => a - b), la = L.map(q => q[4]).sort((a, b) => a - b), e = L.length > 12 ? .04 : 0; let b = [q(lo, e), q(la, e), q(lo, 1 - e), q(la, 1 - e)]; const mx = Math.max(.03, (b[2] - b[0]) * .08), my = Math.max(.025, (b[3] - b[1]) * .08); RB = [[b[0] - mx, b[1] - my], [b[2] + mx, b[3] + my]];
    } else if (lv === 2) {
      const R = await region(), f = R?.features.find(k => k.properties.zid === zid); let b = f ? boxOf(f) : null;
      const z = Z.get(zid)?.[11]; b ||= z; if (b) RB = [[b[0], b[1]], [b[2], b[3]]];
    }
  };
  /* 지역 화면의 아래 판(12-24 대표 '화면 반을 가리고 내려가지지도 않음'): 처음엔 낮게, 손잡이를 끌어 내리면 날짜만 남고 올리면 목록이 다 펼쳐짐 */
  let sh = 1; const HD = () => [...$('.nmp').children].filter(k => !k.classList.contains('nmr')).reduce((a, k) => a + k.offsetHeight, 1), MID = () => Math.max(Math.round(box.clientHeight * .38), 250), TOP = () => box.clientHeight - $('.nmh').offsetHeight - 6;
  const HT = k => (k === 0 ? HD() : k === 2 ? TOP() : Math.max(MID(), Math.min(HD() + 60, TOP())));
  const setSh = k => { const was = ph; sh = k; ph = HT(k); box.classList.add('sn'); box.style.setProperty('--ph', `${ph}px`); box.dataset.sh = k; if (k !== 2) { $('.nmp').scrollTop = 0; const to = k ? ph : HD(); if (polar()) { if (was < TOP() - 4) place(); } else if (was !== to && was < TOP() - 4) M.panBy([0, (ph - was) / 2], { duration: C.calm() ? 0 : 280 }); } setTimeout(() => { box.classList.remove('sn'); if (alive(run) && k !== 2) photos(); }, 320); $('.nmg0').setAttribute('aria-label', tr(k === 2 ? '목록 내리기' : '목록 올리기')); };
  const pad = () => { const w = C.wide(); return { top: w ? 60 : 26, left: w ? 70 : 26, right: w ? 90 : 26, bottom: w ? 60 : 30 + Math.min(ph, MID()) }; };
  /* 폰: 지도 칸은 그대로 두고 아래 판만 오르내림(칸 크기가 바뀌면 지도가 튐) */
  const sizeP = first => {
    const n = $('.nmp'), was = ph; ph = C.wide() ? 0 : lv === 2 ? HT(sh) : [...n.children].reduce((a, k) => a + k.offsetHeight, 1); box.style.setProperty('--ph', `${ph}px`);
    n.style.height = ''; if (first || !was || !ph || was === ph || C.calm()) return; const o = { duration: 760, easing: 'cubic-bezier(.4,0,.15,1)' }, d = ph - was;
    $('.nmb').animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], o); if (d > 0) return void n.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], o);
    const h = `${was}px`; n.style.height = h; n.animate([{ transform: 'none' }, { transform: `translateY(${-d}px)` }], o).onfinish = () => { if (n.style.height === h) n.style.height = ''; };   // 내려갈 때는 다 내려간 뒤에 줄임(밑으로 지도가 비치지 않게)
  };
  let fz = null, ft = 0; const HN = ['dragPan', 'scrollZoom', 'touchZoomRotate', 'doubleClickZoom'];
  const polar = () => RB && RB[0][1] < -72 && RB[1][0] - RB[0][0] > 150;
  const place = first => {
    const dur = first || C.calm() ? 0 : 950; fz = null; clearTimeout(ft); if (dur) HN.forEach(k => M[k].disable()); ft = setTimeout(() => { HN.forEach(k => M[k].enable()); fz = M.getZoom(); if (lv === 1) names(); }, dur ? dur + 40 : 0);
    const PD = { top: 0, left: 0, right: 0, bottom: ph }, P0 = { top: 0, left: 0, right: 0, bottom: 0 };   // 지구본은 offset 이 먹지 않아 padding 으로 판 위쪽 가운데에 놓음
    if (!lv) { const w = el.clientWidth, h = el.clientHeight - ph, R = Math.min(w, h) * (C.wide() ? .46 : .47), z = Math.log2(R * 2 * Math.PI / 512 * Math.cos(20 * Math.PI / 180) * 1.02); M.easeTo({ center: [first ? 118 : M.getCenter().lng, 20], zoom: z, padding: PD, duration: dur, easing: EASE }); }
    else if (polar()) { const R = Math.min(el.clientWidth, el.clientHeight - ph) * .46 / Math.sin(27 * Math.PI / 180), z = Math.log2(R * 2 * Math.PI / 512 * Math.cos(84 * Math.PI / 180)); M.easeTo({ center: [0, -84], zoom: z, padding: PD, duration: dur, easing: EASE }); }
    else if (RB) M.setPadding(P0), M.fitBounds(RB, { padding: pad(), duration: dur, maxZoom: 12, linear: true, easing: EASE });
  };

  /* ---------- 아래(폰)·왼쪽(PC) 판 ---------- */
  const VB = { g: 'GO', h: '주의', x: 'NO-GO' };
  const sw = c => `<i class="sq" style="background:${[D.n, D.g1, D.g2, D.y, D.r][c]}"></i>`;
  const lg = (b, t) => `<span class="lg1">${b}<span${/[가-힣]/.test(t) ? '' : ' data-noi18n'}>${t}</span></span>`, dt = c => `<i class="sq o" style="background:${PT[c]}"></i>`;
  const legend = () => { $('.nml').innerHTML = lights ? `<span>${I('lightbulb')}밝은 곳이 도시 불빛입니다. 어두울수록 별이 잘 보입니다</span>` : !ok ? '<span>판정을 준비하고 있습니다</span>' : lv === 2 ? lg(dt('g'), 'GO') + lg(dt('h'), '주의') + lg(dt('x'), 'NO-GO') + lg(dt('s'), '시즌 밖') + (er ? lg('<i class="sq o er"></i>', '응급실') : '') : lg(sw(1), '대부분 GO') + lg(sw(2), '절반쯤 GO') + lg(sw(3), '주의 많음') + lg(sw(4), 'NO-GO 많음'); };
  /* 제목 밑에 포인트 수(12-24 대표 '나라 선택하면 나라의 포인트가 몇개인지, 지역마다'). 활동을 고르면 그 활동 수 */
  const title = () => {
    const n = l => cnt(l).n, sub = (a, k) => `<small class="pn">${a}${a ? ', ' : ''}<span>포인트 ${C.NN(k)}곳</span></small>`, zn = lv === 2 ? (ct ? cName(ct) : zShort(Z.get(zid)[2])) : '', c = ct ? zShort(Z.get(zid)[2]) : tr(cn[cc] || cc);
    if (!lv) { const L = [...byC.values()].map(n).filter(Boolean); $('.nmt h1').innerHTML = `<span>${C.ahead(day) ? '지도' : '오늘의 지도'}</span>${sub(`<span>${L.length}개 나라</span>`, L.reduce((a, b) => a + b, 0))}`; }
    else if (lv === 1) { const L = [...byZ].filter(([z]) => Z.get(z)?.[1] === cc).map(q => n(q[1])).filter(Boolean), K = CN.filter(c => n(c.L)).length; $('.nmt h1').innerHTML = `<span>${E(c)}</span>${EM.has(cc) ? '' : sub(K ? `<span>${K}개 도시</span>` : '', L.reduce((a, b) => a + b, 0))}`; }
    else $('.nmt h1').innerHTML = `<span>${E(zn)}</span>${sub(zn !== c ? `<span>${E(c)}</span>` : '', n(pool()))}`;
  };
  const dayBar = () => { $('.nmd').innerHTML = days.map((d, k) => `<button data-dd="${d}" class="${d === day ? 'on' : ''}">${k === 0 && C.ahead(d) === 0 ? '오늘' : `<span>${C.wd(d)}</span> <span data-noi18n>${+d.slice(8)}</span>`}</button>`).join(''); };
  const goTxt = c => (c.g + (c.i || 0) ? `<b class="gt" data-noi18n>GO</b> <span>${C.NN(c.g + (c.i || 0))}곳</span>` : c.h ? `<b class="gt so2 cu">주의</b> <span>${C.NN(c.h)}곳</span>` : c.x ? `<b class="gt no" data-noi18n>NO-GO</b> <span>${C.NN(c.x)}곳</span>` : (ok ? '<span class="mu">시즌 밖</span>' : ''));
  const list = () => {
    const box = $('.nmr'), k = $('.nmk'); k.innerHTML = ''; title(); if (lv === 1) names();
    if (lv === 1 && EM.has(cc)) { box.innerHTML = emptyC(); return; }
    if (lv < 2) {
      const L = (lv ? CN.map(c => ({ h: cHref(c), n: cName(c), c: cnt(c.L) })) : [...byC].map(([z, l]) => ({ k: z, n: tr(cn[z] || z), c: cnt(l) }))).filter(o => o.c.n).sort((a, b) => b.c.g + b.c.i - a.c.g - a.c.i || b.c.n - a.c.n);
      box.innerHTML = `<h2>${lv ? '도시 고르기' : 'GO가 많은 나라'}</h2><p class="sub sm">${lv && (q => q.g + q.i)(cnt(byC.get(cc) || [])) ? `<span>${C.DL()}</span> <b class="gt" data-noi18n>GO</b> <span>${C.NN((q => q.g + q.i)(cnt(byC.get(cc) || [])))}곳</span> · ` : ''}<span>GO인 곳이 많은 순서입니다</span></p><div class="nmg">${L.slice(0, lv ? 80 : 24).map(o => `<a href="${o.h || `#/m/${o.k}`}">${sw(code(o.c))}<b>${E(o.n)} <i class="pn">${C.NN(o.c.n)}곳</i></b><span class="c">${goTxt(o.c)}</span></a>`).join('')}</div>`; return;
    }
    const mo = +day.slice(5, 7), inS = i => { const m = C.fromIdx(X, i).m; return m?.length && !m.map(Number).includes(mo) ? 0 : 1; }, s = S(), top = new Map((rank || []).map((id, i) => [id, i])), V = { g: 0, i: 1, h: 2, x: 3, s: 4 }, rk = i => V[s[i]] ?? (inS(i) ? 3.5 : 5), L = pool().filter(inA).sort((a, b) => rk(a) - rk(b) || (top.get(X.r[a][0]) ?? 99) - (top.get(X.r[b][0]) ?? 99)), c = cnt(pool());
    if (sel) { const p = L.map(i => C.fromIdx(X, i)).find(p => p.id === sel); if (p) k.innerHTML = (big ? '<p class="nmn"><button data-zo>전체 보기</button></p>' : '') + C.row(p); }
    const cs9 = split() ? CT.map(o => [o, cnt(o.L)]).filter(o => o[1].n) : [];
    box.innerHTML = (cs9.length ? `<div class="nmct">${cs9.map(([o, n]) => `<a href="#/m/${zid}:${encodeURIComponent(o.k)}"><b>${E(cName(o))}</b><span class="pn">${C.NN(n.n)}곳</span></a>`).join('')}<button type="button" data-ca>도시 모두 보기</button></div>` : '') + (L.length ? `<div class="hd"><h2>${c.g + c.i ? `<span>${C.DL()}</span> <b class="gt" data-noi18n>GO</b> <span>${c.g + c.i}곳</span>` : `<span>${C.DL()}</span> <span>${c.n}곳</span>`}</h2><a class="lk" href="#/go/${zid}">여행지 정보</a></div>${L.slice(0, shown).map(i => C.row(C.fromIdx(X, i), { dot: 1 })).join('')}${L.length > shown ? `<button class="bt l" data-mr>${L.length - shown}곳 더 보기</button>` : ''}` : none());
    C.wire(box); C.wire(k);
  };
  let rank = null;
  /* 장소가 0곳인 나라: 각 나라 정부가 공개한 여행경보를 그대로 */
  const emptyC = () => {
    const a = ADV?.c?.[cc] || {}, L = Object.keys(GOV).filter(k => a[k]), me = { ko: 'KR', ja: 'JP' }[window.__lang || 'ko'], stop = me && a[me]?.[0] === 4 && !a[me][1];
    return `<div class="nme"><h2>${stop ? '갈 수 없는 나라입니다' : '아직 장소가 없는 나라입니다'}</h2>${L.length ? `<p>정부들이 공개한 여행경보입니다.</p><ul>${L.map(k => `<li><span>${GOV[k].n}</span><a href="${E(a[k][2] || GOV[k].src)}" target="_blank" rel="noopener"><b>${GOV[k].lv[a[k][0]]}</b>${a[k][1] ? '<small>일부 지역</small>' : ''}</a></li>`).join('')}</ul>` : ''}</div>`;
  };
  /* 고른 종목이 이 지역에 없을 때: 막다른 화면 대신 가장 가까운 곳 */
  const none = () => {
    const b = RB, c = b ? [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2] : null, s = S(), km = r => Math.hypot((r[4] - c[1]) * 111, (r[5] - c[0]) * 111 * Math.cos(c[1] * Math.PI / 180));
    const L = c ? X.r.map((r, i) => i).filter(i => inA(i) && X.r[i][4] != null && 'ghx'.includes(s[i] || '-')).map(i => [km(X.r[i]), i]).sort((m, n) => m[0] - n[0]).slice(0, 5) : [];
    return `<div class="nme"><h2>이 지역에는 이 활동이 없습니다</h2><button class="bt l" data-a="">모든 장소 보기</button></div>${L.length ? `<div class="hd"><h2>가장 가까운 곳</h2></div>${L.map(o => C.row(C.fromIdx(X, o[1]))).join('')}` : ''}`;
  };
  /* 대표 사진 몇 장을 지도 위에: 서로 겹치지 않게, 오늘 GO 인 곳부터 */
  const photos = async () => {
    marks.forEach(m => m.remove()); marks = []; if (lv !== 2 || lights || er || split()) return; const k = zid, k2 = ct, s = S(), top = new Map((rank || []).map((id, i) => [id, i])), L = pool().filter(i => inA(i) && X.r[i][4] != null && (s[i] === 'g' || !ok)).sort((a, b) => (top.get(X.r[a][0]) ?? 99) - (top.get(X.r[b][0]) ?? 99)).slice(0, 26), at = [], used = new Set(), W = el.clientWidth, H = el.clientHeight - ph;
    for (const i of L) {
      if (marks.length >= (C.wide() ? 6 : 4)) break; const r = X.r[i], q2 = M.project([r[5], r[4]]); if (q2.x < 34 || q2.x > W - 34 || q2.y < 66 || q2.y > H - 10 || at.some(a => Math.hypot(a.x - q2.x, a.y - q2.y) < 78)) continue;
      let u = ''; try { u = (await J(`/data/nh/ph/${Math.floor(i / 200)}.json?v=${C.VQ}`))[i % 200]; } catch { /* 사진 없음 */ } if (!alive(run) || zid !== k || ct !== k2 || lv !== 2) return; if (!u || used.has(u)) continue; used.add(u); at.push(q2);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'nmf'; b.setAttribute('aria-label', C.nameOf({ n: r[1] })); b.innerHTML = `<img src="${E(C.thumb(u, 330))}" alt="">`; b.onclick = e => { e.stopPropagation(); const q = M.project([r[5], r[4]]), me = { id: r[0], x: q.x, y: q.y }; tapAt(q, [me, ...onMap().filter(o => o.id !== r[0] && Math.abs(o.x - q.x) < 25 && o.y < q.y + 8 && o.y > q.y - 60)]); }; b.firstElementChild.onerror = () => m.remove();
      const m = new ml.Marker({ element: b, anchor: 'bottom', offset: [0, -9] }).setLngLat([r[5], r[4]]).addTo(M); marks.push(m);
    }
  };
  const onMap = () => (lv === 2 ? pool() : []).filter(i => inA(i) && X.r[i][4] != null).map(i => { const r = X.r[i], q = M.project([r[5], r[4]]); return { id: r[0], x: q.x, y: q.y }; });
  const tapAt = (pt, c) => { const o = ST.tap(pt, c); if (o) pick(o.id, o); };
  /* 겹친 곳이 많을 때: 그 묶음만 화면에 꽉 차게 벌려 보여 줌 */
  const spread = () => { const L = ST.all().map(id => X.r.find(r => r[0] === id)).filter(Boolean), b = new ml.LngLatBounds(); if (!L.length) return; L.forEach(r => b.extend([r[5], r[4]])); const id = sel, w = C.wide(); big = true; pick(id); M.fitBounds(b, { padding: { top: 84, left: 44, right: 64, bottom: w ? 60 : 40 + ph }, maxZoom: 13, linear: true, duration: C.calm() ? 0 : 800, easing: EASE }); M.once('moveend', photos); };
  const pick = (id, st) => {
    sel = id; if (!st) ST.clear(); M.setFilter('ps', ['==', ['get', 'id'], id || '']); if (!id) return list();
    const i = X.r.findIndex(r => r[0] === id); if (i < 0) return; const r = X.r[i]; if (lv !== 2) { location.hash = `#/m/${X.z[r[2]][0]}`; return; }
    const k = $('.nmk'); k.innerHTML = (st?.n > 1 ? `<p class="nmn"><span>이 자리에 ${st.n}곳</span><i data-noi18n>${st.k}/${st.n}</i><button data-zi>크게 보기</button><button data-nx>다음 곳</button></p>` : big ? '<p class="nmn"><button data-zo>전체 보기</button></p>' : '') + C.row(C.fromIdx(X, i)); C.wire(k); $('.nmp').scrollTop = 0; if (!C.wide() && lv === 2 && sh < 2) { ph = HT(sh); box.style.setProperty('--ph', `${ph}px`); }
  };

  /* 장소 하나로 확대(12-28 대표 '자세히보기로 가지네 지도 확대가 아니라') */
  const focus = (id, first) => {
    const i = at0.get(id), r = X.r[i], dur = first || C.calm() ? 0 : 950; if (!r || r[4] == null) return place(first); big = true; pick(id); if (!road && !lights) { road = auto = true; roads(); }   // 회색 땅에 점 하나만 있으면 어디인지 모름 → 길과 마을 이름을 같이
   
    fz = null; clearTimeout(ft); ft = setTimeout(() => { fz = M.cameraForBounds(RB, { padding: pad(), maxZoom: 12 })?.zoom ?? 9; }, dur + 40); M.setPadding({ top: 0, left: 0, right: 0, bottom: 0 }); M.easeTo({ center: [r[5], r[4]], zoom: 10.6, offset: [0, C.wide() ? 0 : -ph / 2], duration: dur, easing: EASE });
  };

  /* ---------- 단계 바꾸기 ---------- */
  const go = async (v, first) => {
    v = v || ''; let want = '', ck = ''; if (v[0] === '@') { want = v.slice(1); const i = at0.get(want); if (i == null) want = ''; v = i == null ? '' : X.z[X.r[i][2]][0]; } else [v, ck = ''] = v.split(':');
    const z = Z.get(v), was = lv, wz = zid, g = ++G, calm = first || C.calm(), still = () => alive(run) && g === G; sel = ''; shown = 20; big = false; sh = 1; box.dataset.sh = 1; ST.clear();
    if (z) { lv = 2; zid = z[0]; cc = z[1]; } else if (byC.has(v) || EM.has(v)) { cc = v; zid = ''; lv = 1; const L = [...byZ.keys()].filter(k => Z.get(k)?.[1] === v); if (L.length === 1) { lv = 2; zid = L[0]; } } else { lv = 0; cc = zid = ''; }
    if (lv !== 1 || CN[0]?.z.slice(0, 2) !== cc) CN = []; ct = null; if (lv !== 2) CT = []; else if (wz !== zid || !CT.length) { CT = []; const pr = cities(zid), L = await (want || ck ? pr : Promise.race([pr, new Promise(r => setTimeout(r, 350))])); if (!still()) return; if (L) CT = L; else pr.then(L => { if (!still() || lv !== 2 || L.length < 2) return; CT = L; marks.forEach(m => m.remove()); marks = []; ctys(); names(); list(); }); } if (lv === 2) ct = CT.find(c => (want ? c.L.includes(at0.get(want)) : c.k === ck)) || null; const same = was === 2 && lv === 2 && wz === zid;   // same: 같은 지역 안에서 도시로 들어가거나 나옴
    if (lv === 1 && EM.has(cc) && !ADV) ADV = await advisoryData(); if (g !== G) return; box.classList.toggle('em', lv === 1 && EM.has(cc)); paint(); mk?.remove(); mk = null; if (lv !== 2 || (auto && !want)) road = auto = false; roads();
    box.dataset.lv = lv; const bk = $('.bk'), one = lv === 2 && [...byZ.keys()].filter(k => Z.get(k)?.[1] === cc).length === 1; bk.hidden = !lv; bk.href = ct ? `#/m/${zid}` : lv === 2 && !one ? `#/m/${cc}` : '#/m';
    title();
    er = er && lv === 2; tabs(); legend(); dayBar(); menu(false); $('.nmp').scrollTop = 0;
    if (!calm) { $('.nmt h1').animate([{ opacity: 0, transform: `translateX(${lv > was || (same && ct) ? 14 : -14}px)` }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'ease-out' }); $('.nmr').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' }); }
    /* 움직임: 이름·점을 먼저 걷고 → 고른 땅은 제 색으로 남긴 채 둘레만 옅어지며 당겨지고 → 도착할 즈음 회색 바탕으로 바뀌며 점과 사진이 올라옴. 뒤로 갈 때는 거꾸로 */
    marks.forEach(m => m.remove()); marks = []; M.setFilter('ps', ['==', ['get', 'id'], '']); T('nm', 'text-opacity', 0, calm ? 0 : 140); ptsO(0, calm ? 0 : 140);
    list(); sizeP(first); hold = lv === 2 && !calm && !same; M.setPaintProperty('ctl', 'line-opacity', 0); if (hold) { T('r2', 'fill-color', zcol(zid)); edge(false); }
    const t = v, FC = ['==', ['get', 'cc'], cc || '-']; if (lv) { M.setFilter('r1', FC); M.setFilter('rl', FC); } M.setFilter('ce', lv === 1 && EM.has(cc) ? FC : NO);
    await Promise.all([lv === 2 ? land() : lv ? setCN().then(() => { if (still()) { list(); sizeP(true); } }) : null, setB()]); if (!still()) return; if (hold) M.redraw();   // 제 색으로 한 번 그린 다음에 바꿔야 색이 이어짐
    if (!lv || !lights) light(); else M.getLayer('lc') && M.setLayoutProperty('lc', 'visibility', 'none'); M.setLayoutProperty('lt', 'visibility', lights && !lv ? 'visible' : 'none');
    M.setPaintProperty('bg', 'background-color', lv ? D.bg : lights ? '#0e1016' : D.sea); for (const [l, p] of [['c0', 'fill-opacity'], ['r0', 'fill-opacity'], ['cl', 'line-opacity']]) M.setPaintProperty(l, p, lv ? 0 : 1);
    const o1 = lv === 2 || (!lv && was === 2) ? 0 : 1; T('r1', 'fill-opacity', o1, calm ? 0 : 480); T('rl', 'line-opacity', o1, calm ? 0 : o1 ? 480 : 260);
    if (same) { T('r2', 'fill-color', lights ? '#14171d' : D.reg); edge(true); } else if (lv === 2) { hold = false; T('r2', 'fill-color', lights ? '#14171d' : D.reg, calm ? 0 : 520, calm ? 0 : 430); edge(true, calm ? 0 : 420, calm ? 0 : 520); }
    else if (was === 2) { T('r2', 'fill-color', zcol(wz), calm ? 0 : 260); edge(false, calm ? 0 : 200); }
    hosp(); if (lv && lights) light(); want ? focus(want, first) : place(first);
    const done = calm ? 0 : 950; setTimeout(async () => { if (!still()) return; dots(); pin(); ctys(); await names(); if (!still()) return; ptsO(1, calm ? 0 : 320, calm ? 0 : lv === 2 ? 480 : 380); T('nm', 'text-opacity', 1, calm ? 0 : 320, calm ? 0 : 820); }, calm ? 0 : 160);
    if (lv !== 2) setTimeout(() => { if (!still()) return; M.getSource('one').setData(fc([])); if (!lv) { M.setFilter('r1', NO); M.setFilter('rl', NO); T('r1', 'fill-opacity', 1); T('rl', 'line-opacity', 1); } }, done + 60);
    if (lv === 2) { const me = zid; rank = (await J(`/data/world/zones/${cc}.json?v=20261230184611`).catch(() => [])).find(k => k.id === me)?.top || []; if (!alive(run) || !still()) return; list(); if (M.isMoving()) M.once('moveend', photos); else photos(); }
  };
  const tabs = () => { ROOT.querySelectorAll('.nma button').forEach(b => b.classList.toggle('on', b.dataset.a === act)); };
  const redo = () => { paint(); dots(); legend(); dayBar(); list(); photos(); };
  const menu = o => {
    const y = $('.nmy'); y.hidden = !o; if (!o) return; const on = '<i class="ph ph-check"></i>';
    y.innerHTML = `<button data-l="v"><span>${I('sun')}판정 색</span>${lights ? '' : on}</button><button data-l="l"><span>${I('lightbulb')}광해 지도</span>${lights ? on : ''}</button><button data-l="e"${lv === 2 ? '' : ' class="off"'}><span>${I('first-aid')}응급실</span>${er ? on : ''}</button><button data-l="r"${lv === 2 ? '' : ' class="off"'}><span>${I('map-trifold')}길과 역</span>${road ? on : ''}</button><p data-noi18n>© OpenStreetMap · geoBoundaries · NASA GIBS</p>`;
  };
  ROOT.querySelector('.nmx').addEventListener('click', e => {
    const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset;
    if (d.a != null) { act = d.a; lights = ['stars', 'aurora'].includes(act); tabs(); light(); ctys(); nmk = ''; names(); redo(); b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }
    else if (d.dd) { day = d.dd; C.setDay(day); redo(); } else if ('mr' in d) { shown += 30; list(); } else if ('nx' in d) { const o = ST.next(); if (o) pick(o.id, o); } else if ('zi' in d) spread(); else if ('zo' in d) { big = false; if (auto) { road = auto = false; roads(); } pick(sel); place(); M.once('moveend', photos); } else if (b.classList.contains('sc')) C.search(found);
    else if ('ca' in d) b.parentElement.classList.add('al');
    else if ('ly' in d) menu($('.nmy').hidden);
    else if (d.l) { if (d.l === 'e') { if (lv !== 2) return C.say('지역을 고르시면 응급실을 보여 드립니다'); er = !er; hosp(); legend(); photos(); } else if (d.l === 'r') { if (lv !== 2) return C.say('지역을 고르시면 길을 보여 드립니다'); road = !road; auto = false; roads(); } else { lights = d.l === 'l'; light(); ctys(); nmk = ''; names(); legend(); photos(); } menu(false); }
    else if ('me' in d) locate(); else if ('thm' in d) { KEEP = true; window.__nextTheme?.(); }
  });
  /* 지도에서 찾기: 고르면 자세히 보기가 아니라 지도가 그 자리로 감 */
  const to = h => { if (location.hash === h) go(decodeURIComponent(h.slice(4))); else location.hash = h; };
  const found = async o => {
    if (o.p) return to(`#/m/@${o.p}`); if (o.cc) return to(`#/m/${o.cc}`); if (!o.zid) return; let c = null;
    if (o.lat != null) { const L = await cities(o.zid); if (!alive(run)) return; c = L.find(q => inside({ geometry: q.g }, o.lon, o.lat)); }
    to(`#/m/${o.zid}${c ? `:${encodeURIComponent(c.k)}` : ''}`);
  };
  const near = (p, L, w) => M.queryRenderedFeatures([[p.x - w, p.y - w], [p.x + w, p.y + w]], { layers: L });
  M.on('click', e => {
    menu(false); const h = near(e.point, ['er'], 12)[0]; if (h) { const q3 = h.properties; new ml.Popup({ closeButton: false, className: 'nmo', maxWidth: '260px' }).setLngLat(h.geometry.coordinates).setHTML(`<b>${E(q3.n)}</b><span>${q3.t === 'ch' ? '감압챔버' : q3.t === 'er' ? '응급실' : '병원'}</span>${q3.tel ? `<a href="tel:${E(String(q3.tel).split(/[;,/]/)[0].replace(/[^0-9+]/g, ''))}" data-noi18n>${E(String(q3.tel).split(';')[0])}</a>` : ''}`).addTo(M); return; }
    if (lv === 2) { const c = nearPts(onMap(), e.point, 16); if (c.length) return tapAt(e.point, c); if (sel) return pick(''); const w = split() && (near(e.point, ['nm'], 4)[0] || near(e.point, ['ctf'], 0)[0]); if (w?.properties.ck) location.hash = `#/m/${zid}:${encodeURIComponent(w.properties.ck)}`; return; }
    const d = near(e.point, ['pts'], 9)[0]; if (d) return pick(d.properties.id);
    if (lv === 1) { const w = near(e.point, ['nm'], 5)[0]; if (w?.properties.h) { location.hash = w.properties.h; return; } const f = near(e.point, ['r1'], 0)[0] || near(e.point, ['r1'], 14)[0]; if (f && byZ.has(f.properties.zid)) location.hash = `#/m/${f.properties.zid}`; return; }
    const t = near(e.point, ['nm'], 4)[0]; if (t?.properties.c) { location.hash = `#/m/${t.properties.c}`; return; }   // 이름을 눌러도 들어감(작은 섬나라)
    const f = near(e.point, ['c0'], 0)[0] || near(e.point, ['r0'], 12)[0] || near(e.point, ['c0'], 6)[0]; if (f) location.hash = `#/m/${f.properties.cc}`;
  });
  /* 판 끌기 */
  { const n = $('.nmp'); let s = null, on = 0, h0 = 0, v = 0, ly = 0, lt = 0;
    n.addEventListener('touchstart', e => { s = null; on = 0; v = 0; if (C.wide() || lv !== 2 || e.touches.length > 1 || (sh === 2 && n.scrollTop > 0)) return; s = [e.touches[0].clientX, e.touches[0].clientY]; h0 = ph; ly = s[1]; lt = e.timeStamp; }, { passive: true });
    n.addEventListener('touchmove', e => { if (!s) return; const t = e.touches[0], x = t.clientX - s[0], y = t.clientY - s[1]; if (!on) { if (Math.abs(x) < 6 && Math.abs(y) < 6) return; if (Math.abs(x) > Math.abs(y) || (sh === 2 && y < 0)) { s = null; return; } on = 1; s[1] = t.clientY; return; } if (e.cancelable) e.preventDefault(); const dt = e.timeStamp - lt; if (dt > 0) v = .6 * v + .4 * (t.clientY - ly) / dt; ly = t.clientY; lt = e.timeStamp; box.style.setProperty('--ph', `${Math.max(HD(), Math.min(TOP(), h0 - (t.clientY - s[1])))}px`); }, { passive: false });
    const end = e => { if (!on) { s = null; return; } on = 0; const now = Math.max(HD(), Math.min(TOP(), h0 - (ly - s[1]))); s = null; if (e.timeStamp - lt > 90) v = 0; const o = [0, 1, 2]; let k = o.reduce((a, b) => (Math.abs(HT(b) - now) < Math.abs(HT(a) - now) ? b : a)); if (Math.abs(v) > .35) k = v > 0 ? Math.max(0, sh - 1) : Math.min(2, sh + 1); setSh(k); };
    n.addEventListener('touchend', end); n.addEventListener('touchcancel', end); $('.nmg0').onclick = () => setSh(sh === 2 ? 0 : sh + 1); }
  /* 나라·지역 안에서 손가락으로 줄이면 한 단계 밖으로(12-24 대표 '지구본 갑자기 사라짐': 전에는 그 나라만 점처럼 남았음). 땅이 화면 밖으로 나가면 제자리로 */
  M.on('zoomend', e => { if (!lv || fz == null || !e.originalEvent || M.getZoom() > fz - .85) return; fz = null; location.hash = $('.bk').getAttribute('href'); });
  M.on('dragend', () => { if (!lv || fz == null || !RB || polar()) return; const a = M.project([RB[0][0], RB[1][1]]), b = M.project([RB[1][0], RB[0][1]]), W = el.clientWidth, H = el.clientHeight - ph; if (b.x < 40 || a.x > W - 40 || b.y < 40 || a.y > H - 40) place(); });
  let nt = 0; const relab = () => { if (lv < 2 && fz != null) names(); }; M.on('moveend', relab); M.on('move', () => { if (!nt && !lv) nt = setTimeout(() => { nt = 0; relab(); }, 180); });
  M.on('dragstart', () => ST.clear()); M.on('zoomstart', () => ST.clear());
  M.on('mousemove', e => { M.getCanvas().style.cursor = near(e.point, lv === 2 ? ['pts', 'er', 'ctf'] : lv ? ['r1', 'pts', 'nm'] : ['c0', 'pts'], 2).length ? 'pointer' : ''; });
  ROOT.querySelector('.nmr').addEventListener('mouseover', e => { const r = e.target.closest('.rw[data-pt]'); if (r && C.wide()) M.setFilter('ps', ['==', ['get', 'id'], r.dataset.pt]); });
  let rs = 0, sz = `${el.clientWidth},${el.clientHeight}`; new ResizeObserver(() => { const n = `${el.clientWidth},${el.clientHeight}`; if (n === sz) return; clearTimeout(rs); rs = setTimeout(() => { if (!alive(run)) return; sz = n; const f = () => { if (!alive(run)) return; M.resize(); sizeP(true); place(true); photos(); }; M.isMoving() ? M.once('moveend', f) : f(); }, 180); }).observe(el);
  box.__go = v => go(v); paint(); await go(x, true); box.classList.add('rd');
}

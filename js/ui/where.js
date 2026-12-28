/* 자세히 보기의 '위치'(2026-12-28 대표: '저 라오산 쥐펑 상고대 위치가 어디지 하고 보고싶은데 자세히보기내에 지도가 없어서 볼 수가 없네 … 다른 포인트도 찍어서?')
   - 이곳은 이름표 핀, 둘레 장소는 그날 판정 색 점. 점을 누르면 아래에 그곳 이름과 거리가 나오고, 한 번 더 누르면 그곳으로 감
   - 세 곳 넘게 같은 좌표를 쓰거나 도시 좌표만 아는 곳은 '대략적인 위치'라고 밝힘
   - 화면 가까이 내려왔을 때만 지도를 엶. 날짜를 바꿔 화면을 다시 그려도 지도는 한 장을 그대로 씀 */
import { around, lib, isDark, photoOf, placeOf, VC } from './nh.js?v=20261228122001';
import { stack, near } from './tapstack.js?v=20261228122001';
const E = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LG = () => window.__lang || 'ko', N = k => (k < 10 ? Math.max(.1, Math.round(k * 10) / 10) : Math.round(k));
/* 문장마다 말 순서가 달라 다섯 말을 여기에 둠 */
const W = {
  ko: { d: ['북쪽', '북동쪽', '동쪽', '남동쪽', '남쪽', '남서쪽', '서쪽', '북서쪽'], in: c => `${c} 도심에 있습니다`, at: (c, d, k) => `${c} 도심에서 ${d}으로 ${k}km 떨어져 있습니다`, k: k => `여기서 ${k}km`, ap: '정확한 자리가 아니라 대략적인 위치입니다', big: '지도에서 크게 보기', g: '둘레 장소는 그날 판정 색입니다', m: '지도는 두 손가락으로 움직입니다', w: 'Ctrl을 누른 채 굴리면 커집니다', c: '⌘를 누른 채 굴리면 커집니다' },
  en: { d: ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'], in: c => `In central ${c}`, at: (c, d, k) => `${k} km ${d} of central ${c}`, k: k => `${k} km from here`, ap: 'This is an approximate location', big: 'Open in full map', g: 'Dots show that day\u2019s verdict for nearby places', m: 'Use two fingers to move the map', w: 'Hold Ctrl and scroll to zoom', c: 'Hold ⌘ and scroll to zoom' },
  ja: { d: ['北', '北東', '東', '南東', '南', '南西', '西', '北西'], in: c => `${c}の中心部にあります`, at: (c, d, k) => `${c}の中心部から${d}へ${k}km`, k: k => `ここから${k}km`, ap: '正確な地点ではなく、おおよその位置です', big: '大きな地図で見る', g: '周辺スポットの点はその日の判定の色です', m: '地図は2本の指で動かせます', w: 'Ctrlを押しながらスクロールで拡大', c: '⌘を押しながらスクロールで拡大' },
  zh: { d: ['北', '东北', '东', '东南', '南', '西南', '西', '西北'], in: c => `位于${c}市中心`, at: (c, d, k) => `距${c}市中心${d}方向${k}公里`, k: k => `距此${k}公里`, ap: '此为大致位置，并非准确地点', big: '在大地图中查看', g: '周边地点的颜色为当天判定', m: '用两根手指移动地图', w: '按住 Ctrl 滚动可缩放', c: '按住 ⌘ 滚动可缩放' },
  es: { d: ['al norte', 'al noreste', 'al este', 'al sureste', 'al sur', 'al suroeste', 'al oeste', 'al noroeste'], in: c => `En el centro de ${c}`, at: (c, d, k) => `A ${k} km ${d} del centro de ${c}`, k: k => `A ${k} km de aquí`, ap: 'La ubicación es aproximada', big: 'Ver en el mapa grande', g: 'Los puntos muestran el veredicto de ese día en lugares cercanos', m: 'Mueve el mapa con dos dedos', w: 'Mantén pulsado Ctrl y desplázate para ampliar', c: 'Mantén pulsado ⌘ y desplázate para ampliar' },
};
const PC = { g: '#2B9A57', i: '#2B9A57', h: '#F2A51A', x: '#D8453C' }, GR = '#9aa1a7';
const dir = (a, b) => { const y = b.lat - a.lat, x = (b.lon - a.lon) * Math.cos(a.lat * Math.PI / 180); return Math.round(((Math.atan2(x, y) * 180 / Math.PI + 360) % 360) / 45) % 8; };
let K = null;   // { id, dark, lang, el, M, set }
export async function slot(sec, p, day) {
  const box = sec.querySelector('.whb'), t = W[LG()] || W.ko;
  if (K && K.id === p.id && K.dark === isDark() && K.lang === LG()) { box.replaceWith(K.el); K.M?.resize(); if (K.day !== day) { K.day = day; const D = await around(p.id, day); if (D && K?.id === p.id) K.set(D); } return; }
  const [D, raw] = await Promise.all([around(p.id, day), placeOf(p.id).catch(() => null)]); if (!D) return sec.remove(); if (!sec.isConnected) return;
  try { K?.M?.remove(); } catch { /* 이미 없음 */ }
  const c = D.city, el = box;
  el.innerHTML = `${c ? `<p class="whl" data-noi18n>${E(c.k < 3 ? t.in(c.n) : t.at(c.n, t.d[dir(c, D.me)], N(c.k)))}</p>` : ''}${D.L.filter(q => q.k < .02).length > 1 || raw?.cs === 'city' ? `<p class="wha" data-noi18n>${E(t.ap)}</p>` : ''}<div class="whm" data-noi18n role="region" aria-label="${E(D.me.n)}"></div><div class="whc" aria-live="polite"></div><div class="whf" data-noi18n><span>${D.L.length ? E(t.g) : ''}</span><a href="#/m/@${p.id}">${E(t.big)}</a></div>`;
  const me = K = { id: p.id, day, dark: isDark(), lang: LG(), el, M: null, D, set: d => { me.D = d; me.draw?.(); } };
  const io = new IntersectionObserver(q => { if (!q.some(x => x.isIntersecting)) return; io.disconnect(); mount(me, t).catch(() => el.querySelector('.whm')?.remove()); }, { rootMargin: '500px 0px' }); io.observe(el.querySelector('.whm'));
}
async function mount(me, t) {
  await lib(); if (K !== me) return; const box = me.el.querySelector('.whm'), card = me.el.querySelector('.whc'), dk = me.dark, o = me.D.me;
  const M = me.M = new maplibregl.Map({ container: box, style: `https://tiles.openfreemap.org/styles/${dk ? 'dark' : 'positron'}`, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, cooperativeGestures: true, fadeDuration: 0, center: [o.lon, o.lat], zoom: 10, maxZoom: 16, localIdeographFontFamily: 'SUITv, "Apple SD Gothic Neo", sans-serif', locale: { 'CooperativeGesturesHandler.MobileHelpText': t.m, 'CooperativeGesturesHandler.WindowsHelpText': t.w, 'CooperativeGesturesHandler.MacHelpText': t.c } });
  M.touchZoomRotate.disableRotation(); M.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
  /* 처음 크기: 가까운 여덟 곳이 들어오게. 도심이 60km 안이면 도심까지 넣어 어디쯤인지 보이게 */
  const c = me.D.city, B = new maplibregl.LngLatBounds([o.lon, o.lat], [o.lon, o.lat]), add = (x, y) => { B.extend([x, y]); B.extend([2 * o.lon - x, 2 * o.lat - y]); }; me.D.L.filter(q => q.k < 15).slice(0, 8).forEach(q => add(q.lon, q.lat)); if (c && c.k > 2 && c.k < 60) B.extend([c.lon, c.lat]);
  M.fitBounds(B, { padding: { top: 64, left: 44, right: 44, bottom: 36 }, duration: 0, maxZoom: 13 });
  const pin = document.createElement('div'); pin.className = 'whp'; pin.innerHTML = `<b>${E(o.n)}</b><i></i>`; new maplibregl.Marker({ element: pin, anchor: 'bottom', offset: [0, 7] }).setLngLat([o.lon, o.lat]).addTo(M);
  await new Promise(r => M.once('load', r)); if (K !== me) return;
  box.querySelector('.maplibregl-compact-show')?.classList.remove('maplibregl-compact-show'); const LN = { zh: 'zh-Hans' }[LG()] || LG();
  for (const l of M.getStyle().layers) { if (l.type === 'fill' && /water/.test(l.id) && !dk) M.setPaintProperty(l.id, 'fill-color', '#cfdde6'); if (l.type !== 'symbol') continue; if (!/place|city|town|suburb|village/.test(l.id)) { M.setLayoutProperty(l.id, 'visibility', 'none'); continue; } M.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', `name:${LN}`], ['get', 'name:en'], ['get', 'name']]); if (dk) { M.setPaintProperty(l.id, 'text-color', '#d6d9dd'); M.setPaintProperty(l.id, 'text-halo-color', '#111'); } }
  const data = () => ({ type: 'FeatureCollection', features: me.D.L.map((q, i) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [q.lon, q.lat] }, properties: { id: q.id, n: q.n, c: PC[q.c] || GR, k: i } })) });
  M.addSource('ar', { type: 'geojson', data: data() });
  M.addLayer({ id: 'ar1', type: 'circle', source: 'ar', filter: ['==', ['get', 'id'], ''], paint: { 'circle-radius': 12, 'circle-color': ['get', 'c'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 3 } });
  M.addLayer({ id: 'ar', type: 'circle', source: 'ar', paint: { 'circle-radius': 6.5, 'circle-color': ['get', 'c'], 'circle-stroke-color': dk ? '#131314' : '#fff', 'circle-stroke-width': 1.5 } });
  M.addLayer({ id: 'arn', type: 'symbol', source: 'ar', layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Regular'], 'text-size': 12.5, 'text-max-width': 9, 'text-variable-anchor': ['top', 'bottom', 'left', 'right'], 'text-radial-offset': .8, 'text-optional': true, 'symbol-sort-key': ['get', 'k'] }, paint: { 'text-color': dk ? '#e6e8ea' : '#2b2f33', 'text-halo-color': dk ? '#131314' : '#fff', 'text-halo-width': 1.5 } });
  me.draw = () => { M.getSource('ar').setData(data()); card.innerHTML = ''; M.setFilter('ar1', ['==', ['get', 'id'], '']); };
  const ST = stack(); M.on('click', async e => {
    const P = me.D.L.map(q => { const z = M.project([q.lon, q.lat]); return { id: q.id, x: z.x, y: z.y }; }), s = ST.tap(e.point, near(P, e.point, 18)), q = s && me.D.L.find(x => x.id === s.id); M.setFilter('ar1', ['==', ['get', 'id'], q ? q.id : '']); if (!q) { card.innerHTML = ''; return; }
    card.innerHTML = `<a class="whr" href="#/w/${q.id}"><span class="im"></span><span class="tx" data-noi18n><b>${E(q.n)}</b><small>${E(t.k(N(q.k)))}</small></span><span class="vv">${q.c === '-' ? '' : VC(q.c)}</span></a>`;
    const h = await photoOf(q.id).catch(() => null), im = card.querySelector(`a[href="#/w/${q.id}"] .im`); if (h?.u && im) im.style.backgroundImage = `url("${h.u.replace(/"/g, '%22')}")`;
  });
  M.on('mousemove', e => { M.getCanvas().style.cursor = M.queryRenderedFeatures(e.point, { layers: ['ar'] }).length ? 'pointer' : ''; });
}

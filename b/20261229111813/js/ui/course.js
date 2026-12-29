/* 같이 가기 좋은 곳(12-27 대표: '페이지에 보이게, 해치지 않게. 가방을 눌렀을 때도 뜨고 건너뛸 수 있게').
   재료는 tools/course_build.py 가 미리 뽑아 둔 것. 여기서는 고른 달에 시즌인 곳만 남기고, 코스를 누르면 앞으로 7일의 판정을 보고 가장 좋은 날을 고름.
   여행 만들기 = 내 여행에 날짜·순서까지 넣어 엶(js/ui/tp.js 의 pre) */
import { PV, placeOf, nameOf, GT, lib, isDark } from './nh.js?v=20261229111813';
import { create, update, tpCss, outBag, dates } from './trips.js?v=20261229111813';
import { isIndoor } from './world_judge.js?v=20261229111813';
import { thumb } from './map.js?v=20261229111813';
import { inSeason, shutOn, seasonHard, loadSS, ssAt, ssOf } from '../engine/shut.js?v=20261229111813';
import { seasonText } from '../engine/climate.js?v=20261229111813';
import { placePrac } from '../engine/wpack.js?v=20261229111813';
import { loadDay, isDay, isle } from '../engine/reach.js?v=20261229111813';
const VQ = (import.meta.url.match(/v=(\d+)/) || [])[1] || '', E = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), ic = n => `<i class="ph ph-${n}" aria-hidden="true"></i>`;
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, addD = (s, n) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + n); return ymd(d); };
const WD = '일월화수목금토', dTxt = s => `<span>${+s.slice(5, 7)}월 ${+s.slice(8)}일 ${WD[new Date(s + 'T12:00').getDay()]}요일</span>`;
const km = (a, b) => { const R = Math.PI / 180, x = (b.lon - a.lon) * R * Math.cos((a.lat + b.lat) / 2 * R), y = (b.lat - a.lat) * R; return Math.sqrt(x * x + y * y) * 6371; }, kmT = d => (d < 1 ? '걸어서 갈 거리' : `여기서 ${Math.round(d)}km`);
const CW = 'https://upload.wikimedia.org/wikipedia/commons/', pic = (u, w) => { u = u?.[0] === '~' ? CW + u.slice(1) : u; try { return thumb(u, w) || u; } catch { return u; } };
/* 테마(12-27 대표: '최대한 명소 영끌이라던가, 휴식이라던가'). 순서는 tools/course_build.py 의 TH 와 같음: [제목, 나 말고 몇 곳, 나를 뺄까] */
const HEAD = [['명소만 꽉 채운 하루', 5], ['쉬엄쉬엄 쉬어 가는 하루', 2], ['하루 더 머무는 이틀', 3], ['옛 골목과 역사 산책', 3], ['자연 속으로 들어가는 하루', 2], ['사진 남기기 좋은 하루', 3], ['아이와 신나는 하루', 2], ['비가 와도 되는 하루', 3], ['조금 멀리 떠나는 하루', 3, 1]], SHOW = [0, 1, 2, 5, 3, 4, 6, 7, 8];
/* 돌아다니는 순서: 앞에서부터 가까운 곳으로. 해넘이는 맨 뒤 */
const LATE = new Set(['sunset', 'stars', 'aurora']), road = (from, L) => { const o = []; let R = L.slice(), at = from || L[0]; const late = q => LATE.has(q.a); while (R.length) { const C = R.some(q => !late(q)) ? R.filter(q => !late(q)) : R, q = C.reduce((a, b) => (km(at, b) < km(at, a) ? b : a)); o.push(q); R = R.filter(x => x !== q); at = q; } return o; };
const _f = new Map();
async function raw(p) {
  const k = String(p.zid || '').split('-')[1]?.slice(0, 2); if (!k) return null;
  if (!_f.has(k)) _f.set(k, fetch(`/data/nh/cs/${k}.json?v=${VQ}`).then(r => (r.ok ? r.json() : null)).catch(() => null));
  const f = await _f.get(k), c = f?.c[p.id]; if (!c) return null;
  const q = i => { const s = f.p[i], m = []; for (let j = 0; j < 12; j++) if (s[5] & (1 << j)) m.push(j + 1); return { id: s[0], n: s[1], a: s[2], lat: s[3], lon: s[4], m, in1: s[5] & 4096 ? 1 : 0, zid: s[6], cc: s[6].slice(0, 2), ph: s[7], cx: s[8] }; };
  if ((window.__lang || 'ko') !== 'ko') await window.__i18nCC?.(p.cc || p.zid.slice(0, 2));
  return c.map(L => L.map(q));
}
/* 그 달에 시즌이고 그날 휴무가 아닌 곳으로 코스 셋. d: 고른 날(없으면 오늘) */
export async function courses(p, d = ymd(new Date())) {
  const [R] = await Promise.all([raw(p).catch(() => null), loadSS(), loadDay()]); if (!R) return []; const gone = q => { const k = ssAt(q, d); return k != null ? k === 2 && !ssOf(q)[2] : !ssOf(q) && !isIndoor(q) && inSeason(q.m, +d.slice(5, 7)) === 2 && seasonHard(q.a, q.n); }; const mo = +d.slice(5, 7), open1 = q => !(q.cx && shutOn(q.cx, d)), sea = q => isIndoor(q) || !inSeason(q.m, mo);   // 실내는 달을 가리지 않음(12-27 Fable 5차)
    // 시즌인 곳 먼저, 모자랄 때만 시즌 밖도(12-27: 겨울에 9천 곳에서 칸이 사라지던 것. 판정은 날씨대로, 시즌은 옆에 적음)
  const mi = isle(p), big = isDay(p), sameI = L => { const A = L.filter(q => !isDay(q)), B = A.filter(q => isle(q) === mi); return B.length > 1 ? B : A.filter(q => !isle(q) || isle(q) === mi); };   // 12-28 하루에 안 되는 것: 큰 산은 곁들이지 않고, 배를 여러 번 타야 하는 섬끼리 섞지 않음
  const T = R.map((L, i) => { const O = sameI(L).filter(q => open1(q) && !gone(q)), I = O.filter(sea); return I.length >= HEAD[i][1] ? I : [...I, ...O.filter(q => !sea(q))]; }), me = { id: p.id, me: 1, lat: p.lat, lon: p.lon, n: p.n0 || p.name, cc: p.cc || p.zid.slice(0, 2), a: p.a0 }, inn = p.in1 || p.acts?.[0] === 'indoor', o = [];
  const day = L => (LATE.has(me.a) ? [...road(null, L), me] : [me, ...road(me, L)]);   // 오로라·별·해넘이를 보는 곳이면 그날 맨 뒤로
  for (const i of SHOW) {
    if (big && i !== 2) continue;   // 그날은 이 산 하나만, 다른 곳은 다음 날
    const L = T[i] || [], n = HEAD[i][1]; if (L.length < 2) continue; const pick = L.slice(0, n), x = { t: HEAD[i][0], more: L.slice(n) };
    if (i === 2) { const d1 = (T[0]?.length ? T[0] : T[1] || []).filter(q => !pick.some(z => z.id === q.id)).slice(0, 2); if (pick.length < 3) continue; x.days = [big ? [me] : day(d1), road(null, pick)]; if (big) x.big = 1; }
    else x.days = [(HEAD[i][2] || i === 7 && !inn) && pick.length > 1 ? road(null, pick) : day(pick)];
    o.push(x);
  }
  o.forEach((x, i) => { x.k = 'ABCDEFGHI'[i]; }); return o;
}
const DULL = new Set(['w6a49d219', 'w853f42c9', 'wd6141667']);   // 첫 사진이 그곳답지 않은 곳(루브르: 조각상)은 표지로 안 씀
const rowHtml = (x, i, used) => { const L = x.days.flat().filter(q => !q.me), S0 = [...new Set(x.days.length > 1 ? [...x.days[1], ...L] : L)], C0 = S0.filter(q => q.ph && !used.has(q.id)), cv = C0.find(q => !DULL.has(q.id)) || S0.find(q => q.ph && !DULL.has(q.id)) || C0[0] || S0.find(q => q.ph); if (cv) used.add(cv.id);
  const B = [...new Map(S0.filter(q => q.ph && q.id !== cv?.id && !DULL.has(q.id)).map(q => [q.ph, q])).values()].sort((a, b) => used.has(a.id) - used.has(b.id)).slice(0, 2); B.forEach(q => used.add(q.id));   // 12-27 대표 '한 장 말고 여러 장이 겹쳐 보이게': 앞 한 장 + 뒤로 두 장, 칸 크기는 그대로
  return `<button type="button" class="cor${i > 2 ? ' mo' : ''}" data-co="${i}"><span class="cp">${[cv, ...B].filter(Boolean).map(q => `<img src="${E(pic(q.ph, 330))}" alt="" loading="lazy">`).join('')}<em data-noi18n>${x.k}</em></span><span class="ct"><b>${x.t}</b><small>${L.slice(0, 3).map(q => `<span data-noi18n>${E(nameOf(q))}</span>`).join(', ')}${L.length > 3 ? ` <span>외 ${L.length - 3}곳</span>` : ''}</small></span></button>`; };
export const rowsHtml = L => { const used = new Set(); return `<div class="cos">${L.map((x, i) => rowHtml(x, i, used)).join('')}${L.length > 3 ? `<button type="button" class="com" data-com><b>${L.length - 3}가지 더보기</b>${ic('caret-down')}</button>` : ''}</div>`; };
export const wireRows = (root, p, L, o) => { root.querySelectorAll('[data-co]').forEach(b => { b.onclick = e => { e.stopPropagation(); open(p, L[+b.dataset.co], o); }; }); root.querySelectorAll('[data-com]').forEach(b => { b.onclick = e => { e.stopPropagation(); const c = b.closest('.cos'), f = c.querySelector('.mo'); const on = c.classList.toggle('all'); b.dataset.n ||= b.innerHTML; b.innerHTML = on ? `<b>접기</b>${ic('caret-up')}` : b.dataset.n; if (on) f?.focus({ preventScroll: true }); else b.scrollIntoView({ block: 'nearest' }); }; });   /* 12-27 뮤즈: 펼친 뒤 접기 */ root.querySelectorAll('.cp img').forEach(m => { m.onerror = () => m.remove(); }); };
/* 장소 화면 안 칸: 판정 이유 바로 다음. 추천할 것이 없으면 칸째 사라짐 */
export async function slot(el, p, o = {}) {
  const L = await courses(p, o.date); if (!el.isConnected) return; if (!L.length) { el.remove(); return; }
  el.innerHTML = `<div class="vh"><h2>여기 간다면 같이 가기 좋은 곳</h2></div><p class="vs">마음에 드는 여행을 고르시면 날씨 좋은 날에 맞춰 일정을 짜 드립니다</p>${rowsHtml(L)}`; el.hidden = false; wireRows(el, p, L, o);
}
/* 앞으로 7일 가운데 가장 좋은 날: GO 1점, NO-GO -1점, 휴무·시즌 밖 -2점. 고른 여행 날짜가 있으면 그 날짜 그대로 */
const pt = v => (!v ? 0 : v.o === 'shut' || v.o === 'off' ? -2 : v.o ? 0 : v.g);
async function best(x, date, live) {
  const P = new Map(await Promise.all(x.days.flat().map(async q => [q.id, await placeOf(q.id).catch(() => null)]))), n = x.days.length, t0 = ymd(new Date()), S = date && date >= t0 ? [date] : Array.from({ length: 8 - n }, (_, i) => addD(t0, i + 1)), V = new Map(), jobs = [];
  for (const s of S) x.days.forEach((L, i) => L.forEach(q => { const d = addD(s, i), k = `${q.id}|${d}`; if (!V.has(k) && P.get(q.id)) { V.set(k, null); jobs.push([k, q.id, d]); } }));
  let i = 0; await Promise.all(Array.from({ length: 6 }, async () => { while (i < jobs.length && live()) { const [k, id, d] = jobs[i++]; V.set(k, await PV(P.get(id), d).catch(() => null)); } }));
  const sum = s => x.days.reduce((a, L, i) => a + L.reduce((b, q) => b + pt(V.get(`${q.id}|${addD(s, i)}`)) * (q.me ? 2.5 : 1), 0), 0), from = S.slice().sort((a, b) => sum(b) - sum(a) || (a < b ? -1 : 1))[0];
  return { from, to: addD(from, n - 1), v: (q, i) => V.get(`${q.id}|${addD(from, i)}`), fixed: S.length === 1 };
}
/* 창 위의 작은 지도(12-27 대표: '일정을 찍었을 때 지도가 위에 간략하게, 체크 풀면 빠지고 체크하면 선이 이어지게') */
const TX = s => (window.__tr ? window.__tr(s) : s);
function mini(box, name) {
  let M = null, K = [], last = null, ok = false; const col = () => (isDark() ? '#fff' : '#17181a');
  const paint = L => {
    last = L; if (!ok) return; K.forEach(k => k.remove()); K = []; box.classList.toggle('no', !L.length);
    const f = L.reduce((a, q) => { (a[q.d] ||= []).push([q.lon, q.lat]); return a; }, []); if (f[0]?.length && f[1]?.length) f[1].unshift(f[0].at(-1));
    M.getSource('r').setData({ type: 'FeatureCollection', features: f.filter(c => c?.length > 1).map(c => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: c } })) });
    if (!L.length) return; const b = new maplibregl.LngLatBounds(); L.forEach(q => b.extend([q.lon, q.lat]));
    M.fitBounds(b, { padding: { top: 50, bottom: 22, left: 58, right: 58 }, maxZoom: 14, duration: 0 });
    K = L.map((q, i) => { const k = document.createElement('div'); k.className = 'kp'; k.innerHTML = `<b><i data-noi18n>${i + 1}</i><u data-noi18n>${E(name(q))}</u></b><s></s>`; const mk = new maplibregl.Marker({ element: k, anchor: 'bottom', offset: [0, 6] }).setLngLat([q.lon, q.lat]).addTo(M); k.setAttribute('role', 'img'); k.removeAttribute('tabindex'); k.setAttribute('aria-label', `${i + 1} ${name(q)}`); return mk; }); fit(); setTimeout(fit, 60);
  };
  /* 이름표끼리 겹치면 번호만 남김 */
  const fit = () => { const O = [], el = K.map(k => k.getElement()); el.forEach(k => k.classList.remove('mi')); for (const k of el) { const q = k.querySelector('b'), r = q.getBoundingClientRect(), w = box.getBoundingClientRect(); if (r.left < w.left + 2 || r.right > w.right - 2 || O.some(z => r.left < z.right && r.right > z.left && r.top < z.bottom && r.bottom > z.top)) k.classList.add('mi'); O.push(q.getBoundingClientRect()); } O.forEach((a, i) => O.forEach((b, j) => { if (i < j && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) el[i].classList.add('mi'); })); };
  lib().then(() => {
    if (!box.isConnected) return; M = new maplibregl.Map({ container: box, style: `https://tiles.openfreemap.org/styles/${isDark() ? 'dark' : 'positron'}`, center: [0, 20], zoom: 1, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, cooperativeGestures: true, fadeDuration: 0, locale: { 'CooperativeGesturesHandler.MobileHelpText': TX('지도는 두 손가락으로 움직입니다'), 'CooperativeGesturesHandler.WindowsHelpText': TX('Ctrl을 누른 채 굴리면 커집니다'), 'CooperativeGesturesHandler.MacHelpText': TX('⌘를 누른 채 굴리면 커집니다') } });
    M.on('load', () => { try { for (const l of M.getStyle().layers) if (l.type === 'symbol') { if (!/place|city|town|suburb/.test(l.id)) M.setLayoutProperty(l.id, 'visibility', 'none'); else M.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', `name:${{ zh: 'zh-Hans' }[window.__lang] || window.__lang || 'ko'}`], ['get', 'name:en'], ['get', 'name']]); } } catch { /* 이름 없이 */ } box.querySelector('.maplibregl-compact-show')?.classList.replace('maplibregl-compact-show', 'x'); M.addSource('r', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } }); M.addLayer({ id: 'r', type: 'line', source: 'r', paint: { 'line-color': col(), 'line-width': 2, 'line-dasharray': [1.4, 1.6] } }); ok = true; if (last) paint(last); }); M.on('moveend', fit);
  }).catch(() => box.remove());
  return { paint, stop: () => { try { M?.remove(); } catch { /* */ } } };
}
export async function open(p, x, o = {}) {
  x = { ...x, days: x.days.map(L => L.slice()), more: (x.more || []).slice() }; await Promise.all(tpCss()); document.querySelector('.nhov')?.remove();
  const el = document.createElement('div'); el.className = `nhov nh tpk cok${isDark() ? ' dk' : ''}`; let live = true, B = null, EX = [], cur = 0; const two = x.days.length > 1; const off = new Set();
  const close = () => { live = false; MP.stop(); el.remove(); removeEventListener('keydown', key, true); removeEventListener('hashchange', close); }, key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const ssn = (q, i) => { const mo = +(B ? addD(B.from, i) : o.date || ymd(new Date())).slice(5, 7); return !q.in1 && inSeason(q.m, mo) ? ` · <span>시즌은 ${seasonText(new Set(q.m))}입니다</span>` : ''; };
  const at = (c, i) => placeOf(c.id).then(P => P && PV(P, addD(B.from, i))).catch(() => null), S = new Map(), vOf = (q, i) => S.get(`${q.id}|${i}`) || B?.v(q, i), on = () => x.days.flatMap((L, d) => L.filter(q => !off.has(q.id)).map(q => ({ ...q, d })));
  const row = (q, i, ex) => { const v = vOf(q, i), k = !ex && !off.has(q.id); return `<div class="coi${k ? '' : ' x'}" data-r="${E(q.id)}"><a href="#/w/${E(q.id)}"${q.me ? ' data-me' : ''}><span class="cn">${q.ph || q.me ? `<img src="${E(q.me ? o.photo || '' : pic(q.ph, 330))}" alt="" loading="lazy">` : '<i></i>'}<em data-noi18n></em></span><span><b data-noi18n>${E(nameOf(q))}</b><small>${q.me ? '<span>지금 보시는 곳</span>' : `<span>${kmT(km(p, q))}</span>${ssn(q, i)}`}<span data-h="${E(q.id)}"></span></small></span></a>${B ? (v ? GT(v) : '<span class="gt so"></span>') : '<span class="gt so wait"></span>'}<button type="button" class="ck${k ? ' on' : ''}" data-x="${E(q.id)}" aria-pressed="${k}" aria-label="넣거나 빼기">${k ? ic('check') : ''}</button>${ex ? '<span></span>' : `<button type="button" class="cg" data-g9 data-nodrag aria-label="순서 바꾸기">${ic('dots-six-vertical')}</button>`}</div>`; };
  el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="같이 가기 좋은 곳"><h3>${x.t}</h3><p class="sub" data-sb></p>${x.big ? '<p class="sub sm">왕복 여섯 시간이 넘는 산행이라 그날은 이곳만 넣고, 다른 곳은 다음 날에 넣었습니다</p>' : ''}<label class="cdd"><span>가는 날</span><select data-go9 aria-label="가는 날"></select></label><div class="cst">${two ? `<div class="cdt" role="tablist">${x.days.map((_, i) => `<button type="button" role="tab" data-dt="${i}"></button>`).join('')}</div>` : ''}<div class="cmp mp" data-nodrag></div></div><p class="sub sm" data-len></p><div class="col"></div><div class="cof"><button type="button" class="bt skp" data-close>건너뛰기</button><button type="button" class="bt" data-mk disabled></button></div></div>`;
  const $ = q => el.querySelector(q), MP = mini($('.cmp'), nameOf);
  /* 번호·선·단추만 다시(목록을 새로 그리지 않아 순서를 끄는 동안에도 매끄러움) */
  const sync = () => { const all = on(), L = all.filter(q => q.d === cur); L.forEach((q, i) => { const e = $(`[data-r="${CSS.escape(q.id)}"] em`); if (e) e.textContent = i + 1; }); el.querySelectorAll('.coi.x em').forEach(e => { e.textContent = ''; }); const d = Math.round(L.reduce((a, q, i) => a + (i ? km(L[i - 1], q) : 0), 0)); $('[data-len]').innerHTML = `<span>${two ? '손잡이를 끌면 순서와 날짜를 바꿀 수 있습니다' : '손잡이를 끌면 순서를 바꿀 수 있습니다'}</span>${L.length > 1 && d ? `<span>직선으로 이으면 약 ${d}km입니다</span>` : ''}`; const b = $('[data-mk]'); b.disabled = !B || !all.length; b.innerHTML = `${all.length}곳으로 여행 만들기`; el.querySelectorAll('[data-dt]').forEach((t, i) => { const k = i === cur; t.classList.toggle('on', k); t.setAttribute('aria-selected', k); t.innerHTML = `<b><span>${i + 1}일째</span></b><small>${B ? dTxt(addD(B.from, i)) : '&nbsp;'}</small>`; }); MP.paint(L.map(q => ({ ...q, d: 0 }))); };
  const ME0 = p.id, dsel = $('[data-go9]'), t9 = ymd(new Date()); dsel.innerHTML = `<option value="">날씨 좋은 날로</option>${Array.from({ length: 15 }, (_, i) => { const d = addD(t9, i); return `<option value="${d}">${TX(`${+d.slice(5, 7)}월 ${+d.slice(8)}일 ${WD[new Date(d + 'T12:00').getDay()]}요일`)}</option>`; }).join('')}${o.date > addD(t9, 14) ? `<option value="${o.date}">${+o.date.slice(5, 7)}월 ${+o.date.slice(8)}일</option>` : ''}`; dsel.value = o.date >= t9 ? o.date : '';
  dsel.onchange = () => fill(dsel.value);
  const draw = () => {
    $('[data-sb]').textContent = !B ? '날씨 좋은 날을 찾고 있습니다' : B.fixed ? '고르신 날짜에 맞춘 일정입니다' : (() => { const i = x.days.findIndex(L => L.some(q => q.me)), v = i >= 0 && B.v({ id: ME0 }, i); return v && !v.o && v.g < 1 ? '함께 가는 곳까지 모두 더해 앞으로 7일 가운데 가장 좋은 날입니다' : '앞으로 7일 가운데 가장 좋은 날에 맞췄습니다'; })();
    $('.col').innerHTML = `${two ? '' : `<h4 data-d="0">${B ? dTxt(addD(B.from, 0)) : ''}</h4>`}${x.days[cur].map(q => row(q, cur)).join('')}${EX.length ? `<h4 class="mr">더 넣어 볼 곳</h4>${EX.map(q => row(q, cur, 1)).join('')}` : ''}`; el.querySelectorAll('.col img').forEach(m => { m.onerror = () => m.replaceWith(document.createElement('i')); }); hrs(); sync();
  };
  /* 여는 시간: 확인된 짧은 것만 */
  const H = new Map(), hrs = () => [...x.days.flat(), ...EX].forEach(async q => { const z = q.me ? p.zid : q.zid; if (!H.has(q.id)) H.set(q.id, placePrac(z, q.id).then(r => r?.h || '').catch(() => '')); const h = String(await H.get(q.id)), s = $(`[data-h="${CSS.escape(q.id)}"]`), m = /^(?:매일\s*)?(\d{1,2}:\d\d)\s*[–~-]\s*(\d{1,2}:\d\d)$/.exec(h.trim()); if (s && m) s.innerHTML = ` · <span data-noi18n>${m[1]}~${m[2]}</span>`; });
  /* 순서: 화면에 놓인 대로 읽어 들임(보고 있는 날만). 다른 날짜 탭에 놓으면 그날 끝으로 */
  const read = () => { const A = new Map(x.days[cur].map(q => [q.id, q])); x.days[cur] = [...$('.col').children].map(e => A.get(e.dataset.r)).filter(Boolean); };
  const shift = (id, to) => { const L = x.days[cur], i = L.findIndex(q => q.id === id); if (i < 0) return; const [q] = L.splice(i, 1); x.days[to].push(q); off.delete(id); if (B && !vOf(q, to)) at(q, to).then(v => { if (v) { S.set(`${id}|${to}`, v); if (live && cur === to) draw(); } }); draw(); };
  const move = (r, up) => { const s = up ? r.previousElementSibling : r.nextElementSibling; if (!s || s.classList.contains('mr') || up && s.dataset.d === '0') return false; up ? r.after(s) : r.before(s); return true; };   // 끄는 줄은 그대로 두고 이웃을 옮김(손가락을 놓치지 않게)
  el.addEventListener('pointerdown', e => {
    const g = e.target.closest('[data-g9]'); if (!g || e.button) return; e.preventDefault(); const r = g.closest('.coi'), sh = $('.sheet'); r.classList.add('dr'); let ch = 0;
    const tab = z => { const t = document.elementFromPoint(z.clientX, z.clientY)?.closest?.('[data-dt]'); return t && +t.dataset.dt !== cur ? t : null; };
    const mv = z => { z.preventDefault(); const T = tab(z); el.querySelectorAll('[data-dt]').forEach(t => t.classList.toggle('dp', t === T)); if (T) return; const b = sh.getBoundingClientRect(); if (z.clientY > b.bottom - 50) sh.scrollTop += 8; else if (z.clientY < b.top + 50) sh.scrollTop -= 8; for (let n = 0; n < 9; n++) { const pv = r.previousElementSibling, nx = r.nextElementSibling, a = pv?.getBoundingClientRect(), c = nx?.getBoundingClientRect(); if (a && z.clientY < a.top + a.height / 2 && move(r, 1) || c && z.clientY > c.top + c.height / 2 && move(r, 0)) ch = 1; else break; } };
    const up = z => { const T = z?.type === 'pointerup' && tab(z); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); r.classList.remove('dr'); if (ch) read(); if (T) return shift(r.dataset.r, +T.dataset.dt); if (ch) sync(); };
    addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  el.addEventListener('keydown', e => { const g = e.target.closest?.('[data-g9]'); if (!g || !/^Arrow(Up|Down)$/.test(e.key)) return; e.preventDefault(); if (move(g.closest('.coi'), e.key === 'ArrowUp')) { read(); sync(); g.focus(); } });
  el.onclick = e => {
    if (e.target === el || e.target.closest('[data-close]')) return close(); const b = e.target.closest('[data-x]');
    const dt = e.target.closest('[data-dt]'); if (dt) { cur = +dt.dataset.dt; return draw(); }
    if (b) { const id = b.dataset.x, i = EX.findIndex(q => q.id === id); if (i >= 0) { const q = EX.splice(i, 1)[0], d = cur; x.days[d].push(q); if (B && !vOf(q, d)) at(q, d).then(v => { if (v) { S.set(`${q.id}|${d}`, v); if (live) draw(); } }); return draw(); } off.has(id) ? off.delete(id) : off.add(id); const k = !off.has(id); b.classList.toggle('on', k); b.setAttribute('aria-pressed', k); b.innerHTML = k ? ic('check') : ''; b.closest('.coi').classList.toggle('x', !k); return sync(); }
    if (e.target.closest('[data-me]')) { e.preventDefault(); return close(); }
    if (e.target.closest('[data-mk]') && B) { const pre = x.days.map(L => L.map(q => q.id).filter(i => !off.has(i))), ids = pre.flat(), t = create(`${o.zone || p.area || nameOf({ n: p.n0 || p.name, cc: p.cc })}`, B.from, B.to, null); update(t.id, { ids, pre }); ids.forEach(outBag); close(); location.hash = `#/trips/${t.id}`; }
  };
  addEventListener('hashchange', close); addEventListener('keydown', key, true); document.body.append(el); draw();
  const base = { days: x.days.map(L => L.slice()), more: x.more.slice() }; let turn = 0;
  /* 날을 바꾸면 처음 묶음에서 다시 짬 */
  async function fill(date) {
  const me9 = ++turn, live9 = () => live && me9 === turn; if (me9 > 1) { x.days = base.days.map(L => L.slice()); x.more = base.more.slice(); off.clear(); S.clear(); EX = []; B = null; draw(); }
  const b0 = await best(x, date, live9); if (!live9()) return;
  /* 그날 휴무이거나 NO-GO 인 곳은 남은 후보 중 갈 수 있는 곳으로 바꾸고, 없으면 골라 두지 않음(12-27) */
  const bad = v => v && (v.o === 'shut' || v.o === 'off' || !v.o && v.g < 0), has = c => x.days.some(L => L.some(z => z.id === c.id));
  B = b0;
  for (let i = 0; i < x.days.length; i++) for (let k = 0; k < x.days[i].length; k++) {
    const q = x.days[i][k]; if (!bad(b0.v(q, i))) continue; if (q.me) { if (b0.v(q, i).o === 'shut') off.add(q.id); continue; } let done = false;
    while (x.more.length && live9() && !done) { const c = x.more.shift(); if (has(c)) continue; const v = await at(c, i); if (v && !bad(v)) { x.days[i][k] = c; S.set(`${c.id}|${i}`, v); done = true; } }
    if (!done) off.add(q.id);
  }
  if (!live9()) return; EX = x.more.filter(c => !has(c)).slice(0, 3); draw();
  await Promise.all(EX.slice().flatMap(c => x.days.map(async (_, z) => { const v = await at(c, z); if (v) S.set(`${c.id}|${z}`, v); }))); if (live9() && EX.length) draw();
  }
  await fill(o.date);
}

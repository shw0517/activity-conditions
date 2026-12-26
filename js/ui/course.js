/* 같이 가기 좋은 곳(12-27 대표: '페이지에 보이게, 해치지 않게. 가방을 눌렀을 때도 뜨고 건너뛸 수 있게').
   재료는 tools/course_build.py 가 미리 뽑아 둔 것. 여기서는 고른 달에 시즌인 곳만 남기고, 코스를 누르면 앞으로 7일의 판정을 보고 가장 좋은 날을 고름.
   여행 만들기 = 내 여행에 날짜·순서까지 넣어 엶(js/ui/tp.js 의 pre) */
import { PV, placeOf, nameOf, GT } from './nh.js?v=20261227061657';
import { create, update, tpCss, outBag, dates } from './trips.js?v=20261227061657';
import { thumb } from './map.js?v=20261227061657';
import { inSeason, shutOn } from '../engine/shut.js?v=20261227061657';
import { seasonText } from '../engine/climate.js?v=20261227061657';
import { placePrac } from '../engine/wpack.js?v=20261227061657';
const VQ = (import.meta.url.match(/v=(\d+)/) || [])[1] || '', E = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), ic = n => `<i class="ph ph-${n}" aria-hidden="true"></i>`;
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, addD = (s, n) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + n); return ymd(d); };
const WD = '일월화수목금토', dTxt = s => `<span>${+s.slice(5, 7)}월 ${+s.slice(8)}일 ${WD[new Date(s + 'T12:00').getDay()]}요일</span>`;
const km = (a, b) => { const R = Math.PI / 180, x = (b.lon - a.lon) * R * Math.cos((a.lat + b.lat) / 2 * R), y = (b.lat - a.lat) * R; return Math.sqrt(x * x + y * y) * 6371; }, kmT = d => (d < 1 ? '걸어서 갈 거리' : `여기서 ${Math.round(d)}km`);
const CW = 'https://upload.wikimedia.org/wikipedia/commons/', pic = (u, w) => { u = u?.[0] === '~' ? CW + u.slice(1) : u; try { return thumb(u, w) || u; } catch { return u; } };
const HEAD = [['가까운 곳만 묶은 하루', 1], ['하루 더 머무는 이틀', 2], ['비가 와도 되는 하루', 1]];
const _f = new Map();
async function raw(p) {
  const k = String(p.zid || '').split('-')[1]?.slice(0, 2); if (!k) return null;
  if (!_f.has(k)) _f.set(k, fetch(`/data/nh/co/${k}.json?v=${VQ}`).then(r => (r.ok ? r.json() : null)).catch(() => null));
  const f = await _f.get(k), c = f?.c[p.id]; if (!c) return null;
  const q = i => { const s = f.p[i], m = []; for (let j = 0; j < 12; j++) if (s[5] & (1 << j)) m.push(j + 1); return { id: s[0], n: s[1], a: s[2], lat: s[3], lon: s[4], m, in1: s[5] & 4096 ? 1 : 0, zid: s[6], cc: s[6].slice(0, 2), ph: s[7], cx: s[8] }; };
  if ((window.__lang || 'ko') !== 'ko') await window.__i18nCC?.(p.cc || p.zid.slice(0, 2));
  return c.map(L => L.map(q));
}
/* 그 달에 시즌이고 그날 휴무가 아닌 곳으로 코스 셋. d: 고른 날(없으면 오늘) */
export async function courses(p, d = ymd(new Date())) {
  const R = await raw(p).catch(() => null); if (!R) return []; const mo = +d.slice(5, 7), open1 = q => !(q.cx && shutOn(q.cx, d)), sea = q => !inSeason(q.m, mo);   // 시즌인 곳 먼저, 모자랄 때만 시즌 밖도(12-27: 겨울에 9천 곳에서 칸이 사라지던 것. 판정은 날씨대로, 시즌은 옆에 적음)
  const [a, b, c] = R.map((L, i) => { const O = L.filter(open1), I = O.filter(sea); return I.length > [1, 2, 1][i] ? I : [...I, ...O.filter(q => !sea(q))]; }), me = { id: p.id, me: 1, lat: p.lat, lon: p.lon, n: p.n0 || p.name, cc: p.cc || p.zid.slice(0, 2), a: p.a0 }, inn = p.in1 || p.acts?.[0] === 'indoor', o = [];
  if (a.length > 1) o.push({ k: 'A', t: HEAD[0][0], days: [[me, ...a.slice(0, 3)]], more: a.slice(3) });
  if (b.length > 2) o.push({ k: 'B', t: HEAD[1][0], days: [[me, ...a.slice(0, 2)], b.slice(0, 3)], more: b.slice(3) });
  if (c.length > 1) o.push({ k: 'C', t: HEAD[2][0], days: [inn ? [me, ...c.slice(0, 2)] : c.slice(0, 3)], more: c.slice(3) });
  o.forEach((x, i) => { x.k = 'ABC'[i]; }); return o;
}
const DULL = new Set(['w6a49d219', 'w853f42c9']);   // 첫 사진이 그곳답지 않은 곳(루브르: 조각상)은 표지로 안 씀
const rowHtml = (x, i, used) => { const L = x.days.flat().filter(q => !q.me), S0 = x.days.length > 1 ? [...x.days[1], ...L] : L, C0 = S0.filter(q => q.ph && !used.has(q.id)), cv = C0.find(q => !DULL.has(q.id)) || C0[0] || S0.find(q => q.ph); if (cv) used.add(cv.id);
  const B = [...new Map(S0.filter(q => q.ph && q.id !== cv?.id && !DULL.has(q.id)).map(q => [q.ph, q])).values()].sort((a, b) => used.has(a.id) - used.has(b.id)).slice(0, 2); B.forEach(q => used.add(q.id));   // 12-27 대표 '한 장 말고 여러 장이 겹쳐 보이게': 앞 한 장 + 뒤로 두 장, 칸 크기는 그대로
  return `<button type="button" class="cor" data-co="${i}"><span class="cp">${[cv, ...B].filter(Boolean).map(q => `<img src="${E(pic(q.ph, 330))}" alt="" loading="lazy">`).join('')}<em data-noi18n>${x.k}</em></span><span class="ct"><b>${x.t}</b><small>${L.slice(0, 4).map(q => `<span data-noi18n>${E(nameOf(q))}</span>`).join(', ')}</small></span>${ic('caret-right')}</button>`; };
export const rowsHtml = L => { const used = new Set(); return `<div class="cos">${L.map((x, i) => rowHtml(x, i, used)).join('')}</div>`; };
export const wireRows = (root, p, L, o) => { root.querySelectorAll('[data-co]').forEach(b => { b.onclick = e => { e.stopPropagation(); open(p, L[+b.dataset.co], o); }; }); root.querySelectorAll('.cp img').forEach(m => { m.onerror = () => m.remove(); }); };
/* 장소 화면 안 칸: 판정 이유 바로 다음. 추천할 것이 없으면 칸째 사라짐 */
export async function slot(el, p, o = {}) {
  const L = await courses(p, o.date); if (!el.isConnected) return; if (!L.length) { el.remove(); return; }
  el.innerHTML = `<div class="vh"><h2>여기 간다면 같이 가기 좋은 곳</h2></div><p class="vs">하나를 고르시면 날씨 좋은 날에 맞춰 일정을 짜 드립니다</p>${rowsHtml(L)}`; el.hidden = false; wireRows(el, p, L, o);
}
/* 앞으로 7일 가운데 가장 좋은 날: GO 1점, NO-GO -1점, 휴무·시즌 밖 -2점. 고른 여행 날짜가 있으면 그 날짜 그대로 */
const pt = v => (!v ? 0 : v.o === 'shut' || v.o === 'off' ? -2 : v.o ? 0 : v.g);
async function best(x, date, live) {
  const P = new Map(await Promise.all(x.days.flat().map(async q => [q.id, await placeOf(q.id).catch(() => null)]))), n = x.days.length, t0 = ymd(new Date()), S = date && date >= t0 ? [date] : Array.from({ length: 8 - n }, (_, i) => addD(t0, i + 1)), V = new Map(), jobs = [];
  for (const s of S) x.days.forEach((L, i) => L.forEach(q => { const d = addD(s, i), k = `${q.id}|${d}`; if (!V.has(k) && P.get(q.id)) { V.set(k, null); jobs.push([k, q.id, d]); } }));
  let i = 0; await Promise.all(Array.from({ length: 6 }, async () => { while (i < jobs.length && live()) { const [k, id, d] = jobs[i++]; V.set(k, await PV(P.get(id), d).catch(() => null)); } }));
  const sum = s => x.days.reduce((a, L, i) => a + L.reduce((b, q) => b + pt(V.get(`${q.id}|${addD(s, i)}`)), 0), 0), from = S.slice().sort((a, b) => sum(b) - sum(a) || (a < b ? -1 : 1))[0];
  return { from, to: addD(from, n - 1), v: (q, i) => V.get(`${q.id}|${addD(from, i)}`), fixed: S.length === 1 };
}
export async function open(p, x, o = {}) {
  x = { ...x, days: x.days.map(L => L.slice()), more: (x.more || []).slice() }; await Promise.all(tpCss()); document.querySelector('.nhov')?.remove();
  const el = document.createElement('div'), th = document.documentElement.dataset.theme; el.className = `nhov nh tpk cok${(th ? th === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches) ? ' dk' : ''}`; let live = true, B = null; const off = new Set();
  const close = () => { live = false; el.remove(); removeEventListener('keydown', key, true); removeEventListener('hashchange', close); }, key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const ssn = (q, i) => { const mo = +(B ? addD(B.from, i) : o.date || ymd(new Date())).slice(5, 7); return inSeason(q.m, mo) ? ` · <span>시즌은 ${seasonText(new Set(q.m))}입니다</span>` : ''; };
  const row = (q, i) => { const v = B?.v(q, i), on = !off.has(q.id); return `<div class="coi${on ? '' : ' x'}"><a href="#/w/${E(q.id)}"${q.me ? ' data-me' : ''}>${q.ph || q.me ? `<img src="${E(q.me ? o.photo || '' : pic(q.ph, 330))}" alt="" loading="lazy">` : '<i></i>'}<span><b data-noi18n>${E(nameOf(q))}</b><small>${q.me ? '<span>지금 보시는 곳</span>' : `<span>${kmT(km(p, q))}</span>${ssn(q, i)}`}<span data-h="${E(q.id)}"></span></small></span></a>${B ? (v ? GT(v) : '') : '<span class="gt so wait"></span>'}<button type="button" class="ck${on ? ' on' : ''}" data-x="${E(q.id)}" aria-pressed="${on}" aria-label="넣거나 빼기">${on ? ic('check') : ''}</button></div>`; };
  const draw = () => {
    const n = x.days.flat().filter(q => !off.has(q.id)).length, y = el.querySelector('.sheet')?.scrollTop || 0;
    el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="같이 가기 좋은 곳"><h3>${x.t}</h3><p class="sub">${!B ? '날씨 좋은 날을 찾고 있습니다' : B.fixed ? '고르신 날짜에 맞춘 일정입니다' : `앞으로 7일 가운데 가장 좋은 날에 맞췄습니다`}</p>${x.days.map((L, i) => `<h4>${x.days.length > 1 ? `<span>${i + 1}일째</span>` : ''}${B ? dTxt(addD(B.from, i)) : ''}</h4>${L.map(q => row(q, i)).join('')}`).join('')}
      <button type="button" class="bt wd" data-mk${B && n ? '' : ' disabled'}>${n}곳으로 여행 만들기</button><button type="button" class="lk rm" data-close>건너뛰기</button></div>`; el.querySelector('.sheet').scrollTop = y; el.querySelectorAll('img').forEach(m => { m.onerror = () => m.replaceWith(document.createElement('i')); }); hrs();
  };
  /* 여는 시간: 확인된 짧은 것만 */
  const H = new Map(), hrs = () => x.days.flat().forEach(async q => { const z = q.me ? p.zid : q.zid; if (!H.has(q.id)) H.set(q.id, placePrac(z, q.id).then(r => r?.h || '').catch(() => '')); const h = String(await H.get(q.id)), s = el.querySelector(`[data-h="${CSS.escape(q.id)}"]`), m = /^(?:매일\s*)?(\d{1,2}:\d\d)\s*[–~-]\s*(\d{1,2}:\d\d)$/.exec(h.trim()); if (s && m) s.innerHTML = ` · <span data-noi18n>${m[1]}~${m[2]}</span>`; });
  el.onclick = e => {
    if (e.target === el || e.target.closest('[data-close]')) return close(); const b = e.target.closest('[data-x]');
    if (b) { off.has(b.dataset.x) ? off.delete(b.dataset.x) : off.add(b.dataset.x); return draw(); } if (e.target.closest('[data-me]')) { e.preventDefault(); return close(); }
    if (e.target.closest('[data-mk]') && B) { const pre = x.days.map(L => L.map(q => q.id).filter(i => !off.has(i))), ids = pre.flat(), t = create(`${o.zone || p.area || nameOf({ n: p.n0 || p.name, cc: p.cc })}`, B.from, B.to, null); update(t.id, { ids, pre }); ids.forEach(outBag); close(); location.hash = `#/trips/${t.id}`; }
  };
  addEventListener('hashchange', close); addEventListener('keydown', key, true); draw(); document.body.append(el);
  const b0 = await best(x, o.date, () => live); if (!live) return;
  /* 그날 휴무이거나 NO-GO 인 곳은 남은 후보 중 갈 수 있는 곳으로 바꾸고, 없으면 골라 두지 않음(12-27) */
  const S = new Map(), bad = v => v && (v.o === 'shut' || v.o === 'off' || !v.o && v.g < 0);
  for (let i = 0; i < x.days.length; i++) for (let k = 0; k < x.days[i].length; k++) {
    const q = x.days[i][k]; if (q.me || !bad(b0.v(q, i))) continue; let done = false; const d = addD(b0.from, i);
    while (x.more.length && live && !done) { const c = x.more.shift(); if (x.days.some(L => L.some(z => z.id === c.id))) continue; const v = await placeOf(c.id).then(P => P && PV(P, d)).catch(() => null); if (v && !bad(v)) { x.days[i][k] = c; S.set(`${c.id}|${i}`, v); done = true; } }
    if (!done) off.add(q.id);
  }
  B = { ...b0, v: (q, i) => S.get(`${q.id}|${i}`) || b0.v(q, i) }; if (live) draw();
}

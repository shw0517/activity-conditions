/* 내 여행 #/trips (2026-12-23 대표 확정 시안): 앨범 둘(좋아요·배낭) + 여행. 여행 안은 준비 칸과 날짜 칸에 조각을 넣는 계획 화면
   - 저장: trips.js 의 여행 { id, name, from, to, ids:[장소], days:[{ t:제목, b:[조각] }], free } — days[0] 은 '준비', days[1] 부터 1일째. 이 기기(로그인하면 계정에도)
   - 조각 k: p 장소{id,h,d,fx} · dm 지도 · h 제목 · t 글 · tb 표{c} · ck 챙길 것{it} · mo 돈 계산{n,rows} · fl 비행기와 숙소{rows} · im 사진{key} · hr 줄
   - 두 가지로 봄: 틀에 맞춰(위에서 아래로) / 자유 배치(PC 에서 끌어다 놓기, 조각마다 x·y·w). 내용은 같은 것이라 바꿔도 안 사라짐
   - 판정은 nh.js 의 PV(그날, 그 장소). 자동 배치: 판정이 좋은 날에, 가까운 곳끼리 */
import * as TR from './trips.js?v=20261224204430';
import { evalCell, show, num, colName } from './tp_calc.js?v=20261224204430';
import { placePrac } from '../engine/wpack.js?v=20261224204430';
import { shutOn } from '../engine/shut.js?v=20261224204430';
import { drawQr } from './a7.js?v=20261224204430';
import { stack, near as nearPts } from './tapstack.js?v=20261224204430';

let A, E, I, t = null, dy = 0, MAPS = [], V = new Map(), snap = '';
const $ = (s, r = A.ROOT) => r.querySelector(s), $$ = (s, r = A.ROOT) => [...r.querySelectorAll(s)];
const LIKE = () => ((window.__lang || 'ko') === 'ko' ? '좋아요' : TX('좋아요 앨범'));
const PC = () => innerWidth >= 1100, TX = s => (window.__tr ? window.__tr(s) : s), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const LS = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { A.say('저장 공간이 모자랍니다'); return false; } } };

/* ---------- 장소 ---------- */
async function place(id) {
  const X = await A.IDX(), i = X.pos.get(id); if (i != null) return A.fromIdx(X, i);
  const f = (LS.get('ac:favs') || []).find(x => x.id === id) || TR.bag().find(x => x.id === id) || TR.names()[id]; return { id, n: f?.name || '이름 없는 장소', a: 'view', lat: f?.lat ?? null, lon: f?.lon ?? null, zn: f?.area || f?.region || '', m: [], old: 1 };
}
const photo = async (p, w) => { if (p.ix == null) return ''; try { const L = await A.J(`/data/nh/ph/${Math.floor(p.ix / 200)}.json?v=${A.VQ}`), u = L[p.ix % 200]; return u ? A.thumb(u, w) : ''; } catch { return ''; } };
const link = p => (p.old ? `#/place/${encodeURIComponent(p.id)}` : `#/w/${p.id}`);
const km = (a, b) => { const R = Math.PI / 180, x = (b.lon - a.lon) * R * Math.cos((a.lat + b.lat) / 2 * R), y = (b.lat - a.lat) * R; return Math.sqrt(x * x + y * y) * 6371; };
const paint = async box => { for (const el of $$('[data-ph]', box)) { const p = await place(el.dataset.ph), u = await photo(p, +el.dataset.w || 500); if (u && el.isConnected && !el.querySelector('img')) { const i = new Image(); i.alt = ''; i.onerror = () => i.remove(); i.src = u; el.prepend(i); } } };

/* ---------- 날짜 ---------- */
const nDays = x => (x.from ? clamp(Math.round((new Date((x.to || x.from) + 'T12:00') - new Date(x.from + 'T12:00')) / 864e5) + 1, 1, 31) : clamp(x.nd || 1, 1, 31));
const dOf = (x, i) => (x.from && i > 0 ? A.addD(x.from, i - 1) : '');
const span = x => (x.from ? TR.dates(x) : '날짜 미정');
const save = () => { clearTimeout(sv); sv = 0; TR.update(t.id, { name: t.name, from: t.from, to: t.to, ids: t.ids, days: t.days, free: t.free, nd: t.nd }); };
let sv = 0; const later = () => { clearTimeout(sv); sv = setTimeout(save, 350); };
const keep = () => { snap = JSON.stringify(t); };
const undo = msg => { const s = snap; save(); draw(); const o = document.createElement('div'); document.querySelector('.nhts')?.remove(); o.className = 'nhts tpu'; o.setAttribute('role', 'status'); o.innerHTML = `<span>${msg}</span><button type="button">되돌리기</button>`; document.body.append(o); const k = setTimeout(() => o.remove(), 6000); o.querySelector('button').onclick = () => { clearTimeout(k); o.remove(); t = JSON.parse(s); save(); draw(); }; };

/* 여행을 처음 열 때: 준비 칸과 날짜 칸을 만들고, 날짜가 줄면 그날 조각은 준비 칸으로 */
const OUT = { snorkel: '수영복', scuba: '다이빙 자격증', freedive: '수영복', surf: '수영복', swim: '수영복', coast: '모래 털 수건', hike: '등산화', mountain: '등산화', ski: '방수 장갑', stars: '두꺼운 겉옷', aurora: '핫팩', cave: '미끄럽지 않은 신발' };
async function shape() {
  const n = nDays(t); let made = false;
  if (!t.days?.length) {
    const P = await Promise.all(t.ids.map(place)), ab = P.some(p => p.cc && p.cc !== 'KR'), W = [...new Set(P.map(p => OUT[p.a]).filter(Boolean))]; made = true;
    t.days = [{ t: '', b: [{ k: 'fl', rows: [{ c: '비행기', n: '', h: '', a: '' }, { c: '숙소', n: '', h: '', a: '' }] }, { k: 'mo', n: 2, rows: [{ n: '', a: '', c: ab ? CUR[P.find(p => p.cc !== 'KR').cc] || 'USD' : 'KRW' }] }, { k: 'ck', it: [...(ab ? ['여권'] : []), '충전기', '상비약', ...W].map(x => [TX(x), 0]) }] }];
  }
  while (t.days.length < n + 1) t.days.push({ t: '', b: [{ k: 'dm' }] });
  if (t.days.length > n + 1) { for (const d of t.days.splice(n + 1)) t.days[0].b.push(...d.b.filter(b => b.k !== 'p' && b.k !== 'dm')); }
  if (made) save(); return made;
}
const used = () => new Set(t.days.flatMap(d => d.b.filter(b => b.k === 'p').map(b => b.id)));
const loose = () => { const u = used(); return t.ids.filter(id => !u.has(id)); };

/* ---------- 시간과 이동 ---------- */
const DUR = { scuba: 180, freedive: 180, snorkel: 150, surf: 120, hike: 180, climb: 180, mountain: 180, ski: 300, safari: 240, theme: 300, museum: 90, zoo: 150, whale: 180, raft: 180, view: 45, landmark: 45, waterfall: 60 }, NIGHT = ['stars', 'aurora'];
const mm = h => { const [a, b] = String(h || '').split(':'); return a ? +a * 60 + +(b || 0) : null; }, hm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const move = (a, b) => { if (a?.lat == null || b?.lat == null) return null; const d = km(a, b) * 1.3; return d < 1.8 ? { w: 1, m: Math.max(3, Math.round(d / 4.5 * 60)), d } : { m: Math.round((d < 25 ? d / 25 : 1 + (d - 25) / 60) * 60 + 5), d }; };   // 직선거리에 1.3 을 곱해 어림
const durT = m => (m < 60 ? `${m}분` : m % 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m / 60}시간`);
async function clock(d) {
  let at = 600, last = null; for (const b of d.b) { if (b.k !== 'p') continue; const p = await place(b.id), m = move(last, p); b.d ||= DUR[p.a] || 60; if (m) at += m.m;
    if (b.fx && mm(b.h) != null) at = mm(b.h); else { if (NIGHT.includes(p.a)) at = Math.max(at, 1200); else if (p.a === 'sunset') at = Math.max(at, 960); at = Math.min(1410, Math.ceil(at / 10) * 10); b.h = hm(at); } at += b.d; last = p; }
}

/* ---------- 판정 ---------- */
const vk = (id, d) => `${id}|${d}`;
async function judge(id, d) { if (!d) return null; const k = vk(id, d); if (!V.has(k)) V.set(k, await A.PV(await place(id), d)); return V.get(k); }
const sg = v => (!v ? null : v.o ? v.o : v.g), WORD = { 1: 'GO', 0: '주의', '-1': 'NO-GO', shut: '휴무', off: '시즌 밖' };
const gw = g => (g === 1 ? '<b class="gt" data-noi18n>GO</b>' : g === -1 ? '<b class="gt no" data-noi18n>NO-GO</b>' : g === 0 ? '<b class="gt so2 cu">주의</b>' : g === 'na' || g == null ? '' : `<span class="gt so">${WORD[g]}</span>`);
const pool = async (L, n, f) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < L.length && A.alive()) await f(L[i++]); })); };
/* 하루를 한마디로: 절반 넘게 GO 면 GO, 모두 NO-GO 면 NO-GO, 그 사이는 주의(한 곳 때문에 하루를 막지 않음) */
const dayG = L => { const v = L.filter(x => typeof x === 'number'); if (!v.length) return null; if (v.every(x => x === -1)) return -1; return v.filter(x => x === 1).length > v.length / 2 ? 1 : 0; };
/* 지난번에 본 판정과 달라졌는지 */
function changed(x, id, d, g) { if (typeof g !== 'number' || A.ahead(d) < 0 || A.ahead(d) > 15) return; const M = LS.get('ac:tripv') || {}, k = `${x.id}|${id}|${d}`, was = M[k]; if (was?.g === g) return; M[k] = { g, at: Date.now(), ...(was ? { w: was.g } : {}) }; for (const q in M) if (q.split('|')[2] < A.D0()) delete M[q]; LS.set('ac:tripv', M); }
const news = () => Object.entries(LS.get('ac:tripv') || {}).filter(([k, v]) => v.w != null && k.split('|')[2] >= A.D0()).map(([k, v]) => { const [tid, id, d] = k.split('|'), x = TR.trips().find(q => q.id === tid); return x?.ids.includes(id) ? { x, id, d, ...v } : null; }).filter(Boolean).sort((a, b) => b.at - a.at);

/* ---------- 자동 배치 ---------- */
/* 담은 뒤 하는 말은 실제 판정대로(12-24 점검: 전부 NO-GO 인데도 '판정이 좋은 날에 담았습니다'라고 하던 것) */
const putMsg = n => { const L = t.days.flatMap((x, i) => (i ? x.b.filter(b => b.k === 'p').map(b => sg(V.get(vk(b.id, dOf(t, i))))) : [])), J = L.filter(g => typeof g === 'number'), g = J.filter(x => x === 1).length; return !t.from || !J.length ? `${n}곳을 날짜마다 나눠 담았습니다` : g === L.length ? `판정이 좋은 날에 ${n}곳을 담았습니다` : g ? `${L.length}곳 가운데 ${g}곳을 GO인 날에 담았습니다` : `${n}곳을 나눠 담았습니다. 이 기간에는 GO인 날이 없습니다`; };
async function auto() {
  const n = nDays(t), ids = loose(); if (!ids.length) return 0; const P = new Map(await Promise.all(t.ids.map(async id => [id, await place(id)]))), ds = Array.from({ length: n }, (_, i) => i + 1);
  if (t.from) await pool(ids.flatMap(id => ds.map(i => [id, dOf(t, i)])), 6, ([id, d]) => judge(id, d));
  const at = i => t.days[i].b.filter(b => b.k === 'p').map(b => P.get(b.id)), cap = i => (n > 2 && (i === 1 || i === n) ? 3 : 4), sc = (id, i) => { const g = sg(V.get(vk(id, dOf(t, i)))); return g === 1 ? 2 : g === 0 ? 0 : g === -1 ? -4 : g === 'shut' || g === 'off' ? -6 : 0; };
  const go = id => ds.filter(i => sc(id, i) > 0).length; let k = 0;
  const L = ids.slice().sort((a, b) => go(a) - go(b)); while (L.length) {
    let best = null; for (const id of L) for (const i of ds) { const q = at(i), p = P.get(id); if (q.length >= cap(i)) continue; const near = q.filter(x => x.lat != null && p.lat != null), far = near.length ? Math.min(...near.map(x => km(x, p))) : 9, s = sc(id, i) * 10 - Math.min(60, far * 1.2) - q.length * 3 - i * .1; if (!best || s > best.s) best = { s, id, i }; }
    if (!best) break; const p = P.get(best.id), b = t.days[best.i].b; let e = b.length; if (b.at(-1)?.k !== 'p') { const j = b.findLastIndex(q => q.k === 'p'); e = j < 0 ? (b[0]?.k === 'dm' ? 1 : 0) : j + 1; } b.splice(e, 0, { k: 'p', id: best.id }); L.splice(L.indexOf(best.id), 1); k++;
  }
  for (const i of ds) order(t.days[i], P); return k;
}
/* 하루 안 순서: 가까운 곳부터 이어 가되 해넘이·별은 뒤로 */
function order(d, P) { const L = d.b.filter(b => b.k === 'p' && !b.fx).map(b => [b, P.get(b.id)]), late = q => (NIGHT.includes(q[1].a) ? 2 : q[1].a === 'sunset' ? 1 : 0); if (L.length < 2) return; const o = []; let R = L.slice().sort((a, b) => late(a) - late(b) || (a[1].lon ?? 0) - (b[1].lon ?? 0)); const z = R.at(-1); if (late(z)) R.sort((a, b) => late(a) - late(b) || km(b[1], z[1]) - km(a[1], z[1]));   // 해넘이가 있는 날은 거기서 먼 곳부터
  while (R.length) { const last = o.at(-1), m = Math.min(...R.map(late)), C = R.filter(q => late(q) === m), q = last ? C.reduce((a, b) => (km(last[1], b[1]) < km(last[1], a[1]) ? b : a)) : C[0]; o.push(q); R = R.filter(x => x !== q); } let i = 0; d.b = d.b.map(b => (b.k === 'p' && !b.fx ? o[i++][0] : b)); }

/* ================= 첫 화면 ================= */
const HEADN = (t1, back, r = '') => `<div class="tph"><a class="ib" href="${back}" aria-label="뒤로">${I('arrow-left')}</a><h1>${t1}</h1><span class="r">${r}</span></div>`;
async function HOME() {
  const like = LS.get('ac:favs') || [], bag = TR.bag(), L = TR.trips().slice().sort((a, b) => ((a.to || a.from || '9') < A.D0()) - ((b.to || b.from || '9') < A.D0()) || (a.from || '9').localeCompare(b.from || '9')), N = news().slice(0, 3), nx = N.length ? null : L.find(x => x.from && x.days && A.ahead(x.from) >= 0);
  const alb = (k, ic, n, l, d) => `<a class="ab" href="#/trips/${k}"><span class="st"><span class="c"${l[0] ? ` data-ph="${E(l[0].id)}" data-w="960"` : ''}>${l[0] ? '' : I(ic)}</span></span><b>${I(ic)}${n}<span>${l.length}곳</span></b><small>${d}</small></a>`;
  A.ROOT.innerHTML = `<div class="tp"><div class="hh2 h1"><h1 class="tt">내 여행</h1><button class="nb" data-new>${I('plus')}새 여행</button></div>
    ${L.length ? `<div class="trs">${L.map(x => `<a class="tr" href="#/trips/${E(x.id)}"${x.ids[0] ? ` data-ph="${E(x.ids[0])}" data-w="1280"` : ''}><span class="x"><span><b data-noi18n>${E(x.name)}</b><small>${span(x)} · ${x.ids.length}곳</small></span><span class="d" data-sum="${E(x.id)}"></span></span></a>`).join('')}</div>` : `<button class="emp" data-new><b>첫 여행을 만들어 보세요</b><span>이름과 날짜를 적으면 담아 둔 곳을 판정이 좋은 날에 나눠 담습니다</span></button>`}
    <div class="hh2"><h2>모아 둔 곳</h2></div><div class="al${N.length || nx ? '' : ' n0'}">${alb('like', 'heart', LIKE(), like, '마음에 든 곳 모두')}${alb('bag', 'suitcase-rolling', '배낭', bag, '아직 여행을 정하지 않은 곳')}${N.length ? `<div class="chl"><h3>바뀐 판정</h3>${N.map(c => `<a class="chg" href="#/trips/${E(c.x.id)}/${Math.round((new Date(c.d) - new Date(c.x.from)) / 864e5) + 1}">${I('bell')}<span><b data-nm="${E(c.id)}">&nbsp;</b><small><span data-noi18n>${E(c.x.name)}</span> · <span>${A.dTxt(c.d)}</span> ${gw(c.w)}${I('caret-right')}${gw(c.g)}</small></span>${I('caret-right')}</a>`).join('')}</div>` : nx ? `<div class="chl"><h3><span data-noi18n>${E(nx.name)}</span> <small>${A.ahead(nx.from) ? `${A.ahead(nx.from)}일 뒤 떠납니다` : '오늘 떠납니다'}</small></h3>${nx.days.slice(1, 7).map((d, i) => `<a class="nd" href="#/trips/${E(nx.id)}/${i + 1}"><span>${A.dTxt(dOf(nx, i + 1))} ${A.wd(dOf(nx, i + 1))}</span><b data-noi18n data-nl="${E(d.b.filter(b => b.k === 'p').map(b => b.id).join())}">${E(d.t || '')}</b><i data-nx="${i + 1}"></i></a>`).join('')}</div>` : ''}</div>
    <p class="nt">계획은 이 기기에 저장됩니다. 로그인하면 다른 기기에서도 볼 수 있습니다.</p></div>`;
  $$('[data-new]').forEach(b => { b.onclick = () => editSheet(null); }); paint(A.ROOT); for (const e of $$('[data-nm]')) place(e.dataset.nm).then(p => { e.textContent = A.nameOf(p); });
  for (const e of $$('[data-nl]')) if (!e.textContent && e.dataset.nl) Promise.all(e.dataset.nl.split(',').map(place)).then(l => { e.textContent = l.map(A.nameOf).join(', '); });
  for (const x of L) { if (!x.from || !x.days || A.ahead(x.to || x.from) < 0) continue; const J = []; for (let i = 1; i < x.days.length; i++) for (const b of x.days[i].b) if (b.k === 'p' && A.ahead(dOf(x, i)) >= 0) J.push([b.id, dOf(x, i), i]); const G = {}; await pool(J, 4, async ([id, d, i]) => { const g = sg(await judge(id, d)); (G[i] ||= []).push(g); changed(x, id, d, g); if (x === nx) { const q = $(`[data-nx="${i}"]`); if (q) q.innerHTML = gw(dayG(G[i])); } }); if (!A.alive()) return; const c = {}; Object.values(G).map(dayG).forEach(g => { if (g != null) c[g] = (c[g] || 0) + 1; }); const el = $(`[data-sum="${x.id}"]`); if (el) el.innerHTML = [1, 0, -1].filter(g => c[g]).map(g => `<span>${gw(g)} ${c[g]}일</span>`).join(''); }
}

/* 새 여행·이름과 날짜 고치기 */
function editSheet(x, ids = []) {
  const o = A.sheet(x ? '이름과 날짜' : '새 여행', `<form class="tpf"><label>여행 이름<input name="n" maxlength="30" required autocomplete="off" placeholder="예: 제주 봄 여행" value="${E(x?.name || '')}"></label><div class="drg"></div><p class="sub sm">날짜는 비워 두고 나중에 정해도 됩니다</p>${x ? '' : `<div class="md"><label><input type="radio" name="m" value="" checked><span><b>틀에 맞춰</b><small>날짜마다 위에서 아래로, 앱이 먼저 나눠 담습니다</small></span></label><label><input type="radio" name="m" value="1"><span><b>자유 배치</b><small>PC에서 원하는 자리에 끌어다 놓습니다</small></span></label></div>`}<button class="bt">${x ? '저장' : '만들기'}</button></form>`), f = o.querySelector('form'); o.classList.add('tpo'); if (!x && PC()) f.n.focus();
  const dv = { from: x?.from || '', to: x?.to || '' }; A.dayRange(o.querySelector('.drg'), dv);
  f.onsubmit = async e => {
    e.preventDefault(); const from = dv.from, to = dv.from ? dv.to || dv.from : '', name = f.n.value.trim(); if (!name) return; if (to && to < from) return A.say('오는 날이 가는 날보다 빠릅니다'); o.remove();
    if (x) { Object.assign(t, { name, from, to }); await shape(); for (const d of t.days) await clock(d); dy = Math.min(dy, t.days.length - 1); save(); return draw(); }
    const n = TR.create(name, from, to); TR.update(n.id, { ids, ...(f.m.value ? { free: 1 } : {}) }); ids.forEach(TR.outBag); location.hash = `#/trips/${n.id}`;
  };
}

/* ================= 앨범: 좋아요·배낭 ================= */
async function ALBUM(k) {
  const src = () => (k === 'like' ? LS.get('ac:favs') || [] : TR.bag()), L = await Promise.all(src().map(x => place(x.id))), pick = new Set(); let on = k === 'bag' && L.length > 1; if (!A.alive()) return;
  const G = new Map(); for (const p of L) { const z = p.zn || '그 밖'; (G.get(z) || G.set(z, []).get(z)).push(p); } const nm = k === 'like' ? '좋아요' : '배낭';
  A.ROOT.innerHTML = `<div class="tp">${HEADN(`${nm} <small>${L.length}곳</small>`, '#/trips', L.length ? '<button class="tx" data-sel></button>' : '')}${L.length ? [...G].map(([z, l]) => `<section class="zs"><div class="zh"><h2>${E(z)}</h2><span>${l.length}곳</span><button class="tx" data-all="${E(z)}">모두 고르기</button></div><div class="cg">${l.map(p => `<div class="sl1" data-z="${E(z)}" data-id="${E(p.id)}">${A.card(p, '')}<span class="ck"></span></div>`).join('')}</div></section>`).join('') : `<div class="emp"><b>${k === 'like' ? '아직 좋아요를 누른 곳이 없습니다' : '배낭이 비어 있습니다'}</b><span>${k === 'like' ? '장소 화면에서 하트를 누르면 여기에 모입니다' : '장소 화면에서 배낭을 누르면 여기에 담깁니다'}</span><a class="bt" href="#/find">장소 찾기</a></div>`}</div><div class="act" hidden><span class="n"></span><button class="bt l" data-out>빼기</button><button class="bt" data-send>여행으로 보내기</button></div>`;
  A.wire(A.ROOT); $$('.sl1 a').forEach(a => { if (/^#\/w\//.test(a.getAttribute('href')) && !/^w[0-9a-f]{8}$/.test(a.dataset.pt)) a.href = `#/place/${a.dataset.pt}`; });
  const upd = () => { A.ROOT.firstElementChild.classList.toggle('pk', on); $$('.sl1').forEach(e => { const c = pick.has(e.dataset.id); e.classList.toggle('on', c); e.querySelector('.ck').innerHTML = c ? I('check') : ''; }); const b = $('[data-sel]'); if (b) b.textContent = on ? '고르기 끝' : '고르기'; $('.act').hidden = !on || !pick.size; $('.act .n').textContent = `${pick.size}곳 고름`; };
  A.ROOT.querySelector('.tp').addEventListener('click', e => { const s = e.target.closest('.sl1'), b = e.target.closest('button'); if (b?.dataset.all != null) { const z = $$('.sl1').filter(q => q.dataset.z === b.dataset.all), all = z.every(q => pick.has(q.dataset.id)); z.forEach(q => pick[all ? 'delete' : 'add'](q.dataset.id)); on = true; return upd(); } if (b && 'sel' in b.dataset) { on = !on; if (!on) pick.clear(); return upd(); } if (s && on) { e.preventDefault(); e.stopPropagation(); pick[pick.has(s.dataset.id) ? 'delete' : 'add'](s.dataset.id); upd(); } }, true);
  $('[data-out]').onclick = () => { const was = src(); if (k === 'like') { LS.set('ac:favs', was.filter(x => !pick.has(x.id))); dispatchEvent(new Event('gonogo:prefs')); } else TR.setBag(was.filter(x => !pick.has(x.id))); ALBUM(k); };
  $('[data-send]').onclick = () => { const T = TR.trips(), ids = [...pick], o = A.sheet('어느 여행으로 보낼까요?', `<div class="rol">${T.map(x => `<button class="ro" data-t="${E(x.id)}"><span class="t">${I('map-trifold')}</span><span><b data-noi18n>${E(x.name)}</b><small>${span(x)} · ${x.ids.length}곳</small></span></button>`).join('')}<button class="ro" data-t=""><span class="t">${I('plus')}</span><span><b>새 여행 만들기</b><small>이름만 적어도 됩니다</small></span></button></div>`); o.classList.add('tpo');
    o.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; o.remove(); if (!b.dataset.t) return editSheet(null, ids); ids.forEach(id => { TR.addTo(b.dataset.t, id); if (k === 'bag') TR.outBag(id); }); location.hash = `#/trips/${b.dataset.t}`; }); }; upd();
}

/* ================= 여행 계획 ================= */
const EL = [['p', 'map-pin', '장소', '배낭과 좋아요에서'], ['dm', 'map-trifold', '지도', '그날 갈 곳만'], ['mo', 'calculator', '돈 계산', '합계와 환율'], ['tb', 'table', '표', '함수도 됩니다'], ['ck', 'list-checks', '챙길 것', '하나씩 지우기'], ['t', 'note-pencil', '메모', '글로 적기'], ['h', 'text-h', '제목', '큰 글씨'], ['im', 'image', '사진', '내 사진 넣기'], ['fl', 'airplane-tilt', '비행기와 숙소', '시간과 주소'], ['hr', 'minus', '구분선', '나눠서 보기']];
const CUR = { KR: 'KRW', CN: 'CNY', JP: 'JPY', TW: 'TWD', HK: 'HKD', MO: 'MOP', TH: 'THB', VN: 'VND', ID: 'IDR', PH: 'PHP', MY: 'MYR', SG: 'SGD', KH: 'KHR', LA: 'LAK', MN: 'MNT', IN: 'INR', NP: 'NPR', US: 'USD', GU: 'USD', MP: 'USD', CA: 'CAD', MX: 'MXN', GB: 'GBP', CH: 'CHF', IS: 'ISK', NO: 'NOK', SE: 'SEK', DK: 'DKK', CZ: 'CZK', HU: 'HUF', PL: 'PLN', TR: 'TRY', EG: 'EGP', AE: 'AED', AU: 'AUD', NZ: 'NZD', MV: 'USD', ZA: 'ZAR', ...Object.fromEntries('FR DE IT ES PT NL BE AT FI GR IE HR SI SK EE LV LT LU MT CY'.split(' ').map(c => [c, 'EUR'])) };
const SH = { fl: '예약', mo: '돈' };   // 아래 줄은 짧은 이름
const HOMEC = () => ({ en: 'USD', ja: 'JPY', zh: 'CNY', es: 'EUR' }[window.__lang] || 'KRW');
const CNM = { KRW: '원', CNY: '위안', JPY: '엔', USD: '달러', EUR: '유로', TWD: '대만달러', HKD: '홍콩달러', THB: '바트', VND: '동', IDR: '루피아', PHP: '페소', MYR: '링깃', SGD: '싱가포르달러', GBP: '파운드', AUD: '호주달러', NZD: '뉴질랜드달러', CAD: '캐나다달러', CHF: '스위스프랑', ISK: '크로나', NOK: '노르웨이크로네', TRY: '리라', EGP: '이집트파운드', AED: '디르함', INR: '루피', NPR: '네팔루피', MNT: '투그릭', KHR: '리엘', MXN: '멕시코페소' };
const cn = c => ((window.__lang || 'ko') === 'ko' ? CNM[c] || c : c);
let FX = null; async function rates() { if (FX) return FX; const c = LS.get('ac:fx'); if (c && Date.now() - c.at < 432e5) return FX = c; try { const j = await (await fetch('https://open.er-api.com/v6/latest/USD', { referrerPolicy: 'no-referrer' })).json(); if (j.result !== 'success') throw 0; FX = { r: j.rates, d: new Date(j.time_last_update_unix * 1e3).toISOString().slice(0, 10), at: Date.now() }; LS.set('ac:fx', FX); } catch { FX = c || null; } return FX; }
const conv = (v, c, to = HOMEC(), own = {}) => (c === to ? v : own?.[c] ? v * own[c] : FX?.r?.[c] && FX.r[to] ? v / FX.r[c] * FX.r[to] : null);
const money = v => `${Math.round(v).toLocaleString()}${(window.__lang || 'ko') === 'ko' ? '원' : ' ' + HOMEC()}`;

const inp = (v, ph, a = '', c = '') => `<input class="ed ${c}" value="${E(v ?? '')}" placeholder="${TX(ph)}" aria-label="${TX(ph)}" autocomplete="off" ${a}>`;
const TL = { fl: '비행기와 숙소', mo: '돈 계산', ck: '챙길 것', t: '메모', tb: '표' };
/* 폰(12-24 대표 '가독성이 너무 떨어지는데, 요소는 어떻게 넣음?'): 적은 것만 또렷하게 보이고, 누르면 큰 칸에서 고침 */
const KI = { 비행기: 'airplane-tilt', 숙소: 'bed', 기차: 'train', 버스: 'bus', 배: 'boat', 식당: 'fork-knife', 예약: 'ticket' }, AMT = r => (String(r.a ?? '').trim() ? `${E(/^[\d.,\s]+$/.test(r.a) ? num(r.a).toLocaleString() : r.a)} ${cn(r.c)}` : '');
const MBL = {
  fl: b => `<div class="rwl">${b.rows.map((r, i) => { const d = [r.h, r.a].filter(x => String(x || '').trim()).map(E).join(' · '), w = r.n || d; return `<button type="button" class="rw${w ? '' : ' no'}" data-ed="${i}">${I(KI[r.c] || 'ticket')}<span><small>${E(r.c)}</small>${w ? `<b data-noi18n>${E(r.n || r.h || r.a)}</b>${r.n && d ? `<em data-noi18n>${d}</em>` : ''}` : '<b>눌러서 적기</b>'}</span>${I('caret-right')}</button>`; }).join('')}</div><button type="button" class="ad1" data-radd>${I('plus')}더하기</button>`,
  mo: b => { const L = b.rows.map((r, i) => [r, i]).filter(([r]) => String(r.n || '').trim() || String(r.a || '').trim()); return `<div class="mo"><div class="rwl">${L.map(([r, i]) => `<button type="button" class="rw" data-ed="${i}"><span><b data-noi18n>${E(r.n || '')}</b></span><strong data-noi18n>${AMT(r)}</strong>${I('caret-right')}</button>`).join('')}</div><button type="button" class="ad1" data-radd>${I('plus')}쓴 돈 적기</button><div class="sm1"${L.length ? '' : ' hidden'}></div></div>`; },
};
const blk = b => ((PC() ? null : MBL[b.k]) || BLK[b.k])(b);
const BLK = {
  h: b => inp(b.t, '제목', 'data-f="t"', 'big'), t: b => `<textarea class="ed" data-f="t" rows="2" placeholder="여기에 적기" aria-label="메모">${E(b.t || '')}</textarea>`, hr: () => '<hr>',
  dm: () => '<div class="mp"></div>',
  im: b => `<label class="ph0">${I('image')}<span>사진 고르기</span><input type="file" accept="image/*" hidden></label>${inp(b.t, '사진 설명', 'data-f="t"', 'cp')}`,
  ck: b => `<div class="cl">${(b.it || []).map((x, i) => `<div class="${x[1] ? 'k' : ''}"><button type="button" data-ck="${i}" role="checkbox" aria-checked="${!!x[1]}" aria-label="챙김">${I(x[1] ? 'check-square' : 'square')}</button>${inp(x[0], '챙길 것', `data-it="${i}"`)}</div>`).join('')}<button type="button" class="ad1" data-ckadd>${I('plus')}더하기</button></div>`,
  fl: b => `<div class="fl2">${b.rows.map((r, i) => `<div class="fr1"><select data-r="${i}" data-c="c" aria-label="종류">${['비행기', '숙소', '기차', '버스', '배', '식당', '예약'].map(o => `<option value="${o}"${r.c === o ? ' selected' : ''}>${o}</option>`).join('')}</select>${inp(r.n, '이름', `data-r="${i}" data-c="n"`)}${inp(r.h, '시간', `data-r="${i}" data-c="h"`)}${inp(r.a, '주소나 예약 번호', `data-r="${i}" data-c="a"`)}<button type="button" class="ib s" data-rx="${i}" aria-label="지우기">${I('x')}</button></div>`).join('')}<button type="button" class="ad1" data-radd>${I('plus')}더하기</button></div>`,
  mo: b => { const C = [...new Set([HOMEC(), ...b.rows.map(r => r.c), 'USD', 'EUR', 'JPY', 'CNY', 'TWD', 'THB', 'VND', 'HKD', 'IDR', 'PHP', 'SGD', 'MYR', 'GBP', 'AUD'])]; return `<div class="mo"><div class="mrs">${b.rows.map((r, i) => `<div class="mr">${inp(r.n, '쓴 곳', `data-r="${i}" data-c="n"`)}${inp(r.a, '금액', `data-r="${i}" data-c="a" inputmode="decimal"`, 'rt')}<select data-r="${i}" data-c="c" aria-label="통화" data-noi18n>${C.map(o => `<option value="${o}"${r.c === o ? ' selected' : ''}>${cn(o)}</option>`).join('')}</select><button type="button" class="ib s" data-rx="${i}" aria-label="지우기">${I('x')}</button></div>`).join('')}</div><button type="button" class="ad1" data-radd>${I('plus')}더하기</button><div class="sm1"></div></div>`; },
  tb: b => { const n = b.c[0].length; return `<div class="tw"><table class="tbx"><thead class="cn1"><tr><th></th>${b.c[0].map((_, i) => `<th>${colName(i)}</th>`).join('')}</tr></thead><tbody>${b.c.map((r, y) => `<tr><th>${y + 1}</th>${r.map((v, x) => `<td${y ? '' : ' class="hd1"'}><input class="ed" data-y="${y}" data-x="${x}" value="" aria-label="${colName(x)}${y + 1}" autocomplete="off"></td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="te" hidden></p><div class="tbb"><button type="button" data-tr>${I('plus')}줄</button><button type="button" data-tc${n > 7 ? ' disabled' : ''}>${I('plus')}칸</button><button type="button" data-tm>줄 빼기</button><button type="button" data-tn>칸 빼기</button><button type="button" data-fn>함수</button></div>`; },
};
const NEW = () => { const c = CUR[t._cc] || HOMEC(); return { dm: {}, mo: { n: 2, rows: [{ n: '', a: '', c }] }, tb: { c: [[TX('항목'), TX('금액'), TX('메모')], ['', '', ''], ['', '', ''], [TX('합계'), (window.__lang || 'ko') === 'ko' ? '=합계(B2:B3)' : '=SUM(B2:B3)', '']] }, ck: { it: [['', 0]] }, t: { t: '' }, h: { t: '' }, im: {}, fl: { rows: [{ c: '예약', n: '', h: '', a: '' }] }, hr: {} }; };

const handle = () => `<button type="button" class="gr1" data-drag="b" aria-label="옮기거나 고치기" title="끌어서 옮기기, 누르면 메뉴">${I('dots-six-vertical')}</button>`;
function blockHtml(b, i, P) {
  const xy = t.free ? ` style="left:${b.x ?? 0}px;top:${b.y ?? 0}px;width:${b.w || W0(b)}px"` : '';
  if (b.k === 'p') { const p = P.get(b.id); return `<div class="bk pl" data-i="${i}"${xy}>${handle()}<button type="button" class="h" data-tm1>${b.h || ''}<small>${durT(b.d || 60)}</small></button><a class="b" href="${link(p)}"><span class="tx"><b>${E(A.nameOf(p))}</b><small class="zz">${E(p.zn || '')}</small><small class="rs"></small></span><span class="im" data-ph="${E(b.id)}" data-w="330"><span class="vv"></span></span></a>${t.free ? '<i class="rz"></i>' : ''}</div><div class="af" data-a="${i}"></div>`; }
  return `<div class="bk k-${b.k}" data-i="${i}"${xy}>${handle()}<div class="in">${TL[b.k] ? inp(b.ti, TL[b.k], 'data-f="ti"', 'ti') : ''}${blk(b)}</div>${t.free ? '<i class="rz"></i>' : ''}</div>`;
}
const W0 = b => ({ p: 420, dm: 560, tb: 460, mo: 420, fl: 460, im: 320, ck: 260, t: 300, h: 360, hr: 420 }[b.k] || 320);
const dayName = i => (i ? `${i}일째` : '준비');

async function draw(y) {
  MAPS.forEach(m => { try { m.remove(); } catch { /* */ } }); MAPS = []; const run = draw.n = (draw.n || 0) + 1, ok = () => A.alive() && run === draw.n, free = !!t.free && PC();
  const P = new Map(await Promise.all([...new Set([...t.ids, ...TR.bag().map(b => b.id)])].map(async id => [id, await place(id)]))); for (const d of t.days) for (const b of d.b) if (b.k === 'p' && !P.has(b.id)) P.set(b.id, await place(b.id)); t._cc = [...P.values()].find(p => t.ids.includes(p.id) && p.cc)?.cc; if (!ok()) return;
  const D = t.days[dy], d = dOf(t, dy), wk = d ? A.wd(d) : '', L = loose(), bag = TR.bag().filter(b => !t.ids.includes(b.id)); if (free) lay(D);
  const B = (t.free && !PC() ? D.b.map((b, i) => [b, i]).sort((a, b) => (a[0].y ?? 0) - (b[0].y ?? 0) || (a[0].x ?? 0) - (b[0].x ?? 0)) : D.b.map((b, i) => [b, i]));
  const tabs = t.days.map((q, i) => `<button type="button" data-dy="${i}" class="${i === dy ? 'on' : ''}" aria-pressed="${i === dy}">${i ? `<span>${dayName(i)}<small>${dOf(t, i) ? `${+dOf(t, i).slice(8)} <span>${A.wd(dOf(t, i))}</span>` : ''}</small></span><i class="g" data-dg="${i}"></i>` : `<span>준비<small>${t.from && A.ahead(t.from) > 0 ? `${A.ahead(t.from)}일 남음` : ''}</small></span>`}</button>`).join('');
  const ptabs = t.days.map((q, i) => `<button type="button" data-dy="${i}" class="${i === dy ? 'on' : ''}" aria-pressed="${i === dy}">${i ? (dOf(t, i) ? `${A.wd(dOf(t, i))}<b data-noi18n>${+dOf(t, i).slice(8)}</b>` : `${i}<b>일째</b>`) : `준비<b>${I('list-checks')}</b>`}<em data-dg="${i}"></em></button>`).join('');
  const tray = (id, s) => { const p = P.get(id); return `<div class="ro" data-drag="p" data-id="${E(id)}" role="button" tabindex="0"><span class="t" data-ph="${E(id)}" data-w="250"></span><span><b>${E(A.nameOf(p))}</b><small>${E(p.zn || '')}<span class="tv" data-tv="${E(id)}"></span></small></span>${I('dots-six-vertical')}</div>`; };
  A.ROOT.innerHTML = `<div class="tp pln${free ? ' free' : ''}"><div class="tph"><a class="ib" href="#/trips" aria-label="내 여행으로">${I('arrow-left')}</a><h1 data-noi18n>${E(t.name)}</h1><span class="r"><button class="ib" data-share aria-label="보내기" title="보내기">${I('share-network')}</button><button class="ib" data-more aria-label="더 보기" title="더 보기">${I('dots-three')}</button></span></div><div class="dys">${ptabs}</div>
  <div class="lay"><aside class="L"><h3 data-noi18n>${E(t.name)}</h3><p>${span(t)} · ${t.ids.length}곳</p>${tabs}<div class="lb1"><button type="button" data-share>${I('share-network')}보내기</button><button type="button" data-more>${I('dots-three')}더 보기</button></div></aside>
  <div class="D"><div class="dyt">${inp(D.t, dayName(dy), 'data-dt', 'big')}<p>${dy ? (d ? `<span>${+d.slice(5, 7)}월 ${+d.slice(8)}일 ${wk}요일</span><span data-ds></span>` : '<button type="button" class="lk" data-date>날짜를 정하면 그날 판정이 나옵니다</button>') : `<span>${span(t)} · ${t.ids.length}곳</span>`}</p></div>
  ${L.length ? `<div class="ls"><b>날짜를 안 정한 곳 ${L.length}곳</b><span>${L.slice(0, 5).map(id => E(A.nameOf(P.get(id)))).join(', ')}${L.length > 5 ? ' …' : ''}</span><button type="button" class="bt" data-auto>날짜에 나눠 담기</button></div>` : ''}
  <div class="cv">${B.map(([b, i]) => blockHtml(b, i, P)).join('')}${!D.b.some(b => b.k === 'p') && dy ? `<p class="mt0">${t.ids.length || bag.length ? (PC() ? '아직 넣은 곳이 없습니다. 아래 넣기로 배낭에 담은 곳을 넣어 보세요' : '아직 넣은 곳이 없습니다. 아래에서 장소를 눌러 넣어 보세요') : '장소 화면에서 배낭을 누르면 여기에 넣을 수 있습니다'}</p>` : ''}</div>${free || !PC() ? '' : `<button type="button" class="ad" data-add>${I('plus')}<span>넣기</span></button>`}${PC() ? '' : `<div class="abar" role="toolbar" aria-label="넣기"><div><em>넣기</em>${EL.map(e => `<button type="button" data-put="${e[0]}">${I(e[1])}<span>${SH[e[0]] || e[2]}</span></button>`).join('')}</div></div>`}</div>
  <aside class="R">${L.length ? `<h3>날짜를 안 정한 곳 <span>${L.length}</span></h3>${L.map(id => tray(id)).join('')}` : ''}<h3>${I('suitcase-rolling')}배낭 <span>${bag.length}곳</span></h3><p>${bag.length ? '끌어서 가운데에 놓으면 들어갑니다' : '장소 화면에서 배낭을 누르면 여기에 담깁니다'}</p>${bag.map(b => tray(b.id)).join('')}<h3>넣을 수 있는 것</h3><p>누르거나 끌어서 놓습니다</p><div class="el">${EL.slice(1).map(e => `<button type="button" data-drag="e" data-k="${e[0]}">${I(e[1])}<b>${e[2]}</b></button>`).join('')}</div></aside></div></div>`;
  if (y != null) scrollTo(0, y); const on = $('.dys .on'); if (on) on.parentElement.scrollLeft = on.offsetLeft - 120;
  wireAll(P); if (free) size(); paint(A.ROOT); $$('textarea.ed').forEach(grow); D.b.forEach((b, i) => { const el = $(`.bk[data-i="${i}"]`); if (b.k === 'mo') sums(b, el); if (b.k === 'tb') calc(b, el); if (b.k === 'im') pic(b, el); });
  verdicts(P, ok); maps(P, ok); moves(P, ok);
}
const grow = e => { e.style.height = 'auto'; e.style.height = e.scrollHeight + 2 + 'px'; };

/* 그날 판정: 장소마다 → 하루 한마디 → 대신 갈 곳 */
async function verdicts(P, ok) {
  const d = dOf(t, dy), all = []; if (!t.from) return; t.days.forEach((q, i) => { if (i) q.b.forEach(b => { if (b.k === 'p') all.push([b.id, dOf(t, i), i]); }); }); all.sort((a, b) => (b[2] === dy) - (a[2] === dy));
  const G = {}, seen = i => { const g = dayG(G[i] || []); $$(`[data-dg="${i}"]`).forEach(e => { if (e.tagName === 'EM') e.className = g === 1 ? 'g' : g === -1 ? 'x' : g === 0 ? 'h' : ''; else e.innerHTML = gw(g); }); };
  await pool(all, 5, async ([id, dt, i]) => {
    const v = await judge(id, dt), g = sg(v); if (!ok()) return; (G[i] ||= []).push(g); seen(i); changed(t, id, dt, g);
    if (i !== dy) return; const k = t.days[dy].b.findIndex(b => b.k === 'p' && b.id === id), el = $(`.bk[data-i="${k}"]`); if (!el) return; el.querySelector('.vv').innerHTML = g === 'na' ? '' : gw(g); el.querySelector('.rs').textContent = A.RS(P.get(id), v)[1].replace(/(바람|체감|비) (?=[-\d])/g, '$1\u00a0'); if (v.sp && !v.o) el.querySelector('.rs').insertAdjacentHTML('beforeend', '<small class="sz">예보가 갈립니다</small>'); const u = $(`[data-pin="${CSS.escape(id)}"]`); if (u) u.dataset.g = g;
    const S = {}; G[dy].forEach(q => { S[q] = (S[q] || 0) + 1; }); const ds = $('[data-ds]'); if (ds) ds.innerHTML = [1, 0, -1, 'shut'].filter(q => S[q]).map(q => ` · <span>${gw(q)} ${S[q]}곳</span>`).join('');
    if ((g === 0 || g === -1 || g === 'shut') && A.ahead(dt) >= 0) alt(P.get(id), dt, k, g, ok);
  });
  if (!ok() || !d) return; pool($$('[data-tv]').map(e => e), 3, async e => { const g = sg(await judge(e.dataset.tv, d)); if (ok() && g !== 'na') e.innerHTML = ` · ${gw(g)}`; });
}
/* 그 시각에 이미 좋은 때가 지난 곳은 권하지 않음 */
const fits = (s, h) => { if (!h) return true; const n = +h.slice(0, 2) + +h.slice(3) / 60, a = s.match(/(\d+)시 전까지/), b = s.match(/(\d+)시부터 (\d+)시까지/), c = s.match(/(\d+)시 이후/); return !(a && n >= +a[1] - .5) && !(b && (n < +b[1] - .5 || n >= +b[2])) && !(!b && c && n < +c[1] - .5); };
async function alt(p, d, k, g, ok) {
  if (p.lat == null) return; const X = await A.IDX(), U = new Set(t.ids), C = []; const mine = [...loose(), ...TR.bag().map(b => b.id)];
  for (const id of new Set(mine)) { const q = await place(id); if (q.lat != null && km(p, q) < 40) C.push([q, km(p, q) - 100]); }
  for (let i = 0; i < X.r.length; i++) { const r = X.r[i]; if (r[4] == null || Math.abs(r[4] - p.lat) > .25 || Math.abs(r[5] - p.lon) > .35 || U.has(r[0])) continue; const m = km(p, { lat: r[4], lon: r[5] }); if (m > .15 && m < 20) C.push([null, m - (r[6] & 4096 ? 4 : 0) - (X.a[r[3]] === X.a[X.r[p.ix]?.[3]] ? 1 : 0), i]); }
  C.sort((a, b) => a[1] - b[1]); for (const c of C.slice(0, 9)) { const q = c[0] || A.fromIdx(X, c[2]); if (shutOn(q.cx, d)) continue; const v = await judge(q.id, d); if (!ok()) return; if (v?.o || v.g !== 1 || !fits(A.RS(q, v)[1], t.days[dy].b[k]?.h) || $(`[data-swap="${CSS.escape(q.id)}"]`)) continue; const el = $(`.af[data-a="${k}"]`); if (el && !el.querySelector('.alt')) { el.insertAdjacentHTML('afterbegin', `<div class="alt"><span>대신 갈 곳</span> <a href="${link(q)}"><b>${E(A.nameOf(q))}</b></a> ${gw(1)}<small>${E(A.RS(q, v)[1])}</small><button type="button" data-swap="${E(q.id)}" data-k="${k}">바꾸기</button></div>`); if (t.free && PC()) size(); } return; }
}

/* 다음 곳까지: 걷기·차 어림, 기사님께 보여 줄 주소 */
const NATIVE = p => (String(p.n || '').match(/[぀-ヿ㐀-鿿＀-￯฀-๿Ѐ-ӿ؀-ۿ][぀-ヿ㐀-鿿฀-๿Ѐ-ӿ؀-ۿ\s·・ー々]*/g) || []).sort((a, b) => b.length - a.length)[0]?.trim() || '';
async function moves(P, ok) {
  const L = t.days[dy].b.map((b, i) => [b, i]).filter(x => x[0].k === 'p'); for (let j = 0; j < L.length; j++) {
    const [b, i] = L[j], p = P.get(b.id), nx = L[j + 1] && P.get(L[j + 1][0].id), el = $(`.af[data-a="${i}"]`), m = move(p, nx); let ad = ''; if (nx && nx.cc && nx.cc !== 'KR') { const q = await placePrac(nx.zid, nx.id).catch(() => null); ad = q?.ad || NATIVE(nx) ? 1 : ''; } if (!ok()) return;
    if (m && el && !(t.free && PC())) el.insertAdjacentHTML('beforeend', `<p class="mv">${I(m.w ? 'person-simple-walk' : 'car')}<span>${m.w ? `걸어서 약 ${m.m}분` : `차로 약 ${durT(m.m)}`}</span>${ad ? `<button type="button" class="lk" data-taxi="${E(nx.id)}">기사님께 보여 줄 주소</button>` : ''}</p>`);
  }
}
async function taxi(id) { const p = await place(id), q = await placePrac(p.zid, id).catch(() => null), nm = NATIVE(p), ad = String(q?.ad || '').replace(/\([^()]*[가-힣][^()]*\)/g, '').trim(), o = A.sheet('기사님께 보여 주세요', `<div class="tx9" data-noi18n>${nm ? `<b>${E(nm)}</b>` : ''}${ad ? `<p>${E(ad)}</p>` : ''}</div><p class="sub">${E(A.nameOf(p))}</p>${ad ? '' : '<p class="sub sm">정확한 주소는 아직 확인 중이라 현지 이름만 보여 드립니다</p>'}`); o.classList.add('tpo'); }

/* 지도: 그날 갈 곳을 순서대로. 준비 칸에서는 여행 전체 */
async function maps(P, ok) {
  const box = $$('.k-dm .mp'); if (!box.length) return; const ids = dy ? t.days[dy].b.filter(b => b.k === 'p').map(b => b.id) : t.days.flatMap(d => d.b.filter(b => b.k === 'p').map(b => b.id)), L = ids.map(id => P.get(id)).filter(p => p?.lat != null); box.forEach(e => e.closest('.bk').classList.toggle('no', !L.length)); if (!L.length) return;
  try { await A.lib(); } catch { return; } if (!ok()) return;
  for (const e of box) {
    const M = new maplibregl.Map({ container: e, style: `https://tiles.openfreemap.org/styles/${A.isDark() ? 'dark' : 'positron'}`, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, cooperativeGestures: true, fadeDuration: 0, locale: { 'CooperativeGesturesHandler.MobileHelpText': TX('지도는 두 손가락으로 움직입니다'), 'CooperativeGesturesHandler.WindowsHelpText': TX('Ctrl을 누른 채 굴리면 커집니다'), 'CooperativeGesturesHandler.MacHelpText': TX('⌘를 누른 채 굴리면 커집니다') } }); MAPS.push(M);
    const pw = Math.min(e.clientWidth * .28, Math.max(56, ...L.map(p => A.nameOf(p).length * (/[가-힣ぁ-ん一-龥]/.test(A.nameOf(p)) ? 6.5 : 4) + 26))), b = new maplibregl.LngLatBounds(); L.forEach(p => b.extend([p.lon, p.lat])); M.fitBounds(b, { padding: { top: 62, bottom: 28, left: pw, right: pw }, duration: 0, maxZoom: 14 });
    M.on('load', () => { try { for (const l of M.getStyle().layers) { if (l.type !== 'symbol') continue; if (!/place|city|town|suburb/.test(l.id)) M.setLayoutProperty(l.id, 'visibility', 'none'); else M.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', `name:${{ zh: 'zh-Hans' }[window.__lang] || window.__lang || 'ko'}`], ['get', 'name:en'], ['get', 'name']]); }
      if (!A.isDark()) for (const l of M.getStyle().layers) if (l.type === 'fill' && /water/.test(l.id)) M.setPaintProperty(l.id, 'fill-color', '#cfdde6');
      e.querySelector('.maplibregl-compact-show')?.classList.replace('maplibregl-compact-show', 'x');
      if (dy && L.length > 1) { M.addSource('r', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: L.map(p => [p.lon, p.lat]) } } }); M.addLayer({ id: 'r', type: 'line', source: 'r', paint: { 'line-color': A.isDark() ? '#fff' : '#17181a', 'line-width': 2, 'line-dasharray': [1.4, 1.6] } }); } } catch { /* */ } fit(); let n = 0; const PL = M.getStyle().layers.filter(l => l.type === 'symbol' && /place|city|town|suburb/.test(l.id)).map(l => l.id), see = () => { if (n++ > 4 || M.getZoom() <= 10 || M.queryRenderedFeatures({ layers: PL }).some(f => { if (f.geometry.type !== 'Point' || !/city|town|village|suburb|quarter|borough/.test(f.properties.class || '')) return false; const q = M.project(f.geometry.coordinates), W = e.clientWidth, H = e.clientHeight; return q.x > W * .14 && q.x < W * .8 && q.y > H * .1 && q.y < H * .9 && L.every(p => { const k = M.project([p.lon, p.lat]); return Math.abs(k.x - q.x) > 70 || q.y - k.y > 16 || k.y - q.y > 62; }); })) return; M.jumpTo({ zoom: M.getZoom() - 1 }); M.once('idle', see); }; M.once('idle', see); });   // 산속처럼 마을 이름이 하나도 안 보이면 보일 때까지 조금씩 넓힘(12-24)
    const ST = stack(), K = L.map((p, i) => { const k = document.createElement('div'); k.className = 'kp'; k.innerHTML = `<b>${dy ? `<i>${i + 1}</i>` : ''}<u data-pin="${E(p.id)}" data-g="${sg(V.get(vk(p.id, dOf(t, dy)))) ?? ''}">${E(A.nameOf(p))}</u></b><s></s>`; k.onclick = () => { const at = z => { const q = M.project([z.lon, z.lat]); return { id: z.id, x: q.x, y: q.y }; }, me = at(p), o = ST.tap(me, [me, ...nearPts(L.filter(z => z !== p).map(at), me, 14)]), p2 = L.find(z => z.id === o.id); K.forEach((e2, j) => e2.classList.toggle('on', L[j] === p2)); fit(); const q = $(`.bk a[href="${link(p2)}"]`); q?.scrollIntoView({ block: 'center', behavior: A.calm() ? 'auto' : 'smooth' }); }; new maplibregl.Marker({ element: k, anchor: 'bottom', offset: [0, 6] }).setLngLat([p.lon, p.lat]).addTo(M); return k; });
    const fit = () => { const O = []; K.forEach(k => { k.classList.remove('mi'); }); for (const k of K) { const r = k.querySelector('b').getBoundingClientRect(); if (O.some(q => r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top)) k.classList.add('mi'); O.push(k.querySelector('b').getBoundingClientRect()); } }; M.on('moveend', fit); setTimeout(fit, 60);
  }
}

/* ---------- 돈·표·사진 ---------- */
async function sums(b, el) {
  await rates(); const o = el?.querySelector('.sm1'); if (!o) return; let s = 0, miss = 0; b.rows.forEach(r => { if (!String(r.a).trim()) return; const v = conv(num(r.a), r.c, HOMEC(), b.rt); v == null ? miss++ : (s += v); }); const C = [...new Set(b.rows.map(r => r.c))].filter(c => c !== HOMEC()), one = c => (['JPY', 'VND', 'IDR', 'KRW', 'KHR', 'LAK', 'HUF', 'ISK', 'MNT'].includes(c) ? (c === 'JPY' ? 100 : 1000) : 1);
  o.hidden = !PC() && !b.rows.some(r => String(r.a || '').trim()); o.innerHTML = `<div class="tot"><span>합계</span><b>${money(s)}</b></div><div class="tot"><span><select data-n aria-label="사람 수">${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}"${i + 1 === b.n ? ' selected' : ''}>${i + 1}명</option>`).join('')}</select>으로 나누면</span><b>${money(s / (b.n || 1))}</b></div>${C.map(c => { const v = conv(one(c), c, HOMEC(), b.rt); return v == null ? '' : `<p class="fx"><span data-noi18n>${one(c)}${cn(c)}</span> = <input class="ed" data-rt="${c}" inputmode="decimal" value="${v >= 100 ? Math.round(v * 10) / 10 : Math.round(v * 1000) / 1000}" aria-label="환율"> <span data-noi18n>${cn(HOMEC())}</span></p>`; }).join('')}${C.length && FX ? `<p class="fx0"><span>${A.dTxt(FX.d)} 환율입니다. 숫자를 눌러 고칠 수 있습니다.</span> <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener" data-noi18n>Rates By Exchange Rate API</a></p>` : C.length ? '<p class="fx0">환율을 받지 못했습니다. 인터넷 연결을 확인해 주세요.</p>' : ''}${miss ? '<p class="fx0">환율이 없는 통화는 합계에서 뺐습니다.</p>' : ''}`;
  o.querySelector('[data-n]').onchange = e => { b.n = +e.target.value; save(); sums(b, el); }; o.querySelectorAll('[data-rt]').forEach(i => { i.onchange = () => { const v = num(i.value), c = i.dataset.rt; b.rt ||= {}; if (v > 0) b.rt[c] = v / one(c); else delete b.rt[c]; save(); sums(b, el); }; }); if (t.free && PC()) size();
}
async function calc(b, el) { if (b.c.some(r => r.some(v => /환율|FX/i.test(v) && v[0] === '='))) await rates(); let er = ''; el?.querySelectorAll('td input').forEach(i => { const y = +i.dataset.y, x = +i.dataset.x, raw = b.c[y][x]; if (document.activeElement === i) return; const q = evalCell(b.c, y, x, (v, c) => conv(v, c)); i.value = q.e ? raw : show(q.v); const f = raw?.[0] === '='; i.classList.toggle('er', !!q.e); i.classList.toggle('rt', f ? typeof q.v === 'number' : /^[\s₩$¥€-]*[\d,.]+\D{0,4}$/.test(raw || '')); if (q.e) er ||= `${colName(x)}${y + 1}: ${TX(q.e)}`; }); const p = el?.querySelector('.te'); if (p) { p.hidden = !er; p.textContent = er; } }
const IDB = () => new Promise((ok, no) => { const r = indexedDB.open('gonogo-trip', 1); r.onupgradeneeded = () => r.result.createObjectStore('ph'); r.onsuccess = () => ok(r.result); r.onerror = no; });
const idb = async (m, ...a) => { const d = await IDB(); return new Promise((ok, no) => { const q = d.transaction('ph', m === 'get' ? 'readonly' : 'readwrite').objectStore('ph')[m](...a); q.onsuccess = () => ok(q.result); q.onerror = no; }); };
async function pic(b, el) { if (!b.key) return; try { const f = await idb('get', b.key), l = el?.querySelector('.ph0'); if (!l) return; if (!f) { l.querySelector('span').textContent = '이 기기에는 없는 사진입니다'; return; } const i = new Image(); i.alt = b.t || ''; i.src = URL.createObjectURL(f); await i.decode(); l.classList.add('has'); l.querySelectorAll('i,span,img').forEach(q => q.remove()); l.prepend(i); if (t.free && PC()) size(); } catch { /* */ } }
async function putPic(b, file, el) { try { const m = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(m.width, m.height)), c = document.createElement('canvas'); c.width = m.width * k; c.height = m.height * k; c.getContext('2d').drawImage(m, 0, 0, c.width, c.height); const f = await new Promise(r => c.toBlob(r, 'image/jpeg', .84)); b.key = 'p' + Date.now().toString(36); await idb('put', f, b.key); save(); pic(b, el); } catch { A.say('이 사진은 넣을 수 없습니다. 다른 사진으로 해 보세요'); } }

/* ---------- 누르기·적기 ---------- */
const go = i => { dy = i; history.replaceState(history.state, '', `#/trips/${t.id}${i ? `/${i}` : ''}`); draw(PC() ? 0 : Math.min(scrollY, 0)); };
async function insert(b, i, d = dy) { const D = t.days[d]; if (b.k === 'p') { if (!t.ids.includes(b.id)) t.ids.push(b.id); TR.outBag(b.id); for (const q of t.days) q.b = q.b.filter(x => !(x.k === 'p' && x.id === b.id)); } D.b.splice(clamp(i ?? D.b.length, 0, D.b.length), 0, b); await clock(D); save(); await draw(scrollY); if (b.k !== 'p' && d === dy) { const el = $(`.bk[data-i="${t.days[dy].b.indexOf(b)}"]`); el?.scrollIntoView({ block: 'nearest' }); el?.querySelector('.in>textarea,.in>.big')?.focus(); } }
function wireAll(P) {
  const D = t.days[dy], R = A.ROOT.firstElementChild, blk = e => D.b[+e.target.closest('.bk')?.dataset.i];
  R.addEventListener('click', async e => {
    const q = e.target.closest('button,[data-id]'); if (!q) return; const d = q.dataset, el = q.closest('.bk'), b = el && D.b[+el.dataset.i];
    if (d.dy != null) return go(+d.dy); if ('share' in d) return share(); if ('more' in d) return more(); if ('date' in d) return editSheet(t); if (d.taxi) return taxi(d.taxi); if ('add' in d) return adder(null, P); if (d.put) { if (d.put === 'p') return adder(null, P, 1); const n = k2(d.put); await insert(n); $(`.bk[data-i="${t.days[dy].b.indexOf(n)}"]`)?.scrollIntoView({ block: 'center', behavior: A.calm() ? 'auto' : 'smooth' }); if (MBL[d.put]) rowSheet(n, d.put === 'fl' ? 0 : null); return; }
    if ('auto' in d) { q.disabled = true; q.textContent = TX('판정을 보고 있습니다'); keep(); const n = await auto(); for (const x of t.days) await clock(x); if (!dy) dy = Math.max(1, t.days.findIndex(x => x.b.some(z => z.k === 'p'))); const l = loose().length; return undo(l ? `${n}곳을 담았습니다. ${l}곳은 날짜가 모자랍니다` : putMsg(n)); }
    if (d.swap) { keep(); const o = D.b[+d.k]; t.ids = t.ids.filter(x => x !== o.id); TR.toBag({ id: o.id, name: (await place(o.id)).n }); if (!t.ids.includes(d.swap)) t.ids.push(d.swap); D.b[+d.k] = { k: 'p', id: d.swap, h: o.h, fx: o.fx, x: o.x, y: o.y, w: o.w }; await clock(D); return undo('바꿨습니다. 먼저 있던 곳은 배낭에 있습니다'); }
    if (!b) return; if ('tm1' in d) return timeSheet(b, D);
    if (d.ck != null) { b.it[+d.ck][1] = b.it[+d.ck][1] ? 0 : 1; save(); const w = q.parentElement; w.classList.toggle('k', !!b.it[+d.ck][1]); q.innerHTML = I(b.it[+d.ck][1] ? 'check-square' : 'square'); q.setAttribute('aria-checked', !!b.it[+d.ck][1]); return; }
    if ('ckadd' in d) { b.it.push(['', 0]); save(); return redo(b, el, `[data-it="${b.it.length - 1}"]`); } if (d.ed != null) return rowSheet(b, +d.ed); if ('radd' in d && !PC()) return rowSheet(b, null); if ('radd' in d) { b.rows.push({ ...b.rows.at(-1), n: '', a: '', h: '' }); save(); return redo(b, el, `[data-r="${b.rows.length - 1}"][data-c="n"]`); }
    if (d.rx != null) { b.rows.splice(+d.rx, 1); if (!b.rows.length) b.rows.push(NEW()[b.k].rows[0]); save(); return redo(b, el); }
    if ('tr' in d) b.c.push(b.c[0].map(() => '')); else if ('tc' in d) b.c.forEach(r => r.push('')); else if ('tm' in d) { if (b.c.length > 1) b.c.pop(); } else if ('tn' in d) { if (b.c[0].length > 1) b.c.forEach(r => r.pop()); } else if ('fn' in d) return fnSheet(b, el); else return; save(); redo(b, el);
  });
  R.addEventListener('input', e => {
    const i = e.target, d = i.dataset; if ('dt' in d) { D.t = i.value; return later(); } const b = blk(e); if (!b) return; if (i.tagName === 'TEXTAREA') { grow(i); if (t.free && PC()) size(); }
    if (d.f) b[d.f] = i.value; else if (d.it != null) b.it[+d.it][0] = i.value; else if (d.c) { b.rows[+d.r][d.c] = i.value; if (b.k === 'mo') sums(b, i.closest('.bk')); } else if (d.y != null) b.c[+d.y][+d.x] = i.value; else return; later();
  });
  R.addEventListener('focusin', e => { const d = e.target.dataset, b = blk(e); if (b?.k === 'tb' && d.y != null) { e.target.value = b.c[+d.y][+d.x] || ''; e.target.classList.remove('rt', 'er'); R.__cell = [b, +d.y, +d.x]; } });
  R.addEventListener('focusout', e => { const b = blk(e); if (b?.k === 'tb') setTimeout(() => calc(b, $(`.bk[data-i="${D.b.indexOf(b)}"]`)), 0); });
  R.addEventListener('keydown', e => { const d = e.target.dataset, b = blk(e); if (e.key !== 'Enter' || e.isComposing) return; if (b?.k === 'tb' && d.y != null) { e.preventDefault(); (R.querySelector(`.bk[data-i="${D.b.indexOf(b)}"] [data-y="${+d.y + 1}"][data-x="${d.x}"]`) || e.target).focus(); if (+d.y === b.c.length - 1) e.target.blur(); } else if (d.it != null) { e.preventDefault(); b.it.splice(+d.it + 1, 0, ['', 0]); save(); redo(b, e.target.closest('.bk'), `[data-it="${+d.it + 1}"]`); } });
  R.addEventListener('change', e => { const b = blk(e), i = e.target; if (b?.k === 'im' && i.files?.[0]) putPic(b, i.files[0], i.closest('.bk')); });
  R.addEventListener('pointerdown', drag); $$('[data-drag="p"]').forEach(e => { e.onkeydown = q => { if (q.key === 'Enter') insert({ k: 'p', id: e.dataset.id }); }; });
}
const redo = (b, el, foc) => { const n = document.createElement('div'); n.innerHTML = blk(b); const h = el.querySelector('.in'), ti = h.querySelector('.ti'); h.replaceChildren(...(ti ? [ti] : []), ...n.childNodes); if (b.k === 'mo') sums(b, el); if (b.k === 'tb') calc(b, el); if (t.free && PC()) size(); if (foc) h.querySelector(foc)?.focus(); };

/* 끌어서 옮기기: 줄 손잡이(b), 배낭·날짜 안 정한 곳(p), 넣을 수 있는 것(e). 폰에서는 손잡이만 */
function drag(e) {
  const rz = e.target.closest('.rz'), h = rz || e.target.closest('[data-drag]'); if (!h || e.button) return; const el = h.closest('.bk'), D = t.days[dy], b0 = el && D.b[+el.dataset.i], free = !!t.free && PC(), k = rz ? 'z' : h.dataset.drag, x0 = e.clientX, y0 = e.clientY, y1 = scrollY; let on = false, gh = null, to = null, line = null, r0 = null, tick = 0; e.preventDefault(); h.setPointerCapture?.(e.pointerId);
  const box = $('.cv'), stop = () => { cancelAnimationFrame(tick); h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', cc); gh?.remove(); line?.remove(); el?.classList.remove('dg'); $$('.dov').forEach(q => q.classList.remove('dov')); document.body.classList.remove('tp-dg'); };
  const mv = q => {
    const dx = q.clientX - x0, dv = q.clientY - y0; if (!on) { if (Math.hypot(dx, dv) < 6) return; on = true; document.body.classList.add('tp-dg'); r0 = (el || h).getBoundingClientRect(); if (!(free && el)) { gh = (el || h).cloneNode(true); gh.className += ' tgh'; gh.style.cssText = `left:${r0.left}px;top:${r0.top}px;width:${Math.min(r0.width, 420)}px`; const w = document.createElement('div'); w.className = `nh tp tgw${A.isDark() ? ' dk' : ''}`; w.append(gh); document.body.append(w); gh = w; line = document.createElement('div'); line.className = 'tln'; } el?.classList.add('dg'); }
    if (free && el) { const s = scrollY - y1; if (k === 'z') { b0.w = clamp(Math.round(((b0.w0 ??= b0.w || W0(b0)) + dx) / 10) * 10, 180, 1200); el.style.width = b0.w + 'px'; } else { b0.x0 ??= b0.x || 0; b0.y0 ??= b0.y || 0; b0.x = clamp(Math.round((b0.x0 + dx) / 10) * 10, 0, Math.max(0, box.clientWidth - el.offsetWidth)); b0.y = Math.max(0, Math.round((b0.y0 + dv + s) / 10) * 10); el.style.left = b0.x + 'px'; el.style.top = b0.y + 'px'; } }
    if (gh) gh.style.transform = `translate(${dx}px,${dv}px)`; const T = document.elementsFromPoint(q.clientX, q.clientY).find(z => z.dataset?.dy != null); $$('.dov').forEach(z => z.classList.remove('dov')); to = null;
    if (T && k !== 'e' && k !== 'z' && (!el || +T.dataset.dy !== dy)) { T.classList.add('dov'); to = { d: +T.dataset.dy }; line?.remove(); return; } if (k === 'z' || (free && el)) return;
    const c = box.getBoundingClientRect(); if (q.clientX < c.left - 40 || q.clientX > c.right + 40) { line.remove(); return; } if (free) { to = { x: clamp(Math.round((q.clientX - c.left - 20) / 10) * 10, 0, Math.max(0, c.width - W0(el ? b0 : { k }))), y: Math.max(0, Math.round((q.clientY - c.top - 20) / 10) * 10) }; return; }
    const B = $$('.cv>.bk').filter(z => z !== el), n = B.find(z => { const r = z.getBoundingClientRect(); return q.clientY < r.top + r.height / 2; }); to = { i: n ? +n.dataset.i : D.b.length }; n ? n.before(line) : box.append(line);
  };
  const edge = () => { if (on && gh) { const y = gh.firstElementChild.getBoundingClientRect().top; if (y < 90) scrollBy(0, -9); else if (y > innerHeight - 130) scrollBy(0, 9); } tick = requestAnimationFrame(edge); }; tick = requestAnimationFrame(edge);
  const cc = () => { stop(); }, up = async () => {
    const was = on, T = to; stop(); if (el) { delete b0.x0; delete b0.y0; delete b0.w0; }
    if (!was) { if (k === 'b') return menu(b0, D); if (k === 'e') return insert(k2(h.dataset.k)); if (k === 'p') return insert({ k: 'p', id: h.dataset.id }, null, dy || 1); return; }
    if (free && el && !T) { save(); size(); if (b0.k === 'dm') MAPS.forEach(m => m.resize()); return; } if (!T) return; const nb = el ? b0 : k === 'p' ? { k: 'p', id: h.dataset.id } : k2(h.dataset.k); if (T.x != null) Object.assign(nb, { x: T.x, y: T.y });
    if (T.d != null) { if (el) { D.b.splice(D.b.indexOf(b0), 1); delete b0.fx; delete b0.y; await clock(D); await insert(b0, null, T.d); } else await insert(nb, null, T.d || 1); A.say(`${dayName(T.d)}로 옮겼습니다`); return; }
    if (el) { const o = D.b.indexOf(b0); D.b.splice(o, 1); D.b.splice(T.i > o ? T.i - 1 : T.i, 0, b0); await clock(D); save(); draw(scrollY); } else if (k === 'p' && !dy) { await insert(nb, null, 1); A.say('1일째에 넣었습니다'); } else insert(nb, T.i);
  };
  h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', cc);
}
const k2 = k => ({ k, ...NEW()[k] });
/* 자유 배치: 자리가 없는 조각에 자리를 주고, 바닥 높이를 맞춤 */
function lay(D) { const w = Math.max(600, innerWidth - 620), two = w > 1000; let y = [0, 0]; D.b.forEach(b => { if (b.y != null) y = y.map(v => Math.max(v, b.y + (b.hh || 200) + 20)); }); D.b.forEach(b => { b.w ||= Math.min(W0(b), w - 20); if (b.y != null) return; const c = two && b.k !== 'dm' && y[1] < y[0] ? 1 : 0; b.x = c ? 600 : 0; b.y = y[c]; y[c] += { p: 130, dm: 290, mo: 330, tb: 280, fl: 200, ck: 260, im: 260, t: 130, h: 60, hr: 40 }[b.k] + 20; }); }
function size() { const c = $('.cv'); if (!c) return; let m = 420; $$('.cv>.bk').forEach(e => { m = Math.max(m, e.offsetTop + e.offsetHeight); }); c.style.height = m + 160 + 'px'; $$('.cv>.af').forEach(a => { const p = a.previousElementSibling; a.style.cssText = `left:${p.offsetLeft}px;top:${p.offsetTop + p.offsetHeight}px;width:${p.offsetWidth}px`; }); }

/* ---------- 판 ---------- */
const opts = (ti, L, sub = '') => { const o = A.sheet(ti, `${sub ? `<p class="sub">${sub}</p>` : ''}<div class="mn">${L.filter(Boolean).map((x, i) => `<button type="button" data-o="${i}"${x[3] ? ' class="rd"' : ''}>${I(x[0])}<span>${x[1]}</span></button>`).join('')}</div>`), F = L.filter(Boolean); o.classList.add('tpo'); o.addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (b) { o.remove(); F[+b.dataset.o][2](); } }); return o; };
async function menu(b, D) {
  const i = D.b.indexOf(b), p = b.k === 'p' && await place(b.id), sw = j => async () => { D.b.splice(i, 1); D.b.splice(j, 0, b); await clock(D); save(); draw(scrollY); };
  opts(p ? E(A.nameOf(p)) : (EL.find(e => e[0] === b.k) || [, , '조각'])[2], [p && ['clock', '시간 정하기', () => timeSheet(b, D)], !t.free && i > 0 && ['arrow-up', '위로', sw(i - 1)], !t.free && i < D.b.length - 1 && ['arrow-down', '아래로', sw(i + 1)], t.days.length > 2 && ['calendar-blank', '다른 날로 옮기기', () => opts('어느 날로 옮길까요?', t.days.map((_, j) => (j === dy || (!j && p) ? null : ['calendar-blank', `${dayName(j)}${dOf(t, j) ? ` · ${A.dTxt(dOf(t, j))} ${A.wd(dOf(t, j))}` : ''}`, async () => { D.b.splice(D.b.indexOf(b), 1); delete b.fx; delete b.y; await clock(D); await insert(b, null, j); A.say(`${dayName(j)}로 옮겼습니다`); }])))],
    !t.free && ['plus', '이 아래에 넣기', async () => adder(i + 1, null)], p && ['suitcase-rolling', '날짜에서 빼기', async () => { keep(); D.b.splice(i, 1); await clock(D); undo('날짜에서 뺐습니다'); }], ['trash', p ? '여행에서 빼기' : '지우기', async () => { keep(); D.b.splice(i, 1); if (p) t.ids = t.ids.filter(x => x !== b.id); await clock(D); undo(p ? '여행에서 뺐습니다' : '지웠습니다'); }, 1]]);
}
/* 폰: 한 줄 고치기 */
function rowSheet(b, i) {
  const nu = i == null, r = nu ? { ...NEW()[b.k].rows[0], c: b.k === 'mo' ? b.rows.at(-1)?.c || NEW().mo.rows[0].c : '예약' } : b.rows[i], C = [...new Set([r.c, HOMEC(), ...b.rows.map(q => q.c), 'USD', 'EUR', 'JPY', 'CNY', 'TWD', 'THB', 'VND', 'HKD', 'IDR', 'PHP', 'SGD', 'MYR', 'GBP', 'AUD'])], opt = (L, f) => L.map(o => `<option value="${o}"${r.c === o ? ' selected' : ''}>${f(o)}</option>`).join(''), full = r.n || r.a || r.h;
  const o = A.sheet(b.k === 'mo' ? '쓴 돈 적기' : TL.fl, `<form class="tpf">${b.k === 'mo' ? `<label>쓴 곳<input name="n" maxlength="60" autocomplete="off" placeholder="예: 저녁 식사" value="${E(r.n || '')}"></label><div class="r2"><label>금액<input name="a" inputmode="decimal" autocomplete="off" placeholder="0" value="${E(r.a ?? '')}"></label><label>통화<select name="c" data-noi18n>${opt(C, cn)}</select></label></div>` : `<label>종류<select name="c">${opt(Object.keys(KI), x => x)}</select></label><label>이름<input name="n" maxlength="80" autocomplete="off" placeholder="예: 항공편이나 호텔 이름" value="${E(r.n || '')}"></label><label>시간<input name="h" maxlength="40" autocomplete="off" placeholder="예: 28일 오전 10시 30분" value="${E(r.h || '')}"></label><label>주소나 예약 번호<input name="a" maxlength="200" autocomplete="off" value="${E(r.a || '')}"></label>`}<button class="bt">저장</button>${nu || !full ? '' : '<button type="button" class="lk" data-del>지우기</button>'}</form>`), f = o.querySelector('form'); o.classList.add('tpo');
  const end = () => { o.remove(); save(); const el = $(`.bk[data-i="${t.days[dy].b.indexOf(b)}"]`); el ? redo(b, el) : draw(scrollY); };
  f.onsubmit = e => { e.preventDefault(); const v = Object.fromEntries(new FormData(f)); for (const k in v) v[k] = v[k].trim(); if (nu && !v.n && !v.a && !v.h) return o.remove(); if (nu) { if (b.k === 'mo' && b.rows.length === 1 && !b.rows[0].n && !b.rows[0].a) b.rows = []; b.rows.push({ ...r, ...v }); } else Object.assign(r, v); end(); };
  f.querySelector('[data-del]')?.addEventListener('click', () => { b.rows.splice(i, 1); if (!b.rows.length) b.rows.push(NEW()[b.k].rows[0]); end(); });
}
function timeSheet(b, D) { const o = A.sheet('시간 정하기', `<form class="tpf"><div class="r2"><label>시작<input type="time" name="h" value="${b.h || '10:00'}" required></label><label>머무는 시간<select name="d">${[...new Set([30, 45, 60, 90, 120, 150, 180, 240, 300, 360, 480, b.d || 60])].sort((x, y) => x - y).map(m => `<option value="${m}"${m === b.d ? ' selected' : ''}>${durT(m)}</option>`).join('')}</select></label></div><p class="sub sm">뒤에 갈 곳의 시간도 따라서 바뀝니다</p><button class="bt">저장</button>${b.fx ? '<button type="button" class="lk" data-au>자동으로 되돌리기</button>' : ''}</form>`), f = o.querySelector('form'), end = async () => { o.remove(); await clock(D); save(); draw(scrollY); }; o.classList.add('tpo'); f.onsubmit = e => { e.preventDefault(); if (f.h.value !== b.h) b.fx = 1; b.h = f.h.value; b.d = +f.d.value; end(); }; f.querySelector('[data-au]')?.addEventListener('click', () => { delete b.fx; end(); }); }
async function adder(i, P, only) {
  const o = A.sheet('여기에 넣기', `<div class="el big">${EL.map(e => `<button type="button" data-k="${e[0]}">${I(e[1])}<span><b>${e[2]}</b><small>${e[3]}</small></span></button>`).join('')}</div>`); o.classList.add('tpo');
  o.addEventListener('click', async e => { const b = e.target.closest('[data-k]'); if (!b) return; if (b.dataset.k !== 'p') { o.remove(); return insert(k2(b.dataset.k), i); }
    const L = loose(), B = TR.bag().map(x => x.id).filter(x => !t.ids.includes(x)), K = (LS.get('ac:favs') || []).map(x => x.id).filter(x => !t.ids.includes(x) && !B.includes(x)), sec = async (n, l) => (l.length ? `<h3>${n}</h3>${(await Promise.all(l.map(async id => { const p = await place(id); return `<button type="button" class="ro" data-id="${E(id)}"><span class="t" data-ph="${E(id)}" data-w="250"></span><span><b>${E(A.nameOf(p))}</b><small>${E(p.zn || '')}</small></span>${I('plus')}</button>`; }))).join('')}` : ''), h = await sec('날짜를 안 정한 곳', L) + await sec('배낭', B) + await sec('좋아요', K);
    o.querySelector('h2').textContent = TX('장소 넣기'); o.querySelector('.sheet').scrollTop = 0; o.querySelector('.el').outerHTML = `<div class="rol pls">${h || '<p class="sub">담아 둔 곳이 없습니다. 장소 화면에서 배낭을 누르면 여기에 나옵니다</p><a class="bt" href="#/find">장소 찾기</a>'}</div>`; paint(o); o.querySelector('a.bt')?.addEventListener('click', () => o.remove()); o.querySelector('.pls').onclick = q => { const r = q.target.closest('[data-id]'); if (r) { o.remove(); insert({ k: 'p', id: r.dataset.id }, i, dy || 1); if (!dy) A.say('1일째에 넣었습니다'); } }; });
  if (only) o.querySelector('[data-k="p"]').click();
}
const enFn = f => ({ 합계: 'SUM', 평균: 'AVERAGE', 환율: 'FX', 최대: 'MAX', 반올림: 'ROUND', 만약: 'IF', 개수: 'COUNT' })[f.match(/[가-힣]+/)?.[0]] ? f.replace(/^=([가-힣]+)/, (_, k) => '=' + ({ 합계: 'SUM', 평균: 'AVERAGE', 환율: 'FX', 최대: 'MAX', 반올림: 'ROUND', 만약: 'IF', 개수: 'COUNT' })[k]).replace('비쌈', 'High').replace('적당', 'OK') : f;
function fnSheet(b, el) { const F = [['=합계(B2:B5)', '여러 칸을 더합니다'], ['=평균(B2:B5)', '여러 칸의 평균입니다'], ['=환율(B2,"USD")', '다른 나라 돈을 내 돈으로 바꿉니다'], ['=B2/2', '칸끼리 더하고 빼고 곱하고 나눕니다'], ['=최대(B2:B5)', '가장 큰 값입니다. 최소도 됩니다'], ['=반올림(B2,0)', '소수점을 정리합니다'], ['=만약(B2>50000,"비쌈","적당")', '조건에 따라 다르게 적습니다'], ['=개수(B2:B5)', '숫자가 적힌 칸을 셉니다']].map(([f, d]) => [(window.__lang || 'ko') === 'ko' ? f : enFn(f), d]), cell = A.ROOT.firstElementChild.__cell, at = cell && cell[0] === b ? cell : [b, b.c.length - 1, Math.min(1, b.c[0].length - 1)], o = A.sheet('함수', `<p class="sub">누르면 <b data-noi18n>${colName(at[2])}${at[1] + 1}</b> 칸에 들어갑니다. 넣은 뒤 칸 이름만 고치면 됩니다.</p><div class="fnl">${F.map((f, i) => `<button type="button" data-o="${i}"><b data-noi18n>${E(f[0])}</b><small>${f[1]}</small></button>`).join('')}</div>`); o.classList.add('tpo'); o.addEventListener('click', e => { const q = e.target.closest('[data-o]'); if (!q) return; o.remove(); b.c[at[1]][at[2]] = F[+q.dataset.o][0]; save(); redo(b, el, `[data-y="${at[1]}"][data-x="${at[2]}"]`); }); }
function more() {
  opts('더 보기', [['pencil-simple', '이름과 날짜 고치기', () => editSheet(t)], ['calendar-blank', '날짜에 다시 나눠 담기', async () => { keep(); t.days.forEach((d, i) => { if (i) d.b = d.b.filter(b => b.k !== 'p' || b.fx); }); A.say('판정을 보고 있습니다'); await auto(); for (const d of t.days) await clock(d); undo('다시 나눠 담았습니다'); }], [t.free ? 'list-checks' : 'arrows-out-cardinal', t.free ? '틀에 맞춰 보기' : '자유 배치로 바꾸기', () => { t.free = t.free ? 0 : 1; save(); draw(0); if (t.free && !PC()) A.say('PC에서 열면 원하는 자리에 놓을 수 있습니다'); }], !t.from && ['plus', '하루 더하기', async () => { t.nd = nDays(t) + 1; await shape(); save(); go(t.days.length - 1); }], !t.from && t.days.length > 2 && ['minus', '하루 빼기', async () => { keep(); t.nd = nDays(t) - 1; await shape(); dy = Math.min(dy, t.days.length - 1); undo('마지막 날을 뺐습니다'); }], ['share-network', '보내기', share], ['trash', '여행 지우기', () => opts('여행을 지울까요?', [['trash', '지우기', () => { TR.removeTrip(t.id); location.hash = '#/trips'; }, 1], ['arrow-left', '그대로 두기', () => {}]], '계획과 적은 글이 모두 지워지고 되돌릴 수 없습니다'), 1]]);
}

/* ---------- 보내기: 로그인 없이 주소 하나에 계획을 담음(사진은 빠짐) ---------- */
const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), gz = async (u, C) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new C('deflate-raw'))).arrayBuffer());
async function share() {
  const x = { v: 1, n: t.name, f: t.from, t: t.to, i: t.ids, d: t.days.map(d => ({ t: d.t || undefined, b: d.b.filter(b => b.k !== 'im').map(({ key, hh, ...b }) => b) })), ...(t.free ? { r: 1 } : {}), ...(t.nd ? { nd: t.nd } : {}) }, u = `${location.origin}${(location.pathname.match(/^\/(en|ja|zh|es)(?=\/|$)/) || [''])[0]}/#/trips/in/${b64(await gz(new TextEncoder().encode(JSON.stringify(x)), CompressionStream))}`, qr = u.length < 2200;
  const o = A.sheet('보내기', `<p class="sub">주소를 받은 사람은 로그인 없이 계획을 봅니다. 적은 글과 돈 계산도 함께 가고 사진은 빠집니다.</p>${qr ? '<div class="qr"></div><p class="sub sm ct">휴대폰 카메라로 찍으면 열립니다</p>' : ''}<div class="r2"><button class="bt l" data-cp>${''}주소 복사</button>${navigator.share ? '<button class="bt" data-sh>보내기</button>' : ''}</div>`); o.classList.add('tpo'); if (qr) drawQr(o.querySelector('.qr'), u);
  o.querySelector('[data-cp]').onclick = async e => { try { await navigator.clipboard.writeText(u); e.target.textContent = TX('복사했습니다'); } catch { prompt(TX('주소를 복사해 주세요'), u); } }; o.querySelector('[data-sh]')?.addEventListener('click', () => navigator.share({ title: t.name, url: u }).catch(() => {}));
}
const S0 = (s, n = 200) => String(s ?? '').slice(0, n), N0 = v => (Number.isFinite(+v) ? +v : undefined), KS = ['p', 'dm', 'h', 't', 'tb', 'ck', 'mo', 'fl', 'hr'], CC = c => (/^[A-Z]{3}$/.test(c) ? c : 'KRW');
/* 남이 보낸 주소라 모양을 하나씩 확인해서 받음 */
const cleanB = b => { if (!KS.includes(b?.k)) return null; const o = { k: b.k }; for (const k of ['x', 'y', 'w', 'd']) if (b[k] != null) o[k] = N0(b[k]); if (b.ti) o.ti = S0(b.ti, 60); if (b.k === 'p') { if (!/^[\w:.-]{2,40}$/.test(b.id)) return null; o.id = b.id; if (/^\d\d:\d\d$/.test(b.h)) o.h = b.h; if (b.fx) o.fx = 1; } if (b.k === 'h' || b.k === 't') o.t = S0(b.t, 5000); if (b.k === 'tb') { o.c = (Array.isArray(b.c) ? b.c : []).slice(0, 60).map(r => (Array.isArray(r) ? r : []).slice(0, 8).map(v => S0(v))); const n = Math.max(1, ...o.c.map(r => r.length)); if (!o.c.length) return null; o.c.forEach(r => { while (r.length < n) r.push(''); }); } if (b.k === 'ck') o.it = (b.it || []).slice(0, 100).map(x => [S0(x?.[0]), x?.[1] ? 1 : 0]); if (b.k === 'mo') { o.n = clamp(N0(b.n) || 1, 1, 12); o.rows = (b.rows || []).slice(0, 100).map(r => ({ n: S0(r.n), a: S0(r.a, 30), c: CC(r.c) })); if (b.rt) o.rt = Object.fromEntries(Object.entries(b.rt).filter(([c, v]) => /^[A-Z]{3}$/.test(c) && +v > 0).map(([c, v]) => [c, +v])); if (!o.rows.length) o.rows.push({ n: '', a: '', c: 'KRW' }); } if (b.k === 'fl') { o.rows = (b.rows || []).slice(0, 40).map(r => ({ c: S0(r.c, 10), n: S0(r.n), h: S0(r.h, 40), a: S0(r.a) })); if (!o.rows.length) return null; } return o; };
async function IMPORT(s) {
  try {
    if (!s || s.length > 60000) throw 0; const raw = await gz(un64(s), DecompressionStream); if (raw.length > 4e5) throw 0; const x = JSON.parse(new TextDecoder().decode(raw)), dt = v => (/^\d{4}-\d\d-\d\d$/.test(v) ? v : ''), ids = (x.i || []).filter(i => /^[\w:.-]{2,40}$/.test(i)).slice(0, 200), days = (x.d || []).slice(0, 32).map(d => ({ t: S0(d.t, 60), b: (d.b || []).slice(0, 100).map(cleanB).filter(Boolean) })); if (!A.alive()) return;
    A.ROOT.innerHTML = `<div class="tp">${HEADN('받은 여행 계획', '#/trips')}<a class="tr"${ids[0] ? ` data-ph="${E(ids[0])}" data-w="1280"` : ''}><span class="x"><span><b data-noi18n>${E(S0(x.n, 30))}</b><small>${span({ from: dt(x.f), to: dt(x.t) })} · ${ids.length}곳</small></span></span></a><p class="sub">내 여행에 넣으면 그날 판정과 함께 볼 수 있습니다. 보낸 사람의 계획은 바뀌지 않습니다.</p><button class="bt" data-in>내 여행에 넣기</button></div>`; paint(A.ROOT);
    $('[data-in]').onclick = () => { const n = TR.create(S0(x.n, 30), dt(x.f), dt(x.t)); TR.update(n.id, { ids, days: days.length ? days : undefined, free: x.r ? 1 : 0, nd: N0(x.nd) }); location.replace(`#/trips/${n.id}`); };
  } catch { A.ROOT.innerHTML = `<div class="tp">${HEADN('받은 여행 계획', '#/trips')}<div class="emp"><b>주소가 잘려서 열 수 없습니다</b><span>보낸 사람에게 주소를 다시 받아 주세요</span></div></div>`; }
}

export async function tripPage(api, x, y) {
  A = api; E = A.E; I = A.I; V = new Map(); draw.n = (draw.n || 0) + 1; A.keep({ remove() { MAPS.forEach(m => { try { m.remove(); } catch { /* */ } }); MAPS = []; if (sv) save(); } });
  if (!x) return HOME(); if (x === 'like' || x === 'bag') return ALBUM(x); if (x === 'in') return IMPORT(y);
  const f = TR.trips().find(q => q.id === x); if (!f) { location.replace('#/trips'); return; } t = JSON.parse(JSON.stringify(f)); const made = await shape(); if (!A.alive()) return; dy = y != null ? clamp(+y || 0, 0, t.days.length - 1) : null;
  if (made && t.ids.length && t.from) { A.ROOT.innerHTML = `<div class="tp"><div class="tph"><h1 data-noi18n>${E(t.name)}</h1></div><p class="sub wt9">판정이 좋은 날에 나눠 담고 있습니다</p></div>`; await auto(); for (const d of t.days) await clock(d); if (!A.alive()) return; save(); dy ??= 1; }
  dy ??= t.from && A.ahead(t.from) <= 0 && A.ahead(t.to || t.from) >= 0 ? clamp(1 - A.ahead(t.from), 1, t.days.length - 1) : Math.max(0, t.days.findIndex((d, i) => i && d.b.some(b => b.k === 'p'))); const s = back[location.hash]; delete back[location.hash]; await draw(document.documentElement.dataset.nav === 'back' ? s ?? 0 : 0);
}
const back = {}; addEventListener('click', e => { if (e.target.closest?.('.tp a')) back[location.hash] = scrollY; }, true);   // 장소를 보고 돌아오면 보던 자리로

/* 둘러보기(#/acts): 취향 · 나라 · 종목, 묶음 목록, 나라 화면, 내 취향(12-24 대표 확정 시안)
   - 묶음과 대표 사진은 data/nh/ex.json(tools/ex_build.py, 눈으로 보고 고른 곳만).
   - 판정은 미리 해 둔 7일 판정(pre)으로 세고, 화면에 보이는 줄은 그 자리에서 다시 판정해 장소 화면과 맞춤.
   - 주소: #/acts/<묶음>[/all] · #/acts/nation[/<대륙>] · #/acts/c-JP[/<취향>|/all] · #/acts/pick[/2~8] · #/acts/me[/all] · #/acts/edit · #/acts/t-<공유> */
import * as T from './taste.js?v=20261229133538';
const OV = new Map(), FIX = new Set();   // OV: 그 자리에서 다시 본 판정, FIX: 다 다시 본 묶음+날
let C, B = null, run0 = 0;   // C: nh.js 부품, B: 자료
const F = { s: 'best', ct: '', cc: '', zid: '', a: '', go: 0 }, FQ0 = { ...F }; let fk = '', here = null;
const lang = () => window.__lang || 'ko', ko = () => lang() === 'ko', WD = '일월화수목금토';
const TAB = [['', '취향'], ['nation', '나라'], ['sport', '활동']];
export const tabs = i => `<nav class="tb" aria-label="둘러보기">${TAB.map(([k, t], j) => `<a href="#/acts${k ? `/${k}` : ''}" class="${i === j ? 'on' : ''}"${i === j ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;
const V = { g: '<b class="gt" data-noi18n>GO</b>', i: '<b class="gt" data-noi18n>GO</b>', h: '<b class="gt so2 cu">주의</b>', x: '<b class="gt no" data-noi18n>NO-GO</b>', s: '<span class="gt so">시즌 밖</span>', c: '<span class="gt so">휴무</span>' };
const VW = c => V[c] || '<span class="gt so">예보 전</span>', isG = c => c === 'g' || c === 'i', nn = x => `<span data-noi18n>${C.NN(x)}</span>`;
/* 나라 안 취향: 네 곳 넘게 있는 것만 보여 줌 */
const TK = [['onsen', '온천', ['spring']], ['castle', '성과 궁전', ['castle']], ['alley', '옛 골목', ['oldtown']], ['temple', '사원과 성당', ['religion']], ['sea', '바다', ['coast']], ['sunset', '노을과 전망', ['sunset', 'view']], ['flower', '꽃과 단풍', ['flower']], ['fall', '폭포', ['waterfall']], ['mountain', '산과 호수', ['mountain']], ['hike', '하이킹', ['hike']], ['dive', '다이빙', ['scuba', 'snorkel', 'freedive']], ['surf', '서핑', ['surf']], ['safari', '사파리', ['safari']], ['ski', '스키', ['ski']], ['night', '밤하늘', ['stars', 'aurora']], ['museum', '박물관', ['museum']], ['ruin', '유적', ['ruin']]];
export const exCss = VQ => { if (document.getElementById('ex-css')) return; const l = document.createElement('link'); l.id = 'ex-css'; l.rel = 'stylesheet'; l.href = `/css/ex.css?v=${VQ}`; document.head.append(l); return new Promise(r => { l.onload = l.onerror = r; setTimeout(r, 1500); }); };

/* ---------- 자료 ---------- */
async function base() {
  const [X, P, E0, CT, E2, T2] = await Promise.all([C.IDX(), C.PRE(), C.J(`/data/nh/ex.json?v=${C.VQ}`), C.CTRY(), C.J(`/data/nh/ex2.json?v=${C.VQ}`).catch(() => null), ko() ? null : C.J(`/data/nh/ex2.${lang()}.json?v=${C.VQ}`).catch(() => null)]);
  /* 12-27 새 묶음은 따로 둔 파일(첫 화면이 읽는 ex.json 을 가볍게): 여기서 하나로 합침. 외국어는 번역이 있는 묶음만 */
  const E = { ...E0, g: { ...E0.g }, u: E0.u, c: E2?.c || [], t: T2 || {} }; if (E2) for (const [k, g] of Object.entries(E2.g)) if (ko() || T2?.[g.n]) E.g[k] = { ...g, L: g.I.map(i => [i]) };   // 이름과 설명은 누를 때 받음(full)
  const ok = P && P.n === X.r.length && P.h === X.h, t = C.D0(), L = ok ? Object.keys(P.d).sort().filter(d => d >= t) : [], at = C.MO() ? -1 : L.indexOf(C.D()), st = at < 7 ? 0 : Math.min(at, L.length - 7), days = L.slice(st, st + 7);
  const co = Object.fromEntries(CT.map(c => [c.code, C.CONT.find(k => k[1] === c.cont)?.[0] || ''])), ds = new Map(); X.pos ||= new Map(X.r.map((q, i) => [q[0], i]));
  for (const g of Object.values(E.g)) for (const x of g.L) { const i = X.pos.get(x[0]); if (i != null && x[1] && !ds.has(i)) ds.set(i, x); }
  B = { ov: OV, X, E, CT, co, ds, days, k: Math.max(0, at - st), out: at < 0, S: days.map(d => C.CXS(X, P.d[d], d)), bad: new Set(E.bad), skip: new Set(E.skip), cc: i => X.z[X.r[i][2]][1], a: i => X.a[X.r[i][3]] };
  return B;
}
const isGi = (i, j) => { const c = code(i, j); return c === 'g' || (c === 'i' && !C.OUTA.has(B.a(i))); };   // 별 보기의 천문관처럼 밖에서 하는 활동의 실내는 GO 로 세지 않음(12-24)
const code = (i, j = B.k) => (OV.size && OV.get(i + '|' + B.days[j])) || B.S[j]?.[i] || '', wkN = i => B.S.reduce((n, s, j) => n + (isGi(i, j) ? 1 : 0), 0), PC1 = v => (v.o === 'shut' ? 'c' : v.o === 'off' ? 's' : v.in ? 'i' : v.g === 1 ? 'g' : v.g === -1 ? 'x' : 'h');
const goN = L => B.S.map((s, j) => { let n = 0; for (const i of L) if (isGi(i, j)) n++; return n; });
const ids = g => g.L.map(x => B.X.pos.get(x[0])).filter(i => i != null);
const TT = s => (ko() ? C.E(s) : B.E.t[s] ? `<span data-noi18n>${C.E(B.E.t[s])}</span>` : C.E(s));   // 새 묶음의 글
const photo = (i, w) => { const r = B.X.r[i], u = B.ds.get(i)?.[4] || B.E.u[r[0]]; return u ? C.thumb(u, w) : ''; };
const nameI = i => { const d = B.ds.get(i); if (d) { if (ko()) return C.E(d[1]); const t = window.__tr?.(d[1]); if (t && !/[가-힣]/.test(t)) return C.E(t); } return C.E(C.nameOf(C.fromIdx(B.X, i))); };
const whereI = i => { const d = B.ds.get(i), r = B.X.r[i], z = B.X.z[r[2]], c = B.X.cn[z[1]] || ''; return d && ko() ? C.E(d[2]) : `<span>${C.E(c)}</span>${z[2] !== c ? ` <span>${C.E(z[2])}</span>` : ''}`; };
let freeP; const FREE = () => (freeP ||= C.J(`/data/nh/free.json?v=${C.VQ}`).then(j => new Set(j.h === B.X.h ? j.i : [])).catch(() => new Set()));
const ofActs = (acts, extra) => { const A = new Set(acts.map(a => B.X.a.indexOf(a))), o = []; B.X.r.forEach((r, i) => { if (A.has(r[3]) && (!extra || extra(r, i))) o.push(i); }); return o; };
async function allOf(k) { const a = B.E.g[k]?.a || TK.find(t => t[0] === k)?.[2]; if (!a) return []; if (a[0] === '*free') return [...await FREE()]; if (a[0] === '*in') return B.X.r.flatMap((r, i) => (r[6] & 4096 ? [i] : [])); return ofActs(a); }
const dn = d => { const n = Math.round((new Date(d + 'T12:00') - new Date(C.D0() + 'T12:00')) / 864e5); return n === 0 ? '오늘' : n === 1 ? '내일' : `${+d.slice(5, 7)}월 ${+d.slice(8)}일 ${WD[new Date(d + 'T12:00').getDay()]}요일`; };

/* 고른 날 판정을 장소 화면과 같은 식으로 다시 봄. 바뀐 곳 수를 돌려줌 */
async function recheck(L, k) {
  const d = B.days[k], key = `${d}|${L.join()}`; if (FIX.has(key)) return 0; FIX.add(key); let ch = 0;
  const go = L.slice(), one = async () => { while (go.length) { const i = go.shift(), v = await C.PV(C.fromIdx(B.X, i), d).catch(() => ({ o: 'na' })); if (v.o !== 'na' && PC1(v) !== code(i, k)) { OV.set(`${i}|${d}`, PC1(v)); ch++; } } };
  await Promise.all(Array.from({ length: 6 }, one)); return ch;
}
/* 카드 이름은 한 줄(12-24 대표 '두 줄로 밀리는 거 마음에 안 듦'): 칸에 들어갈 때까지 글씨를 줄임. 번역이 뒤에 들어와도 다시 잼 */
const fitB = e => { e.style.fontSize = e.style.whiteSpace = ''; const w = e.clientWidth; if (!w || e.scrollWidth <= w) return; const z = parseFloat(getComputedStyle(e).fontSize); let n = Math.max(14, Math.floor(z * w / e.scrollWidth * 2) / 2); e.style.fontSize = `${n}px`; while (e.scrollWidth > w && n > 14) e.style.fontSize = `${n -= .5}px`; if (e.scrollWidth > w) { e.style.whiteSpace = 'normal'; e.style.fontSize = `${Math.min(z, 17)}px`; } };   // 12-27 그래도 넘치면 자르지 않고 두 줄로
const fitAll = box => { const L = [...box.querySelectorAll('.ecd b')]; if (!L.length) return; L.forEach(fitB); const o = new MutationObserver(m => new Set(m.map(x => (x.target.closest ? x.target : x.target.parentElement)?.closest('.ecd b'))).forEach(e => e && fitB(e))); L.forEach(e => o.observe(e, { childList: true, subtree: true, characterData: true })); document.fonts?.ready.then(() => L.forEach(e => e.isConnected && fitB(e))); };
addEventListener('resize', () => document.querySelectorAll('.bq .ecd b').forEach(fitB));
document.fonts?.addEventListener?.('loadingdone', e => { if ([...e.fontfaces || []].some(f => /SUITv/.test(f.family))) document.querySelectorAll('.bq .ecd b').forEach(fitB); });   // 글꼴 묶음이 나중에 와도 다시 맞춤(12-26)

/* ---------- 부품 ---------- */
const strip = go => (B.days.length ? `<div class="wday">${B.days.map((d, j) => { const w = new Date(d + 'T12:00').getDay(); return `<button class="${j === B.k ? 'sel' : ''}" data-xd="${j}" aria-pressed="${j === B.k}"><span>${WD[w]}</span><b data-noi18n>${+d.slice(8)}</b><small><i data-noi18n>GO</i> <span data-noi18n>${C.NN(go[j])}</span></small></button>`; }).join('')}</div>` : '');
const gt = (n, go) => (!B.days.length ? `<span>${C.NN(n)}곳</span>` : go === n ? `<span>${C.NN(n)}곳 모두 GO</span>` : go ? `<span>${C.NN(n)}곳 가운데 ${C.NN(go)}곳 GO</span>` : `<span>${C.NN(n)}곳, GO 없음</span>`);
const cd = (href, n, img, cnt, go, cl = '', op) => `<a class="ecd ${cl}" href="${href}">${img ? `<img src="${C.E(img)}" alt="" loading="lazy" decoding="async"${op ? ` style="object-position:50% ${op}%"` : ''}>` : ''}<p><b>${n}</b><small>${gt(cnt, go)}</small></p></a>`;
const gcd = (k, cl) => { const g = B.E.g[k], L = ids(g); return cd(`#/acts/${k}`, TT(g.n), C.thumb(B.E.u[g.cv] || g.cv, cl === 'w' ? 1280 : 960), L.length, goN(L)[B.k] || 0, cl, g.op); };
const mini = (href, n, i, L) => `<a href="${href}"><span class="mi" data-xi="${i ?? ''}">${i != null && photo(i, 250) ? `<img src="${C.E(photo(i, 250))}" alt="" loading="lazy">` : ''}</span><span><b>${n}</b><small>${B.days.length ? (goN(L)[B.k] ? `<i data-noi18n>GO</i> <span>${C.NN(goN(L)[B.k])}곳</span>` : '<span>GO 없음</span>') : `<span>${C.NN(L.length)}곳</span>`}</small></span></a>`;
const bestPic = L => L.find(i => B.E.u[B.X.r[i][0]]) ?? L.find(i => B.X.r[i][6] & 8192 && !(B.X.r[i][6] & 1 << 19)) ?? L.find(i => B.X.r[i][6] & 8192);
const row = (i, why) => { const r = B.X.r[i], c = code(i), d = B.ds.get(i), u = photo(i, 500), pc = C.wide(), wk = B.days.length ? `<span class="wk">${B.days.map((x, j) => { const k = code(i, j); return `<i class="zz${isG(k) ? 'g' : k === '-' ? 'n' : k}${j === B.k ? ' on' : ''}" data-j="${j}">${pc ? VW(k) : k === '-' ? '<span data-noi18n>–</span>' : `<span>${new Date(x + 'T12:00').toDateString() === new Date().toDateString() ? (window.__lang === 'en' ? WD[new Date(x + 'T12:00').getDay()] : '오늘') : WD[new Date(x + 'T12:00').getDay()]}</span>`}</i>`; }).join('')}</span>` : '';
  return `<a class="erw" href="#/w/${r[0]}" data-xr="${i}"><span class="pim">${u ? `<img src="${C.E(u)}" alt="" loading="lazy" decoding="async">` : ''}<em>${VW(c)}</em></span><span class="tx"><b>${nameI(i)}</b><small>${whereI(i)}${F.s === 'near' && POS && r[4] != null ? ` · <span data-noi18n>${C.NN(Math.round(C.km(POS[0], POS[1], r[4], r[5])))}km</span>` : ''}</small><span class="ds">${d ? TT(d[3]) : ''}</span>${typeof why === 'string' && why ? `<span class="why">${why}</span>` : ''}${pc ? '' : wk}</span>${pc ? wk : ''}</a>`; };
/* 화면에 가까워진 줄: 사진을 받고, 고른 날 판정을 장소 화면과 같은 식으로 다시 봄 */
const q = []; let qn = 0; const pump = () => { while (qn < 4 && q.length) { const f = q.shift(); qn++; f().catch(() => {}).finally(() => { qn--; pump(); }); } };
const phOf = async i => { const L = await C.J(`/data/nh/ph/${Math.floor(i / 200)}.json?v=${C.VQ}`); return L[i % 200] || ''; };
const see = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; see.unobserve(e.target); const el = e.target;
  if (el.dataset.xi) { const i = +el.dataset.xi; if (!el.firstElementChild) phOf(i).then(u => { if (u) el.innerHTML = `<img src="${C.E(C.thumb(u, 250))}" alt="">`; }).catch(() => {}); return; }
  if (el.dataset.xc) { const i = +el.dataset.xc; if (!el.querySelector('img')) phOf(i).then(u => { if (u) el.insertAdjacentHTML('afterbegin', `<img src="${C.E(C.thumb(u, 500))}" alt="">`); }).catch(() => {}); return; }
  const i = +el.dataset.xr, im = el.querySelector('.pim'); if (!im.querySelector('img')) phOf(i).then(u => { if (u) im.insertAdjacentHTML('afterbegin', `<img src="${C.E(C.thumb(u, 500))}" alt="">`); else im.classList.add('np'); }).catch(() => {});
  const day = B.days[B.k] || C.D(), p = C.fromIdx(B.X, i), b = B; q.push(async () => { if (!el.isConnected || b !== B) return; const v = await C.PV(p, day); if (!el.isConnected || b !== B || v.o === 'na') return; const k = PC1(v); OV.set(`${i}|${day}`, k);
    el.querySelector('.pim em').innerHTML = VW(k); const w = el.querySelector('.wk .on'); if (w) { w.className = `zz${isG(k) ? 'g' : k} on`; if (C.wide()) w.innerHTML = VW(k); } const ds = el.querySelector('.ds'); if (!ds.textContent) ds.innerHTML = `<span>${C.E(C.RS(p, v)[1])}</span>`; }); pump();
}), { rootMargin: '500px 0px' });
const wire = box => { fitAll(box); box.querySelectorAll('.erw[data-xr],.mi[data-xi],.ecd[data-xc]').forEach(e => see.observe(e)); box.querySelectorAll('img').forEach(m => { m.onerror = () => m.remove(); }); };

/* ---------- 순서와 필터 ---------- */
let POS = null; const CV = '<svg width="11" height="7" viewBox="0 0 11 7" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M1 1l4.5 4.5L10 1"/></svg>';
const SORT = [['best', '추천순', '고른 날 GO인 곳부터, 그다음은 이번 주에 GO가 많은 곳부터 보여 드립니다. 내 취향을 고르셨다면 취향에 맞는 곳이 앞에 옵니다'], ['week', '이번 주 GO가 많은 순', '7일 가운데 GO인 날을 셉니다'], ['near', '가까운 순', '지금 계신 곳에서 잰 거리입니다. 위치는 이 순서를 고를 때만 받고 저장하지 않습니다'], ['name', '이름순', '가나다 순서입니다']];
const pickPos = () => new Promise((ok, no) => (POS ? ok() : !navigator.geolocation ? no() : navigator.geolocation.getCurrentPosition(p => { POS = [p.coords.latitude, p.coords.longitude]; ok(); }, no, { timeout: 12000, maximumAge: 6e5 })));
const order = L => {
  const X = B.X, RK = { g: 0, i: 0, h: 1, x: 2, s: 3, c: 4 }, t = T.loadT(), w = t ? T.weights(t) : null, rk = i => (B.days.length ? RK[code(i)] ?? 5 : 0), pic = i => (X.r[i][6] & 8192 ? 0 : 1), like = i => (w && w[B.a(i)] ? 0 : 1);
  if (F.s === 'name') { const M = new Map(L.map(i => [i, nameI(i)])); return [...L].sort((a, b) => M.get(a).localeCompare(M.get(b), lang())); }
  const K = new Map(L.map(i => [i, F.s === 'near' && POS ? [X.r[i][4] == null ? 1e9 : C.km(POS[0], POS[1], X.r[i][4], X.r[i][5])] : F.s === 'week' ? [-wkN(i), rk(i), pic(i), i] : [rk(i), pic(i), like(i), B.ds.has(i) ? 0 : 1, -wkN(i), i]]));
  return [...L].sort((a, b) => { const p = K.get(a), r = K.get(b); for (let n = 0; n < p.length; n++) if (p[n] !== r[n]) return p[n] - r[n]; return 0; });
};
const pass = (i, no) => { const z = B.X.z[B.X.r[i][2]]; return (no === 'ct' || !F.ct || B.co[z[1]] === F.ct) && (no === 'cc' || !F.cc || z[1] === F.cc) && (no === 'zid' || !F.zid || z[0] === F.zid) && (no === 'a' || !F.a || TK.find(t => t[0] === F.a)?.[2].includes(B.a(i))) && (!F.go || isGi(i)); };
const fbar = one => { const b = (k, t, on) => `<button data-xf="${k}" class="${on ? 'on' : ''}"><span>${t}</span>${CV}</button>`, z = F.zid && B.X.z.find(x => x[0] === F.zid)?.[2];
  return `<div class="efl"><div>${b('s', SORT.find(s => s[0] === F.s)[1], 1)}${one ? b('zid', z ? C.E(z) : '지역', F.zid) + (one === 'cc' ? b('a', TK.find(t => t[0] === F.a)?.[1] || '취향', F.a) : '') : b('ct', C.CONT.find(k => k[0] === F.ct)?.[1] || '대륙', F.ct) + b('cc', C.E(B.X.cn[F.cc] || '') || '나라', F.cc)}</div>${B.days.length ? `<button class="tg${F.go ? ' go' : ''}" data-xf="go" role="switch" aria-checked="${!!F.go}"><span>GO만 보기</span><i></i></button>` : ''}</div>`; };
/* 목록 화면 하나: H = { n 제목, sub, img, op, L 전체 색인, one 나라가 정해짐, mid, foot, best } */
let LIST = null, io = null;
function listPage(H) {
  const key = location.hash; if (fk !== key) { Object.assign(F, FQ0); fk = key; } LIST = H; const go = goN(H.L), mx = Math.max(0, ...go), all = B.days.length && go.every(v => v === H.L.length);
  const top = `<div class="top">${H.img ? `<img src="${C.E(H.img)}" alt="" style="object-position:50% ${H.op || 55}%">` : ''}<div><h1>${H.n}</h1><p>${H.sub}</p></div></div>`, pc = C.wide();
  const line = !B.days.length ? '' : all ? '날씨와 상관없이 언제든 갈 수 있습니다' : mx ? `<span>GO가 가장 많은 날</span> <b>${dn(B.days[go.indexOf(mx)])}</b>${go.filter(v => v === mx).length > 1 ? ` <span>외 ${go.filter(v => v === mx).length - 1}일</span>` : ''}` : '이번 주에는 GO인 곳이 없습니다';
  C.ROOT().innerHTML = `<div class="bq">${pc ? '' : top}<div class="in">${pc ? `<a class="bk" href="${H.back || '#/acts'}">${C.I('caret-left')}<span>둘러보기</span></a>${top}` : ''}<p class="best">${line}</p>${B.out && B.days.length ? '<p class="best sm">고르신 날짜는 아직 미리 해 둔 판정이 없어 이번 주를 보여 드립니다</p>' : ''}
    ${H.mid || ''}${H.L.length ? `<div class="wrow${pc ? ' hd7' : ''}">${strip(go)}</div><div id="ex-f"></div><div class="els" id="ex-l"></div>` : ''}${H.foot ? `<div class="ebts"><a class="bt l" href="${H.foot[0]}">${H.foot[1]}</a></div>` : '<div class="sp"></div>'}</div></div>`;
  wire(C.ROOT()); if (H.L.length) rows();
  /* 짧은 목록은 모두 그 자리에서 다시 판정해, 순서와 개수까지 장소 화면과 맞춤 */
  if (B.days.length && H.L.length && H.L.length <= 40) { const k = B.k; recheck(H.L, k).then(ch => { if (ch && LIST === H && k === B.k && C.ROOT().querySelector('#ex-l') && scrollY < 500) listPage(H); }); }
}
function rows() {
  const H = LIST, R = C.ROOT(), box = R.querySelector('#ex-l'); if (!box) return; R.querySelector('#ex-f').innerHTML = H.L.length > 6 ? fbar(H.one) : '';
  const go1 = x => (B.days.length ? [...x.filter(i => isGi(i)), ...x.filter(i => !isGi(i))] : x), L = (H.keep && F.s === 'best' ? go1 : order)(H.L.filter(i => pass(i))); let at = 0; io?.disconnect(); box.innerHTML = L.length ? '' : '<p class="none">조건에 맞는 곳이 없습니다. 위에서 하나를 풀어 보세요</p>';
  const more = () => { const h = document.createElement('div'); h.innerHTML = L.slice(at, at + 20).map(row).join(''); at += 20; const n = [...h.children]; box.append(...n); n.forEach(e => { see.observe(e); const m = e.querySelector('img'); if (m) m.onerror = () => m.remove(); }); };
  more(); if (at < L.length) { const s = document.createElement('div'); s.className = 'end'; box.after(s); R.querySelectorAll('.end').forEach(e => e !== s && e.remove()); io = new IntersectionObserver(e => { if (!e.some(x => x.isIntersecting)) return; more(); io.unobserve(s); if (at < L.length) requestAnimationFrame(() => io.observe(s)); }, { rootMargin: '900px' }); io.observe(s); } else R.querySelectorAll('.end').forEach(e => e.remove());
}
function filterSheet(k) {
  const H = LIST, cnt = (f, no) => { const o = {}; H.L.forEach(i => { if (pass(i, no)) { const v = f(i); if (v) o[v] = (o[v] || 0) + 1; } }); return o; }, li = (v, t, s = '', n) => `<button data-xv="${v}" class="${F[k] === v ? 'on' : ''}"><b>${t}</b>${n != null ? `<i data-noi18n>${C.NN(n)}</i>` : ''}${s ? `<small>${s}</small>` : ''}</button>`;
  let t = '', b = '';
  if (k === 's') { t = '순서'; b = SORT.filter(s => ko() || s[0] !== 'name').map(s => li(s[0], s[1], s[2])).join(''); }
  if (k === 'ct') { const o = cnt(i => B.co[B.cc(i)], 'ct'); t = '대륙'; b = li('', '전 세계') + C.CONT.filter(c => o[c[0]]).map(c => li(c[0], c[1], '', o[c[0]])).join(''); }
  if (k === 'cc') { const o = cnt(i => B.cc(i), 'cc'); t = '나라'; b = li('', '모든 나라') + Object.keys(o).sort((x, y) => o[y] - o[x]).map(c => li(c, C.E(B.X.cn[c] || c), '', o[c])).join(''); }
  if (k === 'zid') { const o = cnt(i => B.X.z[B.X.r[i][2]][0], 'zid'); t = '지역'; b = li('', '모든 지역') + Object.keys(o).sort((x, y) => o[y] - o[x]).map(c => li(c, C.E(B.X.z.find(z => z[0] === c)[2]), '', o[c])).join(''); }
  if (k === 'a') { t = '취향'; b = li('', '모든 취향') + TK.map(x => [x, H.L.filter(i => pass(i, 'a') && x[2].includes(B.a(i))).length]).filter(x => x[1]).map(([x, n]) => li(x[0], x[1], '', n)).join(''); }
  const o = C.sheet(t, `<div class="exs">${b}</div>`); o.querySelector('.exs').onclick = async e => { const x = e.target.closest('[data-xv]'); if (!x) return; o.remove(); const v = x.dataset.xv;
    if (k === 's' && v === 'near') { try { await pickPos(); } catch { C.say('위치를 받지 못했습니다. 브라우저 설정에서 위치를 허용해 주십시오'); return; } }
    F[k] = v; if (k === 'ct') F.cc = ''; rows(); };
}

/* ---------- 취향 탭 ---------- */
const MAPK = { alley: 'alley', spa: 'onsen', sunset: 'sunset', castle: 'castle', sea: 'sea', fall: 'fall', aurora: 'night', stars: 'night', aqua: 'indoor', animal: 'kids', lake: 'sunset', dive: 'sea', surf: 'sea', paddle: 'sea', ski: 'winter' };
const inMo = g => !g.mo || g.mo.includes(+C.D().slice(5, 7));
function tasteTab() {
  const t = T.loadT(), G = B.E.g, OR = ['onsen', 'alley', 'castle', 'sunset', 'sea', 'fall', 'night'], my = t ? [...new Set(T.nouns(t).map(n => MAPK[n]).filter(k => k && G[k] && inMo(G[k])))].slice(0, 3) : [];
  const rate = k => { const L = ids(G[k]); return (goN(L)[B.k] || 0) / L.length; }, one = t && my.length ? [] : [[...OR].sort((a, b) => rate(b) - rate(a))[0]], first = my.length ? my : one, rest = OR.filter(k => !first.includes(k)), pics = (t?.p.length ? t.p : ['canal', 'spa', 'cliff']).slice(0, 3).map(k => T.PICS.find(p => p[0] === k)?.[4]).filter(Boolean);
  C.ROOT().innerHTML = `<div class="bq"><div class="in">${tabs(0)}<a class="nr" href="#/acts/${t ? 'me' : 'pick'}"><span class="t3">${pics.map(i => `<img src="${C.E(C.thumb(B.E.u[i], 250))}" alt="">`).join('')}</span><span class="nt3">${t ? `<b data-noi18n>${C.E(T.nickOf(t, lang()))}</b><small>내 취향에 맞는 곳 보기</small>` : '<b>여행 성향 테스트</b><small>여덟 장면에 답하면 어울리는 곳을 찾아 드립니다</small>'}</span>${C.I('caret-right')}</a>
    <section class="es"><h2>${my.length ? '내 취향' : rate(one[0]) ? `${dn(B.days[B.k] || C.D())} 떠나기 좋은 곳` : '오늘의 여행지'}</h2>${first.length > 1 ? `<div class="stk">${gcd(first[0], 'w')}<div class="gr${first.length === 2 ? ' n1' : ' n2'}">${first.slice(1).map(k => gcd(k)).join('')}</div></div>` : gcd(first[0], 'w')}</section>
    <section class="es"><h2>${my.length ? '다른 풍경' : '오래 남을 풍경'}</h2><div class="gr${rest.length === 4 ? ' n4' : ''}">${rest.map(k => gcd(k)).join('')}</div></section>
    ${[['눌러 보고 싶어지는 곳', ['thrill', 'alien', 'photo', 'nightgo']], ['몸이 편한 여행', ['lazy', 'stay', 'wheels', 'indoor']], ['누구와 가도 좋은 여행', ['parents', 'kids', 'combo', 'free']], ['이 계절에만 되는 이야기', ['winter', 'warm']]].map(([h, K]) => { const L = K.filter(k => G[k] && inMo(G[k])); return !L.length ? '' : `<section class="es"><h2>${h}</h2><div class="gr${L.length === 4 ? ' n4' : L.length < 3 ? ' n2' : ''}">${L.map(k => gcd(k)).join('')}</div></section>`; }).join('')}${moreCats()}<div class="sp"></div></div></div>`;
  wire(C.ROOT()); C.ROOT().querySelectorAll('[data-xm]').forEach(b => { b.onclick = () => { const s = b.closest('.es'), f = s.querySelector('.mo'); s.classList.add('all'); b.remove(); f?.focus({ preventScroll: true }); fitAll(s); }; });
}
/* 새 묶음: 갈래마다 그날 GO 가 많은 순서로 네 개, 나머지는 '더보기' */
const moreCats = () => B.E.c.map(c => { const K = Object.keys(B.E.g).filter(k => B.E.g[k].c === c && inMo(B.E.g[k])), rate = k => { const L = ids(B.E.g[k]); return (goN(L)[B.k] || 0) / (L.length || 1); }; K.sort((a, b) => rate(b) - rate(a));
  const n = K.length; return !n ? '' : `<section class="es"><h2>${TT(c)}</h2><div class="gr${n >= 4 ? ' n4' : n < 3 ? ' n2' : ''}">${K.map((k, i) => gcd(k, i > 3 ? 'mo' : '')).join('')}</div>${n > 4 ? `<button type="button" class="xm" data-xm><span>묶음 ${n - 4}개 더 보기</span>${C.I('caret-down')}</button>` : ''}</section>`; }).join('');

/* ---------- 나라 탭과 나라 화면 ---------- */
const byCC = () => { if (B.by) return B.by; const o = {}; B.X.r.forEach((r, i) => { (o[B.X.z[r[2]][1]] ||= []).push(i); }); return B.by = o; };
function nationTab(kt) {
  const by = byCC(), CO = C.CONT.filter(k => k[0] !== 'antarctica' || by.AQ), k = CO.some(c => c[0] === kt) ? kt : 'asia', N = B.E.nat[k] || [], big = N.filter(x => by[x[0]]), bs = new Set(big.map(x => x[0])), rest = B.CT.filter(c => B.co[c.code] === k && by[c.code] && !bs.has(c.code)).sort((a, b) => by[b.code].length - by[a.code].length), P = c => { const i = B.X.pos.get(B.E.np[c]); return i ?? null; };
  C.ROOT().innerHTML = `<div class="bq"><div class="in">${tabs(1)}<nav class="ct" aria-label="대륙">${CO.map(c => `<a href="#/acts/nation/${c[0]}" class="${c[0] === k ? 'on' : ''}">${c[1]}</a>`).join('')}</nav>
    ${big.length ? `<section class="es"><div class="gr n4">${big.map(([c, id]) => cd(`#/acts/c-${c}`, `<span>${C.E(B.X.cn[c])}</span>`, C.thumb(B.E.u[id], 500), by[c].length, goN(by[c])[B.k] || 0)).join('')}</div></section>` : ''}
    ${rest.length ? `<section class="es"><h2>${big.length ? '다른 나라' : CO.find(c => c[0] === k)[1]}</h2><div class="tl2">${rest.map(c => mini(`#/acts/c-${c.code}`, `<span>${C.E(c.n)}</span>`, P(c.code), by[c.code])).join('')}</div></section>` : ''}<div class="sp"></div></div></div>`;
  wire(C.ROOT()); C.ROOT().querySelector('.ct .on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
async function nationPage(cc, y) {
  const L = byCC()[cc]; if (!L) return location.replace('#/acts/nation'); const cn = `<span>${C.E(B.X.cn[cc])}</span>`, big = Object.values(B.E.nat).flat().find(x => x[0] === cc)?.[1] || B.E.np[cc]; let img = big ? C.thumb(B.E.u[big], 1280) : ''; if (!img) { const i = bestPic(L); if (i != null) img = C.thumb(await phOf(i).catch(() => ''), 1280); }
  const back = `#/acts/nation/${B.co[cc]}`;
  if (y) { const k = TK.find(t => t[0] === y), l = k ? L.filter(i => k[2].includes(B.a(i))) : L; if (!l.length) return location.replace(`#/acts/c-${cc}`); const b = k && bestPic(l), im = b != null ? C.thumb(B.E.u[B.X.r[b][0]] || await phOf(b).catch(() => ''), 1280) : img; return listPage({ n: k ? `${cn} <span>${k[1]}</span>` : cn, sub: `<span>${C.NN(l.length)}곳의 이번 주 판정입니다</span>`, img: im || img, L: l, one: k ? 'cz' : 'cc', back: `#/acts/c-${cc}` }); }
  const jt = TK.map(k => [k, L.filter(i => k[2].includes(B.a(i)))]).filter(x => x[1].length > 3).sort((a, b) => b[1].length - a[1].length).slice(0, 8), zs = {}; L.forEach(i => { (zs[B.X.r[i][2]] ||= []).push(i); }); const jz = Object.entries(zs).sort((a, b) => b[1].length - a[1].length).slice(0, 8), used = new Set();
  const pic = l => { const i = l.find(x => B.X.r[x][6] & 8192 && !(B.X.r[x][6] & 1 << 19) && !used.has(x)) ?? bestPic(l); used.add(i); return i; };
  let P = [...B.ds.keys()].filter(i => B.cc(i) === cc); if (P.length < 8) { const ac = {}; for (const lim of [1, 2, 9]) for (const i of L) { if (P.length >= 12) break; const r = B.X.r[i]; if (!(r[6] & 8192) || r[6] & 1 << 19 || P.includes(i) || r[4] == null || (ac[r[3]] || 0) >= lim) continue; ac[r[3]] = (ac[r[3]] || 0) + 1; P.push(i); } }
  listPage({ n: cn, sub: `<span>${C.NN(L.length)}곳의 이번 주 판정입니다</span>`, img, L: P.length ? P : L.slice(0, 12), one: 'cc', back, foot: [`#/acts/c-${cc}/all`, `<span>${C.NN(L.length)}곳 모두 보기</span>`],
    mid: `${jt.length ? `<section class="es"><h2>취향</h2><div class="tl2">${jt.map(([k, l]) => mini(`#/acts/c-${cc}/${k[0]}`, k[1], pic(l), l)).join('')}</div></section>` : ''}${jz.length > 1 ? `<section class="es"><h2>지역</h2><div class="tl2">${jz.map(([z, l]) => mini(`#/go/${B.X.z[z][0]}`, `<span>${C.E(B.X.z[z][2])}</span>`, pic(l), l)).join('')}</div></section>` : ''}<section class="es"><h2>추천 장소</h2></section>` });
}

/* ---------- 묶음 ---------- */
/* 새 묶음의 이름·설명·사진은 그 묶음이 든 조각에서만 */
async function full(g, k) {
  if (g.k == null || g.ok) return; const [A, T1] = await Promise.all([C.J(`/data/nh/ex2/${g.k}.json?v=${C.VQ}`), ko() ? null : C.J(`/data/nh/ex2/${g.k}.${lang()}.json?v=${C.VQ}`).catch(() => null)]); Object.assign(B.E.t, T1 || {}); g.L = A[k] || g.L; g.ok = 1;
}
async function groupPage(k, y) {
  await full(B.E.g[k], k); const g = B.E.g[k], L = ids(g), img = C.thumb(B.E.u[g.cv] || g.cv, 1920);
  g.L.forEach(x => { const i = B.X.pos.get(x[0]); if (i != null && x[1]) B.ds.set(i, x); });   // 여러 묶음에 있는 곳은 지금 묶음의 설명으로(부모님 묶음엔 부모님께 좋은 까닭)
  if (y === 'all' && g.a) { const A = await allOf(k); return listPage({ n: g.n, sub: `<span>${C.NN(A.length)}곳의 이번 주 판정입니다</span>`, img, op: g.op, L: A, back: `#/acts/${k}` }); }
  const n = g.a ? (await allOf(k)).length : 0; listPage({ n: TT(g.n), sub: g.p ? `<span>${TT(g.p)}</span>${g.w ? `<br><span>${TT(g.w)}</span>` : ''}` : `<span>사진과 자료를 확인하고 고른 ${L.length}곳입니다</span>`, img, op: g.op, L, foot: n ? [`#/acts/${k}/all`, `<span>${C.NN(n)}곳 모두 보기</span>`] : null });
}

/* ---------- 내 취향 ---------- */
let DR = null;   // 고르는 중인 답
const blank = () => ({ p: [], a: [], n: [], q: {} }), sel = (l, k) => (l.includes(k) ? l.filter(x => x !== k) : [...l, k]);
const picGrid = t => `<div class="pg" data-pgx="p">${T.PICS.map(([k, n, , , id]) => `<button class="${t.p.includes(k) ? 'on' : ''}" data-tp="${k}" aria-pressed="${t.p.includes(k)}"><img src="${C.E(C.thumb(B.E.u[id], 330))}" alt=""><b>${n}</b><em></em></button>`).join('')}</div>`;
const actGrid = t => T.ACTG.map(([g, n, L]) => { const off = t.n.includes(g); return `<div class="ah"><h2>${n}</h2><button class="${off ? 'on' : ''}" data-tn="${g}" aria-pressed="${off}"><span>관심 없음</span><i></i></button></div><div class="pg ac${off ? ' off' : ''}">${L.map(([a, m]) => `<button class="${!off && t.a.includes(a) ? 'on' : ''}" data-ta="${a}" aria-pressed="${!off && t.a.includes(a)}"${off ? ' disabled' : ''}><img src="/img/nh/a-${a}-s.jpg" alt=""><b>${m}</b><em></em></button>`).join('')}</div>`; }).join('');
const ansB = (t, k) => T.ASKS.find(a => a[0] === k)[4].map(([v, w]) => `<button class="${t.q[k] === v ? 'on' : ''}" data-tq="${k}" data-tv="${v}" aria-pressed="${t.q[k] === v}"><span>${w}</span></button>`).join('');
function toggle(t, d, el) {   // 사진·활동·답 하나를 바꿈
  if (d.tp) t.p = sel(t.p, d.tp); else if (d.ta) t.a = sel(t.a, d.ta); else if (d.tn) { t.n = sel(t.n, d.tn); if (t.n.includes(d.tn)) { const g = T.ACTG.find(x => x[0] === d.tn)[2].map(a => a[0]); t.a = t.a.filter(a => !g.includes(a)); } } else if (d.tq) t.q[d.tq] = +d.tv; else return false;
  if (d.tn) { const b = el.closest('[data-acg]'); if (b) b.innerHTML = actGrid(t); } else if (d.tq) el.parentNode.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === el); x.setAttribute('aria-pressed', x === el); }); else { const on = el.classList.toggle('on'); el.setAttribute('aria-pressed', on); } return true;
}
const nextL = (n, one) => (n ? `<span>${n}${one} 골랐습니다. 다음</span>` : '고르지 않고 다음');
function pickPage(y) {
  const s = Math.max(1, Math.min(8, +y || 1)), t = DR ||= (() => { const o = T.loadT(); return o ? { ...blank(), ...JSON.parse(JSON.stringify(o)) } : blank(); })(), R = C.ROOT(), go = n => { location.hash = n > 8 ? '#/acts/me' : `#/acts/pick/${n}`; };
  if (s < 3) { const p = s === 1; R.innerHTML = `<div class="bq"><div class="in"><section class="es pk"><p class="st"><span>${s} / 8</span></p><h1>${p ? '언젠가 꼭 서 보고 싶은 풍경' : '살면서 한 번은 해 보고 싶은 일'}</h1><p class="sub">${p ? '보자마자 마음이 먼저 가는 사진을 고르십시오. 몇 장이든 좋습니다' : '아직 못 해 봤어도 좋습니다. 몇 개든 고르십시오'}</p>${p ? picGrid(t) : `<div data-acg>${actGrid(t)}</div>`}</section><div class="ebts stick"><button class="bt" data-nx>${nextL(p ? t.p.length : t.a.length, p ? '장' : '개')}</button></div></div></div>`;
    R.firstElementChild.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('nx' in b.dataset) return go(s + 1); if (toggle(t, b.dataset, b)) R.querySelector('[data-nx]').innerHTML = nextL(p ? t.p.length : t.a.length, p ? '장' : '개'); }; wire(R); return; }
  const [k, n, id] = T.ASKS[s - 3]; R.innerHTML = `<div class="bq"><div class="qb"><img src="${C.E(C.thumb(B.E.u[id], C.wide() ? 1920 : 960))}" alt=""${k === 'dawn' ? ' class="dw"' : ''}><div class="pr" aria-hidden="true">${T.ASKS.map((_, i) => `<i class="${i <= s - 3 ? 'on' : ''}"></i>`).join('')}</div><div class="q"><h1>${n}</h1><div class="an">${ansB(t, k)}</div></div></div></div>`;
  let w = 0; R.firstElementChild.onclick = e => { const b = e.target.closest('[data-tq]'); if (!b || w) return; toggle(t, b.dataset, b); w = 1; setTimeout(() => { if (s === 8) { T.saveT(t); DR = null; } go(s + 1); }, C.calm() ? 0 : 260); }; const nx = T.ASKS[s - 2]; if (nx) new Image().src = C.thumb(B.E.u[nx[2]], C.wide() ? 1920 : 960);
}
const AQ = /수족관|아쿠아리움|오셔나리움|아쿠아플라넷|aquarium|oceanari/i, whyI = (t, i) => (B.a(i) === 'museum' && !AQ.test(B.X.r[i][1]) ? '' : T.whyAct(t, B.a(i)));
/* 취향에 맞는 곳: 고른 종목 · 고른 날 GO · 싫음은 빼기. 종목과 나라를 번갈아 놓음 */
async function match(t) {
  const w = T.weights(t), X = B.X, main = new Set(T.mainActs(t).filter(a => w[a])), K = Object.keys(w).sort((a, b) => main.has(b) - main.has(a) || w[b] - w[a]), free = t.q.fee === -1 ? await FREE() : null, far = t.q.fly === -1 ? await home() : null, by = new Map(K.map(a => [a, []]));
  X.r.forEach((r, i) => { const L = by.get(X.a[r[3]]); if (!L || !(r[6] & 8192) || r[6] & 1 << 19 || r[4] == null || B.bad.has(X.z[r[2]][1]) || B.skip.has(r[0]) || /반딧불/.test(r[1])) return; if (far && C.km(far[0], far[1], r[4], r[5]) > 5000) return; L.push(i); });
  const aq = t.p.includes('aqua') && !t.a.includes('museum'), Q = K.map(a => { const L = by.get(a).sort((p, q) => (aq && a === 'museum' ? AQ.test(X.r[q][1]) - AQ.test(X.r[p][1]) : 0) || (free ? free.has(q) - free.has(p) : 0) || B.ds.has(q) - B.ds.has(p) || isGi(q) - isGi(p) || wkN(q) - wkN(p) || p - q), h = new Map(); L.slice(0, 400).forEach(i => { const c = B.cc(i); (h.get(c) || h.set(c, []).get(c)).push(i); }); const o = []; for (; h.size;) for (const [c, l] of h) { o.push(l.shift()); if (!l.length) h.delete(c); } return o.concat(L.slice(400)); }).filter(l => l.length);
  const o = [], last = []; for (let n = 0; Q.some(l => l.length); n++) { const l = Q[n % Q.length]; if (!l.length) continue; let j = l.slice(0, 8).findIndex(i => !last.includes(B.cc(i))); if (j < 0) j = 0; const [i] = l.splice(j, 1); last.push(B.cc(i)); if (last.length > 3) last.shift(); o.push(i); }
  /* 그날 GO인 곳(비가 좋음이면 주의도). 비가 싫음이면 앞쪽은 비 확률 50% 미만만 */
  const ok0 = o.filter(i => !B.days.length || isGi(i) || (t.q.rain === 1 && code(i) === 'h')); let top = null;
  /* 별칭을 만든 종목이 첫 두 줄(나라는 서로 다르게), 그 뒤는 섞은 순서 그대로 */
  const mv = ok0.filter(i => main.has(B.a(i))), m1 = mv.slice(0, 1).concat(mv.slice(1).filter(i => B.cc(i) !== B.cc(mv[0])).slice(0, 1)), ok = [...m1, ...ok0.filter(i => !m1.includes(i))];
  if (t.q.rain === -1 && B.days.length && ok.length > 3) { const c = ok.slice(0, 24), day = B.days[B.k], late = new Promise(z => setTimeout(z, 7000)); top = Promise.all(c.map(i => Promise.race([C.PV(C.fromIdx(X, i), day).catch(() => null), late]))).then(v => { const dry = c.filter((_, n) => v[n] && (v[n].in || (v[n].g === 1 && +(/비 (\d+)%/.exec(v[n].f || '')?.[1] ?? 0) < 50))); return (dry.length > 2 ? dry : ok).slice(0, 5); }); }
  return { L: o, ok, top, miss: main.size > 0 && !mv.length && ok.length > 0, far: !!far, free: !!free };
}
async function home() { try { const z = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop().replace(/_/g, ' ').toLowerCase(), c = (await C.CITY()).filter(r => String(r[2] || '').toLowerCase() === z).sort((a, b) => b[12] - a[12])[0]; return c ? [c[8], c[9]] : null; } catch { return null; } }
const how = t => ['고르신 풍경과 활동에 맞는 곳 가운데 그날 GO인 곳을 보여 드립니다', ...T.whys(t), '판정과 안전 기준은 취향에 따라 바뀌지 않습니다'];
const enc = t => { const m = (all, l) => all.reduce((s, k, i) => s + (l.includes(k) ? 2 ** i : 0), 0).toString(36), A = T.ACTG.flatMap(g => g[2].map(a => a[0])); return [m(T.PICS.map(p => p[0]), t.p), m(A, t.a), T.ASKS.map(a => (t.q[a[0]] ?? 0) + 1).join('')].join('.'); };
const dec = s => { const [p, a, q] = String(s).split('.'), b = (all, v) => { const n = parseInt(v, 36) || 0; return all.filter((_, i) => Math.floor(n / 2 ** i) % 2); }; if (!/^[012]{6}$/.test(q || '')) return null; return { p: b(T.PICS.map(x => x[0]), p), a: b(T.ACTG.flatMap(g => g[2].map(x => x[0])), a), n: [], q: Object.fromEntries(T.ASKS.map((x, i) => [x[0], +q[i] - 1])) }; };
async function mePage(y, shared) {
  const t = shared || T.loadT(), R = C.ROOT(), run = run0; if (!t) return location.replace('#/acts/pick'); const m = await match(t); if (run !== run0) return; const nick = C.E(T.nickOf(t, lang())), P = t.p.map(k => T.PICS.find(p => p[0] === k)).filter(Boolean), cv = P[0]?.[4] || 'w8d56c6c5';
  if (y === 'all') return listPage({ n: `<span data-noi18n>${nick}</span>`, sub: `<span>${C.NN(m.L.length)}곳의 이번 주 판정입니다</span>`, img: C.thumb(B.E.u[cv], 1920), L: m.L, keep: 1, back: '#/acts/me' });
  const tri = [...new Set([...P.map(p => p[4]), 'w8d56c6c5', 'wae6516f9', 'wfcad1bde'])].slice(0, 3), vl = (a, c, x) => `<div class="vl"><b>${a}${x ? `<small>${x}</small>` : ''}</b><em>${VW(c)}</em></div>`, dt = dn(B.days[B.k] || C.D());
  R.innerHTML = `<div class="bq"><div class="in"><section class="rs"><p class="sub">${shared ? '친구의 취향' : '내 취향'}</p><h1 data-noi18n>${nick}</h1><div class="p2"><div class="tri">${tri.map(i => `<img src="${C.E(C.thumb(B.E.u[i], 960))}" alt="">`).join('')}</div><div>${P.map(p => vl(p[1], 'g')).join('')}${t.a.map(a => vl(T.actName(a), 'g')).join('')}${T.ASKS.map(a => vl(a[3], { 1: 'g', 0: 'h', [-1]: 'x' }[t.q[a[0]] ?? 0], a[4].find(o => o[0] === (t.q[a[0]] ?? 0))[1])).join('')}</div></div></section>
    <section class="es"><h2>지금 떠나도 좋은 곳</h2><p class="sub">${dt}</p>${m.miss ? '<p class="sub">이날은 별칭에 맞는 GO가 없어 그다음으로 맞는 곳을 보여 드립니다</p>' : ''}</section>${m.ok.length ? `<div class="els" id="ex-top">${m.top ? '<p class="none">비 예보를 확인하고 있습니다</p>' : m.ok.slice(0, C.wide() ? 5 : 3).map(i => row(i, whyI(t, i))).join('')}</div>` : '<p class="none">이날은 맞는 곳이 없습니다. 취향을 더 고르시거나 날짜를 바꿔 보십시오</p>'}
    ${m.L.length > 3 && !shared ? `<div class="ebts"><a class="bt l" href="#/acts/me/all"><span>${C.NN(m.L.length)}곳 모두 보기</span></a></div>` : ''}
    ${shared ? '<div class="ebts two"><a class="bt" href="#/acts/pick">내 취향 고르기</a></div>' : `<section class="es how"><h2>이렇게 고른 이유</h2><ul>${how(t).map(x => `<li>${x}</li>`).join('')}</ul></section><div class="ebts two"><a class="bt l" href="#/acts/edit">취향 바꾸기</a><button class="bt" data-shr>친구에게 보내기</button></div><p class="sub ft0" id="ex-sv">고른 내용은 이 기기에 저장됩니다. 로그인하면 다른 기기에서도 이어집니다</p>`}<div class="sp"></div></div></div>`;
  m.top?.then(L => { const b = R.querySelector('#ex-top'); if (b && run === run0) { b.innerHTML = L.slice(0, C.wide() ? 5 : 3).map(i => row(i, whyI(t, i))).join(''); wire(b); } });
  wire(R); R.firstElementChild.onclick = async e => { const b = e.target.closest('button'); if (!b) return;
    if ('shr' in b.dataset) { const u = `${location.origin}/${location.search.includes('lang=') || ko() ? '' : `?lang=${lang()}`}#/acts/t-${enc(t)}`, x = T.nickOf(t, lang()); try { if (navigator.share) await navigator.share({ title: 'GONOGO', text: x, url: u }); else { await navigator.clipboard.writeText(`${x} ${u}`); C.say('주소를 복사했습니다'); } } catch { /* 닫음 */ } } };
}
function editPage() {
  const t = T.loadT(), R = C.ROOT(); if (!t) return location.replace('#/acts/pick'); t.n ||= []; const head = () => `<h1 data-noi18n>${C.E(T.nickOf(t, lang()))}</h1>`;
  R.innerHTML = `<div class="bq ed"><div class="in"><section class="es pk"><p class="sub">내 취향 바꾸기</p><div id="ex-nk">${head()}</div><p class="sub">누르면 바로 저장됩니다</p></section>
    <section class="es"><h2>여행 장면</h2>${T.ASKS.map(([k, n]) => `<div class="ar"><b>${n}</b><div class="an">${ansB(t, k)}</div></div>`).join('')}</section>
    <section class="es"><h2>서 보고 싶은 풍경</h2>${picGrid(t)}</section><section class="es"><div data-acg>${actGrid(t)}</div></section>
    <div class="ebts two"><a class="bt" href="#/acts/me">취향에 맞는 곳 보기</a></div><div class="ebts two"><button class="bt l" data-re>처음부터 다시 고르기</button><button class="bt l" data-del>취향 지우기</button></div><div class="sp"></div></div></div>`;
  wire(R); R.firstElementChild.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('re' in d) { DR = blank(); location.hash = '#/acts/pick'; return; }
    if ('del' in d) { T.clearT(); DR = null; C.say('취향을 지웠습니다'); location.hash = '#/acts'; return; } if (toggle(t, d, b)) { T.saveT(t); R.querySelector('#ex-nk').innerHTML = head(); } };
}

/* 첫 화면 한 칸(12-24 대표 '로그인하면 취향을 자동으로, 지금은 내가 선택할 때만 나오잖아'): 취향이 있으면 맞는 GO, 없으면 성향 테스트로 가는 줄 */
export async function homeRow(ctx, el, day) {
  C = ctx; const t0 = T.loadT(), [, E0] = await Promise.all([exCss(C.VQ), t0 ? base() : C.J(`/data/nh/ex.json?v=${C.VQ}`)]); if (!C.alive() || !el.isConnected) return; const t = t0 && T.loadT();   // 취향이 없으면 사진 세 장만 필요: 4만 곳 목록을 받지 않음(12-26)
  if (!t) { el.innerHTML = `<a class="tmi" href="#/acts/pick"><span class="t3">${['canal', 'spa', 'cliff'].map(k => `<img src="${C.E(C.thumb((E0?.u || B.E.u)[T.PICS.find(p => p[0] === k)[4]], 250))}" alt="">`).join('')}</span><span><b>여행 성향 테스트</b><small>여덟 장면에 답하면 어울리는 곳을 찾아 드립니다</small></span>${C.I('caret-right')}</a>`; return; }
  const m = await match(t); let L = [...new Set([...(await m.top || []), ...m.ok])].slice(0, 12); await recheck(L, B.k); L = L.filter(i => isGi(i) || (t.q.rain === 1 && code(i) === 'h')).slice(0, 8); if (L.length > 1) L.length -= L.length % 2; if (!C.alive() || !el.isConnected) return;
  el.innerHTML = `<div class="hd"><h2 data-noi18n>${C.E(T.nickOf(t, lang()))}</h2><a class="lk" href="#/acts/me">취향 결과 보기</a><p class="sub"><span>${day} 떠나도 좋은 곳을 취향대로 골랐습니다</span></p></div>${L.length ? `<div class="cg">${L.map(i => C.card(C.fromIdx(B.X, i), code(i))).join('')}</div>` : '<p class="sub">이날은 취향에 맞는 GO가 없습니다. 날짜를 바꿔 보십시오</p>'}`; C.wireN(el);
}

/* ---------- 들어오는 곳 ---------- */
export async function explore(ctx, x, y) {
  C = ctx; const run = ++run0; io?.disconnect(); q.length = 0; await Promise.all([exCss(C.VQ), base()]); if (!C.alive() || run !== run0) return;
  if (!x) return tasteTab(); if (x === 'nation') return nationTab(y); if (x === 'pick') return pickPage(y); if (x === 'edit') return editPage(); if (x === 'me') return mePage(y);
  if (/^t-/.test(x)) { const t = dec(x.slice(2)); return t ? mePage('', t) : location.replace('#/acts/pick'); }
  if (/^c-[A-Z]{2}$/.test(x)) return nationPage(x.slice(2), y); if (B.E.g[x]) return groupPage(x, y); location.replace('#/acts');
}
/* 날짜 줄과 필터 누르기(목록을 떠나도 하나만 붙어 있음) */
document.addEventListener('click', e => {
  const b = e.target.closest?.('.bq [data-xd],.bq [data-xf]'); if (!b || !C?.ROOT()?.contains(b)) return; const d = b.dataset;
  if (d.xd != null) { const y = scrollY; B = { ...B, k: +d.xd, out: false }; C.setDay(B.days[B.k]); listPage(LIST); scrollTo(0, y); return; }
  if (d.xf === 'go') { F.go = F.go ? 0 : 1; return rows(); } filterSheet(d.xf);
});

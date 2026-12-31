/* 2027 새해 맞이(12-29 대표 지시): 첫 화면 띠와 카드 줄, 전체 목록(#/newyear). 자료 data/nh/ny27.json ← tools/ny27.py
   t 새해가 되는 순간(그곳 0시, 분) · e 목록에서 빠지는 때 · r 해 뜨는 순간. 날짜가 지나면 저절로 사라짐: 1월 2일부터는 띠도 칸도 안 나옴 */
const MIN = 6e4, now = () => Date.now() / MIN, p2 = n => String(n).padStart(2, '0');
const at = x => x.r || x.s || x.t;
const LGI = () => ({ ko: 0, en: 1, ja: 2, zh: 3, es: 4 })[(window.__lang || 'ko').slice(0, 2)] ?? 1;
const nm = x => x.n[LGI()] || x.n[1] || x.n[0], KST = () => new Date().getTimezoneOffset() === -540;
let sub = 'c';   // c 불꽃·카운트다운, r 해돋이
const load = c => c.J(`/data/nh/ny27.json?v=${c.VQ}`).then(d => { const t = now(); return d.L.filter(x => x.e > t); }).catch(() => []);
const when = x => { const d = new Date(at(x) * MIN), m = d.getMonth() + 1; return `<span>${KST() ? '한국 시각' : '내 시각'} ${m}월 ${d.getDate()}일 ${p2(d.getHours())}:${p2(d.getMinutes())}</span>`; };
const order = L => { const t = now(); return [...L].sort((a, b) => (at(a) < t) - (at(b) < t) || at(a) - at(b) || a.b - b.b); };
const of = (L, k) => L.filter(x => (k === 'r') === !!x.r);
/* 첫 화면 카드: 이미 지난 곳은 뒤로, 세계적인 행사부터 한 나라 두 곳까지(한국은 네 곳) 고른 뒤 시간 순서로 */
const mix = (P, n) => { const c = {}, o = []; for (const b of [1, 2, 3]) for (const x of P) { if (x.b !== b || o.length >= n) continue; const m = x.c === '한국' ? 4 : 2; if ((c[x.c] || 0) >= m) continue; c[x.c] = (c[x.c] || 0) + 1; o.push(x); } const k = new Set(o); return P.filter(x => k.has(x)); };
/* 띠에 쓰는 말: 내 시계로 새해까지 남은 시간, 새해가 돌기 시작하면 다음 차례 */
function line(L) {
  const t = now(), C = order(of(L, 'c')), first = Math.min(...C.map(x => x.t)), nx = C.find(x => x.t > t), me = new Date(2027, 0, 1) / MIN - t, hm = m => (m >= 1440 ? `${Math.floor(m / 1440)}일 ${Math.floor(m % 1440 / 60)}시간` : m >= 60 ? `${Math.floor(m / 60)}시간 ${Math.floor(m % 60)}분` : `${Math.max(1, Math.ceil(m))}분`);
  if (t >= first && nx) return [`<span>다음 새해는 ${hm(nx.t - t)} 뒤</span>`, `<span data-noi18n>${nm(nx).replace(/</g, '&lt;')}</span>`];
  if (me > 0) return [`<span>새해까지 ${hm(me)}</span>`, `<span>전 세계 새해 행사 ${L.length}곳</span>`];
  return ['<span>2027년 새해입니다</span>', `<span>오늘까지 볼 수 있는 곳 ${L.length}곳</span>`];
}
/* 1-1 대표 '왜 밖에 보이는 거랑 들어가면 달라': 카드는 12월 31일, 장소 화면은 보는 사람의 오늘(1월 1일)로 열렸음 → 둘 다 그곳의 오늘. 누를 때 그 날짜를 넘김(app.js 가 ac:od 를 읽음) */
const dayOf = x => (x.r || x.t <= now() ? '2027-01-01' : '2026-12-31');
const wireDay = (el, L) => { el.onclick = e => { const a = e.target.closest('[data-ny]'), x = a && L.find(q => q.i === a.dataset.ny); if (!x) return; try { const o = JSON.parse(sessionStorage.getItem('ac:od') || '{}'); o[x.i] = dayOf(x); sessionStorage.setItem('ac:od', JSON.stringify(o)); } catch { /* */ } }; };
const vcode = async (c, L) => { const [P, X] = await Promise.all([c.PRE().catch(() => null), c.IDX().catch(() => null)]); if (!P || !X) return () => ''; X.pos ||= new Map(X.r.map((q, i) => [q[0], i])); return x => { const s = P.d?.[dayOf(x)]; return s?.[X.pos.get(x.i)] || ''; }; };
const GOW = { g: '<b class="gt" data-noi18n>GO</b>', i: '<b class="gt" data-noi18n>GO</b>', h: '<b class="gt so2">주의</b>', x: '<b class="gt no" data-noi18n>NO-GO</b>' };
const pic = (c, x, w) => (x.p ? `<img src="${c.E(c.thumb(x.p, w))}" alt="" loading="lazy" decoding="async">` : '');
const cardH = (c, x) => `<a class="cd" href="#/w/${x.i}" data-ny="${x.i}"><span class="pw"><span class="im">${pic(c, x, 500)}</span><span class="vv"></span></span><b class="t" data-noi18n>${c.E(nm(x))}</b><small><span>${c.E(x.c)}</span></small><span class="rs">${at(x) <= now() && !x.r ? '<span>지금 새해입니다</span>' : when(x)}</span></a>`;
async function verdicts(c, el, L) { const f = await vcode(c, L); if (!el.isConnected) return; for (const a of el.querySelectorAll('[data-ny]')) { const x = L.find(q => q.i === a.dataset.ny), g = GOW[f(x)]; if (g) a.querySelector('.vv').innerHTML = g; } }
/* 첫 화면: 검색창 밑 띠 + 창문 밑 카드 줄 */
export async function home(c, bar, sec) {
  const L = await load(c); if (!c.alive() || !bar?.isConnected || !L.length) return;
  const paint = () => { const [a, b] = line(L.filter(x => x.e > now())); bar.innerHTML = `<a class="nyb" href="#/newyear"><b>${a}</b>${b}</a>`; }; paint(); bar.parentNode.classList.add('nyon');
  const iv = setInterval(() => (bar.isConnected ? paint() : clearInterval(iv)), 30000);
  const draw = () => {
    if (!of(L, sub).length) sub = sub === 'c' ? 'r' : 'c'; const A = order(of(L, sub)), P = A.filter(x => x.p), S = mix(P, 24);
    sec.innerHTML = `<div class="hd"><h2>새해를 맞으러 가는 곳</h2><a class="lk" href="#/newyear">모두 보기</a></div><div class="kt nyt">${[['c', '불꽃·카운트다운'], ['r', '1월 1일 해돋이']].filter(k => of(L, k[0]).length).map(([k, t]) => `<button type="button" data-nyk="${k}" class="${k === sub ? 'on' : ''}"><span>${t}</span></button>`).join('')}</div><p class="sub nys">${sub === 'c' ? '새해가 먼저 오는 순서입니다. GO는 그곳의 오늘 날씨로 봤습니다' : '해가 먼저 뜨는 순서입니다. GO는 1월 1일 날씨로 봤습니다'}</p><div class="nyr">${S.map(x => cardH(c, x)).join('')}</div>`;
    sec.querySelectorAll('[data-nyk]').forEach(b => { b.onclick = () => { sub = b.dataset.nyk; draw(); }; }); verdicts(c, sec, L);
  }; wireDay(sec, L); sec.hidden = false; draw();
}
/* 전체 목록 */
export async function page(c) {
  const R = c.ROOT(); const L = await load(c); if (!c.alive()) return; document.title = '2027 새해 불꽃놀이와 해돋이 · GONOGO';
  if (!L.length) { R.innerHTML = '<section class="sec"><h1>2027 새해 맞이</h1><p class="sub">새해 행사가 모두 끝났습니다</p><p><a class="lk" href="#/find">오늘 갈 만한 곳 보기</a></p></section>'; return; }
  const draw = () => {
    if (!of(L, sub).length) sub = sub === 'c' ? 'r' : 'c'; const A = order(of(L, sub)), G = new Map(), [a] = line(L);
    for (const x of A) { const k = x.r ? x.c : at(x); (G.get(k) || G.set(k, []).get(k)).push(x); }
    R.innerHTML = `<section class="sec nyp"><h1>2027 새해 맞이</h1><p class="sub">${a}</p><div class="kt nyt">${[['c', '불꽃·카운트다운'], ['r', '1월 1일 해돋이']].filter(k => of(L, k[0]).length).map(([k, t]) => `<button type="button" data-nyk="${k}" class="${k === sub ? 'on' : ''}"><span>${t}</span> <i>${of(L, k).length}</i></button>`).join('')}</div>${[...G].map(([k, V]) => `<h2 class="nyh">${V[0].r ? `<span>${c.E(k)}</span>` : at(V[0]) <= now() ? '<span>지금 새해입니다</span>' : when(V[0])}</h2><div class="nyl">${V.map(x => `<a class="nyw" href="#/w/${x.i}" data-ny="${x.i}"><span class="im">${pic(c, x, 330)}</span><span class="tx"><b data-noi18n>${c.E(nm(x))}</b><small><span>${c.E(x.c)}</span></small>${x.r ? `<small><span>해 뜨는 시각 ${x.h}</span></small>` : ''}</span><span class="vv"></span></a>`).join('')}</div>`).join('')}<p class="sub nys">행사는 날씨와 현장 사정으로 바뀔 수 있습니다. 떠나기 전에 공식 안내를 확인하십시오</p></section>`;
    R.querySelectorAll('[data-nyk]').forEach(b => { b.onclick = () => { sub = b.dataset.nyk; draw(); scrollTo(0, 0); }; }); verdicts(c, R, L);
  }; wireDay(R, L); draw(); window.__hideSplash?.();
}

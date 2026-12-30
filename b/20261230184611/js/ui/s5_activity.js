/* 5차 활동 화면(12-16 사용자 확정 a5): #/activities 종목 목록, #/activity/<종목> 허브.
   시안: reports/GONOGO 디자인 시안 5차 핵심 화면 (2026-12-16)/만져보기/activity/a5 (+ 대응표.md a5 절).
   목록 = 포스터 선반(바다·하늘·땅) + '이어 보기' 대표 사진 + [포스터 | 오늘] 전환. 오늘 = 종목마다 오늘 가장 좋은 곳·판정·좋은 시간 막대·4곳 칸·장소 수. PC 왼쪽 사이드바.
   허브 = 큰 사진·이름·잉크 '조건 보기' + [사진 | 문서] 전환, 오늘 사진 카드 줄, 메뉴 8 → 장소 → 배우기 → 안전 → 장비 → 계산 → 기록. 문서 = 경로·표지·속성 표·오늘 표·메뉴 펼침.
   '오늘' 판정은 예전 허브 '오늘'(찜 목록 → 마지막으로 본 곳 → 추천, 4곳)과 같은 고르기·같은 계산(judgeFrom)을 종목마다 쓴다. 보이는 것부터 4개씩 천천히 받는다.
   app.js 안의 것(화면 틀·자료 받기·판정)은 C(ctx)로 받는다. 하위 화면 #/activity/<종목>/<메뉴> 는 그대로이고 여기서는 링크만 건다. */

let C = null;
const LVK = ['ok', 'fair', 'warn', 'bad'];
const GKEY = { 바다: 'sea', 하늘: 'sky', 땅: 'land' };
const LS = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* 저장 못 해도 화면은 돈다 */ } },
};
const SS = {
  get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* */ } },
};
const K_MODE = 'ac:s5:actMode', K_HUB = 'ac:s5:hubView', K_LAST = 'ac:s5:lastAct', K_SHUT = 'ac:s5:sideShut', K_OPEN = 'ac:s5:docOpen:';
const MQ = typeof matchMedia === 'function' ? matchMedia('(min-width: 900px)') : null;
const isPC = () => !!MQ?.matches;
let mqOff = null;
function onDevice(fn) { if (mqOff) mqOff(); if (!MQ) return; const h = () => fn(); MQ.addEventListener('change', h); mqOff = () => MQ.removeEventListener('change', h); }

/* ---------- 자료: 4개씩 받기(보이는 것부터 부르면 먼저 줄에 선다) ---------- */
let running = 0;
const queue = [];
function pump() {
  while (running < 4 && queue.length) {
    const [fn, ok, no] = queue.shift(); running++;
    Promise.resolve().then(fn).then(ok, no).finally(() => { running--; pump(); });
  }
}
const lim = fn => new Promise((ok, no) => { queue.push([fn, ok, no]); pump(); });

const word = (a, lv) => ['GO', 'GO', '주의', 'NO-GO'][lv] || '';   // 판정 낱말은 셋(12-23)
const shortName = p => String(p.name).replace(/\s*\([^)]*\)/g, '').trim() || p.name;
const lastPlace = a => { const id = LS.get(`ac:cplace:${a.id}`); return id ? C.placeById(id) || null : null; };
/* 12-25 피클: 옛 활동 화면에만 남은 옛 장소 수(프리다이빙 69곳)와 옛 판정 말을 없애고 새 목록(#/act/…) 하나로. 드론은 새 목록이 없어 그대로 */
export const NEWA = { diving: 'freedive', scuba: 'scuba', surf: 'surf', astrophoto: 'stars', paraglide: 'paraglide', skydive: 'skydive', hike: 'hike', fishing: 'fish', camping: 'camp', aviation: 'flight' };
const countOf = a => C.PLACES.filter(p => !p.custom && !C.noJudge(p) && C.fits(a, p)).length;
const toH = t => { const m = /^(\d+):(\d+)$/.exec(t || ''); return m ? +m[1] + +m[2] / 60 : null; };
function spansOf(f, t) {
  const s = toH(f), e = toH(t); if (s == null || e == null) return [];
  return (e > s ? [[s, e]] : [[s, 24], [0, e]]).filter(x => x[1] > x[0]);
}
/* 예전 허브 '오늘'과 같은 4곳: 찜 목록 → 마지막으로 본 곳 → 추천(등록 장소 앞 6곳) */
function picks(a) {
  const seen = new Set(), pick = [];
  const add = p => { if (p && !seen.has(p.id) && C.fits(a, p) && pick.length < 4) { seen.add(p.id); pick.push(p); } };
  C.favs().forEach(f => add(C.placeById(f.id)));
  add(lastPlace(a));
  C.PLACES.filter(p => C.fits(a, p) && !p.custom).slice(0, 6).forEach(add);
  return pick;
}
function judgeOne(a, p, d) {
  const r = C.judgeFrom(d, a, p);
  if (!r?.best) return { p, none: true };
  const lv = r.best.level, f = C.hhmm(r.best.from, d.offset), t = C.hhmm(r.best.to, d.offset);
  return { p, lv, time: lv >= 3 ? '하루 종일 나쁨' : `${f}~${t}`, spans: lv >= 3 ? [] : spansOf(f, t) };
}
const TD = new Map();
function todayOf(a) {
  const ps = picks(a), key = `${a.id}|${ps.map(p => p.id).join(',')}`, hit = TD.get(key);
  if (hit && Date.now() - hit.t < 10 * 60e3) return hit.p;
  const pr = Promise.all(ps.map(p => lim(() => C.loadPlace(p)).then(d => judgeOne(a, p, d), () => ({ p, err: true }))))
    .then(rows => { const ok = rows.filter(x => x.lv != null), best = ok.length ? ok.reduce((m, x) => (x.lv < m.lv ? x : m), ok[0]) : null; return { rows, best }; });
  TD.set(key, { t: Date.now(), p: pr });
  return pr;
}
/* 마지막으로 본 장소의 지금 판정과 값(타일 움직임에 씀). 예전 활동 타일과 같은 계산 */
function liveOf(a) {
  const p = lastPlace(a); if (!p) return null;
  return lim(() => C.loadPlace(p)).then(d => {
    const r = C.judgeFrom(d, a, p), n = r?.now || r?.h;
    return { p, d, n, lv: n ? n.level : null };
  });
}
function setMotion(el, a, d, n) {
  const v = d.v, i = n?.i ?? 0, k = el.dataset.kind, clamp = x => Math.max(0, Math.min(1, x));
  if (!v) return;
  if (k === 'wind') { el.dataset.v = clamp((a.id === 'drone' ? v.wind120?.[i] ?? v.wind?.[i] : v.wind?.[i]) / 14); el.dataset.dir = v.windDir?.[i] ?? 270; }
  else if (k === 'waves') el.dataset.v = clamp((v.swell?.[i] ?? v.wave?.[i] ?? 0.5) / 2.5);
  else if (k === 'sea') { el.dataset.v = clamp((v.current?.[i] ?? 0.1) / 0.6); el.dataset.dir = v.currentDir?.[i] ?? 90; }
  else if (k === 'stars') el.dataset.v = clamp(1 - (v.cloud?.[i] ?? 0) / 100);
  else if (k === 'cloud') el.dataset.v = clamp((v.cloudLow?.[i] ?? 30) / 100);
}

/* ---------- 작은 부품 ---------- */
const I = n => C.icon(n);
const E = s => C.esc(s ?? '');
const groups = () => C.GROUPS.map(([g, ids]) => ({ k: GKEY[g] || g, name: g, acts: ids.map(C.activityById).filter(a => a?.ready) })).filter(g => g.acts.length);
const groupOf = a => groups().find(g => g.acts.some(x => x.id === a.id));
const cover = (a, li) => `img/covers/${a.id}.jpg?v=${C.BUILD}`;
const wideOf = (a, li, im) => { const w = li?.covers?.[`${a.id}-wide`]; if (w) return { url: `${w}?v=${C.BUILD}`, own: true }; const c = im?.covers?.[a.id]; return c ? c : { url: cover(a), own: true }; };
const seg = (label, key, cur, opts) => `<span class="seg s5-seg" role="group" aria-label="${label}">${opts.map(([v, ic, t]) => `<button type="button" class="${cur === v ? 'on' : ''}" data-${key}="${v}" aria-pressed="${cur === v}">${I(ic)}<span>${t}</span></button>`).join('')}</span>`;
const vword = (a, lv, full) => `<b class="v-${LVK[lv]}">${['GO', 'GO', '주의', 'NO-GO'][lv] || ''}</b>`;
function shelf(title, small, inner, { cls = '', id = '', more = '' } = {}) {
  const arr = isPC() ? `<span class="s5-arr" role="group" aria-label="옆으로 넘기기"><button type="button" aria-label="이전" data-dir="-1">${I('caret-left')}</button><button type="button" aria-label="다음" data-dir="1">${I('caret-right')}</button></span>` : '';
  return `<section class="s5-shelf ${cls}"${id ? ` id="${id}"` : ''}><div class="s5-head"><h2 class="s5-h">${title}</h2>${small != null && small !== '' ? `<small>${small}</small>` : ''}${more}${arr}</div><div class="s5-rail">${inner}</div></section>`;
}
const nophoto = () => `<span class="s5-nophoto">${I('camera')}<span>사진을 기다립니다</span></span>`;
const dbar = r => `<span class="s5-dbar${r && r.lv != null && !r.spans.length ? ' bad-all' : ''}">${r && r.lv != null ? r.spans.map(([s, e]) => `<i style="left:${(s / 24 * 100).toFixed(2)}%;width:${((e - s) / 24 * 100).toFixed(2)}%;background:var(--${LVK[r.lv]})"></i>`).join('') : ''}</span>`;
const quad = (a, res) => `<span class="s5-quad" aria-label="오늘 장소 4곳 판정">${res ? res.rows.map(r => `<i title="${E(shortName(r.p))} ${r.lv != null ? E(word(a, r.lv)) : ''}" style="background:${r.lv != null ? `var(--${LVK[r.lv]})` : 'var(--cell)'}"></i>`).join('') : '<i></i><i></i><i></i><i></i>'}</span>`;
const vtag = (a, lv, full) => `<span class="s5-vtag ${LVK[lv]}">${word(a, lv)}</span>`;
function moveFoot(main) { const f = C.$app.querySelector(':scope > footer.foot'); if (f && main) main.append(f); }
function wireArrows(root) {
  root.querySelectorAll('.s5-arr button').forEach(b => { b.onclick = () => { const r = b.closest('.s5-shelf')?.querySelector('.s5-rail'); if (r) r.scrollBy({ left: r.clientWidth * 0.8 * +b.dataset.dir, behavior: 'smooth' }); }; });
}

/* ---------- PC 사이드바 ---------- */
function sideHtml(cur, feat) {
  const shut = SS.get(K_SHUT) || {}, lp = feat ? lastPlace(feat) : null;
  let h = lp ? `<a class="nrow last" href="#/activity/${feat.id}/conditions" data-side-last><span class="ic">${I('clock-counter-clockwise')}</span><span class="nm"><small>마지막으로 본 장소</small><span>${E(shortName(lp))}</span></span><span class="vt" data-side-lv>…</span></a>` : '';
  const all = groups().reduce((n, g) => n + g.acts.length, 0);
  h += `<a class="nrow${cur ? '' : ' on'}" href="#/activities"${cur ? '' : ' aria-current="page"'}><span class="ic">${I('squares-four')}</span><span class="nm">모든 종목</span><span></span><span class="n">${all}</span></a>`;
  for (const g of groups()) {
    h += `<div class="ngrp${shut[g.k] ? ' shut' : ''}"><button type="button" class="ngh" data-g="${g.k}" aria-expanded="${!shut[g.k]}">${I('caret-down')}<span>${E(g.name)}</span><span class="n">${g.acts.length}</span></button><div class="ngb">`;
    for (const a of g.acts) h += `<a class="nrow${cur === a.id ? ' on' : ''}" href="#/activity/${a.id}" data-side="${a.id}"${cur === a.id ? ' aria-current="page"' : ''}><span class="ic"><i class="cdot" style="background:${C.ACT_COLOR[a.id] || 'var(--fg3)'}"></i>${I(a.icon)}</span><span class="nm">${E(a.name)}</span><span class="vb" data-vb></span>${NEWA[a.id] ? '' : `<span class="n">${countOf(a)}</span>`}</a>`;
    h += '</div></div>';
  }
  const ng = C.PLACES.filter(p => C.inNogo(p) && !p.custom).length;
  if (ng) h += `<div class="nsep"></div><a class="nrow" href="#/nogo"><span class="ic">${I('prohibit')}</span><span class="nm"><span>갈 수 없는 곳</span><small>그 활동의 명소지만 들어갈 수 없는 곳</small></span><span></span><span class="n">${ng}</span></a>`;
  return `<aside class="s5-side" aria-label="종목"><div class="side-in">${h}</div></aside>`;
}
function wireSide(root, my, feat) {
  const side = root.querySelector('.s5-side'); if (!side) return;
  side.querySelectorAll('.ngh').forEach(b => { b.onclick = () => { const s = SS.get(K_SHUT) || {}, g = b.dataset.g; s[g] = !s[g]; SS.set(K_SHUT, s); b.parentNode.classList.toggle('shut', s[g]); b.setAttribute('aria-expanded', !s[g]); }; });
  const lastEl = side.querySelector('[data-side-lv]');
  if (lastEl && feat) liveOf(feat)?.then(x => { if (!C.stillHere(my) || !lastEl.isConnected) return; lastEl.className = `vt${x.lv != null ? ` v-${LVK[x.lv]}` : ''}`; lastEl.textContent = x.lv != null ? word(feat, x.lv) : '판정 없음'; }, () => { if (lastEl.isConnected) lastEl.textContent = '자료 없음'; });
  /* 막대 = 그 종목 오늘 4곳 중 가장 좋은 판정. 본문을 먼저 받고 뒤에 천천히 */
  const later = window.requestIdleCallback || (f => setTimeout(f, 600));
  later(() => {
    for (const g of groups()) for (const a of g.acts) {
      todayOf(a).then(res => {
        if (!C.stillHere(my)) return;
        const el = side.querySelector(`[data-side="${a.id}"] [data-vb]`); if (!el) return;
        if (res.best) { el.style.background = `var(--${LVK[res.best.lv]})`; el.title = `오늘 가장 좋은 판정: ${word(a, res.best.lv)}`; }
        else el.classList.add('none');
      });
    }
  });
}

/* ================= 종목 목록 ================= */
export async function activityList(ctx) {
  C = ctx; const my = C.nav();
  const [li, im] = await Promise.all([C.localImg().catch(() => ({})), C.loadImages().catch(() => null)]);
  if (!C.stillHere(my)) return;
  drawList(my, li, im);
  onDevice(() => { if (C.stillHere(my)) { const y = scrollY; drawList(my, li, im); scrollTo(0, y); } });
}

function featured() {
  const last = C.activityById(LS.get(K_LAST));
  if (last?.ready) return { a: last, cont: true };
  const all = groups().flatMap(g => g.acts), withPlace = all.find(a => lastPlace(a));
  if (withPlace) return { a: withPlace, cont: true };
  let home = null; try { home = JSON.parse(localStorage.getItem('ac:homeAct')); } catch { home = LS.get('ac:homeAct'); }
  return { a: (home && all.find(a => a.id === home)) || all[0], cont: false };
}

function drawList(my, li, im) {
  C.tilesStop?.();
  const pc = isPC(), mode = LS.get(K_MODE) === 'today' ? 'today' : 'poster', G = groups(), F = featured(), feat = F.a, fg = groupOf(feat);
  const n = G.reduce((s, g) => s + g.acts.length, 0);
  const W = wideOf(feat, li, im), flp = lastPlace(feat);
  let main = `<section class="s5-hero">
      <a class="himg atile" href="#/activity/${feat.id}" data-act="${feat.id}" data-kind="${C.TILE_KIND[feat.id] || 'wind'}" data-v="0.3" aria-label="${E(feat.name)}"><img src="${E(W.url)}" alt="" fetchpriority="high"><canvas aria-hidden="true"></canvas></a>
      <div class="info"><div class="tx"><span class="kick">${F.cont ? '<span>이어 보기</span> · ' : ''}<span>${E(fg?.name || '')}</span></span><h1 class="t-name">${E(feat.name)}</h1>${flp ? `<span class="live" data-live="${feat.id}"><i></i><span>${E(shortName(flp))}</span> · <span>확인 중…</span></span>` : `<span class="live">${E(C.TAGLINE[feat.id] || '')}</span>`}</div>
      <div class="cta"><a class="btn-ink" href="#/activity/${feat.id}">들어가기${I('arrow-right')}</a><span class="t-small">장소 ${countOf(feat)}곳</span></div></div>
      ${W.own ? '' : `<small class="s5-credit">${E(W.author || '')} · ${E(W.license || '')}</small>`}
    </section>
    <div class="s5-vhead"><h2>종목</h2><small>${n} · ${G.map(g => `<span>${E(g.name)}</span> ${g.acts.length}`).join(' · ')}</small>${seg('보기', 'mode', mode, [['poster', 'squares-four', '포스터'], ['today', 'sun-horizon', '오늘']])}</div>`;
  if (mode === 'poster') {
    const poster = a => { const lp = lastPlace(a);
      return `<a class="s5-poster" href="#/activity/${a.id}" data-act="${a.id}"><span class="pimg atile" data-act="${a.id}" data-kind="${C.TILE_KIND[a.id] || 'wind'}" data-v="0.3"><img src="${cover(a)}" alt="" loading="lazy"><canvas aria-hidden="true"></canvas></span>
        <b>${E(a.name)}</b>${lp ? `<span class="live" data-live="${a.id}"><i></i><span>${E(shortName(lp))}</span> · <span>확인 중…</span></span>` : `<span class="line">${E(C.TAGLINE[a.id] || '')}</span>`}</a>`; };
    G.forEach(g => { main += shelf(E(g.name), g.acts.length, g.acts.map(poster).join(''), { cls: 's5-posters', id: `g-${g.k}` }); });
  } else main += todayList(G, pc);
  if (!pc) { const ng = C.PLACES.filter(p => C.inNogo(p) && !p.custom).length;
    if (ng) main += `<section class="s5-shelf"><div class="s5-head"><h2 class="s5-h">갈 수 없는 곳</h2><small>${ng}</small></div><a class="pan s5-nogo" href="#/nogo"><span class="lead">${I('prohibit')}</span><span><b>그 활동의 명소지만 들어갈 수 없는 곳</b><small>금지 · 중단 · 여행 금지 권고</small></span>${I('caret-right')}</a></section>`; }
  C.frame('활동', `<div class="s5a s5-list${pc ? ' is-pc' : ''}">${pc ? sideHtml(null, F.cont ? feat : null) : ''}<div class="s5-main">${main}</div></div>`, { tab: 'acts' });
  const root = C.$app.querySelector('.s5a');
  moveFoot(root.querySelector('.s5-main'));
  wireArrows(root);
  if (pc) wireSide(root, my, F.cont ? feat : null);
  root.querySelectorAll('[data-mode]').forEach(b => { b.onclick = () => { LS.set(K_MODE, b.dataset.mode); const y = scrollY; drawList(my, li, im); scrollTo(0, y); }; });
  /* 누른 사진이 다음 화면 머리 사진으로 이어지게(예전 타일과 같은 화면 전환 이름) */
  root.querySelectorAll('a[href^="#/activity/"]').forEach(t => t.addEventListener('click', () => { root.querySelectorAll('img').forEach(x => (x.style.viewTransitionName = '')); const img = t.querySelector('img'); if (img) img.style.viewTransitionName = 'act-cover'; }));
  /* 사진 위 '지금 조건' 움직임(예전 활동 타일 tiles.js 그대로) + 마지막 장소의 지금 판정 */
  C.startTiles(root);
  const liveIds = [...new Set([...root.querySelectorAll('[data-live]')].map(x => x.dataset.live))];
  for (const id of liveIds) {
    const a = C.activityById(id), pr = liveOf(a); if (!pr) continue;
    pr.then(x => {
      if (!C.stillHere(my)) return;
      root.querySelectorAll(`[data-live="${id}"]`).forEach(el => {
        const last = el.lastElementChild, dot = el.querySelector('i');
        if (x.lv != null) { dot.style.background = `var(--${LVK[x.lv]})`; last.outerHTML = `<span>지금</span> <b class="v-${LVK[x.lv]}">${E(word(a, x.lv))}</b>`; }
        else last.textContent = '판정 없음';
      });
      root.querySelectorAll(`.atile[data-act="${id}"]`).forEach(el => setMotion(el, a, x.d, x.n));
      C.tilesRedraw?.();
    }, () => { root.querySelectorAll(`[data-live="${id}"]`).forEach(el => { el.lastElementChild.textContent = '자료 없음'; }); });
  }
  if (mode === 'today') wireToday(root, my);
}

/* '오늘' 보기 = Surfline 목록(PC 표 · 폰 줄). 값은 보이는 줄부터 받는다 */
function todayList(G, pc) {
  let h = '<p class="s5-tnote"><span>찜 목록 · 추천 4곳 기준</span></p>';
  const wait = '<span class="s5-wait">확인 중…</span>';
  if (pc) {
    h += `<section class="pan s5-tbl"><div class="tr thd"><span>종목</span><span>오늘 가장 좋은 곳</span><span>판정</span><span>좋은 시간</span><span>4곳</span><span>장소</span></div>`;
    G.forEach(g => {
      h += `<div class="tr tgrp" id="g-${g.k}"><b>${E(g.name)}</b><small>${g.acts.length}</small></div>`;
      g.acts.forEach(a => {
        h += `<a class="tr row" href="#/activity/${a.id}" data-trow="${a.id}"><span class="sp"><span class="th"><img src="${cover(a)}" alt="" loading="lazy"></span><span class="nm"><b>${E(a.name)}</b><small>${E(C.TAGLINE[a.id] || '')}</small></span></span>
          <span class="bp" data-f="place">${wait}</span><span data-f="tag"></span><span class="tm" data-f="time"><span></span>${dbar(null)}</span><span data-f="quad">${quad(a, null)}</span><span class="n">${countOf(a)}곳${I('caret-right')}</span></a>`;
      });
    });
    return h + '</section>';
  }
  G.forEach(g => {
    h += `<div class="s5-head sub" id="g-${g.k}"><h2 class="s5-h">${E(g.name)}</h2><small>${g.acts.length}</small></div><section class="pan"><ul class="s5-rows">`;
    g.acts.forEach(a => {
      h += `<li><a class="s5-srow" href="#/activity/${a.id}" data-trow="${a.id}"><span class="th"><img src="${cover(a)}" alt="" loading="lazy"></span>
        <span class="nm"><b>${E(a.name)}</b><small>${E(C.TAGLINE[a.id] || '')}</small></span>
        <span class="rt"><span data-f="quad">${quad(a, null)}</span><span data-f="tag"></span></span>
        <span class="bl"><span class="bt"><i data-f="dot"></i><span data-f="place">${wait}</span><span class="n">${countOf(a)}곳</span></span><span data-f="bar">${dbar(null)}</span></span></a></li>`;
    });
    h += '</ul></section>';
  });
  return h;
}
function wireToday(root, my) {
  const fill = (el, a, res) => {
    const b = res.best, f = k => el.querySelector(`[data-f="${k}"]`);
    f('quad').innerHTML = quad(a, res);
    if (!b) { f('place').innerHTML = res.rows.some(r => r.err) ? '자료 없음' : '판정 없음'; return; }
    const nm = `<span>${E(shortName(b.p))}</span>`;
    if (f('time')) { f('place').innerHTML = nm; f('tag').innerHTML = vtag(a, b.lv, true); f('time').innerHTML = `<span>${E(b.time)}</span>${dbar(b)}`; }
    else { f('place').innerHTML = `${nm} · <span>${E(b.time)}</span>`; f('tag').innerHTML = vtag(a, b.lv); f('bar').innerHTML = dbar(b); f('dot').style.background = `var(--${LVK[b.lv]})`; }
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    const el = e.target, a = C.activityById(el.dataset.trow);
    todayOf(a).then(res => { if (C.stillHere(my) && el.isConnected) fill(el, a, res); });
  }), { rootMargin: '200px 0px' });
  root.querySelectorAll('[data-trow]').forEach(el => io.observe(el));
}

/* ================= 종목 허브 ================= */
export async function activityHub(ctx, a) {
  C = ctx; const my = C.nav();
  LS.set(K_LAST, a.id);
  const J = u => C.getJSON(`${u}?v=${C.BUILD}`).catch(() => null);
  const [li, im, content, deep, guide] = await Promise.all([C.localImg().catch(() => ({})), C.loadImages().catch(() => null), J(`data/content/${a.id}.json`), J(`data/learn/${a.id}.json`), J(`data/gearguide/${a.id}.json`)]);
  if (!C.stillHere(my)) return;
  const H = hubData(a, li, im, content, deep, guide);
  drawHub(my, a, H);
  onDevice(() => { if (C.stillHere(my)) { const y = scrollY; drawHub(my, a, H); scrollTo(0, y); } });
}

function hubData(a, li, im, content, deep, guide) {
  const secs = C.sectionsOf(a.id).filter(s => !(NEWA[a.id] && s.id === 'spots')), S = id => secs.find(s => s.id === id);
  /* 장소: 장소 화면(spots)과 같은 목록을 대륙 → 나라로 */
  const ps = C.PLACES.filter(p => C.fits(a, p) || (p.acts || []).includes(a.id)), tree = {};
  for (const p of ps) { const c = C.contOf(p); (tree[c] ||= {})[p.region || '기타'] = ((tree[c] ||= {})[p.region || '기타'] || 0) + 1; }
  const regions = Object.keys(tree).map(c => ({ c, n: Object.values(tree[c]).reduce((x, y) => x + y, 0), countries: Object.entries(tree[c]).sort((x, y) => y[1] - x[1]) })).sort((x, y) => y.n - x.n).filter(() => !NEWA[a.id]);
  /* 배우기: 깊은 배우기(data/learn) 있으면 그것, 없으면 짧은 글(data/content) */
  let learn = [];
  if (deep?.tabs) learn = deep.tabs.flatMap(tb => tb.items.map((it, n) => ({ t: it.title, s: it.summary || '', img: li?.learn?.[`${a.id}:${tb.id}:${n}`] ? `${li.learn[`${a.id}:${tb.id}:${n}`]}?v=${C.BUILD}` : '', href: `#/activity/${a.id}/learn/${it.id}`, tab: tb.name })));
  else if (content?.learn) learn = content.learn.map((e, k) => ({ t: e.title, s: e.body?.[0] || '', img: im?.articles?.[a.id]?.learn?.[k]?.url || '', href: `#/activity/${a.id}/learn/${k}` }));
  const safety = (content?.safety || []).map((e, k) => ({ t: e.title, s: e.body?.[0] || '', img: im?.articles?.[a.id]?.safety?.[k]?.url || '', href: `#/activity/${a.id}/safety/${k}` }));
  const gear = guide?.groups ? guide.groups.map(gr => ({ name: gr.name, items: gr.items.map(it => ({ name: it.name, what: it.what || '', img: li?.gear?.[`${a.id}/${it.slug}`] ? `${li.gear[`${a.id}/${it.slug}`]}?v=${C.BUILD}` : it.img?.url || '' })) })) : null;
  const simP = lastPlace(a) || C.PLACES.find(x => C.fits(a, x));
  const sims = [];
  if (C.SIMS[a.id]) sims.push({ ic: C.SIMS[a.id].i, t: C.SIMS[a.id].t, s: `${C.SIMS[a.id].k} · ${simP ? `${simP.name} 예보로 시작` : '값을 직접 넣어 봅니다'}`, href: C.simUrl(a.id, simP) });
  if (a.id === 'astrophoto') sims.push({ ic: 'moon-stars', t: '3D 하늘·카메라 보기', s: '장소 상세의 하늘 탭에서 열립니다', href: '#/detail/anbandegi/astrophoto' });
  (C.TOOLS[a.id] || []).forEach((t, k) => sims.push({ ic: 'calculator', t: t.title, s: t.inputs.map(i => i[1]).join(' · '), href: `#/activity/${a.id}/sim/${k}` }));
  const logs = C.store.get(`log:${a.id}`) || [];
  const log = { n: logs.length, places: new Set(logs.map(e => e.place).filter(Boolean)).size, last: logs.length ? String(logs[logs.length - 1].title || '').split(' · ')[0] : '-',
    imp: ['diving', 'scuba'].includes(a.id) ? ['upload-simple', '다이브 컴퓨터 파일(UDDF) 가져오기'] : a.id === 'astrophoto' ? ['image', '사진에서 촬영 정보 읽기'] : null };
  const mine = C.favs().filter(f => { const p = C.placeById(f.id); return p && C.fits(a, p); }).length;
  return { secs, S, regions, nSpots: ps.length, learn, safety, gear, sims, log, mine, W: wideOf(a, li, im) };
}

/* 메뉴 칸 한 줄 미리보기: 안쪽 자료에서 센 사실, 없으면 메뉴 설명 */
function peek(a, H, s) {
  const pieces = x => x.map(t => `<span>${t}</span>`).join(' · ');
  if (s.id === 'spots' && H.regions.length) return pieces(H.regions.slice(0, 3).map(r => `${E(r.c)}</span> <span>${r.n}`));
  if (s.id === 'gear' && H.gear) return pieces(H.gear.map(g => `${E(g.name.replace(/ 장비$/, ''))}</span> <span>${g.items.length}가지`));
  if (s.id === 'sim' && H.sims.length) return pieces(H.sims.slice(0, 3).map(x => E(x.t)));
  if (s.id === 'log') return pieces([`기록 ${H.log.n}회`, '이 기기에만 저장됩니다']);
  if (s.id === 'safety' && H.safety.length) return pieces(H.safety.map(x => E(x.t)));
  if (s.id === 'learn' && H.learn.length) return pieces([`글 ${H.learn.length}편`]);
  return `<span>${E(s.desc || '')}</span>`;
}

function drawHub(my, a, H) {
  C.tilesStop?.();
  const pc = isPC(), doc = LS.get(K_HUB) === 'doc', g = groupOf(a), cond = H.S('conditions');
  const cta = `<div class="cta">${NEWA[a.id] ? `<a class="btn-ink" href="#/act/${NEWA[a.id]}">${I('map-pin')}<span>장소와 판정 보기</span></a>` : `<a class="btn-ink" href="#/activity/${a.id}/conditions">${I(cond.icon)}<span>${E(cond.name)} 보기</span></a>`}${seg('허브 보기', 'hub', doc ? 'doc' : 'tv', [['tv', 'image', '사진'], ['doc', 'article', '문서']])}${doc || NEWA[a.id] ? '' : `<span class="t-small">장소 ${countOf(a)}곳</span>`}</div>`;
  const body = doc ? hubDoc(a, H, g, cta) : hubTV(a, H, cta);
  C.frame(a.name, `<div class="s5a s5-hub${doc ? ' is-doc' : ''}${pc ? ' is-pc' : ''}">${pc ? sideHtml(a.id, a) : ''}<div class="s5-main">${body}</div></div>`, { back: '#/activities', tab: 'acts' });
  const root = C.$app.querySelector('.s5a');
  moveFoot(root.querySelector('.s5-main'));
  wireArrows(root);
  if (pc) wireSide(root, my, a);
  root.querySelectorAll('[data-hub]').forEach(b => { b.onclick = () => { LS.set(K_HUB, b.dataset.hub); const y = scrollY; drawHub(my, a, H); scrollTo(0, y); }; });
  /* 메뉴 칸: 사진 보기는 그 선반으로 내려가고(선반이 없으면 그 화면으로), 문서 보기는 그 항목을 펼침 */
  root.querySelectorAll('[data-m]').forEach(m => {
    m.addEventListener('click', e => {
      const t = root.querySelector(`#${doc ? 'd' : 'm'}-${m.dataset.m}`); if (!t) return;
      e.preventDefault();
      if (doc && !t.classList.contains('open')) t.querySelector('.ti-h')?.click();
      window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - (pc ? 72 : 64), behavior: 'smooth' });
    });
  });
  root.querySelectorAll('.ti-h').forEach(b => {
    b.onclick = () => {
      const t = b.parentNode, on = !t.classList.contains('open'); t.classList.toggle('open', on); b.setAttribute('aria-expanded', on);
      SS.set(K_OPEN + a.id, [...root.querySelectorAll('.ti.open')].map(x => x.dataset.k));
    };
  });
  /* 오늘 4곳: 판정 + 사진 */
  todayOf(a).then(res => {
    if (!C.stillHere(my)) return;
    res.rows.forEach(r => {
      root.querySelectorAll(`[data-tp="${CSS.escape(r.p.id)}"]`).forEach(el => {
        const v = el.querySelector('[data-f="v"]'), t = el.querySelector('[data-f="t"]');
        if (r.lv != null) { v.className = `v-${LVK[r.lv]}`; v.textContent = a.verdicts[r.lv]; t.textContent = r.time; }
        else { v.className = ''; v.textContent = r.err ? '자료 없음' : '판정 없음'; t.textContent = ''; }
      });
    });
    const bp = root.querySelector('[data-best]');
    if (bp) bp.innerHTML = res.best ? `<span>${E(shortName(res.best.p))}</span> · ${vword(a, res.best.lv, true)}` : '판정 없음';
  });
  root.querySelectorAll('[data-tp] .timg').forEach(el => {
    const id = el.parentNode.dataset.tp;
    C.mediaOf(id).then(m => { const ph = m?.photos?.[0]; el.innerHTML = ph ? `<img src="${E(ph.url)}" alt="" loading="lazy"${ph.focus ? ` style="object-position:${E(ph.focus)}"` : ''}>` : nophoto(); }, () => { el.innerHTML = nophoto(); });
  });
  const lv = root.querySelector('[data-lastlv]');
  if (lv) liveOf(a)?.then(x => { if (!C.stillHere(my) || !lv.isConnected) return; lv.innerHTML = x.lv != null ? `<span>지금</span> ${vword(a, x.lv)}` : '판정 없음'; }, () => { lv.textContent = '자료 없음'; });
}

function todayCards(a) {
  return picks(a).map(p => `<a class="s5-tcard" href="#/detail/${encodeURIComponent(p.id)}/${a.id}" data-tp="${E(p.id)}"><span class="timg"></span><span class="pn">${E(shortName(p))}</span><b data-f="v" class="s5-wait">확인 중…</b><span class="t-small" data-f="t"></span></a>`).join('');
}

/* 사진 허브 */
function hubTV(a, H, cta) {
  const W = H.W, sec = id => H.S(id);
  let h = `<section class="s5-hero s5-hh"><div class="himg"><img src="${E(W.url)}" alt="${E(W.alt || a.name)}" fetchpriority="high"></div>
    <div class="info"><div class="tx"><h1 class="t-name">${E(a.name)}</h1><p class="t-sub">${E(C.TAGLINE[a.id] || '')}</p></div>${cta}</div>
    ${W.own ? '' : `<small class="s5-credit">${E(W.author || '')} · ${E(W.license || '')}</small>`}</section>`;
  const tc = NEWA[a.id] ? '' : todayCards(a);
  h += tc ? shelf('오늘', '찜 목록 · 추천', tc, { cls: 's5-today' }) : '';
  h += shelf('메뉴', H.secs.length, H.secs.map(s => `<a class="pan s5-mtile" href="#/activity/${a.id}/${s.id}" data-m="${s.id}"><span class="lead">${I(s.icon)}</span><b>${E(s.name)}</b><small>${peek(a, H, s)}</small>${s.ready ? '' : '<small class="soon">준비 중</small>'}</a>`).join(''), { cls: 's5-menu' });
  const more = id => `<a class="s5-more" href="#/activity/${a.id}/${id}"><span>더 보기</span>${I('caret-right')}</a>`;
  if (H.regions.length) h += shelf(E(sec('spots').name), `${H.nSpots}곳`, H.regions.map(r => `<a class="pan s5-rcard" href="#/activity/${a.id}/spots"><b><span>${E(r.c)}</span> <span class="n">${r.n}</span></b><small>${r.countries.slice(0, 4).map(([k, n]) => `<span>${E(k)}</span> ${n}`).join(' · ')}${r.countries.length > 4 ? ` · <span>외 ${r.countries.length - 4}</span>` : ''}</small></a>`).join('') +
    `<a class="pan s5-rcard mine" href="#/activity/${a.id}/spots"><b><span>찜 목록</span> <span class="n">${H.mine}</span></b><small>지도나 장소에서 별 버튼을 누르면 여기에 모입니다.</small></a>`, { id: 'm-spots', more: more('spots') });
  const art = x => `<a class="pan s5-art" href="${x.href}"><span class="aimg">${x.img ? `<img src="${E(x.img)}" alt="" loading="lazy">` : `<span class="s5-ph">${I('book-open')}</span>`}</span><span class="atx"><b>${E(x.t)}</b><small>${E(x.s)}</small></span></a>`;
  if (H.learn.length) h += shelf(E(sec('learn').name), `글 ${H.learn.length}편`, H.learn.map(art).join(''), { cls: 's5-arts', id: 'm-learn', more: more('learn') });
  if (H.safety.length) h += shelf(E(sec('safety').name), H.safety.length, H.safety.map(art).join(''), { cls: 's5-arts', id: 'm-safety', more: more('safety') });
  if (H.gear) h += shelf(E(sec('gear').name), H.gear.map(g => `<span>${E(g.name)}</span> ${g.items.length}`).join(' · '), H.gear.flatMap(g => g.items.map(it => `<a class="pan s5-gcard" href="#/activity/${a.id}/gear"><span class="gimg">${it.img ? `<img src="${E(it.img)}" alt="" loading="lazy">` : `<span class="s5-ph">${I('package')}</span>`}</span><span class="gtx"><span class="s5-chip">${E(g.name.replace(/ 장비$/, ''))}</span><b>${E(it.name)}</b></span></a>`)).join(''), { cls: 's5-gears', id: 'm-gear', more: more('gear') });
  if (H.sims.length) h += shelf(E(sec('sim').name), H.sims.length, H.sims.map(x => `<a class="pan s5-tool" href="${E(x.href)}"><span class="lead">${I(x.ic)}</span><b>${E(x.t)}</b><small>${E(x.s)}</small></a>`).join(''), { cls: 's5-tools', id: 'm-sim' });
  const L = H.log, ls = sec('log');
  h += `<section class="s5-shelf" id="m-log"><div class="s5-head"><h2 class="s5-h">${E(ls.name)}</h2><small>이 기기에만 저장됩니다</small></div><div class="pan s5-logrow">
    <span><small>기록</small><b>${L.n}회</b></span><span><small>다녀온 장소</small><b>${L.places}곳</b></span><span><small>최근</small><b>${E(L.last)}</b></span>
    <span class="acts">${L.imp ? `<a class="btn" href="#/activity/${a.id}/log">${I(L.imp[0])}<span>${E(L.imp[1])}</span></a>` : ''}<a class="btn" href="#/activity/${a.id}/log">${I('download-simple')}<span>내보내기(CSV)</span></a><a class="btn" href="#/activity/${a.id}/log">${I('plus')}<span>기록 추가</span></a></span></div></section>`;
  return h;
}

/* 문서 허브 */
function inner(a, H, k) {
  const row = (img, t, s, href, ic) => `<li><a href="${E(href)}">${img ? `<img src="${E(img)}" alt="" loading="lazy">` : ic ? `<span class="lead">${I(ic)}</span>` : ''}<span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span></a></li>`;
  const go = (k2, t = '') => `<a class="btn" href="#/activity/${a.id}/${k2}">${t || `<span>${E(H.S(k2).name)}</span>`}${I('arrow-right')}</a>`;
  if (k === 'conditions') return `<p class="q"><b>어디 조건을 보시겠습니까?</b> <span>장소를 먼저 골라 주십시오.</span></p><div class="opts"><a class="btn" href="#/activity/${a.id}/conditions">${I('navigation-arrow')}<span>내 위치에서 가까운 곳</span></a><a class="btn" href="#/m">${I('globe-hemisphere-east')}<span>지도에서 고르기</span></a><a class="btn" href="#/activity/${a.id}/conditions">${I('map-trifold')}<span>지도에서 고르기</span></a></div>`;
  if (k === 'spots') return `<ul class="s5-ilist">${H.regions.map(r => row('', `<span>${E(r.c)}</span> <span class="n">${r.n}</span>`, r.countries.map(([c, n]) => `<span>${E(c)}</span> ${n}`).join(' · '), `#/activity/${a.id}/spots`)).join('')}${row('', `<span>찜 목록</span> <span class="n">${H.mine}</span>`, '<span>지도나 장소에서 별 버튼을 누르면 여기에 모입니다.</span>', `#/activity/${a.id}/spots`)}</ul>`;
  if (k === 'gear') return H.gear ? H.gear.map(g => `<h4><span>${E(g.name)}</span> <span class="n">${g.items.length}가지</span></h4><ul class="s5-ilist img">${g.items.map(it => row(it.img, E(it.name), E(it.what), `#/activity/${a.id}/gear`)).join('')}</ul>`).join('') : `<div class="opts">${go('gear')}</div>`;
  if (k === 'sim') return `<ul class="s5-ilist">${H.sims.map(x => row('', E(x.t), E(x.s), x.href, x.ic)).join('')}</ul>`;
  if (k === 'log') return `<div class="s5-stats"><span><small>기록</small><b>${H.log.n}회</b></span><span><small>다녀온 장소</small><b>${H.log.places}곳</b></span><span><small>최근</small><b>${E(H.log.last)}</b></span></div><div class="opts">${go('log', `${I('plus')}<span>기록 추가</span>`)}</div><p class="note">이 기기에만 저장됩니다</p>`;
  if (k === 'reports') return `<div class="opts">${go('reports', `${I('chat-centered-text')}<span>제보 남기기</span>`)}</div><p class="note">이 기기에만 저장됩니다</p>`;
  if (k === 'safety' || k === 'learn') { const l = H[k]; return l.length ? `<ul class="s5-ilist img wide">${l.map(x => row(x.img, E(x.t), E(x.s), x.href, x.img ? '' : 'book-open')).join('')}</ul>` : `<div class="opts">${go(k)}</div>`; }
  return '';
}
function hubDoc(a, H, g, cta) {
  const open = SS.get(K_OPEN + a.id) || ['conditions'], lp = lastPlace(a);
  const props = [['text-align-left', '한 줄', E(C.TAGLINE[a.id] || '')], ['tag', '묶음', `<span class="s5-chip">${E(g?.name || '')}</span>`], ...(NEWA[a.id] ? [] : [['hash', '장소', `${countOf(a)}곳`]]),
    ['sun-horizon', '오늘 가장 좋은 곳', '<span data-best><span class="s5-wait">확인 중…</span></span>']];
  if (lp) props.push(['clock-counter-clockwise', '마지막으로 본 장소', `<span>${E(shortName(lp))}</span> · <span data-lastlv><span class="s5-wait">확인 중…</span></span>`]);
  const ps = picks(a);
  return `<div class="s5-doc"><nav class="crumb" aria-label="경로"><a href="#/activities">활동</a>${I('caret-right')}<span>${E(g?.name || '')}</span>${I('caret-right')}<b>${E(a.name)}</b></nav>
    <div class="cover"><img src="${E(H.W.url)}" alt=""></div><span class="picon">${I(a.icon)}</span>
    <h1 class="t-name">${E(a.name)}</h1>${cta}
    <dl class="props">${props.map(([ic, k, v]) => `<div><dt>${I(ic)}<span>${k}</span></dt><dd>${v}</dd></div>`).join('')}</dl>
    ${ps.length ? `<h2 class="dh2"><span>오늘</span> <small>찜 목록 · 추천</small></h2><div class="db"><div class="s5r dh"><span>${I('text-aa')}<span>장소</span></span><span>${I('sun-horizon')}<span>판정</span></span><span>${I('clock')}<span>시간</span></span></div>
      ${ps.map(p => `<a class="s5r" href="#/detail/${encodeURIComponent(p.id)}/${a.id}" data-tp="${E(p.id)}"><span class="c1"><b>${E(shortName(p))}</b></span><span><b data-f="v" class="s5-wait">확인 중…</b></span><span class="t3" data-f="t"></span></a>`).join('')}</div>` : ''}
    <h2 class="dh2"><span>메뉴</span> <small>${H.secs.length}</small></h2><div class="tgl">${H.secs.map(s => { const on = open.includes(s.id);
      return `<div class="ti${on ? ' open' : ''}" data-k="${s.id}" id="d-${s.id}"><button type="button" class="ti-h" aria-expanded="${on}">${I('caret-right').replace('ph ', 'ph cr ')}<span class="mi">${I(s.icon)}</span><b>${E(s.name)}</b><small>${peek(a, H, s)}</small></button><div class="tb">${inner(a, H, s.id)}<a class="s5-more" href="#/activity/${a.id}/${s.id}"><span>더 보기</span>${I('caret-right')}</a></div></div>`; }).join('')}</div></div>`;
}

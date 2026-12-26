// 5차 지도 첫 화면(시안 map/a5, 12-16 사용자 확정): a3 애플 지도형 판 하나 + 폰 '반' 단계 = a4 가로 사진 카드 줄
//  폰: 지도 꽉 + 아래 판 3단(살짝 = 검색·여행 날짜 / 반 = '오늘 좋은 곳' 카드 줄 / 전체 = 세로 목록: 제목·종목·오늘 좋은 곳·최근 본 곳·범례)
//      카드 줄을 넘기면 지도 점이 그 장소로, 지도 점을 누르면 카드 줄이 그 장소로, 지금 장소를 한 번 더 누르면 7안 카드
//  PC: 왼쪽 떠 있는 판(검색 → 제목·여행 날짜 → 종목 → 오늘 좋은 곳 → 최근 본 곳 → 범례) + 판 접기. 점을 누르면 판 자리에 7안 카드
// 지구본 화면(home.js)의 검색칸·여행 날짜·제목·종목 칩은 새로 만들지 않고 그 요소를 판 안으로 옮긴다(동작·저장·번역은 그대로).
// '오늘 좋은 곳'은 지금 고른 종목(앞에서 3개까지)마다 4곳만 판정한다(찜 목록 → 마지막으로 본 곳 → 최근 본 곳 → 등록 장소 순).
import { activityById } from '../activities/index.js?v=20261226163255';
import { mediaOf } from './placemedia.js?v=20261226163255';
import { verdictText, VC, quickV } from './a7.js?v=20261226163255';
import { actsButton, wireActs, picked, easyOn, noneOn } from './world_acts.js?v=20261226163255';
import { judgePlace, tripDate, dateLabel } from './world_judge.js?v=20261226163255';
import { pickCands, judgeArg } from './world_cands.js?v=20261226163255';
import { thumb } from './map.js?v=20261226163255';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ico = n => `<i class="ph ph-${n}" aria-hidden="true"></i>`;
const store = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* */ } } };
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const PER_ACT = 4, MAX_ACTS = 3, RECENT = 'ac:s5recent', FOLD = 'ac:s5fold';
const STAGES = ['peek', 'half', 'full'], STAGE_NAME = { peek: '살짝', half: '반', full: '전체' };
const PEEK = 118, HALF = 212;   /* 12-17: 살짝 = 검색 + '오늘 좋은 곳' 머리 줄(처음 화면), 반 = 카드 줄까지 */
const short = p => String(p.name || '').replace(/\s*\([^)]*\)/g, '').trim() || p.name || '';
const where = p => p.area || p.region || '';

export function mountS5Map(c) {
  const { root, app } = c, $ = s => root.querySelector(s);
  const W = () => innerWidth >= 760;
  app.classList.add('s5');
  const pnl = document.createElement('section');
  // 12-22 대표 '반박자 늦게': 폰은 '어디 가세요? + 검색칸' 자리를 처음부터 잡아 둠(검색칸은 world_entry 가 0.15초 뒤에 옮겨 와 판이 줄었다 늘던 것). 진짜 검색칸이 오면 자리표는 지움
  pnl.className = 's5p'; pnl.dataset.s = 'peek'; pnl.setAttribute('aria-label', '장소 찾기');
  pnl.innerHTML = `
    <button type="button" class="s5-grip" aria-label="판 높이: 반"></button>
    <div class="s5-head">${innerWidth < 760 ? '<div class="s5-where"><h2>어디 가세요?</h2><div class="sb sb-pre" aria-hidden="true"><input type="text" disabled tabindex="-1"></div></div>' : ''}<div class="s5-hr"><button type="button" class="s5-sq s5-fold" aria-label="판 접기" title="판 접기">${ico('sidebar-simple')}</button></div></div>
    <div class="s5-body">
      <section class="s5-car" aria-label="오늘 좋은 곳">
        <div class="s5-ch"><h2 class="s5-h">오늘 좋은 곳</h2><small class="s5-sub">판정 좋은 순</small><span class="s5-nav"><span class="s5-cnt" aria-live="polite"></span><button type="button" class="s5-sq" data-prev aria-label="앞 장소">${ico('caret-left')}</button><button type="button" class="s5-sq" data-next aria-label="다음 장소">${ico('caret-right')}</button></span></div>
        <div class="s5-strip"><div class="s5-cc s5-intro"><b class="s5-h">날씨로 고르는 여행과 액티비티</b><p class="s5-lede">날씨, 시기, 볼거리, 주의할 점까지 한번에 알아보기</p><p class="s5-hint"><span data-s5hint></span><a href="#" class="s5-lk" data-s5acts>고르기 ›</a></p></div></div>
      </section>
      <div class="s5-list">
        <header class="s5-ttl"><div class="s5-tr"><p class="s5-hint" data-s5hint></p></div></header>
        <section class="s5-sec s5-fsec" aria-label="활동 · 명소 · 풍경"><div class="s5-sh"><h2 class="s5-h">활동 · 명소 · 풍경</h2><small>고른 것만 날씨로 판정해요</small></div><div class="wf-anchor">${actsButton()}</div></section>
        <section class="s5-sec s5-actsec" hidden></section>
        <section class="s5-sec" aria-label="오늘 좋은 곳"><div class="s5-sh"><h2 class="s5-h">오늘 좋은 곳</h2><small>판정 좋은 순</small></div><ul class="s5-rows" data-good></ul><button type="button" class="s5-more" data-more hidden></button></section>
        <section class="s5-sec" aria-label="최근 본 곳" data-recsec hidden><div class="s5-sh"><h2 class="s5-h">최근 본 곳</h2></div><ul class="s5-rows" data-recent></ul></section>
        <section class="s5-sec s5-lgsec"><p class="s5-lg" aria-label="판정 색"><span><i class="l1"></i>GO</span><span><i class="l2"></i>주의</span><span><i class="l3"></i>NO-GO</span></p></section>
      </div>
    </div>`;
  app.appendChild(pnl);
  const opener = document.createElement('button');
  opener.type = 'button'; opener.className = 's5-sq s5-open'; opener.hidden = true; opener.setAttribute('aria-label', '판 펴기'); opener.title = '판 펴기'; opener.innerHTML = ico('sidebar-simple');
  app.appendChild(opener);
  const P = s => pnl.querySelector(s);
  wireActs(P('.s5-fsec'));

  // ---------- 지구본 화면 요소를 판 안으로 ----------
  P('.s5-ttl').prepend($('.h2-hero'));
  P('.s5-hr').prepend($('.h2-search'));
  P('.s5-actsec').appendChild($('.h2-acts'));
  function layout() {
    const wrap = $('.h2-when-wrap'), hr = P('.s5-hr'), tr = P('.s5-tr');
    if (wrap && wrap.parentNode !== tr) tr.prepend(wrap);   // 12-21 저녁: 폰도 날짜는 목록 위(살짝 단계 = '어디 가세요?' + 검색만)
    measure();
  }
  // 폰 아래 탭 높이(안전 여백 포함)만큼 판을 띄운다
  function measure() {
    const tb = document.querySelector('body.is-home .tabbar');
    // 12-22 대표: 지도 출처는 아래 탭 바로 위 얇은 띠(20px)에 고정 → 판·지역 판·장소 카드는 그 띠 위에서 움직임
    const tab = !W() && tb ? Math.max(0, Math.round(innerHeight - tb.getBoundingClientRect().top)) + 20 : 0;
    app.style.setProperty('--s5tab', `${tab}px`); document.documentElement.style.setProperty('--s5tab', `${tab}px`);
    // 12-21 저녁: 살짝 = 손잡이 + 머리('어디 가세요?' + 검색)만, 반 = 그 아래 카드 줄까지(높이는 실제로 재서)
    let pk = PEEK, hf = HALF;
    if (!W()) { const hd = P('.s5-head'), car = P('.s5-car'); if (hd?.offsetHeight) { const rl = P('.s5-body > .we-rail'); pk = 20 + hd.offsetHeight + (rl?.offsetHeight || 0); hf = pk + (car?.offsetHeight || 150) + 6; }   /* 12-22 3판: 처음(살짝) 판에 12월 추천 줄까지 보이게 */ }
    app.style.setProperty('--s5pk', `${pk}px`); app.style.setProperty('--s5hf', `${hf}px`);
    const h = `${tab + (pnl.dataset.s === 'peek' ? pk : hf)}px`; app.style.setProperty('--s5h', h); document.documentElement.style.setProperty('--s5h', h);   /* 커뮤니티 단추는 .h2 밖이라 루트에도 */
  }

  // ---------- 종목 칩 줄의 '점 N곳 · 사진 보내 주실 곳' 한 줄을 판 머리에도 ----------
  // 12-21 합치기: 판 머리 한 줄 = 필터에 맞는 새 장소 수(예전 종목 칩 줄 글 대신)
  const hint = async () => {
    const A = await actNames(), pk = picked();
    let n = 0; if (!noneOn()) for (const [id, a] of A) if (!pk.size || pk.has(id)) n += a.c || 0;
    const t = `<b>장소 ${n.toLocaleString()}곳</b>${pk.size || easyOn() ? ' · 고른 것만' : ''}`;
    pnl.querySelectorAll('[data-s5hint]').forEach(e => { e.innerHTML = t; });
  };

  // ---------- 폰 판 3단 ----------
  const sbody = P('.s5-body'), grip = P('.s5-grip');
  function setStage(s, { scroll = true } = {}) {
    const was = pnl.dataset.s; pnl.dataset.s = s;
    grip.setAttribute('aria-label', `판 높이: ${STAGE_NAME[s]}`);
    document.body.classList.remove('s5-st-peek', 's5-st-half', 's5-st-full'); document.body.classList.add(`s5-st-${s}`);
    if (s !== 'full') sbody.scrollTop = 0;
    measure(); if (s !== 'full' && was !== s) c.repad();
    if (scroll && s === 'half' && was !== 'half' && cur) setTimeout(() => toCard(cur, false), 30);
  }
  window.addEventListener('s5:stage', e => { if (!W() && STAGES.includes(e.detail)) setStage(e.detail); });   // 12-21: 첫 화면 '오늘 활동 판정 보기'로 열 때 폰은 반 높이(카드가 보이게)
  // 12-22 대표 '손을 반만 올리면 반만, 손을 안 떼면 계속 따라 움직이게': 판이 손가락을 그대로 따라가고, 놓으면 가장 가까운 단계(빠르게 튕기면 그 방향 다음 단계)
  // 잡는 곳: 손잡이·머리는 언제나, 몸통은 살짝·반 단계에서, 전체 단계에선 몸통이 맨 위일 때 아래로 끌 때만(그 밖엔 안쪽 스크롤)
  const topOf = s => { const H = innerHeight, tab = parseFloat(app.style.getPropertyValue('--s5tab')) || 0;
    if (s === 'full') return Math.round(pnl.dataset.s === 'full' ? pnl.getBoundingClientRect().top : (FULLTOP ??= 56));
    return Math.round(H - tab - (parseFloat(app.style.getPropertyValue(s === 'peek' ? '--s5pk' : '--s5hf')) || (s === 'peek' ? PEEK : HALF))); };
  let FULLTOP = null, sd = null, sdMoved = false;
  const sdStart = (y, x, from) => { if (W()) return; if (pnl.dataset.s === 'full') FULLTOP = pnl.getBoundingClientRect().top; sd = { y, x, t0: pnl.getBoundingClientRect().top, ly: y, lt: performance.now(), v: 0, moved: false, from }; sdMoved = false; };
  const sdMove = (y, e) => {
    if (!sd) return; const dy = y - sd.y;
    if (!sd.moved) { if (Math.abs(dy) < 6) return; sd.moved = sdMoved = true; pnl.style.transition = 'none'; }
    if (e?.cancelable) e.preventDefault();
    const t = performance.now(); if (t > sd.lt) { sd.v = sd.v * 0.4 + ((y - sd.ly) / (t - sd.lt)) * 0.6; sd.ly = y; sd.lt = t; }
    const lo = topOf('full'), hi = topOf('peek');
    let nt = sd.t0 + dy; if (nt < lo) nt = lo - (lo - nt) * 0.25; if (nt > hi) nt = hi + (nt - hi) * 0.25;   // 끝에선 살짝만 더 밀림
    pnl.style.top = nt + 'px';
  };
  const sdEnd = () => {
    const d = sd; sd = null; if (!d?.moved) return;
    const cur = pnl.getBoundingClientRect().top, tops = STAGES.map(topOf);
    let i = tops.reduce((bi, tp, k) => (Math.abs(tp - cur) < Math.abs(tops[bi] - cur) ? k : bi), 0);
    if (d.v > 0.5) { i = 0; for (let k = 2; k >= 0; k--) if (tops[k] > cur + 4) { i = k; break; } }        // 아래로 튕김
    else if (d.v < -0.5) { i = 2; for (let k = 0; k <= 2; k++) if (tops[k] < cur - 4) { i = k; break; } }  // 위로 튕김
    pnl.style.transition = ''; requestAnimationFrame(() => { pnl.style.top = ''; setStage(STAGES[i]); });
    setTimeout(() => { sdMoved = false; }, 60);
  };
  const grabOk = (target, dy) => {
    if (target.closest('input, .h2-when-pop, .h2-res, .s5-where .res')) return false;
    if (target.closest('.s5-grip, .s5-head')) return true;
    if (!target.closest('.s5-body')) return false;
    if (pnl.dataset.s !== 'full') return true;
    return sbody.scrollTop <= 0 && dy > 0;   // 전체: 맨 위에서 아래로 끌 때만 판이 내려감
  };
  pnl.addEventListener('touchstart', e => { if (W() || e.touches.length > 1) return; const t = e.touches[0]; sdStart(t.clientY, t.clientX, e.target); }, { passive: true });
  pnl.addEventListener('touchmove', e => {
    if (!sd || sd.mouse) return; if (e.touches.length > 1) { sd = null; pnl.style.transition = ''; pnl.style.top = ''; return; }
    const t = e.touches[0], dx = t.clientX - sd.x, dy = t.clientY - sd.y;
    if (!sd.moved) {
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 6) { sd = null; return; }   // 가로(카드 줄 넘기기)는 그대로
      if (Math.abs(dy) < 6) return;
      if (!grabOk(sd.from, dy)) { sd = null; return; }
    }
    sdMove(t.clientY, e);
  }, { passive: false });
  pnl.addEventListener('touchend', () => { if (sd && !sd.mouse) sdEnd(); });
  pnl.addEventListener('touchcancel', () => { if (sd && !sd.mouse) sdEnd(); });
  // 마우스(폰 폭으로 줄인 PC 창): 손잡이·머리만
  pnl.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || W() || e.button > 0 || !e.target.closest('.s5-grip, .s5-head') || e.target.closest('input, button:not(.s5-grip), a')) return; sdStart(e.clientY, e.clientX, e.target); sd.mouse = true; });
  addEventListener('pointermove', e => { if (sd?.mouse) sdMove(e.clientY); });
  addEventListener('pointerup', () => { if (sd?.mouse) sdEnd(); });
  grip.addEventListener('click', e => { if (e.detail === 0 || sdMoved) { e.preventDefault(); return; } setStage(STAGES[(STAGES.indexOf(pnl.dataset.s) + 1) % 3]); });   // 손잡이를 톡 누르면 다음 단계
  grip.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setStage(STAGES[(STAGES.indexOf(pnl.dataset.s) + 1) % 3]); } });
  $('#h2q')?.addEventListener('focus', () => { if (!W() && pnl.dataset.s !== 'full') setStage('full'); });
  addEventListener('s5:peek', () => { if (!W() && pnl.dataset.s !== 'peek' && document.activeElement?.id !== 'h2q') setStage('peek'); });   // 폰에서 장소 카드가 왼쪽 칸에 열리면 아래 판은 검색 줄만
  // 12-22 대표 '폰에서 검색하면 키보드 때문에 검색창이 위로 떠서 뭘 치는지 안 보임': iOS 는 키보드가 올라오면 화면을 위로 밀어 판 윗부분(검색창)이 화면 밖으로 나감.
  // 입력 중에는 판을 '키보드 위에 실제로 보이는 영역'(visualViewport)에 딱 맞춰 둠 — 검색창은 늘 판 맨 위, 결과는 그 아래에서 스크롤
  const vv = window.visualViewport;
  if (vv) {
    let typing = false;
    const fit = () => {
      if (!typing || W()) return;
      pnl.style.top = Math.round(vv.offsetTop + 8) + 'px';
      pnl.style.bottom = Math.max(0, Math.round(innerHeight - vv.offsetTop - vv.height)) + 'px';
      pnl.style.paddingBottom = '0px';
      pnl.classList.add('s5-typing');
      pnl.style.setProperty('--vvh', Math.round(vv.height) + 'px');
      pnl.scrollTop = 0; sbody.scrollTop = 0; if (scrollY) scrollTo(0, 0);   // 12-22 대표 '아직도 검색창이 안 보임': 판·문서가 스크롤돼 검색창이 위로 밀리던 것
    };
    const unfit = () => { typing = false; pnl.style.top = pnl.style.bottom = pnl.style.paddingBottom = ''; pnl.classList.remove('s5-typing'); };
    $('#h2q')?.addEventListener('focus', () => { if (W()) return; typing = true; fit(); setTimeout(fit, 120); setTimeout(fit, 400); });
    $('#h2q')?.addEventListener('blur', () => setTimeout(() => { if (document.activeElement?.id !== 'h2q') unfit(); }, 150));
    vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit);
  }
  P('[data-s5acts]').onclick = e => { e.preventDefault(); setStage('full'); setTimeout(() => { sbody.scrollTop = P('.s5-fsec').offsetTop - 8; }, 280); };

  // ---------- PC 판 접기 ----------
  const setFold = v => { app.classList.toggle('s5-folded', !!v); opener.hidden = !v; opener.setAttribute('aria-expanded', !v); store.set(FOLD, v ? 1 : 0); c.repad(); };
  P('.s5-fold').onclick = () => setFold(true);
  opener.onclick = () => setFold(false);
  if (store.get(FOLD) === 1) { app.classList.add('s5-folded'); opener.hidden = false; }

  // ---------- 오늘 좋은 곳: 후보 → 판정 ----------
  // 12-21 대표 '필터·판정 합치기': 예전 771곳·11종목 대신 필터에서 고른 새 장소(3만 8천 곳)에서 후보를 뽑아 새 판정(world_judge)으로.
  // 후보 = data/world/index/cand/<달>.json(tools/cand_index.py: 그 달이 좋은 시기인 곳, 종류마다 한국 12 + 해외 12) → 고른 종류를 돌아가며 MAXC곳 → 예보 판정 → 좋은 순
  let items = [], cur = null, showAll = false, key = '', job = 0, touched = false, s5First = 0;   /* touched: 사람이 카드 줄·점을 만진 뒤(그 전엔 카드 줄이 첫 칸 = 제목에 서 있음) */
  const MAXC = 24, LVN = { 적기: 0, 가능: 1, 주의: 2, 불가: 3 };
  const byId = id => (id ? c.places.find(p => p.id === id) || null : null);
  const recent = () => (store.get(RECENT) || []).filter(r => byId(r.id));
  let CAND = { mm: 0, d: null }, ZN = null, JR = null;
  const candOf = mm => { if (CAND.mm !== mm) CAND = { mm, d: fetch(`/data/world/index/cand/${String(mm).padStart(2, '0')}.json`).then(r => r.json()).catch(() => ({})) }; return CAND.d; };
  const zoneNames = () => (ZN ||= (window.__zonesJ ||= fetch('/data/world/index/zones.json?v=20261226163255').then(r => r.json())).then(l => new Map(l.map(z => [z[0], z[2]]))).catch(() => new Map()));
  let AN = null;
  const actNames = () => (AN ||= fetch('/data/world/index/acts.json').then(r => r.json()).then(l => new Map(l.map(a => [a.id, a]))).catch(() => new Map()));
  const rulesJ = () => (JR ||= fetch('/data/world/index/judge.json').then(r => r.json()).catch(() => ({})));
  async function cands() {
    const d = tripDate(), C = await candOf(+d.slice(5, 7)), Z = await zoneNames(), A = await actNames();
    if (noneOn()) return [];   // 12-21: 고른 종목 없음 → 목록도 비움
    return pickCands(C, A, Z, { pk: picked(), easy: easyOn(), ko: !window.__lang || window.__lang === 'ko', max: MAXC });
  }
  // 서버가 예보 실행마다 미리 판정해 둔 기본 목록(.github/wx/pre.mjs → /api/pre). 첫 화면이 예보 24곳을 기다리지 않게(12-21 대표 '처음 들어온 사람 로딩')
  let PRE = null;
  const preOf = () => (PRE ||= fetch('/api/pre').then(r => (r.ok ? r.json() : null)).then(j => (j && Date.now() - j.made < 12 * 3600e3 ? j : null)).catch(() => null));
  const emptyMsg = () => (noneOn() ? '고른 종목이 없어요. 활동·명소·풍경에서 골라 보세요.' : picked().size === 0 && !easyOn() ? '자료 없음' : '고른 것에 맞는 장소가 없어요. 활동·명소·풍경을 바꿔 보세요.');
  const d7 = it => it.w ? '' : `<span class="s5-d7" aria-hidden="true">${(it.days || Array(7).fill(null)).map(l => `<i${l == null ? '' : ` class="l${l}"`}></i>`).join('')}</span>`;
  const vw = it => (it.st === 'ok' ? `<span class="s5-vw ${VC[it.lv]}">${esc(it.word)}<small>${esc(it.a.short || it.a.name)}</small></span>`
    : `<span class="s5-vw s5-dim">${it.st === 'wait' ? '불러오는 중' : it.st === 'in' ? '실내' : it.st === 'lock' ? '판정 안 함' : '자료 없음'}<small>${esc(it.a.short || it.a.name)}</small></span>`);
  const href = it => (it.w ? `/w/${encodeURIComponent(it.p.id)}` : `#/detail/${encodeURIComponent(it.p.id)}/${it.a.id}`);
  const card = it => `<a class="s5-cc" href="${href(it)}" data-id="${esc(it.p.id)}"><span class="s5-ph" data-ph="${esc(it.p.id)}">${ico(it.a.icon)}</span><span class="s5-in"><span class="s5-nm"><b>${esc(short(it.p))}</b><small>${esc(where(it.p))}</small></span>${vw(it)}${d7(it)}</span></a>`;
  const row = it => `<li><a href="${href(it)}" data-id="${esc(it.p.id)}"><span class="s5-th" data-ph="${esc(it.p.id)}">${ico(it.a.icon)}</span><span class="s5-tx"><b>${esc(short(it.p))}</b><small>${esc(where(it.p))}</small>${it.why ? `<small class="s5-why">${esc(it.why)}</small>` : ''}</span><span class="s5-end">${vw(it)}${d7(it)}</span></a></li>`;
  const photos = box => box.querySelectorAll('[data-ph]').forEach(el => { const id = el.dataset.ph, wi = itemOf(id); if (wi?.w) { if (wi.p.ph && !el.querySelector('img')) { el.insertAdjacentHTML('afterbegin', `<img src="${esc(thumb(wi.p.ph, 240))}" alt="" loading="lazy">`); el.classList.add('has-img'); } return; } mediaOf(id).then(m => { const ph = m?.photos?.[0]; if (ph?.url && el.isConnected && !el.querySelector('img')) { el.insertAdjacentHTML('afterbegin', `<img src="${esc(ph.url)}" alt="" loading="lazy">`); el.classList.add('has-img'); } }).catch(() => {}); });

  const strip = P('.s5-strip');
  function draw() {
    // 카드 줄(폰 반)
    strip.querySelectorAll('.s5-cc[data-id]').forEach(x => x.remove());
    strip.insertAdjacentHTML('beforeend', items.length ? items.map(card).join('') : `<div class="s5-cc s5-empty"><p>${esc(emptyMsg())}</p></div>`);
    strip.querySelectorAll('.s5-cc[data-id]').forEach(el => { el.onclick = e => { e.preventDefault(); const id = el.dataset.id; if (cur === id) open(id); else toCard(id, true, true); }; });
    photos(strip);
    drawRows(); markCur();
  }
  function drawRows() {
    const n = W() ? 5 : 4, list = showAll ? items : items.slice(0, n);
    if (!W() && !showAll && cur && !list.some(x => x.p.id === cur)) { const it = items.find(x => x.p.id === cur); if (it) list.push(it); }
    const ul = P('[data-good]');
    ul.innerHTML = list.length ? list.map(row).join('') : `<li class="s5-none">${esc(emptyMsg())}</li>`;
    wireRows(ul); photos(ul);
    const mb = P('[data-more]'); mb.hidden = items.length <= n;
    mb.textContent = showAll ? `${n}곳만 보기` : `${items.length}곳 모두 보기`; mb.setAttribute('aria-expanded', showAll);
    markCur();
  }
  P('[data-more]').onclick = () => { showAll = !showAll; drawRows(); };
  function wireRows(ul) {
    ul.querySelectorAll('a[data-id]').forEach(a => {
      a.onclick = e => { e.preventDefault(); open(a.dataset.id); };
      a.onmouseenter = () => { if (W()) mark(itemOf(a.dataset.id) || { p: byId(a.dataset.id) }); };
      a.onmouseleave = () => { if (W()) mark(cur ? itemOf(cur) : null); };
    });
  }
  const itemOf = id => items.find(x => x.p.id === id);
  // 한 곳 판정이 오면 그 칸만 고친다(순서는 모두 온 뒤 한 번만 바꿔 넘기던 카드가 튀지 않게)
  function patch(it) {
    pnl.querySelectorAll(`[data-id="${CSS.escape(it.p.id)}"]`).forEach(el => {
      const v = el.querySelector('.s5-vw'), d = el.querySelector('.s5-d7');
      if (v) v.outerHTML = vw(it); if (d) d.outerHTML = d7(it);
    });
    if (it.p.id === cur) mark(it);
  }
  function refresh(force = false) {
    const d = tripDate(), k = [...picked()].sort().join(',') + '|' + easyOn() + '|' + noneOn() + '|' + d;
    if (!force && k === key) return; key = k;
    const my = ++job;
    const lab = d === new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10) ? '오늘 좋은 장소' : `${dateLabel(d)} 좋은 장소`;
    pnl.querySelectorAll('section[aria-label="오늘 좋은 곳"] h2.s5-h').forEach(h => { h.textContent = lab; });
    cands().then(async list => {
      if (my !== job) return;
      items = list; showAll = false;
      if (cur && !itemOf(cur)) cur = null;
      draw(); if (!cur && items[0]) setCur(items[0].p.id, false);
      if (!items.length) { setCnt(); mark(null); return; }
      const J = await rulesJ(), res = {}, pre = (await preOf())?.d?.[d] || {};
      for (const it of items) { const v = pre[`${it.p.id}|${it.a.id}`]; if (v) res[it.p.id] = { level: v[0], why: v[1], text: v[2] }; }
      if (!s5First) { s5First = 1; await new Promise(r => setTimeout(r, 1500)); if (my !== job) return; }   // 12-22 대표 '회사 PC 로딩 느려': 첫 화면에서는 지도 바탕·사진을 먼저 받고 1.5초 뒤에 날씨 판정(40곳)을 물음
      { const todo = items.filter(it => !res[it.p.id]); let at = 0;   // 12-21 저녁: 미리 판정이 없을 때 24곳을 한꺼번에 묻던 것 → 4개씩(지도 타일·사진이 뒤로 밀려 지구본이 8초 비던 원인)
        await Promise.all(Array.from({ length: Math.min(4, todo.length) }, async () => { while (at < todo.length) { const it = todo[at++]; if (my !== job) return; try { res[it.p.id] = await judgePlace(judgeArg(it), d, it.p.zid); } catch { /* 판정 없이 */ } } })); }   /* 종류별 기준 + 이유 한 줄(12-21 2차 판정), 미리 판정에 없는 곳만 */
      if (my !== job) return;
      for (const it of items) {
        const jr = res[it.p.id] || {}, lv = jr.level; it.why = jr.why || (jr.level ? '' : jr.text) || '';
        if (lv != null && LVN[lv] != null) { it.st = 'ok'; it.lv = LVN[lv]; it.word = { 적기: 'GO', 가능: 'GO', 주의: '주의', 불가: 'NO-GO' }[lv]; quickV.set(`${it.p.id}|${it.a.id}`, { lv: it.lv, word: it.word }); }
        else it.st = J[it.a.id]?.inh === 'indoor' ? 'in' : 'none';
      }
      const rank = it => (it.st === 'ok' ? it.lv : it.st === 'in' ? 1.5 : 9);
      items = items.map((it, i) => ({ it, i })).sort((m, n) => rank(m.it) - rank(n.it) || m.i - n.i).map(x => x.it);
      const keep = cur; draw();
      if (touched && keep && itemOf(keep)) { cur = keep; markCur(); setCnt(); toCard(keep, false, false, true); } else if (items[0]) { cur = null; setCur(items[0].p.id, false); }
    });
  }

  // ---------- 지금 장소: 카드 줄 강조 + 지도 라벨(이름 + 판정) ----------
  let mk = null;
  function mark(it) {
    const map = c.getMap();
    if (!it?.p || !map || !window.maplibregl || !c.isGlobe() || map.getZoom() < 3) { mk?.remove(); return; }   /* 지구본 크기에선 라벨 없음(원 안 단추 없음) */
    if (!mk) { const el = document.createElement('div'); el.className = 's5-mk'; el.onclick = e => { e.stopPropagation(); const id = el.dataset.id; if (W() || cur === id) open(id); else toCard(id, true, true); }; mk = new maplibregl.Marker({ element: el, anchor: 'left', offset: [-7, 0] }); }
    const el = mk.getElement(); el.dataset.id = it.p.id;
    el.innerHTML = `<i></i><span>${esc(short(it.p))}${it.st === 'ok' ? ` <small class="${VC[it.lv]}">${esc(it.word)}</small>` : ''}</span>`;
    mk.setLngLat([it.p.lon, it.p.lat]).addTo(map);
  }
  const setCnt = () => { const k = items.findIndex(x => x.p.id === cur); P('.s5-cnt').textContent = items.length ? `${k < 0 ? 0 : k + 1} / ${items.length}` : ''; };
  function markCur() {
    strip.querySelectorAll('.s5-cc[data-id]').forEach(x => { const on = x.dataset.id === cur; x.classList.toggle('on', on); x.setAttribute('aria-current', on ? 'true' : 'false'); });
    P('[data-good]').querySelectorAll('a[data-id]').forEach(x => x.classList.toggle('cur', !W() && x.dataset.id === cur));
  }
  function setCur(id, user) {
    const it = itemOf(id); if (!it) return; if (user) touched = true;
    cur = id; markCur(); setCnt(); mark(it); if (!it.w) c.warm?.(it.p);   /* 6차 perf: 넘긴 카드 장소 자료 미리(이미 받았으면 그대로) */
    if (user) fly(it.p);
  }
  // 사람이 넘기거나 누르면 그 점으로 지도를 옮긴다(지구본이면 지도 크기로)
  function fly(p) {
    const map = c.getMap(); if (!map || !c.isGlobe()) return;
    c.stopSpin?.();
    map.flyTo({ center: [p.lon, p.lat], zoom: Math.max(map.getZoom(), 7), pitch: 0, bearing: 0, padding: c.pad(), duration: reduce() ? 0 : 1200, essential: true });
  }
  let lock = false, lt = 0, st = 0;
  function toCard(id, smooth, user = false, quiet = false) {
    const el = strip.querySelector(`.s5-cc[data-id="${CSS.escape(id)}"]`); if (!el) return;
    lock = true; clearTimeout(lt); lt = setTimeout(() => { lock = false; }, smooth ? 700 : 200);
    if (!quiet) setCur(id, user);
    requestAnimationFrame(() => strip.scrollTo({ left: el.offsetLeft - 12, behavior: smooth && !reduce() ? 'smooth' : 'auto' }));
  }
  strip.addEventListener('scroll', () => {
    if (lock) return; clearTimeout(st);
    st = setTimeout(() => {
      const x = strip.scrollLeft + 12; let best = null, bd = 1e9;
      strip.querySelectorAll('.s5-cc').forEach(el => { const d = Math.abs(el.offsetLeft - x); if (d < bd) { bd = d; best = el; } });
      if (best?.dataset.id && best.dataset.id !== cur) setCur(best.dataset.id, true);
    }, 140);
  }, { passive: true });
  const step = d => { const k = items.findIndex(x => x.p.id === cur), n = items[Math.max(0, Math.min(items.length - 1, (k < 0 ? -1 : k) + d))]; if (n) toCard(n.p.id, true, true); };
  /* 살짝 단계(카드 줄이 숨은 처음 화면)에서 < > 를 누르면 반으로 펴고 지금 번호(처음엔 1/N)의 카드를 보여 준다(다음으로 넘기지 않음) */
  const go = d => { if (!W() && pnl.dataset.s === 'peek') { const id = cur || items[0]?.p.id; setStage('half', { scroll: false }); if (id) setTimeout(() => toCard(id, true, true), 280); } else step(d); };
  P('[data-prev]').onclick = () => go(-1);
  P('[data-next]').onclick = () => go(1);
  function open(id) { const it = itemOf(id); if (it?.w) { mk?.remove(); window.__world?.openPlace(it.p.cc, it.p.zid, it.p.id); return; } const p = byId(id); if (!p) return; mk?.remove(); c.go(p); }

  // ---------- 최근 본 곳(이 기기에만, 3곳) ----------
  const when = t => { const d = new Date(t), n = new Date(); const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); const k = Math.round((day(n) - day(d)) / 864e5); return k <= 0 ? '오늘' : k === 1 ? '어제' : `${d.getMonth() + 1}/${d.getDate()}`; };
  function drawRecent() {
    const l = recent(), ul = P('[data-recent]'); P('[data-recsec]').hidden = !l.length; if (!l.length) { ul.innerHTML = ''; return; }
    ul.innerHTML = l.map(r => { const p = byId(r.id), a0 = activityById(r.a), a = (a0 && c.fitsOne(a0, p) ? a0 : null) || activityById((p.acts || [])[0]) || a0;   /* 12-17: 예전에 잘못 저장된 종목(장소에 없는 종목)은 장소 첫 종목으로 */ return `<li><a href="#/w/${encodeURIComponent(p.id)}${a ? `/${a.id}` : ''}" data-id="${esc(p.id)}"><span class="s5-th" data-ph="${esc(p.id)}">${ico(a?.icon || 'map-pin')}</span><span class="s5-tx"><b>${esc(short(p))}</b><small>${esc([where(p), a?.short].filter(Boolean).join(' · '))}</small></span><span class="s5-end"><span class="s5-when">${ico('clock-counter-clockwise')}${esc(when(r.t))}</span></span></a></li>`; }).join('');
    wireRows(ul); photos(ul);
  }

  // ---------- 상태: 장소 카드가 열리면 판은 숨고(카드가 판 자리), 닫히면 같은 단계로 ----------
  const onState = () => { const g = app.dataset.state === 'globe'; document.body.classList.toggle('s5-globe', g); if (g) mark(cur ? itemOf(cur) : null); else mk?.remove(); };
  new MutationObserver(onState).observe(app, { attributes: true, attributeFilter: ['data-state'] });
  document.body.classList.add('s5-on');
  addEventListener('wacts', () => { if (!app.isConnected) return; hint(); refresh(); });
  addEventListener('we:date', () => { if (app.isConnected) refresh(); });
  addEventListener('resize', () => { if (!app.isConnected) return; layout(); drawRows(); });
  addEventListener('gonogo:prefs', () => { if (app.isConnected) refresh(true); });
  layout(); hint(); setStage('peek', { scroll: false }); onState(); drawRecent(); refresh(true);
  // 지도가 준비되면 지금 장소 라벨을 붙인다
  const wait = setInterval(() => { const m = c.getMap(); if (!app.isConnected) return clearInterval(wait); if (m && window.maplibregl) { clearInterval(wait); m.once('idle', () => { onState(); m.triggerRepaint(); }); m.on('zoomend', () => { if (c.isGlobe()) mark(cur ? itemOf(cur) : null); }); } }, 300);

  return {
    // 지구본 처음 크기·카드 여백: 폰은 판 높이만큼 아래를, PC는 판 폭만큼 왼쪽을 비운다
    padBottom: () => (W() ? 0 : (parseFloat(app.style.getPropertyValue('--s5h')) || HALF) + 8),
    padLeft: () => (W() && !app.classList.contains('s5-folded') ? 16 + pnl.offsetWidth + 16 : 0),
    // 폰 지구본·지도에서 점 누르기: 카드 줄에 있는 장소면 먼저 카드 줄을 그 장소로(한 번 더 누르면 7안 카드)
    spot(p) {
      if (W() || !c.isGlobe() || !p?.id || !itemOf(p.id)) return false;
      if (pnl.dataset.s !== 'half') { setStage('half', { scroll: false }); setTimeout(() => toCard(p.id, true, true), 280); return true; }
      if (cur !== p.id) { toCard(p.id, true, true); return true; }
      return false;
    },
    seen(p, aid) {
      if (!p?.id || p.custom || String(p.id).startsWith('pt:')) return;
      store.set(RECENT, [{ id: p.id, a: aid, t: Date.now() }, ...(store.get(RECENT) || []).filter(r => r.id !== p.id)].slice(0, 3)); drawRecent();
    },
  };
}

// 5차 '같이 만들기' 화면(a5 최종, 12-16 사용자 확정).
//  PC(1024 이상) = Reddit 세 칸: 왼쪽 레일(게시판 4 · 사진을 기다리는 곳 · 이용 규칙 · 정보 / 종목) | 가운데 쓰기 줄 + 글 | 오른쪽 소개·제보하기 · 사진을 기다리는 곳 · 규칙 링크
//  폰 = 위 가로 밑줄 탭 6칸(공지·업데이트 · 자유 · 장소 후기 · 오류·피드백 · 이용 규칙 · 정보) → 쓰기 줄 → 글 수 · 종목 ▾ → 글(첫 글 뒤에 사진을 기다리는 곳 한 줄)
//  목록엔 본문 미리보기 없음(글 = 제목 + 위치, 공지 = 제목만, 쓴 사람·시간 작은 줄은 둠). 공지·업데이트엔 쓰기 줄 없음(운영자는 관리자 화면에서 씀).
//  글 보기·글쓰기·제보·사진 보내기·로그인 잠금은 together.js 그대로(서버 /api/* 그대로). 숫자는 /api/posts 가 주는 값과 사진 없는 장소 수만.
import { ACTIVITIES, activityById } from '../activities/index.js?v=20261223003121';
import { ACT_COLOR } from './map.js?v=20261223003121';
import { renderRules, openWrite, showPost, HINT, EMPTY, INTRO, ago, ACT_BOARDS, tgAct, firstLine, shown } from './together.js?v=20261223003121';
import { waitingPlaces, renderWaiting } from './waiting.js?v=20261223003121';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BOARDS = [['notice', '공지·업데이트', 'megaphone-simple'], ['free', '자유게시판', 'chats-circle'], ['trip', '장소 후기', 'map-pin-line'], ['feedback', '오류·피드백', 'bug-beetle']];
const TABS = ['notice', 'free', 'trip', 'feedback', 'rules', 'info'];
const SHORT = { notice: '공지·업데이트', free: '자유', trip: '장소 후기', feedback: '오류·피드백', rules: '이용 규칙', info: '정보' };
const LOADING = '불러오는 중…', NOT_READY = '게시판을 준비하고 있습니다. 제보는 조금만 기다려 주십시오.';
const lang = () => window.__lang || 'ko';
const boardName = id => (BOARDS.find(b => b[0] === id) || BOARDS[1])[1];
const actName = id => (id === 'etc' ? '잡담' : activityById(id)?.short || '');
const dot = id => `<i class="s5tg-dot" style="--ac:${ACT_COLOR[id] || '#8a8f98'}" aria-hidden="true"></i>`;

// 게시판 글 받기. 숫자 = 종목별 개수(acts)의 합(서버가 세어 준 값). 예전 DB(acts 없음)면 받은 글 수(최대 50 → '50+')
const getBoard = (board, act = '') => fetch(`/api/posts?board=${board}${act ? `&act=${act}` : ''}&lang=${lang()}`).then(r => { if (!r.ok) throw new Error('x'); return r.json(); });
const countOf = d => (d.acts ? Object.values(d.acts).reduce((a, b) => a + b, 0) : (d.posts || []).length);
const countTxt = d => (!d.acts && (d.posts || []).length >= 50 ? '50+' : String(countOf(d)));
let CNT = null, cntAt = 0;
const counts = () => {   /* 네 게시판 숫자(1분 동안 다시 안 부름). 못 받은 게시판은 빠짐 */
  if (CNT && Date.now() - cntAt < 60e3) return CNT;
  cntAt = Date.now();
  return (CNT = Promise.all(BOARDS.map(([b]) => getBoard(b).then(d => [b, d]).catch(() => [b, null]))).then(l => Object.fromEntries(l.filter(x => x[1]))));
};
const waitSorted = l => [...l].sort((a, b) => (a.region !== '한국') - (b.region !== '한국') || a.name.localeCompare(b.name, 'ko'));

export function renderTogether5(root, { icon, sub }) {
  const tab = TABS.includes(sub) || sub === 'photos' ? sub : 'free';
  const board = BOARDS.some(b => b[0] === tab) ? tab : null, withAct = ACT_BOARDS.includes(board);
  let act = withAct ? tgAct.get() : '', acts = null;
  root.className = 's5tg'; root.dataset.tab = tab;

  const tabsHtml = `<nav class="tg-tabs s5tg-tabs" aria-label="게시판">${TABS.map(k => `<a href="#/together/${k}" class="${k === tab ? 'on' : ''}"${k === tab ? ' aria-current="page"' : ''}>${SHORT[k]}</a>`).join('')}</nav>`;
  const railItems = [...BOARDS, ['photos', '사진을 기다리는 곳', 'camera-plus']];
  const railHtml = `<nav class="s5tg-rail" aria-label="게시판"><p class="s5tg-rh">게시판</p>
    <ul>${railItems.map(([k, n, ic]) => `<li><a href="#/together/${k}" class="${k === tab ? 'on' : ''}"${k === tab ? ' aria-current="page"' : ''}>${icon(ic)}<span>${n}</span><em data-cnt="${k}"></em></a></li>`).join('')}</ul>
    <hr class="s5tg-hr"><ul>${[['rules', '이용 규칙', 'scroll'], ['info', '정보', 'info']].map(([k, n, ic]) => `<li><a href="#/together/${k}" class="${k === tab ? 'on' : ''}"${k === tab ? ' aria-current="page"' : ''}>${icon(ic)}<span>${n}</span></a></li>`).join('')}</ul>
    <hr class="s5tg-hr"><p class="s5tg-rh">종목${withAct ? '' : ' <small>자유게시판·장소 후기</small>'}</p><div class="s5tg-acts${withAct ? '' : ' off'}" data-acts></div></nav>`;
  const about = cls => `<section class="s5tg-about ${cls}"><p class="tg-open">${icon('lock-open')}누구나 로그인 없이 바로 쓸 수 있습니다</p><div class="s5tg-ai"><p class="tg-intro">${esc(INTRO)}</p><button type="button" class="linkish tg-morebtn" data-more aria-expanded="false">더 보기</button></div><button type="button" class="tg-btn s5tg-tip" data-tip>${icon('paper-plane-tilt')}제보하기</button></section>`;
  const head = board ? `<div class="s5tg-bh s5tg-pc"><h2>${icon((BOARDS.find(b => b[0] === board))[2])}${boardName(board)}</h2><small data-n></small></div>` : '';
  const composer = board && board !== 'notice' ? `<div class="s5tg-comp"><button type="button" class="s5tg-fake" data-write>${icon('pencil-simple-line')}<span>${board === 'trip' ? '후기 쓰기' : esc(HINT[board])}</span></button><button type="button" class="s5tg-sq" data-write aria-label="사진 붙여 글쓰기">${icon('image')}</button><button type="button" class="tg-btn primary" data-write>${icon('pencil-simple-line')}글쓰기</button></div>` : '';
  const pbr = board ? `<div class="s5tg-pbr s5tg-ph"><small data-n></small>${withAct ? '<button type="button" class="s5tg-dd" data-sheet aria-haspopup="dialog"></button>' : ''}</div>` : '';
  const rulesLk = tab === 'rules' || tab === 'photos' ? '' : '<p class="s5tg-rl s5tg-ph"><a href="#/together/rules">이용 규칙 · 개인정보 처리방침</a></p>';

  root.innerHTML = `${tabsHtml}${railHtml}
    <div class="s5tg-center">${head}<div class="s5tg-fa"></div>${composer}${pbr}<div class="tg-list s5tg-body" aria-live="polite"><p class="tg-empty">${LOADING}</p></div>${rulesLk}</div>
    <aside class="s5tg-side">${about('s5tg-pc')}<section class="s5tg-wait" data-wside hidden></section><p class="s5tg-rl"><a href="#/together/rules">이용 규칙 · 개인정보 처리방침</a></p></aside>`;

  const body = root.querySelector('.s5tg-body');
  const write = () => openWrite(root, { kind: 'post', board, icon });
  root.querySelectorAll('[data-write]').forEach(b => { b.onclick = write; });
  root.addEventListener('click', e => {
    const m = e.target.closest('[data-more]');
    if (m) { const box = m.closest('.s5tg-about'), o = box.classList.toggle('open'); m.textContent = o ? '접기' : '더 보기'; m.setAttribute('aria-expanded', o); return; }
    if (e.target.closest('[data-tip]')) return openWrite(root, { kind: 'tip', board: board || 'free', icon });
    const s = e.target.closest('[data-send]'); if (s) return window.__sendPhoto?.(s.dataset.send);
    if (e.target.closest('[data-sheet]')) return openSheet();
    const a = e.target.closest('[data-tact5]'); if (a && withAct) setAct(a.dataset.tact5);
  });

  // 폰 탭: 켜진 탭이 보이게 넘김
  const on = root.querySelector('.s5tg-tabs .on');
  if (on) { const nav = on.parentElement; nav.scrollLeft = Math.max(0, on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2); }

  // ---------- 종목 ----------
  const actList = () => [['', '전체'], ['etc', '잡담'], ...ACTIVITIES.map(a => [a.id, a.short])];
  const chip = ([id, n]) => `<button type="button" class="s5tg-act${id === act ? ' on' : ''}" data-tact5="${id}" aria-pressed="${id === act}">${id === '' ? icon('squares-four') : id === 'etc' ? icon('chat-circle') : dot(id)}<span>${esc(n)}</span>${acts && id && acts[id] ? `<small>${acts[id]}</small>` : ''}</button>`;
  const paintActs = () => {
    const box = root.querySelector('[data-acts]'); if (box) box.innerHTML = actList().map(chip).join('');
    const dd = root.querySelector('[data-sheet]');
    if (dd) dd.innerHTML = `${act && act !== 'etc' ? dot(act) : icon('squares-four')}<span>종목 · ${act ? esc(actName(act)) : '전체'}</span>${icon('caret-down')}`;
    document.querySelectorAll('.s5tg-sheet [data-tact5]').forEach(b => { b.classList.toggle('on', b.dataset.tact5 === act); b.setAttribute('aria-pressed', b.dataset.tact5 === act); });
  };
  const setAct = id => { act = id; tgAct.set(id); closeSheet(); paintActs(); loadList(); };
  let sheetEl = null;
  const closeSheet = () => { sheetEl?.remove(); sheetEl = null; removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') closeSheet(); };
  function openSheet() {
    closeSheet();
    sheetEl = document.createElement('div'); sheetEl.className = 's5tg-sh';
    sheetEl.innerHTML = `<div class="s5tg-dim" data-close></div><section class="s5tg-sheet" role="dialog" aria-label="종목 고르기"><i class="s5tg-grab" aria-hidden="true"></i><div class="s5tg-sht"><b>종목</b><button type="button" class="s5tg-x" data-close aria-label="닫기">${icon('x')}</button></div><div class="s5tg-chips">${actList().map(chip).join('')}</div></section>`;
    document.body.appendChild(sheetEl);
    sheetEl.addEventListener('click', e => { if (e.target.closest('[data-close]')) return closeSheet(); const a = e.target.closest('[data-tact5]'); if (a) setAct(a.dataset.tact5); });
    addEventListener('keydown', onKey);
    addEventListener('hashchange', closeSheet, { once: true });
    requestAnimationFrame(() => sheetEl?.querySelector('.s5tg-sheet').classList.add('up'));
  }
  paintActs();

  // ---------- 사진을 기다리는 곳 ----------
  const waitP = new Promise(r => setTimeout(r, location.hash.startsWith('#/together') ? 0 : 5000)).then(() => waitingPlaces()).catch(() => []);   // 12-22: 첫 화면(지구본)에서는 5초 뒤에(사진 목록 2.6MB)
  const fillMini = async () => {   /* 폰: 한 줄(라벨 › + 작은 칩) */
    const l = await waitP;
    root.querySelectorAll('[data-wmini]').forEach(slot => {
      if (!l.length) { slot.remove(); return; }
      slot.innerHTML = `<div class="s5tg-wmr"><a class="s5tg-wml" href="#/together/photos">${icon('camera-plus')}<span>사진을 기다리는 곳</span><em>${l.length}곳</em>${icon('caret-right')}</a>${waitSorted(l).map(p => `<button type="button" class="s5tg-wc" data-send="${esc(p.id)}" aria-label="${esc(p.name)} 사진 보내기">${dot(p.acts[0])}<span>${esc(p.name)}</span></button>`).join('')}</div>`;
    });
  };
  waitP.then(l => {
    const n = String(l.length), c = root.querySelector('[data-cnt="photos"]'); if (c && l.length) c.textContent = n;
    const side = root.querySelector('[data-wside]');
    if (!side || !l.length || tab === 'photos') return;
    const pick = [...l].sort(() => Math.random() - 0.5).slice(0, 4);   /* 지금 사이트처럼 매번 다른 곳 */
    side.innerHTML = `<div class="s5tg-wh">${icon('camera-plus')}<b>사진을 기다리는 곳</b><small>${l.length}곳</small><a href="#/together/photos">전부 보기</a></div>
      <ul>${pick.map(p => `<li><a href="#/map/p/${encodeURIComponent(p.id)}/${p.acts[0]}"><b>${esc(p.name)}</b><small>${dot(p.acts[0])}${esc(actName(p.acts[0]))} · ${esc(p.region || '')}</small></a><button type="button" class="s5tg-send" data-send="${esc(p.id)}" aria-label="${esc(p.name)} 사진 보내기">${icon('camera-plus')}<span>보내기</span></button></li>`).join('')}</ul>`;
    side.hidden = false;
  });

  // ---------- 숫자(레일·정보) ----------
  const cntP = counts();
  cntP.then(c => { for (const [b, d] of Object.entries(c)) { const el = root.querySelector(`[data-cnt="${b}"]`); if (el) el.textContent = countTxt(d); } });

  // ---------- 가운데 ----------
  const setN = n => root.querySelectorAll('[data-n]').forEach(el => { el.textContent = n == null ? '' : `글 ${n}개`; });
  const row = (p, i) => {
    const pname = p.place && board !== 'notice' ? (window.__placeName?.(p.place) || '') : '';
    const tag = ACT_BOARDS.includes(board) ? `<span class="s5tg-ra">${p.act ? dot(p.act) : dot('')}${esc(actName(p.act || 'etc'))}</span>` : '';
    return `<li><button type="button" class="s5tg-row" data-i="${i}"><span class="s5tg-rm">${tag}<b>${esc(p.nick || '손님')}</b>${p.verified ? icon('seal-check') : ''}<time>${ago(p.created)}</time>${p.img ? icon('image') : ''}</span><span class="s5tg-rt" data-noi18n>${esc(firstLine(shown(p)))}</span>${pname ? `<span class="s5tg-rp">${icon('map-pin-line')}<span data-noi18n>${esc(pname)}</span></span>` : ''}</button></li>`;
  };
  const openPost = (p, b, back) => { root.classList.add('post'); showPost(root, p, b, icon, { onBack: () => { root.classList.remove('post'); back(); } }); };
  let seq = 0;
  async function loadList() {
    const my = ++seq;
    body.innerHTML = `<p class="tg-empty">${LOADING}</p>`;
    let d;
    try { d = await getBoard(board, withAct ? act : ''); } catch { if (my === seq) { body.innerHTML = `<p class="tg-empty">${NOT_READY}</p>`; setN(null); } return; }
    if (my !== seq || !root.isConnected) return;
    const posts = d.posts || [];
    if (d.acts && !act) { acts = d.acts; if (withAct) paintActs(); }
    setN(act && acts ? (act === 'etc' ? acts.etc || 0 : acts[act] || 0) : countTxt(d));
    const empty = act && act !== 'etc' ? `${esc(actName(act))} 글은 아직 없습니다. 첫 글을 남겨 주십시오.` : EMPTY[board] || EMPTY.free;
    const ic = board === 'trip' ? 'map-pin-line' : board === 'feedback' ? 'bug-beetle' : board === 'notice' ? 'megaphone-simple' : 'chats-circle';
    let ul = '<ul class="s5tg-feed">';
    if (!posts.length) ul += `<li class="s5tg-empty">${icon(ic)}<span>${empty}</span></li>`;
    posts.forEach((p, i) => { ul += row(p, i); if (i === 0 && board !== 'notice') ul += '<li class="s5tg-in s5tg-ph" data-wmini></li>'; });
    ul += '</ul>';
    if (!posts.length || board === 'notice') ul += '<div class="s5tg-wmini s5tg-ph" data-wmini></div>';
    body.innerHTML = ul;
    body.querySelectorAll('.s5tg-row').forEach(b => { b.onclick = () => openPost(posts[+b.dataset.i], board, loadList); });
    body.querySelectorAll('.s5tg-in[data-wmini]').forEach(s => s.classList.add('s5tg-wmini'));
    fillMini();
  }

  // 정보: 숫자 칸 + 업데이트 기록(공지·업데이트 글)
  let logAll = false;
  async function drawInfo() {
    body.innerHTML = `${about('s5tg-ph full')}<div class="s5tg-bh"><h2>${icon('info')}정보</h2><small>지금까지 같이 채운 것</small></div><section class="s5tg-box"><ul class="s5tg-nums" data-nums><li class="s5tg-skel"></li></ul></section>
      <div class="s5tg-bh"><h2>${icon('clock-counter-clockwise')}업데이트 기록</h2><small data-logn></small></div><section class="s5tg-box" data-log><p class="tg-empty">${LOADING}</p></section>`;
    const [c, wl] = await Promise.all([cntP, waitP]);
    if (!root.isConnected) return;
    const cells = [...BOARDS.filter(([b]) => c[b]).map(([b, n]) => [b, n, countTxt(c[b]), '개']), ...(wl.length ? [['photos', '사진을 기다리는 곳', String(wl.length), '곳']] : [])];
    const nums = body.querySelector('[data-nums]');
    if (nums) nums.innerHTML = cells.length ? cells.map(([k, n, v, u]) => `<li><a href="#/together/${k}"><small>${n}</small><b>${v}<em>${u}</em></b></a></li>`).join('') : `<li class="s5tg-none">${NOT_READY}</li>`;
    const log = body.querySelector('[data-log]'), notes = c.notice?.posts || [];
    const ln = body.querySelector('[data-logn]'); if (ln && c.notice) ln.textContent = `공지·업데이트 ${countTxt(c.notice)}개`;
    if (!log) return;
    if (!c.notice) { log.innerHTML = `<p class="tg-empty">${NOT_READY}</p>`; return; }
    if (!notes.length) { log.innerHTML = `<p class="tg-empty">${EMPTY.notice}</p>`; return; }
    const shownN = logAll ? notes : notes.slice(0, 5);
    log.innerHTML = `<ol class="s5tg-log">${shownN.map((p, i) => {
      const text = shown(p), t = firstLine(text), m = /^\[(v[\d.]+)\]\s*(.*)$/.exec(t);
      const heads = String(text).split('\n').filter(x => /^▸/.test(x)).map(x => x.replace(/^▸\s*/, ''));
      return `<li><div class="s5tg-lv"><span class="s5tg-tag">${m ? esc(m[1]) : '공지'}</span><time>${ago(p.created)}</time></div><div class="s5tg-lb"><button type="button" class="s5tg-lt" data-li="${i}" data-noi18n>${esc(m ? m[2] : t)}</button>${heads.length ? `<ul class="s5tg-heads" data-noi18n>${heads.map(h => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}</div></li>`;
    }).join('')}</ol>${notes.length > 5 ? `<div class="s5tg-lmore"><button type="button" class="tg-btn" data-logmore aria-expanded="${logAll}">${icon(logAll ? 'caret-up' : 'caret-down')}${logAll ? '접기' : `업데이트 기록 ${notes.length - 5}개 더 보기`}</button></div>` : ''}`;
    log.querySelectorAll('[data-li]').forEach(b => { b.onclick = () => openPost(shownN[+b.dataset.li], 'notice', drawInfo); });
    const lm = log.querySelector('[data-logmore]'); if (lm) lm.onclick = () => { logAll = !logAll; drawInfo(); };
  }

  if (board) loadList();
  else if (tab === 'info') drawInfo();
  else if (tab === 'rules') { renderRules(body); body.firstElementChild?.classList.add('s5tg-doc'); }
  else if (tab === 'photos') renderWaiting(body, icon);
}

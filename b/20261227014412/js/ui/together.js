// '같이 만들기' 화면: 공지·업데이트(운영자) · 오류·피드백 게시판 · 제보하기(운영자에게만 감).
// 글쓰기는 본문 하나만 필수. 닉네임·비밀번호·사진은 원하는 사람만. 서버는 Cloudflare Pages Functions(/api/*) + D1 + R2.
// 서버가 아직 준비 안 됐으면(설정 전) '준비 중'으로 보인다.
import { waitingTeaser } from './waiting.js?v=20261227014412';
import { ACTIVITIES, activityById } from '../activities/index.js?v=20261227014412';
import { me, loginReady, googleButton } from './account.js?v=20261227014412';
const T = s => (window.__tr || (x => x))(s);   // 확인 창·알림 창 글도 고른 언어로
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BOARDS = [['notice', '공지·업데이트', 'megaphone-simple'], ['free', '자유게시판', 'chats-circle'], ['trip', '장소 후기', 'map-pin-line'], ['feedback', '오류·피드백', 'bug-beetle']];
export const BOARD_IDS = BOARDS.map(b => b[0]);
export const HINT = { free: '편하게 한 줄 남겨 주십시오', trip: '언제 다녀왔는지, 그날 바람·파도·시야·하늘이 어땠는지, 다음 사람에게 줄 팁을 남겨 주십시오', feedback: '틀린 정보나 불편한 점을 알려 주십시오' };
export const EMPTY = { notice: '아직 공지가 없습니다.', free: '첫 글을 남겨 주십시오. 한 줄이면 충분합니다.', trip: '다녀온 곳의 후기를 처음으로 남겨 주십시오.', feedback: '첫 의견을 남겨 주십시오. 한 줄이면 충분합니다.' };
export const INTRO = 'GONOGO는 여러분과 같이 채워가는 지도입니다. 나만의 혹은 내가 아는 포인트, 틀린 정보, 아이디어 어떤 것이든 편하게 공유해주시면 감사하겠습니다. 정보로 모은 포인트마다 사진이 부족합니다. 직접 찍은 사진을 보내주시면 그 장소에 성함(닉네임)과 함께 게시하겠습니다.';
export const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.round(m / 60)}시간 전` : `${Math.round(m / 1440)}일 전`; };
// 기기 표시용 무작위 번호(브라우저에 저장). 서버는 이걸 그대로 믿지 않고 자기 쪽 값과 섞어 짧은 표시를 만든다
const devId = () => { try { let d = localStorage.getItem('ac:dev'); if (!d) { d = crypto.randomUUID(); localStorage.setItem('ac:dev', d); } return d; } catch { return ''; } };

// 사진: 폰에서 줄이고(긴 변 1600px) 위치 정보 없는 사본을 만든다. 원본(위치 포함)은 운영자만 보는 곳으로 따로 보낸다
async function shrink(file) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
}
async function upload(file) {
  const fd = new FormData(); fd.append('orig', file); fd.append('pub', await shrink(file), 'photo.jpg');
  const r = await fetch('/api/upload', { method: 'POST', body: fd }); if (!r.ok) throw new Error(await r.text()); return (await r.json()).key;
}
let tsLoaded = null;
let SITEKEY = '';
const turnstile = () => (tsLoaded ||= fetch('/api/config').then(r => r.json()).catch(() => ({})).then(c => new Promise(res => { SITEKEY = c.sitekey || ''; if (!SITEKEY) return res(null); const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.onload = () => res(window.turnstile); s.onerror = () => res(null); document.head.appendChild(s); })));
async function tsToken(box) {
  const ts = await turnstile(); if (!ts) return '';
  return new Promise(res => { const id = ts.render(box, { sitekey: SITEKEY, size: 'flexible', appearance: 'interaction-only', callback: t => res(t), 'error-callback': () => res('') }); box.dataset.tsid = id; });
}

// 종목 탭(12-11): 자유게시판·장소 후기는 글마다 종목 꼬리표. 위에 '전체 · 종목들' 탭으로 거른다(사람이 적을 땐 전체가, 많아지면 종목 탭이 쓸모)
export const ACT_BOARDS = ['free', 'trip'];
export const tgAct = { get: () => { try { return sessionStorage.getItem('ac:tgAct') || ''; } catch { return ''; } }, set: v => { try { sessionStorage.setItem('ac:tgAct', v); } catch { /* */ } } };
const actChips = (cur, counts, icon) => `<div class="tg-acts" role="tablist" aria-label="종목">${[['', '전체'], ['etc', '잡담'], ...ACTIVITIES.map(a => [a.id, a.short])].map(([id, n]) => `<button type="button" role="tab" data-tact="${id}" class="${id === cur ? 'on' : ''}${id && counts && !counts[id] ? ' zero' : ''}" aria-selected="${id === cur}">${esc(n)}${id && counts?.[id] ? `<small>${counts[id]}</small>` : ''}</button>`).join('')}</div>`;
const actTag = id => { const a = activityById(id); return a ? `<em class="tg-act">${esc(a.short)}</em>` : ''; };
const actName = id => (id === 'etc' ? '잡담' : activityById(id)?.short || '');

// compact: 오른쪽 아래 커뮤니티 창용(소개글 없이, 제보·글쓰기 단추는 창 아래 줄에)
export function renderTogether(main, { icon, board = 'free', compact = false }) {
  main.innerHTML = `
    ${compact ? '' : `<section class="tg-hero"><div class="tg-hl"><p class="tg-open">${icon('lock-open')}누구나 로그인 없이 바로 쓸 수 있습니다</p><p class="tg-intro">${esc(INTRO)}</p><button type="button" class="linkish tg-morebtn" data-more aria-expanded="false">더 보기</button></div>
      <div class="tg-cta"><button class="tg-btn" data-tip>${icon('paper-plane-tilt')}제보하기</button><button class="tg-btn primary" data-write>${icon('pencil-simple-line')}글쓰기</button></div></section>`}
    <div class="tg-wait"></div>
    <nav class="tg-tabs" role="tablist">${BOARDS.map(([id, n, ic]) => `<a role="tab" href="#/together/${id}" class="${id === board ? 'on' : ''}" aria-selected="${id === board}">${icon(ic)}${n}</a>`).join('')}<a href="${(window.__lang || 'ko') !== 'ko' ? '/en/blog/' : '/blog/'}">${icon('article')}블로그</a></nav>
    ${ACT_BOARDS.includes(board) ? `<div class="tg-actbar">${actChips(tgAct.get(), null, icon)}</div>` : ''}
    <div class="tg-list" aria-live="polite"><p class="tg-empty">불러오는 중…</p></div>
    <p class="tg-rules"><a href="#/together/rules">이용 규칙 · 개인정보 처리방침</a></p>`;
  main.classList.toggle('tg-compact', compact);
  const intro = main.querySelector('.tg-intro'), more = main.querySelector('[data-more]');
  if (more) more.onclick = () => { const o = intro.classList.toggle('open'); more.textContent = o ? '접기' : '더 보기'; more.setAttribute('aria-expanded', o); };
  main.querySelector('[data-tip]')?.addEventListener('click', () => openWrite(main, { kind: 'tip', board, icon }));
  main.querySelector('[data-write]')?.addEventListener('click', () => openWrite(main, { kind: 'post', board, icon }));
  const wireActs = () => main.querySelectorAll('[data-tact]').forEach(b => b.onclick = () => { tgAct.set(b.dataset.tact); main.querySelectorAll('[data-tact]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); }); load(main, board, icon); });
  wireActs();
  load(main, board, icon);
  const wt = main.querySelector('.tg-wait'); if (wt) waitingTeaser(wt, icon, { compact });
}
export const openWrite = (main, { kind, board, icon, place, act, onDone }) => openForm(main, { kind, board: board === 'notice' ? 'free' : board, icon, place, act, onDone });

// 글 제목: 첫 줄(길면 말줄임은 CSS가)
export const firstLine = t => String(t || '').split('\n').find(x => x.trim()) || '';
const titleOf = p => firstLine(p.body);
// 보는 사람 언어와 글 언어가 다르고 번역해 둔 게 있으면 번역을 먼저 보여 준다(원문 보기로 되돌림)
export const shown = p => (p.tr && (p.lang || 'ko') !== (window.__lang || 'ko') ? p.tr : p.body);
async function load(main, board, icon) {
  const box = main.querySelector('.tg-list');
  let data;
  const act = ACT_BOARDS.includes(board) ? tgAct.get() : '';
  try { const r = await fetch(`/api/posts?board=${board}${act ? `&act=${act}` : ''}&lang=${window.__lang || 'ko'}`); if (!r.ok) throw 0; data = await r.json(); if (data.off) throw 0; }
  catch { box.innerHTML = '<p class="tg-empty">글을 지금 불러오지 못했습니다. 잠시 뒤 다시 열어 주십시오.</p>'; return; }
  const posts = data.posts || [];
  if (data.acts) { const bar = main.querySelector('.tg-actbar'); if (bar) { bar.innerHTML = actChips(act, data.acts, icon); bar.querySelectorAll('[data-tact]').forEach(b => b.onclick = () => { tgAct.set(b.dataset.tact); load(main, board, icon); }); } }
  if (!posts.length) { box.innerHTML = `<p class="tg-empty">${act ? `${esc(actName(act))} 글은 아직 없습니다. 첫 글을 남겨 주십시오.` : EMPTY[board] || EMPTY.free}</p>`; return; }
  rowsInto(box, posts, icon, p => showPost(main, p, board, icon));
}
// 글 목록 줄(게시판·장소 후기 공용)
function rowsInto(box, posts, icon, open, { place = true } = {}) {
  // 목록: 한 줄씩(제목 · 쓴 사람 · 시간). 누르면 글 보기
  box.innerHTML = `<ul class="tg-rows">${posts.map((p, i) => `<li><button type="button" class="tg-rowbtn" data-i="${i}">
      <span class="tg-t" data-noi18n>${esc(firstLine(shown(p)))}</span>
      <span class="tg-m">${actTag(p.act)}${p.img ? icon('image') : ''}${p.place && place ? `${icon('map-pin')}<span class="tg-pl" data-noi18n>${esc(window.__placeName?.(p.place) || '')}</span>` : ''}<b>${esc(p.nick || '손님')}</b>${p.verified ? icon('seal-check') : ''}<time>${ago(p.created)}</time></span></button></li>`).join('')}</ul>`;
  box.querySelectorAll('.tg-rowbtn').forEach(b => { b.onclick = () => open(posts[+b.dataset.i]); });
}

// 글 하나 보기: 목록 자리에 펼친다(뒤로 → 목록)
export function showPost(main, p, board, icon, { onBack = null } = {}) {
  const box = main.querySelector('.tg-list'), id = p.id;
  const split = text => { const lines = String(text || '').split('\n'), t = firstLine(text); return [t, lines.slice(lines.indexOf(t) + 1).join('\n').replace(/^\n+/, '')]; };
  const isTr = shown(p) !== p.body, [t, rest] = split(shown(p));
  box.innerHTML = `<article class="tg-post" lang="${esc(p.lang || '')}">
      <button type="button" class="tg-back">${icon('arrow-left')}목록으로</button>
      <h3 class="tg-title" data-noi18n>${esc(t)}</h3>
      <header>${actTag(p.act)}<b>${esc(p.nick || '손님')}</b>${p.verified ? icon('seal-check') : ''}<small>#${esc(p.tag || '')}</small><time>${ago(p.created)}</time></header>
      ${p.place ? `<a class="tg-place" href="#/w/${encodeURIComponent(p.place)}">${icon('map-pin')}${esc(p.placeName || p.place)}</a>` : ''}
      ${rest ? `<p class="tg-body" data-noi18n>${esc(rest)}</p>` : ''}
      ${p.img ? `<img class="tg-img" src="/api/img/${encodeURIComponent(p.img)}" alt="" loading="lazy">` : ''}
      <footer>${isTr ? `<button class="linkish" data-orig>${icon('translate')}원문 보기</button>${board !== 'notice' ? '<small class="tg-mt">기계 번역</small>' : ''}` : (p.lang || 'ko') !== (window.__lang || 'ko') ? `<button class="linkish" data-tr>${icon('translate')}번역 보기</button>` : ''}${board !== 'notice' ? '<button class="linkish" data-rep>신고</button>' : ''}${p.hasPw || p.mine ? '<button class="linkish" data-del>지우기</button>' : ''}</footer>
      <div class="tg-endnav"><button type="button" data-tgback>${icon('arrow-left')}목록으로</button><button type="button" data-tgtop>${icon('arrow-up')}맨 위로</button></div>
    </article>`;
  (main.closest('.dock-b') || box).scrollIntoView?.({ block: 'start' });
  const el = box.firstElementChild;
  // 뒤로(아이폰 밀어서 뒤로 포함) → 이 게시판 목록. 글을 열 때 기록을 한 칸 쌓아 둔다(주소는 그대로)
  const dock = main.closest('.dock-b');
  if (!dock) {
    history.pushState({ tgPost: id }, '', location.href);
    const onPop = () => { window.removeEventListener('popstate', onPop); if (el.isConnected) { onBack ? onBack() : load(main, board, icon); if (!onBack) window.scrollTo({ top: 0 }); } };
    window.addEventListener('popstate', onPop);
    el.__pop = onPop;
  }
  const back = () => { if (!dock && history.state?.tgPost === id) history.back(); else onBack ? onBack() : load(main, board, icon); };
  el.querySelector('.tg-back').onclick = back;
  el.querySelector('[data-tgback]').onclick = back;
  el.querySelector('[data-tgtop]').onclick = () => (dock || window).scrollTo({ top: 0, behavior: 'smooth' });
  const put = text => { const [h, r] = split(text); el.querySelector('.tg-title').textContent = h; const bd = el.querySelector('.tg-body'); if (bd) bd.textContent = r; };
  el.querySelector('[data-orig]')?.addEventListener('click', e => { const b = e.currentTarget, o = b.dataset.on !== '1'; put(o ? p.body : p.tr); b.dataset.on = o ? '1' : ''; b.lastChild.textContent = o ? '번역 보기' : '원문 보기'; });
  el.querySelector('[data-tr]')?.addEventListener('click', async e => {
    const b = e.currentTarget;
    if (b.__tx) { b.__on = !b.__on; put(b.__on ? b.__tx : p.body); b.lastChild.textContent = b.__on ? '원문 보기' : '번역 보기'; return; }   // 번역 뒤에는 원문·번역 오가기
    b.disabled = true;
    // 12-10: 기계 번역(Workers AI). 번역 뒤에는 원문·번역을 오가는 단추로 바뀐다
    try {
      const r = await fetch(`/api/translate?id=${id}&lang=${window.__lang || 'ko'}`);
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw (r.status === 429 ? '오늘 번역 한도를 다 썼습니다. 내일 다시 눌러 주십시오' : r.status === 503 ? '번역을 준비하고 있습니다' : '번역하지 못했습니다. 잠시 뒤 다시 눌러 주십시오'); }
      const j = await r.json(); const tx = j.text; put(tx);
      b.__tx = tx; b.__on = true; b.disabled = false; b.lastChild.textContent = '원문 보기';
      b.insertAdjacentHTML('afterend', '<small class="tg-mt">기계 번역</small>');
    } catch (m) { b.disabled = false; b.lastChild.textContent = typeof m === 'string' ? m : '번역하지 못했습니다. 잠시 뒤 다시 눌러 주십시오'; }
  });
  el.querySelector('[data-rep]')?.addEventListener('click', async e => { e.currentTarget.disabled = true; await fetch(`/api/posts/${id}/report`, { method: 'POST' }).catch(() => {}); e.currentTarget.textContent = '신고됨'; });
  el.querySelector('[data-del]')?.addEventListener('click', async () => {
    let pw = '';
    if (p.mine) { if (!confirm(T('이 글을 지울까요?'))) return; } else { pw = prompt(T('글 비밀번호')); if (!pw) return; }
    const r = await fetch(`/api/posts/${id}/delete`, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pw }) });
    if (r.ok) (onBack ? onBack() : load(main, board, icon)); else alert(T('비밀번호가 맞지 않습니다.'));
  });
}

async function openForm(main, { kind, board, icon, place: givenPlace, act: givenAct, onDone }) {
  main.querySelector('.tg-form')?.remove();
  const [canLogin, m] = await Promise.all([loginReady(), me()]), user = m.user;
  const photoMode = kind === 'photo', tip = kind === 'tip' || photoMode;   // 사진 보내기 = 장소에 붙는 제보(승인되면 그 장소 갤러리에 이름과 함께)
  const f = document.createElement('form'); f.className = 'tg-form panel';
  f.innerHTML = `<h2>${photoMode ? '사진 보내기' : tip ? '제보하기' : `글쓰기 · ${(BOARDS.find(b => b[0] === board) || BOARDS[1])[1]}`}</h2>
    ${photoMode ? '<p class="tg-note">직접 찍은 사진을 보내 주시면 확인 후 이 포인트 사진으로 이름과 함께 실립니다.</p>' : tip ? '<p class="tg-note">운영자에게만 전달되고 게시판에는 올라가지 않습니다.</p>' : ''}
    ${photoMode ? '' : `<textarea name="body" rows="5" required maxlength="4000" placeholder="${tip ? '하고 싶은 말을 편하게 적어 주십시오' : HINT[board] || HINT.free}"></textarea>`}
    ${!tip && ACT_BOARDS.includes(board) ? `<div class="tg-actpick"><span>종목 (안 고르면 잡담)</span>${ACTIVITIES.map(a => `<button type="button" data-pact="${a.id}">${esc(a.short)}</button>`).join('')}</div>` : ''}
    <label class="tg-file${photoMode ? ' big' : ''}">${icon('image')}<span>${photoMode ? '사진 고르기 (여러 장 가능)' : `사진 ${tip ? '(여러 장 가능)' : '(선택)'}`}</span><input type="file" name="photo" accept="image/*" ${tip ? 'multiple' : ''}></label>
    ${photoMode ? '<input name="credit" maxlength="30" placeholder="사진에 표시할 이름 (비우면 \'방문자\')"><input name="caption" maxlength="80" placeholder="어떤 장면인지 한 줄 (선택)">' : ''}
    <label class="tg-consent" hidden><input type="checkbox" name="consent"> 제가 찍은 사진이고, GONOGO에 이름과 함께 게시하는 데 동의합니다. 언제든 내려달라고 할 수 있습니다.</label>
    ${!tip && user ? `<p class="tg-note">${esc(user.nick || '손님')}(으)로 올립니다</p>${user.nick ? '' : '<p class="tg-note"><a href="#/settings">닉네임 정하기</a></p>'}` : `<details class="tg-more"><summary>${tip ? '답장 받을 연락처 (선택)' : '닉네임·비밀번호 (선택)'}</summary>
      ${tip ? '<input name="contact" maxlength="120" placeholder="이메일 등. 비워 두어도 됩니다">' : '<input name="nick" maxlength="20" placeholder="닉네임 (비우면 손님)"><input name="pw" type="password" maxlength="40" placeholder="비밀번호 (글 지우기·닉네임 지키기용)">'}</details>`}
    <div class="tg-ts"></div>
    <div class="tg-row"><button type="button" class="linkish" data-cancel>닫기</button><button class="tg-btn primary" type="submit">${tip ? '보내기' : '올리기'}</button></div>
    <p class="tg-msg" role="status"></p>`;
  // 붙일 장소: 장소 화면에서 열었으면 그 장소. 아니면 '다녀왔어요'에서만 마지막에 본 장소를 제안. 칩으로 보여 주고 지울 수 있게.
  const hashPlace = ((window.__hash?.() ?? location.hash).match(/#\/(?:map\/p|detail|place)\/([^/?]+)/) || [])[1];
  let place = givenPlace || (hashPlace ? decodeURIComponent(hashPlace) : (!tip && board === 'trip' ? (sessionStorage.getItem('ac:lastPlace') || '') : ''));
  const pname = place && window.__placeName?.(place);
  if (!pname) place = '';
  if (place) {
    const chip = document.createElement('p'); chip.className = 'tg-place';
    chip.innerHTML = `${icon('map-pin-line')}<span>붙일 장소: <b>${esc(pname)}</b></span><button type="button" class="linkish" aria-label="장소 빼기">${icon('x')}</button>`;
    chip.querySelector('button').onclick = () => { place = ''; chip.remove(); };
    (f.querySelector('textarea') || f.querySelector('h2')).after(chip);
  }
  if (!tip && board === 'trip' && canLogin && !user) {   // 후기는 로그인한 사람만(가짜 후기 막기)
    f.innerHTML = `<h2>후기 쓰기</h2><p class="tg-note">후기는 로그인한 뒤에 쓸 수 있습니다. 가짜 후기를 막기 위해서입니다. 이메일은 공개되지 않습니다.</p><div class="tg-google"></div><div class="tg-row"><button type="button" class="linkish" data-cancel>닫기</button></div>`;
    f.querySelector('[data-cancel]').onclick = () => f.remove();
    const hero0 = main.querySelector('.tg-hero, .rv-h, .s5tg-fa'); if (hero0) hero0.after(f); else main.prepend(f);
    googleButton(f.querySelector('.tg-google'), { onDone: () => openForm(main, { kind, board, icon, place: givenPlace, act: givenAct, onDone }) });
    return;
  }
  const hero = main.querySelector('.tg-hero, .rv-h, .s5tg-fa'); if (hero) hero.after(f); else main.prepend(f);
  f.scrollIntoView?.({ block: 'start' });
  f.querySelector('textarea')?.focus();
  let act = givenAct || (ACT_BOARDS.includes(board) ? tgAct.get() : '') || '';
  if (act === 'etc') act = '';
  if (!act && place) act = (window.__placeActs?.(place) || [])[0] || '';
  const paintAct = () => f.querySelectorAll('[data-pact]').forEach(b => { b.classList.toggle('on', b.dataset.pact === act); b.setAttribute('aria-pressed', b.dataset.pact === act); });
  f.querySelectorAll('[data-pact]').forEach(b => b.onclick = () => { act = act === b.dataset.pact ? '' : b.dataset.pact; paintAct(); });
  paintAct();
  const file = f.querySelector('[name=photo]'), consent = f.querySelector('.tg-consent');
  file.onchange = () => { consent.hidden = !file.files.length; f.querySelector('.tg-file span').textContent = file.files.length ? `사진 ${file.files.length}장` : `사진 ${tip ? '(여러 장 가능)' : '(선택)'}`; };
  f.querySelector('[data-cancel]').onclick = () => f.remove();
  f.onsubmit = async e => {
    e.preventDefault();
    const msg = f.querySelector('.tg-msg'), btn = f.querySelector('[type=submit]');
    if (photoMode && !file.files.length) { msg.textContent = '보낼 사진을 골라 주십시오.'; return; }
    if (photoMode && !place) { msg.textContent = '어느 포인트 사진인지 알 수 없습니다. 포인트 화면에서 다시 열어 주십시오.'; return; }
    if (file.files.length && !f.consent.checked) { msg.textContent = '사진을 올리려면 동의에 체크해 주십시오.'; return; }
    btn.disabled = true; msg.textContent = '보내는 중…';
    try {
      const token = await tsToken(f.querySelector('.tg-ts'));
      const imgs = []; for (const x of [...file.files].slice(0, tip ? 6 : 1)) imgs.push(await upload(x));
      const payload = { body: f.body?.value || (photoMode ? `[사진 보내기] ${f.caption.value || ''}`.trim() : ''), imgs, token, dev: devId(), lang: window.__lang || 'ko', place, consent: !!f.consent.checked };
      if (photoMode) Object.assign(payload, { credit: f.credit.value, caption: f.caption.value });
      if (tip) payload.contact = f.contact.value; else Object.assign(payload, { board, act, nick: f.nick?.value || '', pw: f.pw?.value || '' });
      const r = await fetch(tip ? '/api/tip' : '/api/posts', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || '보내지 못했습니다');
      if (!tip && j.id) { try { const L = JSON.parse(localStorage.getItem('ac:myposts') || '[]'); L.push(j.id); localStorage.setItem('ac:myposts', JSON.stringify(L.slice(-200))); } catch { /* */ } }   // 내 활동(12-11): 이 기기에서 쓴 글
      msg.textContent = photoMode ? '고맙습니다! 확인 후 이 포인트 사진으로 실립니다.' : tip ? '고맙습니다! 운영자에게 전달됐습니다.' : '올렸습니다.';
      if (onDone) { setTimeout(() => { f.remove(); onDone(); }, 900); return; }
      setTimeout(() => { f.remove(); if (!tip) location.hash = `#/together/${board}`; }, 900);
      if (!tip) setTimeout(() => window.dispatchEvent(new HashChangeEvent('hashchange')), 950);
    } catch (err) { msg.textContent = err.message || '보내지 못했습니다'; btn.disabled = false; }
  };
}

export function renderRules(main) {
  main.innerHTML = `<section class="panel tg-doc">
    <h2>이용 규칙</h2>
    <ul><li>글은 쓴 사람이 책임집니다. 광고·욕설·남을 해치는 글은 지웁니다.</li>
    <li>신고가 들어온 글은 먼저 숨기고 운영자가 확인합니다.</li>
    <li>사진은 직접 찍은 것만 올려 주십시오. 저작권은 찍은 분에게 있고, GONOGO는 사이트에 보여 주는 권리만 받습니다. 내려달라고 하시면 바로 내립니다.</li>
    <li>다른 사람 얼굴이 알아볼 수 있게 나온 사진은 올리지 않거나 흐리게 처리합니다.</li>
    <li>기록과 의견은 그날 그 사람의 경험입니다. 오늘 상황은 다를 수 있으니 안전 판단의 단독 근거로 쓰지 마십시오.</li></ul>
    <h2>개인정보 처리방침</h2>
    <ul><li>로그인은 선택입니다. 로그인하지 않아도 판정·안전 정보·게시판을 모두 쓸 수 있습니다(장소 후기 쓰기와 알림만 로그인이 필요합니다).</li>
    <li>구글로 로그인하면 구글 계정 번호와 이메일 주소만 받습니다. 이메일은 계정 확인과 삭제 요청 응대에만 쓰고 화면에 공개하지 않습니다. 이름·사진·연락처는 받지 않습니다.</li>
    <li>로그인한 분의 계정에는 직접 정한 닉네임, 찜 목록, 여권 국가, 판정 기준, 걸어 둔 알림을 저장합니다. 로그인 유지를 위해 이 기기에 로그인 쿠키(180일)를 둡니다.</li>
    <li>알림을 켜면 브라우저가 만든 알림 받는 주소를 저장합니다. 위치는 저장하지 않습니다. 알림을 끄거나 계정을 지우면 함께 지웁니다.</li>
    <li>계정 삭제는 '설정' 맨 아래에서 바로 할 수 있습니다. 계정·설정·알림은 바로 지워지고, 쓴 글은 작성자 표시 없이 남습니다(글마다 지울 수 있습니다).</li>
    <li>제보의 연락처 칸은 적은 경우에만 답장에 씁니다.</li>
    <li>도배·광고를 막으려고 접속 주소(IP)를 알아볼 수 없게 바꾼 값과 기기 표시 값을 30일 동안 보관합니다.</li>
    <li>방문 통계는 IP·쿠키 없이 셉니다. 사이트를 고치는 데 쓰려고 방문 한 번마다 나라·도시·통신망 이름·기기와 브라우저 종류·처음 연 화면·본 장소·사이트 안 검색어를 IP 없이 30일 동안 보관합니다. 이 방문을 묶는 번호는 창을 닫으면 사라지고, 오늘 처음 온 기기인지 알기 위해 날짜와 방문 표시만 이 기기에 적어 둡니다.</li>
    <li>사진의 위치 정보는 공개하지 않습니다. 원본은 운영자만 보며 장소 정보를 고치는 데에만 씁니다.</li>
    <li>글·사진을 내려 달라는 요청은 제보하기로 보내 주시면 바로 처리합니다.</li></ul></section>`;
}

// 장소 후기(12-11): 장소 화면 소개 탭 '다녀온 사람들'. 이 장소 글 → 없으면 가까운 곳(30km) → 같은 나라·지역 글로 넓혀 보여 준다(빈 칸 대신).
// 후기와 게시판은 같은 글이다(장소·종목 꼬리표가 붙은 '장소 후기' 글). 제한구역도 똑같이 후기(12-11 사용자).
export function mountReviews(host, p, { icon, nearIds = [], regionIds = [], after = null, act = '' }) {
  host.querySelector(':scope .rv')?.remove();
  const sec = document.createElement('section'); sec.className = 'rv panel'; sec.dataset.g3 = 'here';
  after ? after.after(sec) : host.append(sec);
  sec.innerHTML = `<div class="rv-h"><h3>${icon('chats-circle')}다녀온 사람들</h3><button type="button" class="tg-btn" data-rvw>${icon('pencil-simple-line')}후기 쓰기</button></div><div class="tg-list"><p class="tg-empty">불러오는 중…</p></div>`;
  const list = sec.querySelector('.tg-list'), lang = window.__lang || 'ko';
  const get = async ids => { const r = await fetch(`/api/posts?places=${ids.map(encodeURIComponent).join(',')}&lang=${lang}`); const j = r.ok ? await r.json() : { off: 1 }; if (j.off) throw new Error('x'); return j.posts || []; };
  let all = 5;
  const draw = async () => {
    let posts = [], scope = '';
    try {
      posts = await get([p.id]);
      if (!posts.length && nearIds.length) { posts = await get(nearIds.slice(0, 60)); scope = 'near'; }
      if (!posts.length && regionIds.length) { posts = await get(regionIds.slice(0, 60)); scope = 'region'; }
    } catch { list.innerHTML = '<p class="tg-empty">후기를 지금 불러오지 못했습니다. 잠시 뒤 다시 열어 주십시오.</p>'; return; }
    if (!sec.isConnected) return;
    if (!posts.length) { list.innerHTML = '<p class="tg-empty">아직 후기가 없습니다. 다녀오셨다면 첫 후기를 남겨 주십시오.</p>'; return; }
    const note = scope === 'near' ? '<p class="rv-scope">이 장소 후기는 아직 없어 가까운 곳(30km 안) 후기를 보여 드립니다.</p>' : scope === 'region' ? '<p class="rv-scope">이 장소 후기는 아직 없어 같은 지역 후기를 보여 드립니다.</p>' : '';
    list.innerHTML = `${note}<div class="rv-rows"></div>${posts.length > all ? `<button type="button" class="linkish rv-more" data-rvmore>후기 ${posts.length - all}개 더 보기</button>` : ''}`;
    rowsInto(list.querySelector('.rv-rows'), posts.slice(0, all), icon, post => showPost(sec, post, 'trip', icon, { onBack: draw }), { place: !!scope });
    list.querySelector('[data-rvmore]')?.addEventListener('click', () => { all = 50; draw(); });
  };
  sec.querySelector('[data-rvw]').onclick = () => openWrite(sec, { kind: 'post', board: 'trip', icon, place: p.id, act: act || p.acts?.[0] || '', onDone: draw });
  draw();
  return sec;
}

// 카드 후기(12-11): 장소 카드에 테두리 상자 하나, 이 장소 후기 최대 3개(한 줄씩). 오른쪽 위 '더보기 ›'는 상세 소개 탭의 후기 칸으로.
// 후기가 없으면 상자 대신 한 줄('첫 후기 남기기 ›')만 — 카드는 빨리 훑는 곳이라 빈 상자를 크게 두지 않는다.
export async function cardReviews(slot, p, { icon, onMore, onWrite, onSize }) {
  if (!slot || !p?.id || String(p.id).startsWith('pt:')) return;
  let posts = [];
  try { const r = await fetch(`/api/posts?places=${encodeURIComponent(p.id)}&lang=${window.__lang || 'ko'}`); if (!r.ok) return; posts = (await r.json()).posts || []; } catch { return; }
  if (!slot.isConnected) return;
  const shown = p2 => (p2.tr && (p2.lang || 'ko') !== (window.__lang || 'ko') ? p2.tr : p2.body);
  slot.innerHTML = posts.length
    ? `<div class="hs-rv"><div class="hs-rv-h"><b>${icon('chats-circle')}후기 <small>${posts.length >= 50 ? '50+' : posts.length}</small></b><button type="button" class="hs-rv-more" data-rvmore>더보기 ›</button></div>
       <ul>${posts.slice(0, 3).map(x => `<li>${actTag(x.act)}<span data-noi18n>${esc(firstLine(shown(x)))}</span><time>${ago(x.created)}</time></li>`).join('')}</ul></div>`
    : `<button type="button" class="hs-rv-empty" data-rvwrite>${icon('chats-circle')}<span>아직 후기가 없습니다</span><b>첫 후기 남기기 ›</b></button>`;
  slot.querySelector('[data-rvmore]')?.addEventListener('click', e => { e.stopPropagation(); onMore?.(); });
  slot.querySelector('.hs-rv ul')?.addEventListener('click', e => { e.stopPropagation(); onMore?.(); });
  slot.querySelector('[data-rvwrite]')?.addEventListener('click', e => { e.stopPropagation(); onWrite?.(); });
  onSize?.();
}

// 오른쪽 아래 '커뮤니티' 채팅창: 단추를 누르면 게시판이 작은 창으로 뜬다(글 목록 한 줄씩 → 눌러서 글 보기).
// 접기 · 전체 화면 · 같이 만들기 탭으로 가기. 창 아래 줄에 제보하기·글쓰기.
// 같이 만들기 탭·장소 카드·상세 화면에서는 단추를 숨긴다.
import { renderTogether, openWrite } from './together.js?v=20261223181516';

export function mountDock(icon, logo = '') {
  const fab = document.createElement('button');
  fab.type = 'button'; fab.className = 'dock-fab'; fab.setAttribute('aria-label', '커뮤니티 열기');
  fab.innerHTML = `${icon('chat-circle-dots')}<span>커뮤니티</span>`;
  const win = document.createElement('section');
  win.className = 'dock-win'; win.hidden = true; win.setAttribute('aria-label', '커뮤니티');
  win.innerHTML = `<header class="dock-h"><a class="dock-logo logo" href="#/map" data-home aria-label="GONOGO 처음 화면으로" title="처음 화면으로">${logo}</a><div><b>${icon('users-three')}커뮤니티</b><small>${icon('lock-open')}누구나 로그인 없이 쓸 수 있습니다</small></div>
      <button type="button" data-full aria-label="전체 화면" title="전체 화면">${icon('arrows-out-simple')}</button>
      <a href="#/together" data-go aria-label="같이 만들기에서 열기" title="같이 만들기에서 열기">${icon('arrow-square-out')}</a>
      <button type="button" data-close aria-label="접기" title="접기">${icon('caret-down')}</button></header>
    <div class="dock-b"></div>
    <footer class="dock-f"><button type="button" class="tg-btn" data-tip>${icon('paper-plane-tilt')}제보하기</button><button type="button" class="tg-btn primary" data-write>${icon('pencil-simple-line')}글쓰기</button></footer>`;
  document.body.append(fab, win);
  const body = win.querySelector('.dock-b');
  let board = 'free';
  const draw = () => renderTogether(body, { icon, board, compact: true });
  const show = () => { draw(); win.hidden = false; fab.hidden = true; };
  const hide = () => { win.hidden = true; win.classList.remove('full'); sync(); };
  fab.onclick = show;
  win.querySelector('[data-close]').onclick = hide;
  win.querySelector('[data-full]').onclick = () => { const f = win.classList.toggle('full'); win.querySelector('[data-full]').innerHTML = icon(f ? 'arrows-in-simple' : 'arrows-out-simple'); };
  win.querySelector('[data-go]').onclick = () => hide();
  // 로고: 창을 닫고 지도 첫 화면으로(초기화). ESC: 창 닫기(글쓰기 창이 열려 있으면 그것부터 닫음)
  win.querySelector('[data-home]').onclick = () => hide();
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || win.hidden) return;
    if (document.querySelector('.pass-pop, .pm-view, .viewer')) return;   // 다른 겹창이 위에 있으면 그쪽이 먼저
    const f = body.querySelector('.tg-form'); if (f) { f.remove(); return; }
    hide();
  });
  win.querySelector('[data-tip]').onclick = () => openWrite(body, { kind: 'tip', board, icon });
  // 장소 사진 칸·사진 기다리는 곳 목록에서: 창을 열고 그 장소가 붙은 '사진 보내기'를 바로 띄운다
  window.__sendPhoto = place => {
    // '같이 만들기' 화면에서는 이 창이 자동으로 접히므로(sync) 화면 안에 바로 띄운다(12-10: 열렸다 바로 꺼지던 것)
    const main = /^#\/together/.test(window.__hash?.() ?? location.hash) && document.querySelector('#app main');
    if (main) return openWrite(main, { kind: 'photo', board, icon, place });
    show(); openWrite(body, { kind: 'photo', board, icon, place });
  };
  win.querySelector('[data-write]').onclick = () => openWrite(body, { kind: 'post', board, icon });
  // 창 안의 게시판 탭은 창 안에서 바꾼다(화면 이동 없이)
  body.addEventListener('click', e => {
    const a = e.target.closest('.tg-tabs a'); if (!a) return;
    e.preventDefault(); board = (a.getAttribute('href').match(/together\/(\w+)/) || [])[1] || 'free'; draw();
  });
  // 자리: 단추와 가로로 겹치는 아래쪽 요소(폰 지도 종목 줄·아래 메뉴·지구본 지도 출처 단추) 바로 위
  // 지구본 지도만 본다: 상세의 작은 지도(안전 묶음·현장 지도) 출처 단추까지 피하면 스크롤할 때 단추가 화면 가운데로 튀었다(12-10)
  function place() {
    if (fab.hidden) return;
    if (innerWidth < 760 && document.body.classList.contains('is-home')) { fab.style.removeProperty('bottom'); return; }   // 12-22 대표 '판 올라갈 때마다 움직임': 폰 지도에선 오른쪽 단추 줄 맨 아래 고정(CSS)
    const fr = fab.getBoundingClientRect(), L = fr.left - 8, R = fr.right + 8;
    const wlOn = innerWidth < 760 && document.body.classList.contains('wl-on');   // 12-22 폰 지역 판: 판 바로 위 오른쪽(CSS 의 다른 자리 규칙보다 앞서게 important)
    const els = [...document.querySelectorAll('.h2-ctl, .tabbar, #h2map .maplibregl-ctrl-bottom-right, .h2-sheet, body > .a7dbar' + (wlOn ? ', .wl' : ''))];   /* 7안 자세히 아래 바 위로 */
    const tops = els.filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden').map(el => el.getBoundingClientRect())
      .filter(r => r.width && r.height && r.top > innerHeight * 0.5 && r.left < R && r.right > L).map(r => r.top);
    const top = tops.length ? Math.min(...tops) : innerHeight - 6;
    const b = `${Math.round(innerHeight - top + 10)}px`;
    if (wlOn) { if (fab.style.getPropertyValue('bottom') !== b || !fab.style.getPropertyPriority('bottom')) fab.style.setProperty('bottom', b, 'important'); }
    else if (fab.style.bottom !== b || fab.style.getPropertyPriority('bottom')) { fab.style.removeProperty('bottom'); fab.style.bottom = b; }
    win.style.setProperty('--dock-bottom', b);
  }
  function sync() {
    const onTogether = /^#\/together/.test(window.__hash?.() ?? location.hash);
    // 장소 카드·상세 화면: PC는 그대로(카드는 왼쪽), 폰은 아이콘만 작게. 폰에서 카드를 크게 펼쳤을 때만 숨긴다(판정 칸을 가리지 않게)
    const busy = /^#\/(?:map\/p|detail|place)\//.test(window.__hash?.() ?? location.hash) || !!document.querySelector('.hs-head')?.offsetParent;
    const narrow = innerWidth < 760, sh = document.querySelector('.h2-sheet');
    const wlb = narrow && document.body.classList.contains('wl-on') && !document.body.classList.contains('wl-card') && document.querySelector('.wl');
    const tall = narrow && ((sh && sh.getClientRects().length && sh.getBoundingClientRect().top < innerHeight * 0.5) || (wlb && wlb.getBoundingClientRect().top < innerHeight * 0.5));   // 판을 반 넘게 올리면 숨김(접기·목록 안 가리게)
    if (onTogether && !win.hidden) hide();
    fab.hidden = onTogether || !win.hidden || !!tall;
    fab.classList.toggle('mini', busy && narrow);
    place();
  }
  addEventListener('hashchange', () => setTimeout(sync, 80));
  addEventListener('resize', place);
  addEventListener('wl:stage', () => setTimeout(sync, 300));
  setInterval(sync, 600);
  sync();
}

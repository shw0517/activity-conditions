// 오른쪽 아래 '커뮤니티' 채팅창: 동그란 단추를 누르면 게시판(같이 만들기와 같은 내용)이 작은 창으로 뜬다.
// 접기 · 전체 화면 · 같이 만들기 탭으로 가기. 같이 만들기 탭·장소 카드·상세 화면에서는 숨긴다.
import { renderTogether } from './together.js?v=20261207121908';

export function mountDock(icon) {
  const fab = document.createElement('button');
  fab.type = 'button'; fab.className = 'dock-fab'; fab.setAttribute('aria-label', '커뮤니티 열기');
  fab.innerHTML = `${icon('chat-circle-dots')}<span>커뮤니티</span>`;
  const win = document.createElement('section');
  win.className = 'dock-win'; win.hidden = true; win.setAttribute('aria-label', '커뮤니티');
  win.innerHTML = `<header class="dock-h"><div><b>${icon('users-three')}커뮤니티</b><small>${icon('lock-open')}누구나 로그인 없이 쓸 수 있어요</small></div>
      <button type="button" data-full aria-label="전체 화면" title="전체 화면">${icon('arrows-out-simple')}</button>
      <a href="#/together" data-go aria-label="같이 만들기에서 열기" title="같이 만들기에서 열기">${icon('arrow-square-out')}</a>
      <button type="button" data-close aria-label="접기" title="접기">${icon('caret-down')}</button></header>
    <div class="dock-b"></div>`;
  document.body.append(fab, win);
  const body = win.querySelector('.dock-b');
  let board = 'feedback';
  const show = () => { renderTogether(body, { icon, board }); win.hidden = false; fab.hidden = true; };
  const hide = () => { win.hidden = true; win.classList.remove('full'); sync(); };
  fab.onclick = show;
  win.querySelector('[data-close]').onclick = hide;
  win.querySelector('[data-full]').onclick = () => { const f = win.classList.toggle('full'); win.querySelector('[data-full]').innerHTML = icon(f ? 'arrows-in-simple' : 'arrows-out-simple'); };
  win.querySelector('[data-go]').onclick = () => hide();
  // 창 안의 게시판 탭은 창 안에서 바꾼다(화면 이동 없이)
  body.addEventListener('click', e => {
    const a = e.target.closest('.tg-tabs a'); if (!a) return;
    e.preventDefault(); board = (a.getAttribute('href').match(/together\/(\w+)/) || [])[1] || 'feedback'; renderTogether(body, { icon, board });
  });
  // 자리: 지도 화면은 아래 종목 줄 위, 다른 화면은 아래 메뉴 위
  function place() {
    if (fab.hidden) return;
    const ctl = document.querySelector('.h2-ctl'), tab = document.querySelector('.tabbar');
    const tops = [ctl, tab].filter(el => el && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden").map(el => el.getBoundingClientRect().top).filter(t => t > innerHeight * 0.4);
    const top = tops.length ? Math.min(...tops) : innerHeight;
    fab.style.bottom = `${Math.round(innerHeight - top + 10)}px`;
  }
  function sync() {
    const onTogether = /^#\/together/.test(location.hash);
    // 장소 카드·상세 화면에서는 판정 칸을 가리므로 단추를 숨긴다(창은 열려 있으면 그대로)
    const busy = /^#\/(?:map\/p|detail|place)\//.test(location.hash) || !!document.querySelector('.hs-head')?.offsetParent;
    if (onTogether && !win.hidden) hide();
    fab.hidden = onTogether || busy || !win.hidden;
    place();
  }
  addEventListener('hashchange', () => setTimeout(sync, 80));
  addEventListener('resize', place);
  setInterval(sync, 600);
  sync();
}

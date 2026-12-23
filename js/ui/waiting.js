// 사진을 기다리는 곳: 등록 포인트 중 사진이 한 장도 없는 곳. '같이 채워 가는 지도' — 다녀온 사람이 첫 사진을 보내게 한다.
//  - 같이 만들기 › 사진을 기다리는 곳 페이지(#/together/photos): 활동별로 걸러 보기, 줄마다 [보기] [사진 보내기]
//  - 커뮤니티 창·같이 만들기 첫 화면: 3곳만 가볍게(전부 보기 →)
//  - 메뉴 '같이 만들기'에 숫자 배지, 지도 '점 N곳' 옆에 'N곳 사진을 기다려요'
import { PLACES } from '../places.js?v=20261224043533';
import { loadMedia } from './placemedia.js?v=20261224043533';
import { ACTIVITIES } from '../activities/index.js?v=20261224043533';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let W = null;
export const waitingPlaces = () => (W ||= loadMedia().then(pm => PLACES.filter(p => p.acts?.length && !p.custom && !String(p.id).startsWith('pt:') && !(pm[p.id]?.photos?.length))));
export const waitingCount = () => waitingPlaces().then(l => l.length);
const actName = id => (ACTIVITIES.find(a => a.id === id) || {}).short || (ACTIVITIES.find(a => a.id === id) || {}).name || id;

// 메뉴 배지와 지도 안내 줄(숫자는 CSS 변수로: 화면을 다시 그려도 유지)
export async function markWaiting() {
  const l = await waitingPlaces().catch(() => []), n = l.length;
  window.__waitIds = new Set(l.map(p => p.id));
  document.documentElement.style.setProperty('--waiting', n ? `"${n}"` : 'none');
  document.documentElement.dataset.waiting = n || '';
  dispatchEvent(new Event('gonogo:waiting'));   // 지도 화면이 안내 줄을 다시 그리게
}

// 짧은 목록(3곳): 무작위로 섞어 매번 다른 곳이 보이게
export async function waitingTeaser(box, icon, { compact = false } = {}) {
  const l = await waitingPlaces().catch(() => []);
  if (!l.length || !box.isConnected) return;
  const pick = [...l].sort(() => Math.random() - 0.5).slice(0, compact ? 2 : 3);
  box.innerHTML = `<div class="wt${compact ? ' sm' : ''}"><p class="wt-h">${icon('camera-plus')}<b>사진을 기다리는 곳</b><small>${l.length}곳</small><a href="#/together/photos">전부 보기</a></p>
    <ul>${pick.map(p => `<li><a href="#/detail/${encodeURIComponent(p.id)}/${p.acts[0]}"><b>${esc(p.name)}</b><small>${esc(actName(p.acts[0]))} · ${esc(p.region || '')}</small></a><button type="button" class="wt-send" data-send="${esc(p.id)}" aria-label="${esc(p.name)} 사진 보내기">${icon('camera-plus')}<span>보내기</span></button></li>`).join('')}</ul></div>`;
  box.querySelectorAll('[data-send]').forEach(b => { b.onclick = () => window.__sendPhoto?.(b.dataset.send); });
}

// 전체 페이지
export async function renderWaiting(main, icon) {
  main.innerHTML = `<section class="tg-hero wt-page"><h2>${icon('camera-plus')}사진을 기다리는 곳</h2>
    <p class="tg-intro">GONOGO는 같이 채워 가는 지도입니다. 아래 포인트는 아직 사진이 한 장도 없습니다. 다녀오셨다면 직접 찍은 사진 한 장만 보내 주십시오. 확인 후 이름과 함께 그 포인트의 사진으로 실립니다.</p>
    <nav class="wt-acts" aria-label="활동"></nav></section><div class="wt-list"><p class="tg-empty">불러오는 중…</p></div>
    <p class="tg-rules"><a href="#/together/rules">이용 규칙 · 개인정보 처리방침</a></p>`;
  const l = await waitingPlaces().catch(() => []);
  const list = main.querySelector('.wt-list'), nav = main.querySelector('.wt-acts');
  if (!l.length) { list.innerHTML = '<p class="tg-empty">지금은 모든 포인트에 사진이 있습니다. 고맙습니다!</p>'; return; }
  const acts = [...new Set(l.map(p => p.acts[0]))].sort((a, b) => l.filter(p => p.acts[0] === b).length - l.filter(p => p.acts[0] === a).length);
  let on = 'all';
  const draw = () => {
    nav.innerHTML = [['all', `전체 ${l.length}`], ...acts.map(a => [a, `${actName(a)} ${l.filter(p => p.acts[0] === a).length}`])].map(([k, t]) => `<button type="button" class="chipbtn ${on === k ? 'on' : ''}" data-a="${k}" aria-pressed="${on === k}">${esc(t)}</button>`).join('');
    nav.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => { on = b.dataset.a; draw(); }; });
    const rows = l.filter(p => on === 'all' || p.acts[0] === on).sort((a, b) => (a.region !== '한국') - (b.region !== '한국') || a.name.localeCompare(b.name, 'ko'));
    list.innerHTML = `<ul class="list panel wt-rows">${rows.map(p => `<li><a href="#/detail/${encodeURIComponent(p.id)}/${p.acts[0]}"><span class="txt"><b>${esc(p.name)}</b><small>${esc(actName(p.acts[0]))} · ${esc([p.area, p.region].filter(Boolean).join(' · '))}</small></span></a><button type="button" class="wt-send" data-send="${esc(p.id)}">${icon('camera-plus')}사진 보내기</button></li>`).join('')}</ul>`;
    list.querySelectorAll('[data-send]').forEach(b => { b.onclick = () => window.__sendPhoto?.(b.dataset.send); });
  };
  draw();
}

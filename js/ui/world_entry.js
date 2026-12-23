// 첫 화면(12-20 대표 '붙여'): 지구본은 그대로 뒤에서 돌고, 위에 '어디 가세요?' 검색 + 아래 '이번 달 가기 좋은 여행지' 사진 카드.
// 고르면 지도(map.js window.__world)가 나라·지역을 열고 옆 판이 여행지 한 장이 됨. 나라·지역을 고른 동안·장소 카드가 떠 있는 동안은 숨김.
// 기존 왼쪽 판(검색·종목·오늘 좋은 곳 판정)은 지우지 않고 '오늘 활동 판정 보기'로 열고 닫음.
import { thumb } from './map.js?v=20261223163626';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = t => String(t || '').toLowerCase().replace(/[\s·()（）,\-]/g, '');
const KIND = { z: '지역', c: '도시·여행지', k: '나라' };

export async function mountEntry(host, map) {
  if (host.querySelector('.we')) return;
  const mon = new Date().getMonth() + 1;
  const css = document.createElement('style');
  css.textContent = `
.we{position:absolute;z-index:31;left:24px;top:84px;width:min(480px,calc(100% - 48px));color:#f1f1f1;font:15px/1.5 Pretendard,system-ui,sans-serif}
.we .kick{font-size:13px;opacity:.75;margin:0 0 6px;text-shadow:0 1px 6px rgba(0,0,0,.6)}
.we h1{font-size:30px;line-height:1.2;margin:0 0 12px;letter-spacing:-.02em;text-shadow:0 2px 12px rgba(0,0,0,.6)}
.we .sb{position:relative}.we .sb input{box-sizing:border-box;width:100%;font:16px Pretendard,system-ui,sans-serif;color:#f1f1f1;background:rgba(22,22,24,.92);border:1.5px solid rgba(255,255,255,.14);border-radius:14px;padding:14px 16px 14px 44px;outline:none;box-shadow:0 10px 30px rgba(0,0,0,.4)}
.we .sb input:focus{border-color:rgba(255,255,255,.45)}.we .sb svg{position:absolute;left:15px;top:16px;opacity:.7}
:is(.we,.s5-where) .sb{display:flex;gap:8px;align-items:stretch}:is(.we,.s5-where) .sbw{position:relative;flex:1;min-width:0;display:block}:is(.we,.s5-where) .sb .cal{flex:none;display:flex;align-items:center;gap:7px;padding:0 16px;font:600 15px Pretendard,system-ui,sans-serif;color:inherit;background:rgba(22,22,24,.92);border:1.5px solid rgba(255,255,255,.14);border-radius:14px;cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.4);white-space:nowrap}:is(.we,.s5-where) .sb .cal:hover,:is(.we,.s5-where) .sb .cal[aria-expanded=true]{border-color:rgba(255,255,255,.45)}:is(.we,.s5-where) .sb .cal svg{position:static;opacity:.85}
:is(.we,.s5-where) .calp{position:absolute;right:0;top:calc(100% + 6px);z-index:6;width:min(340px,calc(100vw - 32px));box-sizing:border-box;padding:14px;background:rgba(22,22,24,.98);border:1px solid rgba(255,255,255,.14);border-radius:14px;box-shadow:0 16px 40px rgba(0,0,0,.5);font-size:14px}:is(.we,.s5-where) .calp[hidden]{display:none}:is(.we,.s5-where) .calp .seg{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:3px;border-radius:10px;background:rgba(255,255,255,.07)}:is(.we,.s5-where) .calp .seg button{padding:8px;border:0;border-radius:8px;background:none;color:inherit;font:600 14px Pretendard,system-ui,sans-serif;cursor:pointer}:is(.we,.s5-where) .calp .seg button.on{background:rgba(255,255,255,.16)}:is(.we,.s5-where) .calp .dd{display:grid;gap:8px;margin-top:12px}:is(.we,.s5-where) .calp .dd label{display:flex;align-items:center;justify-content:space-between;gap:10px}:is(.we,.s5-where) .calp .dd label>span{white-space:nowrap;flex:none}:is(.we,.s5-where) .calp .dd input{flex:1;min-width:0;max-width:190px}:is(.we,.s5-where) .calp .dd input{font:15px Pretendard,system-ui,sans-serif;color:inherit;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.16);border-radius:9px;padding:7px 9px;color-scheme:dark}:is(.we,.s5-where) .calp.one .l2{display:none}:is(.we,.s5-where) .calp .qk{display:flex;gap:6px;margin-top:12px}:is(.we,.s5-where) .calp .qk button{padding:8px 12px;border:1px solid rgba(255,255,255,.18);border-radius:999px;background:none;color:inherit;font:13px Pretendard,system-ui,sans-serif;cursor:pointer}:is(.we,.s5-where) .calp .qk .ok{margin-left:auto;border:0;background:#f1f1f1;color:#111;font-weight:700}:is(.we,.s5-where) .calp .dtn{margin:10px 0 0;font-size:12px;opacity:.75;background:none;padding:0}
:root[data-theme="light"] :is(.we,.s5-where) .sb .cal,:root[data-theme="light"] :is(.we,.s5-where) .calp{color:#16181b;background:rgba(255,255,255,.97);border-color:rgba(0,0,0,.14)}:root[data-theme="light"] :is(.we,.s5-where) .calp .dd input{color-scheme:light;border-color:rgba(0,0,0,.16)}:root[data-theme="light"] :is(.we,.s5-where) .calp .seg{background:rgba(0,0,0,.06)}:root[data-theme="light"] :is(.we,.s5-where) .calp .seg button.on{background:#fff}:root[data-theme="light"] :is(.we,.s5-where) .calp .qk button{border-color:rgba(0,0,0,.18)}:root[data-theme="light"] :is(.we,.s5-where) .calp .qk .ok{background:#16181b;color:#fff}
:is(.we,.s5-where) .res .sep{padding:8px 14px 4px;font-size:12px;opacity:.6;border-top:1px solid rgba(255,255,255,.08)}
.we .res{position:absolute;left:0;right:0;top:calc(100% + 6px);background:rgba(22,22,24,.97);border:1px solid rgba(255,255,255,.12);border-radius:12px;max-height:46vh;overflow-y:auto;display:none}
.we .res.on{display:block}.we .res button{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:baseline;gap:10px;width:100%;padding:11px 16px;border-top:1px solid rgba(255,255,255,.08)}.we .res button:first-child{border-top:0}
.we .res button:hover,.we .res button.k{background:rgba(255,255,255,.08)}.we .res b{font-size:15px}.we .res span{font-size:13px;opacity:.7}.we .res em{margin-left:auto;font-style:normal;font-size:12px;opacity:.7;white-space:nowrap}.we .res .none{padding:12px 16px;font-size:14px;opacity:.7}
.we .dt{display:flex;align-items:center;gap:10px;margin-top:10px;font-size:13px;text-shadow:0 1px 6px rgba(0,0,0,.6)}.we .dt label{display:flex;align-items:center;gap:6px;font-weight:600}.we .dt input{font:14px Pretendard,system-ui,sans-serif;color:#f1f1f1;background:rgba(22,22,24,.92);border:1px solid rgba(255,255,255,.2);border-radius:8px;padding:5px 8px;color-scheme:dark}.we .dtn{opacity:.8}
.we .chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.we .chips button{all:unset;cursor:pointer;font-size:13px;padding:6px 12px;border:1px solid rgba(255,255,255,.18);border-radius:999px;background:rgba(0,0,0,.4)}.we .chips button:hover{border-color:rgba(255,255,255,.55)}
.we .s5b{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;margin-top:14px;font:600 14px Pretendard,system-ui,sans-serif;padding:10px 16px;border-radius:999px;background:rgba(22,22,24,.92);border:1px solid rgba(255,255,255,.22);box-shadow:0 6px 18px rgba(0,0,0,.3)}.we .s5b:hover{border-color:rgba(255,255,255,.55)}:root[data-theme="light"] .we .s5b{background:#fff;border-color:rgba(0,0,0,.14)}
.we.we-moved{display:none!important}html body .s5p.s5p .we-rail{display:block!important}.s5p .we-rail{position:static;padding:12px 16px 14px;background:none;border-bottom:1px solid rgba(255,255,255,.08);color:inherit}.s5p .we-rail .card{flex-basis:150px}.s5p .we-rail .im{height:84px}.s5p .we-rail .r2{display:none}
.we-rail{position:absolute;z-index:31;left:0;right:0;bottom:0;padding:12px 24px 18px;background:linear-gradient(0deg,rgba(0,0,0,.8) 45%,rgba(0,0,0,0));color:#f1f1f1;font:15px/1.5 Pretendard,system-ui,sans-serif}
.we-rail h2{font-size:15px;margin:0 0 10px;display:flex;align-items:center;gap:8px}.we-rail h2 i{width:9px;height:9px;border-radius:50%;background:#d4af37}.we-rail h2 small{font-weight:400;opacity:.7;font-size:12px}
.we-rail .rf{all:unset;cursor:pointer;margin-left:auto;font-size:13px;font-weight:600;padding:4px 10px;border:1px solid rgba(255,255,255,.25);border-radius:999px;background:rgba(0,0,0,.4)}.we-rail.fd .cards{display:none}.we-rail.fd{padding-top:8px;padding-bottom:10px}.we-rail.fd h2{margin:0}
.we-rail .r2{margin-top:10px}.we-rail .card{flex-basis:164px}.we-rail .im{height:78px}.we-rail h2{margin-bottom:8px}.we-rail.fd .r2{display:none}.we-rail h2 i.wk{background:#5fb36a}.we-rail .wait{margin:6px 0 10px;font-size:13px;opacity:.75}
.we-rail .cards{display:flex;gap:12px;overflow-x:auto;padding-bottom:4px;scrollbar-width:thin}
.we-rail .card{all:unset;cursor:pointer;flex:0 0 188px;border-radius:14px;overflow:hidden;background:#1a1a1c;border:1px solid rgba(255,255,255,.12);display:flex;flex-direction:column}.we-rail .card:hover{border-color:rgba(212,175,55,.85)}
.we-rail .im{height:108px;background:#2a2a2c;position:relative;display:block}.we-rail .im img{width:100%;height:100%;object-fit:cover;display:block}
.we-rail .im em{position:absolute;left:8px;top:8px;font-style:normal;background:#d4af37;color:#1b1b1b;font-weight:700;font-size:12px;border-radius:6px;padding:1px 7px}
.we-rail .bd{padding:8px 11px 10px;display:block}.we-rail .bd b{display:block;font-size:14px;line-height:1.3}.we-rail .bd span{font-size:12px;opacity:.7}
.we-rail .cards{gap:8px}
.we-rail .card{flex:0 0 212px!important;flex-direction:row;align-items:center;gap:9px;padding:6px;border-radius:12px}
.we-rail .im{flex:none;width:56px;height:56px!important;border-radius:8px;overflow:hidden}
.we-rail .im em{left:auto;right:auto;top:auto;bottom:3px;left:3px;font-size:12px;padding:0 5px;border-radius:5px;line-height:1.5}
.we-rail .bd{padding:0!important;min-width:0}.we-rail .bd b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.we-rail .bd span{display:block;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.we-rail h2{font-size:14px;margin-bottom:6px!important}.we-rail .r2{margin-top:8px!important}.we-rail{padding-top:10px;padding-bottom:12px}
@media (min-width:760px){
.we-rail{left:auto;right:76px;bottom:34px;width:440px;max-width:calc(100vw - 120px);background:rgba(22,22,24,.9);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:12px 12px 10px!important;box-shadow:0 10px 30px rgba(0,0,0,.45)}
.we-rail h2 small{display:none}
.we-rail .card{flex-basis:196px!important}
.we-rail.fd{width:auto}
}
.we-back{position:absolute;z-index:32;left:24px;bottom:24px;all:unset;cursor:pointer}
body.we-show:not(.we-s5) .s5p,body.we-show:not(.we-s5) .s5-sq.s5-open,body.we-show [data-wsgold]{display:none!important}
body:not(.we-show) .we,body:not(.we-show) .we-rail{display:none}
body.we-s5 .we,body.we-s5 .we-rail{display:none}
.we-tos5{position:absolute;z-index:33;right:84px;bottom:22px;display:none}   /* 12-21 대표: 너무 작고 커뮤니티 단추와 겹침 → 키우고 왼쪽으로 */
body.we-s5 .we-tos5{display:block}.we-tos5 button{all:unset;cursor:pointer;font:600 13px Pretendard,system-ui,sans-serif;color:#1b1b1b;background:#f1f1f1;border-radius:999px;padding:12px 20px;font-size:15px;box-shadow:0 6px 18px rgba(0,0,0,.35)}
/* 12-21 대표 'PC는 칸도 넓은데 굳이?': 넓은 화면은 왼쪽 판(오늘 좋은 장소)과 첫 화면(어디 가세요·좋은 지역)을 함께. 바꾸는 단추는 숨김 */
@media (min-width:1100px){body.we-show:not(.we-s5) .s5p{display:flex!important}body.we-show.we-s5 .we,body.we-show.we-s5 .we-rail{display:block}.we{left:424px;width:min(440px,calc(100% - 520px))}.we .s5b,.we-tos5,body.we-s5 .we-tos5{display:none!important}}
@media (max-width:759px){.we{left:16px;top:64px;width:calc(100% - 76px)}.we h1{font-size:24px;margin-bottom:10px}.we .kick{font-size:12px}
.we-rail{bottom:calc(62px + env(safe-area-inset-bottom));padding:10px 16px 12px}.we-rail .card{flex-basis:178px!important}.we-rail .im{width:50px;height:50px!important}.we-rail h2 small{display:none}.we-rail .bd{padding:6px 9px 8px}.we-rail .bd b,.we-rail .bd span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
/* 12-21 저녁 대표 '폰은 검색을 아래 카드로 하기로 약속': 이 첫 화면 판은 PC용. 폰에서는 띄우지 않고 원래 아래 카드(s5: 검색·오늘 좋은 장소)를 그대로 보여 줌 */
@media (max-width:759px){body.we-show .we,body.we-show .we-rail,.we-tos5{display:none!important}body.we-show:not(.we-s5) .s5p{display:flex!important}}
/* 12-21 대표 '이게 뭐누?': 밝은 화면에서 흰 글자가 밝은 지도에 묻혀 안 보였음 → 밝을 땐 진한 글자·흰 칸 */
:root[data-theme="light"] .we{color:#16181b}:root[data-theme="light"] .we .kick,:root[data-theme="light"] .we h1,:root[data-theme="light"] .we .dt{text-shadow:0 1px 8px rgba(255,255,255,.9)}
:root[data-theme="light"] .we .sb input,:root[data-theme="light"] .we .dt input{color:#16181b;background:rgba(255,255,255,.96);border-color:rgba(0,0,0,.14);color-scheme:light}:root[data-theme="light"] .we .sb input:focus{border-color:rgba(0,0,0,.4)}
:root[data-theme="light"] .we .res{background:rgba(255,255,255,.98);border-color:rgba(0,0,0,.12)}:root[data-theme="light"] .we .res button{border-top-color:rgba(0,0,0,.08)}:root[data-theme="light"] .we .res button:hover,:root[data-theme="light"] .we .res button.k{background:rgba(0,0,0,.05)}
:root[data-theme="light"] .we .chips button{border-color:rgba(0,0,0,.16);background:rgba(255,255,255,.85)}:root[data-theme="light"] .we .chips button:hover{border-color:rgba(0,0,0,.45)}
:root[data-theme="light"] .we-rail{color:#16181b;background:linear-gradient(0deg,rgba(255,255,255,.92) 45%,rgba(255,255,255,0))}:root[data-theme="light"] .we-rail .rf{border-color:rgba(0,0,0,.2);background:rgba(255,255,255,.8)}
:root[data-theme="light"] .we-rail .cards{scrollbar-color:rgba(0,0,0,.22) transparent}:root[data-theme="light"] .we-rail .card{background:#fff;border-color:rgba(0,0,0,.1)}:root[data-theme="light"] .we-rail .im{background:#e9ebee}
@media (min-width:760px){:root[data-theme="light"] .we-rail{background:rgba(255,255,255,.94);border-color:rgba(0,0,0,.1)}}
@media (prefers-color-scheme: light){
/* 같은 규칙(기기 설정이 밝음) 대표 '이게 뭐누?': 밝은 화면에서 흰 글자가 밝은 지도에 묻혀 안 보였음 → 밝을 땐 진한 글자·흰 칸 */
:root:not([data-theme="dark"]) .we{color:#16181b}:root:not([data-theme="dark"]) .we .kick,:root:not([data-theme="dark"]) .we h1,:root:not([data-theme="dark"]) .we .dt{text-shadow:0 1px 8px rgba(255,255,255,.9)}
:root:not([data-theme="dark"]) .we .sb input,:root:not([data-theme="dark"]) .we .dt input{color:#16181b;background:rgba(255,255,255,.96);border-color:rgba(0,0,0,.14);color-scheme:light}:root:not([data-theme="dark"]) .we .sb input:focus{border-color:rgba(0,0,0,.4)}
:root:not([data-theme="dark"]) .we .res{background:rgba(255,255,255,.98);border-color:rgba(0,0,0,.12)}:root:not([data-theme="dark"]) .we .res button{border-top-color:rgba(0,0,0,.08)}:root:not([data-theme="dark"]) .we .res button:hover,:root:not([data-theme="dark"]) .we .res button.k{background:rgba(0,0,0,.05)}
:root:not([data-theme="dark"]) .we .chips button{border-color:rgba(0,0,0,.16);background:rgba(255,255,255,.85)}:root:not([data-theme="dark"]) .we .chips button:hover{border-color:rgba(0,0,0,.45)}
:root:not([data-theme="dark"]) .we-rail{color:#16181b;background:linear-gradient(0deg,rgba(255,255,255,.92) 45%,rgba(255,255,255,0))}:root:not([data-theme="dark"]) .we-rail .rf{border-color:rgba(0,0,0,.2);background:rgba(255,255,255,.8)}
:root:not([data-theme="dark"]) .we-rail .cards{scrollbar-color:rgba(0,0,0,.22) transparent}:root:not([data-theme="dark"]) .we-rail .card{background:#fff;border-color:rgba(0,0,0,.1)}:root:not([data-theme="dark"]) .we-rail .im{background:#e9ebee}
 @media (min-width:760px){:root:not([data-theme="dark"]) .we-rail{background:rgba(255,255,255,.94);border-color:rgba(0,0,0,.1)}}
}`;
  document.head.appendChild(css);

  const we = document.createElement('section'); we.className = 'we'; we.setAttribute('aria-label', '여행지 찾기');
  we.innerHTML = `<p class="kick">${mon}월 ${new Date().getDate()}일 · 전 세계 여행지·장소</p><h1>어디 가세요?</h1>
<div class="sb"><span class="sbw"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
<input type="search" enterkeyhint="search" autocomplete="off" placeholder="도시·장소·주소로 찾기" aria-label="도시·장소·주소 찾기"></span><button type="button" class="cal" aria-haspopup="dialog" aria-expanded="false"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg><span class="cl">오늘</span></button><div class="res" role="listbox"></div>
<div class="calp" role="dialog" aria-label="여행 날짜" hidden><div class="seg"><button type="button" data-m="1">하루</button><button type="button" data-m="2">기간</button></div><div class="dd"><label><span class="l1">날짜</span><input type="date" data-f></label><label class="l2"><span>오는 날</span><input type="date" data-t></label></div><div class="qk"><button type="button" data-q="0">오늘</button><button type="button" data-q="w">이번 주말</button><button type="button" class="ok">적용</button></div><p class="dtn"></p></div></div><div class="chips"></div><button type="button" class="s5b">오늘 활동 판정 보기 ›</button>`;
  const rail = document.createElement('section'); rail.className = 'we-rail'; rail.setAttribute('aria-label', `${mon}월에 가기 좋은 여행지`);
  rail.innerHTML = `<h2><i></i>${mon}월에 가기 좋은 여행지 <small>좋은 시기가 ${mon}월에 걸린 장소가 많은 곳</small><button type="button" class="rf" aria-expanded="true">접기</button></h2><div class="cards"></div>`;
  // 접기(12-20 대표): 접으면 제목 줄만 남음. 다음에 와도 접은 채로
  const setRail = v => { rail.classList.toggle('fd', v); const b = rail.querySelector('.rf'); b.textContent = v ? '펼치기' : '접기'; b.setAttribute('aria-expanded', String(!v)); try { localStorage.setItem('we:railFold', v ? '1' : ''); } catch { /* */ } };
  rail.querySelector('.rf').onclick = () => setRail(!rail.classList.contains('fd'));
  try { if (localStorage.getItem('we:railFold')) setRail(true); } catch { /* */ }
  const tos5 = document.createElement('div'); tos5.className = 'we-tos5'; tos5.innerHTML = '<button type="button">‹ 여행지 찾기로</button>';
  host.append(we, rail, tos5);
  // 12-21 저녁 대표 '폰 원래 틀': 폰에선 이 판 대신 아래 카드 머리에 '어디 가세요?' + 같은 검색칸(넓히면 다시 이 판으로)
  const sbBox = we.querySelector('.sb'), sbHome = sbBox.parentNode, sbNext = sbBox.nextSibling;
  const mq = matchMedia('(max-width:759px)');
  const placeSb = () => {
    const head = document.querySelector('.s5p .s5-head');
    // 12-22 3판(대표 '검색창도 카드에 합치는 거지? PC 기준에서'): PC도 폰처럼 검색칸을 왼쪽 판 맨 위로, 12월 판은 그 아래로. 가운데 떠 있던 판은 숨김
    if (head) {
      let w = head.querySelector('.s5-where');
      if (!w) { w = document.createElement('div'); w.className = 's5-where'; w.innerHTML = '<h2>어디 가세요?</h2>'; head.prepend(w); }
      if (sbBox.parentNode !== w) { w.querySelector('.sb-pre')?.replaceWith(sbBox); if (sbBox.parentNode !== w) w.append(sbBox); }
    } else if (sbBox.parentNode !== sbHome) sbHome.insertBefore(sbBox, sbNext);
    const body = document.querySelector('.s5p .s5-body');
    if (body) { if (rail.parentNode !== body) body.prepend(rail); }   // 12-22 3판: 폰·PC 모두 12월 추천 줄을 판 안 검색 바로 아래로
    else if (rail.parentNode !== host) host.append(rail);
    we.classList.toggle('we-moved', !mq.matches);
    window.dispatchEvent(new Event('resize'));
  };
  placeSb(); mq.addEventListener?.('change', placeSb);
  for (const t of [300, 1000, 2500]) setTimeout(() => { if (!document.querySelector('.s5p .s5-where') || !document.querySelector('.s5p .we-rail')) placeSb(); }, t);   // 아래 카드가 늦게 만들어질 때
  // 12-22 대표 '반박자 늦게': 아래 판이 처음 뜬 직후 다시 만들어지면 머리가 빈 채로 0.3초 있다가(판이 줄었다 늘어남) 위 타이머가 채웠음 → 새 머리가 생기는 그 순간(그리기 전)에 바로 채움
  new MutationObserver(() => { const h = document.querySelector('.s5p .s5-head'); if (h && !h.querySelector('.s5-where')) placeSb(); }).observe(document.body, { childList: true, subtree: true });
  sbBox.querySelector('input').addEventListener('focus', () => { if (mq.matches) window.dispatchEvent(new CustomEvent('s5:stage', { detail: 'full' })); });


  // 여행 날짜(12-20 대표 '첫 화면 검색 옆'): 안 고르면 이번 주말. 바꾸면 모든 판정이 그 날짜 기준
  const W = await import('./world_judge.js?v=20261223163626');
  // 12-22 대표 '날짜 고르기가 두 군데라 헷갈림': 검색칸 오른쪽 달력 단추 하나에서 하루·기간 둘 다. 기본은 오늘. 왼쪽 판 '여행 날짜'와 같은 저장값(ac:trip)
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const T0 = ymd(new Date());   // 한국 아침 9시 전 UTC 날짜가 어제로 나오던 것 피하기
  const cal = sbBox.querySelector('.cal'), calp = sbBox.querySelector('.calp'), fI = calp.querySelector('[data-f]'), tI = calp.querySelector('[data-t]'), dn = calp.querySelector('.dtn');
  fI.min = tI.min = T0;
  let mode = 1;
  const setMode = m => { mode = m; calp.classList.toggle('one', m === 1); calp.querySelectorAll('.seg button').forEach(b => b.classList.toggle('on', +b.dataset.m === m)); calp.querySelector('.l1').textContent = m === 1 ? '날짜' : '가는 날'; };
  const md = v => { const d = new Date(v + 'T12:00'); return `${d.getMonth() + 1}/${d.getDate()}`; };
  const showD = () => {
    const t = W.trip(), d = t.from, ah = Math.round((new Date(d + 'T12:00') - new Date(T0 + 'T12:00')) / 864e5);
    cal.querySelector('.cl').textContent = t.to && t.to !== t.from ? `${md(t.from)}~${md(t.to)}` : d === T0 ? '오늘' : W.dateLabel(d);
    cal.setAttribute('aria-label', `여행 날짜: ${cal.querySelector('.cl').textContent}`);
    dn.textContent = ah > 15 ? '16일 넘게 남은 날짜는 지난 5년 기록으로 판정해요' : ah > 6 ? `${W.dateLabel(d)} · 경향 예보로 판정, 바뀔 수 있어요` : `${W.dateLabel(d)} 날씨로 판정해요`;
  };
  const openCal = v => { calp.hidden = !v; cal.setAttribute('aria-expanded', String(v)); if (v) { const t = W.trip(); fI.value = t.from; tI.value = t.to || t.from; setMode(t.to && t.to !== t.from ? 2 : 1); res.classList.remove('on'); } };
  cal.onclick = e => { e.stopPropagation(); openCal(calp.hidden); };
  calp.querySelectorAll('.seg button').forEach(b => { b.onclick = () => setMode(+b.dataset.m); });
  fI.onchange = () => { tI.min = fI.value || T0; if (!tI.value || tI.value < fI.value) tI.value = fI.value; };
  const apply = (f, t) => { W.setTrip(f ? { from: f, to: t && t > f ? t : f } : null); showD(); openCal(false); };
  calp.querySelector('.ok').onclick = () => apply(fI.value || T0, mode === 2 ? tI.value : '');
  calp.querySelectorAll('[data-q]').forEach(b => { b.onclick = () => { if (b.dataset.q === '0') return apply(T0, ''); const d = new Date(), w = d.getDay(), sat = new Date(d); sat.setDate(d.getDate() + (w === 0 ? -1 : 6 - w)); const sun = new Date(sat); sun.setDate(sat.getDate() + 1); apply(ymd(sat) < T0 ? T0 : ymd(sat), ymd(sun)); }; });
  document.addEventListener('click', e => { if (!calp.hidden && !e.target.closest('.calp, .cal')) openCal(false); });
  addEventListener('we:date', showD);
  showD();
  // 보이기: 지구본 상태(나라·지역을 안 골랐고 장소 카드가 없을 때)만
  const sync = () => document.body.classList.toggle('we-show', !document.body.classList.contains('wl-on') && !/^#\/map\/p\//.test(location.hash));
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  addEventListener('hashchange', sync); sync();
  we.querySelector('.s5b').onclick = () => { document.body.classList.add('we-s5'); setTimeout(() => { document.querySelector('.s5-sq.s5-open')?.click(); window.dispatchEvent(new CustomEvent('s5:stage', { detail: 'half' })); }, 0); };   // 접혀 있던 예전 판도 펼침
  tos5.querySelector('button').onclick = () => document.body.classList.remove('we-s5');

  // 이번 달 여행지 카드
  let picks = [];
  try { picks = await (await fetch(`/data/world/index/picks/${String(mon).padStart(2, '0')}.json`)).json(); } catch { /* 카드 없이 */ }
  // 12-22 3판 '아는 이름': 산둥성 → 칭다오처럼 손님이 아는 도시 이름으로(data/known_names.json, reports/GONOGO 아는 이름 표)
  let KN = {}; try { KN = await (await fetch('/data/known_names.json')).json(); } catch { /* 원래 이름 그대로 */ }
  rail.querySelector('.cards').innerHTML = picks.map(p => `<button type="button" class="card" data-id="${p.id}"><span class="im"><img loading="lazy" src="${esc(thumb(p.hero, 500))}" data-o="${esc(p.hero)}" alt=""><em>${mon}월</em></span><span class="bd"><b>${esc(KN[p.id] || p.n)}</b><span>${esc(p.c)} · ${mon}월에 좋은 곳 ${p.good}</span></span></button>`).join('');
  const fp = u => { const m = /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^/?#]+)/.exec(u || ''); return m ? `https://commons.wikimedia.org/wiki/Special:FilePath/${m[1]}?width=500` : u; };   // 썸네일이 안 되면 원본(수 MB) 대신 위키미디어가 줄여 주는 주소로
  rail.querySelectorAll('img').forEach(im => { im.onerror = () => { const alt = fp(im.dataset.o); if (im.src !== alt) im.src = alt; else if (im.src !== im.dataset.o) im.src = im.dataset.o; }; });
  rail.querySelectorAll('.card').forEach(b => {
    const p = picks.find(x => x.id === b.dataset.id);
    b.onmouseenter = () => { if (map.getZoom() < 3) map.easeTo({ center: [p.lon, p.lat], duration: 700 }); };
    b.onclick = () => window.__world?.openZone(p.id);
  });
  if (!picks.length) rail.remove();

  // 둘째 줄: 여행 날짜에 날씨 좋은 곳(12-20 대표 결정 ⑦ '이번 달 + 이번 주말 날씨 좋은 곳 두 줄', 12-21 만듦)
  // 후보 = 사진 있는 인기 지역 40곳(index/popular.json, 한국·일본 우선). 지역 대표 지점 예보(16일 안) 또는 지난 5년 기록(그 뒤)으로 '다니기 좋은 날씨'를 보고 적기·가능만 좋은 순서로
  const r2 = document.createElement('div'); r2.className = 'r2';
  rail.append(r2);
  let wkRun = 0;
  const weekend = async () => {
    const run = ++wkRun, d = W.tripDate(), far = Math.round((new Date(d + 'T12:00') - new Date(T0 + 'T12:00')) / 864e5) > 15;
    r2.innerHTML = `<h2><i class="wk"></i>${far ? `${W.dateLabel(d)} 무렵 날씨 좋았던 지역` : `${W.dateLabel(d)} 날씨 좋은 지역`} <small>${far ? '지난 5년 기록 · 지역 대표 지점' : '예보 기준 · 다니기 좋은 날씨'}</small></h2><div class="cards"><p class="wait">날씨 보는 중…</p></div>`;
    let pop = []; try { pop = await (await fetch('/data/world/index/popular.json')).json(); } catch { /* */ }
    const got = [];
    for (let i = 0; i < pop.length; i += 8) {   // 한 번에 8곳씩
      const js = await Promise.all(pop.slice(i, i + 8).map(z => W.judgePlace({ id: z.id, a: 'sightsee', lat: z.lat, lon: z.lon, m: [] }, d, z.id).then(j => [z, j]).catch(() => null)));
      if (run !== wkRun) return;
      got.push(...js.filter(x => x && ['적기', '가능'].includes(x[1].level)));
    }
    const best = got.sort((a, b) => (a[1].level === '적기' ? 0 : 1) - (b[1].level === '적기' ? 0 : 1)).slice(0, 12);
    const fact = j => (j.clim ? j.facts.replace('지난 5년 이맘때 ', '') : (j.facts || '').split(' · ').filter(x => /체감|비 /.test(x)).reverse().join(' · ').replace('체감 ', ''));   // 짧게: '16~20°C · 비 13%'
    r2.querySelector('.cards').innerHTML = best.length ? best.map(([z, j]) => `<button type="button" class="card" data-id="${z.id}"><span class="im"><img loading="lazy" src="${esc(thumb(z.hero, 500))}" data-o="${esc(z.hero)}" alt=""><em style="background:${W.LV_COLOR[j.level]}">${W.GW[j.level]}</em></span><span class="bd"><b>${esc(KN[z.id] || z.n)}</b><span>${esc(z.c)} · ${esc(fact(j))}</span></span></button>`).join('')
      : `<p class="wait">${W.dateLabel(d)}엔 날씨가 확 좋은 인기 지역이 없어요. 날짜를 바꿔 보세요.</p>`;
    r2.querySelectorAll('img').forEach(im => { im.onerror = () => { const alt = fp(im.dataset.o); if (im.src !== alt) im.src = alt; else if (im.src !== im.dataset.o) im.src = im.dataset.o; }; });
    r2.querySelectorAll('.card').forEach(b => { const z = best.find(x => x[0].id === b.dataset.id)[0];
      b.onmouseenter = () => { if (map.getZoom() < 3) map.easeTo({ center: [z.lon, z.lat], duration: 700 }); };
      b.onclick = () => window.__world?.openZone(z.id); });
  };
  weekend(); addEventListener('we:date', () => weekend());

  // 검색
  let idx = null;
  const load = async () => { if (!idx) { try { idx = await (await fetch('/data/world/index/dest.json')).json(); } catch { idx = []; } } return idx; };
  // 12-22 재검(뮤즈·피클): 세계 장소 이름(부르즈 할리파·Sensoji·Arroyo de Kotu)도 검색 — 이름 색인 + 그 언어 이름 사전
  let nidx = null;
  const dispN = n => { const parts = String(n).split(/\s*[·(（)）]\s*/).filter(Boolean); return parts.find(x => /[가-힣]/.test(x)) || parts[0] || n; };
  const loadN = () => (nidx ||= (async () => {
    let rows = [], tr = {};
    try { rows = await (await fetch('/data/world/index/names.json')).json(); } catch { /* 없으면 장소 이름 검색 없이 */ }
    const L = window.__lang || 'ko';
    if (L !== 'ko') { try { tr = (await (await fetch(`/data/i18n/names_${L}.json`)).json()).x || {}; } catch { /* */ } }
    return rows.map(r => { const d = dispN(r[0]), t = tr[d] || (L !== 'ko' ? ((ps => ps.find(x => /[A-Za-z]/.test(x) && !/[가-힣]/.test(x)) || ps.find(x => !/[가-힣]/.test(x)))(String(r[0]).split(/\s*[·(（)）]\s*/).filter(Boolean)) || '') : ''); return { n: r[0], d, t, id: 'w' + r[1], zid: r[2], cc: r[2].slice(0, 2), pop: r[3], k: norm(r[0]) + '|' + norm(t) }; });
  })());
  const inp = sbBox.querySelector('input'), res = sbBox.querySelector('.res');
  { // 12-22 피클 07: 375 폭에선 안내문이 잘림 → 좁은 화면은 짧은 안내문(언어마다 직접, 사전 거치지 않음)
    const SHORT = { ko: '장소·주소 찾기', en: 'Place or address', es: 'Lugar o dirección', ja: '場所・住所で検索', zh: '搜索地点或地址' };
    const fitPh = () => { if (innerWidth < 400) { const t = SHORT[window.__lang] || SHORT.ko; if (inp.placeholder !== t) inp.placeholder = t; } };
    fitPh(); addEventListener('resize', fitPh); addEventListener('i18n-ready', () => setTimeout(fitPh, 0));
  }   // 폰에선 검색칸이 아래 카드로 옮겨 가므로 we 밖에서도 찾음
  { // 12-22 지도 앱 비교 점검표 '검색칸에 글을 쓰면 지우기(X)': 폰 사파리는 검색칸에 지우기 단추가 안 나옴 → 직접(쓰는 중에만 보임)
    const x = document.createElement('button'); x.type = 'button'; x.className = 'sb-x'; x.setAttribute('aria-label', '검색어 지우기'); x.textContent = '×'; x.hidden = true;
    inp.after(x); const sync = () => { x.hidden = !inp.value; x.style.top = (inp.offsetTop + inp.offsetHeight / 2) + 'px'; };   /* 결과 목록이 펼쳐져도 입력칸 가운데에 */ inp.addEventListener('input', sync);
    x.onclick = () => { inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true })); sync(); inp.focus(); };
  }
  let hits = [], k = -1;
  // 12-22 대표 결정(피클 23): 최근 검색어 5개(이 기기에만). 빈 검색칸을 누르면 보이고, 누르면 다시 찾음
  const RQ = 'ac:recentq';
  const rqGet = () => { try { return JSON.parse(localStorage.getItem(RQ) || '[]').filter(x => typeof x === 'string' && x).slice(0, 5); } catch { return []; } };
  const rqAdd = q => { q = String(q || '').trim(); if (!q || q.length > 60) return; try { localStorage.setItem(RQ, JSON.stringify([q, ...rqGet().filter(x => x !== q)].slice(0, 5))); } catch { /* */ } };
  const drawRecent = () => {
    const L = rqGet(); if (!L.length || inp.value.trim()) return;
    res.innerHTML = `<div class="rq-h"><span>최근 검색</span><button type="button" class="rq-clr">지우기</button></div>` + L.map((q, i) => `<button type="button" role="option" data-q="${i}"><b>${esc(q)}</b></button>`).join('');
    res.classList.add('on'); k = -1;
    res.querySelector('.rq-clr').onclick = e => { e.stopPropagation(); try { localStorage.removeItem(RQ); } catch { /* */ } res.classList.remove('on'); inp.focus(); };
    res.querySelectorAll('[data-q]').forEach(b => { b.onclick = e => { e.stopPropagation(); inp.value = L[+b.dataset.q]; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.focus(); }; });
  };
  const go = r => { rqAdd(inp.value); res.classList.remove('on'); inp.blur(); if (mq.matches) window.dispatchEvent(new CustomEvent('s5:stage', { detail: 'peek' })); if (r[6] === 'k') window.__world?.openCountry(r[2]); else window.__world?.openZone(r[2], r[6] === 'c' ? r[0] : ''); };
  // 12-22 대표 '검색창 하나로': 도시·나라·지역(여기 색인) + 등록 장소·지명·좌표(지도 판 찾기 빌림), 엔터 치면 주소까지
  const H = () => window.__h2, XK = { spot: '장소', name: '지명', addr: '주소', coord: '좌표' };
  let extra = [], tn, lastQ = '', pl = [];
  const cname = cc => (idx || []).find(r => r[6] === 'k' && r[2] === cc)?.[0] || '';
  const pickX = it => { rqAdd(inp.value); res.classList.remove('on'); inp.blur(); if (mq.matches) window.dispatchEvent(new CustomEvent('s5:stage', { detail: 'peek' })); H()?.pick(it); };
  const draw = (note = '') => {
    const rows = hits.map((r, i) => `<button type="button" role="option" data-i="${i}"><b>${esc(r[0])}</b><span>${r[1] === KIND[r[6]] ? '' : esc(r[1])}</span><em>${KIND[r[6]]} · ${r[5].toLocaleString()}곳</em></button>`);
    if (pl.length) rows.push(`${hits.length ? '<div class="sep">장소</div>' : ''}${pl.map((it, i) => `<button type="button" role="option" data-w="${i}"><b>${esc(it.t || it.d)}</b><span>${esc(cname(it.cc))}</span><em>장소</em></button>`).join('')}`);
    if (extra.length) rows.push(`${hits.length ? '<div class="sep">장소·지명</div>' : ''}${extra.map((it, i) => `<button type="button" role="option" data-x="${i}"><b>${esc(it.name)}</b><span>${esc(it.sub || '')}</span><em>${XK[it.kind] || ''}</em></button>`).join('')}`);
    res.innerHTML = (rows.length ? rows.join('') : `<div class="none">찾는 곳이 없어요. 엔터를 누르면 주소로도 찾아봐요.</div>`) + (note ? `<div class="none">${note}</div>` : '');
    res.classList.add('on'); k = -1;
    res.querySelectorAll('[data-i]').forEach(b => { b.onclick = () => go(hits[+b.dataset.i]); });
    res.querySelectorAll('[data-x]').forEach(b => { b.onclick = () => pickX(extra[+b.dataset.x]); });
    res.querySelectorAll('[data-w]').forEach(b => { b.onclick = () => { const it = pl[+b.dataset.w]; rqAdd(inp.value); res.classList.remove('on'); inp.blur(); if (mq.matches) window.dispatchEvent(new CustomEvent('s5:stage', { detail: 'peek' })); window.__world?.openPlace(it.cc, it.zid, it.id); }; });
  };
  const search = async () => {
    const raw = inp.value.trim(), q = norm(raw); clearTimeout(tn); if (!q) { res.classList.remove('on'); if (document.activeElement === inp) drawRecent(); return; }
    const c = H()?.coordOf(raw);
    const all = await load(); if (norm(inp.value) !== q) return;
    hits = c ? [] : all.filter(r => norm(r[0]).includes(q)).sort((a, b) => ((norm(b[0]) === q) - (norm(a[0]) === q)) || (norm(b[0]).startsWith(q) - norm(a[0]).startsWith(q)) || ((b[5] > 0) - (a[5] > 0)) || ({ k: 0, c: 1, z: 1 }[a[6]] - { k: 0, c: 1, z: 1 }[b[6]]) || b[5] - a[5]);   // 12-22 '발레' 51곳 지역이 4곳 도시에 밀리던 것 · 0곳은 아래로
    { // 12-22 뮤즈 검수 '두바이가 여러 줄': 같은 나라 같은 이름 도시는 장소 많은 한 줄만, 그 도시 이름으로 시작하는 지역(두바이 토후국)도 뺌
      const cc = r => String(r[1]).split(' · ')[0], seen = new Set(), cities = [];
      hits = hits.filter(r => { if (r[6] !== 'c') return true; const key = cc(r) + '|' + norm(r[0]); if (seen.has(key)) return false; seen.add(key); cities.push(r); return true; });
      // 12-22 '발레' 51곳 지역이 4곳짜리 같은 이름 도시 때문에 지워지던 것 → 이름이 겹치면 장소가 더 많은 쪽만 남김
      const twin = (z, c) => cc(c) === cc(z) && norm(z[0]).startsWith(norm(c[0]));
      hits = hits.filter(r => r[6] === 'z' ? !cities.some(c => twin(r, c) && c[5] >= r[5]) : r[6] === 'c' ? !hits.some(z => z[6] === 'z' && twin(z, r) && z[5] > r[5]) : true);
    }
    hits = hits.slice(0, 6);
    pl = [];
    if (!c && q.length >= 2) { const N = await loadN(); if (norm(inp.value) !== q) return;
      pl = N.filter(it => it.k.includes(q)).sort((a, b) => (b.k.startsWith(q) - a.k.startsWith(q)) || (norm(b.t || b.d).startsWith(q) - norm(a.t || a.d).startsWith(q)) || b.pop - a.pop).slice(0, hits.length ? 4 : 6); }
    extra = c ? [{ kind: 'coord', name: `${c.lat}, ${c.lon}`, sub: '이 좌표로 이동', ...c }] : (H()?.spots(raw) || []).filter(it => it.kind === 'spot').slice(0, hits.length ? 3 : 5);
    draw(c ? '' : '지명 찾는 중…');
    if (raw !== lastQ) { lastQ = raw; H()?.hit?.(raw, hits.length + extra.length + pl.length > 0); }
    if (!c) tn = setTimeout(async () => { const n = (await H()?.names(raw).catch(() => [])) || []; if (inp.value.trim() !== raw) return; extra = [...extra, ...n.slice(0, hits.length ? 2 : 4)]; draw(n.length ? '지명 © OpenStreetMap' : ''); }, 300);
  };
  const addrSearch = async () => {
    const raw = inp.value.trim(); if (!raw || !H()) return; rqAdd(raw);
    draw('주소 찾는 중… (OpenStreetMap)');
    const a = await H().addr(raw); if (inp.value.trim() !== raw) return;
    extra = [...extra.filter(it => it.kind !== 'addr'), ...a]; draw(a.length ? '주소·지명 © OpenStreetMap' : '주소로도 찾지 못했어요. 도시 이름이나 좌표(33.25 126.56)로 찾아보세요.');
  };
  inp.addEventListener('focus', load, { once: true });
  inp.addEventListener('focus', () => setTimeout(loadN, 400), { once: true });
  inp.addEventListener('input', search);
  inp.addEventListener('focus', () => { if (!inp.value.trim()) drawRecent(); });
  inp.addEventListener('input', () => { if (inp.value && mq.matches && document.querySelector('.s5p')?.dataset.s !== 'full') window.dispatchEvent(new CustomEvent('s5:stage', { detail: 'full' })); });   // 폰: 글자 치면 결과가 보이게 카드를 끝까지
  inp.addEventListener('keydown', e => {
    const bs = [...res.querySelectorAll('button')];
    if (e.key === 'ArrowDown') k = Math.min(k + 1, bs.length - 1); else if (e.key === 'ArrowUp') k = Math.max(k - 1, 0);
    else if (e.key === 'Enter') { e.preventDefault(); if (bs[k]) bs[k].click(); else if (hits.length || pl.length || extra.some(it => it.kind === 'coord')) bs[0]?.click(); else addrSearch(); return; } else if (e.key === 'Escape') { res.classList.remove('on'); return; } else return;
    e.preventDefault(); bs.forEach((b, i) => b.classList.toggle('k', i === k));
  });
  document.addEventListener('click', e => { if (!e.target.closest('.sb')) res.classList.remove('on'); });
  // 바로가기: 검색 색인에 실제로 있는 이름만
  const chipNames = ['칭다오', '하와이', '경주', '다낭', '삿포로', '발리', '제주'];
  load().then(all => {
    const ch = chipNames.map(n => all.filter(r => norm(r[0]) === norm(n) || norm(r[0]).startsWith(norm(n))).sort((a, b) => b[5] - a[5])[0]).filter(Boolean).slice(0, 6);
    we.querySelector('.chips').innerHTML = ch.map((r, i) => `<button type="button" data-i="${i}">${esc(r[0].replace(/(특별자치도|특별자치시|광역시)$/, ''))}</button>`).join('');
    we.querySelectorAll('.chips button').forEach(b => { b.onclick = () => go(ch[+b.dataset.i]); });
  });
}

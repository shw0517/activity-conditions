// 창이 떠 있는 동안 뒤 화면을 멈춤(12-27 대표: "사이트 모든 부분에도 적용해야"). 창마다 따로 하지 않고 aria-modal 이 붙은 창이 보이면 걸고, 안 보이면 바로 풂
const Q = '[aria-modal="true"]', H = document.documentElement; let on = false, raf = 0;
const shown = m => m.getClientRects().length > 0 && getComputedStyle(m).visibility !== 'hidden' && !m.closest('[aria-hidden="true"]');
const any = () => [...document.querySelectorAll(Q)].some(shown);
/* 창 안에서 스스로 움직일 수 있는 곳(목록·지도·옆으로 넘기는 줄·입력 칸)만 그대로 두고 나머지 밀기는 막음 */
const free = (t, x, y) => { if (!(t instanceof Element) || !t.closest(Q)) return !!t?.closest?.('.nhts,.maplibregl-map'); if (t.closest('input,textarea,select,.maplibregl-map,[data-nodrag]')) return true;
  for (let e = t; e && e !== H; e = e.parentElement) { const s = getComputedStyle(e); if (y && /auto|scroll/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 1 || x && /auto|scroll/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1) return true; } return false; };
const stop = e => { if (!any()) return set(false); if (e.type === 'wheel' ? e.ctrlKey : e.touches.length > 1) return; if (!free(e.target, e.type !== 'wheel' || e.deltaX, e.type !== 'wheel' || e.deltaY) && e.cancelable) e.preventDefault(); };
function set(v) { if (v === on) return; on = v; H.classList.toggle('ml-lock', v); for (const k of ['wheel', 'touchmove']) document[v ? 'addEventListener' : 'removeEventListener'](k, stop, { passive: false }); }
const look = () => { raf ||= requestAnimationFrame(() => { raf = 0; set(any()); }); };
export const setup = () => { new MutationObserver(look).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'aria-hidden', 'aria-modal', 'open'] }); for (const k of ['hashchange', 'popstate', 'pageshow', 'visibilitychange', 'pointerup', 'keyup']) addEventListener(k, look); };

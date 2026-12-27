// 손짓(12-23 대표): 아래로 끌면 창이 손가락을 따라오고, 어느 정도 넘기면 훅 닫힌다. 조금만 내리면 제자리로.
// 창을 새로 만들 때 따로 부를 것 없음: body 에 붙는 창을 알아서 찾아 연결한다(아래 PANEL).
const PANEL = [['.nhov', '.sheet'], ['.al-pop', '.al-sheet'], ['.al-wrap', '.al-panel'], ['.login-pop', ':scope > *'], ['.s6-sheet', ':scope > *'], ['.pass-pop', ':scope > *']];
const SKIP = 'input[type=range],textarea,canvas,.maplibregl-map,[data-pick],[data-grid],[data-nodrag]';
const EASE = 'cubic-bezier(.22,.8,.3,1)';
export const passed = (d, v, size) => d > Math.min(150, size * .28) || (d > 56 && v > .55);   // 닫을 만큼 내렸나: 150px 또는 창 높이의 28%, 빠르게 튕기면 56px부터

export function dragDown(ov, el, close) {
  if (el.__drag) return; el.__drag = 1;
  let s = null, on = 0, dy = 0, last = 0, lt = 0, v = 0;
  const atTop = t => { for (let n = t; n && n !== ov; n = n.parentElement) if (n.scrollTop > 0) return false; return true; };
  const bg = k => { ov.style.transition = k == null ? 'background-color .22s' : 'none'; ov.style.backgroundColor = k == null ? '' : `rgba(10,12,16,${(.5 * (1 - k)).toFixed(3)})`; };
  el.addEventListener('touchstart', e => { s = null; on = 0; dy = v = 0; if (e.touches.length > 1 || e.target.closest?.(SKIP) || !atTop(e.target)) return; s = [e.touches[0].clientX, e.touches[0].clientY]; last = s[1]; lt = e.timeStamp; }, { passive: true });
  el.addEventListener('touchmove', e => {
    if (!s) return; const t = e.touches[0], x = t.clientX - s[0], y = t.clientY - s[1];
    if (!on) { if (Math.abs(x) < 7 && Math.abs(y) < 7) return; if (y < 0 || Math.abs(x) > y) { s = null; return; } on = 1; s[1] = t.clientY; el.style.transition = 'none'; return; }
    if (e.cancelable) e.preventDefault(); dy = Math.max(0, t.clientY - s[1]); const dt = e.timeStamp - lt; if (dt > 0) v = .6 * v + .4 * (t.clientY - last) / dt; last = t.clientY; lt = e.timeStamp;
    el.style.transform = `translateY(${dy}px)`; bg(Math.min(1, dy / el.offsetHeight));
  }, { passive: false });
  const end = e => {
    if (!on) return; on = 0; s = null; if (e.timeStamp - lt > 90) v = 0; const h = el.offsetHeight;
    if (e.type === 'touchend' && passed(dy, v, h)) { el.style.transition = `transform .2s ${EASE}`; el.style.transform = `translateY(${innerHeight - el.getBoundingClientRect().top + dy + 20}px)`; ov.style.transition = 'background-color .2s'; ov.style.backgroundColor = 'transparent'; setTimeout(close, 190); return; }
    el.style.transition = `transform .26s ${EASE}`; el.style.transform = ''; bg(null);
  };
  el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
}
const wire = ov => { if (ov.nodeType !== 1) return; for (const [o, p] of PANEL) if (ov.matches(o)) { if (o === '.login-pop' && ov.matches('.al-pop')) continue; const el = [...ov.querySelectorAll(p)].find(x => x.offsetHeight > 60); if (!el) return;
  dragDown(ov, el, () => { const x = ov.querySelector('[data-x], [data-alx], .login-x, button[aria-label]'); if (x) x.click(); if (ov.isConnected && !x) ov.remove(); }); return; } };
export function wireDrag() { if (typeof MutationObserver === 'undefined' || window.__drag) return; window.__drag = 1; new MutationObserver(L => L.forEach(m => m.addedNodes.forEach(wire))).observe(document.body, { childList: true }); }

// 달력을 옆으로 밀면 달이 넘어감(12-24 대표): 앞뒤 달 단추(data-o)가 있는 달력이면 어디서나 됨(새 여행, 언제, 알림)
export function swipeCal() {
  if (typeof document === 'undefined' || window.__cal) return; window.__cal = 1; let s = null, on = 0, dx = 0, c = null, bt = null;
  const near = (n, o) => { for (let k = n; k && k !== document.body; k = k.parentElement) { const b = k.querySelector(`[data-o="${o}"]`); if (b) return b; } return null; };
  document.addEventListener('touchstart', e => { s = null; on = 0; dx = 0; c = e.touches.length === 1 ? e.target.closest?.('.cal') || e.target.closest?.('.ww,.dcal')?.querySelector('.cal') : null; if (!c || !near(c, 1)) return; s = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  document.addEventListener('touchmove', e => { if (!s) return; const t = e.touches[0], x = t.clientX - s[0], y = t.clientY - s[1]; if (!on) { if (Math.abs(x) < 8 && Math.abs(y) < 8) return; if (Math.abs(y) >= Math.abs(x)) { s = null; return; } on = 1; } if (e.cancelable) e.preventDefault(); dx = x; bt = near(c, x < 0 ? 1 : -1); const k = bt && !bt.disabled ? 1 : .25; c.style.transition = 'none'; c.style.transform = `translateX(${x * k}px)`; c.style.opacity = String(1 - Math.min(.6, Math.abs(x * k) / 400)); }, { passive: false });
  const end = e => { if (!s) return; s = null; if (!on) return; on = 0; const el = c, d = Math.sign(dx);
    if (e.type === 'touchend' && Math.abs(dx) > 44 && bt && !bt.disabled) { const p = el.parentElement, box = p.closest('.sheet,.al-sheet') || p; bt.click(); const n = box.querySelector('.cal'); if (n) { n.style.transition = n.style.transform = n.style.opacity = ''; n.animate?.([{ transform: `translateX(${-d * 70}px)`, opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: EASE }); } return; }
    el.style.transition = `transform .22s ${EASE},opacity .22s`; el.style.transform = ''; el.style.opacity = ''; };
  document.addEventListener('touchend', end); document.addEventListener('touchcancel', end);
}

// 사진 크게 보기: 옆으로 끌면 손가락을 따라 넘어가고, 아래로(또는 위로) 끌면 닫힌다
export function swipePhotos(ov, strip, n, get, set, close) {
  let s = null, ax = '', dx = 0, dy = 0, v = 0, lp = 0, lt = 0; const W = () => ov.clientWidth;
  const at = (d, t) => { strip.style.transition = t ? `transform .28s ${EASE}` : 'none'; strip.style.transform = `translate3d(${-get() * W() + d}px,0,0)`; };
  ov.addEventListener('touchstart', e => { if (e.touches.length > 1 || e.target.closest('button')) { s = null; return; } s = [e.touches[0].clientX, e.touches[0].clientY]; ax = ''; dx = dy = v = 0; lt = e.timeStamp; }, { passive: true });
  ov.addEventListener('touchmove', e => {
    if (!s) return; const t = e.touches[0]; dx = t.clientX - s[0]; dy = t.clientY - s[1];
    if (!ax) { if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return; ax = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; lp = ax === 'x' ? t.clientX : t.clientY; }
    if (e.cancelable) e.preventDefault(); const p = ax === 'x' ? t.clientX : t.clientY, dt = e.timeStamp - lt; if (dt > 0) v = .6 * v + .4 * (p - lp) / dt; lp = p; lt = e.timeStamp;
    if (ax === 'x') { const edge = (dx > 0 && get() === 0) || (dx < 0 && get() === n - 1); at(edge ? dx * .3 : dx); }
    else { const f = strip.children[get()].querySelector('img'), k = Math.min(1, Math.abs(dy) / 500); f.style.transition = 'none'; f.style.transform = `translateY(${dy}px) scale(${1 - k * .15})`; ov.style.setProperty('--dim', String(1 - k * .8)); ov.classList.add('dragging'); }
  }, { passive: false });
  const end = e => {
    if (!s || !ax) { s = null; return; } s = null; if (e.timeStamp - lt > 90) v = 0;
    if (ax === 'x') { const go = Math.abs(dx) > W() * .28 || (Math.abs(v) > .4 && Math.abs(dx) > 24 && Math.sign(v) === Math.sign(dx)); if (go) set(Math.max(0, Math.min(n - 1, get() - Math.sign(dx)))); at(0, 1); return; }
    const f = strip.children[get()].querySelector('img');
    if (e.type === 'touchend' && passed(Math.abs(dy), Math.abs(v), innerHeight)) { f.style.transition = `transform .2s ${EASE}`; f.style.transform = `translateY(${Math.sign(dy) * innerHeight}px)`; close(); return; }
    f.style.transition = `transform .26s ${EASE}`; f.style.transform = ''; ov.classList.remove('dragging'); ov.style.removeProperty('--dim');
  };
  ov.addEventListener('touchend', end); ov.addEventListener('touchcancel', end); addEventListener('resize', () => at(0)); at(0);
  return at;
}

// 사용법 안내(코치마크): 화면을 어둡게 깔고 설명할 곳만 밝게 뚫은 뒤, 말풍선이 그곳을 가리킨다.
// steps: [{ sel: CSS 선택자 | rect: () => DOMRect 비슷한 값, title, text, pad, round }]
// 아무 데나 누르거나 "다음"으로 넘어가고, "건너뛰기"·Esc로 끝낸다. 대상이 화면에 없으면 그 단계는 건너뛴다.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function startTour(steps, { onDone } = {}) {
  const live = steps.filter(s => box(s));
  if (!live.length) { onDone?.(); return () => {}; }
  let i = 0, ended = false;
  const ov = document.createElement('div');
  ov.className = 'tour'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-live', 'polite');
  ov.innerHTML = '<div class="tour-hole"></div><div class="tour-tip"><i class="tour-arrow"></i><b class="tour-t"></b><p class="tour-x"></p><div class="tour-row"><span class="tour-n"></span><button type="button" class="tour-skip">건너뛰기</button><button type="button" class="tour-next">다음</button></div></div>';
  document.body.appendChild(ov);
  const hole = ov.querySelector('.tour-hole'), tip = ov.querySelector('.tour-tip'), arrow = ov.querySelector('.tour-arrow');
  const place = () => {
    const s = live[i], r = box(s, true); if (!r) return next();
    const pad = s.pad ?? 8, W = innerWidth, H = innerHeight;
    const x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad), w = Math.min(W - 8, r.width + pad * 2), h = Math.min(H - 8, r.height + pad * 2);
    Object.assign(hole.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, borderRadius: s.round ? '50%' : '14px' });
    ov.querySelector('.tour-t').textContent = s.title || '';
    ov.querySelector('.tour-x').innerHTML = esc(s.text || '');
    ov.querySelector('.tour-n').textContent = `${i + 1} / ${live.length}`;
    ov.querySelector('.tour-next').textContent = i === live.length - 1 ? '시작하기' : '다음';
    // 말풍선: 대상 아래 공간이 넉넉하면 아래, 아니면 위
    const tw = Math.min(320, W - 32); tip.style.width = `${tw}px`;
    const th = tip.offsetHeight || 140, below = H - (y + h) > th + 28;
    const cx = x + w / 2, left = Math.max(16, Math.min(W - tw - 16, cx - tw / 2));
    tip.style.left = `${left}px`;
    tip.style.top = below ? `${y + h + 14}px` : `${Math.max(12, y - th - 14)}px`;
    tip.dataset.side = below ? 'below' : 'above';
    arrow.style.left = `${Math.max(18, Math.min(tw - 18, cx - left))}px`;
    ov.classList.add('in');
  };
  const onScroll = () => { if (!ended) requestAnimationFrame(place); };
  const end = () => { if (ended) return; ended = true; removeEventListener('resize', place); removeEventListener('scroll', onScroll); removeEventListener('keydown', key); ov.classList.remove('in'); setTimeout(() => ov.remove(), 300); onDone?.(); };
  function next() { if (++i >= live.length) return end(); tip.classList.remove('pop'); void tip.offsetWidth; tip.classList.add('pop'); place(); }
  const key = e => { if (e.key === 'Escape') end(); if (e.key === 'ArrowRight' || e.key === 'Enter') next(); };
  ov.addEventListener('click', e => { if (e.target.closest('.tour-skip')) return end(); next(); });
  addEventListener('resize', place); addEventListener('keydown', key); addEventListener('scroll', onScroll, { passive: true });
  requestAnimationFrame(() => { place(); tip.classList.add('pop'); ov.querySelector('.tour-next').focus({ preventScroll: true }); });
  return end;
}

function box(s, bring = false) {
  if (s.rect) return s.rect();
  const el = document.querySelector(s.sel); if (!el) return null;
  let r = el.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  if (bring && (r.top < 70 || r.bottom > innerHeight - 90)) {   // 화면 밖이면 가운데로 끌어와서 잰다
    const fixed = getComputedStyle(el).position === 'fixed' || el.closest('.tabbar, .bar');
    if (!fixed) { el.scrollIntoView({ block: r.height > innerHeight * 0.6 ? 'start' : 'center', behavior: 'instant' }); r = el.getBoundingClientRect(); }   // PC 왼쪽 칸처럼 안쪽 스크롤도 함께
  }
  return r;
}

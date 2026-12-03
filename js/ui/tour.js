// 사용법 안내(코치마크): 화면을 어둡게 깔고 설명할 곳만 밝게 뚫은 뒤, 말풍선이 그곳을 가리킨다.
// steps: [{ sel: CSS 선택자 | rect: () => DOMRect 비슷한 값, title, text, pad, round }]
// 아무 데나 누르거나 "다음"으로 넘어가고, "건너뛰기"·Esc로 끝낸다. 대상이 없거나 숨어 있으면 그 단계는 건너뛴다.
// 다음 대상이 화면 밖이면 말풍선을 잠깐 숨기고 페이지를 부드럽게 스크롤한다. 밝은 테두리가 대상을 따라 움직여
// "위로/아래로 이만큼 떨어진 곳"이라는 걸 눈으로 따라갈 수 있게 하고, 멈춘 뒤에 말풍선을 띄운다.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function startTour(steps, { onDone } = {}) {
  const live = steps.filter(s => box(s));
  if (!live.length) { onDone?.(); return () => {}; }
  let i = 0, ended = false, moving = false, raf = 0;
  const ov = document.createElement('div');
  ov.className = 'tour'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-live', 'polite');
  ov.innerHTML = '<div class="tour-hole"></div><div class="tour-tip"><i class="tour-arrow"></i><b class="tour-t"></b><p class="tour-x"></p><div class="tour-row"><span class="tour-n"></span><button type="button" class="tour-skip">건너뛰기</button><button type="button" class="tour-next">다음</button></div></div>';
  document.body.appendChild(ov);
  const hole = ov.querySelector('.tour-hole'), tip = ov.querySelector('.tour-tip'), arrow = ov.querySelector('.tour-arrow');

  // 밝은 구멍만 옮긴다(스크롤 중에는 이것만 따라간다)
  const setHole = (s, r, follow = false) => {
    const pad = s.pad ?? 8, W = innerWidth, H = innerHeight;
    const x = s.round ? r.left - pad : Math.max(4, r.left - pad), y = r.top - pad, w = s.round ? r.width + pad * 2 : Math.min(W - 8, r.width + pad * 2), h = r.height + pad * 2;   // 동그라미는 화면을 넘어가도 찌그러뜨리지 않는다
    hole.classList.toggle('follow', follow);
    Object.assign(hole.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${s.round ? h : Math.min(h, H * 1.5)}px`, borderRadius: s.round ? '50%' : '14px' });
    const yy = Math.max(4, y);
    const xx = Math.max(4, x); return { x: xx, y: yy, w: Math.min(w - (xx - x), W - 8 - xx), h: Math.min(h - (yy - y), H - 8 - yy) };
  };
  // 말풍선까지 그린다
  const show = (s, r) => {
    const { x, y, w, h } = setHole(s, r), W = innerWidth, H = innerHeight;
    ov.querySelector('.tour-t').textContent = s.title || '';
    ov.querySelector('.tour-x').innerHTML = esc(s.text || '');
    ov.querySelector('.tour-n').textContent = `${i + 1} / ${live.length}`;
    ov.querySelector('.tour-next').textContent = i === live.length - 1 ? '시작하기' : '다음';
    const tw = Math.min(320, W - 32); tip.style.width = `${tw}px`;
    const th = tip.offsetHeight || 140, below = H - (y + h) > th + 28, above = y > th + 28;
    const cx = x + w / 2, cy = y + h / 2;
    // 위·아래에 자리가 없으면(큰 대상) 옆 빈 곳에 붙인다. 옆도 없으면 아래쪽에 겹쳐 띄운다.
    const side = !below && !above ? (W - (x + w) > tw + 28 ? 'right' : x > tw + 28 ? 'left' : '') : '';
    if (side) {
      const top = Math.max(12, Math.min(H - th - 12, cy - th / 2));
      tip.style.left = `${side === 'right' ? x + w + 14 : x - tw - 14}px`; tip.style.top = `${top}px`;
      tip.dataset.side = side; arrow.style.left = ''; arrow.style.top = `${Math.max(16, Math.min(th - 16, cy - top))}px`;
    } else {
      const left = Math.max(16, Math.min(W - tw - 16, cx - tw / 2));
      tip.style.left = `${left}px`;
      tip.style.top = below ? `${y + h + 14}px` : above ? `${y - th - 14}px` : `${H - th - 96}px`;
      tip.dataset.side = below ? 'below' : above ? 'above' : 'over';
      arrow.style.top = ''; arrow.style.left = `${Math.max(18, Math.min(tw - 18, cx - left))}px`;
    }
    tip.classList.remove('hide');
    ov.classList.add('in');
  };
  const place = () => {
    if (ended) return;
    const s = live[i], r = box(s); if (!r) return next();
    const el = s.sel ? document.querySelector(s.sel) : null;
    if (el && offscreen(el, r)) {   // 화면 밖: 말풍선 숨기고 부드럽게 스크롤, 구멍은 대상을 따라간다
      moving = true; tip.classList.add('hide'); ov.classList.add('in');
      el.scrollIntoView({ block: r.height > innerHeight * 0.6 ? 'start' : 'center', behavior: reduce() ? 'instant' : 'smooth' });
      const t0 = performance.now(); let last = null, still = 0;
      cancelAnimationFrame(raf);
      const follow = now => {
        if (ended) return;
        const rr = box(s); if (!rr) { moving = false; return next(); }
        setHole(s, rr, true);
        still = last != null && Math.abs(rr.top - last) < 0.5 ? still + 1 : 0; last = rr.top;
        if (still > 6 || now - t0 > 1600) { moving = false; show(s, rr); return; }
        raf = requestAnimationFrame(follow);
      };
      raf = requestAnimationFrame(follow);
      return;
    }
    show(s, r);
  };
  const onScroll = () => { if (!ended && !moving) requestAnimationFrame(() => { const s = live[i], r = box(s); if (r) show(s, r); }); };
  const end = () => { if (ended) return; ended = true; cancelAnimationFrame(raf); removeEventListener('resize', place); removeEventListener('scroll', onScroll); removeEventListener('keydown', key); ov.classList.remove('in'); setTimeout(() => ov.remove(), 300); onDone?.(); };
  function next() { if (moving) return; if (++i >= live.length) return end(); tip.classList.remove('pop'); void tip.offsetWidth; tip.classList.add('pop'); place(); }
  const key = e => { if (e.key === 'Escape') end(); if (e.key === 'ArrowRight' || e.key === 'Enter') next(); };
  ov.addEventListener('click', e => { if (e.target.closest('.tour-skip')) return end(); next(); });
  addEventListener('resize', place); addEventListener('keydown', key); addEventListener('scroll', onScroll, { passive: true });
  requestAnimationFrame(() => { place(); tip.classList.add('pop'); ov.querySelector('.tour-next').focus({ preventScroll: true }); });
  return end;
}

// 위 막대(약 70px)·아래 메뉴(약 90px)에 가리거나 화면 밖이면 "끌어와야 함"
function offscreen(el, r) {
  if (getComputedStyle(el).position === 'fixed' || el.closest('.tabbar, .bar')) return false;
  return r.top < 70 || r.bottom > innerHeight - 90;
}
function box(s) {
  if (s.rect) return s.rect();
  const el = document.querySelector(s.sel); if (!el) return null;
  const r = el.getBoundingClientRect();
  return r.width && r.height ? r : null;
}

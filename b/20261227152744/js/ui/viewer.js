// 크게 보기: 화면 전체로 띄우고, 손가락 두 개로 벌리거나 휠로 확대, 끌어서 이동, 두 번 눌러 원래대로.
// 지도와 3D 하늘은 같은 요소를 그대로 옮겨 와서(상태 유지) 크게 보여 주고, 닫으면 제자리로 돌려놓는다.

export function openViewer({ title, node, onResize, zoomable = false }) {
  // 화면에 있던 요소면 자리표를 남기고 옮겨 온다(상태 유지). 새로 만든 요소면 그대로 띄운다.
  const home = node.parentNode, mark = document.createComment('viewer');
  if (home) home.replaceChild(mark, node);
  const ov = document.createElement('div');
  ov.className = 'viewer'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', title);
  ov.innerHTML = `<div class="viewer-bar"><b>${title}</b><button class="icon-btn" aria-label="닫기"><i class="ph ph-x"></i></button></div><div class="viewer-body"></div>`;
  const body = ov.querySelector('.viewer-body');
  body.appendChild(node);
  document.body.appendChild(ov);
  document.body.style.overflow = 'hidden';
  node.classList.add('in-viewer');
  let undo = () => {};
  if (zoomable) undo = panZoom(body, node);
  requestAnimationFrame(() => onResize?.());
  const close = () => {
    undo(); node.classList.remove('in-viewer'); node.style.transform = '';
    if (home && mark.parentNode) mark.parentNode.replaceChild(node, mark); else node.remove();
    ov.remove(); document.body.style.overflow = '';
    document.removeEventListener('keydown', onKey);
    requestAnimationFrame(() => onResize?.());
  };
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  ov.querySelector('button').onclick = close;
  ov.querySelector('button').focus();
  return close;
}

function panZoom(area, el) {
  let s = 1, x = 0, y = 0;
  const pts = new Map();
  let start = null;
  const apply = () => { el.style.transform = `translate(${x}px, ${y}px) scale(${s})`; };
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const down = e => { area.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); start = { s, x, y, d: pts.size === 2 ? dist() : 0, px: e.clientX, py: e.clientY }; };
  const move = e => {
    if (!pts.has(e.pointerId)) return;
    const prev = pts.get(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2 && start.d) { s = Math.min(6, Math.max(1, start.s * dist() / start.d)); }
    else if (pts.size === 1) { x += e.clientX - prev.x; y += e.clientY - prev.y; }
    apply();
  };
  const up = e => { pts.delete(e.pointerId); if (pts.size) { const p = [...pts.values()][0]; start = { s, x, y, d: 0, px: p.x, py: p.y }; } };
  const wheel = e => { e.preventDefault(); s = Math.min(6, Math.max(1, s * (e.deltaY < 0 ? 1.15 : 1 / 1.15))); apply(); };
  let last = 0;
  const tap = () => { const now = Date.now(); if (now - last < 300) { s = s > 1 ? 1 : 2.5; x = 0; y = 0; apply(); } last = now; };
  area.style.touchAction = 'none';
  area.addEventListener('pointerdown', down); area.addEventListener('pointermove', move);
  area.addEventListener('pointerup', up); area.addEventListener('pointercancel', up);
  area.addEventListener('wheel', wheel, { passive: false }); area.addEventListener('click', tap);
  return () => {
    area.removeEventListener('pointerdown', down); area.removeEventListener('pointermove', move);
    area.removeEventListener('pointerup', up); area.removeEventListener('pointercancel', up);
    area.removeEventListener('wheel', wheel); area.removeEventListener('click', tap);
  };
}

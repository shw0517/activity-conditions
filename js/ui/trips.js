/* 여행 폴더(12-21, 대표 12-20 순서 3번 '찜 → 여행 폴더 + 지도·카드 표시').
   찜(favs)은 그대로 두고, 그 위에 '여행'을 얹는다: 여행 = { id, name, from, to, ids:[장소 id] }. 브라우저에만 저장(ac:trips).
   - 별(찜)을 켜면 '어느 여행에 넣을까요?' 판: 기존 여행 · 새 여행 만들기(이름·날짜) · 찜만 하기
   - 별을 끄면 모든 여행에서도 빠짐
   - 여행에 든 장소: 지도 점에 금색 테두리(map.js wp-trip 층), 카드에 '○○에 들어 있음'
   - 찜 목록(s5_mine.js) 위에 여행 칩: 전체 · 여행별 */
const K = 'ac:trips';
const read = () => { try { return JSON.parse(localStorage.getItem(K)) || []; } catch { return []; } };
const write = l => { try { localStorage.setItem(K, JSON.stringify(l)); } catch { /* 저장 못 해도 괜찮다 */ } dispatchEvent(new Event('gonogo:prefs')); dispatchEvent(new Event('gonogo:trips')); };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const trips = read;
export const tripsOf = pid => read().filter(t => t.ids.includes(pid));
export const tripIds = () => [...new Set(read().flatMap(t => t.ids))];
export function addTo(tid, pid) { const l = read(), t = l.find(x => x.id === tid); if (t && !t.ids.includes(pid)) { t.ids.push(pid); write(l); } }
export function removeFrom(tid, pid) { const l = read(), t = l.find(x => x.id === tid); if (t) { t.ids = t.ids.filter(x => x !== pid); write(l); } }
export function removeEverywhere(pid) { const l = read(); let ch = false; for (const t of l) if (t.ids.includes(pid)) { t.ids = t.ids.filter(x => x !== pid); ch = true; } if (ch) write(l); }
export function create(name, from, to, pid) {
  const l = read(), t = { id: 't' + Date.now().toString(36), name: name.trim() || '새 여행', from: from || '', to: to || '', ids: pid ? [pid] : [] };
  l.push(t); write(l); return t;
}
export function removeTrip(tid) { write(read().filter(t => t.id !== tid)); }
/* 3판 '찜 → 내 여행'(12-22, js/ui/mytrip.js): 이름·날짜 고치기, 알림 토글 저장(al: { d16, d7, d0 } — 발송 연결은 아직 없음) */
export function update(tid, patch) { const l = read(), t = l.find(x => x.id === tid); if (t) { Object.assign(t, patch); write(l); } return t || null; }
/* 찜 목록(s5_mine.js) 여행 칩 줄 끝의 '내 여행' 단추 — styles.css 를 안 건드리려고 모양을 여기 둠(각진 단추 8) */
export const myTripLink = (tid, label) => `<a class="s5m-mytrip" href="#/trips${tid ? '/' + esc(tid) : ''}" style="flex:none;display:inline-flex;align-items:center;padding:6px 11px;border:1px solid var(--line-strong);border-radius:8px;color:var(--fg);font:600 13px/1.2 var(--font);text-decoration:none;white-space:nowrap">${esc(label)}</a>`;
export const alertsOf = t => ({ d16: false, d7: false, d0: false, ...(t?.al || {}) });
export function setAlert(tid, key, on) { const l = read(), t = l.find(x => x.id === tid); if (t) { t.al = { ...alertsOf(t), [key]: !!on }; write(l); } }
const md = s => { const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(s || ''); return m ? `${+m[1]}/${+m[2]}` : ''; };
export const dates = t => (t.from ? `${md(t.from)}${t.to && t.to !== t.from ? `~${md(t.to)}` : ''}` : '날짜 미정');
export const inLine = pid => { const l = tripsOf(pid); return l.length ? `${l.map(t => t.name).join(' · ')}에 들어 있음` : ''; };

/* 카드 안 '○○ 여행에 들어 있음' 한 줄 — 같은 장소의 모든 표시를 한꺼번에 고침 */
export function paintLine(pid) {
  document.querySelectorAll(`[data-trip-line="${CSS.escape(pid)}"]`).forEach(el => { const t = inLine(pid); el.textContent = t; el.hidden = !t; });
}
export const lineHtml = pid => { const t = inLine(pid); return `<p class="trip-line" data-trip-line="${esc(pid)}"${t ? '' : ' hidden'}>${esc(t)}</p>`; };

/* '어느 여행에 넣을까요?' 판 */
let css = false;
function ensureCss() {
  if (css) return; css = true;
  const s = document.createElement('style');
  s.textContent = `.trip-pick{position:fixed;inset:0;z-index:2000;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.35)}
@media (min-width:760px){.trip-pick{align-items:center}}
.trip-pick .tp-box{width:min(420px,100%);max-height:80vh;overflow:auto;background:var(--surface);color:var(--fg);border:1px solid var(--line);border-radius:16px 16px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));box-shadow:0 -6px 24px rgba(0,0,0,.25)}
@media (min-width:760px){.trip-pick .tp-box{border-radius:16px}}
.trip-pick h3{margin:0 0 4px;font:600 15px/1.4 var(--font)}
.trip-pick .tp-sub{margin:0 0 12px;color:var(--fg3);font-size:13px}
.trip-pick .tp-list{display:grid;gap:8px;margin:0 0 12px}
.trip-pick .tp-item{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:transparent;color:inherit;font:500 14px/1.3 var(--font);text-align:left;cursor:pointer}
.trip-pick .tp-item small{color:var(--fg3);font-size:12px;font-weight:400}
.trip-pick .tp-item.on{border-color:#d4af37;box-shadow:inset 0 0 0 1px #d4af37}
.trip-pick .tp-item.on::after{content:'담김';font-size:12px;color:#b8932a}
.trip-pick form{display:grid;gap:8px;padding:12px;border:1px dashed var(--line-strong);border-radius:10px;margin:0 0 12px}
.trip-pick form label{display:grid;gap:4px;font-size:12px;color:var(--fg3)}
.trip-pick input{font:400 14px/1.3 var(--font);padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--fg)}
@media (max-width:760px){.trip-pick input{font-size:16px}}   /* iOS 사파리는 16px 미만 입력칸을 누르면 화면을 확대함 */
.trip-pick .tp-row{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.trip-pick .tp-btns{display:flex;gap:8px;justify-content:flex-end}
.trip-pick .tp-btns button,.trip-pick form button{padding:9px 14px;border-radius:10px;border:1px solid var(--line-strong);background:transparent;color:inherit;font:600 13px/1 var(--font);cursor:pointer}
.trip-pick .tp-btns .ink,.trip-pick form button{background:var(--accent);color:var(--on-accent);border-color:var(--accent)}
`;
  document.head.appendChild(s);
}
export function openPicker(p) {
  ensureCss();
  const pid = p.id, name = p.name || p.n || '';
  document.querySelector('.trip-pick')?.remove();
  const el = document.createElement('div'); el.className = 'trip-pick'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '여행에 넣기');
  const draw = () => {
    const l = read();
    el.innerHTML = `<div class="tp-box"><h3>어느 여행에 넣을까요?</h3><p class="tp-sub">${esc(name)} · 찜 목록에 담았습니다</p>
      ${l.length ? `<div class="tp-list">${l.map(t => `<button type="button" class="tp-item${t.ids.includes(pid) ? ' on' : ''}" data-t="${esc(t.id)}"><span>${esc(t.name)}<br><small>${esc(dates(t))} · ${t.ids.length}곳</small></span></button>`).join('')}</div>` : ''}
      <form><b style="font-size:13px">새 여행 만들기</b><label>여행 이름<input name="n" placeholder="예: 칭다오 1월 여행" maxlength="30" required></label>
      <div class="tp-row"><label>가는 날<input type="date" name="f"></label><label>오는 날<input type="date" name="t"></label></div><button type="submit">만들고 넣기</button></form>
      <div class="tp-btns"><button type="button" class="ink" data-close>${l.some(t => t.ids.includes(pid)) ? '다 됐어요' : '찜만 하기'}</button></div></div>`;
    el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const t = read().find(x => x.id === b.dataset.t); if (!t) return; if (t.ids.includes(pid)) removeFrom(t.id, pid); else addTo(t.id, pid); paintLine(pid); draw(); });
    el.querySelector('form').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); create(String(f.get('n') || ''), String(f.get('f') || ''), String(f.get('t') || ''), pid); paintLine(pid); draw(); };
    el.querySelector('[data-close]').onclick = close;
  };
  const close = () => { el.remove(); removeEventListener('keydown', onKey, true); removeEventListener('hashchange', close); };
  addEventListener('hashchange', close);   // 12-22 Fable 검수: 판을 안 닫고 다른 탭으로 가면 판이 따라와 아래 탭 막대를 덮던 것
  const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  el.addEventListener('click', e => { if (e.target === el) close(); });
  addEventListener('keydown', onKey, true);
  draw(); document.body.appendChild(el);
  el.querySelector('.tp-item, input')?.focus({ preventScroll: true });
}
/* 별을 눌렀을 때 공통: 켜지면 판, 꺼지면 모든 여행에서 뺌 */
export function onFavToggled(p, on) { if (on) openPicker(p); else { removeEverywhere(p.id); paintLine(p.id); } }

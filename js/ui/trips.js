/* 여행 폴더(12-21, 대표 12-20 순서 3번 '찜 → 여행 폴더 + 지도·카드 표시').
   찜(favs)은 그대로 두고, 그 위에 '여행'을 얹는다: 여행 = { id, name, from, to, ids:[장소 id] }. 브라우저에만 저장(ac:trips).
   - 별(찜)을 켜면 '어느 여행에 넣을까요?' 판: 기존 여행 · 새 여행 만들기(이름·날짜) · 찜만 하기
   - 별을 끄면 모든 여행에서도 빠짐
   - 여행에 든 장소: 지도 점에 금색 테두리(map.js wp-trip 층), 카드에 '○○에 들어 있음'
   - 찜 목록(s5_mine.js) 위에 여행 칩: 전체 · 여행별 */
const K = 'ac:trips';
/* 12-27 뮤즈: 저장을 막는 브라우저에서 만든 여행이 말없이 사라지던 것 → 이 창이 열려 있는 동안은 기억하고, 화면에 저장이 안 된다고 알림 */
let MEM = null; const MEMB = { v: null }; export const noSave = () => !!MEM;
const read = () => { if (MEM) return JSON.parse(MEM); try { return JSON.parse(localStorage.getItem(K)) || []; } catch { return []; } };
const write = l => { const j = JSON.stringify(l); try { localStorage.setItem(K, j); MEM = null; } catch { MEM = j; } dispatchEvent(new Event('gonogo:prefs')); dispatchEvent(new Event('gonogo:trips')); };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const trips = read;
export const tripsOf = pid => read().filter(t => t.ids.includes(pid));
export const tripIds = () => [...new Set(read().flatMap(t => t.ids))];
export function addTo(tid, pid) { const l = read(), t = l.find(x => x.id === tid); if (t && !t.ids.includes(pid)) { t.ids.push(pid); write(l); } }
const drop = (t, pid) => { t.ids = t.ids.filter(x => x !== pid); for (const d of t.days || []) d.b = d.b.filter(b => !(b.k === 'p' && b.id === pid)); };
export function removeFrom(tid, pid) { const l = read(), t = l.find(x => x.id === tid); if (t) { drop(t, pid); write(l); } }
export function removeEverywhere(pid) { const l = read(); let ch = false; for (const t of l) if (t.ids.includes(pid)) { drop(t, pid); ch = true; } if (ch) write(l); }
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

/* 배낭(12-23 대표): 아직 어느 여행인지 안 정한 곳. ac:bag = [{ id, name, lat, lon, area }]. 좋아요는 ac:favs 그대로 */
const BK = 'ac:bag';
export const bag = () => { if (MEMB.v) return JSON.parse(MEMB.v); try { return JSON.parse(localStorage.getItem(BK)) || []; } catch { return []; } };
export const setBag = l => { const j = JSON.stringify(l); try { localStorage.setItem(BK, j); MEMB.v = null; } catch { MEMB.v = j; } dispatchEvent(new Event('gonogo:prefs')); };
export const inBag = pid => bag().some(x => x.id === pid);
export const packed = pid => inBag(pid) || tripsOf(pid).length > 0;
const NM = 'ac:tripnames';   // 색인에 없는 옛 장소·찍은 지점의 이름과 좌표
export const names = () => { try { return JSON.parse(localStorage.getItem(NM)) || {}; } catch { return {}; } };
const keepName = p => { if (/^w[0-9a-f]{8}$/.test(p.id)) return; const m = names(); m[p.id] = { id: p.id, name: p.name || p.n || '', lat: p.lat, lon: p.lon, area: p.region || '' }; try { localStorage.setItem(NM, JSON.stringify(m)); } catch { /* */ } };
export const toBag = p => { keepName(p); const l = bag(); if (!l.some(x => x.id === p.id)) { l.unshift({ id: p.id, name: p.name || p.n || '', lat: p.lat, lon: p.lon, area: p.area || p.region || '' }); setBag(l); } };
export const outBag = pid => setBag(bag().filter(x => x.id !== pid));

const VQ = (import.meta.url.match(/v=(\d+)/) || [])[1] || '';
export const tpCss = () => ['nh', 'tp'].map(n => { if (document.getElementById(n + '-css')) return null; const l = document.createElement('link'); l.id = n + '-css'; l.rel = 'stylesheet'; l.href = `/css/${n}.css?v=${VQ}`; document.head.append(l); return new Promise(r => { l.onload = l.onerror = r; setTimeout(r, 1500); }); });
const ic = n => `<i class="ph ph-${n}" aria-hidden="true"></i>`;
const dark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };

/* 배낭 단추를 누르면: 우선 배낭에 담고, 갈 여행을 고르는 판 */
export async function openPicker(p) {
  await Promise.all(tpCss()); const pid = p.id; document.querySelector('.nhov')?.remove(); const new9 = !packed(pid); if (new9) toBag(p); else keepName(p); let CO = null, cm = null;
  const el = document.createElement('div'); el.className = `nhov nh tpk${dark() ? ' dk' : ''}`; let mk = false;
  const it = (k, i, n, d, on) => `<button type="button" class="ro" data-go="${esc(k)}" aria-pressed="${on}"><span class="t">${i}</span><span><b${k[0] === 't' ? ' data-noi18n' : ''}>${esc(n)}</b><small>${esc(d)}</small></span><span class="ck${on ? ' on' : ''}">${on ? ic('check') : ''}</span></button>`;
  /* 12-27 대표: 가방을 누르면 추천만 뜨고, 싫으면 건너뜀. 처음 담을 때만 */
  const recs = () => { el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="같이 가기 좋은 곳"><h3>배낭에 담았습니다</h3><p class="sub">같이 가기 좋은 곳도 골라 보십시오. 날씨 좋은 날에 맞춰 일정을 짜 드립니다</p>${cm.rowsHtml(CO)}<button type="button" class="bt wd skp" data-close>건너뛰기</button><button type="button" class="lk rm" data-all>담을 여행 고르기</button></div>`; cm.wireRows(el, p, CO, { photo: p.photo9, date: p.__day }); };
  const draw = () => {
    if (CO) return recs();
    const l = read(), b = inBag(pid), T = l.filter(t => t.ids.includes(pid));
    el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="배낭에 담기"><h3>${b ? '배낭에 담았습니다' : T.length ? '여행에 담았습니다' : '배낭에서 뺐습니다'}</h3><p class="sub">${b || T.length ? '갈 여행을 고르면 그 여행으로 들어갑니다. 고르지 않으면 배낭에 남습니다.' : '다시 담으려면 아래에서 고르십시오.'}</p>
      <div class="rol">${it('bag', ic('suitcase-rolling'), '배낭에 두기', '나중에 나누기', b)}${l.map(t => it(t.id, ic('map-trifold'), t.name, `${dates(t)} · ${t.ids.length}곳`, t.ids.includes(pid))).join('')}
      ${mk ? `<form class="mk"><input name="n" placeholder="여행 이름" aria-label="여행 이름" maxlength="30" required><button class="bt">만들기</button></form>` : `<button type="button" class="ro" data-mk><span class="t">${ic('plus')}</span><span><b>새 여행 만들기</b><small>이름만 적어도 됩니다</small></span></button>`}</div>
      <button type="button" class="bt wd" data-close>완료</button>${b || T.length ? '<button type="button" class="lk rm" data-rm>담은 것 빼기</button>' : ''}</div>`;
    if (mk) el.querySelector('input').focus();
  };
  const end = () => { paintLine(pid); paintBag(pid); };
  el.onclick = e => {
    if (e.target === el || e.target.closest('[data-close]')) return close(); const b = e.target.closest('button'); if (!b) return;
    if ('all' in b.dataset) { CO = null; return draw(); } if ('mk' in b.dataset) { mk = true; return draw(); }
    if ('rm' in b.dataset) { outBag(pid); removeEverywhere(pid); draw(); return end(); }
    const k = b.dataset.go; if (!k) return;
    if (k === 'bag') { inBag(pid) ? outBag(pid) : toBag(p); } else if (tripsOf(pid).some(t => t.id === k)) { removeFrom(k, pid); if (!packed(pid)) toBag(p); } else { addTo(k, pid); outBag(pid); }
    draw(); end();
  };
  el.onsubmit = e => { e.preventDefault(); const n = e.target.n.value.trim(); if (!n) return; create(n, '', '', pid); outBag(pid); mk = false; draw(); end(); };
  const close = () => { el.remove(); removeEventListener('keydown', onKey, true); removeEventListener('hashchange', close); }, onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  if (new9 && p.zid) try { cm = await import('./course.js?v=20261227083206'); const L = await Promise.race([cm.courses(p, p.__day), new Promise(r => setTimeout(r, 1500, []))]); if (L.length) CO = L; } catch { /* 추천 없이 */ }
  addEventListener('hashchange', close); addEventListener('keydown', onKey, true); draw(); document.body.append(el); end();
}
export const paintBag = pid => document.querySelectorAll(`[data-bag="${CSS.escape(pid)}"]`).forEach(b => { const on = packed(pid); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', bagT(on)); b.title = bagT(on); });
const bagT = on => (on ? '배낭에 담은 곳' : '배낭에 담기');
export const bagBtn = (p, cls = 'pa pa-fav') => `<button type="button" class="${cls}${packed(p.id) ? ' on' : ''}" data-bag="${esc(p.id)}" aria-pressed="${packed(p.id)}" aria-label="${bagT(packed(p.id))}" title="${bagT(packed(p.id))}">${ic('suitcase-rolling')}</button>`;
export const wireBag = (root, p) => root.querySelectorAll('[data-bag]').forEach(b => { b.onclick = e => { e.preventDefault(); e.stopPropagation(); openPicker(p); }; });
/* 별(옛 지도 화면)은 좋아요와 같은 목록. 여행·배낭은 건드리지 않음 */
export function onFavToggled() { /* 좋아요 저장은 부른 쪽이 함 */ }

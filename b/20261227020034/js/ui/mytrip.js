/* 내 여행 #/trips (3판 폰 6번 '찜 → 내 여행', 12-22). 찜 목록이 자라는 화면: 새 탭이 아니라 찜 목록 메뉴 안.
   - 여행 = trips.js 의 { id, name, from, to, ids:[장소 id], al:{ d16, d7, d0 } } (브라우저에만 저장)
   - 여행을 고르면 날짜별 칸(가는 날~오는 날, 최대 14일) × 담은 곳 표. 칸마다 판정 낱말(world_judge.judgePlace — 16일 넘은 날은 지난 5년 기록 '평년')
   - 주의·불가인 날에는 같은 지역 60km 안에서 그날 판정이 더 좋은 곳 1곳을 대안으로
   - 장소 자료: 세계 장소(w+8자리)는 위치 색인 data/world/index/loc/<2자리>.json → data/world/pt/<CC>/<zid>.json 에서 id 로. 그 밖(옛 장소·지도에서 찍은 지점)은 찜에 저장된 좌표로 야외 날씨만
   - 알림: 16일 전 · 7일 전 · 그날 토글만 저장. 실제 발송 연결은 아직 없어 '준비 중' 표시
   - CSS 는 이 파일에서 넣음(styles.css 안 건드림) */
import * as TR from './trips.js?v=20261227020034';
import * as W from './world_judge.js?v=20261227020034';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDay = (s, n) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + n); return ymd(d); };
const diff = (a, b) => Math.round((new Date(a + 'T12:00') - new Date(b + 'T12:00')) / 864e5);
const MAXD = 14;
const GW = { 적기: 'GO', 가능: 'GO', 주의: '주의', 불가: 'NO-GO' };   // 12-23 새 화면과 같은 판정 글자
const RANK = { 적기: 0, 가능: 1, 주의: 2, 불가: 3 };
const _j = new Map();
const getJ = u => { if (!_j.has(u)) _j.set(u, fetch(u).then(r => (r.ok ? r.json() : null)).catch(() => null)); return _j.get(u); };

let css = false;
function ensureCss() {
  if (css) return; css = true;
  const s = document.createElement('style');
  s.textContent = `
.mt{display:grid;gap:16px;color:var(--fg);font:400 15px/1.5 var(--font);min-width:0}
.mt>*,.mt-card>*{min-width:0}
.mt-note li{overflow-wrap:anywhere}
.mt h2{margin:0;font:800 22px/1.25 var(--font);letter-spacing:-.02em}
.mt h3{margin:0 0 8px;font:700 15px/1.3 var(--font)}
.mt p{margin:0}
.mt-lead{color:var(--fg-2);font-size:14px}
.mt-tabs{display:flex;gap:18px;border-bottom:1px solid var(--line);overflow-x:auto;scrollbar-width:none}
.mt-tabs::-webkit-scrollbar{display:none}
.mt-tabs button{flex:none;appearance:none;background:none;border:0;border-bottom:2px solid transparent;margin-bottom:-1px;padding:8px 0;color:var(--fg-3);font:500 15px/1.3 var(--font);cursor:pointer;white-space:nowrap}
.mt-tabs button.on{color:var(--fg);font-weight:700;border-bottom-color:var(--fg)}
.mt-tabs button small{font-size:13px;font-weight:400;color:var(--fg-3)}
.mt-card{border:1px solid var(--line-strong);border-radius:12px;background:var(--surface);padding:14px 14px 16px;display:grid;gap:14px;min-width:0}
.mt-hd{display:flex;gap:12px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}
.mt-hd b{display:block;font-size:18px;font-weight:800;line-height:1.3}
.mt-hd small{display:block;font-size:13px;color:var(--fg-2)}
.mt-btns{display:flex;gap:6px;flex-wrap:wrap}
.mt-btn{appearance:none;padding:8px 12px;border:1px solid var(--line-strong);border-radius:8px;background:transparent;color:var(--fg);font:600 13px/1.2 var(--font);cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
.mt-btn.ink{background:var(--accent);color:var(--on-accent);border-color:var(--accent)}
.mt-form{display:grid;gap:8px;padding:12px;border:1px solid var(--line);border-radius:8px;background:var(--bg)}
.mt-form label{display:grid;gap:4px;font-size:13px;color:var(--fg-2);min-width:0}
.mt-form input{box-sizing:border-box;width:100%;min-width:0;font:400 16px/1.3 var(--font);padding:8px 10px;border:1px solid var(--line-strong);border-radius:8px;background:var(--surface);color:var(--fg)}
.mt-form .r2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
.mt-form .mt-btns{justify-content:flex-end}
.mt-scroll{overflow-x:auto;margin:0 -14px;padding:0 14px;-webkit-overflow-scrolling:touch}
.mt-tb{border-collapse:collapse;width:100%;min-width:max-content;font-size:14px}
.mt-tb th,.mt-tb td{padding:9px 8px;border-bottom:1px solid var(--line);text-align:center;white-space:nowrap;vertical-align:middle}
.mt-tb thead th{font:500 13px/1.3 var(--font);color:var(--fg-2);vertical-align:bottom}
.mt-tb thead th em{display:block;font-style:normal;font-size:12px;color:var(--fg-3)}
.mt-tb thead th.we{color:var(--fg)}
.mt-tb th:first-child{position:sticky;left:-14px;z-index:1;background:var(--surface);text-align:left;padding-left:14px;max-width:44vw;min-width:120px}
.mt-tb tbody th{font:600 14px/1.3 var(--font)}
.mt-tb tbody th a{color:inherit;text-decoration:none;display:block;overflow:hidden;text-overflow:ellipsis}
.mt-tb tbody th small{display:block;font:400 12px/1.3 var(--font);color:var(--fg-3);overflow:hidden;text-overflow:ellipsis}
@media (min-width:900px){.mt-tb th:first-child{max-width:340px}}
.mt-v{font:700 14px/1.2 var(--font)}
.mt-v.k0{color:#d4af37}.mt-v.k1{color:#5fb36a}.mt-v.k2{color:#e3a33b}.mt-v.k3{color:#e5484d}
:root[data-theme="light"] .mt-v.k0{color:#806300}:root[data-theme="light"] .mt-v.k1{color:#2a7a37}:root[data-theme="light"] .mt-v.k2{color:#a85f00}:root[data-theme="light"] .mt-v.k3{color:#c0262d}
@media (prefers-color-scheme:light){:root:not([data-theme="dark"]) .mt-v.k0{color:#806300}:root:not([data-theme="dark"]) .mt-v.k1{color:#2a7a37}:root:not([data-theme="dark"]) .mt-v.k2{color:#a85f00}:root:not([data-theme="dark"]) .mt-v.k3{color:#c0262d}}
.mt-g{font-size:13px;color:var(--fg-3)}
.mt-x{appearance:none;border:0;background:none;color:var(--fg-3);font:400 13px/1 var(--font);padding:6px 4px;cursor:pointer;text-decoration:none;text-underline-offset:3px}
.mt-note{display:grid;gap:8px;font-size:14px;color:var(--fg)}
.mt-note li{list-style:none;padding:10px 12px;border:1px solid var(--line);border-radius:8px;background:var(--bg)}
.mt-note ul{margin:0;padding:0;display:grid;gap:8px}
.mt-note li b{font-weight:700}
.mt-note li a{color:inherit;text-decoration:none;text-underline-offset:3px}
.mt-note .sm{font-size:13px;color:var(--fg-2)}
.mt-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mt-steps label{display:grid;gap:4px;padding:10px;border:1px solid var(--line);border-radius:8px;cursor:pointer;font-size:14px;min-width:0}
.mt-steps label b{font-weight:700}
.mt-steps label small{font-size:12px;color:var(--fg-3)}
.mt-steps label.on{border-color:var(--fg)}
.mt-steps input{width:18px;height:18px;margin:0;accent-color:var(--fg)}
.mt-steps .top{display:flex;align-items:center;justify-content:space-between;gap:6px}
.mt-soon{display:inline-block;margin-left:6px;padding:2px 6px;border:1px solid var(--line-strong);border-radius:6px;font:500 12px/1.3 var(--font);color:var(--fg-2);vertical-align:middle}
.mt-chips{display:flex;flex-wrap:wrap;gap:6px}
.mt-chips button{appearance:none;padding:7px 10px;border:1px solid var(--line-strong);border-radius:6px;background:transparent;color:var(--fg);font:500 13px/1.2 var(--font);cursor:pointer;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
`;
  document.head.appendChild(s);
}

/* 장소 찾기: 세계 장소는 위치 색인 → 지역 묶음에서 id 로, 그 밖은 찜에 저장된 이름·좌표 */
const isW = id => /^w[0-9a-f]{8}/.test(id);
async function resolve(id, fav) {
  if (isW(id)) {
    const z = ((await getJ(`/data/world/index/loc/${id.slice(1, 3)}.json?v=20261227020034`)) || {})[id];
    if (z) { const p = ((await getJ(`/data/world/pt/${z[0]}/${z[1]}.json?v=20261227020034`)) || []).find(x => x.id === (z[3] || id)); if (p) return { ...p, cc: z[0], zid: z[1] }; }
  }
  return { id, n: fav?.name || '이름 없는 장소', a: 'sightsee', lat: fav?.lat ?? null, lon: fav?.lon ?? null, m: [], plain: 1 };
}
const zoneName = async zid => { const z = ((await getJ('/data/world/index/zones.json?v=20261227020034')) || []).find(x => x[0] === zid); const kn = (await getJ('/data/known_names.json')) || {}; return z ? (kn[zid] || z[2]) : ''; };

/* 한 칸: { r: 0~3 | null, html, clim } */
function cell(j) {
  if (!j) return { r: null, html: '<span class="mt-g">판정 없음</span>' };
  if (j.season) return { r: null, html: `<span class="mt-g">${esc(j.short || j.text)}</span>` };
  if (j.level in RANK) { const r = RANK[j.level]; return { r, clim: !!j.clim, html: `<b class="mt-v k${r}" title="${esc([j.text, j.facts].filter(Boolean).join(' · '))}">${GW[j.level]}</b>` }; }
  if (j.kind === 'indoor') return { r: null, indoor: 1, html: '<span class="mt-g">실내</span>' };
  return { r: null, html: `<span class="mt-g" title="${esc(j.text || '')}">판정 전</span>` };
}

/* 대안: 같은 지역에서 그날 판정이 더 좋은 곳 1곳(인기 순 12곳 안에서) */
const _alt = new Map();
const km = (a, b) => { const R = Math.PI / 180, x = (b.lon - a.lon) * R * Math.cos((a.lat + b.lat) / 2 * R), y = (b.lat - a.lat) * R; return Math.sqrt(x * x + y * y) * 6371; };
const NEAR = 60;   // 대안은 그 장소에서 60km 안(지역이 성 하나만큼 넓은 곳이 있어 다른 도시가 나오던 것)
function altFor(src, date, worse, skip) {
  const { zid, cc } = src, k = `${src.id}|${date}|${worse}`;
  if (!_alt.has(k)) _alt.set(k, (async () => {
    const list = ((await getJ(`/data/world/pt/${cc}/${zid}.json?v=20261227020034`)) || []).filter(p => p.lat != null && !skip.has(p.id) && (src.lat == null || km(src, p) <= NEAR)).sort((a, b) => (b.pop || 0) - (a.pop || 0)).slice(0, 12);
    if (!list.length) return null;
    const m = await W.judgeMany(list, date, zid).catch(() => ({}));
    const score = v => (v === '적기' ? 0 : v === '실내' ? 0.5 : v === '가능' ? 1 : 9);
    const best = list.map(p => ({ p, v: m[p.id], s: score(m[p.id]) })).filter(x => x.s < worse).sort((a, b) => a.s - b.s)[0];
    return best || null;
  })());
  return _alt.get(k);
}

let run = 0;
export async function renderMyTrip(root, ctx) {
  if (!root) return;
  ensureCss();
  document.getElementById('app')?.classList.add('app-wide');
  const favs = () => { try { return ctx.favs() || []; } catch { return []; } };
  let sel = ctx.tid && TR.trips().some(t => t.id === ctx.tid) ? ctx.tid : (TR.trips()[0]?.id || null);
  let edit = false, adding = false;

  const newForm = (title, t) => `<form class="mt-form" data-form="${t ? 'edit' : 'new'}"><b>${esc(title)}</b>
    <label>여행 이름<input name="n" maxlength="30" required placeholder="예: 칭다오 1월 여행" value="${esc(t?.name || '')}"></label>
    <div class="r2"><label>가는 날<input type="date" name="f" value="${esc(t?.from || '')}"></label><label>오는 날<input type="date" name="t" value="${esc(t?.to || '')}"></label></div>
    <div class="mt-btns">${t || TR.trips().length ? '<button type="button" class="mt-btn" data-cancel>닫기</button>' : ''}<button type="submit" class="mt-btn ink">${t ? '저장하기' : '여행 만들기'}</button></div></form>`;
  const readForm = f => { const d = new FormData(f); let from = String(d.get('f') || ''), to = String(d.get('t') || ''); if (from && !to) to = from; if (!from && to) from = to; if (from && to && to < from) [from, to] = [to, from]; return { name: String(d.get('n') || '').trim() || '새 여행', from, to }; };

  const draw = () => {
    const my = ++run, L = TR.trips();
    if (sel && !L.some(t => t.id === sel)) sel = L[0]?.id || null;
    const t = L.find(x => x.id === sel) || null;
    const F = favs();
    if (!t) {
      root.innerHTML = `<div class="mt"><h2>내 여행</h2><p class="mt-lead">찜한 곳에 여행 날짜를 넣으면 날마다 판정이 나옵니다.</p>${newForm('새 여행 만들기')}
        <p class="mt-lead">${F.length ? `찜한 곳 ${F.length}곳을 여행을 만든 뒤 담을 수 있습니다.` : '아직 찜한 곳이 없습니다. 지도에서 별을 누르면 찜한 곳이 모입니다.'} <a href="${F.length ? '#/mine' : '#/m'}" style="color:inherit">${F.length ? '찜 목록 보기' : '지도에서 찾기'}</a></p></div>`;
      wire(my, null, []);
      return;
    }
    const days = [];
    if (t.from) { const n = Math.min(MAXD, Math.max(1, diff(t.to || t.from, t.from) + 1)); for (let i = 0; i < n; i++) days.push(addDay(t.from, i)); }
    const cut = t.from && diff(t.to || t.from, t.from) + 1 > MAXD;
    const today = ymd(new Date()), left = t.from ? diff(t.from, today) : null;
    const al = TR.alertsOf(t);
    const rest = F.filter(f => !t.ids.includes(f.id));
    const when = t.from ? `${W.dateLabel(t.from)}${t.to && t.to !== t.from ? ` ~ ${W.dateLabel(t.to)}` : ''}` : '날짜를 아직 안 넣었습니다';
    const leftTxt = left == null ? '' : left > 0 ? `출발 ${left}일 전입니다.` : diff(t.to || t.from, today) >= 0 ? '여행 중입니다.' : '다녀온 여행입니다.';
    root.innerHTML = `<div class="mt"><h2>내 여행</h2>
      ${L.length > 1 || adding ? `<div class="mt-tabs" role="tablist">${L.map(x => `<button type="button" role="tab" data-sel="${esc(x.id)}" aria-selected="${x.id === sel}" class="${x.id === sel ? 'on' : ''}">${esc(x.name)} <small>${esc(TR.dates(x))}</small></button>`).join('')}</div>` : ''}
      <div class="mt-card">
        <div class="mt-hd"><div><b>${esc(t.name)}</b><small>${esc(when)} · 담은 곳 ${t.ids.length}</small></div>
          <div class="mt-btns"><button type="button" class="mt-btn" data-edit>${t.from ? '날짜 바꾸기' : '날짜 넣기'}</button><button type="button" class="mt-btn" data-new>새 여행</button></div></div>
        ${edit ? newForm('이름과 날짜 고치기', t) : ''}${adding ? newForm('새 여행 만들기') : ''}
        ${!t.ids.length ? `<p class="mt-lead">아직 담은 곳이 없습니다. 아래 찜한 곳에서 골라 담아 주세요.</p>` : !days.length ? `<p class="mt-lead">가는 날과 오는 날을 넣으면 담은 곳 ${t.ids.length}곳의 판정이 날마다 나옵니다.</p>` : ''}
        ${t.ids.length ? `<div><h3>${days.length ? '날마다 판정' : '담은 곳'}</h3><div class="mt-scroll"><table class="mt-tb"><thead><tr><th scope="col">장소</th>${days.map(d => { const x = new Date(d + 'T12:00'), w = x.getDay(); return `<th scope="col" data-d="${d}" class="${w === 0 || w === 6 ? 'we' : ''}">${'일월화수목금토'[w]} ${x.getDate()}<em>${x.getMonth() + 1}월</em></th>`; }).join('')}<th scope="col"><span class="mt-g">빼기</span></th></tr></thead>
          <tbody>${t.ids.map(id => `<tr data-p="${esc(id)}"><th scope="row"><a href="#/w/${encodeURIComponent(id)}">${esc(F.find(f => f.id === id)?.name || '불러오는 중')}</a><small></small></th>${days.map(d => `<td data-c="${d}"><span class="mt-g">보는 중</span></td>`).join('')}<td><button type="button" class="mt-x" data-rm="${esc(id)}" aria-label="여행에서 빼기">빼기</button></td></tr>`).join('')}</tbody></table></div>
          ${cut ? `<p class="mt-lead" style="margin-top:8px">날짜별 칸은 앞 ${MAXD}일까지 보여 드립니다.</p>` : ''}</div>` : ''}
        ${t.ids.length && days.length ? `<div class="mt-note" data-note><p class="sm">날짜별 안내를 만드는 중입니다.</p></div>` : ''}
        <div><h3>알림 받기<span class="mt-soon">준비 중</span></h3>
          <div class="mt-steps">${[['d16', '16일 전', '첫 예보'], ['d7', '7일 전', '판정'], ['d0', '그날', '아침 판정']].map(([k, a, b]) => `<label class="${al[k] ? 'on' : ''}"><span class="top"><b>${a}</b><input type="checkbox" data-al="${k}"${al[k] ? ' checked' : ''}></span><small>${b}</small></label>`).join('')}</div>
          <p class="mt-lead" style="margin-top:8px;font-size:13px">${leftTxt ? esc(leftTxt) + ' ' : ''}알림 발송은 준비 중입니다. 고른 값은 이 기기에 저장해 두었다가 발송이 열리면 그대로 씁니다.</p></div>
        <div><h3>찜한 곳에서 더 담기</h3>${rest.length ? `<div class="mt-chips">${rest.map(f => `<button type="button" data-add="${esc(f.id)}">+ ${esc(f.name || '이름 없는 장소')}</button>`).join('')}</div>` : `<p class="mt-lead">${F.length ? '찜한 곳을 모두 담았습니다.' : '아직 찜한 곳이 없습니다. 지도에서 별을 누르면 여기에 모입니다.'}</p>`}</div>
        <div class="mt-btns"><a class="mt-btn" href="#/mine">찜 목록으로</a><a class="mt-btn" href="#/m">지도에서 더 찾기</a><button type="button" class="mt-btn" data-del>이 여행 지우기</button></div>
      </div></div>`;
    wire(my, t, days);
    if (t.ids.length) fill(my, t, days, F);
  };

  function wire(my, t, days) {
    root.querySelectorAll('[data-sel]').forEach(b => { b.onclick = () => { sel = b.dataset.sel; edit = adding = false; try { history.replaceState(history.state, '', '#/trips/' + sel); } catch { /* */ } draw(); }; });
    root.querySelector('[data-edit]')?.addEventListener('click', () => { edit = !edit; adding = false; draw(); });
    root.querySelector('[data-new]')?.addEventListener('click', () => { adding = !adding; edit = false; draw(); });
    root.querySelectorAll('[data-cancel]').forEach(b => { b.onclick = () => { edit = adding = false; draw(); }; });
    root.querySelectorAll('form[data-form]').forEach(f => { f.onsubmit = e => {
      e.preventDefault(); const v = readForm(f);
      if (f.dataset.form === 'edit' && t) TR.update(t.id, v); else { sel = TR.create(v.name, v.from, v.to).id; try { history.replaceState(history.state, '', '#/trips/' + sel); } catch { /* */ } }
      edit = adding = false; draw();
    }; });
    root.querySelectorAll('[data-rm]').forEach(b => { b.onclick = () => { TR.removeFrom(t.id, b.dataset.rm); draw(); }; });
    root.querySelectorAll('[data-add]').forEach(b => { b.onclick = () => { TR.addTo(t.id, b.dataset.add); draw(); }; });
    root.querySelectorAll('[data-al]').forEach(c => { c.onchange = () => { TR.setAlert(t.id, c.dataset.al, c.checked); c.closest('label').classList.toggle('on', c.checked); }; });
    root.querySelector('[data-del]')?.addEventListener('click', () => { if (confirm(`'${t.name}' 여행을 지울까요? 찜한 곳은 그대로 남습니다.`)) { TR.removeTrip(t.id); sel = null; edit = adding = false; try { history.replaceState(history.state, '', '#/trips'); } catch { /* */ } draw(); } });
  }

  async function fill(my, t, days, F) {
    const alive = () => my === run && document.body.contains(root);
    const ps = await Promise.all(t.ids.map(id => resolve(id, F.find(f => f.id === id)).catch(() => null)));
    if (!alive()) return;
    const G = {};   // G[id][date] = cell
    const row = id => root.querySelector(`tr[data-p="${CSS.escape(id)}"]`);
    for (const p of ps) {
      if (!p) continue; const tr = row(p.id); if (!tr) continue;
      const a = tr.querySelector('th a'), sm = tr.querySelector('th small');
      a.textContent = p.n || a.textContent; a.title = p.n || '';
      if (p.zid) zoneName(p.zid).then(zn => { if (alive() && zn) sm.textContent = [zn, p.d].filter(Boolean).join(' · '); });
      else if (p.plain) sm.textContent = p.lat == null ? '위치 정보 없음' : '날씨만 봅니다';
    }
    if (!days.length) return;
    await Promise.all(ps.filter(Boolean).map(async p => {
      G[p.id] = {};
      for (const d of days) {
        let j = null; try { j = await W.judgePlace(p, d, p.zid); } catch { /* 판정 없음 */ }
        if (!alive()) return;
        const c = cell(j); G[p.id][d] = c;
        const td = row(p.id)?.querySelector(`td[data-c="${d}"]`); if (td) td.innerHTML = c.html;
        if (c.clim) { const th = root.querySelector(`thead th[data-d="${d}"] em`); if (th && !/평년/.test(th.textContent)) th.textContent += ' · 평년'; }
      }
    }));
    if (!alive()) return;
    // 날짜별 안내: 주의·불가인 날마다 한 줄 + 같은 지역 대안 1곳
    const box = root.querySelector('[data-note]'); if (!box) return;
    const skip = new Set(t.ids), items = [];
    for (const d of days) {
      const bad = ps.filter(p => p && G[p.id]?.[d]?.r >= 2).sort((a, b) => G[b.id][d].r - G[a.id][d].r);
      if (!bad.length) continue;
      const names = bad.slice(0, 3).map(p => `${esc(p.n)} <b class="mt-v k${G[p.id][d].r}">${['GO', 'GO', '주의', 'NO-GO'][G[p.id][d].r]}</b>`).join(', ') + (bad.length > 3 ? ` 외 ${bad.length - 3}곳` : '');
      const good = ps.filter(p => p && (G[p.id]?.[d]?.r === 0 || G[p.id]?.[d]?.indoor)).map(p => esc(p.n));
      let alt = null; const src = bad.find(p => p.zid);
      if (src) { try { alt = await altFor(src, d, G[src.id][d].r, skip); } catch { /* 대안 없이 */ } }
      if (!alive()) return;
      items.push(`<li><b>${esc(W.dateLabel(d))}</b> · ${names}입니다.${good.length ? ` 담은 곳 가운데 ${good.slice(0, 2).join(', ')}${good.length > 2 ? ' 등' : ''}은 이 날에도 다녀오기 좋습니다.` : ''}
        ${alt ? `<br><span class="sm">이 날은 가까운 다음 장소가 더 좋습니다.</span> <a href="#/w/${encodeURIComponent(alt.p.id)}">${esc(alt.p.n)}</a> ${alt.v === '실내' ? '<span class="mt-g">실내</span>' : `<b class="mt-v k${RANK[alt.v]}">${GW[alt.v] || alt.v}</b>`}` : (src ? '<br><span class="sm">가까운 곳에서 이 날 더 좋은 장소를 찾지 못했습니다.</span>' : '')}</li>`);
    }
    const far = days.some(d => diff(d, ymd(new Date())) > 15);
    box.innerHTML = `<h3 style="margin:0">날짜별 안내</h3>${items.length ? `<ul>${items.join('')}</ul>` : '<p class="sm">여행 기간에 주의나 불가인 날이 없습니다.</p>'}
      ${far ? '<p class="sm">16일 넘게 남은 날은 지난 5년 기록으로 본 평년 판정입니다. 16일 전부터 예보로 바뀝니다.</p>' : ''}`;
  }

  draw();
}

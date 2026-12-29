// 알림 창·알림 설정(12-13)
// - 오른쪽 위 종(모든 화면에 고정) → 오른쪽에서 덮는 알림 창: 받은 알림 · 걸어 둔 곳(지금 7일 판정 줄) · 주말 브리핑
// - 장소의 종 단추 → 알림 설정 창: 받을 판정(여러 개) · 기간(예보 7일 / 달력) · 요일 · 받는 방식
// - 받는 시간·주말 브리핑은 사람마다 하나(알림 창에서)
import { me, myAlerts, enablePush, pushState, isIOS, standalone } from './account.js?v=20261229104100';
import { skillOf } from '../engine/skill.js?v=20261229104100';
import { getTrip } from '../engine/climate.js?v=20261229104100';
import { placeById } from '../places.js?v=20261229104100';
import { activityById } from '../activities/index.js?v=20261229104100';

const T = s => (window.__tr || (x => x))(s);
const ico = n => `<i class="ph ph-${n}" aria-hidden="true"></i>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LV = ['GO', 'GO', '주의', 'NO-GO'];
// 화면의 단계는 셋(GO·주의·NO-GO, 12-23 대표). 저장된 0·1은 둘 다 GO
const G3 = [['GO', [0, 1], 'g'], ['주의', [2], 'h'], ['NO-GO', [3], 'x']], gOf = l => (l == null ? '' : l < 2 ? 'g' : l === 2 ? 'h' : 'x');
const vw = l => `<b class="v3 ${gOf(l)}"${l === 2 ? '' : ' data-noi18n'}>${T(LV[l])}</b>`;
// 전에 보낸 알림 글의 옛말('비행 가능 · 적기', '점프 주의')을 지금 말로 보여 줌
const OLD_W = '(?:촬영|입수|비행|점프|서핑|산행|출조|캠핑|노을|방문|체험|관람|이동) ?';
const nowWords = t => String(t || '').replace(new RegExp(`${OLD_W}가능(?: · 적기)?`, 'g'), 'GO').replace(new RegExp(`${OLD_W}주의`, 'g'), '주의').replace(new RegExp(`${OLD_W}불가`, 'g'), 'NO-GO').replace(/어제 (?:적합|가능)/g, '어제 GO').replace(/어제 비권장/g, '어제 NO-GO').replace(/ \(어제 GO\)/g, (m, i, all) => (/GO$/.test(all.slice(0, i)) && !/NO-GO$/.test(all.slice(0, i)) ? '' : m)).replace(/은 (GO|주의|NO-GO)\(으\)로 바뀜/g, ' $1로 바뀌었습니다').replace(/(\d+)곳 갈 만해요/g, '$1곳이 GO입니다').replace(/갈 만한 날이 없어요/g, 'GO인 날이 없습니다');
const noteHtml = t => esc(nowWords(t)).replace(/NO-GO|(?<![A-Za-z-])GO(?![A-Za-z])|주의/g, m => `<b class="v3 ${m === 'GO' ? 'g' : m === 'NO-GO' ? 'x' : 'h'}">${m}</b>`);
/* 알림함 카드(12-25 대표 확정, 시안 '알림과 가게 카드 꾸미기'): 장소 사진 위에 날짜 · 바뀐 판정 · 이유. 글은 다섯 언어로 저장돼 있어 판정 말만 찾아 크게 */
const TK = /NO-GO|(?<![A-Za-z-])GO(?![A-Za-z])|주의|Caution|注意|Precaución/g, tkc = m => (m === 'GO' ? 'g' : m === 'NO-GO' ? 'x' : 'h');
/* 한 토막을 [날짜, 판정들, 덧글]로: '28일(월) 주의에서 GO로 바뀌었습니다' → 28일(월) | 주의 → GO. 문장째 쓰면 글자 크기가 섞여 읽기 어려움(12-25 대표 '가독성이 좀 떨어지는 것 같은데') */
const cut3 = s => {
  const par = s.match(/^(.*\S) (\([^()]*\))$/), ok = par && par[1].match(TK) && par[2].match(TK), m = ok ? par[1] : s, w = m.match(TK); if (!w) return null; const i = m.search(TK), j = m.lastIndexOf(w[w.length - 1]) + w[w.length - 1].length, mid = w.length > 1 ? m.slice(i + w[0].length, m.lastIndexOf(w[w.length - 1])) : '';
  return { d: m.slice(0, i).replace(/\s*(?:is now|pasa a|变为|由|は|:\s*de|:)\s*$/, '').trim(), w: w.length > 1 ? [w[0], w[w.length - 1]] : w, mv: w.length > 1 && !/^\s*·\s*$/.test(mid), x: [(m.slice(j).match(/ · .*$/) || [''])[0].slice(3), ok ? par[2] : ''].filter(Boolean).join(' ') };
};
const v3 = m => `<b class="v3 ${tkc(m)}">${m}</b>`, vrow = o => `<span class="vv">${o.w.map(v3).join(o.mv ? '<i class="ph ph-arrow-right" aria-hidden="true"></i>' : '<i>·</i>')}${o.x ? `<small>${esc(o.x)}</small>` : ''}</span>`;
const cardOf = n => {
  const [tx, why = ''] = nowWords(n.body).split(' ¶ '), P = []; for (const s of tx.split(' · ')) { if (P.length && !s.match(TK)) P[P.length - 1] += ` · ${s}`; else P.push(s); }
  const L = P.map(cut3); if (!L.length || L.some(o => !o)) return ''; const [m, ...R] = L;
  return `<span class="dd" data-noi18n>${esc(m.d)}</span><span class="mv" data-noi18n>${vrow(m)}</span>${why ? `<span class="wy">${esc(T(why))}</span>` : ''}${R.length ? `<span class="ot" data-noi18n>${R.slice(0, 3).map(o => `<span>${esc(o.d)}</span>${vrow(o)}`).join('')}${R.length > 3 ? `<span>+${R.length - 3}</span>` : ''}</span>` : ''}`;
};
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const toast = (msg, ms = 2600) => { const t = document.createElement('div'); t.className = 'share-toast'; t.textContent = T(msg); document.body.appendChild(t); setTimeout(() => t.remove(), ms); };
const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Seoul'; } catch { return 'Asia/Seoul'; } };
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const md = s => { const d = new Date(`${s}T00:00`); return `${d.getMonth() + 1}/${d.getDate()}`; };
const keyDate = k => { const [y, m, d] = String(k).split('-').map(Number); return new Date(y, m - 1, d); };
const lvOf = a => (a.lv ? String(a.lv).split(',').map(Number) : (+a.lvl === 0 ? [0] : [0, 1]));
const isW = id => /^w[0-9a-f]{8}$/.test(id), WN = new Map();
const nameOf = id => (n => n && (window.__tr?.(n, false) || n))(placeById(id)?.name) || WN.get(id) || (isW(id) ? '…' : id);
// 다른 기기에서 건 새 장소는 이름을 받아 와서 채움
const fillNames = box => box.querySelectorAll('[data-nm]').forEach(async e => { const id = e.dataset.nm; if (e.textContent !== '…') return; try { const [N, M] = await Promise.all([import('./nh.js?v=20261229104100'), import('./map.js?v=20261229104100')]), p = await N.placeOf(id); if (p) { const n = M.worldToOld(p, '', '').place.name; WN.set(id, n); e.textContent = n; } } catch { /* 그대로 */ } });
const hrefOf = a => (isW(a.place) ? `#/w/${a.place}` : `#/detail/${encodeURIComponent(a.place)}/${a.act}`);
const actShort = id => activityById(id)?.short || id;
const hh = h => `${String(h).padStart(2, '0')}시`;
// 창이 열린 동안 뒤 화면 고정(12-13 "모바일에서 알림 설정이 제멋대로 움직인다"): 아이폰은 뒤 화면이 끌리면 고정된 창까지 같이 출렁인다
let locks = 0, lockY = 0;
const lockScroll = () => { if (locks++) return; lockY = scrollY; const b = document.body.style; b.position = 'fixed'; b.top = `-${lockY}px`; b.left = b.right = '0'; b.width = '100%'; document.documentElement.classList.add('al-lock'); };
const unlockScroll = () => { if (!locks || --locks) return; const b = document.body.style; b.position = b.top = b.left = b.right = b.width = ''; document.documentElement.classList.remove('al-lock'); scrollTo(0, lockY); };
const datesOf = a => (a.dates ? String(a.dates).split(',') : []);
const addDays = (s, n) => { const d = new Date(`${s}T00:00`); d.setDate(d.getDate() + n); return ymd(d); };
const tripDays = t => { if (!t?.from) return []; const out = []; for (let d = t.from; d <= (t.to || t.from) && out.length < 30; d = addDays(d, 1)) out.push(d); return out; };
const nth = (t, d) => { const L = tripDays(t); const i = L.indexOf(d); return i < 0 ? '' : T(`${i + 1}일차`); };

// 판정 7일(같은 엔진). 장소·종목마다 한 번만 받아 둔다
const JC = new Map();
const judge7 = (pid, aid) => { const k = `${pid}|${aid}`; if (!JC.has(k)) JC.set(k, (window.__gonogoJudge ? window.__gonogoJudge(pid, aid, undefined, 7) : Promise.resolve(null)).catch(() => null)); return JC.get(k); };
const cell = (d, on = true) => `<span class="al-c" data-l="${d ? gOf(d.level) : ''}"${on ? '' : ' data-off'} title="${d ? `${keyDate(d.key).getMonth() + 1}/${keyDate(d.key).getDate()} ${d.level == null ? T(d.off || '') : T(LV[d.level])}` : ''}"><small>${d ? `${keyDate(d.key).getDate()}` : ''}</small><i></i></span>`;

// 걸어 둔 기준 한 줄 요약
export function summary(a, trip = null) {
  const lv = ['all', 'chg'].includes(a.mode) || (a.mode === 'run' && lvOf(a).join() === '0,1') ? '' : G3.filter(g => g[1].some(l => lvOf(a).includes(l))).map(g => T(g[0])).join('·');
  const ds = datesOf(a);
  const dl = d => (trip && nth(trip, d)) || md(d);
  const per = ds.length ? (ds.length > 3 ? `${ds.slice(0, 3).map(dl).join(', ')} ${T(`외 ${ds.length - 3}일`)}` : ds.map(dl).join(', ')) : a.d_from ? `${md(a.d_from)}~${md(a.d_to)}` : T(`앞으로 ${a.ahead || 7}일`);
  return [per, lv, a.days === 'weekend' ? T('주말만') : '', a.mode === 'all' ? T('매일 그날 판정') : a.mode === 'daily' ? T('매일 아침') : a.mode === 'chg' ? T('판정이 바뀔 때마다') : lv ? T('바뀔 때만') : T('GO가 될 때'), +a.paused ? T('멈춤') : ''].filter(Boolean).join(' · ');
}

// ---------- 오른쪽 위 종 ----------
let unread = 0;
export function paintBell() {
  document.querySelectorAll('.bell-btn').forEach(b => {
    b.classList.toggle('has', unread > 0);
    b.querySelector('em').textContent = unread > 9 ? '9+' : unread ? String(unread) : '';
    b.setAttribute('aria-label', unread ? `${T('알림')} ${unread}` : T('알림'));
  });
}
export async function refreshBell() {
  const m = await me();
  if (!m.user) { unread = 0; paintBell(); return; }
  const j = await myAlerts(true); unread = j.unread || 0; paintBell();
}
// 12-23 대표 '알림만 따로 놀고 깜빡임': 종이 body에 따로 떠 있어 화면이 바뀔 때마다 나머지 셋과 따로 움직였음 → 언어·화면 모드·내 정보와 같은 묶음(bellBtn, app.js) 안에 같이 그림
export const bellBtn = () => `<button type="button" class="icon-btn bell-btn${unread ? ' has' : ''}" data-bell aria-label="${T('알림')}" title="${T('알림')}">${ico('bell')}<em aria-hidden="true">${unread > 9 ? '9+' : unread || ''}</em></button>`;
let mounted = false;
export function mountBell() {
  document.body.classList.remove('no-bell');
  if (mounted) return; mounted = true;
  document.addEventListener('click', e => { if (e.target.closest('[data-bell]')) openPanel(); });
  refreshBell();
  addEventListener('gonogo:alerts', refreshBell);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshBell(); });
}

// ---------- 알림 창 ----------
let panelTab = 'inbox';
export async function openPanel(tab) {
  const m = await me();
  if (!m.user) { window.__openLogin?.('알림을 받고 받은 알림을 보려면 로그인해 주십시오.'); return; }
  if (tab) panelTab = tab;
  { const old = document.querySelector('.al-wrap'); if (old) { old.remove(); document.body.classList.remove('al-open'); unlockScroll(); } }
  const w = document.createElement('div'); w.className = 'al-wrap';
  w.innerHTML = `<div class="al-dim" data-alx></div><aside class="al-panel" role="dialog" aria-modal="true" aria-label="${T('알림')}">
    <header class="al-h"><h2>${T('알림')}</h2><button type="button" class="icon-btn" data-alx aria-label="${T('닫기')}">${ico('x')}</button></header>
    <div class="al-push"></div>
    <nav class="al-tabs" role="tablist"><button type="button" data-tab="inbox">${T('받은 알림')}</button><button type="button" data-tab="places">${T('걸어 둔 곳')}</button><button type="button" data-tab="brief">${T('주말 브리핑')}</button></nav>
    <div class="al-body"></div></aside>`;
  document.body.appendChild(w); document.body.classList.add('al-open'); lockScroll();
  requestAnimationFrame(() => w.classList.add('in'));
  const close = () => { w.classList.remove('in'); document.body.classList.remove('al-open'); unlockScroll(); setTimeout(() => w.remove(), 260); removeEventListener('keydown', onKey); if (/^#\/alerts/.test(location.hash)) history.replaceState(null, '', '#/m'); };
  const onKey = e => { if (e.key === 'Escape' && !document.querySelector('.al-pop')) close(); };
  addEventListener('keydown', onKey);
  w.querySelectorAll('[data-alx]').forEach(x => x.onclick = close);
  w.addEventListener('click', e => { const a = e.target.closest('a[href^="#/"]'); if (a) close(); });
  w.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { panelTab = b.dataset.tab; paintTab(w); });
  paintPushLine(w.querySelector('.al-push'));
  paintTab(w);
}
const again = () => { const w = document.querySelector('.al-wrap'); if (w) paintTab(w); };
addEventListener('gonogo:alerts', again);

async function paintPushLine(box) {
  const st = await pushState();
  if (st === 'on') { box.hidden = true; return; }
  const ios = isIOS() && !standalone();
  box.hidden = false;
  box.innerHTML = `<p>${ico('bell-slash')}<span>${ios ? T('아이폰은 Safari 공유 단추 → "홈 화면에 추가"로 연 GONOGO에서만 폰 알림을 받을 수 있습니다. 그 전에도 받은 알림은 여기에 쌓입니다.') : st === 'denied' ? T('이 브라우저에서 GONOGO 알림이 막혀 있습니다. 브라우저 설정에서 허용하면 폰 알림이 옵니다.') : st === 'unsupported' ? T('이 브라우저는 폰 알림을 받을 수 없습니다. 받은 알림은 여기에 쌓입니다.') : T('이 기기의 알림이 꺼져 있습니다.')}</span>${st === 'off' && !ios ? `<button type="button" class="go" data-pon>${T('켜기')}</button>` : ''}</p>`;
  box.querySelector('[data-pon]')?.addEventListener('click', async e => { e.currentTarget.disabled = true; const r = await enablePush(); if (!r.ok) toast(r.why, 4200); paintPushLine(box); });
}

function paintTab(w) {
  w.querySelectorAll('[data-tab]').forEach(b => { const on = b.dataset.tab === panelTab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  const body = w.querySelector('.al-body');
  body.innerHTML = `<p class="al-empty">${T('불러오는 중…')}</p>`;
  ({ inbox: paintInbox, places: paintPlaces, brief: paintBrief })[panelTab](body);
}

const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? T('방금') : m < 60 ? T(`${m}분 전`) : m < 1440 ? T(`${Math.round(m / 60)}시간 전`) : T(`${Math.round(m / 1440)}일 전`); };
async function paintInbox(body) {
  const j = await fetch('/api/notes', { credentials: 'same-origin' }).then(r => (r.ok ? r.json() : { notes: [] })).catch(() => ({ notes: [] }));
  const L = j.notes || [];
  const day = t => { const d = new Date(t), n = new Date(), k = Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); return k < 1 ? T('오늘') : k < 2 ? T('어제') : `${d.getMonth() + 1}/${d.getDate()}`; };
  const go = u => (String(u || '').replace(/^https?:\/\/[^/]+\/?/, '') || '#/').replace(/^#\/detail\/(w[0-9a-f]{8})\/.*$/, '#/w/$1'); let last = '';
  body.innerHTML = L.length ? `<ul class="al-notes">${L.map(n => { const d = day(n.created), h = d !== last ? `<li class="d">${d}</li>` : ''; last = d; const wid = String(n.url || '').match(/w[0-9a-f]{8}/)?.[0] || '', cd = n.kind === 'alert' ? cardOf(n) : ''; if (cd) return `${h}<li class="cd${n.seen ? '' : ' new'}"><a href="${esc(go(n.url))}" data-ph="${wid}"><span class="t"><b data-noi18n>${esc(n.title)}</b><small>${ago(n.created)}</small></span>${cd}</a></li>`; return `${h}<li class="${n.seen ? '' : 'new'}"><a href="${esc(go(n.url))}"><span class="t"><b data-noi18n>${esc(n.title)}</b><small>${ago(n.created)}</small></span><span class="bd" data-noi18n>${n.kind === 'blog' ? esc(n.body) : noteHtml(n.body)}</span></a></li>`; }).join('')}</ul><p class="al-foot">${T('받은 알림은 30일 동안 모아 둡니다.')}</p>`
    : `<div class="al-empty"><p>${T('아직 받은 알림이 없습니다.')}</p><small>${T('장소의 종 단추로 알림을 걸면, 보낸 알림이 폰을 놓쳐도 여기에 쌓입니다.')}</small></div>`;
  { const A = [...body.querySelectorAll('[data-ph]')].filter(a => a.dataset.ph); if (A.length) import('./nh.js?v=20261229104100').then(async N => { for (const a of A) { const p = await N.photoOf(a.dataset.ph).catch(() => null); if (!p || !a.isConnected) continue; const im = new Image(); im.alt = ''; if (p.at) im.style.objectPosition = p.at; im.onload = () => a.prepend(im); im.src = p.u; } }).catch(() => {}); }
  if (L.some(n => !n.seen)) { fetch('/api/notes', { method: 'POST', credentials: 'same-origin' }).catch(() => {}); unread = 0; paintBell(); }
}

async function paintPlaces(body) {
  const { alerts = [], max = 20, prefs = {} } = await myAlerts(true);
  const trip = getTrip(), tEnd = trip ? (trip.to || trip.from) : '';
  const inTrip = a => trip && a.d_from && a.d_from >= trip.from && a.d_to <= tEnd;
  alerts.sort((x, y) => (inTrip(y) ? 1 : 0) - (inTrip(x) ? 1 : 0));   // 여행 묶음을 위로
  const nTrip = alerts.filter(inTrip).length;
  const row = a => `<li data-aid="${a.id}"><div class="al-r1"><a href="${hrefOf(a)}" data-noi18n data-nm="${esc(a.place)}">${esc(nameOf(a.place))}</a><small>${esc(T(actShort(a.act)))}</small><button type="button" class="linkish" data-edit="${a.id}">${T('바꾸기')}</button></div>
      <p class="al-sum">${summary(a, inTrip(a) ? trip : null)}</p><div class="al-strip7" data-strip="${a.id}">${'<span class="al-c" data-l=""><small></small><i></i></span>'.repeat(7)}</div></li>`;
  const SHOW = 5;
  body.innerHTML = alerts.length
    ? `<p class="al-sub">${T(`걸어 둔 곳 ${alerts.length}/${max}`)} · ${T(`베타 기간에는 ${max}곳까지 무료입니다.`)}</p>
       <p class="al-legend">${G3.map(g => `<span><i class="k3 ${g[2]}"></i>${T(g[0])}</span>`).join('')}</p>
       ${nTrip ? `<h3 class="al-gh">${T('여행')} ${md(trip.from)}~${md(tEnd)}</h3><ul class="al-list">${alerts.slice(0, nTrip).map(row).join('')}</ul>${alerts.length > nTrip ? `<h3 class="al-gh">${T('그 밖에')}</h3>` : ''}` : ''}
       <ul class="al-list">${alerts.slice(nTrip, Math.max(SHOW, nTrip)).map(row).join('')}</ul>
       ${alerts.length > Math.max(SHOW, nTrip) ? `<button type="button" class="al-more" data-more>${T(`${alerts.length - Math.max(SHOW, nTrip)}곳 더 보기`)}</button><ul class="al-list" hidden data-rest>${alerts.slice(Math.max(SHOW, nTrip)).map(row).join('')}</ul>` : ''}`
    : `<div class="al-empty"><p>${T('아직 걸어 둔 곳이 없습니다.')}</p><small>${T('장소 카드나 상세 화면의 종 단추를 누르면 여기에 모입니다.')}</small></div>`;
  body.insertAdjacentHTML('beforeend', `<section class="al-set"><h3>${T('받는 시간')}</h3><label class="al-sel">${ico('clock')}<select data-hour>${[...Array(24)].map((_, h) => `<option value="${h}"${h === +prefs.hour ? ' selected' : ''}>${T(hh(h))}</option>`).join('')}</select></label>
    <small>${T('매일 이 시간쯤 한 번 판정해서 보냅니다. 걸어 둔 곳 모두 같은 시간입니다.')} (${esc(prefs.tz || tz())})</small></section>`);
  fillNames(body);
  body.querySelector('[data-more]')?.addEventListener('click', e => { body.querySelector('[data-rest]').hidden = false; e.currentTarget.remove(); });
  body.querySelector('[data-hour]').onchange = e => savePrefs({ hour: +e.target.value });
  body.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => { const a = alerts.find(x => String(x.id) === b.dataset.edit); if (a) openSheet(placeById(a.place) || { id: a.place, name: nameOf(a.place), acts: [a.act] }, a.act, a); });
  for (const a of alerts) judge7(a.place, a.act).then(r => {
    const el = body.querySelector(`[data-strip="${a.id}"]`); if (!el) return;
    if (!r?.days?.length) { el.innerHTML = `<small class="al-na">${T(r?.none ? '지금은 판정이 없습니다' : '판정을 불러오지 못했습니다')}</small>`; return; }
    const lv = lvOf(a), t0 = keyDate(r.days[0].key);
    const ds = new Set(datesOf(a));
    const inWin = d => { const k = keyDate(d.key); if (ds.size) return ds.has(ymd(k)); if (a.d_from) return k >= new Date(`${a.d_from}T00:00`) && k <= new Date(`${a.d_to}T00:00`); return (k - t0) / 864e5 < (a.ahead || 7); };
    el.innerHTML = r.days.slice(0, 7).map(d => cell(d, inWin(d) && (['all', 'chg'].includes(a.mode) || lv.includes(d.level)) && (a.days !== 'weekend' || [0, 6].includes(keyDate(d.key).getDay())))).join('');
  });
}

async function savePrefs(p) {
  const r = await fetch('/api/alerts', { method: 'PUT', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...p, tz: tz() }) });
  if (r.ok) { myAlerts(true); toast('저장했습니다'); } else toast('저장하지 못했습니다');
}

async function paintBrief(body) {
  const { alerts = [], prefs = {} } = await myAlerts();
  const on = !!+prefs.brief;
  body.innerHTML = `<section class="al-set al-bset"><label class="al-sw"><input type="checkbox" data-bon${on ? ' checked' : ''}><span>${T('주말 브리핑 받기')}</span></label>
      <div class="al-bwhen"${on ? '' : ' hidden'}><label class="al-sel">${ico('calendar-blank')}<select data-bdow>${WD.map((w, i) => `<option value="${i}"${i === +prefs.brief_dow ? ' selected' : ''}>${T(`${w}요일`)}</option>`).join('')}</select></label><label class="al-sel">${ico('clock')}<select data-bhour>${[...Array(24)].map((_, h) => `<option value="${h}"${h === +prefs.brief_hour ? ' selected' : ''}>${T(hh(h))}</option>`).join('')}</select></label></div>
      <small>${T('일주일에 한 번, 걸어 둔 곳 전부의 이번 주 토·일 판정을 알림 하나로 보냅니다. 누르면 이 화면이 열립니다.')}</small></section>
    <h3 class="al-bh">${T('이번 주말')}</h3>
    ${alerts.length ? `<table class="al-btab"><thead><tr><th></th><th>${T('토')}</th><th>${T('일')}</th></tr></thead><tbody>${alerts.map(a => `<tr data-b="${a.id}"><th><a href="${hrefOf(a)}" data-noi18n data-nm="${esc(a.place)}">${esc(nameOf(a.place))}</a><small>${esc(T(actShort(a.act)))}</small></th><td>…</td><td>…</td></tr>`).join('')}</tbody></table>` : `<div class="al-empty"><small>${T('걸어 둔 곳이 생기면 여기에 토·일 판정이 나옵니다.')}</small></div>`}`;
  fillNames(body); const bon = body.querySelector('[data-bon]');
  bon.onchange = () => { body.querySelector('.al-bwhen').hidden = !bon.checked; savePrefs({ brief: bon.checked }); };
  body.querySelector('[data-bdow]').onchange = e => savePrefs({ brief_dow: +e.target.value });
  body.querySelector('[data-bhour]').onchange = e => savePrefs({ brief_hour: +e.target.value });
  const now = new Date(), dw = now.getDay();
  const sat = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (dw === 0 ? -1 : 6 - dw)), sun = new Date(sat.getFullYear(), sat.getMonth(), sat.getDate() + 1);
  const sameDay = (k, d) => { const x = keyDate(k); return x.getFullYear() === d.getFullYear() && x.getMonth() === d.getMonth() && x.getDate() === d.getDate(); };
  for (const a of alerts) judge7(a.place, a.act).then(r => {
    const tr = body.querySelector(`[data-b="${a.id}"]`); if (!tr) return;
    const td = tr.querySelectorAll('td');
    [sat, sun].forEach((d, i) => {
      const x = r?.days?.find(y => sameDay(y.key, d));
      const past = d < new Date(now.getFullYear(), now.getMonth(), now.getDate());
      td[i].innerHTML = x && x.level != null ? vw(x.level) : x?.off ? `<small class="al-na">${T(x.off)}</small>` : `<small class="al-na">${T(past ? '지남' : r?.none ? '판정 없음' : '아직 예보 전')}</small>`;
    });
  });
}

// ---------- 알림 받기 창(장소의 종 단추) ----------
// 12-23 대표 "직관적이지가 않네, 어떻게 알람을 보낸다는 건지 이해가 안 되는데" → 처음부터 다시: 받게 될 알림을 그대로 보여 주고, 묻는 것은 '언제 가시나요'와 '언제 알려 드릴까요' 둘만.
// a: 이미 걸어 둔 알림(바꾸기) 또는 없음(새로 걸기). pre: 로그인하고 돌아왔을 때 아까 고른 것 { from, to, kind }
// 날짜를 고르면 kind = chg(바뀔 때마다) · go(GO가 될 때) · all(매일 아침). 안 고르면 앞으로 7일 가운데 GO인 날이 생길 때
const WHEN = { chg: ['판정이 바뀔 때마다', '좋아져도 나빠져도 알려 드립니다'], go: ['GO가 될 때만', '갈 수 있게 되면 알려 드리고, 그 뒤 나빠지면 한 번 더 알려 드립니다'], all: ['매일 아침', '그날 판정을 하루 한 번 보내 드립니다'] };
const kindOf = a => (a.mode === 'chg' || a.mode === 'all' ? a.mode : 'go');
export async function openSheet(p, act, a = null, pre = null) {
  const m = await me(), my = m.user ? await myAlerts() : {}, list = my.alerts || [], hour = my.prefs?.hour ?? 7;
  if (!a && m.user) { a = list.find(x => x.place === String(p.id) && x.act === act) || list.find(x => x.place === String(p.id)) || null; if (a) act = a.act; }
  const trip = getTrip(), today = ymd(new Date()), ds = a ? datesOf(a) : [], tripOn = trip?.from && (trip.to || trip.from) >= today;
  const acts = (p.acts || [act]).filter(x => activityById(x));
  const st = { act: acts.length && !acts.includes(act) ? acts[0] : act, any: !!a && !a.d_from, from: pre?.from || ds[0] || a?.d_from || (!a && tripOn ? (trip.from < today ? today : trip.from) : ''), to: pre?.to || ds[ds.length - 1] || a?.d_to || (!a && tripOn ? trip.to || trip.from : ''), kind: pre?.kind || (a ? kindOf(a) : 'chg'), off: 0 };
  if (pre?.any) st.any = true; if (st.to && st.to < today) st.from = st.to = '';
  document.querySelector('.al-new')?.remove();
  const th = document.documentElement.dataset.theme, dk = th ? th === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches, w = document.createElement('div'); w.className = `nhov nh al-new${dk ? ' dk' : ''}`;
  const name = (window.__tr?.(p.name || '', false) || p.name || nameOf(p.id) || '').replace(/\s*\(.*?\)/g, '');
  w.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${T('알림 받기')}"><div class="hd"><h2>${T('판정이 바뀌면 알려 드립니다')}</h2><button type="button" data-x aria-label="${T('닫기')}">${ico('x')}</button></div>
    <p class="sub sm aln-c">${T('이런 알림이 폰으로 옵니다')}</p><div class="aln-demo" aria-hidden="true"><img src="/img/brand/icon-192.png" alt=""><span><b data-noi18n>${esc(name)}</b><span data-demo></span></span><small>GONOGO</small></div>${m.user ? '' : `<p class="sub sm aln-c">${T('구글 로그인 한 번이면 받을 수 있습니다')}</p>`}
    ${acts.length > 1 ? `<h3>${T('무엇을 하러 가시나요')}</h3><div class="aln-ch">${acts.map(x => `<button type="button" data-act="${x}">${esc(T(actShort(x)))}</button>`).join('')}</div>` : ''}
    <h3>${T('언제 가시나요')}</h3><div class="seg"><button type="button" data-any="">${T('날짜 고르기')}</button><button type="button" data-any="1">${T('아직 안 정했습니다')}</button></div>
    <div data-cal></div><p class="sub sm" data-wn></p>
    <div data-kind><h3>${T('언제 알려 드릴까요')}</h3><div class="aln-k">${Object.entries(WHEN).map(([k, v]) => `<button type="button" data-k="${k}" role="radio"><i></i><span><b>${T(v[0])}</b><small>${T(v[1])}</small></span></button>`).join('')}</div></div>
    <p class="sub sm">${T(`매일 ${hour}시에 새 예보로 다시 계산해서 보냅니다`)}. ${T('시간은 종 모양 단추를 눌러 바꿉니다')}</p>
    <div class="aln-f">${a ? `<button type="button" class="bt l" data-off>${T('알림 끄기')}</button>` : ''}<button type="button" class="bt" data-save></button></div></div>`;
  document.body.appendChild(w); lockScroll();
  const $ = q => w.querySelector(q), $$ = q => [...w.querySelectorAll(q)]; let days7 = null, half = false;
  const close = () => { if (!w.isConnected) return; w.remove(); }, onKey = e => { if (e.key === 'Escape') close(); };
  const mo = new MutationObserver(() => { if (!w.isConnected) { mo.disconnect(); unlockScroll(); removeEventListener('keydown', onKey); } }); mo.observe(document.body, { childList: true }); addEventListener('keydown', onKey);
  const lvOn = d => days7?.find(x => ymd(keyDate(x.key)) === d);
  const cal = () => { const n = new Date(); n.setDate(1); n.setMonth(n.getMonth() + st.off); const y = n.getFullYear(), mm = n.getMonth(), cnt = new Date(y, mm + 1, 0).getDate(), p2 = v => String(v).padStart(2, '0');
    return `<div class="cn"><button type="button" data-o="-1" ${st.off ? '' : 'disabled'} aria-label="${T('앞 달')}">${ico('caret-left')}</button><button type="button" data-o="1" ${st.off > 10 ? 'disabled' : ''} aria-label="${T('다음 달')}">${ico('caret-right')}</button></div><p class="aln-m">${T(`${y}년 ${mm + 1}월`)}</p><div class="cal">${WD.map(x => `<small>${T(x)}</small>`).join('')}${'<i></i>'.repeat(n.getDay())}${Array.from({ length: cnt }, (_, i) => { const d = `${y}-${p2(mm + 1)}-${p2(i + 1)}`, x = lvOn(d);
      return `<button type="button" data-d="${d}" ${d < today ? 'disabled' : ''} class="${d === st.from || d === st.to ? 'on' : st.from && d > st.from && d < st.to ? 'in' : ''}" data-noi18n>${i + 1}${x && x.level != null ? `<u class="${gOf(x.level)}"></u>` : ''}</button>`; }).join('')}</div>`; };
  const long = d => { const x = new Date(`${d}T00:00`); return T(`${x.getMonth() + 1}월 ${x.getDate()}일`); };
  const demo = () => { const d = st.any || !st.from ? addDays(today, 2) : st.from, x = new Date(`${d}T00:00`), dn = `${T(`${x.getMonth() + 1}월 ${x.getDate()}일`)}`, k = st.any ? 'go' : st.kind;
    $('[data-demo]').innerHTML = k === 'chg' ? T(`${dn} 판정이 주의에서 GO로 바뀌었습니다`) : k === 'go' ? T(`${dn} 판정이 GO입니다`) : T(`${dn} 판정은 GO입니다`); };
  const paint = () => {
    $$('[data-act]').forEach(b => b.classList.toggle('on', b.dataset.act === st.act)); $$('[data-any]').forEach(b => b.classList.toggle('on', !!b.dataset.any === st.any));
    $('[data-cal]').innerHTML = st.any ? '' : cal(); $('[data-kind]').hidden = st.any; $$('[data-k]').forEach(b => { b.classList.toggle('on', b.dataset.k === st.kind); b.setAttribute('aria-checked', b.dataset.k === st.kind); });
    $('[data-wn]').textContent = st.any ? T('앞으로 7일 가운데 GO인 날이 새로 생기면 알려 드립니다') : !st.from ? T('하루면 한 번, 여러 날이면 가는 날과 오는 날을 차례로 누르세요') : st.from > addDays(today, 6) ? T('판정은 7일 앞까지 나옵니다. 그날이 7일 안으로 들어오면 첫 판정부터 보내 드립니다') : T('날짜 아래 색은 지금 판정입니다');
    const b = $('[data-save]'); b.disabled = !st.any && !st.from; b.textContent = b.disabled ? T('날짜를 골라 주세요') : !m.user ? T('로그인하고 알림 받기') : a ? T('저장') : st.any ? T('알림 받기') : st.to && st.to !== st.from ? T(`${long(st.from)}부터 ${long(st.to)}까지 알림 받기`) : T(`${long(st.from)} 알림 받기`); demo(); };
  const load = () => judge7(p.id, st.act).then(r => { days7 = r?.days || null; if (w.isConnected) paint(); });
  w.addEventListener('click', async e => {
    if (e.target === w || e.target.closest('[data-x]')) return close(); const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.act) { st.act = d.act; days7 = null; paint(); return load(); } if ('any' in d) { st.any = !!d.any; return paint(); } if (d.k) { st.kind = d.k; return paint(); } if (d.o) { st.off += +d.o; return paint(); }
    if (d.d) { if (half && d.d > st.from) { st.to = d.d; half = false; } else { st.from = st.to = d.d; half = true; } return paint(); }
    if ('off' in d) { await fetch(`/api/alerts?id=${a.id}`, { method: 'DELETE', credentials: 'same-origin' }); await myAlerts(true); dispatchEvent(new Event('gonogo:alerts')); toast('알림을 껐습니다'); return close(); }
    if (!('save' in d)) return;
    if (!m.user) { try { sessionStorage.setItem('ac:pendingAlert', JSON.stringify({ place: String(p.id), act: st.act, st: { from: st.from, to: st.to, kind: st.kind, any: st.any } })); } catch { /* */ } close(); return window.__openLogin?.('로그인하면 방금 고른 알림이 이어집니다.'); }
    b.disabled = true;
    try {
      let note = ''; if ((await pushState()) !== 'on') { const r = await enablePush(); if (!r.ok) note = r.why; }
      const per = st.any ? { ahead: 7, lv: [0, 1], mode: 'run' } : { dates: tripDays({ from: st.from, to: st.to || st.from }).filter(x => x >= today), after_end: 'stop', ...(st.kind === 'go' ? { lv: [0, 1], mode: 'run' } : { lv: [0, 1, 2, 3], mode: st.kind }) };
      if (a && a.act !== st.act) await fetch(`/api/alerts?id=${a.id}`, { method: 'DELETE', credentials: 'same-origin' });
      const res = await fetch('/api/alerts', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ place: String(p.id), act: st.act, skill: skillOf(st.act), days: 'all', lang: window.__lang || 'ko', tz: tz(), ...per }) });
      const j = await res.json().catch(() => ({})); if (!res.ok) throw new Error(j.error || '알림을 걸지 못했습니다');
      await myAlerts(true); dispatchEvent(new Event('gonogo:alerts')); toast(note ? `${T('저장했습니다.')} ${T(note)}` : a ? '저장했습니다' : '알림을 켰습니다', note ? 5200 : 2600); close();
    } catch (err) { toast(err.message || '알림을 걸지 못했습니다', 3600); b.disabled = false; }
  });
  paint(); load();
}
// 12-22 피클 12: 번역 사전이 늦게 오면 종 단추 읽기 이름이 '알림'(한국어)으로 남던 것 → 사전이 오면 다시 칠함
addEventListener('i18n-ready', () => { try { paintBell(); } catch { /* 종 없으면 그냥 */ } });

/* ---------- 여행 통째로(12-27, js/ui/tp.js) ---------- */
export async function tripAlerts(ids) { const m = await me(); if (!m.user) return { user: false, n: 0 }; const L = ((await myAlerts()).alerts || []).filter(a => ids.includes(a.place)); return { user: true, n: L.length, kind: L[0]?.mode }; }
export async function tripAlertsOff(ids) { for (const a of ((await myAlerts(true)).alerts || []).filter(x => ids.includes(x.place))) await fetch(`/api/alerts?id=${a.id}`, { method: 'DELETE', credentials: 'same-origin' }).catch(() => {}); await myAlerts(true); dispatchEvent(new Event('gonogo:alerts')); }
export async function tripAlertsOn(L, kind) {
  let n = 0, why = '', note = ''; if ((await pushState()) !== 'on') { const r = await enablePush(); if (!r.ok) note = r.why; }
  for (const x of L) { const r = await fetch('/api/alerts', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ place: String(x.id), act: x.act, skill: skillOf(x.act), days: 'all', lang: window.__lang || 'ko', tz: tz(), dates: x.dates, after_end: 'stop', lv: [0, 1, 2, 3], mode: kind }) }).catch(() => null); if (r?.ok) n++; else why ||= (await r?.json().catch(() => ({})))?.error || '인터넷 연결을 확인해 주십시오'; }
  await myAlerts(true); dispatchEvent(new Event('gonogo:alerts')); return { n, why, note };
}

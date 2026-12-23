// 알림 창·알림 설정(12-13)
// - 오른쪽 위 종(모든 화면에 고정) → 오른쪽에서 덮는 알림 창: 받은 알림 · 걸어 둔 곳(지금 7일 판정 줄) · 주말 브리핑
// - 장소의 종 단추 → 알림 설정 창: 받을 판정(여러 개) · 기간(예보 7일 / 달력) · 요일 · 받는 방식
// - 받는 시간·주말 브리핑은 사람마다 하나(알림 창에서)
import { me, myAlerts, enablePush, pushState, isIOS, standalone } from './account.js?v=20261223194925';
import { skillOf } from '../engine/skill.js?v=20261223194925';
import { getTrip } from '../engine/climate.js?v=20261223194925';
import { placeById } from '../places.js?v=20261223194925';
import { activityById } from '../activities/index.js?v=20261223194925';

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
const fillNames = box => box.querySelectorAll('[data-nm]').forEach(async e => { const id = e.dataset.nm; if (e.textContent !== '…') return; try { const [N, M] = await Promise.all([import('./nh.js?v=20261223194925'), import('./map.js?v=20261223194925')]), p = await N.placeOf(id); if (p) { const n = M.worldToOld(p, '', '').place.name; WN.set(id, n); e.textContent = n; } } catch { /* 그대로 */ } });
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
  const lv = a.mode === 'all' ? '' : G3.filter(g => g[1].some(l => lvOf(a).includes(l))).map(g => T(g[0])).join('·');
  const ds = datesOf(a);
  const dl = d => (trip && nth(trip, d)) || md(d);
  const per = ds.length ? (ds.length > 3 ? `${ds.slice(0, 3).map(dl).join(', ')} ${T(`외 ${ds.length - 3}일`)}` : ds.map(dl).join(', ')) : a.d_from ? `${md(a.d_from)}~${md(a.d_to)}` : T(`앞으로 ${a.ahead || 7}일`);
  return [per, lv, a.days === 'weekend' ? T('주말만') : '', a.mode === 'all' ? T('매일 그날 판정') : a.mode === 'daily' ? T('매일 아침') : T('바뀔 때만'), +a.paused ? T('멈춤') : ''].filter(Boolean).join(' · ');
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
  const close = () => { w.classList.remove('in'); document.body.classList.remove('al-open'); unlockScroll(); setTimeout(() => w.remove(), 260); removeEventListener('keydown', onKey); if (/^#\/alerts/.test(location.hash)) history.replaceState(null, '', '#/map'); };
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
  body.innerHTML = L.length ? `<ul class="al-notes">${L.map(n => { const d = day(n.created), h = d !== last ? `<li class="d">${d}</li>` : ''; last = d; return `${h}<li class="${n.seen ? '' : 'new'}"><a href="${esc(go(n.url))}"><span class="t"><b data-noi18n>${esc(n.title)}</b><small>${ago(n.created)}</small></span><span class="bd" data-noi18n>${n.kind === 'blog' ? esc(n.body) : noteHtml(n.body)}</span></a></li>`; }).join('')}</ul><p class="al-foot">${T('받은 알림은 30일 동안 모아 둡니다.')}</p>`
    : `<div class="al-empty"><p>${T('아직 받은 알림이 없습니다.')}</p><small>${T('장소의 종 단추로 알림을 걸면, 보낸 알림이 폰을 놓쳐도 여기에 쌓입니다.')}</small></div>`;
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
    el.innerHTML = r.days.slice(0, 7).map(d => cell(d, inWin(d) && (a.mode === 'all' || lv.includes(d.level)) && (a.days !== 'weekend' || [0, 6].includes(keyDate(d.key).getDay())))).join('');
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

// 로그인 전에 종을 누르면(12-13 평가: 바로 로그인 창이 떠서 무엇을 받는지 모름) 받게 될 알림 예시부터 보여 준다
function previewBeforeLogin(p, act) {
  { const old = document.querySelector('.al-pop'); if (old) { old.remove(); unlockScroll(); } }
  const w = document.createElement('div'); w.className = 'login-pop al-pop';
  const name = p.name || nameOf(p.id), d = new Date(), d2 = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 2);
  w.innerHTML = `<div class="al-sheet al-pre" role="dialog" aria-modal="true" aria-label="${T('알림 미리 보기')}">
    <header><div><h3>${T('이런 알림이 옵니다')}</h3><small data-noi18n>${esc(name)}</small></div><button type="button" class="icon-btn" data-x aria-label="${T('닫기')}">${ico('x')}</button></header>
    <p class="al-lede">${T('받을 판정·기간·요일을 정해 두면 그날이 오기 전에 알려 드립니다.')}</p>
    <div class="al-demo"><span><b data-noi18n>${esc(name)}</b><span>${d2.getMonth() + 1}/${d2.getDate()} ${vw(0)}</span><small>GONOGO · ${T('오늘 아침 7시')}</small></span></div>
    <ul class="al-pre-l"><li>${T('GO처럼 받고 싶은 판정만 고릅니다')}</li><li>${T('앞으로 7일, 또는 여행 날짜만 고릅니다')}</li><li>${T('좋은 날이 이어지면 처음 한 번만 옵니다')}</li><li>${T('일주일에 한 번 주말 브리핑도 받을 수 있습니다')}</li></ul>
    <footer><button type="button" class="go" data-login>${T('로그인하고 알림 걸기')}</button></footer>
    <small class="al-pre-n">${T('구글 계정으로 1초면 됩니다. 메일 주소는 알림과 계정에만 씁니다.')}</small></div>`;
  document.body.appendChild(w); lockScroll();
  const close = () => { if (!w.isConnected) return; w.remove(); unlockScroll(); };
  w.addEventListener('click', e => { if (e.target === w) close(); });
  w.querySelector('[data-x]').onclick = close;
  w.querySelector('[data-login]').onclick = () => {
    try { sessionStorage.setItem('ac:pendingAlert', JSON.stringify({ place: String(p.id), act })); } catch { /* */ }
    close();
    window.__openLogin?.('로그인하면 이 장소 알림 설정이 바로 열립니다.');
  };
}

// ---------- 알림 설정 창(장소의 종 단추) ----------
// a: 이미 걸어 둔 알림(바꾸기) 또는 없음(새로 걸기)
export async function openSheet(p, act, a = null) {
  const m = await me();
  if (!m.user) { previewBeforeLogin(p, act); return; }
  if (!a) { const { alerts = [] } = await myAlerts(); a = alerts.find(x => x.place === String(p.id) && x.act === act) || alerts.find(x => x.place === String(p.id)) || null; if (a) act = a.act; }
  const { prefs = {} } = await myAlerts();
  const trip = getTrip(), today = ymd(new Date());
  const st = {
    lv: a ? lvOf(a) : [0, 1], dates: !!a?.d_from, ahead: a?.ahead || 7, sel: [...Array(a?.ahead || 7).keys()],   // sel: 앞으로 며칠 칸에서 고른 날(오늘=0)
    picks: a ? (datesOf(a).length ? datesOf(a) : a.d_from ? tripDays({ from: a.d_from, to: a.d_to }) : []) : [],
    cal: trip && (trip.to || trip.from) >= today ? 'trip' : 'cal',
    after: a?.after_end || 'stop', days: a?.days || 'all', mode: a?.mode || 'run', act,
  };
  { const old = document.querySelector('.al-pop'); if (old) { old.remove(); unlockScroll(); } }
  const w = document.createElement('div'); w.className = 'login-pop al-pop';
  const acts = (p.acts || [act]).filter(x => activityById(x));
  if (acts.length && !acts.includes(st.act)) st.act = acts[0];
  w.innerHTML = `<div class="al-sheet" role="dialog" aria-modal="true" aria-label="${T('알림 설정')}">
    <header><div><h3>${T(a ? '알림 바꾸기' : '알림 걸기')}</h3><small data-noi18n>${esc(p.name || nameOf(p.id))}</small></div><button type="button" class="icon-btn" data-x aria-label="${T('닫기')}">${ico('x')}</button></header>
    <p class="al-lede">${T(a ? '고른 판정이 되면 알려 드립니다. 누르면 기준을 바꾸거나 끕니다.' : '받을 판정·기간·요일을 정해 두면 그날이 오기 전에 알려 드립니다.')}</p>
    ${acts.length > 1 ? `<section><h4>${T('종목')}</h4><div class="seg" data-g="act">${acts.map(x => `<button type="button" data-v="${x}">${esc(T(actShort(x)))}</button>`).join('')}</div></section>` : ''}
    <section><h4>${T('알림 받을 판정')}</h4><div class="al-lvs">${G3.map((g, i) => `<button type="button" class="al-lvb" data-lv="${i}"><i class="k3 ${g[2]}"></i>${T(g[0])}</button>`).join('')}</div>
      <small data-lvnote></small></section>
    <section><h4>${T('기간')}</h4><div class="seg" data-g="per"><button type="button" data-v="ahead">${T('예보 7일')}</button><button type="button" data-v="dates">${T('달력')}</button></div>
      <div data-pa><div class="al-grid" data-pick></div><small data-anote></small></div>
      <div data-pd hidden>${trip && (trip.to || trip.from) >= today ? `<div class="seg sm" data-g="cal"><button type="button" data-v="trip">${T('여행 날짜')} ${md(trip.from)}~${md(trip.to || trip.from)}</button><button type="button" data-v="cal">${T('전체')}</button></div>` : ''}
        <div class="al-grid" data-grid></div><small data-dnote></small>
        <div class="al-after"><span>${T('날짜가 끝나면')}</span><div class="seg sm" data-g="after"><button type="button" data-v="stop">${T('멈춤')}</button><button type="button" data-v="keep">${T('계속 받기')}</button></div></div>
        <small>${T('판정은 7일 앞까지 나옵니다. 먼 날짜는 7일 안으로 들어오는 날부터 알려 드립니다.')}</small></div></section>
    <section><h4>${T('요일')}</h4><div class="seg" data-g="days"><button type="button" data-v="all">${T('매일')}</button><button type="button" data-v="weekend">${T('주말만')}</button></div></section>
    <section><h4>${T('받는 방식')}</h4><div class="seg" data-g="mode"><button type="button" data-v="run">${T('바뀔 때만')}</button><button type="button" data-v="daily">${T('매일 아침')}</button><button type="button" data-v="all">${T('매일 그날 판정')}</button></div><small data-mnote></small></section>
    <p class="al-hint">${ico('clock')}<span>${T(`받는 시간 ${hh(prefs.hour ?? 7)}`)} · ${T('알림 창에서 바꿀 수 있습니다')}</span></p>
    <footer>${a ? `<button type="button" class="al-off" data-off>${T('알림 풀기')}</button>` : ''}<button type="button" class="go" data-save>${T(a ? '저장' : '알림 걸기')}</button></footer></div>`;
  document.body.appendChild(w); lockScroll();
  const $ = s => w.querySelector(s);
  const close = () => { if (!w.isConnected) return; w.remove(); unlockScroll(); removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', onKey);
  w.addEventListener('click', e => { if (e.target === w) close(); });
  $('[data-x]').onclick = close;
  const seg = (g, v) => w.querySelectorAll(`[data-g="${g}"] button`).forEach(b => { const on = b.dataset.v === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  let days7 = null;
  // 앞으로 며칠(12-13): 날짜 고르기와 같은 칸. 누르면 하루씩 켜고 끔, 누른 채 끌면 한꺼번에.
  // 오늘부터 끊김 없이 고르면 '매일 앞으로 N일'(계속 봄), 떨어진 날을 고르면 그 날짜에만 알림
  const contig = () => st.sel.length && st.sel.every((v, i) => v === i);
  const paintPick = () => {
    const base = new Date();
    $('[data-pick]').innerHTML = [...Array(7)].map((_, i) => {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i), x = days7?.[i], on = st.sel.includes(i);
      return `<button type="button" class="al-gd${on ? ' on' : ''}" data-i="${i}" aria-pressed="${on}"><small>${i === 0 ? T('오늘') : T(WD[d.getDay()])}</small><b>${d.getDate()}</b><span class="al-c" data-l="${x ? gOf(x.level) : ''}"><i></i></span></button>`;
    }).join('');
    $('[data-anote]').textContent = !st.sel.length ? T('날짜를 누르거나, 누른 채 끌어서 여러 날을 고르십시오.') : contig() ? T(`오늘부터 ${st.sel.length}일 · 날짜가 지나도 매일 앞으로 ${st.sel.length}일을 계속 봅니다`) : T(`고른 ${st.sel.length}일에만 알려 드립니다`);
  };
  { const g = $('[data-pick]'); let drag = null;
    const apply = i => { const lo = Math.min(drag.start, i), hi = Math.max(drag.start, i), set = new Set(drag.base);
      for (let k = lo; k <= hi; k++) drag.on ? set.add(k) : set.delete(k);
      st.sel = [...set].sort((x, y) => x - y);
      g.querySelectorAll('[data-i]').forEach(b => { const on = st.sel.includes(+b.dataset.i); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); };
    g.addEventListener('pointerdown', e => { const c = e.target.closest('[data-i]'); if (!c) return; e.preventDefault(); g.setPointerCapture?.(e.pointerId);
      drag = { on: !st.sel.includes(+c.dataset.i), start: +c.dataset.i, base: [...st.sel] }; apply(+c.dataset.i); });
    g.addEventListener('pointermove', e => { if (!drag) return; const c = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-i]'); if (c && g.contains(c)) apply(+c.dataset.i); });
    const end = () => { if (drag) { drag = null; paintPick(); } };
    g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
    g.addEventListener('click', e => e.preventDefault());
  }
  const paint = () => {
    w.querySelectorAll('[data-lv]').forEach(b => { const on = G3[+b.dataset.lv][1].some(l => st.lv.includes(l)); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('[data-lvnote]').textContent = st.lv.includes(3) ? T('NO-GO도 고르면 거의 매일 알림이 갈 수 있습니다.') : T('여러 개 고를 수 있습니다. 고른 판정인 날만 알려 드립니다.');
    seg('act', st.act); seg('per', st.dates ? 'dates' : 'ahead'); seg('after', st.after); seg('days', st.days); seg('mode', st.mode);
    $('[data-pa]').hidden = st.dates; $('[data-pd]').hidden = !st.dates;
    seg('cal', st.cal); paintGrid();
    w.querySelector('.al-lvs').classList.toggle('dim', st.mode === 'all');
    if (st.mode === 'all') $('[data-lvnote]').textContent = T('"매일 그날 판정"은 판정 단계와 상관없이 보냅니다.');
    $('[data-mnote]').textContent = st.mode === 'all' ? T('고른 날의 판정을 좋든 나쁘든 매일 아침 보냅니다. 어제와 달라지면 같이 알려 드립니다.') : st.mode === 'run' ? T('좋은 날이 이어지면 처음 한 번만 알리고, 새로 좋아지거나 나빠질 때만 다시 알립니다.') : T('고른 판정인 날이 있으면 매일 아침 한 번 요약해서 보냅니다.');
    paintPick();
  };
  // 날짜 칸: 누르면 하루씩 켜고 끔, 누른 채 끌면 지나간 날을 한꺼번에(첫 칸이 꺼져 있었으면 켜기, 켜져 있었으면 끄기). 손가락·마우스 같음
  const gridDays = () => (st.cal === 'trip' ? tripDays(trip) : [...Array(28)].map((_, i) => addDays(today, i)));
  const paintGrid = () => {
    const L = gridDays(), g = $('[data-grid]');
    g.innerHTML = L.map((d, i) => { const dt = new Date(`${d}T00:00`), x = days7?.find(y => ymd(keyDate(y.key)) === d), on = st.picks.includes(d), past = d < today;
      return `<button type="button" class="al-gd${on ? ' on' : ''}" data-d="${d}" data-i="${i}" aria-pressed="${on}"${past ? ' disabled' : ''}><small>${st.cal === 'trip' ? T(`${i + 1}일차`) : i === 0 ? T('오늘') : T(WD[dt.getDay()])}</small><b>${st.cal === 'trip' || dt.getDate() === 1 || i === 0 ? `${dt.getMonth() + 1}/${dt.getDate()}` : dt.getDate()}</b><span class="al-c" data-l="${x ? gOf(x.level) : ''}"><i></i></span></button>`; }).join('');
    const n = st.picks.filter(d => d >= today).length, far = st.picks.filter(d => d > addDays(today, 6)).length;
    $('[data-dnote]').textContent = n ? `${T(`${n}일 골랐습니다`)}${far ? ` · ${T('7일보다 먼 날은 7일 안으로 들어오면 알려 드립니다.')}` : ''}` : T('날짜를 누르거나, 누른 채 끌어서 여러 날을 고르십시오.');
  };
  { const g = $('[data-grid]'); let drag = null;
    const apply = i => { const L = gridDays(), lo = Math.min(drag.start, i), hi = Math.max(drag.start, i), set = new Set(drag.base);
      L.slice(lo, hi + 1).filter(d => d >= today).forEach(d => (drag.on ? set.add(d) : set.delete(d))); st.picks = [...set].sort();
      g.querySelectorAll('[data-d]').forEach(b => { const on = st.picks.includes(b.dataset.d); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); };
    g.addEventListener('pointerdown', e => { const c = e.target.closest('[data-d]'); if (!c || c.disabled) return; e.preventDefault(); g.setPointerCapture?.(e.pointerId);
      drag = { on: !st.picks.includes(c.dataset.d), start: +c.dataset.i, base: [...st.picks] }; apply(+c.dataset.i); });
    g.addEventListener('pointermove', e => { if (!drag) return; const c = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-d]'); if (c && g.contains(c)) apply(+c.dataset.i); });
    const end = () => { if (drag) { drag = null; paintGrid(); } };
    g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
    g.addEventListener('click', e => e.preventDefault());
  }
  w.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { const g = G3[+b.dataset.lv][1], on = g.some(l => st.lv.includes(l)); st.lv = [...st.lv.filter(x => !g.includes(x)), ...(on ? [] : g)].sort(); paint(); });
  w.querySelectorAll('[data-g] button').forEach(b => b.onclick = () => {
    const g = b.closest('[data-g]').dataset.g, v = b.dataset.v;
    if (g === 'per') st.dates = v === 'dates'; else st[g] = v;
    if (g === 'act') { days7 = null; judge7(p.id, st.act).then(r => { days7 = r?.days || null; paintPick(); }); }
    paint();
  });
  paint();
  judge7(p.id, st.act).then(r => { days7 = r?.days || null; if (document.body.contains(w)) { paintPick(); paintGrid(); } });
  $('[data-off]')?.addEventListener('click', async () => {
    await fetch(`/api/alerts?id=${a.id}`, { method: 'DELETE', credentials: 'same-origin' });
    await myAlerts(true); dispatchEvent(new Event('gonogo:alerts')); toast('알림을 풀었습니다'); close();
  });
  $('[data-save]').onclick = async e => {
    if (!st.lv.length) { toast('알림 받을 판정을 하나 이상 골라 주십시오'); return; }
    const picks = st.picks.filter(d => d >= today);
    if (st.dates && !picks.length) { toast('알림 받을 날짜를 골라 주십시오'); return; }
    if (!st.dates && !st.sel.length) { toast('알림 받을 날짜를 골라 주십시오'); return; }
    const per = st.dates ? { dates: picks, after_end: st.after } : contig() ? { ahead: st.sel.length } : { dates: st.sel.map(i => addDays(today, i)), after_end: 'stop' };
    const btn = e.currentTarget; btn.disabled = true;
    try {
      let note = '';
      if ((await pushState()) !== 'on') { const r = await enablePush(); if (!r.ok) note = r.why; }
      const body = { place: String(p.id), act: st.act, lv: st.lv, skill: skillOf(st.act), days: st.days, mode: st.mode, lang: window.__lang || 'ko', tz: tz(), ...per };
      if (a && a.act !== st.act) await fetch(`/api/alerts?id=${a.id}`, { method: 'DELETE', credentials: 'same-origin' });
      const res = await fetch('/api/alerts', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || '알림을 걸지 못했습니다');
      await myAlerts(true); dispatchEvent(new Event('gonogo:alerts'));
      toast(note ? `${T('저장했습니다.')} ${T(note)}` : a ? '저장했습니다' : '알림을 걸었습니다', note ? 5200 : 2600);
      close();
    } catch (err) { toast(err.message || '알림을 걸지 못했습니다', 3600); btn.disabled = false; }
  };
}
// 12-22 피클 12: 번역 사전이 늦게 오면 종 단추 읽기 이름이 '알림'(한국어)으로 남던 것 → 사전이 오면 다시 칠함
addEventListener('i18n-ready', () => { try { paintBell(); } catch { /* 종 없으면 그냥 */ } });

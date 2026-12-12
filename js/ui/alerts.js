// 알림 창·알림 설정(12-13)
// - 오른쪽 위 종(모든 화면에 고정) → 오른쪽에서 덮는 알림 창: 받은 알림 · 걸어 둔 곳(지금 7일 판정 줄) · 주말 브리핑
// - 장소의 종 단추 → 알림 설정 창: 받을 판정(여러 개) · 기간(앞으로 며칠 / 날짜 지정) · 요일 · 받는 방식
// - 받는 시간·주말 브리핑은 사람마다 하나(알림 창에서)
import { me, myAlerts, enablePush, pushState, isIOS, standalone } from './account.js?v=20261213024258';
import { skillOf } from '../engine/skill.js?v=20261213024258';
import { getTrip } from '../engine/climate.js?v=20261213024258';
import { placeById } from '../places.js?v=20261213024258';
import { activityById } from '../activities/index.js?v=20261213024258';

const T = s => (window.__tr || (x => x))(s);
const ico = n => `<i class="ph ph-${n}" aria-hidden="true"></i>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LV = ['적합', '가능', '주의', '비권장'];
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const toast = (msg, ms = 2600) => { const t = document.createElement('div'); t.className = 'share-toast'; t.textContent = T(msg); document.body.appendChild(t); setTimeout(() => t.remove(), ms); };
const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Seoul'; } catch { return 'Asia/Seoul'; } };
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const md = s => { const d = new Date(`${s}T00:00`); return `${d.getMonth() + 1}/${d.getDate()}`; };
const keyDate = k => { const [y, m, d] = String(k).split('-').map(Number); return new Date(y, m - 1, d); };
const lvOf = a => (a.lv ? String(a.lv).split(',').map(Number) : (+a.lvl === 0 ? [0] : [0, 1]));
const nameOf = id => placeById(id)?.name || id;
const actShort = id => activityById(id)?.short || id;
const hh = h => `${String(h).padStart(2, '0')}시`;

// 판정 7일(같은 엔진). 장소·종목마다 한 번만 받아 둔다
const JC = new Map();
const judge7 = (pid, aid) => { const k = `${pid}|${aid}`; if (!JC.has(k)) JC.set(k, (window.__gonogoJudge ? window.__gonogoJudge(pid, aid, undefined, 7) : Promise.resolve(null)).catch(() => null)); return JC.get(k); };
const cell = (d, on = true) => `<span class="al-c" data-l="${d ? d.level : ''}"${on ? '' : ' data-off'} title="${d ? `${keyDate(d.key).getMonth() + 1}/${keyDate(d.key).getDate()} ${T(LV[d.level])}` : ''}"><small>${d ? `${keyDate(d.key).getDate()}` : ''}</small><i></i></span>`;

// 걸어 둔 기준 한 줄 요약
export function summary(a) {
  const lv = lvOf(a).map(l => T(LV[l])).join('·');
  const per = a.d_from ? `${md(a.d_from)}~${md(a.d_to)}` : T(`앞으로 ${a.ahead || 7}일`);
  return [lv, per, a.days === 'weekend' ? T('주말만') : '', a.mode === 'daily' ? T('매일 아침') : T('바뀔 때만'), +a.paused ? T('멈춤') : ''].filter(Boolean).join(' · ');
}

// ---------- 오른쪽 위 종 ----------
let unread = 0;
export function paintBell() {
  const b = document.querySelector('.al-bell'); if (!b) return;
  b.classList.toggle('has', unread > 0);
  b.querySelector('em').textContent = unread > 9 ? '9+' : unread ? String(unread) : '';
  b.setAttribute('aria-label', unread ? `${T('알림')} ${unread}` : T('알림'));
}
export async function refreshBell() {
  const m = await me();
  if (!m.user) { unread = 0; paintBell(); return; }
  const j = await myAlerts(true); unread = j.unread || 0; paintBell();
}
export function mountBell() {
  if (document.querySelector('.al-bell')) return;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'al-bell'; b.title = T('알림');
  b.innerHTML = `${ico('bell')}<em aria-hidden="true"></em>`;
  b.onclick = () => openPanel();
  document.body.appendChild(b); paintBell();
  refreshBell();
  addEventListener('gonogo:alerts', refreshBell);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshBell(); });
}

// ---------- 알림 창 ----------
let panelTab = 'inbox';
export async function openPanel(tab) {
  const m = await me();
  if (!m.user) { window.__openLogin?.('알림을 받고 받은 알림을 보려면 로그인해 주세요.'); return; }
  if (tab) panelTab = tab;
  document.querySelector('.al-wrap')?.remove();
  const w = document.createElement('div'); w.className = 'al-wrap';
  w.innerHTML = `<div class="al-dim" data-alx></div><aside class="al-panel" role="dialog" aria-modal="true" aria-label="${T('알림')}">
    <header class="al-h"><h2>${T('알림')}</h2><button type="button" class="icon-btn" data-alx aria-label="${T('닫기')}">${ico('x')}</button></header>
    <div class="al-push"></div>
    <nav class="al-tabs" role="tablist"><button type="button" data-tab="inbox">${T('받은 알림')}</button><button type="button" data-tab="places">${T('걸어 둔 곳')}</button><button type="button" data-tab="brief">${T('주말 브리핑')}</button></nav>
    <div class="al-body"></div></aside>`;
  document.body.appendChild(w); document.body.classList.add('al-open');
  requestAnimationFrame(() => w.classList.add('in'));
  const close = () => { w.classList.remove('in'); document.body.classList.remove('al-open'); setTimeout(() => w.remove(), 260); removeEventListener('keydown', onKey); if (/^#\/alerts/.test(location.hash)) history.replaceState(null, '', '#/map'); };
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
  body.innerHTML = L.length ? `<ul class="al-notes">${L.map(n => `<li class="${n.seen ? '' : 'new'}"><a href="${esc(String(n.url || '').replace(/^https?:\/\/[^/]+\/?/, '') || '#/map')}"><span class="k">${ico(n.kind === 'brief' ? 'calendar-check' : n.kind === 'info' ? 'info' : 'bell-ringing')}</span><span class="t"><b data-noi18n>${esc(n.title)}</b><span data-noi18n>${esc(n.body)}</span><small>${ago(n.created)}</small></span></a></li>`).join('')}</ul><p class="al-foot">${T('받은 알림은 30일 동안 모아 둡니다.')}</p>`
    : `<div class="al-empty">${ico('bell')}<p>${T('아직 받은 알림이 없습니다.')}</p><small>${T('장소의 종 단추로 알림을 걸면, 보낸 알림이 폰을 놓쳐도 여기에 쌓입니다.')}</small></div>`;
  if (L.some(n => !n.seen)) { fetch('/api/notes', { method: 'POST', credentials: 'same-origin' }).catch(() => {}); unread = 0; paintBell(); }
}

async function paintPlaces(body) {
  const { alerts = [], max = 20, prefs = {} } = await myAlerts(true);
  const row = a => `<li data-aid="${a.id}"><div class="al-r1"><a href="#/detail/${encodeURIComponent(a.place)}/${a.act}" data-noi18n>${esc(nameOf(a.place))}</a><small>${esc(T(actShort(a.act)))}</small><button type="button" class="linkish" data-edit="${a.id}">${T('바꾸기')}</button></div>
      <p class="al-sum">${summary(a)}</p><div class="al-strip7" data-strip="${a.id}">${'<span class="al-c" data-l=""><small></small><i></i></span>'.repeat(7)}</div></li>`;
  const SHOW = 5;
  body.innerHTML = alerts.length
    ? `<p class="al-sub">${T(`걸어 둔 곳 ${alerts.length}/${max}`)} · ${T(`베타 기간에는 ${max}곳까지 무료입니다.`)}</p>
       <p class="al-legend"><span class="al-c" data-l="0"><i></i></span>${T('적합')}<span class="al-c" data-l="1"><i></i></span>${T('가능')}<span class="al-c" data-l="2"><i></i></span>${T('주의')}<span class="al-c" data-l="3"><i></i></span>${T('비권장')} · ${T('오늘부터 7일, 지금 판정')}</p>
       <ul class="al-list">${alerts.slice(0, SHOW).map(row).join('')}</ul>
       ${alerts.length > SHOW ? `<button type="button" class="al-more" data-more>${T(`${alerts.length - SHOW}곳 더 보기`)}</button><ul class="al-list" hidden data-rest>${alerts.slice(SHOW).map(row).join('')}</ul>` : ''}`
    : `<div class="al-empty">${ico('bell-simple')}<p>${T('아직 걸어 둔 곳이 없습니다.')}</p><small>${T('장소 카드나 상세 화면의 종 단추를 누르면 여기에 모입니다.')}</small></div>`;
  body.insertAdjacentHTML('beforeend', `<section class="al-set"><h3>${T('받는 시간')}</h3><label class="al-sel">${ico('clock')}<select data-hour>${[...Array(24)].map((_, h) => `<option value="${h}"${h === +prefs.hour ? ' selected' : ''}>${T(hh(h))}</option>`).join('')}</select></label>
    <small>${T('매일 이 시간쯤 한 번 판정해서 보냅니다. 걸어 둔 곳 모두 같은 시간입니다.')} (${esc(prefs.tz || tz())})</small></section>`);
  body.querySelector('[data-more]')?.addEventListener('click', e => { body.querySelector('[data-rest]').hidden = false; e.currentTarget.remove(); });
  body.querySelector('[data-hour]').onchange = e => savePrefs({ hour: +e.target.value });
  body.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => { const a = alerts.find(x => String(x.id) === b.dataset.edit); if (a) openSheet(placeById(a.place) || { id: a.place, name: a.place, acts: [a.act] }, a.act, a); });
  for (const a of alerts) judge7(a.place, a.act).then(r => {
    const el = body.querySelector(`[data-strip="${a.id}"]`); if (!el) return;
    if (!r?.days?.length) { el.innerHTML = `<small class="al-na">${T(r?.none ? '지금은 판정이 없습니다' : '판정을 불러오지 못했습니다')}</small>`; return; }
    const lv = lvOf(a), t0 = keyDate(r.days[0].key);
    const inWin = d => { const k = keyDate(d.key); if (a.d_from) return k >= new Date(`${a.d_from}T00:00`) && k <= new Date(`${a.d_to}T00:00`); return (k - t0) / 864e5 < (a.ahead || 7); };
    el.innerHTML = r.days.slice(0, 7).map(d => cell(d, inWin(d) && lv.includes(d.level) && (a.days !== 'weekend' || [0, 6].includes(keyDate(d.key).getDay())))).join('');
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
    ${alerts.length ? `<table class="al-btab"><thead><tr><th></th><th>${T('토')}</th><th>${T('일')}</th></tr></thead><tbody>${alerts.map(a => `<tr data-b="${a.id}"><th><a href="#/detail/${encodeURIComponent(a.place)}/${a.act}" data-noi18n>${esc(nameOf(a.place))}</a><small>${esc(T(actShort(a.act)))}</small></th><td>…</td><td>…</td></tr>`).join('')}</tbody></table>` : `<div class="al-empty"><small>${T('걸어 둔 곳이 생기면 여기에 토·일 판정이 나옵니다.')}</small></div>`}`;
  const bon = body.querySelector('[data-bon]');
  bon.onchange = () => { body.querySelector('.al-bwhen').hidden = !bon.checked; savePrefs({ brief: bon.checked }); };
  body.querySelector('[data-bdow]').onchange = e => savePrefs({ brief_dow: +e.target.value });
  body.querySelector('[data-bhour]').onchange = e => savePrefs({ brief_hour: +e.target.value });
  const now = new Date(), dw = now.getDay();
  const sat = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (dw === 0 ? -1 : 6 - dw)), sun = new Date(sat.getFullYear(), sat.getMonth(), sat.getDate() + 1);
  const sameDay = (k, d) => { const x = keyDate(k); return x.getFullYear() === d.getFullYear() && x.getMonth() === d.getMonth() && x.getDate() === d.getDate(); };
  for (const a of alerts) judge7(a.place, a.act).then(r => {
    const tr = body.querySelector(`[data-b="${a.id}"]`); if (!tr) return;
    const td = tr.querySelectorAll('td'), lv = lvOf(a);
    [sat, sun].forEach((d, i) => {
      const x = r?.days?.find(y => sameDay(y.key, d));
      const past = d < new Date(now.getFullYear(), now.getMonth(), now.getDate());
      td[i].innerHTML = x ? `<span class="al-v" data-l="${x.level}"${lv.includes(x.level) ? ' data-ok' : ''}>${esc(T(x.word || LV[x.level]))}</span>` : `<small class="al-na">${T(past ? '지남' : r?.none ? '판정 없음' : '아직 예보 전')}</small>`;
    });
  });
}

// ---------- 알림 설정 창(장소의 종 단추) ----------
// a: 이미 걸어 둔 알림(바꾸기) 또는 없음(새로 걸기)
export async function openSheet(p, act, a = null) {
  const m = await me();
  if (!m.user) {
    try { sessionStorage.setItem('ac:pendingAlert', JSON.stringify({ place: String(p.id), act })); } catch { /* */ }
    window.__openLogin?.('갈 만해지면 알림을 받으려면 로그인해 주세요. 로그인하면 이 장소 알림 설정이 바로 열립니다.');
    return;
  }
  if (!a) { const { alerts = [] } = await myAlerts(); a = alerts.find(x => x.place === String(p.id) && x.act === act) || alerts.find(x => x.place === String(p.id)) || null; if (a) act = a.act; }
  const { prefs = {} } = await myAlerts();
  const trip = getTrip(), today = ymd(new Date());
  const st = {
    lv: a ? lvOf(a) : [0, 1], dates: !!a?.d_from, ahead: a?.ahead || 7,
    from: a?.d_from || (trip && trip.from >= today ? trip.from : ''), to: a?.d_to || (trip && trip.from >= today ? (trip.to || trip.from) : ''),
    after: a?.after_end || 'stop', days: a?.days || 'all', mode: a?.mode || 'run', act,
  };
  document.querySelector('.al-pop')?.remove();
  const w = document.createElement('div'); w.className = 'login-pop al-pop';
  const acts = (p.acts || [act]).filter(x => activityById(x));
  if (acts.length && !acts.includes(st.act)) st.act = acts[0];
  w.innerHTML = `<div class="al-sheet" role="dialog" aria-modal="true" aria-label="${T('알림 설정')}">
    <header><div><h3>${T(a ? '알림 바꾸기' : '알림 걸기')}</h3><small data-noi18n>${esc(p.name || nameOf(p.id))}</small></div><button type="button" class="icon-btn" data-x aria-label="${T('닫기')}">${ico('x')}</button></header>
    ${acts.length > 1 ? `<section><h4>${T('종목')}</h4><div class="seg" data-g="act">${acts.map(x => `<button type="button" data-v="${x}">${esc(T(actShort(x)))}</button>`).join('')}</div></section>` : ''}
    <section><h4>${T('알림 받을 판정')}</h4><div class="al-lvs">${LV.map((l, i) => `<button type="button" class="al-lvb" data-lv="${i}"><span class="al-c" data-l="${i}"><i></i></span>${T(l)}</button>`).join('')}</div>
      <small data-lvnote></small></section>
    <section><h4>${T('기간')}</h4><div class="seg" data-g="per"><button type="button" data-v="ahead">${T('앞으로 며칠')}</button><button type="button" data-v="dates">${T('날짜 지정')}</button></div>
      <div data-pa><div class="al-pick" data-pick></div><small data-anote></small></div>
      <div data-pd hidden><div class="al-dates"><label>${T('시작')}<input type="date" data-from min="${today}"></label><label>${T('끝')}<input type="date" data-to min="${today}"></label></div>
        <div class="al-after"><span>${T('날짜가 끝나면')}</span><div class="seg sm" data-g="after"><button type="button" data-v="stop">${T('멈춤')}</button><button type="button" data-v="keep">${T('계속 받기')}</button></div></div>
        <small>${T('판정은 7일 앞까지 나옵니다. 먼 날짜는 7일 안으로 들어오는 날부터 알려 드립니다.')}</small></div></section>
    <section><h4>${T('요일')}</h4><div class="seg" data-g="days"><button type="button" data-v="all">${T('매일')}</button><button type="button" data-v="weekend">${T('주말만')}</button></div></section>
    <section><h4>${T('받는 방식')}</h4><div class="seg" data-g="mode"><button type="button" data-v="run">${T('바뀔 때만')}</button><button type="button" data-v="daily">${T('매일 아침')}</button></div><small data-mnote></small></section>
    <p class="al-hint">${ico('clock')}<span>${T(`받는 시간 ${hh(prefs.hour ?? 7)}`)} · ${T('알림 창에서 바꿀 수 있습니다')}</span></p>
    <footer>${a ? `<button type="button" class="al-off" data-off>${T('알림 풀기')}</button>` : ''}<button type="button" class="go" data-save>${T(a ? '저장' : '알림 걸기')}</button></footer></div>`;
  document.body.appendChild(w);
  const $ = s => w.querySelector(s);
  const close = () => { w.remove(); removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', onKey);
  w.addEventListener('click', e => { if (e.target === w) close(); });
  $('[data-x]').onclick = close;
  const seg = (g, v) => w.querySelectorAll(`[data-g="${g}"] button`).forEach(b => { const on = b.dataset.v === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  let days7 = null;
  const paintPick = () => {
    const base = new Date();
    $('[data-pick]').innerHTML = [...Array(7)].map((_, i) => {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i), x = days7?.[i];
      return `<button type="button" class="al-pd${i < st.ahead ? ' in' : ''}${i === st.ahead - 1 ? ' end' : ''}" data-i="${i}" aria-pressed="${i < st.ahead}"><small>${i === 0 ? T('오늘') : T(WD[d.getDay()])}</small><b>${d.getDate()}</b><span class="al-c" data-l="${x ? x.level : ''}"><i></i></span></button>`;
    }).join('');
    w.querySelectorAll('.al-pd').forEach(b => b.onclick = () => { st.ahead = +b.dataset.i + 1; paintPick(); });
    $('[data-anote]').textContent = T(`오늘부터 ${st.ahead}일 동안 · 끝 날짜를 누르세요`);
  };
  const paint = () => {
    w.querySelectorAll('[data-lv]').forEach(b => { const on = st.lv.includes(+b.dataset.lv); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('[data-lvnote]').textContent = st.lv.includes(3) ? T('비권장도 고르면 거의 매일 알림이 갈 수 있습니다.') : T('여러 개 고를 수 있습니다. 고른 판정인 날만 알려 드립니다.');
    seg('act', st.act); seg('per', st.dates ? 'dates' : 'ahead'); seg('after', st.after); seg('days', st.days); seg('mode', st.mode);
    $('[data-pa]').hidden = st.dates; $('[data-pd]').hidden = !st.dates;
    $('[data-mnote]').textContent = st.mode === 'run' ? T('좋은 날이 이어지면 처음 한 번만 알리고, 새로 좋아지거나 나빠질 때만 다시 알립니다.') : T('고른 판정인 날이 있으면 매일 아침 한 번 요약해서 보냅니다.');
    paintPick();
  };
  $('[data-from]').value = st.from; $('[data-to]').value = st.to;
  $('[data-from]').onchange = e => { st.from = e.target.value; if (!st.to || st.to < st.from) { st.to = st.from; $('[data-to]').value = st.to; } };
  $('[data-to]').onchange = e => { st.to = e.target.value; };
  w.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { const v = +b.dataset.lv; st.lv = st.lv.includes(v) ? st.lv.filter(x => x !== v) : [...st.lv, v].sort(); paint(); });
  w.querySelectorAll('[data-g] button').forEach(b => b.onclick = () => {
    const g = b.closest('[data-g]').dataset.g, v = b.dataset.v;
    if (g === 'per') st.dates = v === 'dates'; else st[g] = v;
    if (g === 'act') { days7 = null; judge7(p.id, st.act).then(r => { days7 = r?.days || null; paintPick(); }); }
    paint();
  });
  paint();
  judge7(p.id, st.act).then(r => { days7 = r?.days || null; if (document.body.contains(w)) paintPick(); });
  $('[data-off]')?.addEventListener('click', async () => {
    await fetch(`/api/alerts?id=${a.id}`, { method: 'DELETE', credentials: 'same-origin' });
    await myAlerts(true); dispatchEvent(new Event('gonogo:alerts')); toast('알림을 풀었습니다'); close();
  });
  $('[data-save]').onclick = async e => {
    if (!st.lv.length) { toast('알림 받을 판정을 하나 이상 골라 주세요'); return; }
    if (st.dates && (!st.from || !st.to)) { toast('시작과 끝 날짜를 골라 주세요'); return; }
    const btn = e.currentTarget; btn.disabled = true;
    try {
      let note = '';
      if ((await pushState()) !== 'on') { const r = await enablePush(); if (!r.ok) note = r.why; }
      const body = { place: String(p.id), act: st.act, lv: st.lv, skill: skillOf(st.act), days: st.days, mode: st.mode, lang: window.__lang || 'ko', tz: tz(), ...(st.dates ? { d_from: st.from, d_to: st.to, after_end: st.after } : { ahead: st.ahead }) };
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

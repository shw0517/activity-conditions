// 계정·설정(12-11): 구글 로그인 · 닉네임 · 여권 국가 · 기본 실력 · 내 알림 · 이 기기 알림 · 로그아웃 · 계정 삭제.
// 로그인은 선택이다. 안 해도 모든 판정·안전 정보는 그대로 쓴다(설정은 이 기기에만 저장).
// 로그인하면 찜 목록·여권 국가·실력 기준을 계정에 저장해 다른 기기에서도 같게 보이고, '갈 만해지면 알림'을 걸 수 있다.
import { passport, openPassport } from './advisory.js?v=20261230184611';
import { SKILLS, skillOf, setSkill } from '../engine/skill.js?v=20261230184611';
import { ACTIVITIES, activityById } from '../activities/index.js?v=20261230184611';
import { put } from './room.js?v=20261230184611';
import { loadT as hasTaste, putT as putTaste } from './taste.js?v=20261230184611';

const T = s => (window.__tr || (x => x))(s);   // 확인 창·알림 창 글도 고른 언어로
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => put(k, v) };
const cname = cc => { try { return new Intl.DisplayNames([window.__lang || 'ko'], { type: 'region' }).of(cc) || cc; } catch { return cc; } };

// ---------- 공개 설정 · 내 계정 ----------
let cfgP = null;
export const config = () => (cfgP ||= fetch('/api/config').then(r => (r.ok ? r.json() : {})).catch(() => ({})));
let meP = null;
export const me = (force = false) => { if (force || !meP) meP = fetch('/api/me', { credentials: 'same-origin' }).then(r => (r.ok ? r.json() : { login: false })).catch(() => ({ login: false })); return meP; };
export const loginReady = async () => !!(await config()).google;
export const alertsReady = async () => { const c = await config(); return !!(c.google && c.vapid); };

// ---------- 설정 동기화 ----------
// 이 기기의 설정을 한 묶음으로: 찜 목록(favs) · 여권 국가 · 종목별 실력 · 내 취향(taste)
const localPrefs = () => {
  let favs = []; try { favs = JSON.parse(ls.get('ac:favs') || '[]') || []; } catch { /* */ }
  const pp = ls.get('ac:passport'), skills = {};
  ACTIVITIES.forEach(a => { const s = ls.get(`ac:skill:${a.id}`); if (s) skills[a.id] = s; });
  const jl = k => { try { return JSON.parse(ls.get(k) || '[]') || []; } catch { return []; } }, trips = jl('ac:trips'), bag = jl('ac:bag'), big = JSON.stringify([trips, bag]).length > 60000;   // 너무 크면 여행은 이 기기에만
  return { ...(big ? {} : { trips, bag }), favs, passport: pp || null, skills, taste: hasTaste(), t: +(ls.get('ac:prefsT') || 0) };
};
const applyPrefs = p => {
  if (Array.isArray(p.favs)) ls.set('ac:favs', JSON.stringify(p.favs.slice(0, 500)));
  for (const k of ['trips', 'bag']) if (Array.isArray(p[k])) ls.set('ac:' + k, JSON.stringify(p[k]));
  if (p.passport) ls.set('ac:passport', p.passport);
  Object.entries(p.skills || {}).forEach(([a, s]) => { if (activityById(a) && SKILLS.some(x => x.id === s)) ls.set(`ac:skill:${a}`, s); });
  if (p.taste !== undefined) putTaste(p.taste);   // 내 취향(12-24 대표): 로그인하면 어느 기기에서나 첫 화면부터 취향대로
  ls.set('ac:prefsT', String(p.t || Date.now()));
  dispatchEvent(new Event('gonogo:passport'));
};
const putPrefs = async p => { await fetch('/api/me', { method: 'PUT', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prefs: p }) }).catch(() => {}); };
let syncing = false, putT = 0;
/* 계정마다 따로(12-27 대표: '계정을 바꿔도 좋아요, 배낭이 그대로네'): ac:who = 이 기기에 있는 자료의 주인. 로그아웃하면 비우고, 주인이 다른 계정이면 섞지 않고 바꿔 넣음.
   계정에 안 올라가는 것(예약번호, 찍은 곳 이름, 너무 커서 못 올린 여행)은 ac:kept@계정 에 두었다가 그 계정이 다시 오면 돌려놓음 */
const WHO = 'ac:who', OWN = ['ac:favs', 'ac:bag', 'ac:trips'], KEEP = ['ac:bk', 'ac:tripnames', 'ac:tripv'], rm = k => { try { localStorage.removeItem(k); } catch { /* */ } };
function emptyOut(who) {
  clearTimeout(putT); const big = ((ls.get('ac:trips') || '') + (ls.get('ac:bag') || '')).length > 60000, o = {}; for (const k of big ? [...KEEP, 'ac:trips', 'ac:bag'] : KEEP) { const v = ls.get(k); if (v) o[k] = v; }
  if (who && Object.keys(o).length) ls.set('ac:kept@' + who, JSON.stringify(o)); [...OWN, ...KEEP, 'ac:prefsT', 'ac:prefsB', WHO].forEach(rm); putTaste(null); dispatchEvent(new Event('gonogo:trips'));
}
const bringBack = who => { try { const o = JSON.parse(ls.get('ac:kept@' + who) || 'null'); if (o) for (const k in o) if (!ls.get(k)) ls.set(k, o[k]); } catch { /* */ } rm('ac:kept@' + who); };
export async function logOut() {
  const m = await me(); if (m.user && !syncing) await putPrefs(localPrefs());   // 방금 바꾼 것까지 계정에 넣고 비움
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }); if ((await me(true)).user) return false; emptyOut(ls.get(WHO) || m.user?.k); return true;
}
// 로그인 직후(merge=true): 이 기기와 계정의 찜 목록을 합친다. 평소에는 더 나중에 바뀐 쪽을 따른다
export async function syncPrefs(merge = false) {
  const m = await me(); if (!m.user || syncing) return;
  syncing = true;
  try {
    const k9 = m.user.k, was = ls.get(WHO), other = !!(k9 && was && was !== k9); if (other) emptyOut(was); if (k9 && was !== k9) { bringBack(k9); ls.set(WHO, k9); }
    const L = localPrefs(), S = m.user.prefs || {};
    if (other) { applyPrefs({ ...S, t: S.t || Date.now() }); if (S.taste === undefined) putTaste(null); dispatchEvent(new Event('gonogo:trips')); return; }
    let next;
    if (merge || !S.t) {
      const seen = new Set(), favs = [...(S.favs || []), ...L.favs].filter(f => f?.id && !seen.has(f.id) && seen.add(f.id));
      const mix = k => { const h = new Set(); return [...(L[k] || []), ...(S[k] || [])].filter(f => f?.id && !h.has(f.id) && h.add(f.id)); };
      next = { trips: mix('trips'), bag: mix('bag'), favs, passport: L.passport || S.passport || null, skills: { ...(S.skills || {}), ...L.skills }, taste: L.taste || S.taste || null, t: Date.now() };
    } else next = (S.t || 0) > L.t ? (S.taste === undefined ? { ...S, taste: L.taste } : S) : { ...L, t: L.t || Date.now() };
    const seen9 = ls.get('ac:trips'); applyPrefs(next); ls.set('ac:prefsB', String(next.t || 0)); if (ls.get('ac:trips') !== seen9) fresh9();
    if (JSON.stringify(next) !== JSON.stringify(S)) { await putPrefs(next); m.user.prefs = next; }
  } finally { syncing = false; if (late9) { late9 = 0; dispatchEvent(new Event('gonogo:prefs')); } }
}
// 이 기기에서 설정이 바뀌면(별·여권·실력) 잠시 뒤 계정에도 저장
/* 12-27 대표 '내 여행에 넣기 했는데 안 바뀌는데': 켜 둔 창은 다른 기기에서 바뀐 것을 몰랐고, 거기서 무엇이든 누르면 옛것으로 계정을 덮어쓸 수 있었음
   → 창으로 돌아올 때마다 계정 것을 다시 받고, 올리기 전에 그사이 계정이 바뀌었으면 합쳐서 올림. ac:prefsB = 마지막으로 맞춘 때 */
let late9 = 0, pullAt = 0; const fresh9 = () => { dispatchEvent(new Event('gonogo:trips')); if (/^#\/trips\/?$/.test(location.hash)) dispatchEvent(new HashChangeEvent('hashchange')); };
async function pull() { if (document.hidden || syncing || Date.now() - pullAt < 15e3) return; pullAt = Date.now(); if (!(await me()).user) return; if ((await me(true)).user) await syncPrefs(); }
async function push() {
  const m = await me(true); if (!m.user) return; const S = m.user.prefs || {}; let p = localPrefs();
  if (ls.get(WHO) === m.user.k && (S.t || 0) > +(ls.get('ac:prefsB') || 0)) { const mix = k => { const h = new Set(); return [...(p[k] || []), ...(S[k] || [])].filter(f => f?.id && !h.has(f.id) && h.add(f.id)); }; p = { ...p, favs: mix('favs'), ...(p.trips ? { trips: mix('trips'), bag: mix('bag') } : {}), t: Date.now() }; syncing = true; try { applyPrefs(p); fresh9(); } finally { syncing = false; } }
  await putPrefs(p); m.user.prefs = p; ls.set('ac:prefsB', String(p.t || 0));
}
export function watchPrefs() {
  addEventListener('visibilitychange', pull); addEventListener('pageshow', e => { if (e.persisted) pull(); }); addEventListener('focus', pull);
  const bump = () => { if (syncing) { late9 = 1; return; } ls.set('ac:prefsT', String(Date.now())); clearTimeout(putT); putT = setTimeout(push, 1200); };
  addEventListener('gonogo:prefs', bump);
  addEventListener('gonogo:passport', () => { if (!syncing) bump(); });
}

// ---------- 구글 로그인 단추 ----------
let gisP = null;
// 구글 단추 글자 언어(12-13): 단추 설정의 locale 만으로는 브라우저 언어(한국어)로 나오는 경우가 있어 스크립트 주소에도 hl 을 붙인다
const gLang = () => ({ zh: 'zh-CN' }[window.__lang] || window.__lang || 'ko');
const gis = () => (gisP ||= new Promise(res => { const s = document.createElement('script'); s.src = `https://accounts.google.com/gsi/client?hl=${gLang()}`; s.async = true; s.onload = () => res(window.google?.accounts?.id || null); s.onerror = () => res(null); document.head.append(s); }));
// 로그인 창이 늦게 뜨던 것(12-13): 로그인 안 한 사람이면 화면이 한가할 때 구글 스크립트를 미리 받아 둔다
export const preloadLogin = () => config().then(c => { if (c.google) gis(); }).catch(() => {});
export async function googleButton(box, { onDone } = {}) {
  box.dataset.w = T('구글 로그인을 불러오는 중입니다'); box.classList.add('gwait'); const done = () => box.classList.remove('gwait');   // 구글 코드를 받는 동안 빈 칸 대신 안내(12-24 점검)
  try { const ok = await gButton(box, { onDone }); done(); return ok; } catch (e) { done(); throw e; }
}
async function gButton(box, { onDone } = {}) {
  const c = await config(); if (!c.google) return false;
  const id = await gis(); if (!id) { box.innerHTML = '<p class="ac-msg">구글 로그인 창을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주십시오.</p>'; return false; }
  id.initialize({ client_id: c.google, ux_mode: 'popup', auto_select: false, callback: async resp => {
    const r = await fetch('/api/auth/google', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ credential: resp.credential }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { box.insertAdjacentHTML('beforeend', `<p class="ac-msg">${esc(j.error || '로그인하지 못했습니다')}</p>`); return; }
    await me(true); await syncPrefs(true); onDone?.(j);
  } });
  const dark = document.documentElement.dataset.theme === 'dark' || (document.documentElement.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  id.renderButton(box, { theme: dark ? 'filled_black' : 'outline', size: 'large', shape: 'rectangular', text: 'continue_with', locale: gLang(), width: Math.min(320, box.clientWidth || 320) });
  return true;
}

// ---------- 이 기기 알림(웹 푸시) ----------
const b64u = s => { const p = '='.repeat((4 - (s.length % 4)) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export async function pushState() {
  if (!pushSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  const reg = await navigator.serviceWorker.getRegistration('/');
  const sub = await reg?.pushManager.getSubscription();
  return sub ? 'on' : 'off';
}
// 이 기기에서 알림 받기 켜기: 권한 묻기 → 구독 → 서버에 기기 등록
export async function enablePush() {
  const c = await config(); if (!c.vapid) return { ok: false, why: '알림을 준비하고 있습니다' };
  if (!pushSupported()) return { ok: false, why: isIOS() && !standalone() ? '아이폰은 공유 단추 → "홈 화면에 추가"로 GONOGO를 연 뒤에 알림을 켤 수 있습니다' : '이 브라우저는 알림을 받을 수 없습니다' };
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return { ok: false, why: '알림 권한이 꺼져 있습니다. 브라우저 설정에서 GONOGO 알림을 허용해 주십시오' };
  const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(c.vapid) });
  const r = await fetch('/api/push/sub', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(sub.toJSON()) });
  return r.ok ? { ok: true } : { ok: false, why: '알림 기기를 등록하지 못했습니다' };
}
export async function disablePush() {
  const reg = await navigator.serviceWorker?.getRegistration('/'); const sub = await reg?.pushManager.getSubscription();
  if (sub) { await fetch(`/api/push/sub?endpoint=${encodeURIComponent(sub.endpoint)}`, { method: 'DELETE', credentials: 'same-origin' }).catch(() => {}); await sub.unsubscribe().catch(() => {}); }
}

// ---------- 내 알림 목록 ----------
let alertsP = null;
export const myAlerts = (force = false) => { if (force || !alertsP) alertsP = fetch('/api/alerts', { credentials: 'same-origin' }).then(r => (r.ok ? r.json() : { alerts: [] })).catch(() => ({ alerts: [] })); return alertsP; };

// ---------- 화면 ----------
export async function renderAccount(main, { icon, placeName = id => id, langs = [], themes = [], theme = 'auto', setTheme = null, onAuth = null }) {
  main.innerHTML = '<p class="ac-msg">불러오는 중…</p>';
  const [c, m] = await Promise.all([config(), me(true)]);
  const u = m.user;
  const pp = passport(), defSkill = (() => { const s = ACTIVITIES.map(a => skillOf(a.id)); return s.every(x => x === s[0]) ? s[0] : null; })();
  main.innerHTML = `
    <section class="panel ac-sec">
      <h2>${icon(c.google && !u ? 'sign-in' : 'user-circle')}${c.google && !u ? '로그인' : u ? '내 정보' : '계정'}${u ? `<button type="button" class="ac-logout" data-logout>${icon('sign-out')}로그아웃</button>` : ''}</h2>
      ${!c.google ? '<p class="ac-note">로그인은 준비 중입니다. 지금은 설정이 이 기기에만 저장됩니다.</p>'
        : !u ? `<p class="ac-note">로그인하지 않아도 판정·안전 정보는 모두 볼 수 있습니다. 로그인하면 찜 목록과 설정이 기기를 바꿔도 남고, 갈 만해지면 알림을 받을 수 있습니다.</p><div class="ac-google"></div>`
        : `<div class="ac-row"><span>닉네임</span><b data-noi18n>${esc(u.nick || T('정하지 않음'))}</b><button type="button" class="linkish" data-nick>${u.nick ? '바꾸기' : '정하기'}</button></div>
           <div class="ac-row"><span>계정</span><b class="ac-mail" data-noi18n>${icon('google-logo')}${esc(u.email || '')}</b></div>
           <p class="ac-sub">글·후기에는 닉네임만 표시됩니다. 계정 이메일은 다른 사람에게 보이지 않습니다.</p>`}
    </section>
    <section class="panel ac-sec">
      <h2>${icon('sliders-horizontal')}설정</h2>
      <div class="ac-row"><span>여권 국가</span><b data-noi18n>${pp ? esc(cname(pp)) : esc(T('고르지 않음'))}</b><button type="button" class="linkish" data-pass>바꾸기</button></div>
      <p class="ac-sub">여행경보를 이 나라 정부 기준으로 보여 줍니다.</p>
      ${langs.length ? `<div class="ac-row ac-col"><span>언어</span><div class="ac-seg wrap" role="group" data-noi18n>${langs.map(([c, n]) => `<button type="button" data-lang="${c}" class="${c === (window.__lang || 'ko') ? 'on' : ''}" aria-pressed="${c === (window.__lang || 'ko')}">${esc(n)}</button>`).join('')}</div></div>` : ''}
      ${themes.length ? `<div class="ac-row ac-col"><span>화면 모드</span><div class="ac-seg" role="group">${themes.map(t => `<button type="button" data-settheme="${t.id}" class="${t.id === theme ? 'on' : ''}" aria-pressed="${t.id === theme}">${icon(t.icon)} ${esc(t.name)}</button>`).join('')}</div></div>` : ''}
      <div class="ac-row ac-col"><span>판정 기준(모든 종목)</span><div class="ac-seg" role="group">${SKILLS.map(s => `<button type="button" data-skill="${s.id}" class="${defSkill === s.id ? 'on' : ''}" aria-pressed="${defSkill === s.id}">${esc(s.name)}</button>`).join('')}</div></div>
      <p class="ac-sub">${defSkill ? esc(SKILLS.find(s => s.id === defSkill).note) : '종목마다 다르게 골라 두었습니다. 여기서 고르면 모든 종목이 같은 기준이 됩니다.'}</p>
    </section>
    <section class="panel ac-sec"><h2>${icon('clock-counter-clockwise')}내 활동</h2>
      <a class="ac-row ac-link" href="#/settings/activity/posts"><span>내 후기·글</span><b></b>${icon('caret-right')}</a>
      <a class="ac-row ac-link" href="#/settings/activity/likes"><span>좋아요 누른 장소</span><b></b>${icon('caret-right')}</a>
      <a class="ac-row ac-link" href="#/acts/${hasTaste() ? 'edit' : 'pick'}"><span>내 취향</span><b></b>${icon('caret-right')}</a>
      <p class="ac-sub">${u ? '계정과 이 기기에서 남긴 기록입니다.' : '이 기기에서 남긴 기록입니다. 로그인하면 다른 기기에서 쓴 글도 함께 보입니다.'}</p>
    </section>
    ${c.google && u ? `<section class="panel ac-sec"><h2>${icon('bell-ringing')}알림</h2><div class="ac-push"></div><div class="ac-alerts"><p class="ac-msg">불러오는 중…</p></div></section>` : ''}
    <section class="ac-links">
      <a href="#/together/rules">${icon('shield-check')}이용 규칙 · 개인정보 처리방침</a>
      <button type="button" class="linkish" data-help>${icon('book-open')}사용법 다시 보기</button>
      <a href="#/about">${icon('info')}운영 정보</a>
      ${u ? `<button type="button" class="linkish ac-danger" data-delete>${icon('trash')}계정 삭제</button>` : ''}
    </section>`;   /* 6차: 사용법 다시 보기·운영 정보(맨 아래), 계정 삭제는 그 아래 */
  const again = () => { onAuth?.(); return renderAccount(main, { icon, placeName, langs, themes, theme, setTheme, onAuth }); };
  if (c.google && !u) googleButton(main.querySelector('.ac-google'), { onDone: again });
  main.querySelector('[data-help]')?.addEventListener('click', () => window.__openHelp?.());
  main.querySelector('[data-pass]').onclick = () => { openPassport(); const on = () => { removeEventListener('gonogo:passport', on); again(); }; addEventListener('gonogo:passport', on); };
  main.querySelectorAll('[data-settheme]').forEach(b => b.onclick = () => setTheme?.(b.dataset.settheme));
  main.querySelectorAll('[data-skill]').forEach(b => b.onclick = () => { ACTIVITIES.forEach(a => setSkill(a.id, b.dataset.skill)); again(); });
  main.querySelector('[data-nick]')?.addEventListener('click', async () => {
    const n = prompt(T('닉네임(2~20자)'), u.nick || ''); if (n == null) return;
    const r = await fetch('/api/me', { method: 'PUT', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nick: n }) });
    const j = await r.json().catch(() => ({})); if (!r.ok) alert(T(j.error || '바꾸지 못했습니다')); again();
  });
  main.querySelector('[data-logout]')?.addEventListener('click', async e => { e.currentTarget.disabled = true; await logOut(); alertsP = null; again(); });
  main.querySelector('[data-delete]')?.addEventListener('click', async () => {
    if (!confirm(T('계정을 삭제하면 계정에 저장한 설정과 알림이 모두 지워지고 되돌릴 수 없습니다. 쓴 글은 작성자 표시 없이 남습니다(글마다 지울 수 있습니다). 삭제할까요?'))) return;
    await disablePush().catch(() => {});
    const r = await fetch('/api/me', { method: 'DELETE', credentials: 'same-origin' }); if (r.ok) emptyOut('');
    if (!r.ok) alert(T('삭제하지 못했습니다. 잠시 뒤 다시 시도해 주십시오.')); await me(true); alertsP = null; again();
  });
  if (c.google && u) { paintPush(main.querySelector('.ac-push'), icon); paintAlerts(main.querySelector('.ac-alerts'), icon, placeName); }
}

async function paintPush(box, icon) {
  const st = await pushState();
  const ios = isIOS() && !standalone();
  box.innerHTML = `<div class="ac-row"><span>이 기기에서 알림 받기</span><b>${st === 'on' ? '켜짐' : st === 'denied' ? '권한 꺼짐' : st === 'unsupported' ? '안 됨' : '꺼짐'}</b>${st === 'on' ? '<button type="button" class="linkish" data-poff>끄기</button>' : st === 'off' ? '<button type="button" class="linkish" data-pon>켜기</button>' : ''}</div>
    <p class="ac-sub">${ios ? '아이폰·아이패드는 Safari 공유 단추 → "홈 화면에 추가"로 GONOGO를 연 뒤에 알림을 켤 수 있습니다.' : st === 'denied' ? '브라우저 설정에서 GONOGO 알림을 허용하면 켤 수 있습니다.' : '걸어 둔 곳이 고른 판정이 되면 정한 시간에 알려 드립니다. 같은 날은 다시 보내지 않습니다.'}</p>`;
  box.querySelector('[data-pon]')?.addEventListener('click', async e => { e.currentTarget.disabled = true; const r = await enablePush(); if (!r.ok) alert(T(r.why)); paintPush(box, icon); });
  box.querySelector('[data-poff]')?.addEventListener('click', async () => { await disablePush(); paintPush(box, icon); });
}
async function paintAlerts(box, icon) {   // 알림 목록·기준은 알림 창에서(12-13). 여기서는 요약과 여는 단추만
  const { alerts = [], max = 20 } = await myAlerts(true);
  box.innerHTML = `<p class="ac-sub">${alerts.length ? `걸어 둔 곳 ${alerts.length}/${max} · 베타 기간에는 ${max}곳까지 무료입니다.` : '아직 걸어 둔 알림이 없습니다. 장소 카드의 종 단추를 누르면 받을 판정·기간을 정해 걸 수 있습니다.'}</p>
    <button type="button" class="ac-open-al" data-openal>${icon('bell')}<span>알림 창 열기</span><small>받은 알림 · 걸어 둔 곳 · 받는 시간 · 주말 브리핑</small></button>`;
  box.querySelector('[data-openal]').onclick = () => import('./alerts.js?v=20261230184611').then(m => m.openPanel(alerts.length ? 'places' : 'inbox'));
}

// ---------- 내 활동(12-11): 내 후기·글 / 좋아요 누른 장소 ----------
const BOARD_NAME = { free: '자유게시판', trip: '장소 후기', feedback: '오류·피드백' };
const agoTxt = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.round(m / 60)}시간 전` : `${Math.round(m / 1440)}일 전`; };
export async function renderMyActivity(main, { icon, tab = 'posts', placeById = () => null }) {
  const T2 = [['posts', '내 후기·글', 'chats-circle'], ['likes', '좋아요', 'heart']];
  main.innerHTML = `<nav class="tg-tabs ac-tabs" role="tablist">${T2.map(([id, n, ic]) => `<a role="tab" href="#/settings/activity/${id}" class="${id === tab ? 'on' : ''}" aria-selected="${id === tab}">${icon(ic)}${n}</a>`).join('')}</nav><div class="ac-act"><p class="ac-msg">불러오는 중…</p></div>`;
  const box = main.querySelector('.ac-act');
  const pname = id => placeById(id)?.name || id;
  const detail = id => { const p = placeById(id); return p ? `#/detail/${encodeURIComponent(id)}/${p.acts?.[0] || ''}` : null; };
  if (tab === 'likes') {
    let dev = ''; try { dev = localStorage.getItem('ac:dev') || ''; } catch { /* */ }
    const j = dev ? await fetch(`/api/want?mine=1&dev=${encodeURIComponent(dev)}`).then(r => (r.ok ? r.json() : { likes: [] })).catch(() => ({ likes: [] })) : { likes: [] };
    const L = (j.likes || []).filter(x => placeById(x.place));
    box.innerHTML = L.length ? `<ul class="ac-list ac-big">${L.map(x => { const p = placeById(x.place); return `<li><a href="${detail(x.place)}"><span data-noi18n>${esc(p.name)}</span><small>${esc([p.region].filter(Boolean).join(' · '))}</small></a><time>${agoTxt(x.created)}</time></li>`; }).join('')}</ul>`
      : '<p class="ac-sub ac-empty">아직 좋아요를 누른 장소가 없습니다. 장소 카드의 하트를 누르면 여기에 모입니다.</p>';
    return;
  }
  let ids = []; try { ids = JSON.parse(localStorage.getItem('ac:myposts') || '[]'); } catch { /* */ }
  const j = await fetch(`/api/posts?mine=1${ids.length ? `&ids=${ids.slice(-200).join(',')}` : ''}&lang=${window.__lang || 'ko'}`, { credentials: 'same-origin' }).then(r => (r.ok ? r.json() : { posts: [] })).catch(() => ({ posts: [] }));
  const P = j.posts || [];
  box.innerHTML = P.length ? `<ul class="ac-list ac-big">${P.map(x => { const first = String(x.body || '').split('\n').find(l => l.trim()) || ''; const href = x.place && detail(x.place) ? detail(x.place) : `#/together/${x.board || 'free'}`;
      return `<li><a href="${href}" data-rv="${x.place && detail(x.place) ? 1 : ''}"><span data-noi18n>${esc(first)}</span><small>${esc(BOARD_NAME[x.board] || '')}${x.act && activityById(x.act) ? ` · ${esc(activityById(x.act).short)}` : ''}${x.place ? ` · ${esc(pname(x.place))}` : ''}</small></a><time>${agoTxt(x.created)}</time></li>`; }).join('')}</ul>`
    : '<p class="ac-sub ac-empty">아직 남긴 후기·글이 없습니다.</p>';
  box.querySelectorAll('a[data-rv="1"]').forEach(a => a.addEventListener('click', () => { try { sessionStorage.setItem('ac:t3go', 'reviews'); } catch { /* */ } }));
}

// ---------- 작은 로그인 창(12-13 사용자): '로그인' 탭·종 단추·찜 목록 권유에서 연다. 설정 화면은 로그인한 사람만 ----------
export function openLoginModal({ icon, reason = '', onDone } = {}) {
  document.querySelector('.login-pop')?.remove();
  const el = document.createElement('div'); el.className = 'login-pop'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '로그인');
  el.innerHTML = `<div class="login-card"><div class="login-ph"><img src="/img/nh/w580ef01e.jpg" alt=""><button type="button" class="login-x" aria-label="닫기">${icon('x')}</button><span><b>오늘의 카파도키아 열기구</b><small data-noi18n>John Cameron · Unsplash</small></span><em hidden></em></div>
    <div class="login-tx"><h3>${reason ? '로그인이 필요합니다' : '여행이 어디서나 이어집니다'}</h3>
    <p>${esc(reason || '좋아요와 배낭, 내 여행이 기기를 바꿔도 남고 판정이 바뀌면 알림을 받습니다.')}</p>
    <div class="ac-google login-g"></div>
    <small>로그인하지 않아도 판정과 안전 정보는 모두 볼 수 있습니다. 이메일은 다른 사람에게 보이지 않습니다.</small></div></div>`;
  const close = () => { el.remove(); removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', onKey);
  el.onclick = e => { if (e.target === el) close(); };
  el.querySelector('.login-x').onclick = close;
  document.body.append(el);
  /* 사진의 판정은 지어내지 않고 오늘 진짜 판정(없으면 안 보임) */
  window.__gonogoJudge?.('w580ef01e', '', undefined, 1).then(r => { const l = r?.days?.[0]?.level, e = el.querySelector('.login-ph em'); if (l == null || !e) return; e.textContent = l < 2 ? 'GO' : l === 2 ? T('주의') : 'NO-GO'; e.style.borderColor = l < 2 ? '#45B872' : l === 2 ? '#F2B038' : '#E5645B'; e.hidden = false; }).catch(() => {});
  // 처음 로그인(닉네임 없음)이면 닫지 않고 '닉네임 정하기' 단계로(12-13 사용자). 추천 이름을 미리 채워 '시작하기'만 눌러도 된다
  const askNick = j => new Promise(res => {
    const card = el.querySelector('.login-tx'), sug = `${T('탐험가')}${Math.floor(1000 + Math.random() * 9000)}`;
    card.innerHTML = `<h3>${esc(T('닉네임 정하기'))}</h3><p>${esc(T('글·후기에 이 이름이 표시됩니다. 나중에 설정에서 바꿀 수 있습니다.'))}</p>
      <form class="login-nick"><input name="nick" maxlength="20" required value="${esc(sug)}" aria-label="닉네임" autocomplete="nickname"><button class="tg-btn primary" type="submit">${esc(T('시작하기'))}</button></form>
      <p class="ac-msg" role="status"></p><button type="button" class="linkish login-skip">${esc(T('나중에 정하기'))}</button>`;
    const f = card.querySelector('form'), msg = card.querySelector('.ac-msg');
    f.nick.focus(); f.nick.select();
    f.onsubmit = async e => {
      e.preventDefault(); msg.textContent = '';
      const r = await fetch('/api/me', { method: 'PUT', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nick: f.nick.value }) });
      const jj = await r.json().catch(() => ({}));
      if (!r.ok) { msg.textContent = T(jj.error || '바꾸지 못했습니다'); return; }
      await me(true); res();
    };
    card.querySelector('.login-skip').onclick = () => res();
  });
  googleButton(el.querySelector('.login-g'), { onDone: async j => { if (!j?.nick) await askNick(j); close(); await onDone?.(j); } }).then(ok => { if (!ok) el.querySelector('.login-g').innerHTML = `<p class="ac-msg">${esc(T('로그인을 준비하고 있습니다'))}</p>`; });
  return close;
}

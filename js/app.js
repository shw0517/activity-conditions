// 화면 흐름: 앱 이름 → 장소로 볼까/활동으로 볼까 → 목록 → 장소×활동 상세(날짜·시간·근거)
// 모양(시안)은 looks/*.css 가 맡는다. 구조는 같고 색·글꼴·단계 표현만 바뀐다.
import { PLACES, placeById } from './places.js';
import { ACTIVITIES, activityById } from './activities/index.js';
import { fetchConditions, SOURCE_CREDIT } from './sources/openmeteo.js';
import { derive, buildDays, nextSummary, bestWindow, LEVELS, local, hhmm } from './engine/engine.js';
import { nightSummary, moonPhaseName } from './engine/astro.js';

const APP_NAME = '액티비티 조건';   // 가칭
const $app = document.getElementById('app');
const FRESH_MIN = 60;

// ---------- 저장(브라우저에만, 실패해도 앱은 돈다) ----------
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('ac:' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('ac:' + k, JSON.stringify(v)); } catch { /* 저장 못 해도 괜찮다 */ } },
};

// ---------- 시안 고르기: ?look=chart|night|swiss, 고른 건 기억한다 ----------
export const LOOKS = [
  { id: 'chart', name: 'A 해도' },
  { id: 'night', name: 'B 야간 계기' },
  { id: 'swiss', name: 'C 숫자판' },
];
function applyLook(id) {
  const look = LOOKS.find(l => l.id === id) ? id : 'chart';
  document.documentElement.dataset.look = look;
  document.getElementById('look').href = `looks/${look}.css`;
  store.set('look', look);
}
applyLook(new URLSearchParams(location.search).get('look') || store.get('look'));

// ---------- 자료 받기: 1시간 안이면 저장본, 실패하면 저장본으로 버틴다(현장엔 신호가 없다) ----------
const memo = new Map();
function loadPlace(place) {
  if (memo.has(place.id)) return memo.get(place.id);
  const p = (async () => {
    const cached = store.get('data:' + place.id);
    if (cached && Date.now() - cached.fetchedAt < FRESH_MIN * 60e3) return derive({ ...cached, offline: false });
    try {
      const data = await fetchConditions(place);
      store.set('data:' + place.id, data);
      return derive(data);
    } catch (e) {
      if (cached) return derive({ ...cached, offline: true });
      throw e;
    }
  })();
  memo.set(place.id, p);
  p.catch(() => memo.delete(place.id));
  return p;
}

const fits = (a, p) => a.ready && (!a.needsSea || p.sea);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const icon = name => `<i class="ph ph-${name}" aria-hidden="true"></i>`;
const lv = (n, text) => `<span class="lv" data-lv="${n}">${esc(text ?? LEVELS[n].name)}</span>`;
const dayLabel = L => `${L.m}/${L.d} ${L.wd}`;
const ago = ms => { const m = Math.round((Date.now() - ms) / 60e3); return m < 60 ? `${m}분 전` : `${Math.round(m / 60)}시간 전`; };
const skeleton = n => `<div class="skel">${'<span></span>'.repeat(n)}</div>`;

function frame(title, body, { back = '#/choose', kicker = '' } = {}) {
  $app.innerHTML = `
    <header class="bar">
      ${back ? `<a class="back" href="${back}" aria-label="뒤로">${icon('arrow-left')}</a>` : `<span class="brand">${APP_NAME}</span>`}
      <div class="title">${kicker ? `<small>${esc(kicker)}</small>` : ''}<h1>${esc(title)}</h1></div>
      <a class="mode" href="#/choose" aria-label="보기 방식 바꾸기">${icon('compass')}</a>
    </header>
    <main>${body}</main>
    <footer class="foot">
      <p>정보 제공용 추정이야. 안전 판단의 단독 근거로 쓰지 마.</p>
      <p><a href="${SOURCE_CREDIT.url}" target="_blank" rel="noopener">${SOURCE_CREDIT.text}</a>, 천체 계산 astronomy-engine (MIT)</p>
      <nav class="looks" aria-label="디자인 시안">${LOOKS.map(l => `<button data-look="${l.id}" class="${document.documentElement.dataset.look === l.id ? 'on' : ''}">${l.name}</button>`).join('')}</nav>
    </footer>`;
  $app.querySelectorAll('[data-look]').forEach(b => b.addEventListener('click', () => { applyLook(b.dataset.look); route(); }));
}

// ---------- 화면들 ----------
function splash() {
  $app.innerHTML = `<div class="splash"><h1>${APP_NAME}</h1><p>오늘, 거기서, 할 만한가</p></div>`;
  const mode = store.get('mode');
  setTimeout(() => { location.hash = mode === 'activity' ? '#/activities' : mode === 'place' ? '#/places' : '#/choose'; }, 900);
}

function choose() {
  frame('어떻게 볼까', `
    <div class="choose">
      <a class="big" href="#/places">${icon('map-pin')}<b>장소로 보기</b><small>여기서 지금 뭐 하기 좋나</small></a>
      <a class="big" href="#/activities">${icon('compass')}<b>활동으로 보기</b><small>이 활동, 어디가 좋나</small></a>
    </div>`, { back: null });
}

function placeRows(list, render) {
  return `<ul class="rows">${list.map(p => `
    <li><a href="${render(p)}">
      <div class="who"><b>${esc(p.name)}</b><small>${esc(p.region)}</small></div>
      <div class="chips" data-place="${p.id}">${skeleton(2)}</div>
    </a></li>`).join('')}</ul>`;
}

function places() {
  frame('장소', placeRows(PLACES, p => `#/place/${p.id}`), { back: '#/choose' });
  PLACES.forEach(async p => {
    const el = $app.querySelector(`[data-place="${p.id}"]`);
    try {
      const data = await loadPlace(p);
      el.innerHTML = ACTIVITIES.filter(a => fits(a, p)).map(a => {
        const s = nextSummary(a, data, p);
        return s ? `<span class="chip" data-lv="${s.best.level}">${icon(a.icon)}${LEVELS[s.best.level].name}</span>` : '';
      }).join('');
    } catch { el.innerHTML = '<span class="muted">자료를 못 받았어</span>'; }
  });
}

async function place(id) {
  const p = placeById(id);
  if (!p) return (location.hash = '#/places');
  frame(p.name, `<div id="cards">${skeleton(3)}</div>`, { back: '#/places', kicker: p.region });
  try {
    const data = await loadPlace(p);
    const ready = ACTIVITIES.filter(a => fits(a, p));
    const rest = ACTIVITIES.filter(a => !fits(a, p));
    document.getElementById('cards').innerHTML = `
      ${status(data)}
      <div class="acts">${ready.map(a => {
        const s = nextSummary(a, data, p);
        const b = s?.best;
        return `<a class="act" href="#/detail/${p.id}/${a.id}">
          <div class="act-h">${icon(a.icon)}<b>${esc(a.name)}</b>${b ? lv(b.level) : ''}</div>
          ${b ? `<p>${dayLabel(s.day.label)} <strong>${hhmm(b.from, data.offset)}~${hhmm(b.to, data.offset)}</strong> 가장 나아</p>` : '<p class="muted">볼 시간이 없어</p>'}
        </a>`;
      }).join('')}</div>
      <h3 class="sub">준비 중</h3>
      <div class="planned">${rest.map(a => `<span title="${esc(a.note || '')}">${icon(a.icon)}${esc(a.short)}</span>`).join('')}</div>`;
  } catch (e) { document.getElementById('cards').innerHTML = `<p class="err">${esc(e.message)}</p>`; }
}

function activities() {
  frame('활동', `<ul class="rows">${ACTIVITIES.map(a => a.ready ? `
    <li><a href="#/activity/${a.id}"><div class="who">${icon(a.icon)}<b>${esc(a.name)}</b></div>${icon('caret-right')}</a></li>` : `
    <li class="off"><div class="who">${icon(a.icon)}<b>${esc(a.name)}</b><small>준비 중: ${esc(a.note)}</small></div></li>`).join('')}</ul>`, { back: '#/choose' });
}

function activity(id) {
  const a = activityById(id);
  if (!a || !a.ready) return (location.hash = '#/activities');
  const ps = PLACES.filter(p => fits(a, p));
  frame(a.name, placeRows(ps, p => `#/detail/${p.id}/${a.id}`), { back: '#/activities', kicker: '활동' });
  ps.forEach(async p => {
    const el = $app.querySelector(`[data-place="${p.id}"]`);
    try {
      const data = await loadPlace(p);
      const s = nextSummary(a, data, p);
      el.innerHTML = s ? `${lv(s.best.level)}<small>${dayLabel(s.day.label)} ${hhmm(s.best.from, data.offset)}부터</small>` : '';
    } catch { el.innerHTML = '<span class="muted">못 받음</span>'; }
  });
}

function status(data) {
  return `<p class="status">${data.offline ? '신호가 없어 저장본을 보여 줘. ' : ''}${ago(data.fetchedAt)} 받은 자료, ${esc(data.timezone)} 현지 시각</p>`;
}

async function detail(pid, aid) {
  const p = placeById(pid), a = activityById(aid);
  if (!p || !a) return (location.hash = '#/choose');
  const backTo = store.get('mode') === 'activity' ? `#/activity/${a.id}` : `#/place/${p.id}`;
  frame(p.name, `<div id="d">${skeleton(4)}</div>`, { back: backTo, kicker: a.name });
  let data;
  try { data = await loadPlace(p); } catch (e) { document.getElementById('d').innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
  const days = buildDays(a, data, p);
  const night = a.window.to <= a.window.from;
  let di = 0, hi = null;

  const render = () => {
    const day = days[di];
    // 오늘은 이미 지난 시간을 빼고 "가장 나은 때"를 다시 고른다
    const ahead = day.hours.filter(x => x.ms + 3600e3 > Date.now());
    const best = ahead.length ? bestWindow(ahead) : day.best;
    if (hi == null) hi = Math.max(0, day.hours.findIndex(x => x.ms === best.from));
    const h = day.hours[Math.min(hi, day.hours.length - 1)];
    const L = local(h.ms, data.offset);
    document.getElementById('d').innerHTML = `
      <section class="now" data-lv="${h.level}">
        <div class="now-when">${dayLabel(L)} ${L.h}시에 가면</div>
        <div class="now-verdict">${LEVELS[h.level].name}</div>
        <div class="now-best">가장 나은 때 <strong>${hhmm(best.from, data.offset)}~${hhmm(best.to, data.offset)}</strong> ${LEVELS[best.level].name}, ${best.count}시간</div>
      </section>
      <div class="days" role="tablist">${days.map((d, k) => `
        <button class="day ${k === di ? 'on' : ''}" data-day="${k}" role="tab" aria-selected="${k === di}">
          <span>${k === 0 ? (night ? '오늘 밤' : '오늘') : dayLabel(d.label)}</span>
          <i data-lv="${d.best.level}"></i>
        </button>`).join('')}</div>
      <div class="timeline" style="--n:${day.hours.length}">${day.hours.map((x, k) => `
        <button class="hr ${k === hi ? 'on' : ''} ${x.ms + 3600e3 < Date.now() ? 'past' : ''}" data-hr="${k}" data-lv="${x.level}"
          aria-label="${local(x.ms, data.offset).h}시 ${LEVELS[x.level].name}"><span>${local(x.ms, data.offset).h}</span></button>`).join('')}</div>
      <section class="why">
        <h2>왜 이렇게 봤나</h2>
        <ul>${h.checks.slice().sort((x, y) => y.level - x.level).map(c => `<li><i data-lv="${c.level}"></i>${esc(c.text)}</li>`).join('')}</ul>
      </section>
      <section class="metrics">${a.metrics.map(m => {
        const v = data.v[m.key]?.[h.i];
        const sub = m.sub ? m.sub(data.v, h.i) : '';
        return `<div><small>${m.label}</small><b>${m.fmt(v)}<em>${m.unit}</em></b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
      }).join('')}</section>
      ${a.id === 'astrophoto' ? nightBox(day, data, p) : ''}
      ${status(data)}
      <p class="criteria">기준: ${criteria(a)}</p>`;
    document.querySelectorAll('[data-day]').forEach(b => b.onclick = () => { di = +b.dataset.day; hi = null; render(); });
    document.querySelectorAll('[data-hr]').forEach(b => b.onclick = () => { hi = +b.dataset.hr; render(); });
  };
  render();
}

function nightBox(day, data, p) {
  const n = nightSummary(day.hours[0].ms - 6 * 3600e3, p.lat, p.lon);
  const t = ms => hhmm(ms, data.offset);
  return `<section class="nightbox">
    <h2>이 밤</h2>
    <dl>
      <div><dt>해 짐</dt><dd>${t(n.sunset)}</dd></div>
      <div><dt>완전히 어두워짐</dt><dd>${t(n.dusk)}</dd></div>
      <div><dt>밝아지기 시작</dt><dd>${t(n.dawn)}</dd></div>
      <div><dt>달 뜸, 짐</dt><dd>${t(n.moonrise)}, ${t(n.moonset)}</dd></div>
      <div><dt>달 밝기</dt><dd>${Math.round(n.illum * 100)}% ${moonPhaseName(n.phaseDeg)}</dd></div>
    </dl></section>`;
}

function criteria(a) {
  if (a.id === 'diving') return '파도 0.5/1.0/1.5m, 바람 5/8/11m/s, 해류 0.25/0.5m/s, 지난 48시간 비 10/30mm. 처음 잡은 값이라 고칠 거야.';
  if (a.id === 'astrophoto') return '구름 15/35/60%, 달 밝기 20/50%, 기온-이슬점 3/1.5°, 시정 10/5km, 바람 8/12m/s. 처음 잡은 값이라 고칠 거야.';
  return '';
}

// ---------- 길 찾기 ----------
function route() {
  const [, r, x, y] = (location.hash || '#/').split('/');
  window.scrollTo(0, 0);
  if (!r) return splash();
  if (r === 'choose') return choose();
  if (r === 'places') { store.set('mode', 'place'); return places(); }
  if (r === 'place') return place(x);
  if (r === 'activities') { store.set('mode', 'activity'); return activities(); }
  if (r === 'activity') return activity(x);
  if (r === 'detail') return detail(x, y);
  return choose();
}
window.addEventListener('hashchange', route);
route();

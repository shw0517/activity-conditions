// 화면 흐름: 앱 이름 → 장소(지도)로 볼까/활동으로 볼까 → 상세(결론 → 관문별 근거 → 그림)
// 앱 화면 글은 정보 전달용이다: 결론은 "~입니다"체, 근거는 개조식.
import { PLACES, placeById, pointId } from './places.js';
import { ACTIVITIES, activityById } from './activities/index.js';
import { fetchConditions, SOURCE_CREDIT } from './sources/openmeteo.js';
import { derive, buildDays, nextSummary, bestWindow, summarize, LEVELS, local, hhmm } from './engine/engine.js';
import { lineChart, compass, tideChart, skyChart, nightFacts } from './ui/graphics.js';
import { mountMap } from './ui/map.js';

const APP_NAME = '액티비티 조건';   // 가칭
const $app = document.getElementById('app');
const FRESH_MIN = 60;
const CACHE = 'data3:';

// ---------- 저장(브라우저에만, 실패해도 앱은 돈다) ----------
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('ac:' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('ac:' + k, JSON.stringify(v)); } catch { /* 저장 못 해도 괜찮다 */ } },
};

// ---------- 화면 모드(맨 위 탭) ----------
const LOOKS = [
  { id: 'day', name: '주간', file: 'chart', hint: '밝은 곳에서 읽기 좋은 기본 화면' },
  { id: 'night', name: '야간(적색광)', file: 'night', hint: '어둠에 적응한 눈을 지키는 붉은 화면' },
  { id: 'contrast', name: '고대비', file: 'swiss', hint: '큰 글씨, 강한 대비' },
];
const OLD = { chart: 'day', swiss: 'contrast' };
function applyLook(id) {
  id = OLD[id] || id;
  const look = LOOKS.find(l => l.id === id) || LOOKS[0];
  document.documentElement.dataset.look = look.file;
  document.documentElement.dataset.mode = look.id;
  document.getElementById('look').href = `looks/${look.file}.css`;
  store.set('look', look.id);
}
applyLook(new URLSearchParams(location.search).get('look') || store.get('look'));
const currentLook = () => document.documentElement.dataset.mode;

// ---------- 자료 받기: 1시간 안이면 저장본, 실패하면 저장본으로 버틴다(현장엔 신호가 없다) ----------
const memo = new Map();
function loadPlace(place) {
  if (memo.has(place.id)) return memo.get(place.id);
  const p = (async () => {
    const cached = store.get(CACHE + place.id);
    if (cached && Date.now() - cached.fetchedAt < FRESH_MIN * 60e3) return derive({ ...cached, offline: false });
    try {
      const data = await fetchConditions(place);
      if (!place.custom) store.set(CACHE + place.id, data);
      return derive(data);
    } catch (e) {
      if (cached) return derive({ ...cached, offline: true });
      throw new Error('자료를 받지 못했습니다. 연결을 확인해 주십시오.');
    }
  })();
  memo.set(place.id, p);
  p.catch(() => memo.delete(place.id));
  return p;
}

// 바다가 필요한 활동은 바다 자료가 있는 곳에서만
const fits = (a, p, data) => a.ready && (!a.needsSea || (data ? data.sea : p.sea !== false));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const icon = name => `<i class="ph ph-${name}" aria-hidden="true"></i>`;
const lv = (n, text) => `<span class="lv" data-lv="${n}">${esc(text ?? LEVELS[n].name)}</span>`;
const dayLabel = L => `${L.m}/${L.d} ${L.wd}`;
const ago = ms => { const m = Math.round((Date.now() - ms) / 60e3); return m < 60 ? `${m}분 전` : `${Math.round(m / 60)}시간 전`; };
const skeleton = n => `<div class="skel">${'<span></span>'.repeat(n)}</div>`;

function frame(title, body, { back = '#/choose', kicker = '', wide = false } = {}) {
  $app.innerHTML = `
    <header class="bar">
      ${back ? `<a class="back" href="${back}" aria-label="뒤로">${icon('arrow-left')}</a>` : `<span class="brand">${APP_NAME}</span>`}
      <div class="title">${kicker ? `<small>${esc(kicker)}</small>` : ''}<h1>${esc(title)}</h1></div>
      <a class="mode" href="#/choose" aria-label="보기 방식 바꾸기">${icon('compass')}</a>
    </header>
    <nav class="looks" aria-label="화면 모드">${LOOKS.map(l => `<button data-look="${l.id}" class="${currentLook() === l.id ? 'on' : ''}" title="${l.hint}">${l.name}</button>`).join('')}</nav>
    <main class="${wide ? 'wide' : ''}">${body}</main>
    <footer class="foot">
      <p>정보 제공용 추정치입니다. 안전 판단의 단독 근거로 사용하지 마십시오.</p>
      <p><a href="${SOURCE_CREDIT.url}" target="_blank" rel="noopener">${SOURCE_CREDIT.text}</a>, 천체 계산 astronomy-engine (MIT), 지도 OpenFreeMap · OpenMapTiles · OpenStreetMap, 위성 NASA GIBS</p>
    </footer>`;
  $app.querySelectorAll('[data-look]').forEach(b => b.addEventListener('click', () => { applyLook(b.dataset.look); route(); }));
}

// ---------- 화면들 ----------
function splash() {
  $app.innerHTML = `<div class="splash"><h1>${APP_NAME}</h1><p>장소와 시간별 활동 조건</p></div>`;
  const mode = store.get('mode');
  setTimeout(() => { location.hash = mode === 'activity' ? '#/activities' : mode === 'place' ? '#/places' : '#/choose'; }, 900);
}

function choose() {
  frame('보기 방식 선택', `
    <div class="choose">
      <a class="big" href="#/places">${icon('map-pin')}<b>장소로 보기</b><small>지도에서 지점을 골라 할 수 있는 활동과 조건을 봅니다</small></a>
      <a class="big" href="#/activities">${icon('compass')}<b>활동으로 보기</b><small>활동을 골라 장소별 조건을 비교합니다</small></a>
    </div>`, { back: null });
}

// 장소로 보기: 지도 + 찍은 지점 요약 + 등록 장소 목록
async function places() {
  frame('장소', `
    <div class="mapwrap"><div id="map" class="map"></div>
      <div class="maplayers" role="group" aria-label="지도 겹치기">
        <button data-layer="" class="on">지도</button><button data-layer="sat">위성</button><button data-layer="lights">야간 불빛</button>
      </div>
    </div>
    <p class="hint">지도에서 아무 지점이나 누르면 그 지점의 조건을 계산합니다.</p>
    <section id="pick" class="pick" hidden></section>
    <h3 class="sub">등록된 장소</h3>
    ${placeRows(PLACES, p => `#/place/${p.id}`)}`, { back: '#/choose', wide: true });
  fillPlaceChips(PLACES);
  const pickEl = document.getElementById('pick');
  const onPick = async ({ lat, lon, place }) => {
    const p = place || placeById(pointId(lat, lon));
    pickEl.hidden = false;
    pickEl.innerHTML = `<div class="pick-h"><b>${esc(p.name)}</b><small>${esc(p.region)}</small></div>${skeleton(2)}`;
    try {
      const data = await loadPlace(p);
      const acts = ACTIVITIES.filter(a => fits(a, p, data));
      pickEl.innerHTML = `<div class="pick-h"><b>${esc(p.name)}</b><small>${esc(p.region)} · ${data.sea ? '바다 자료 있음' : '육지(바다 자료 없음)'}</small></div>
        <div class="acts">${acts.map(a => actCard(a, p, data)).join('') || '<p class="muted">이 지점에서 계산할 수 있는 활동이 아직 없습니다.</p>'}</div>`;
    } catch (e) { pickEl.innerHTML = `<p class="err">${esc(e.message)}</p>`; }
  };
  try {
    const m = await mountMap(document.getElementById('map'), { places: PLACES, look: currentLook(), onPick });
    document.querySelectorAll('[data-layer]').forEach(b => b.onclick = () => {
      document.querySelectorAll('[data-layer]').forEach(x => x.classList.toggle('on', x === b));
      m.setLayer(b.dataset.layer);
    });
  } catch (e) { document.getElementById('map').innerHTML = `<p class="err">${esc(e.message)}</p>`; }
}

function placeRows(list, href) {
  return `<ul class="rows">${list.map(p => `
    <li><a href="${href(p)}">
      <div class="who"><b>${esc(p.name)}</b><small>${esc(p.region)}</small></div>
      <div class="chips" data-place="${p.id}">${skeleton(2)}</div>
    </a></li>`).join('')}</ul>`;
}

function fillPlaceChips(list, only) {
  list.forEach(async p => {
    const el = $app.querySelector(`[data-place="${p.id}"]`);
    try {
      const data = await loadPlace(p);
      const acts = only ? [only] : ACTIVITIES.filter(a => fits(a, p, data));
      el.innerHTML = acts.map(a => {
        const s = nextSummary(a, data, p);
        if (!s) return '';
        return only ? `${lv(s.best.level, a.verdicts[s.best.level])}<small>${dayLabel(s.day.label)} ${hhmm(s.best.from, data.offset)}부터</small>`
          : `<span class="chip" data-lv="${s.best.level}">${icon(a.icon)}${a.verdicts[s.best.level]}</span>`;
      }).join('');
    } catch { el.innerHTML = '<span class="muted">자료 없음</span>'; }
  });
}

function actCard(a, p, data) {
  const s = nextSummary(a, data, p);
  const b = s?.best;
  return `<a class="act" href="#/detail/${p.id}/${a.id}">
    <div class="act-h">${icon(a.icon)}<b>${esc(a.name)}</b>${b ? lv(b.level, a.verdicts[b.level]) : ''}</div>
    ${b ? `<p>최적 시간: ${dayLabel(s.day.label)} <strong>${hhmm(b.from, data.offset)}~${hhmm(b.to, data.offset)}</strong></p>` : '<p class="muted">볼 수 있는 시간이 없습니다.</p>'}
  </a>`;
}

async function place(id) {
  const p = placeById(id);
  if (!p) return (location.hash = '#/places');
  frame(p.name, `<div id="cards">${skeleton(3)}</div>`, { back: '#/places', kicker: p.region });
  try {
    const data = await loadPlace(p);
    const ready = ACTIVITIES.filter(a => fits(a, p, data));
    const rest = ACTIVITIES.filter(a => !fits(a, p, data));
    document.getElementById('cards').innerHTML = `
      ${status(data)}
      <div class="acts">${ready.map(a => actCard(a, p, data)).join('')}</div>
      <h3 class="sub">준비 중인 활동</h3>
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
  fillPlaceChips(ps, a);
}

function status(data) {
  return `<p class="status">${data.offline ? '연결이 없어 저장된 자료를 표시합니다. ' : ''}${ago(data.fetchedAt)} 받은 자료 · ${esc(data.timezone)} 현지 시각</p>`;
}

// ---------- 상세: 결론 → 날짜·시간 → 관문별 근거 → 그림 ----------
async function detail(pid, aid) {
  const p = placeById(pid), a = activityById(aid);
  if (!p || !a) return (location.hash = '#/choose');
  const backTo = store.get('mode') === 'activity' ? `#/activity/${a.id}` : p.custom ? '#/places' : `#/place/${p.id}`;
  frame(p.name, `<div id="d">${skeleton(4)}</div>`, { back: backTo, kicker: a.name });
  let data;
  try { data = await loadPlace(p); } catch (e) { document.getElementById('d').innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
  const pl = { ...p, sea: data.sea };
  const days = buildDays(a, data, pl);
  if (!days.length) { document.getElementById('d').innerHTML = '<p class="muted">계산할 시간이 없습니다.</p>'; return; }
  const night = a.window.to <= a.window.from;
  let di = 0, hi = null;

  const render = () => {
    const day = days[di];
    const ahead = day.hours.filter(x => x.ms + 3600e3 > Date.now());
    const best = ahead.length ? bestWindow(ahead) : day.best;
    if (hi == null) hi = Math.max(0, day.hours.findIndex(x => x.ms === best.from));
    const h = day.hours[Math.min(hi, day.hours.length - 1)];
    const L = local(h.ms, data.offset);
    const sum = summarize(a, h, day.hours, data.offset);
    document.getElementById('d').innerHTML = `
      <section class="now" data-lv="${h.level}">
        <div class="now-when">${dayLabel(L)} ${L.h}시 기준</div>
        <div class="now-verdict">${sum.verdict}</div>
        <p class="now-text">${esc(sum.text)}</p>
        ${sum.lines ? `<ol class="now-lines">${sum.lines.map(l => `<li data-lv="${l.level}"><b>${l.gate}</b><span>${esc(l.text)}</span></li>`).join('')}</ol>` : ''}
        <div class="now-best">${best.level >= 3 ? `이 날은 ${a.verdicts[3]} 상태가 이어집니다. 다른 날짜를 확인하십시오.`
          : `이 날 최적 시간: <strong>${hhmm(best.from, data.offset)}~${hhmm(best.to, data.offset)}</strong> (${a.verdicts[best.level]}, ${best.count}시간)`}</div>
      </section>
      <div class="days" role="tablist">${days.map((d, k) => `
        <button class="day ${k === di ? 'on' : ''}" data-day="${k}" role="tab" aria-selected="${k === di}">
          <span>${k === 0 ? (night ? '오늘 밤' : '오늘') : dayLabel(d.label)}</span>
          <i data-lv="${d.best.level}"></i>
        </button>`).join('')}</div>
      <div class="timeline" style="--n:${day.hours.length}">${day.hours.map((x, k) => `
        <button class="hr ${k === hi ? 'on' : ''} ${x.ms + 3600e3 < Date.now() ? 'past' : ''}" data-hr="${k}" data-lv="${x.level}" ${x.blockedAt === 0 ? 'data-block="1"' : ''}
          aria-label="${local(x.ms, data.offset).h}시 ${a.verdicts[x.level]}"><span>${local(x.ms, data.offset).h}</span></button>`).join('')}</div>
      <p class="legend-line"><i class="k-block"></i>빗금: 첫 관문(${a.gates[0].name})에서 막힌 시간</p>

      <section class="gates">
        ${h.gates.map((g, k) => {
          const skipped = h.blockedAt >= 0 && k > h.blockedAt;
          const state = g.level >= 3 ? '미충족' : g.level === 2 ? '주의' : g.level === 1 ? '참고' : '통과';
          return `<details class="gate" data-lv="${g.level}" ${skipped ? '' : 'open'}>
            <summary><span class="gate-n">${k + 1}</span><b>${g.name}</b><span class="gate-s">${state}</span>${skipped ? '<small>앞 관문에서 막혀 참고용</small>' : ''}</summary>
            <ul>${g.items.map(it => `<li data-lv="${it.level}"><div class="it-h"><i></i><b>${esc(it.label)}</b><span>${esc(it.value)}</span></div><p>${esc(it.effect)}</p></li>`).join('')}</ul>
          </details>`;
        }).join('')}
      </section>

      <section class="figs">
        ${a.id === 'astrophoto' ? skyChart(h.ms, pl, data.offset) : ''}
        ${a.charts.map(c => lineChart(c, day.hours, data, hi)).join('')}
        ${a.id === 'diving' && data.sea ? compass(data, h.i) : ''}
        ${a.id === 'diving' && data.sea ? tideChart(day.hours, data, hi, pl) : ''}
        ${a.id === 'astrophoto' ? nightFacts(day, data, pl, hhmm) : ''}
      </section>
      ${status(data)}
      <p class="criteria">${criteria(a)}</p>`;
    document.querySelectorAll('[data-day]').forEach(b => b.onclick = () => { di = +b.dataset.day; hi = null; render(); });
    document.querySelectorAll('[data-hr]').forEach(b => b.onclick = () => { hi = +b.dataset.hr; render(); });
  };
  render();
}

function criteria(a) {
  if (a.id === 'diving') return '판정 기준(초기값): 강수 시간당 0.3mm 또는 확률 60% 이상이면 입수 비권장. 파도 0.5/1.0/1.5m, 바람 5/8m/s, 해류 0.25/0.5m/s, 지난 48시간 강수 10/30mm.';
  if (a.id === 'astrophoto') return '판정 기준(초기값): 구름 15/35/60%, 달 밝기 20/50%, 기온-이슬점 차 3/1.5°C, 시정 10/5km, 바람 8/12m/s.';
  return '';
}

// ---------- 길 찾기 ----------
function route() {
  const [, r, x, y] = (location.hash || '#/').split('/');
  window.scrollTo(0, 0);
  if (!r) return splash();
  if (r === 'choose') return choose();
  if (r === 'places') { store.set('mode', 'place'); return places(); }
  if (r === 'place') return place(decodeURIComponent(x));
  if (r === 'activities') { store.set('mode', 'activity'); return activities(); }
  if (r === 'activity') return activity(x);
  if (r === 'detail') return detail(decodeURIComponent(x), y);
  return choose();
}
window.addEventListener('hashchange', route);
route();

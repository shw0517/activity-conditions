// 화면 흐름: 앱 이름 → 장소(지도)로 볼까/활동으로 볼까 → 상세(판정 → 시간 프로필 → 관문별 근거 → 그림)
// 앱 화면 글은 정보 전달용이다: 결론은 "~입니다"체, 근거는 개조식.
import { PLACES, placeById, pointId } from './places.js?v=20261201161057';
import { ACTIVITIES, activityById } from './activities/index.js?v=20261201161057';
import { fetchConditions, SOURCE_CREDIT } from './sources/openmeteo.js?v=20261201161057';
import { derive, buildDays, nextSummary, bestWindow, summarize, LEVELS, local, hhmm } from './engine/engine.js?v=20261201161057';
import { lineChart, compass, tideChart, skyChart, nightFacts } from './ui/graphics.js?v=20261201161057';
import { mountMap, latestCloudTime } from './ui/map.js?v=20261201161057';
import { openViewer } from './ui/viewer.js?v=20261201161057';
import { moonPos, gcPos } from './engine/astro.js?v=20261201161057';

const APP_NAME = '액티비티 조건';   // 가칭
const BUILD = '20261201161057';   // tools/stamp.py 가 올릴 때마다 바꾼다

// 새 버전 확인: 폰이 옛 파일을 들고 있으면 알리고, 누르면 새 주소로 다시 연다(주소가 바뀌면 새로 받는다)
if (BUILD !== 'dev') fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' }).then(r => r.json()).then(({ v }) => {
  if (v === BUILD) return;
  const b = document.createElement('button');
  b.className = 'update-bar'; b.textContent = '새 버전이 있습니다. 눌러서 새로고침';
  b.onclick = () => location.replace(`${location.pathname}?v=${v}${location.hash}`);
  document.body.appendChild(b);
}).catch(() => {});
const $app = document.getElementById('app');
const FRESH_MIN = 60;
const CACHE = 'data3:';

// ---------- 저장(브라우저에만, 실패해도 앱은 돈다) ----------
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('ac:' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('ac:' + k, JSON.stringify(v)); } catch { /* 저장 못 해도 괜찮다 */ } },
};

// ---------- 화면 모드: 자동(기기 설정) → 라이트 → 다크 ----------
const THEMES = [
  { id: 'auto', name: '자동', icon: 'circle-half' },
  { id: 'light', name: '라이트', icon: 'sun' },
  { id: 'dark', name: '다크', icon: 'moon' },
];
const theme = () => store.get('theme') || 'auto';
function setTheme(id) {
  store.set('theme', id);
  if (id === 'auto') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = id;
}
const isDark = () => theme() === 'dark' || (theme() === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);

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

const fits = (a, p, data) => a.ready && (!a.needsSea || (data ? data.sea : p.sea !== false));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const icon = name => `<i class="ph ph-${name}" aria-hidden="true"></i>`;
const badge = (n, text) => `<span class="badge" data-lv="${n}">${esc(text)}</span>`;
const LV_ICON = ['check-circle', 'info', 'warning', 'x-circle'];
const GATE_STATE = ['통과', '참고', '주의', '미충족'];
const dayLabel = L => `${L.m}/${L.d}(${L.wd})`;
const ago = ms => { const m = Math.round((Date.now() - ms) / 60e3); return m < 1 ? '방금' : m < 60 ? `${m}분 전` : `${Math.round(m / 60)}시간 전`; };
const skeleton = n => `<div class="skel">${'<span></span>'.repeat(n)}</div>`;

function frame(title, body, { back = '#/choose', sub = '', wide = false } = {}) {
  const t = THEMES.find(x => x.id === theme());
  const next = THEMES[(THEMES.indexOf(t) + 1) % THEMES.length];
  $app.innerHTML = `
    <header class="bar">
      ${back ? `<a class="icon-btn" href="${back}" aria-label="뒤로">${icon('arrow-left')}</a>` : `<span class="brand">${APP_NAME}</span>`}
      ${back ? `<div class="title"><h1>${esc(title)}</h1>${sub ? `<small>${esc(sub)}</small>` : ''}</div>` : ''}
      <button class="icon-btn" id="theme" aria-label="화면 모드: ${t.name}. 누르면 ${next.name}" title="화면 모드: ${t.name}">${icon(t.icon)}</button>
    </header>
    <main class="${wide ? 'wide' : ''}">${body}</main>
    <footer class="foot">
      <p>정보 제공용 추정치입니다. 안전 판단의 단독 근거로 사용하지 마십시오.</p>
      <p>자료: <a href="${SOURCE_CREDIT.url}" target="_blank" rel="noopener">${SOURCE_CREDIT.text}</a> · 천체 계산 astronomy-engine · 지도 OpenFreeMap, OpenMapTiles, OpenStreetMap · 위성 We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS) · 구름 위성 JMA Himawari(가공), NOAA GOES · 열대저기압 GDACS (EC JRC) · 지형 Mapzen Terrain Tiles</p>
    </footer>`;
  document.getElementById('theme').onclick = () => { setTheme(next.id); route(); };
}

// ---------- 화면들 ----------
function splash() {
  $app.innerHTML = `<div class="splash"><h1>${APP_NAME}</h1><p>장소와 시간별 활동 조건</p></div>`;
  const mode = store.get('mode');
  setTimeout(() => { location.hash = mode === 'activity' ? '#/activities' : mode === 'place' ? '#/places' : '#/choose'; }, 800);
}

function choose() {
  frame(APP_NAME, `
    <ul class="list panel">
      <li><a href="#/places"><span class="lead">${icon('map-trifold')}</span><span class="txt"><b>장소로 보기</b><small>지도에서 지점을 골라 가능한 활동과 조건을 확인합니다</small></span>${icon('caret-right')}</a></li>
      <li><a href="#/activities"><span class="lead">${icon('list-bullets')}</span><span class="txt"><b>활동으로 보기</b><small>활동을 골라 장소별 조건을 비교합니다</small></span>${icon('caret-right')}</a></li>
    </ul>`, { back: null });
}

async function places() {
  frame('장소', `
    <div class="mapwrap">
      <div id="map" class="map"></div>
      <div class="map-ui top"><span class="seg" role="group" aria-label="한눈 지도">
        <button data-quick="" class="on">기본</button><button data-quick="star">${icon('moon-stars')}오늘 밤 별 지도</button><button data-quick="sea">${icon('waves')}바다 상태</button><button data-quick="cloud">${icon('cloud')}구름·태풍</button>
      </span></div>
      <div class="map-ui bottom">
        <span class="seg" role="group" aria-label="지도 종류"><button data-layer="" class="on">지도</button><button data-layer="sat">위성</button><button data-layer="lights">야간 불빛</button></span>
        <span class="btns"><button class="fab" data-terrain aria-pressed="false" title="3D 지형">${icon('mountains')}</button><button class="fab" data-big title="크게 보기">${icon('arrows-out')}</button></span>
      </div>
      <div class="map-legend" id="qlegend" hidden></div>
    </div>
    <p class="hint">지도에서 지점을 누르면 그 지점의 조건을 계산합니다. 축소하면 지구 전체가 3D로 보입니다.</p>
    <section id="pick" class="panel" hidden></section>
    <h2 class="sec-title">등록된 장소</h2>
    <ul class="list panel">${PLACES.map(p => placeRow(p, `#/place/${p.id}`)).join('')}</ul>`, { back: '#/choose', wide: true });
  fillChips(PLACES);
  const pickEl = document.getElementById('pick');
  const onPick = async ({ lat, lon, place }) => {
    const p = place || placeById(pointId(lat, lon));
    pickEl.hidden = false;
    pickEl.innerHTML = `<div class="panel-h"><h2>${esc(p.name)}</h2><small>${esc(p.region)}</small></div><div style="padding:12px 16px">${skeleton(2)}</div>`;
    try {
      const data = await loadPlace(p);
      const acts = ACTIVITIES.filter(a => fits(a, p, data));
      pickEl.innerHTML = `<div class="panel-h"><h2>${esc(p.name)}</h2><small>${data.sea ? '해상 지점' : '육상 지점'}</small></div>
        <ul class="list">${acts.map(a => actRow(a, p, data)).join('') || '<li><div class="row muted">이 지점에서 계산할 수 있는 활동이 아직 없습니다.</div></li>'}</ul>`;
      pickEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (e) { pickEl.innerHTML = `<p class="err" style="padding:16px">${esc(e.message)}</p>`; }
  };
  try {
    const m = await mountMap(document.getElementById('map'), { places: PLACES, dark: isDark(), onPick });
    const setLayer = id => { document.querySelectorAll('[data-layer]').forEach(x => x.classList.toggle('on', x.dataset.layer === id)); m.setLayer(id); };
    document.querySelectorAll('[data-layer]').forEach(b => b.onclick = () => setLayer(b.dataset.layer));
    document.querySelector('[data-terrain]').onclick = e => { const on = m.toggleTerrain(); e.currentTarget.classList.toggle('on', on); e.currentTarget.setAttribute('aria-pressed', on); };
    document.querySelector('[data-big]').onclick = () => openViewer({ title: '장소 지도', node: document.querySelector('.mapwrap'), onResize: () => m.resize() });
    // 한눈 지도
    const lg = document.getElementById('qlegend');
    let quick = '', timer;
    let play;
    const cloudMode = async () => {
      m.setGrid([]); lg.hidden = false; lg.innerHTML = '불러오는 중…';
      const last = await latestCloudTime();
      const frames = Array.from({ length: 12 }, (_, k) => last - (11 - k) * 600e3);
      const hhmm2 = ms => new Date(ms).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
      const show = k => { m.setCloudTime(frames[k]); lg.querySelector('.t').textContent = `${hhmm2(frames[k])} 관측`; };
      const st = await m.loadStorms();
      lg.innerHTML = `<b>구름 위성(적외선)</b> 흰색일수록 높고 차가운 구름입니다. <span class="t"></span> · 내 기기 시각 기준, 약 30~40분 전 관측.
        ${st.length ? `<br><b style="color:#d93025">●</b> 활동 중인 열대저기압 ${st.length}개 (GDACS)` : '<br>현재 활동 중인 열대저기압 없음 (GDACS)'}
        <br><button class="chipbtn" id="cplay">${icon('play')}최근 2시간 재생</button>`;
      show(11);
      lg.querySelector('#cplay').onclick = () => {
        clearInterval(play); let k = 0;
        play = setInterval(() => { show(k); if (++k >= frames.length) clearInterval(play); }, 700);
      };
    };
    const refresh = async () => {
      clearInterval(play);
      if (quick === 'cloud') return cloudMode();
      if (!quick) { m.setGrid([]); lg.hidden = true; return; }
      lg.hidden = false; lg.innerHTML = '불러오는 중…';
      try {
        const { starGrid, seaGrid } = await import('./ui/quickmaps.js?v=20261201161057');
        const feats = quick === 'star' ? await starGrid(m.bounds()) : await seaGrid(m.bounds());
        m.setGrid(feats);
        lg.innerHTML = quick === 'star'
          ? '<b>오늘 밤 23시</b> 어두운 땅 = 불빛 적음 · 흰 막 = 구름. 어둡고 막이 없는 곳이 별 보기 좋은 곳입니다.'
          : '<b>파도</b> <i style="background:#188038"></i>잔잔 <i style="background:#f9ab00"></i>약간 <i style="background:#e8710a"></i>거침 <i style="background:#d93025"></i>높음';
      } catch (e) { lg.textContent = e.message; }
    };
    document.querySelectorAll('[data-quick]').forEach(b => b.onclick = () => {
      quick = b.dataset.quick;
      document.querySelectorAll('[data-quick]').forEach(x => x.classList.toggle('on', x === b));
      setLayer(quick === 'star' ? 'lights' : quick === 'cloud' ? 'clouds' : '');
      refresh();
    });
    m.onMoveEnd(() => { clearTimeout(timer); if (quick && quick !== 'cloud') timer = setTimeout(refresh, 500); });
  } catch (e) { document.getElementById('map').innerHTML = `<p class="err">${esc(e.message)}</p>`; }
}

const placeRow = (p, href) => `<li><a href="${href}"><span class="txt"><b>${esc(p.name)}</b><small>${esc(p.region)}</small></span><span class="end" data-place="${p.id}">${skeleton(1)}</span></a></li>`;

function fillChips(list, only) {
  list.forEach(async p => {
    const el = $app.querySelector(`[data-place="${p.id}"]`);
    try {
      const data = await loadPlace(p);
      const acts = only ? [only] : ACTIVITIES.filter(a => fits(a, p, data));
      el.innerHTML = acts.map(a => {
        const s = nextSummary(a, data, p);
        if (!s) return '';
        return only ? `${badge(s.best.level, a.verdicts[s.best.level])}<small>${dayLabel(s.day.label)} ${hhmm(s.best.from, data.offset)}부터</small>`
          : `<span class="badge" data-lv="${s.best.level}" title="${a.name}">${icon(a.icon)}${a.verdicts[s.best.level]}</span>`;
      }).join('');
    } catch { el.innerHTML = '<small>자료 없음</small>'; }
  });
}

function actRow(a, p, data) {
  const s = nextSummary(a, data, p);
  const b = s?.best;
  return `<li class="act-row"><a href="#/detail/${p.id}/${a.id}">
    <span class="lead">${icon(a.icon)}</span>
    <span class="txt"><b>${esc(a.name)}</b><small class="when">${b ? `최적 ${dayLabel(s.day.label)} ${hhmm(b.from, data.offset)}~${hhmm(b.to, data.offset)}` : '계산할 시간이 없습니다'}</small></span>
    <span class="end">${b ? badge(b.level, a.verdicts[b.level]) : ''}</span>${icon('caret-right')}
  </a></li>`;
}

async function place(id) {
  const p = placeById(id);
  if (!p) return (location.hash = '#/places');
  frame(p.name, `<div id="cards">${skeleton(3)}</div>`, { back: '#/places', sub: p.region });
  try {
    const data = await loadPlace(p);
    const ready = ACTIVITIES.filter(a => fits(a, p, data));
    const rest = ACTIVITIES.filter(a => !fits(a, p, data));
    document.getElementById('cards').outerHTML = `
      <ul class="list panel">${ready.map(a => actRow(a, p, data)).join('')}</ul>
      <h2 class="sec-title">준비 중인 활동</h2>
      <div class="planned">${rest.map(a => `<span title="${esc(a.note || '')}">${icon(a.icon)}${esc(a.short)}</span>`).join('')}</div>
      ${status(data)}`;
  } catch (e) { document.getElementById('cards').innerHTML = `<p class="err">${esc(e.message)}</p>`; }
}

function activities() {
  frame('활동', `<ul class="list panel">${ACTIVITIES.map(a => a.ready ? `
    <li><a href="#/activity/${a.id}"><span class="lead">${icon(a.icon)}</span><span class="txt"><b>${esc(a.name)}</b></span>${icon('caret-right')}</a></li>` : `
    <li class="off"><div class="row"><span class="lead">${icon(a.icon)}</span><span class="txt"><b>${esc(a.name)}</b><small>준비 중 · ${esc(a.note)}</small></span></div></li>`).join('')}</ul>`, { back: '#/choose' });
}

function activity(id) {
  const a = activityById(id);
  if (!a || !a.ready) return (location.hash = '#/activities');
  const ps = PLACES.filter(p => fits(a, p));
  frame(a.name, `<ul class="list panel">${ps.map(p => placeRow(p, `#/detail/${p.id}/${a.id}`)).join('')}</ul>`, { back: '#/activities' });
  fillChips(ps, a);
}

function status(data) {
  return `<p class="status">${data.offline ? '연결이 없어 저장된 자료를 표시합니다. ' : ''}${ago(data.fetchedAt)} 받은 자료 · ${esc(data.timezone)} 현지 시각</p>`;
}

// ---------- 상세 ----------
async function detail(pid, aid) {
  const p = placeById(pid), a = activityById(aid);
  if (!p || !a) return (location.hash = '#/choose');
  const backTo = store.get('mode') === 'activity' ? `#/activity/${a.id}` : p.custom ? '#/places' : `#/place/${p.id}`;
  frame(p.name, `<div id="d">${skeleton(4)}</div>`, { back: backTo, sub: a.name });
  let data;
  try { data = await loadPlace(p); } catch (e) { document.getElementById('d').innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
  const pl = { ...p, sea: data.sea };
  const days = buildDays(a, data, pl);
  if (!days.length) { document.getElementById('d').innerHTML = '<p class="muted">계산할 시간이 없습니다.</p>'; return; }
  const night = a.window.to <= a.window.from;
  let di = 0, hi = null;
  const host = document.getElementById('d');
  host.style.display = 'contents';

  const render = () => {
    const day = days[di];
    const ahead = day.hours.filter(x => x.ms + 3600e3 > Date.now());
    const best = ahead.length ? bestWindow(ahead) : day.best;
    if (hi == null) hi = Math.max(0, day.hours.findIndex(x => x.ms === best.from));
    const h = day.hours[Math.min(hi, day.hours.length - 1)];
    const L = local(h.ms, data.offset);
    const sum = summarize(a, h, day.hours, data.offset);
    host.innerHTML = `
      <section class="panel verdict" data-lv="${h.level}" aria-live="polite">
        <div class="v-top">
          <span class="v-icon">${icon(LV_ICON[h.level])}</span>
          <div><div class="v-word">${sum.verdict}</div><div class="v-when">${dayLabel(L)} ${String(L.h).padStart(2, '0')}:00 기준</div></div>
        </div>
        <p class="v-text">${esc(sum.text)}</p>
        <ul class="check">${h.gates.map((g, k) => {
          const skip = h.blockedAt >= 0 && k > h.blockedAt;
          const worst = g.items.length ? g.items.reduce((x, y) => (y.level > x.level ? y : x)) : null;
          return `<li data-lv="${g.level}" class="${skip ? 'skip' : ''}">${icon(LV_ICON[g.level])}<b>${g.name}</b><span>${worst ? esc(`${worst.label} ${worst.value}`) : '-'}</span><em>${skip ? '참고' : GATE_STATE[g.level]}</em></li>`;
        }).join('')}</ul>
        <div class="v-best">${best.level >= 3 ? `이 날은 ${a.verdicts[3]} 상태가 이어집니다. 다른 날짜를 확인하십시오.`
          : `이 날 최적 시간 <b>${hhmm(best.from, data.offset)}~${hhmm(best.to, data.offset)}</b> · ${a.verdicts[best.level]} · ${best.count}시간`}</div>
      </section>

      <div class="days" role="tablist" aria-label="날짜">${days.map((d, k) => `
        <button class="day ${k === di ? 'on' : ''}" data-day="${k}" role="tab" aria-selected="${k === di}">
          <span>${k === 0 ? (night ? '오늘 밤' : '오늘') : dayLabel(d.label)}</span><b data-lv="${d.best.level}">${a.verdicts[d.best.level].split(' ')[1]}</b>
        </button>`).join('')}</div>

      <section class="panel profile">
        <div class="panel-h" style="padding:0"><h2>시간별 판정</h2><small>막대를 누르면 그 시간 기준으로 바뀝니다</small></div>
        <div class="bars" style="--n:${day.hours.length}">${day.hours.map((x, k) => `
          <button class="hr ${k === hi ? 'on' : ''} ${x.ms + 3600e3 < Date.now() ? 'past' : ''}" data-hr="${k}" data-lv="${x.level}" ${x.blockedAt === 0 ? 'data-block="1"' : ''}
            aria-label="${local(x.ms, data.offset).h}시 ${a.verdicts[x.level]}"></button>`).join('')}</div>
        <div class="hours" style="--n:${day.hours.length}">${day.hours.map(x => `<span>${local(x.ms, data.offset).h}</span>`).join('')}</div>
        <div class="legend-line">${a.verdicts.map((v, k) => `<span data-lv="${k}"><i></i>${v}</span>`).join('')}<span><i class="block"></i>${a.gates[0].name} 관문에서 막힘</span></div>
      </section>

      <section class="panel">
        <div class="panel-h"><h2>판정 근거</h2><small>관문 순서대로 확인합니다</small></div>
        ${h.gates.map((g, k) => {
          const skip = h.blockedAt >= 0 && k > h.blockedAt;
          return `<details class="gate" data-lv="${g.level}" ${skip ? '' : 'open'}>
            <summary><span class="n">${k + 1}</span><b>${g.name}</b>${badge(skip ? 1 : g.level, skip ? '참고' : GATE_STATE[g.level])}${icon('caret-down').replace('ph ', 'ph caret ')}</summary>
            ${skip ? `<p class="note-skip">${h.gates[h.blockedAt].name} 관문에서 막혀 판정에 쓰지 않았습니다.</p>` : ''}
            <ul class="items">${g.items.map(it => `<li data-lv="${it.level}"><i></i><span class="k">${esc(it.label)}</span><span class="v">${esc(it.value)}</span><p>${esc(it.effect)}</p></li>`).join('')}</ul>
          </details>`;
        }).join('')}
      </section>

      <div id="slot-sky"></div>
      <div id="slot-map"></div>

      <h2 class="sec-title">시간별 값</h2>
      <section class="figs">
        ${a.id === 'astrophoto' && skyFailed ? skyChart(h.ms, pl, data.offset) : ''}
        ${a.id === 'astrophoto' ? nightFacts(day, data, pl, hhmm) : ''}
        ${a.charts.map(c => lineChart(c, day.hours, data, hi)).join('')}
        ${a.id === 'diving' && data.sea ? compass(data, h.i) : ''}
        ${a.id === 'diving' && data.sea ? tideChart(day.hours, data, hi, pl) : ''}
      </section>
      ${status(data)}
      <p class="criteria">${criteria(a)}</p>`;
    host.querySelectorAll('[data-day]').forEach(b => b.onclick = () => { di = +b.dataset.day; hi = null; render(); });
    host.querySelectorAll('[data-hr]').forEach(b => b.onclick = () => { hi = +b.dataset.hr; render(); });
    // 그림마다 크게 보기
    host.querySelectorAll('.figs .fig').forEach(f => {
      const b = document.createElement('button'); b.className = 'icon-btn fig-zoom'; b.setAttribute('aria-label', '크게 보기'); b.innerHTML = icon('arrows-out');
      b.onclick = () => openViewer({ title: f.querySelector('figcaption span')?.textContent || '그림', node: f, zoomable: true });
      f.appendChild(b);
    });
    // 3D 하늘과 현장 지도는 한 번 만들어 두고 시간만 바꾼다(다시 그리면 상태가 날아간다)
    if (a.id === 'astrophoto' && !skyFailed) host.querySelector('#slot-sky').replaceWith(skyBox());
    host.querySelector('#slot-map').replaceWith(mapBox());
    updateOverlays(h);
  };

  // ----- 3D 하늘: 올려다보기 / 하늘 전체 / 카메라(AR). 도구는 하늘 안에 얹어 크게 보기에도 따라간다 -----
  let skyEl, skyCtl, skyFailed = false;
  function skyBox() {
    if (skyEl) return skyEl;
    skyEl = document.createElement('section');
    skyEl.className = 'panel';
    skyEl.innerHTML = `<div class="panel-h"><h2>하늘 보기</h2><small>끌어서 둘러보기, 두 손가락으로 확대</small></div>
      <div class="skywrap">
        <div class="sky3d"><div class="skel" style="padding:16px"><span></span></div></div>
        <div class="map-ui top"><span class="seg" role="group" aria-label="하늘 보기 방식">
          <button data-mode="look" class="on">올려다보기</button><button data-mode="dome">하늘 전체</button><button data-mode="ar">${icon('camera')}카메라</button>
        </span></div>
        <div class="map-ui bottom right"><span class="btns">
          <button class="fab" data-look="gc" title="은하수 중심 쪽 보기">${icon('star-four')}</button><button class="fab" data-look="moon" title="달 쪽 보기">${icon('moon')}</button><button class="fab" data-big title="크게 보기">${icon('arrows-out')}</button>
        </span></div>
      </div>
      <p class="note">선택한 시간의 하늘입니다. 지평선 아래 흙빛 부분은 땅에 가려 보이지 않는 하늘입니다. 카메라 보기는 휴대폰에서 방향 센서와 카메라 허락이 필요하며, 나침반 오차로 몇 도 어긋날 수 있습니다. 별 배경: NASA/GSFC Scientific Visualization Studio, Gaia DR2: ESA/Gaia/DPAC.</p>`;
    const wrap = skyEl.querySelector('.skywrap'), box = skyEl.querySelector('.sky3d');
    import('./ui/sky3d.js?v=20261201161057').then(m => m.mountSky(box, { lat: p.lat, lon: p.lon, ms: curMs }))
      .then(c => { box.querySelector('.skel')?.remove(); skyCtl = c; c.setTime(curMs); })
      .catch(() => { skyFailed = true; skyEl.remove(); skyEl = null; render(); });
    const modeBtns = skyEl.querySelectorAll('[data-mode]');
    const markMode = id => modeBtns.forEach(x => x.classList.toggle('on', x.dataset.mode === id));
    modeBtns.forEach(b => b.onclick = async () => {
      if (!skyCtl) return;
      const id = b.dataset.mode;
      if (skyCtl.mode === 'ar' && id !== 'ar') skyCtl.stopAR();
      if (id === 'ar') {
        try { await skyCtl.startAR(); markMode('ar'); } catch (e) { alert(e.message); markMode(skyCtl.mode); }
      } else { skyCtl.setMode(id); markMode(id); }
    });
    skyEl.querySelector('[data-look="gc"]').onclick = () => { const g = gcPos(curMs, p.lat, p.lon); skyCtl?.lookAt(g.altitude, g.azimuth); };
    skyEl.querySelector('[data-look="moon"]').onclick = () => { const m = moonPos(curMs, p.lat, p.lon); skyCtl?.lookAt(m.altitude, m.azimuth); };
    skyEl.querySelector('[data-big]').onclick = () => openViewer({ title: '하늘 보기', node: wrap, onResize: () => skyCtl?.resize() });
    return skyEl;
  }

  // ----- 현장 지도: 방향선(누르면 설명), 위성, 야간 불빛, 3D 지형. 도구는 지도 안에 얹는다 -----
  let mapEl, mapCtl;
  const C = { gc: '#f9ab00', moon: () => (isDark() ? '#e8eaed' : '#5f6368'), wind: () => (isDark() ? '#e8eaed' : '#202124'), wave: '#1a73e8', cur: '#188038' };
  function mapBox() {
    if (mapEl) return mapEl;
    mapEl = document.createElement('section');
    mapEl.className = 'panel';
    const astro = a.id === 'astrophoto';
    const focus = astro
      ? `<button class="chipbtn" data-focus="gc"><i style="background:${C.gc}"></i>은하수 중심</button><button class="chipbtn" data-focus="moon"><i style="background:${C.moon()}"></i>달</button>`
      : `<button class="chipbtn" data-focus="wind"><i style="background:${C.wind()}"></i>바람</button><button class="chipbtn" data-focus="wave"><i style="background:${C.wave}"></i>파도</button><button class="chipbtn" data-focus="cur"><i style="background:${C.cur}"></i>해류</button>`;
    const explain = astro
      ? '선은 이 지점에서 그 방향을 바라본 쪽입니다. 그 방향에 산이 있으면 가리고, 도시 불빛이 있으면 하늘이 밝아집니다. 점선은 지평선 아래에 있다는 뜻입니다.'
      : '바람·파도 선은 바깥에서 지점 쪽으로 들어옵니다. 선이 시작되는 쪽에서 불어오고 밀려온다는 뜻입니다. 해류 점선은 지점에서 물이 흘러가는 쪽입니다. 포인트가 그 방향으로 열려 있으면 영향이 크고, 섬이나 곶 뒤라면 줄어듭니다.';
    mapEl.innerHTML = `<div class="panel-h"><h2>현장 지도</h2><small>선을 누르면 설명이 뜹니다</small></div>
      <div class="mapbox">
        <div class="map small"></div>
        <div class="map-ui top"><span class="chips-row">${focus}</span></div>
        <div class="map-ui bottom">
          <span class="seg" role="group" aria-label="지도 종류"><button data-layer="" class="on">지도</button><button data-layer="sat">위성</button><button data-layer="lights">야간 불빛</button><button data-layer="clouds">구름</button></span>
          <span class="btns"><button class="fab" data-terrain aria-pressed="false" title="3D 지형">${icon('mountains')}</button><button class="fab" data-big title="크게 보기">${icon('arrows-out')}</button></span>
        </div>
      </div>
      <p class="note">${explain}</p>`;
    const mapDiv = mapEl.querySelector('.map'), box = mapEl.querySelector('.mapbox');
    mountMap(mapDiv, { center: { lat: p.lat, lon: p.lon }, zoom: 10, dark: isDark(), pickable: false, places: [{ ...p, name: p.name }] }).then(c => {
      mapCtl = c; updateOverlays(curHour);
      box.querySelectorAll('[data-layer]').forEach(b => b.onclick = async () => {
        box.querySelectorAll('[data-layer]').forEach(x => x.classList.toggle('on', x === b)); c.setLayer(b.dataset.layer);
        if (b.dataset.layer === 'clouds') { c.setCloudTime(await latestCloudTime()); c.loadStorms(); }
      });
      box.querySelector('[data-terrain]').onclick = e => { const on = c.toggleTerrain(); e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.classList.toggle('on', on); };
      box.querySelectorAll('[data-focus]').forEach(b => b.onclick = () => c.focusDirection(b.dataset.focus));
    }).catch(err => { mapDiv.innerHTML = `<p class="err" style="padding:16px">${esc(err.message)}</p>`; });
    box.querySelector('[data-big]').onclick = () => openViewer({ title: `${p.name} 지도`, node: box, onResize: () => mapCtl?.resize() });
    return mapEl;
  }

  let curMs = days[0].hours[0].ms, curHour = null;
  const DIR8 = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
  const dn = d => (d == null ? '-' : DIR8[Math.round(d / 45) % 8]);
  function updateOverlays(h) {
    curHour = h; curMs = h.ms;
    skyCtl?.setTime(h.ms);
    if (!mapCtl) return;
    const v = data.v, i = h.i;
    if (a.id === 'astrophoto') {
      const g = gcPos(h.ms, p.lat, p.lon), m = moonPos(h.ms, p.lat, p.lon);
      mapCtl.setDirections(p, [
        { key: 'gc', az: g.azimuth, label: '은하수 중심', color: C.gc, km: 30, width: 4, dash: g.altitude <= 0,
          info: `${dn(g.azimuth)} ${Math.round(g.azimuth)}°, 고도 ${Math.round(g.altitude)}°${g.altitude <= 0 ? ' (지평선 아래)' : ''}` },
        { key: 'moon', az: m.azimuth, label: '달', color: C.moon(), km: 22, dash: m.altitude <= 0,
          info: `${dn(m.azimuth)} ${Math.round(m.azimuth)}°, 고도 ${Math.round(m.altitude)}°${m.altitude <= 0 ? ' (지평선 아래)' : ''}` },
      ]);
    } else {
      mapCtl.setDirections(p, [
        { key: 'wind', az: v.windDir[i], label: '바람', color: C.wind(), km: 14, inbound: true, width: 4,
          info: `${dn(v.windDir[i])}쪽에서 불어옴, ${v.wind[i]?.toFixed(1)}m/s (돌풍 ${v.gust[i]?.toFixed(1)})` },
        { key: 'wave', az: v.waveDir?.[i], label: '파도', color: C.wave, km: 10, inbound: true, width: 4,
          info: `${dn(v.waveDir?.[i])}쪽에서 밀려옴, 높이 ${v.wave?.[i]?.toFixed(1)}m, 주기 ${Math.round(v.wavePeriod?.[i] ?? 0)}초` },
        { key: 'cur', az: v.currentDir?.[i], label: '해류', color: C.cur, km: 7, dash: true,
          info: `${dn(v.currentDir?.[i])}쪽으로 흐름, ${v.current?.[i]?.toFixed(2)}m/s (모델 값)` },
      ]);
    }
  }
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
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (theme() === 'auto') route(); });
window.addEventListener('hashchange', route);
route();

// 화면 흐름: 앱 이름 → 장소(지도)로 볼까/활동으로 볼까 → 상세(판정 → 시간 프로필 → 관문별 근거 → 그림)
// 앱 화면 글은 정보 전달용이다: 결론은 "~입니다"체, 근거는 개조식.
import { ssOf, ssAt, ssSay, loadSS, shutOn, nthOn, key10, shutWord, moOf, inSeason, seasonHard, loadBig, mayShut } from './engine/shut.js?v=20270101011900';
import { put as roomPut, putData, sweep } from './ui/room.js?v=20270101011900';
import { setup as imgRetry } from './ui/imgretry.js?v=20270101011900';
import { setup as modalLock } from './ui/modal_lock.js?v=20270101011900';
import * as TR from './ui/trips.js?v=20270101011900';
import { PLACES, placeById, pointId, loadSpots, newOf } from './places.js?v=20270101011900';
import { ACTIVITIES, activityById } from './activities/index.js?v=20270101011900';
import { fetchConditions, SOURCE_CREDIT, AIR_CREDIT } from './sources/index.js?v=20270101011900';
import { dayBest, bestAt, derive, buildDays, nextSummary, bestWindow, summarize, LEVELS, local, hhmm, agreement, farLabel } from './engine/engine.js?v=20270101011900';
import { SKILLS, skillOf, setSkill, skillInfo, criteriaRows } from './engine/skill.js?v=20270101011900';
import { lineChart, lineChartFull, compass, tideChart, skyChart, nightFacts, nightFull } from './ui/graphics.js?v=20270101011900';
import { mountMap, latestCloudTime, baseSwitch, ACT_COLOR } from './ui/map.js?v=20270101011900';
import { buildField, waveWord, MIN_ZOOM } from './ui/quickmaps.js?v=20270101011900';
import { openViewer } from './ui/viewer.js?v=20270101011900';
import { sectionsOf } from './activities/hub.js?v=20270101011900';
import { GUIDES } from './activities/guides.js?v=20270101011900';
import { diagram } from './ui/diagrams.js?v=20270101011900';
import { motionPanel, startMotion } from './ui/motion.js?v=20270101011900';
import { mountHome, judgeFrom, homeTour } from './ui/home.js?v=20270101011900';
import { hint as s6hint, openHelp as s6help, renderAbout, CREDITS_REST } from './ui/s6_onboard.js?v=20270101011900';
import { placeMatch } from './searchkey.js?v=20270101011900';
import { startTour } from './ui/tour.js?v=20270101011900';
import { metaPills, statusBanner, statusParts, LOCK_MSG, noJudge, inNogo, lockOf, placeActs, coordText, coordCopy, SRC, navMenu, shareBtn } from './ui/pointmeta.js?v=20270101011900';
import { seasonMonthsOf, seasonText, climOf, climKey, climRec, getTrip, tripLine, seasonHtml, wireSeason, yearHtml, wireYear, goneOf, festOf, seasonWindows, halfName, sstOf, band, BAND_WORD, months } from './engine/climate.js?v=20270101011900';
import { mediaOf, knownMedia, heroHtml, highlights, wirePhotos, wireStory, tagsHtml, askHtml, wireAsk, openPhotos } from './ui/placemedia.js?v=20270101011900';
import { EASY_ALL, EASY_PILOT, easyCard } from './ui/easy.js?v=20270101011900';
import { droneGuideHtml, wireDroneGuide } from './ui/droneguide.js?v=20270101011900';
import { pointCheck, SITE, forcedNote } from './engine/spotcheck.js?v=20270101011900';
import { dayWx, wxCell, wxTiles, extCells, extDays } from './engine/wx.js?v=20270101011900';
import { renderTogether, renderRules, BOARD_IDS, mountReviews } from './ui/together.js?v=20270101011900';
import { renderTogether5 } from './ui/s5_together.js?v=20270101011900';
import { renderAccount, renderMyActivity, openLoginModal, preloadLogin, me as meNow, syncPrefs, watchPrefs } from './ui/account.js?v=20270101011900';
import { finishPendingAlert } from './ui/notify.js?v=20270101011900';
import { mountBell, bellBtn as topBell, openPanel } from './ui/alerts.js?v=20270101011900';
import { likeBig, wireLike } from './ui/like.js?v=20270101011900';
import { renderWaiting, markWaiting } from './ui/waiting.js?v=20270101011900';
import { pageHit, placeHit, hit } from './stats.js?v=20270101011900';
import { notifyHtml, wireNotify, bellBtn, wantLine } from './ui/notify.js?v=20270101011900';
import { hitSlot, fillPlaceHit, fillFootHit } from './ui/verify.js?v=20270101011900';
import { safetyShell, wireSafety } from './ui/safety.js?v=20270101011900';
import { mountAdvisory, markStops, openPassport, isoOfPlace } from './ui/advisory.js?v=20270101011900';
import { mountDock } from './ui/dock.js?v=20270101011900';
import { gearArt } from './ui/gearart.js?v=20270101011900';
import { typesOf, myGear, saveGear, overdue, spec } from './gear.js?v=20270101011900';
import { renderTools, wireTools, TOOLS } from './ui/tools.js?v=20270101011900';
import { moonPos, gcPos, sunAlt, moonIllum, sunTimes } from './engine/astro.js?v=20270101011900';
import { goWord as a7GoWord, showLv as a7Lv, verdictCore as a7Core, bestLine as a7Best, modelLine as a7Model, vbLab as a7Lab, calHtml as a7Cal, glanceHtml as a7Glance, whyLine as a7Why, sayLine as a7Say, hourRow as a7Hours, hourPick as a7HourPick, hourLegend as a7Legend, photosPhone as a7Photos, photosGrid as a7Grid, wireSlides as a7Slides, qrPop as a7QrPop, wireQr as a7Qr, pickList as a7Pick, dateText as a7Date, dayName as a7Day, whenText as a7When, verdictText as a7Word, VC as A7VC, CROSS as A7CROSS } from './ui/a7.js?v=20270101011900';
import { easyGuide } from './ui/easy.js?v=20270101011900';
import { wireDrag, swipeCal } from './ui/drag.js?v=20270101011900';   /* 창을 아래로 끌어 닫기 */
import { renderMine } from './ui/s5_mine.js?v=20270101011900';   /* 5차 찜 목록(#/mine · #/places) */
imgRetry(); modalLock(); sweep(5);
document.documentElement.classList.add('js');   // 장소 페이지 첫 줄 스크립트가 어떤 이유로든 못 돌았을 때도 '자바스크립트 없음' 모양(탭 세로 쌓임)이 남지 않게 (12-15 사파리)

const APP_NAME = 'GONOGO';
// 로고: 꽉 찬 점 = GO, 빈 원 = NO GO. 색은 CSS(--logo-go/--logo-no)로 라이트·다크 따로
export const LOGO = `<svg class="logo-mk" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="13" fill="var(--sig)" stroke="var(--sig)" stroke-width="0"/><line class="ray" x1="32.0" y1="14.0" x2="32.0" y2="5.0" stroke="var(--sig)" stroke-width="3.6" stroke-linecap="round"/><line class="ray" x1="41.0" y1="16.4" x2="45.5" y2="8.6" stroke="var(--sig)" stroke-width="3.6" stroke-linecap="round"/><line class="ray" x1="47.6" y1="23.0" x2="55.4" y2="18.5" stroke="var(--sig)" stroke-width="3.6" stroke-linecap="round"/><line class="ray" x1="50.0" y1="32.0" x2="59.0" y2="32.0" stroke="var(--sig)" stroke-width="3.6" stroke-linecap="round"/><line class="ray" x1="47.6" y1="41.0" x2="55.4" y2="45.5" stroke="var(--sig)" stroke-width="3.6" stroke-linecap="round"/><line class="ray" x1="41.0" y1="47.6" x2="45.5" y2="55.4" stroke="var(--sig)" stroke-width="3.6" stroke-linecap="round"/><line class="ray" x1="32.0" y1="50.0" x2="32.0" y2="59.0" stroke="var(--sig)" stroke-width="3.6" stroke-linecap="round"/><line class="ray" x1="23.0" y1="47.6" x2="18.5" y2="55.4" stroke="var(--sig)" stroke-width="3.6" stroke-linecap="round"/><line class="ray" x1="16.4" y1="41.0" x2="8.6" y2="45.5" stroke="var(--sig)" stroke-width="3.6" stroke-linecap="round"/><line class="ray" x1="14.0" y1="32.0" x2="5.0" y2="32.0" stroke="var(--sig)" stroke-width="3.6" stroke-linecap="round"/><line class="ray" x1="16.4" y1="23.0" x2="8.6" y2="18.5" stroke="var(--sig)" stroke-width="3.6" stroke-linecap="round"/><line class="ray" x1="23.0" y1="16.4" x2="18.5" y2="8.6" stroke="var(--sig)" stroke-width="3.6" stroke-linecap="round"/></svg>`;   // 12-22 로고 L3: 작은 자리(뒤로 단추 옆·독)는 금색 해 하나
export const LOGO_WM = `<svg viewBox="-16 -16 315 72" class="logo-wm" aria-hidden="true" focusable="false"><path d="M33.4 8.8 A17.5 17.5 0 1 0 37.5 20 L21.0 20" fill="none" stroke="var(--fg)" stroke-width="5" stroke-linecap="butt" stroke-linejoin="miter"/><circle cx="67" cy="20" r="17.5" fill="none" stroke="var(--fg)" stroke-width="5"/><path d="M96.5 40 L96.5 2.5 L121.5 37.5 L121.5 0" fill="none" stroke="var(--fg)" stroke-width="5" stroke-linejoin="miter"/><circle cx="151" cy="20" r="17.5" fill="none" stroke="var(--fg)" stroke-width="5"/><path d="M211.4 8.8 A17.5 17.5 0 1 0 215.5 20 L199.0 20" fill="none" stroke="var(--fg)" stroke-width="5" stroke-linecap="butt" stroke-linejoin="miter"/><circle cx="254" cy="20" r="20" fill="var(--sig)" stroke="var(--sig)" stroke-width="0"/><line class="ray" x1="254.0" y1="-4.0" x2="254.0" y2="-12.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="266.0" y1="-0.8" x2="270.0" y2="-7.7" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="274.8" y1="8.0" x2="281.7" y2="4.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="278.0" y1="20.0" x2="286.0" y2="20.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="274.8" y1="32.0" x2="281.7" y2="36.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="266.0" y1="40.8" x2="270.0" y2="47.7" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="254.0" y1="44.0" x2="254.0" y2="52.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="242.0" y1="40.8" x2="238.0" y2="47.7" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="233.2" y1="32.0" x2="226.3" y2="36.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="230.0" y1="20.0" x2="222.0" y2="20.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="233.2" y1="8.0" x2="226.3" y2="4.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="242.0" y1="-0.8" x2="238.0" y2="-7.7" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/></svg>`;   // 12-22 로고 L3(선 글자 GONOGO, 마지막 O = 해)
const BUILD = '20270101011900';   // tools/stamp.py 가 올릴 때마다 바꾼다

const $app = document.getElementById('app');
const FRESH_MIN = 60;
const CACHE = 'data6:';

// ---------- 저장(브라우저에만, 실패해도 앱은 돈다) ----------
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('ac:' + k)); } catch { return null; } },
  set(k, v) { roomPut('ac:' + k, JSON.stringify(v)); },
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
    if (place.world) await (await import('./ui/world_judge.js?v=20270101011900')).ready();   // 판정 기준표를 먼저
    const cached = store.get(CACHE + place.id);
    // 8~16일 경향(ext)이 생기기 전에 저장한 값은 새로 받는다(등록 장소만)
    if (cached && Date.now() - cached.fetchedAt < FRESH_MIN * 60e3 && (cached.ext || place.custom)) return derive({ ...cached, offline: false });
    try {
      const data = await fetchConditions(place);
      if (!place.custom) putData('ac:' + CACHE + place.id, JSON.stringify(data));
      return derive(data);
    } catch (e) {
      if (cached) return derive({ ...cached, offline: true });
      // 다른 자료처로 넘기지 않는다. 왜 못 받았는지만 알린다(gonogo.js 가 code 를 붙인다)
      const offline = e?.code === 'offline' || (typeof navigator !== 'undefined' && navigator.onLine === false);
      throw new Error(offline ? '자료를 받지 못했습니다. 연결을 확인해 주십시오.'
        : e?.code === 'outside' ? '이 자리는 아직 예보가 없습니다. 새로 넣은 장소는 몇 시간 안에 나옵니다. 직접 고른 자리라면 육지나 해안 가까이를 골라 주십시오.'
          : '자료를 잠시 받지 못했습니다. 잠시 뒤 다시 시도해 주십시오.');
    }
  })();
  memo.set(place.id, p);
  p.catch(() => memo.delete(place.id));
  return p;
}
window.__loadPlace = p => Promise.all([loadPlace(p), camsNear(p).catch(() => []), mediaOf(p.id).catch(() => null)]);   // 새 화면에서 누르기 직전에 미리 받기(12-23)

/* 12-16 저녁(사용자): 챙길 것 칸마다 아이콘(7안 시안 그대로). 물건 이름 낱말로 고른다, 없으면 가방 */
const BRING_IC = [[/삼각대/, 'camera'], [/배터리/, 'battery-plus'], [/충전기/, 'charging-station'], [/프로펠러/, 'drone'], [/승인|보험/, 'shield-check'], [/신분증|예약/, 'identification-card'],
  [/자격증|로그북/, 'certificate'], [/구명조끼|부이/, 'lifebuoy'], [/마스크|스노클/, 'goggles'], [/슈트/, 't-shirt'], [/리쉬/, 'link'], [/보드/, 'waves'], [/물때/, 'clock'], [/방수/, 'umbrella'],
  [/손전등|랜턴/, 'flashlight'], [/침낭|매트/, 'bed'], [/팩|스트링/, 'tent'], [/등산화|스틱/, 'boot'], [/운동화|신발/, 'sneaker'], [/겉옷|담요|바람막이/, 'coat-hanger'], [/자외선/, 'sun'], [/간식|물/, 'drop'], [/시간/, 'hourglass-medium']];
const bringIcon = b => (BRING_IC.find(([r]) => r.test(b)) || [0, 'backpack'])[1];

// 민물 포인트(12-10): 바다 자료가 없어도(sea:false) 그 활동이 등록된 곳이면 판정한다(강낚시·세노테·호수 다이빙). 파도·조석 항목만 빠진다
const freshTag = (a, p) => p.sea === false && !p.custom && (p.acts || []).some(x => (a.matchActs || [a.id]).includes(x));
// 구경 종목(activities/scenic.js)은 표지 그림이 따로 없어서 가까운 종목 그림을 씀(현장 지도 그림이 깨지던 것, 12-20)
const COVER_OF = id => ({ sunset: 'astrophoto', scenic: 'hike', waterfall: 'hike', sightsee: 'hike', experience: 'hike', indoor: 'hike' })[id] || id;
const fits = (a, p, data) => a.ready && (!a.needsSea || (data ? data.sea || freshTag(a, p) : p.sea !== false || freshTag(a, p))) && (data || !p.acts || (a.matchActs || [a.id]).some(x => p.acts.includes(x)));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const icon = name => `<i class="ph ph-${name}" aria-hidden="true"></i>`;
const badge = (n, text) => `<span class="badge" data-lv="${n}">${esc(text)}</span>`;
const LV_ICON = ['check-circle', 'info', 'warning', 'x-circle'];
const GATE_STATE = ['통과', '참고', '주의', '미충족'];
let WHY_OPEN = false, FIGS_OPEN = false;   // 12-15 L1·L2: 상세 '판정 근거' 판·'시간별 값' 그림 펼침 상태(verdictCore·mountDetail)
const dayLabel = L => `${L.m}/${L.d}(${L.wd})`;
const ago = ms => { const m = Math.round((Date.now() - ms) / 60e3); return m < 1 ? '방금' : m < 60 ? `${m}분 전` : `${Math.round(m / 60)}시간 전`; };
const skeleton = n => `<div class="skel">${'<span></span>'.repeat(n)}</div>`;
// 자료를 못 받았을 때: 까닭 한 줄 + 다시 받기(loadPlace 는 실패를 기억하지 않으므로 다시 부르면 새로 받는다)
const errRetry = e => `<p class="err">${esc(e.message)}</p><button class="linkish" data-retry>${icon('arrow-clockwise')}다시 받기</button>`;

// ---------- 찜 목록(즐겨찾기): 브라우저에만 저장 ----------
const favs = () => store.get('favs') || [];
const isFav = id => favs().some(f => f.id === id);
function toggleFav(p) {
  const l = favs(), i = l.findIndex(f => f.id === p.id);
  if (i >= 0) l.splice(i, 1); else l.push({ id: p.id, name: p.custom ? `지점 ${p.region}` : p.name, region: p.region, lat: p.lat, lon: p.lon });
  store.set('favs', l); dispatchEvent(new Event('gonogo:prefs')); return i < 0;
}
const favBtn = p => `<button class="icon-btn fav ${isFav(p.id) ? 'on' : ''}" data-fav aria-pressed="${isFav(p.id)}" aria-label="찜하기">${icon('star')}</button>`;
function wireFav(root, p) {
  root.querySelectorAll('[data-fav]').forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation(); const on = toggleFav(p); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); TR.onFavToggled(p, on); });
}

// 사진: data/images.json(위키미디어 공용 CC0·PD·CC BY, NASA 공공영역만). 사진마다 저작자·라이선스 표기.
let imagesP;
// 직접 만든 사진(data/localimg.json, tools/images.py 가 만든다)이 있으면 그것이 먼저다.
const localImg = () => (localImgP ||= fetch(`data/localimg.json?v=${BUILD}`).then(r => (r.ok ? r.json() : {})).catch(() => ({})));
let localImgP;
const ownImg = (url, alt) => ({ url: `${url}?v=${BUILD}`, alt, author: '', license: '', own: true });
const loadImages = () => (imagesP ||= Promise.all([fetch(`data/images.json?v=${BUILD}`).then(r => (r.ok ? r.json() : null)).catch(() => null), localImg()]).then(([im, li]) => {
  if (im && li?.covers) for (const [k, u] of Object.entries(li.covers)) im.covers[k] = { ...ownImg(u, im.covers[k]?.alt || ''), focus: 'center' };
  window.__localImg = li;
  if (im && li?.learn) for (const [k, u] of Object.entries(li.learn)) { const [act, sec, i] = k.split(':'); if (sec !== 'learn' && sec !== 'safety') continue; ((im.articles[act] ||= {})[sec] ||= [])[+i] = ownImg(u, ''); }
  return im;
}));
const photo = im => (im ? `<figure class="photo"><img src="${esc(im.url)}" alt="${esc(im.alt || '')}" loading="lazy"${im.focus ? ` style="object-position:center ${im.focus === 'top' ? '25%' : im.focus === 'bottom' ? '75%' : '50%'}"` : ''}>${im.own ? '' : `<figcaption><a href="${esc(im.page)}" target="_blank" rel="noopener">${esc(im.author || '저작자 표기')}</a>, ${im.licenseUrl ? `<a href="${esc(im.licenseUrl)}" target="_blank" rel="noopener">${esc(im.license)}</a>` : esc(im.license)}</figcaption>`}</figure>` : '');

const KICKER = { diving: 'Freediving', scuba: 'Scuba Diving', astrophoto: 'Astrophotography', drone: 'Drone', skydive: 'Skydiving', aviation: 'Light Aircraft', surf: 'Surfing', paraglide: 'Paragliding', hike: 'Hiking', fishing: 'Fishing', camping: 'Camping' };
const bandLine = b => `<span class="rb">금지 내용은 위 판정 띠</span> · <span>${esc(b)}</span>`;
// 이 장소 규정(드론 허가·국립공원 야영 금지 등). 장소 자료의 rules, 출처 포함.
function rulesPanel(p) {
  const r = p.rules || []; if (!r.length) return '';
  const KIND = { drone: '드론', fishing: '낚시', camping: '야영', diving: '다이빙', entry: '입장', night: '야간', other: '기타' };
  // 금지·통제·허가가 필요한 것만 빨갛게, 안내(입장·예약 등)는 차분한 색으로
  const strict = t => /금지|불가|통제|폐쇄|허가|승인|제한|벌금|과태료/.test(t);
  const lk = !!lockOf(p);   // 12-15 P2: 판정 안 하는 곳은 판정 띠와 겹치는 줄을 '금지 내용은 위 판정 띠 · (여기에만 있는 조각)'으로(자료의 band), 출처는 그대로
  return `<section class="panel rules"><div class="rules-h"><h2>${icon('info')}규정</h2><small>출발 전 공식 안내를 다시 확인하십시오</small></div>
    <ul>${r.map(x => `<li><span class="tag ${strict(x.text) ? 'strict' : ''}">${esc(KIND[x.kind] || '기타')}</span><span>${lk && x.band ? bandLine(x.band) : esc(x.text)}${x.src ? ` <a href="${esc(x.src)}" target="_blank" rel="noopener">출처</a>` : ''}</span></li>`).join('')}</ul></section>`;
}
// 12-22 실용 정보(운영시간·요금·예약·주소·가는 법) — 새 지도 장소의 p.prac(tools/practical_merge.py). 손님이 떠나기 전 확인할 것만, 출처·확인일과 함께
// 12-23 대표 '운영시간과 요금이 어떻게 보일지 그림부터': 운영 시간·요금은 큰 두 칸, 나머지는 아래 줄. 값은 첫 토막(; 앞)만 크게, 뒤는 작은 줄
// 쉬는 날은 '월요일', '화요일, 1/1, 12/25' 처럼 뜻이 하나로 읽히는 것만 날짜와 맞춰 봄(조건·계절이 붙은 글은 맞춰 보지 않음)
export function pracClosed(d, key) {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(key || ''); if (!d?.off || !m) return false;
  const s = d.off.split(';')[0].trim(), W = '[월화수목금토일]요일', D = '\\d{1,2}(?:\\/|월 ?)\\d{1,2}일?', one = `(?:${W}|${D}(?:\\s*[~–]\\s*${D})?|공휴일)`;
  if (!new RegExp(`^(?:매주 )?${one}(?:\\s*[·,]\\s*${one})*(?: 휴[관무])?$`).test(s)) return false;
  const wd = '일월화수목금토'[new Date(+m[1], m[2] - 1, +m[3]).getDay()];
  if (new RegExp(`${wd}요일`).test(s)) return true;
  // 12-23 '12/24~12/31', '12/31~1/4' 처럼 이어진 날짜
  const md = m[2] * 100 + +m[3];
  for (const x of s.matchAll(/(\d{1,2})(?:\/|월 ?)(\d{1,2})일?\s*[~–]\s*(\d{1,2})(?:\/|월 ?)(\d{1,2})/g)) { const a = x[1] * 100 + +x[2], b = x[3] * 100 + +x[4]; if (a <= b ? md >= a && md <= b : md >= a || md <= b) return true; }
  return [...s.matchAll(/(\d{1,2})(?:\/|월 ?)(\d{1,2})/g)].some(x => +x[1] === +m[2] && +x[2] === +m[3]);
}
// '월 08:00–13:00; 화·수 08:00–18:00' 처럼 요일마다 적힌 글 → 고른 날의 시간. 일곱 요일이 겹치지 않게 읽힐 때만
function pracDay(h, key) {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(key || ''); if (!h || !m) return null;
  const W = '월화수목금토일', map = {}, rest = []; let bad = false;
  for (const t of h.split(/\s*;\s*|\s*,\s*(?=[월화수목금토일](?:요일)?(?:[·–~\-][월화수목금토일](?:요일)?)*(?:·공휴일)?\s+(?:\d|휴))/)) {
    const x = /^([월화수목금토일](?:요일)?(?:\s*[·–~\-]\s*[월화수목금토일](?:요일)?)*)(?:\s*·\s*공휴일)?\s+(\d{1,2}:\d\d\s*[–~\-]\s*\d{1,2}:\d\d|휴[관무])(.*)$/.exec(t.trim());
    if (!x) { rest.push(t); continue; }
    const g = x[1].replace(/요일|\s/g, ''), ds = [];
    for (let i = 0; i < g.length; i++) { if (/[–~\-]/.test(g[i])) { const a = W.indexOf(g[i - 1]), b = W.indexOf(g[i + 1]); for (let k = a; k !== b; k = (k + 1) % 7) if (k !== a) ds.push(W[k]); } else if (W.includes(g[i])) ds.push(g[i]); }
    for (const d of ds) { if (map[d]) bad = true; map[d] = x[2].replace(/\s/g, ''); }
    if (x[3].trim()) rest.push(`${x[1]} ${x[3].trim().replace(/^\((.*)\)$/, '$1')}`);
  }
  if (bad || Object.keys(map).length < 5) return null;
  if (Object.keys(map).length < 7 && rest.some(t => /^(?:[월화수목금토일](?:요일)?(?=[\s·,–~\-(]|은)|공휴일|주말|평일)/.test(t.trim()) && /\d{1,2}:\d\d/.test(t) && !/입장|매표|마감/.test(t))) return null;   // 12-27 못 읽은 요일이 남으면 '휴무'라고 하지 않음(피클: 여는 일요일을 휴무로 적던 것)
  const wd = '일월화수목금토'[new Date(+m[1], m[2] - 1, +m[3]).getDay()];
  for (const t of rest) { const x = /^매월 (첫째|둘째|셋째|넷째|마지막)(?: 주)? ([월화수목금토일])요일(?:은)? (\d{1,2}:\d\d\s*[–~\-]\s*\d{1,2}:\d\d)$/.exec(t.trim()); if (x && x[2] === wd && nthOn(key10(key), { 첫째: '1', 둘째: '2', 셋째: '3', 넷째: '4', 마지막: 'L' }[x[1]])) map[wd] = x[3].replace(/\s/g, ''); }   // 12-27 바티칸 박물관: 마지막 일요일만 엶
  return { wd, map, rest, W };
}
/* 12-23 그날 판정을 안 쓰는 이유: [이름, 한 문장] 또는 null. 닫는 때(휴무) 먼저, 그다음 시즌이 아니면 볼 것이 없거나 위험한 곳 */
export function noGoDay(p, key) {
  const t = shutOn(p?.cx, key); if (t) return [shutWord(t), t]; if (pracClosed(p?.prac, key)) return ['휴무', '정기 휴무일입니다'];
  { const s = ssOf(p); if (s && s[0] !== 'W') return 'NEO'.includes(s[0]) && !s[2] && ssAt(p, key10(key)) === 2 ? [s[0] === 'E' ? '기간 아님' : '시즌 밖', ssSay(p, seasonText(seasonMonthsOf(p))) || `시즌은 ${seasonText(seasonMonthsOf(p))}입니다`] : null; }   // 뜻을 읽고 나눈 곳(12-28)
  if (p?.a0 && !p.in1 && inSeason(p.m, moOf(key)) === 2 && seasonHard(p.a0, p.n0)) return [p.a0 === 'event' && goneOf({ a: 'event', n: p.n0, m: p.m }) ? '기간 아님' : '시즌 밖', `시즌은 ${seasonText(seasonMonthsOf(p))}입니다`];
  return null;
}
function pracPanel(p, key) {
  const adF = a => { const v = (a || '').replace(/\s*\([^()]*[가-힣][^()]*\)/g, '').trim(); return /[가-힣]/.test(v) && /[A-Za-zÀ-ɏ一-鿿぀-ヿ]{3}/.test(v) ? '' : v; };   // 외국어 화면: 현지 주소에 붙은 한국어 메모를 뺌(한국 주소는 그대로)
  let d = p.prac; if (!d) return '';
  // 12-23 다른 언어: 조사한 글이 아직 한국어뿐 → 숫자·요일·주소처럼 옮길 수 있는 것만 보이고 한글 문장은 숨김
  const F = (window.__lang || 'ko') !== 'ko', KO = /[가-힣]/, sp = t => `<span>${t}</span>`;
  if (F) {
    const O = d, tv = x => { const v = x && window.__tr?.(x, false); return v && !KO.test(v) ? v : ''; };   // 12-24: 나라별 사전에 번역이 있으면 문장 그대로, 없으면 전처럼 숫자만
    const h = d.h && !pracDay(d.h, key) ? tv(d.h) || (/^매일\s+[\d:–~\- ]+(?=;|$)/.exec(d.h)?.[0].trim() || (KO.test(d.h) ? '' : d.h)) : d.h, f0 = (d.fee || '').split(/[;(,]/)[0].trim();
    d = { ...d, h, fee: !d.fee ? '' : tv(d.fee) ? tv(d.fee) : !KO.test(d.fee) ? d.fee : /^무료$/.test(f0) ? '무료' : /^(성인|입장료)\s*[^가-힣]+$/.test(f0) ? f0 : '', off: /^(?:[월화수목금토일]요일|\d{1,2}\/\d{1,2})(?:\s*[·,]\s*(?:[월화수목금토일]요일|\d{1,2}\/\d{1,2}))*$/.test((d.off || '').split(';')[0].trim()) ? d.off.split(';')[0].trim() : '', offT: tv(O.off), nt: tv(O.nt), go: '', memo: '', rsv: /^(필요|권장|불필요)$/.test(d.rsv || '') ? d.rsv : '' };
  }
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
  const lk = (u, t, c = '') => `<a${c ? ` class="${c}"` : ''} href="${esc(u)}" target="_blank" rel="noopener nofollow">${esc(t)}</a>`;
  // 첫 토막만 크게: 괄호 밖의 ';' 에서 자르고, 그래도 길면 괄호 밖의 ', ' 에서. 끝 괄호는 작은 줄로
  const cut = v0 => { const v = v0.replace(/\s*\([^()]*출처[^()]*\)/g, ''), at = (t, re) => { let n = 0; for (let k = 0; k < t.length; k++) { if (t[k] === '(') n++; else if (t[k] === ')') n--; else if (!n && re.test(t.slice(k, k + 2))) return k; } return -1; };
    let k = at(v, /^;/), m = k < 0 ? v : v.slice(0, k), r = k < 0 ? [] : [v.slice(k + 1).trim()];
    if (m.length > 26 && (k = at(m, /^, /)) > 0 && /\d|무료/.test(m.slice(0, k))) { r.unshift(m.slice(k + 2)); m = m.slice(0, k); }
    const x = /^(.+?)\s*\(([^()]+)\)$/.exec(m.trim()); if (x) { m = x[1]; r.unshift(x[2]); }
    return [m.trim(), r.join(' · ').replace(/\s*;\s*/g, ' · ')]; };
  // 12-28 '~함·~임·~없음'으로 끝난 조사 글을 화면에서 '~니다'로(정한 말만. 포함·마감·사물함·지명은 그대로)
  const plain = t => F || !t ? t : String(t).replace(/([가-힣]+)(?=$|\s*[;,.·)])/g, w => { const r = (a, b) => w.slice(0, -a) + b;
    if (/^(?:미|불)?포함$|(?:디르|사물|보관|우편|군|명|결|쾌)함$|(?:타|모|게|책|부|선|재|신)임$|^(?:마|영|독|예|공)감$/.test(w)) return w;
    if (/(?:있|없|닫|받|않|많|적|좋|같|낮|높|좁|넓|찾|잦|닫았|했|됐|었|았)음$/.test(w)) return r(1, '습니다');
    if (/(?:걸어|올라|들어|내려|따라|건너|지나|돌아|나|^)감$/.test(w)) return r(1, '갑니다');
    if (/(?:나|돌아|^)옴$/.test(w)) return r(1, '옵니다');
    if (/^열음$/.test(w)) return '엽니다';
    if (/^쉼$/.test(w)) return '휴무';
    if (/(?:열|닫힘|걸|내|빌|올|풀|잠)림$|닫힘$/.test(w)) return /힘$/.test(w) ? r(1, '힙니다') : r(1, '립니다');
    if (/(?:이어|달라|길어|짧아|바뀌어|멀어|넓어)짐$/.test(w)) return r(1, '집니다');
    if (/^냄$/.test(w)) return '냅니다'; if (/^(?:만|지)남$/.test(w)) return r(1, '납니다'); if (/^보임$/.test(w)) return '보입니다'; if (/^둘러봄$/.test(w)) return '둘러봅니다'; if (/바뀜$/.test(w)) return r(1, '뀝니다');
    if (/됨$/.test(w)) return r(1, '됩니다');
    if (/(?:하|못|편|이동|운영|가능|필요|이용|출발|하차|탑승|진입|접근|시작|집합|운전|기부|도보|정|변경|휴무|확인|예약|연결|도착|통과|구매|결제|위치|운행|제한|안전|편리|복잡|^)함$/.test(w)) return r(1, '합니다');
    if (/(?:기준|운영|투어|주차장|별도|무료|유료|요금|밖|휴무|폐쇄|위주|분|길|일|필수|중단|시작|종점|입구|정류장|역|곳|것|시간|구간|가격|금액|자유|가능|상태|휴관|휴장)임$/.test(w)) return r(1, '입니다');
    return w; });
  const nw = t => { const x = esc(plain(t)).replace(/\d{1,2}:\d\d\s?[–~\-]\s?\d{1,2}:\d\d/g, y => `<span class="nw">${y}</span>`); return F ? x.replace(/^(매일|성인|입장료|무료)/, sp('$1')) : x; };
  const wk = pracDay(d.h, key);
  const off = pracClosed(p.prac, key), m = /-(\d+)-(\d+)$/.exec(key || '');
  const hours = wk && `<div><h3>운영 시간</h3><p class="pv">${off ? `${sp(wk.wd + '요일')} ${sp('휴무')}` : wk.map[wk.wd] ? `${sp(wk.wd + '요일')} ${/^휴/.test(wk.map[wk.wd]) ? sp('휴무') : nw(wk.map[wk.wd])}` : `${sp(wk.wd + '요일')} ${sp('휴무')}`}</p><ul class="pw">${[...wk.W].map(x => `<li${x === wk.wd && !off ? ' class="on"' : ''}><b>${x}</b>${nw(wk.map[x] ? wk.map[x].replace(/^휴[관무]$/, '휴무') : '휴무')}</li>`).join('')}</ul>${wk.rest.length && !F ? `<p class="pr">${nw(wk.rest.join(' · '))}</p>` : ''}</div>`;
  const cell = (k, v) => { if (!v) return F ? '' : `<div class="pc0"><h3>${k}</h3><p class="pn">확인된 안내가 없습니다</p></div>`; const [m, r] = cut(v); return `<div><h3>${k}</h3><p class="pv${m.length > 26 ? ' l' : ''}">${nw(m)}</p>${r ? `<p class="pr">${nw(r)}</p>` : ''}</div>`; };
  const long = !!wk || [d.h, d.fee].some(v => v && (cut(v)[0].length > 22 || v.length > 60));
  const RS = { 필요: '예약해야 합니다', 권장: '예약하는 편이 좋습니다', 불필요: '예약 없이 갑니다' };
  const rows = [['정기 휴무', F && d.offT ? d.offT : F && d.off ? { html: d.off.split(/\s*[·,]\s*/).map(sp).join(', ') } : d.off && d.off.replace(/^정기 휴무(?:일)? /, '')], ['예약', d.rsv && !/폐쇄 중|전면 휴관|매일 \(폐쇄/.test(`${d.h || ''} ${d.off || ''}`) && (RS[d.rsv] || d.rsv)], ['알아둘 것', d.nt], ['가는 법', d.go], ['주소', F ? adF(d.ad) : d.ad]].filter(r => r[1]);
  if (!d.h && !d.fee && !rows.length) return '';
  const memo = d.memo && /폐쇄|공사|휴관|휴업|기준|다름|변경|중단|운휴|시즌/.test(d.memo) && !/두 줄|뮤즈|피클|Claude|좌표|순번|대표 업체|출처|표기|구 정보|충돌|상충|미확인|접속|안내 페이지/.test(d.memo) ? d.memo : '';
  const src = [...new Map((d.src || []).map(u => [host(u), u])).entries()].filter(([h]) => h).slice(0, 3);
  return `<section class="panel prac${F ? ' fl' : ''}"><h2>${F && !d.h && !d.fee ? '주소와 공식 안내' : '운영 시간과 요금'}</h2>
    ${off && !wk ? `<p class="poff">${+m[1]}월 ${+m[2]}일은 휴무입니다</p>` : ''}
    ${d.h || d.fee ? `<div class="p2${long || (F && !(d.h && d.fee)) ? ' s' : ''}">${hours || cell('운영 시간', d.h)}${cell('요금', d.fee)}</div>` : ''}
    ${rows.length ? `<dl>${rows.map(r => `<dt>${r[0]}</dt><dd>${r[1].html || esc(plain(r[1]))}</dd>`).join('')}</dl>` : ''}
    ${memo ? `<p class="pm">${esc(memo)}</p>` : ''}
    ${/^https?:/.test(d.ru || '') || d.ou ? `<p class="pb">${/^https?:/.test(d.ru || '') ? lk(d.ru, '예약 페이지') : ''}${d.ou ? lk(d.ou, '공식 사이트') : ''}</p>` : ''}
    <p class="ps">${d.ck ? `${F ? sp('안내 확인일') + ' ' + esc(d.ck.replace(/-/g, '.')) : esc(d.ck.replace(/-/g, '.')) + ' 확인'}` : ''}${src.length ? ` · ${sp('출처')} ${src.map(([h, u]) => lk(u, h)).join(', ')}` : ''}<br>${sp('바뀔 수 있으니 떠나기 전에 공식 안내를 확인하십시오')}</p></section>`;
}
// 공식 해수욕장 예보(국립해양조사원 해수욕지수, beaches.json): 가까운 해수욕장 하나의 오전·오후 값
let beachesP;
async function beachPanel(p, km = 15) {
  const j = await (beachesP ||= fetch(`data/beaches.json?t=${Math.floor(Date.now() / 1800000)}`).then(r => (r.ok ? r.json() : { beaches: [] })).catch(() => ({ beaches: [] })));
  const b = (j.beaches || []).filter(x => x.lat).map(x => ({ ...x, km: kmBetween(p, x) })).filter(x => x.km <= km).sort((x, y) => x.km - y.km)[0];
  if (!b) return '';
  const rows = b.days.slice(0, 6).map(d => `<tr><th>${esc((d.date || '').slice(5).replace('-', '/'))} ${esc(d.half || '')}</th><td>${esc(d.wave ?? '-')}m</td><td>${esc(d.wtemp ?? '-')}°C</td><td>${esc(d.atemp ?? '-')}°C</td><td>${esc(d.wind ?? '-')}m/s</td></tr>`).join('');
  const open = b.days[0]?.open;
  return `<section class="panel beachp"><div class="panel-h"><h2>공식 해수욕장 예보</h2><small><span>${esc(b.name)}</span> · <span>약 ${Math.round(b.km)}km</span>${open ? ` · <span>${esc(open)}</span>` : ''}</small></div>
    <div class="env-wrap"><table class="envt"><thead><tr><th>때</th><th>최대 파고</th><th>수온</th><th>기온</th><th>최대 풍속</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="note">해양수산부 국립해양조사원 해수욕지수(공공누리 제1유형). 30분마다 새로 받습니다. 위 판정은 모델 값으로 계산하며, 이 표는 공식 예보를 나란히 보여 줍니다.</p></section>`;
}
// 이 장소 날씨·환경 자료: 모든 종목이 쓰는 값을 겹치지 않게 한데 모아 접어 둔다(지금 값, 오늘 범위)
const ENV = [
  ['하늘·비', [['rain', '강수', 'mm/h', 1], ['pop', '강수 확률', '%', 0], ['cloud', '구름 전체', '%', 0], ['cloudLow', '낮은 구름', '%', 0], ['cloudMid', '중간 구름', '%', 0], ['cloudHigh', '높은 구름', '%', 0], ['vis', '시정', 'km', 1, 0.001], ['cape', '대기 불안정(CAPE)', 'J/kg', 0]]],
  ['바람', [['wind', '지상 바람', 'm/s', 1, 1, 'windDir'], ['gust', '돌풍', 'm/s', 1], ['wind120', '120m 바람', 'm/s', 1, 1, 'windDir120'], ['wind850', '약 1.5km 바람', 'm/s', 1], ['wind700', '약 3km 바람', 'm/s', 1]]],
  ['기온·습도', [['temp', '기온', '°C', 1], ['feels', '체감온도', '°C', 1], ['dew', '이슬점', '°C', 1], ['dewSpread', '기온-이슬점', '°C', 1], ['rh', '습도', '%', 0], ['freeze', '0°C 고도', 'm', 0], ['snow', '적설', 'cm', 1]]],
  ['바다', [['wave', '파도', 'm', 1, 1, 'waveDir'], ['wavePeriod', '파도 주기', '초', 0], ['swell', '너울', 'm', 1, 1, 'swellDir'], ['swellPeriod', '너울 주기', '초', 0], ['current', '해류', 'm/s', 2, 1, 'currentDir'], ['sst', '수온', '°C', 1], ['tide', '조위', 'm', 2]]],
];
const DIR16 = d => (d == null ? '' : ['북', '북북동', '북동', '동북동', '동', '동남동', '남동', '남남동', '남', '남남서', '남서', '서남서', '서', '서북서', '북서', '북북서'][Math.round(d / 22.5) % 16]);
function envPanel(data) {
  const v = data.v, now = Date.now();
  let i = data.times.findIndex(t => t + 3600e3 > now); if (i < 0) i = data.times.length - 1;
  const key = local(data.times[i], data.offset).key, day = data.times.map((t, k) => (local(t, data.offset).key === key ? k : -1)).filter(k => k >= 0);
  const fmt = (x, d, m = 1) => (x == null ? '-' : (x * m).toFixed(d));
  const groups = ENV.map(([g, rows]) => {
    const tr = rows.filter(([k]) => v[k]?.some(x => x != null)).map(([k, n, u, d, m = 1, dk]) => {
      const vals = day.map(j => v[k][j]).filter(x => x != null), lo = Math.min(...vals), hi = Math.max(...vals);
      return `<tr><th>${n}</th><td>${fmt(v[k][i], d, m)}<small>${u}</small>${dk && v[dk]?.[i] != null ? ` <em>${DIR16(v[dk][i])}${k === 'current' ? '쪽으로' : '에서'}</em>` : ''}</td><td>${vals.length ? `${fmt(lo, d, m)}~${fmt(hi, d, m)}` : '-'}</td></tr>`;
    }).join('');
    return tr ? `<tbody><tr class="grp"><th colspan="3">${g}</th></tr>${tr}</tbody>` : '';
  }).join('');
  return `<details class="panel envp"><summary>${icon('table')}<b>이 장소 날씨·환경 자료</b><small>모든 종목에서 쓰는 값을 한데 모음 · 지금(${hhmm(data.times[i], data.offset)}) 값과 오늘 범위</small>${icon('caret-down').replace('ph ', 'ph caret ')}</summary>
    <div class="env-wrap"><table class="envt"><thead><tr><th>항목</th><th>지금</th><th>오늘 범위</th></tr></thead>${groups}</table></div></details>`;
}
// 날씨 자료 출처(라이선스 조건: Open-Meteo·ECMWF는 CC BY 4.0, Copernicus는 출처 문구 의무). 접힌 칸 밖에 늘 보이게 둔다.
// 이름·라이선스만 쓰고 한국어를 넣지 않는다(다국어 화면에서 번역 없이 그대로 보이게).
function wxCredit(d) {
  if (!d) return '';
  const a = (href, t) => `<a href="${href}" target="_blank" rel="noopener">${t}</a>`, om = a('https://open-meteo.com/', 'Open-Meteo.com');
  const parts = [], ko = (window.__lang || 'ko') === 'ko', lb = (k, e) => (ko ? k : e);   // 12-25 피클: 한국어 화면에 영어 이름표가 남지 않게
  if (d.source === 'Open-Meteo') parts.push(`Weather data by ${om} (${a('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')})`);
  else parts.push(`${lb('예보', 'Forecast')}: ${a('https://www.ecmwf.int/en/forecasts/datasets/open-data', 'ECMWF')} (CC BY 4.0), DWD ICON, NOAA GFS${/기상청|KMA/.test(d.source || '') ? `, ${a('https://www.data.go.kr/data/15084084/openapi.do', 'KMA')}` : ''}, processed by GONOGO`);
  // 지도에서 고른 지점은 가까운 등록 장소 값을 빌려 온다(서버 seaFrom/airFrom). 몇 km 떨어진 값인지 밝힌다
  const from = f => (f?.km != null ? ((window.__lang || 'ko') === 'ko' ? ` (가장 가까운 등록 장소, ${f.km}km)` : ` (nearest GONOGO spot, ${f.km} km)`) : '');
  if (d.marineSrc === 'cmems') parts.push(`${lb('바다', 'Marine')}: ${a('https://marine.copernicus.eu/', 'E.U. Copernicus Marine Service Information')}${from(d.seaFrom)}`);
  if (d.airSrc === 'cams') parts.push(`${lb('대기질', 'Air')}: ${a('https://atmosphere.copernicus.eu/', 'Copernicus Atmosphere Monitoring Service')}${from(d.airFrom)}`);
  if (d.source !== 'Open-Meteo') parts.push(`${lb('지난 기록', 'Past records')}: ${a('https://cds.climate.copernicus.eu/', 'Copernicus Climate Change Service ERA5')} · ${a('https://marine.copernicus.eu/', 'Copernicus Marine')}`);
  parts.push(`${lb('달별 수온', 'Sea temperature by month')}: ${a('https://cds.climate.copernicus.eu/', 'Copernicus Climate Change Service')} ERA5`);
  // 세계 새 장소의 좋은 시기(지역 대표 지점)는 NASA POWER 로 계산(tools/clim_zone.py, 12-21) — NASA 요청 표기 문구
  parts.push(`${lb('세계 지역의 지난 기록', 'Past records for world regions')}: ${a('https://power.larc.nasa.gov/', 'NASA Langley Research Center (LaRC) POWER Project')} funded through the NASA Earth Science/Applied Science Program`);
  // 12-15 P4: 한 줄(대표 출처 + Copernicus)만 보이고 나머지는 '출처 더 보기' 안에. Copernicus는 표기 조건(clear and visible) 때문에 보이는 줄에 둔다
  const lead = d.source === 'Open-Meteo' ? `Weather: ${om} (CC BY 4.0)` : `${(window.__lang || 'ko') === 'ko' ? '예보' : 'Forecast'}: ${a('https://www.ecmwf.int/en/forecasts/datasets/open-data', 'ECMWF')} (CC BY 4.0)`;
  // 12-15 사용자 결정: 보이는 줄에 Copernicus 정식 서비스 이름을 그대로 쓴다(짧은 이름 'ERA5·CAMS'만으로는 표기 조건이 애매)
  const cop = [a('https://cds.climate.copernicus.eu/', 'Copernicus Climate Change Service (ERA5)'), d.airSrc === 'cams' ? a('https://atmosphere.copernicus.eu/', 'Copernicus Atmosphere Monitoring Service') : '', d.marineSrc === 'cmems' ? a('https://marine.copernicus.eu/', 'E.U. Copernicus Marine Service Information') : ''].filter(Boolean).join(' · ');
  return `<div class="note wx-credit"><p>${lead} · ${cop}</p><details class="cr-more"><summary>출처 더 보기</summary><p>${parts.join(' · ')}</p></details></div>`;
}
function wireEnv() { /* 접기는 details 기본 동작 */ }
// 현장 영상: 유튜브 공개 라이브(data/livecams.json) 중 장소에서 가까운 것. 누르기 전에는 썸네일만(데이터 아끼기).
let camsP;
const kmBetween = (a, b) => { const R = 6371, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lon - a.lon) * r; const x = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
// 두 곳을 합친다: 유튜브 공개 라이브(livecams.json) + Windy 웹캠(windycams.json, tools/windycams.py 로 만든다)
const camsNear = async (p, km = 25) => {   // 12-22 대표 결정(피클 29): 25km 넘으면 현장 모습이 아니라 뺌(전엔 120km·웹캠 60km)
  const get = f => fetch(`data/${f}?v=${BUILD}`).then(r => (r.ok ? r.json() : { cams: [] })).catch(() => ({ cams: [] }));
  // 항구 해무 CCTV(seafog.json)는 깃허브가 30분마다 새로 받는다. 파일 주소에 10분 단위 꼬리를 붙여 오래된 사본을 피한다.
  const t10 = Math.floor(Date.now() / 600000);
  const [yt, wd, sf] = await (camsP ||= Promise.all([get('livecams.json'), get('windycams.json'), fetch(`data/seafog.json?t=${t10}`).then(r => (r.ok ? r.json() : { ports: [] })).catch(() => ({ ports: [] }))]));
  const all = [...(yt.cams || []).map(c => ({ ...c, src: 'yt' })), ...(wd.cams || []).map(c => ({ ...c, src: 'windy', kind: '웹캠', ch: 'Windy', embed: true })),
    ...(sf.ports || []).filter(x => x.lat).map(x => ({ ...x, src: 'khoa', kind: '항구 CCTV', name: `${x.name} 해무 CCTV`, embed: true }))];
  return all.map(c => ({ ...c, km: kmBetween(p, c) })).filter(c => c.km <= km).sort((x, y) => x.km - y.km).slice(0, 8);
};
function camPanel(cams) {
  if (!cams.length) return '';
  const one = (c, k) => `<button class="chipbtn ${k === 0 ? 'on' : ''}" data-cam="${k}">${esc(c.name)} <small>${c.km < 1 ? '바로 앞' : Math.round(c.km) + 'km'}</small></button>`;
  return `<section class="panel campanel"><div class="panel-h"><h2>현장 영상</h2><small>가까운 공개 라이브·웹캠</small></div>
    <div class="cam-view" data-k="0"></div>
    ${cams.length > 1 ? `<div class="chips-row wrap" style="padding:0 16px">${cams.map(one).join('')}</div>` : ''}
    <p class="note cam-note"></p></section>`;
}
function wireCam(root, cams) {
  const el = root.querySelector('.campanel'); if (!el) return;
  const show = k => {
    const c = cams[k], v = el.querySelector('.cam-view');
    el.querySelectorAll('[data-cam]').forEach(b => b.classList.toggle('on', +b.dataset.cam === k));
    if (c.src === 'khoa') {
      v.innerHTML = `<a class="cam-thumb" href="${esc(c.img)}" target="_blank" rel="noopener"><img src="${esc(c.img)}" alt="${esc(c.name)}"><span class="cam-cap">${esc(c.name)} · ${esc(c.time)} 사진</span></a>`;
      el.querySelector('.cam-note').innerHTML = `국립해양조사원 해무 CCTV · 10분 간격 정지 사진, 30분마다 새로 받음 · 장소에서 약 ${Math.round(c.km)}km · 출처: 해양수산부 국립해양조사원(공공누리 제1유형)`;
      return;
    }
    const yt = c.src === 'yt', live = yt ? `https://www.youtube.com/channel/${c.cid}/live` : c.detail, watch = yt ? `https://www.youtube.com/watch?v=${c.id}` : c.detail;
    v.innerHTML = `<button class="cam-thumb" aria-label="${esc(c.name)} ${yt ? '영상 재생' : '타임랩스 보기'}"><img src="${yt ? `https://i.ytimg.com/vi/${c.id}/hqdefault.jpg` : esc(c.img)}" alt=""><span class="cam-play">${icon('play-circle')}</span><span class="cam-cap">${esc(c.name)} · ${esc(c.kind)}${yt ? ' · 라이브' : ' · 최신 사진'}</span></button>`;
    v.querySelector('.cam-thumb').onclick = () => { if (!c.embed) { window.open(watch, '_blank', 'noopener'); return; }
      v.innerHTML = `<iframe src="${yt ? `https://www.youtube-nocookie.com/embed/${c.id}?autoplay=1&mute=1&playsinline=1&enablejsapi=1` : esc(c.player)}" title="${esc(c.name)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
      /* 6차 perf: 누른 뒤에만 재생(자동 재생 없음). 화면 밖이면 멈추고, 멀리 벗어나면 다시 정지 그림으로 */
      const fr = v.querySelector('iframe');
      if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (!fr.isConnected) return io.disconnect(); if (!es[0].isIntersecting && yt) fr.contentWindow?.postMessage('{"event":"command","func":"pauseVideo","args":""}', '*'); }); io.observe(fr);
        let seen = false; const far = new IntersectionObserver(es => { if (!fr.isConnected) return far.disconnect(); if (es[0].isIntersecting) seen = true; else if (seen) { far.disconnect(); io.disconnect(); show(k); } }, { rootMargin: '200% 0px' }); far.observe(fr); } };
    el.querySelector('.cam-note').innerHTML = yt
      ? `유튜브 <span data-noi18n>${esc(c.ch)}</span> <span>채널 · 장소에서 약 ${Math.round(c.km)}km</span>${c.note ? ` · <span>${esc(c.note)}</span>` : ''}. <span>방송이 끝났으면</span> <a href="${live}" target="_blank" rel="noopener">채널의 지금 라이브</a>에서 봅니다.${c.embed ? '' : ' 이 영상은 유튜브에서 열립니다.'}`
      : `실시간 영상이 아니라 웹캠이 몇 분~몇 시간 간격으로 찍어 올린 최신 사진입니다(웹캠마다 다름). 누르면 오늘 찍힌 사진을 이어 붙인 타임랩스. 장소에서 약 ${Math.round(c.km)}km. Webcams provided by <a href="https://www.windy.com/" target="_blank" rel="noopener">windy.com</a> · <a href="${esc(c.detail)}" target="_blank" rel="noopener">Windy에서 보기</a>`;
  };
  el.querySelectorAll('[data-cam]').forEach(b => b.onclick = () => show(+b.dataset.cam));
  show(0);
}
// 활동 조건 화면 지도의 보기: 활동마다 쓸모 있는 것만, 첫째가 기본
const CMODES = id => (['diving', 'scuba', 'surf', 'fishing'].includes(id) ? [['sea', '바다 상태', 'waves'], ['clouds', '구름·태풍', 'cloud'], ['', '기본', 'map-trifold']]
  : id === 'astrophoto' ? [['lights', '광해 지도', 'lightbulb'], ['star', '오늘 밤 구름', 'moon-stars'], ['clouds', '구름·태풍', 'cloud'], ['', '기본', 'map-trifold']]
  : [['', '기본', 'map-trifold'], ['clouds', '구름·태풍', 'cloud'], ['lights', '광해 지도', 'lightbulb']]);
// 지도 위 종목 고르기 순서
const FILTER_ACTS = ['diving', 'scuba', 'astrophoto', 'camping', 'hike', 'surf', 'fishing', 'paraglide', 'skydive', 'aviation', 'drone'];
// 활동 표지 한 줄(화보 문구)
const TAGLINE = { diving: '한 번의 숨으로 들어가는 바다', scuba: '오래 머무는 바닷속', astrophoto: '어두운 하늘을 찾아서', drone: '위에서 내려다보는 풍경', skydive: '구름 위에서 뛰어내리는 순간', aviation: '직접 조종하는 하늘', surf: '파도 하나를 기다리는 시간', paraglide: '바람을 타고 떠오르기', hike: '능선 위에서 맞는 아침', fishing: '물때를 읽는 새벽', camping: '하룻밤 머무는 자리' };
const TABS = [   // 12-23 새 화면: 찾기(첫 화면) · 체험 · 지도 · 내 여행. 소식·찜 목록·소개는 첫 화면 맨 아래와 내 여행 안에, 내 정보는 PC 위 막대 끝·폰 위 막대 단추
  { id: 'home', name: '찾기', icon: 'magnifying-glass', href: '#/' },
  { id: 'acts', name: '둘러보기', icon: 'squares-four', href: '#/acts' },
  { id: 'map', name: '지도', icon: 'map-trifold', href: '#/m' },
  { id: 'mine', name: '내 여행', icon: 'suitcase-rolling', href: '#/trips' },
  { id: 'settings', name: '내 정보', icon: 'user-circle', href: '#/settings' },
];
const settingsBtn = () => `<a class="icon-btn bar-me" href="#/settings" aria-label="내 정보" title="내 정보">${icon('user-circle')}</a>`;   // 12-22 대표: 설정은 아래 탭(폰)·위 메뉴 '로그인→설정'(PC)으로. 폰 오른쪽 위 자리엔 언어 단추

// 설정 탭(12-13): 로그인 안 한 사람한테는 '로그인'으로 보인다(로그인 기능이 켜진 사이트만). 지난 상태를 기억해 처음부터 맞게 그린다
const authOut = () => { const st = store.get('authState'); return st !== 'in' && st !== 'na'; };   // 12-22: 처음 열 때(상태 모름)도 '로그인'으로
const tabLook = x => x;   // 12-22: 로그인 전후 모두 '내 정보'(누르면 로그인 전엔 로그인 창)
const tabHref = x => (x.id === 'blog' && (window.__lang || 'ko') !== 'ko' ? '/en/blog/' : x.href);
const tabA = (x, tab) => `<a href="${tabHref(x)}" class="${tab === x.id ? 'on' : ''}${x.id === 'settings' ? ' tab-set' : ''}" ${tab === x.id ? 'aria-current="page"' : ''}>${icon(x.icon)}<span>${x.name}</span></a>`;
const tabbarHtml = tab => `<nav class="tabbar" aria-label="메뉴">${TABS.filter(x => x.id !== 'settings').map(x => tabA(x, tab)).join('')}${tabA(tabLook(TABS.find(x => x.id === 'settings')), tab)}</nav>`;   /* 12-22: PC 위 메뉴는 운영 정보 · 로그인 · 종 순서, 폰은 아래 5번째 칸 */
async function refreshAuth(force = false) {
  const m = await meNow(force);
  const st = !m.login ? 'na' : m.user ? 'in' : 'out';
  if (store.get('authState') === st) return m;
  store.set('authState', st);
  document.querySelectorAll('.tabbar a[href="#/settings"]').forEach(a => { const x = tabLook(TABS.find(t => t.id === 'settings')); a.innerHTML = `${icon(x.icon)}<span>${x.name}</span>`; });
  return m;
}
// 로그인 창(12-13 사용자): 로그인 안 한 사람이 '로그인' 탭을 누르면 설정 화면 대신 작은 로그인 창. 로그인되면 탭이 '설정'으로 바뀐다
{ /* 12-22 대표 '반박자 늦게 툭': 종이 서버 답(로그인 켜짐) 뒤에 붙어 윗줄 막대가 40px 밀렸음 → 지난번에 켜져 있었거나 실제 사이트면 바로 붙이고, 답이 '꺼짐'이면 뗌 */
  let was = null; try { was = localStorage.getItem('ac:bell'); } catch (_) {}
  if (was === '1' || (was == null && !/^(localhost|127\.)/.test(location.hostname))) mountBell(); else document.body.classList.add('no-bell');
  import('./ui/account.js?v=20270101011900').then(m => m.config()).then(c => { try { localStorage.setItem('ac:bell', c.google ? '1' : '0'); } catch (_) {} if (c.google) mountBell(); else document.body.classList.add('no-bell'); }).catch(() => {}); }   // 오른쪽 위 종(로그인 기능이 켜진 사이트만)
window.__openLogin = reason => openLoginModal({ icon, reason, onDone: async () => {
  await refreshAuth(true);
  const done = await finishPendingAlert();   // 누르려던 알림이 있으면 그 설정 창이 바로 열린다
  if (!done) toast('로그인했습니다');
  dispatchEvent(new Event('gonogo:alerts'));
} });
document.addEventListener('click', e => {
  const a = e.target.closest('.tabbar a[href="#/settings"], .bar-me, [data-login]');
  if (!a || (a.matches('.tabbar a') && !authOut())) return;
  e.preventDefault(); window.__openLogin();
}, true);
// 뒤로가기는 항상 "직전 화면"으로: 앱 안에서 한 번이라도 옮겨 다녔으면 브라우저 뒤로, 처음 들어온 화면이면 정해 둔 곳으로
let NAVS = 0;
// PC 두 칸의 왼쪽 칸: 위에 고정, 넘치는 만큼만 칸 안에서 스크롤. 더 내릴 게 있으면 아래를 흐리게(.more)
const dlMore = dl => dl.classList.toggle('more', dl.scrollTop + dl.clientHeight < dl.scrollHeight - 4);
// 화면 모드 단추(위 막대와 지구본 화면에서 같은 자리)
const nextTheme = () => { const t = THEMES.find(x => x.id === theme()); return [t, THEMES[(THEMES.indexOf(t) + 1) % THEMES.length]]; };
// 언어 고르기(지구 아이콘). 언어 이름은 번역하지 않는다(data-noi18n). 고르면 같은 화면을 그 언어 주소로 다시 연다.
const LANG_LIST = [['ko', '한국어'], ['en', 'English'], ['ja', '日本語'], ['zh', '中文'], ['es', 'Español']];
const langBtn = () => { const cur = window.__lang || 'ko'; return `<details class="lang-pick" data-noi18n><summary class="icon-btn" aria-label="Language" title="Language"><b>${cur.toUpperCase()}</b></summary><div class="lang-menu">${LANG_LIST.map(([c, n]) => `<button type="button" data-lang="${c}" class="${c === cur ? 'on' : ''}">${n}</button>`).join('')}</div></details>`; };
// 공유 단추: 장소면 '링크'와 '판정 카드 이미지' 중 고르는 작은 메뉴, 아니면 바로 링크 공유(안 되면 주소 복사)
// 좌표 작은 카드(이름·종목 글씨를 누르면): 하나만 열고, 바깥을 누르면 닫는다. '복사'는 좌표를 클립보드로
document.addEventListener('click', e => {
  const cp = e.target.closest('[data-copyco]');
  if (cp) { e.stopPropagation(); const v = cp.dataset.copyco, was = cp.textContent, done = () => { cp.textContent = '복사됨'; setTimeout(() => { cp.textContent = was; }, 1200); };
    navigator.clipboard?.writeText(v).then(done, () => prompt('좌표', v)) ?? prompt('좌표', v); return; }
  const box = e.target.closest('[data-co]')?.closest('.has-co');
  document.querySelectorAll('.has-co.co-open').forEach(x => { if (x !== box) x.classList.remove('co-open'); });
  if (box && !e.target.closest('.cpop')) box.classList.toggle('co-open');
  // 화면 밖으로 잘리지 않게: 오른쪽이 넘치면 오른쪽 끝에 맞추고, 그래도 넘치면 화면 안으로 민다
  const pop = box?.classList.contains('co-open') && box.querySelector(':scope > .cpop');
  if (pop) { pop.style.left = ''; pop.style.right = ''; pop.style.transform = ''; let r = pop.getBoundingClientRect();
    if (r.right > innerWidth - 8) { pop.style.left = 'auto'; pop.style.right = '0'; r = pop.getBoundingClientRect(); }
    if (r.left < 8) pop.style.transform = `translateX(${Math.round(8 - r.left)}px)`; }
});
const toast = msg => { const t = document.createElement('div'); t.className = 'share-toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 1800); };
/* 12-23 세계 장소(w…)는 /p/ 페이지가 없어 받은 사람이 '페이지를 찾을 수 없습니다'를 봤음 → /w/<id>(한국어 미리보기 있음), 다른 언어는 앱 주소로 */
const shareUrl = id => { const L = window.__lang || 'ko', pre = L === 'ko' ? '' : `/${L}`; return !/^w[0-9a-f]{8}$/.test(id) ? `${location.origin}${pre}/p/${id}/` : `${location.origin}/w/${id}?l=${L}`; };   // 누르면 앱의 그 장소, 미리보기는 가로 티켓(functions/w)
async function shareLink(id, name) {
  const url = id ? shareUrl(id) : location.href;
  const title = `${(window.__tr || (x => x))(name || '')} · GONOGO`;
  try { if (navigator.share) { await navigator.share({ title, url }); return; } } catch (err) { if (err?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); } catch { /* */ }
  toast('링크를 복사했어요');
}
document.addEventListener('click', async e => {
  const m = e.target.closest('.share-menu button');
  if (m) {
    e.preventDefault(); const menu = m.closest('.share-menu'), { id, name } = menu.dataset; menu.remove();
    try { hit([`share:${m.dataset.kind === 'link' ? 'link' : 'card'}`]); } catch { /* 통계 실패가 공유를 막지 않게 */ }
    if (m.dataset.kind === 'link') return shareLink(id, name);
    const p = placeById(id); if (!p) return;
    const act = (window.__hash().match(/#\/(?:map\/p|detail)\/[^/]+\/([a-z]+)/) || [])[1];
    toast('카드를 만드는 중…');
    try { const { shareCard } = await import('./ui/sharecard.js?v=20270101011900'); 
      const r = await shareCard(p, act, shareUrl(id), { shut: key => noGoDay(p, key)?.[0] === '휴무' }); if (r === 'saved') toast('카드 이미지를 저장했어요'); }
    catch { toast('카드를 만들지 못했어요'); }
    return;
  }
  if (!e.target.closest('.share-menu')) document.querySelectorAll('.share-menu').forEach(x => x.remove());
  const b = e.target.closest('[data-share]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  if (!b.dataset.share) return shareLink('', b.dataset.name);
  const menu = document.createElement('div'); menu.className = 'share-menu'; menu.dataset.id = b.dataset.share; menu.dataset.name = b.dataset.name || '';
  menu.innerHTML = `<button type="button" data-kind="link">${icon('link-simple')}링크 공유</button><button type="button" data-kind="card">${icon('image')}판정 카드 이미지</button>`;
  document.body.appendChild(menu);
  const r = b.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
  menu.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.right - w))}px`;
  menu.style.top = `${r.bottom + h + 8 > innerHeight ? r.top - h - 6 : r.bottom + 6}px`;
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-lang]'); if (b) { try { localStorage.setItem('ac:lang', b.dataset.lang); } catch { /* */ } location.href = window.__langHref(b.dataset.lang); return; }
  document.querySelectorAll('.lang-pick[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; });
});
const themeBtn = () => { const [t, n] = nextTheme(); return `<button class="icon-btn" id="theme" aria-label="화면 모드: ${t.name}. 누르면 ${n.name}" title="화면 모드: ${t.name}">${icon(t.icon)}</button>`; };
// 모드를 바꾸면 그 모드 아이콘을 화면 가운데 크게 잠깐 띄운다(자동이 지금 모드와 같아 화면이 안 바뀌어도 눌린 걸 알 수 있게)
let themeFlashT = 0;
function themeFlash(t) {
  document.querySelector('.theme-flash')?.remove(); clearTimeout(themeFlashT);
  const el = document.createElement('div'); el.className = 'theme-flash'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = icon(t.icon);
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('in'));
  themeFlashT = setTimeout(() => { el.classList.remove('in'); el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 750);
}
window.__mapTop = () => langBtn() + themeBtn().replace('id="theme"', 'data-thm');   // 새 지도(폰)는 윗줄이 없어 제목 옆에(12-23)
const flipTheme = () => { const n = nextTheme()[1]; setTheme(n.id); if (HOME) { HOME.destroy(); HOME = null; homeKeep().innerHTML = ''; } route(); themeFlash(n); }; window.__nextTheme = flipTheme;
const wireTheme = () => { const b = document.getElementById('theme'); if (b) b.onclick = flipTheme; };
function frame(title, body, { back = null, sub = '', wide = false, tab = null, right = '', keep = false } = {}) {
  const main0 = keep && $app.querySelector(':scope > main');
  if (main0) {   // 장소 페이지(/p/<id>/)로 들어옴: 미리 넣은 본문(main)은 두고 머리·바닥·아래 탭만 앱 것으로 바꾼다(12-15)
    const t = document.createElement('div'); t.innerHTML = frameHtml(title, '', { back, sub, wide, tab, right });
    // 바닥 글(footer)은 미리 넣은 것을 둔다: 장소 목록·나라·종목·다른 언어 링크와 자료 출처가 들어 있다
    for (const sel of ['header.bar', 'nav.tabbar']) { const n = t.querySelector(`:scope > ${sel}`), o = $app.querySelector(`:scope > ${sel}`); if (!n) continue; if (o) o.replaceWith(n); else if (sel === 'header.bar') $app.prepend(n); else $app.append(n); }
  } else $app.innerHTML = frameHtml(title, body, { back, sub, wide, tab, right });
  footAbout();
  wireTheme(); fillFootHit($app);
  $app.querySelector('.bar a.bar-back')?.addEventListener('click', e => { if (NAVS > 1) { e.preventDefault(); history.back(); } });
}
// 6차: 모든 화면 맨 아래 면책 줄 옆 '운영 정보'(장소 페이지로 들어와 미리 넣은 바닥 글은 번역을 안 거치므로 언어별 글을 직접)
const ABOUT_T = { ko: '운영 정보', en: 'About', ja: '運営情報', zh: '运营信息', es: 'Acerca de' };
function footAbout() { const p = $app.querySelector(':scope > footer.foot > p'); if (p && !p.querySelector('.foot-about')) p.insertAdjacentHTML('beforeend', `<a class="foot-about" href="#/about" data-noi18n>${ABOUT_T[window.__lang] || ABOUT_T.ko}</a>`); }
function frameHtml(title, body, { back = null, sub = '', wide = false, tab = null, right = '' } = {}) {
  return `
    <header class="bar">
      ${back ? `<div class="bar-l"><a class="icon-btn bar-back" href="${back}" aria-label="뒤로" title="뒤로">${icon('arrow-left')}</a><a class="bar-home logo" href="#/" aria-label="${APP_NAME} 처음으로" title="처음 화면으로">${LOGO}</a></div>` : `<a class="brand logo" href="#/" aria-label="${APP_NAME} 처음으로">${LOGO_WM}</a>`}
      ${back ? `<div class="title"><h1>${esc(title)}</h1>${sub ? `<small>${esc(sub)}</small>` : ''}</div>` : ''}
      <div class="bar-r">${right}${langBtn()}${themeBtn()}${settingsBtn()}${topBell()}</div>
    </header>
    <main class="${wide ? 'wide' : ''}">${body}</main>
    <footer class="foot">
      <p>정보 제공용 추정치입니다. 안전 판단의 단독 근거로 사용하지 마십시오.</p>
      ${(() => { try { return localStorage.getItem('ac:nostat') === '1' ? '<p class="nostat-note"><a href="/me/">이 기기는 통계 제외 중</a></p>' : ''; } catch { return ''; } })()}
      <p>자료: <a href="${SOURCE_CREDIT.url}" target="_blank" rel="noopener">ECMWF</a> (CC BY 4.0) · <a href="${AIR_CREDIT.url}" target="_blank" rel="noopener">Copernicus Atmosphere Monitoring Service</a> · Copernicus Climate Change Service · OpenStreetMap</p>
      <p class="vf-foot" data-vfall hidden></p>
      <details class="cr-more"><summary>출처 더 보기</summary><p>자료: <a href="${SOURCE_CREDIT.url}" target="_blank" rel="noopener">${SOURCE_CREDIT.text}</a> · <span>판정 적중 비교에 쓴 지난 날씨</span> <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo (CC BY 4.0)</a> · <a href="${AIR_CREDIT.url}" target="_blank" rel="noopener">${AIR_CREDIT.text}</a> · 천체 계산 astronomy-engine · 지도 OpenFreeMap, OpenMapTiles, OpenStreetMap · 위성 We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS) · 구름 위성 JMA Himawari(가공), NOAA GOES · 열대저기압 GDACS (EC JRC) · 지형 Mapzen Terrain Tiles</p></details>
    </footer>
    ${tabbarHtml(tab)}`;
}

// 맨 위로: 지도(지구본) 말고 모든 화면에서 많이 내려가면 오른쪽 아래(커뮤니티 단추 위)에 뜬다(12-10)
{ const fab = document.createElement('button'); fab.type = 'button'; fab.className = 'top-fab'; fab.setAttribute('aria-label', '맨 위로'); fab.title = '맨 위로'; fab.innerHTML = icon('arrow-up');
  fab.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  const upd = () => fab.classList.toggle('show', !/^#\/map(\/|$)|^#?$/.test(window.__hash()) && window.scrollY > 700);
  addEventListener('scroll', upd, { passive: true }); addEventListener('hashchange', () => setTimeout(upd, 50));
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(fab)); if (document.body) document.body.appendChild(fab); }

// ---------- 화면들 ----------
function splash() {
  $app.innerHTML = `<div class="splash"><h1>${APP_NAME}</h1><p>장소와 시간별 활동 조건</p></div>`;
  setTimeout(() => { location.hash = '#/m'; }, 700);
}

// 한 장소의 활동별 "지금"과 "오늘 최적"
function nowAndBest(a, p, data) {
  const days = buildDays(a, data, { ...p, sea: data.sea, fresh: p.sea === false && !p.custom });
  const nowMs = Date.now();
  const now = days.flatMap(d => d.hours).find(h => h.ms <= nowMs && nowMs < h.ms + 3600e3) || null;
  const s = nextSummary(a, data, { ...p, sea: data.sea, fresh: p.sea === false && !p.custom });
  return { now, best: s?.best || null, day: s?.day || null };
}
/* 레이어 지도 점 카드(12-16 저녁 사용자: 자세히 화면 오른쪽 판정 카드 한 장 그대로): 오늘(밤) 판정 부품 + 최적 시간. 판정 안 하는 곳은 null */
function miniVerdict(a, p, data) {
  if (noJudge(p)) return null;
  const days = buildDays(a, data, { ...p, sea: data.sea, fresh: p.sea === false && !p.custom });
  if (!days.length) return null;
  const night = a.window.to <= a.window.from, day = days[0];
  const ahead = day.hours.filter(x => x.ms + 3600e3 > Date.now()), best = dayBest(day);
  const h = day.hours[bestAt(day, best)];
  if (!h) return null;
  return `${a7Lab(days, 0, night)}${a7Core({ a, data, days, di: 0, h })}${a7Best({ a, data, best })}`;
}
function actGrid(p, data, acts) {
  return `<div class="ag" role="table">
    <div class="ag-h" role="row"><span></span><span>지금</span><span>오늘 최적</span></div>
    ${acts.map(a => {
      const { now, best, day } = nowAndBest(a, p, data);
      return `<a class="ag-r" role="row" href="#/detail/${p.id}/${a.id}">
        <span class="ag-a"><span class="lead">${icon(a.icon)}</span><b>${esc(a.short)}</b></span>
        <span>${now ? badge(now.level, a.verdicts[now.level].split(' ')[1]) : '<small class="muted">시간대 아님</small>'}</span>
        <span>${best ? `${badge(best.level, a.verdicts[best.level].split(' ')[1])}<small>${dayLabel(day.label) === dayLabel(local(Date.now(), data.offset)) ? '' : dayLabel(day.label) + ' '}${hhmm(best.from, data.offset)}~${hhmm(best.to, data.offset)}</small>` : '-'}</span>
      </a>`;
    }).join('')}
  </div>`;
}

const QUICK = {
  star: { act: 'astrophoto', legend: '<b>오늘 밤 23시</b><span class="lg"><i class="sw cloud"></i>구름</span><span class="lg"><i class="sw lights"></i>도시 불빛</span><span class="lg-note">둘 다 없는 어두운 곳이 좋습니다</span>' },
  sea: { act: 'diving', legend: '<b>파도</b><span class="lg"><i class="sw" style="background:#188038"></i>잔잔</span><span class="lg"><i class="sw" style="background:#f9ab00"></i>약간</span><span class="lg"><i class="sw" style="background:#e8710a"></i>거침</span><span class="lg"><i class="sw" style="background:#d93025"></i>높음</span><span class="lg-note">등록한 바다 장소 둘레만 칠합니다</span>' },
};

// 첫 화면: 지구본(장소 고르기 → 판정 카드 → 자세히). 레이어 지도(광해·바다·구름)는 #/map/layers.
let HOME = null;
window.__placeName = id => placeById(id)?.name || null;
window.__placeActs = id => placeById(id)?.acts || [];   // 후기 쓰기: 붙인 장소의 첫 종목을 기본 꼬리표로   // 커뮤니티 글쓰기에서 붙일 장소 이름 표시
function homeGlobe(pid, aid) {
  let place = pid ? placeById(pid) : null;
  // 12-22 피클 N2: 처음 여는 세계 장소 공유 링크(#/map/p/w…)는 아직 자료를 안 받아 '없는 장소'로 튕겼음 → 위치 색인(id→나라·지역)으로 찾아 지도가 준비되면 카드를 연다
  if (pid && !place && /^w[0-9a-f]{8}/.test(pid)) {
    const wid = pid; pid = null; history.replaceState(null, '', '#/m');
    (async () => {
      try {
        const z = (await (await fetch(`/data/world/index/loc/${wid.slice(1, 3)}.json?v=20270101011900`)).json())[wid];
        if (z) { for (let i = 0; i < 150 && !window.__world; i++) await new Promise(r => setTimeout(r, 100)); if (window.__world && await window.__world.openPlace(z[0], z[1], z[3] || wid)) return; }
      } catch { /* 아래 안내로 */ }
      toast({ en: 'Place not found. Please pick it again on the map.', ja: '場所が見つかりません。地図から選び直してください。', zh: '找不到该地点,请在地图上重新选择。', es: 'No se encontró el lugar. Vuelve a elegirlo en el mapa.' }[window.__lang] || '장소를 찾을 수 없습니다. 지도에서 다시 골라 주십시오.');
    })();
  }
  if (pid && !place) {   // 없는 장소 주소: 마지막에 보던 장소를 띄우지 않고 알린 뒤 지구본으로
    history.replaceState(null, '', '#/m'); setTimeout(() => toast({ en: 'Place not found. Please pick it again on the map.', ja: '場所が見つかりません。地図から選び直してください。', zh: '找不到该地点,请在地图上重新选择。', es: 'No se encontró el lugar. Vuelve a elegirlo en el mapa.' }[window.__lang] || '장소를 찾을 수 없습니다. 지도에서 다시 골라 주십시오.'), 300);
    if (HOME && document.body.contains(HOME.el)) return HOME.sync(null, aid);
  }
  // 지구본은 #app 밖(#homekeep)에 두고, 다른 화면에 가 있는 동안 숨겨 둔다. 돌아오면 다시 만들지 않고 보여 주기만 한다.
  if (HOME && document.body.contains(HOME.el)) { const wasParked = !!document.getElementById('homekeep')?.hidden; unparkHome(); if (wasParked && !place) { HOME.sync(null, aid); return HOME.reset(); } return HOME.sync(place, aid); }   // 다른 화면에서 '지도'로 돌아오면 처음 지구본으로(전에 새로 만들 때와 같게)
  HOME?.destroy(); HOME = null;
  document.body.classList.add('is-home');
  $app.innerHTML = '';
  const keep = homeKeep(); keep.hidden = false;
  keep.innerHTML = `<div id="home2"></div>${tabbarHtml('map')}`;
  HOME = mountHome(document.getElementById('home2'), { loadPlace, places: PLACES, dark: isDark, fits, initial: place || aid ? { place, act: aid } : null, onCompare: addCompare, topRight: langBtn() + themeBtn() + settingsBtn() + topBell(), envHtml: d => envPanel(d) + wxCredit(d), fav: { is: isFav, toggle: toggleFav } });
  wireTheme();
  if (!place && !aid) setTimeout(mapHint, 2500);   /* 6차: 이미 고른 사람은 지도 위 한 줄 안내(한 번) */
}
// ---------- 비교 담기(최대 3곳, 같은 종목) ----------
const CMP = 'ac:cmp';
const cmpList = () => { try { return JSON.parse(sessionStorage.getItem(CMP)) || []; } catch { return []; } };
function addCompare({ p, act }) {
  let l = cmpList().filter(x => x.id !== p.id);
  l.push({ id: p.id, act: act.id, name: p.name, lat: p.lat, lon: p.lon });
  l = l.slice(-3);
  try { sessionStorage.setItem(CMP, JSON.stringify(l)); } catch { /* */ }
  location.hash = '#/compare';
}

// 레이어 지도: 위 탭으로 무엇을 볼지 고르면 지도 전체가 그 기준으로 칠해진다.
async function mapHome(initial) {   /* 5차 레이어 지도(a5 최종안): 화면은 js/ui/s5_layers.js. 예전 동작(바다·구름 계산, 지구 전체, 3D, 크게 보기, 검색, 종목 칩)은 그 모듈로 옮김 */
  frame('날씨 지도', '<div id="s5ly-root"></div>', { wide: true, tab: 'map', back: '#/m', sub: '광해·바다·구름', right: `<a class="bar-chip" href="#/m" title="지도로">${icon('globe-hemisphere-east')}<span>지도</span></a>` });
  const { mountLayers } = await import('./ui/s5_layers.js?v=20270101011900');
  const el = document.getElementById('s5ly-root'); if (!el) return;
  await mountLayers(el, { initial, loadPlace, fits, nowAndBest, miniVerdict, favs, FILTER_ACTS, dark: isDark(), icon, esc });
}

const placeRow = (p, href) => `<li><a href="${href}"><span class="txt"><b>${esc(p.name)}</b><small>${esc([p.area, p.region].filter(Boolean).join(' · '))}</small></span><span class="end" data-place="${p.id}">${skeleton(1)}</span>${icon('caret-right').replace('ph ', 'ph chev ')}</a></li>`;

// 목록의 배지: 활동별 "오늘 최적" 판정(아이콘으로 활동 구분)
function fillChips(list, only, bestOut) {
  list.forEach(async p => {
    const el = $app.querySelector(`[data-place="${p.id}"]`);
    if (!el) return;
    try {
      const data = await loadPlace(p);
      const tagged = a => !p.acts || (a.matchActs || [a.id]).some(x => p.acts.includes(x));
      const acts = only ? [only].filter(a => fits(a, p, data)) : ACTIVITIES.filter(a => fits(a, p, data) && tagged(a));
      el.innerHTML = acts.map(a => {
        const s = nextSummary(a, data, p);
        if (s && bestOut) bestOut[p.id] = Math.min(bestOut[p.id] ?? 9, s.best.level);
        return s ? `<span class="badge" data-lv="${s.best.level}" title="${a.name} 오늘 최적">${icon(a.icon)}${['GO', 'GO', '주의', 'NO-GO'][s.best.level]}</span>` : '';
      }).join('') || '<small>해당 없음</small>';
    } catch { el.innerHTML = '<small>자료 없음</small>'; }
  });
}

// 장소 탭: 나라 → 지역 → 장소로 눌러 들어간다. 검색하면 바로 장소가 나온다.
const areaOf = p => (p.area || '기타').split(' ')[0];
function placesTab(country, area) {   /* 5차: 나라별 장소는 찜 목록 안의 보기(js/ui/s5_mine.js) */
  renderMine(mineCtx(), 'places', [country, area]);
}

// 나라별로 보기: 대륙 → 나라 → 그 나라에서 할 수 있는 활동 → 그 활동의 장소. 하위가 하나뿐인 단계는 건너뛴다.
const CONTINENT = { 한국: '아시아', 일본: '아시아', 대만: '아시아', 중국: '아시아', 필리핀: '아시아', 인도네시아: '아시아', 태국: '아시아', 말레이시아: '아시아', 베트남: '아시아', 스리랑카: '아시아', 몰디브: '아시아',
  미국: '북아메리카', 캐나다: '북아메리카', 멕시코: '북아메리카', 프랑스: '유럽', 스페인: '유럽', 포르투갈: '유럽', 이탈리아: '유럽', 그리스: '유럽', 이집트: '아프리카', 호주: '오세아니아', 뉴질랜드: '오세아니아', 피지: '오세아니아',
  팔라우: '오세아니아', 괌: '오세아니아', 사이판: '오세아니아', 북마리아나제도: '오세아니아', 네팔: '아시아', 몽골: '아시아', 튀르키예: '아시아', 아랍에미리트: '아시아', UAE: '아시아', 스위스: '유럽', 독일: '유럽', 노르웨이: '유럽', 칠레: '남아메리카', 페루: '남아메리카', 나미비아: '아프리카', 남아프리카공화국: '아프리카', 탄자니아: '아프리카' };
const contOf = p => CONTINENT[p.region] || '기타';
const actsIn = list => ACTIVITIES.filter(a => list.some(p => fits(a, p)));
function world(cont, country, actId) {
  [cont, country] = [cont, country].map(x => x && decodeURIComponent(x));
  const go = h => { location.replace(h); };
  const conts = [...new Set(PLACES.map(contOf))];
  if (!cont) { if (conts.length === 1) return go(`#/world/${encodeURIComponent(conts[0])}`); }
  const inCont = PLACES.filter(p => !cont || contOf(p) === cont);
  const countries = [...new Set(inCont.map(p => p.region))];
  if (cont && !country && countries.length === 1) return go(`#/world/${encodeURIComponent(cont)}/${encodeURIComponent(countries[0])}`);
  const rows = (items) => `<ul class="list panel">${items.map(([href, name, sub, ic]) => `<li><a href="${href}">${ic ? `<span class="lead">${icon(ic)}</span>` : ''}<span class="txt"><b>${esc(name)}</b><small>${esc(sub)}</small></span>${icon('caret-right').replace('ph ', 'ph chev ')}</a></li>`).join('')}</ul>`;
  if (!cont) return frame('나라별로 보기', rows(conts.map(c => { const l = PLACES.filter(p => contOf(p) === c); return [`#/world/${encodeURIComponent(c)}`, c, `${new Set(l.map(p => p.region)).size}개 나라 · 장소 ${l.length}곳`]; })), { back: '#/m', tab: 'map' });
  if (!country) return frame(cont, rows(countries.map(k => { const l = PLACES.filter(p => p.region === k); return [`#/world/${encodeURIComponent(cont)}/${encodeURIComponent(k)}`, k, actsIn(l).map(a => a.short).join(' · ')]; })), { back: '#/world', tab: 'map' });
  const inCountry = PLACES.filter(p => p.region === country);
  if (!actId) return frame(country, `<h2 class="sec-title">${esc(country)}에서 할 수 있는 활동</h2>` + rows(actsIn(inCountry).map(a => [`#/world/${encodeURIComponent(cont)}/${encodeURIComponent(country)}/${a.id}`, a.name, `추천 장소 ${inCountry.filter(p => fits(a, p)).length}곳`, a.icon])), { back: `#/world/${encodeURIComponent(cont)}`, sub: cont, tab: 'map' });
  const a = activityById(actId), list = inCountry.filter(p => fits(a, p));
  frame(a.name, `<ul class="list panel">${list.map(p => placeRow(p, `#/detail/${p.id}/${a.id}`)).join('')}</ul>`, { back: `#/world/${encodeURIComponent(cont)}/${encodeURIComponent(country)}`, sub: country, tab: 'map' });
  fillChips(list, a);
}

// 같이 만들기: 공지·업데이트 / 오류·피드백 / 제보하기 / 이용 규칙
function togetherTab(sub) {   /* 5차(12-16): 화면은 js/ui/s5_together.js (게시판 4 · 이용 규칙 · 정보 · 사진을 기다리는 곳) */
  frame('같이 만들기', '<div id="tg"></div>', { tab: 'together' });
  renderTogether5(document.getElementById('tg'), { icon, sub });
}
// 설정 탭(12-11): 로그인(선택)·계정·여권 국가·언어·화면 모드·판정 기준·알림. 로그인하고 돌아오면 누르려던 알림을 마저 걸고 그 장소로 돌아간다
function myActivityTab(t) {   // 설정 → 내 활동(12-11): 내 후기·글 / 좋아요 누른 장소
  frame('내 활동', '<div id="acct"></div>', { back: '#/settings', tab: 'settings' });
  renderMyActivity(document.getElementById('acct'), { icon, tab: t === 'likes' ? 'likes' : 'posts', placeById });
}
function settingsTab() {
  frame('내 정보', '<div id="acct"></div>', { tab: 'settings' });
  const box = document.getElementById('acct');
  const draw = () => renderAccount(box, { icon, placeName: id => placeById(id)?.name || id, langs: LANG_LIST, themes: THEMES, theme: theme(), setTheme: id => { setTheme(id); draw(); }, onAuth: () => refreshAuth(true).then(m => { if (m.login && !m.user && /^#\/settings/.test(location.hash)) location.hash = '#/m'; }) });   // 로그아웃하면 설정에서 나간다
  draw().then(async () => { await refreshAuth(); await finishPendingAlert(); });
}
// 찜 목록(12-13): 로그인 없이도 이 기기에 저장된다. 로그인 안 했으면 권하는 한 줄만(막지 않음)
const acctLink = () => (authOut() ? `<button type="button" class="ac-nudge panel" data-login>${icon('cloud-check')}<span>로그인하면 기기를 바꿔도 찜 목록이 남습니다</span><b>로그인 ›</b></button>` : '');
const mineCtx = () => ({ frame, loadPlace, favs, toggleFav, setFavs: l => { store.set('favs', l); dispatchEvent(new Event('gonogo:prefs')); }, placeById, PLACES, ACTIVITIES, fits, nudge: acctLink, isDark });
function mineTab() {   /* 5차 a5: 장소별 · 날짜별 · 지도 │ 나라별 장소(js/ui/s5_mine.js) */
  renderMine(mineCtx(), 'mine');
}

async function place(id) {
  const p = placeById(id);
  if (!p) return (location.hash = '#/places');
  frame(p.custom ? '고른 지점' : p.name, `<div id="cards">${skeleton(3)}</div>`, { back: p.custom ? '#/m' : '#/places', sub: p.region, right: favBtn(p) });
  wireFav($app, p);
  try {
    const data = await loadPlace(p);
    // 등록 장소는 실제로 그 활동을 하는 곳(acts, 출처 확인)만 판정을 보인다. 지도에서 찍은 지점은 표시가 없으니 계산되는 활동 전부.
    const tagged = a => !p.acts || (a.matchActs || [a.id]).some(x => p.acts.includes(x));
    const ready = ACTIVITIES.filter(a => fits(a, p, data) && tagged(a));
    const noSea = ACTIVITIES.filter(a => a.needsSea && !data.sea && !freshTag(a, p));
    document.getElementById('cards').outerHTML = `
      ${pracPanel(p)}${rulesPanel(p)}
      <section class="panel">${ready.length ? actGrid(p, data, ready) : '<p class="muted" style="padding:16px">이 장소에 등록된 활동이 없습니다. 아래 날씨·환경 자료는 볼 수 있습니다.</p>'}</section>
      ${p.acts ? '<p class="hint">이 장소에서 실제로 하는 활동만 판정합니다. 다른 활동을 보려면 지도에서 지점을 직접 누르십시오.</p>' : ''}
      ${envPanel(data)}
      ${noSea.length ? `<p class="hint">바다가 아니어서 해당 없음: ${noSea.map(a => esc(a.short)).join(', ')}</p>` : ''}
      ${status(data)}`;
    wireEnv(document);
  } catch (e) { const el = document.getElementById('cards'); if (el) { el.innerHTML = errRetry(e); el.querySelector('[data-retry]').onclick = () => place(id); } }
}

// 활동 탭: 종목 전부. 준비 중인 종목도 들어가서 무엇이 들어갈지 볼 수 있다.
const ACT_MAP = { astrophoto: 'star', diving: 'sea', scuba: 'sea', surf: 'sea', fishing: 'sea' };
// 활동: 바다·하늘·땅으로 묶은 정사각 타일. 사진을 옅게 깔고, 그 위에 그 종목의 "지금 조건"이 움직인다.
// 조건 화면에서 마지막으로 고른 장소가 있으면 그곳의 오늘 판정과 실제 값으로 움직이고, 없으면 한 줄 소개.
const TILE_KIND = { diving: 'sea', scuba: 'sea', fishing: 'sea', surf: 'waves', astrophoto: 'stars', drone: 'wind', skydive: 'wind', paraglide: 'wind', aviation: 'wind', camping: 'wind', hike: 'cloud' };
const GROUPS = [['바다', ['diving', 'scuba', 'surf', 'fishing']], ['하늘', ['astrophoto', 'drone', 'skydive', 'paraglide', 'aviation']], ['땅', ['hike', 'camping']]];
let tilesCtl = null;
function activitiesTab() {
  tilesCtl?.stop();
  return import(`./ui/s5_activity.js?v=${BUILD}`).then(m => m.activityList(s5ActCtx()));   /* 5차 활동 목록(a5): 포스터 선반 / 오늘 목록 / PC 사이드바 */
}
/* 5차 활동 화면(js/ui/s5_activity.js)이 쓰는 앱 안 것들 */
const s5ActCtx = () => ({ $app, frame, icon, esc, BUILD, PLACES, placeById, ACTIVITIES, activityById, fits, favs, store, loadPlace, judgeFrom, hhmm, sectionsOf, loadImages, localImg, getJSON, inNogo, noJudge, mediaOf, contOf, ACT_COLOR, TAGLINE, GROUPS, TILE_KIND, TOOLS, SIMS, simUrl, nav: () => NAV, stillHere,
  startTiles: root => import(`./ui/tiles.js?v=${BUILD}`).then(m => { tilesCtl?.stop(); tilesCtl = m.startTiles(root); }), tilesStop: () => tilesCtl?.stop(), tilesRedraw: () => tilesCtl?.redraw() });

// 제한구역 모음(12-11 사용자와 정함): 금지·중단·여행 금지 권고 장소를 이유별로. 활동은 지우지 않고 회색으로 보여 준다.
function nogoPage() {
  const L = PLACES.filter(p => inNogo(p) && !p.custom);
  const PART = { uluru: '정상 등반만 금지', 'maldives-hanifaru': '스쿠버다이빙만 금지' }, G0 = [['undone', '미답 · 아무도 오르지 못한 곳', p => p.nogoKind === '미답'], ['risk', '위험 · 갈 수 없는 곳', p => p.nogoKind === '위험'],
    ['banned', '금지 · 들어갈 수 없음', p => !['미답', '위험'].includes(p.nogoKind) && ['banned', 'closed'].includes(p.status?.type)],
    ['restricted', '제한 · 허가 없이 갈 수 없음', p => !['미답', '위험'].includes(p.nogoKind) && p.status?.type === 'restricted'],
    ['suspended', '중단 · 지금은 갈 수 없음', p => !['미답', '위험'].includes(p.nogoKind) && p.status?.type === 'suspended'],
    ['adv', '여행 금지 권고 지역', p => !['미답', '위험'].includes(p.nogoKind) && !['banned', 'closed', 'suspended', 'restricted'].includes(p.status?.type)]], G = [...G0.map(([k, t, f]) => [k, t, p => !PART[p.id] && f(p)]), ['part', '일부만 금지 · 나머지는 갈 수 있음', p => PART[p.id]]];   // 12-26 Fable: 울루루는 등반만, 하니파루는 스쿠버만 막힘
  const row = p => { const a0 = ACTIVITIES.find(a => (p.acts || []).includes(a.id)); return `<li><a href="#/detail/${encodeURIComponent(p.id)}/${a0?.id || ''}"><span class="im" data-nogoim="${esc(p.id)}"></span><b>${esc(p.name)}</b><small>${esc([p.area, p.region].filter(Boolean).join(' · '))}</small>${PART[p.id] ? `<small><b>${PART[p.id]}</b></small>` : ''}<small class="nogo-why" data-nogowhy="${esc(p.id)}"></small></a></li>`; };
  frame('갈 수 없는 곳', `<h2 class="sk-h1">갈 수 없는 곳</h2><p class="lede nogo-lede">이름난 곳이지만 지금은 들어갈 수 없습니다. 판정은 하지 않고, 그곳의 날씨 값과 이야기만 볼 수 있습니다.</p>
    ${G.map(([k, t, f]) => { const g = L.filter(f); return g.length ? `<h2 class="sec-title">${t} <small>${g.length}</small></h2><ul class="ng-grid">${g.map(row).join('')}</ul>` : ''; }).join('') || '<p class="muted">아직 없습니다.</p>'}`, { back: '#/m', tab: 'map' });
  L.forEach(p => mediaOf(p.id).then(m => { const el = document.querySelector(`[data-nogowhy="${CSS.escape(p.id)}"]`); if (el) el.textContent = p.hook || m?.card || p.status?.reason || ''; const im = document.querySelector(`[data-nogoim="${CSS.escape(p.id)}"]`), ph = m?.photos?.[0]; if (im && ph) { im.innerHTML = `<img src="${esc(ph.url)}" alt="${esc(ph.caption || '')}" loading="lazy">`; im.firstChild.onerror = e => e.target.remove(); } }));
}

// 활동 허브: 대분류 칸들. 이미 되는 칸은 바로 쓰고, 나머지는 들어갈 내용을 보여 준다.
function activity(id, sec, item) {
  const a = activityById(id);
  if (!a) return (location.hash = '#/activities');
  if (sec) return activitySection(a, sec, item);
  return import(`./ui/s5_activity.js?v=${BUILD}`).then(m => m.activityHub(s5ActCtx(), a));   /* 5차 허브(a5): 사진(기본) / 문서 */
}

const NO_DEEP = new Set(); // 깊은 배우기 자료가 없는 활동
function activitySection(a, secId, item) {
  const s = sectionsOf(a.id).find(x => x.id === secId);
  if (!s) return (location.hash = `#/activity/${a.id}`);
  const back = `#/activity/${a.id}`;
  if (s.id === 'conditions') {
    // 한 화면: 장소 칸(고르면 접힘) → (지도에서 고르기를 누르면) 종목 지도 → 고른 장소의 상세 전체(자세히 보기와 같은 렌더)
    const ps = PLACES.filter(p => fits(a, p));
    const kind = ACT_MAP[a.id];
    const myFavs = favs().map(f => placeById(f.id)).filter(x => x && fits(a, x));
    frame('조건', `
      <section class="panel cpick" id="cpick">
        <div class="cp-h"><span class="cp-label">${icon('map-pin')}어디 조건을 볼까요?</span><span class="cp-name"><b id="cpname">장소를 먼저 골라 주세요</b><span id="cpacts"></span></span><small id="cparea"></small>
          <button class="cp-tog" id="cptog" aria-expanded="false" aria-label="장소 바꾸기">${icon('caret-down')}</button></div>
        <div class="cp-body"><div class="cp-in">
        <label class="cp-search">${icon('magnifying-glass')}<input id="cpq" type="search" autocomplete="off" placeholder="장소 이름으로 찾기 (예: 문섬, 양양, 보홀)"></label>
        <ul class="cp-res" id="cpres" hidden></ul>
        <div class="chips-row wrap cp-chips">
          <button class="chipbtn" data-cpnear>${icon('navigation-arrow')}내 위치에서 가까운 곳</button>
          <a class="chipbtn" href="#/m">${icon('globe-hemisphere-east')}지도에서 고르기</a>
          <button class="chipbtn" data-cpmap>${icon('map-trifold')}지도에서 고르기</button>
          ${myFavs.slice(0, 6).map(f => `<button class="chipbtn" data-cpid="${esc(f.id)}">${icon('star')}${esc(f.name)}</button>`).join('')}
        </div>
        <div class="chips-row wrap" id="cpnear"></div>
        </div></div>
      </section>
      <div id="cmapwrap" hidden>
      <h2 class="sec-title" id="cmaph">지도 <small>점을 누르면 그 장소로 바뀝니다</small></h2>
      <section class="panel" id="cmapsec"><div class="mapbox"><div class="map small" id="cmap"></div>
        <div class="map-ui top"><span class="seg" role="group" aria-label="지도에 칠할 것">${CMODES(a.id).map(([k, n, ic], i) => `<button data-cm="${k}" class="${i === 0 ? 'on' : ''}">${icon(ic)}${n}</button>`).join('')}</span></div>
        <div class="map-ui bottom"><span class="baseslot"></span><span class="btns"><button class="fab" data-world title="지구 전체">${icon('globe-hemisphere-east')}</button><button class="fab" data-terrain title="3D 지형">${icon('mountains')}<span>3D</span></button><button class="fab" data-big title="크게 보기">${icon('arrows-out')}</button></span></div></div>
        <div class="map-legend static" id="clg">${kind ? QUICK[kind].legend : '<span class="lg-note">점을 누르면 그 장소의 판정이 뜹니다</span>'}</div></section>
      </div>
      <div id="nowbox"><div class="cp-empty">${icon('hand-pointing')}<p>위에서 장소를 고르면 그곳의 지금 판정과 7일 예보가 여기에 나옵니다.</p></div></div>`, { back, sub: a.name, tab: 'acts' });
    // 고른 장소의 상세 전체를 이 화면 아래에 그대로 붙인다(자세히 보기로 한 번 더 들어가지 않는다)
    const showNow = p => {
      document.getElementById('cpname').textContent = p.name;
      document.getElementById('cparea').textContent = [p.area, p.region].filter(Boolean).join(' · ');
      const box = document.getElementById('nowbox'); box.innerHTML = `<div class="skel-wait">${skeleton(3)}</div>`;
      mountDetail(box, p, a);
    };
    // 장소를 먼저 고른다. 말없이 예시 장소를 골라 판정을 보여 주지 않는다(어디 판정인지 헷갈린다).
    const CP = `ac:cplace:${a.id}`;
    let chosen = null;
    const choose = (p, fly = true, scroll = true) => {
      chosen = p; try { localStorage.setItem(CP, p.id); } catch { /* 저장 못 해도 화면은 바뀐다 */ }
      { const pa = document.getElementById('cpacts'); if (pa) { pa.innerHTML = placeActs(p, { fav: TR.bagBtn(p), bell: bellBtn(p) }); wireFav(pa, p); TR.wireBag(pa, p); wireNotify(pa, p); } }   // 장소 단추 묶음(상세와 같은 순서)
      const cpk = document.getElementById('cpick'); cpk.classList.add('done'); cpk.classList.remove('open'); document.getElementById('cptog').setAttribute('aria-expanded', 'false');
      document.getElementById('cpres').hidden = true; document.getElementById('cpq').value = '';
      showNow(p);
      if (fly && window.cm?.goTo) window.cm.goTo(p.lat, p.lon, Math.max(7, window.cm.zoom?.() || 7), () => {});
      // 화면은 그대로 두고(스크롤 점프 없음), 판정은 그 자리에서 떠오른다
    };
    document.getElementById('cptog').onclick = e => { const c = document.getElementById('cpick'), open = !c.classList.contains('open'); c.classList.toggle('open', open); e.currentTarget.setAttribute('aria-expanded', open); if (open) setTimeout(() => document.getElementById('cpq').focus({ preventScroll: true }), 250); };
    const cpq = document.getElementById('cpq'), cpres = document.getElementById('cpres');
    const hayOf = x => [x.name, x.area, x.region, ...(x.aliases || [])].filter(Boolean).join(' ').toLowerCase();
    cpq.oninput = () => { const q = cpq.value.trim().toLowerCase(); if (!q) { cpres.hidden = true; return; }
      const hit = ps.filter(x => placeMatch(x, q)).slice(0, 8);
      cpres.hidden = false; cpres.innerHTML = hit.length ? hit.map(x => `<li><button data-cpid="${esc(x.id)}"><b>${esc(x.name)}</b><small>${esc([x.area, x.region].filter(Boolean).join(' · '))}</small></button></li>`).join('') : '<li class="muted">찾는 장소가 없습니다. 지도에서 고를 수 있습니다.</li>';
      cpres.querySelectorAll('[data-cpid]').forEach(b => b.onclick = () => choose(placeById(b.dataset.cpid))); };
    document.querySelectorAll('#cpick [data-cpid]').forEach(b => b.onclick = () => choose(placeById(b.dataset.cpid)));
    document.querySelector('[data-cpmap]').onclick = () => { const w = document.getElementById('cmapwrap'); w.hidden = false; startMap(); setTimeout(() => { window.cm?.resize?.(); w.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); };
    document.querySelector('[data-cpnear]').onclick = () => { const box = document.getElementById('cpnear'); box.innerHTML = '<span class="hint">위치를 확인하는 중…</span>';
      navigator.geolocation?.getCurrentPosition(pos => { const here = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        const l = [...ps].sort((x, y) => kmBetween(here, x) - kmBetween(here, y)).slice(0, 6);
        box.innerHTML = l.map(x => `<button class="chipbtn" data-cpid="${esc(x.id)}">${esc(x.name)} <small>${Math.round(kmBetween(here, x))}km</small></button>`).join('');
        box.querySelectorAll('[data-cpid]').forEach(b => b.onclick = () => choose(placeById(b.dataset.cpid))); },
      () => { box.innerHTML = '<span class="hint">위치를 받지 못했습니다. 브라우저 위치 허락을 확인하거나 이름으로 찾아 주십시오.</span>'; }, { timeout: 8000, maximumAge: 600000 }); };
    let saved = null; try { saved = placeById(localStorage.getItem(CP)); } catch { /* 없음 */ }
    const first = (saved && (saved.custom || fits(a, saved)) ? saved : null) || myFavs[0] || null;
    if (first) choose(first, false, false);
    // 지도: 이 활동 장소만 점으로, 이 활동 기준으로 칠한다("지도에서 고르기"를 눌렀을 때만 연다)
    let mapStarted = false;
    function startMap() {
    if (mapStarted) return; mapStarted = true;
    const msec = document.getElementById('cmapsec');
    const c0 = chosen || first || ps[0];
    mountMap(document.getElementById('cmap'), { places: ps, dark: isDark(), zoom: (chosen || first) ? 7 : 5, cluster: true, center: c0 ? { lat: c0.lat, lon: c0.lon } : undefined,
      // 크게 보기 중에는 누르면 말풍선에 "이곳으로"를 띄우고, 누르면 크게 보기를 닫으며 그 장소를 고른다
      onPlace: async ({ place: p }) => {
        const big = !!document.querySelector('.viewer');
        if (!big) choose(p, false, false);
        const hd = `<div class="bb-h"><b>${esc(p.name)}</b><small>${esc([p.area, p.region].filter(Boolean).join(' · '))}</small></div>`;
        const b = cm.bubble([p.lon, p.lat], hd + `<div class="bb-body">${skeleton(1)}</div>`);
        try { const data = await loadPlace(p); const { now, best } = nowAndBest(a, p, data); const L = now || best;
          b.setHTML(`${hd}<div class="bb-body"><span class="bb-row">${icon(a.icon)}<span>${esc(a.short)} ${now ? '지금' : '오늘 최적'}</span>${L ? badge(L.level, ['GO', 'GO', '주의', 'NO-GO'][L.level]) : '-'}</span>${big ? `<button class="bb-here" data-here="${esc(p.id)}">${icon('check')}이곳으로</button>` : `<button class="bb-more" data-here="${esc(p.id)}">이곳 판정 보기 ${icon('arrow-up')}</button>`}</div>`); }
        catch { b.setHTML(`${hd}<p class="muted" style="margin:6px 0 0">판정을 받지 못했습니다. 연결을 확인하고 다시 눌러 주십시오.</p>`); }
      },
      onPick: async ({ lat, lon }) => {
        // 빈 곳을 누르면 그 지점 말풍선(바로 이동하지 않는다)
        const p = placeById(pointId(lat, lon)), big = !!document.querySelector('.viewer');
        const b = cm.bubble([lon, lat], `<div class="bb-h"><b>고른 지점</b><small>${lat.toFixed(3)}, ${lon.toFixed(3)}</small></div><div class="bb-body">${skeleton(1)}</div>`);
        try { const data = await loadPlace(p); if (!fits(a, p, data)) { b.setHTML(`<div class="bb-h"><b>${data.sea ? '바다' : '육지'} 지점</b></div><p class="muted" style="margin:6px 0 0">이 지점은 ${esc(a.short)} 판정 대상이 아닙니다.</p>`); return; }
          const { now, best } = nowAndBest(a, p, data), L = now || best; if (!big) choose(p, false, false);
          b.setHTML(`<div class="bb-h"><b>${data.sea ? '바다' : '육지'} 지점</b><small>${lat.toFixed(3)}, ${lon.toFixed(3)}</small></div><div class="bb-body"><span class="bb-row">${icon(a.icon)}<span>${esc(a.short)} ${now ? '지금' : '오늘 최적'}</span>${L ? badge(L.level, ['GO', 'GO', '주의', 'NO-GO'][L.level]) : '-'}</span>${big ? `<button class="bb-here" data-here="${esc(p.id)}">${icon('check')}이곳으로</button>` : `<button class="bb-more" data-here="${esc(p.id)}">이곳 판정 보기 ${icon('arrow-up')}</button>`}</div>`); }
        catch { b.setHTML(`<div class="bb-h"><b>고른 지점</b></div><p class="muted" style="margin:6px 0 0">판정을 받지 못했습니다. 연결을 확인하고 다시 눌러 주십시오.</p>`); }
      } }).then(cm_ => {
      window.cm = cm_; // 위 콜백에서 쓴다
      cm_.ready.then(async () => {
        msec.querySelector('.baseslot').appendChild(baseSwitch(cm_));
        msec.querySelector('[data-world]').onclick = () => cm_.world();
        msec.querySelector('[data-terrain]').onclick = e => e.currentTarget.classList.toggle('on', cm_.toggleTerrain());
        let closeBig = null;
        msec.querySelector('[data-big]').onclick = () => { closeBig = openViewer({ title: `${a.name} 지도 · 눌러서 고르기`, node: document.querySelector('#cmap').parentNode, onResize: () => cm_.resize() }); };
        document.getElementById('cmap').addEventListener('click', e => { const b = e.target.closest('[data-here]'); if (!b) return; const p = placeById(b.dataset.here); closeBig?.(); closeBig = null; if (p) setTimeout(() => choose(p, true, true), 80); });
        const clg = document.getElementById('clg');
        let cmode = CMODES(a.id)[0][0], tmr2;
        const paint = async () => {
          if (cmode === 'clouds') { cm_.setOverlay('clouds'); cm_.setCloudTime(await latestCloudTime()); const st = await cm_.loadStorms(); clg.innerHTML = `<b>구름 위성(최근)</b><span class="lg"><i class="sw cloud"></i>구름</span><span class="lg"><i class="sw" style="background:#d93025;border-radius:50%"></i>열대저기압 ${st.length}개</span>`; return; }
          if (cmode === 'lights') { cm_.setOverlay('lights'); clg.innerHTML = '<b>광해 지도</b><span class="lg"><i class="sw lights"></i>도시 불빛(밤 위성)</span><span class="lg-note">밝은 곳에서 멀수록 좋습니다</span>'; return; }
          if (cmode === '') { cm_.setOverlay(''); clg.innerHTML = '<span class="lg-note">점을 누르면 그 장소의 판정이 뜹니다</span>'; return; }
          // sea / star: 화면 안 예보를 받아 칠한다(확대해야 계산)
          if (cm_.zoom() < MIN_ZOOM) { cm_.setOverlay(cmode === 'star' ? 'lights' : ''); clg.innerHTML = '<span class="lg-note">지도를 나라 하나가 보일 만큼 확대하면 계산합니다</span>'; return; }
          clg.innerHTML = QUICK[cmode].legend + '<span class="lg-note">계산 중…</span>';
          try { cm_.setField(await buildField(cmode, cm_.bounds())); cm_.setOverlay(cmode); clg.innerHTML = QUICK[cmode].legend; }
          catch (e) { clg.innerHTML = QUICK[cmode].legend + `<span class="lg-note">${e?.status === 503 ? '예보 자료를 준비하고 있어요' : '자료를 잠시 못 받았어요. 지도를 옮기면 다시 계산합니다'}</span>`; }
        };
        document.querySelectorAll('[data-cm]').forEach(b => b.onclick = () => { cmode = b.dataset.cm; document.querySelectorAll('[data-cm]').forEach(x => x.classList.toggle('on', x === b)); paint(); });
        cm_.onMoveEnd(() => { if (cmode === 'sea' || cmode === 'star') { clearTimeout(tmr2); tmr2 = setTimeout(paint, 700); } });
        paint();
      });
    }).catch(() => {});
    }
    var cm = { bubble: (...x) => window.cm.bubble(...x) };
    return;
  }
  const opts = { back, sub: a.name, tab: 'acts' };
  const hasActMap = !!ACT_MAP[a.id];
  if (s.id === 'conditions') {
    const ps = PLACES.filter(p => fits(a, p));
    frame(s.name, `${hasActMap ? `<a class="chipbtn big" href="#/m">${icon('map-trifold')}지도에서 보기</a>` : ''}
      <p class="hint">지도에서 아무 지점이나 누르면 이 활동의 판정도 함께 나옵니다.</p>
      <h2 class="sec-title">장소 <small>오늘 최적 판정</small></h2>
      <ul class="list panel">${ps.map(p => placeRow(p, `#/detail/${p.id}/${a.id}`)).join('') || '<li><div class="row muted">등록된 장소가 없습니다.</div></li>'}</ul>`, opts);
    return fillChips(ps, a);
  }
  { const nw = { diving: 'freedive', scuba: 'scuba', surf: 'surf', astrophoto: 'stars', paraglide: 'paraglide', skydive: 'skydive', hike: 'hike', fishing: 'fish', camping: 'camp', aviation: 'flight' }[a.id]; if (s.id === 'spots' && nw) return location.replace(`#/act/${nw}`); }
  if (s.id === 'spots') {
    // 추천 장소: 대륙 → 나라 → 지역으로 묶고, 순서를 고른다(가까운 순은 위치 허락 필요)
    const ps = PLACES.filter(p => fits(a, p) || (p.acts || []).includes(a.id));
    const mine = favs();
    let sortBy = 'region', here = null;
    // 나라 칸은 처음엔 접어 둔다. 사용자가 연 칸은 기억(뒤로 왔을 때도 그대로)
    const OPENK = `ac:spotsOpen:${a.id}`;
    const openN = new Set((() => { try { return JSON.parse(sessionStorage.getItem(OPENK)) || []; } catch { return []; } })());
    const saveOpen = () => { try { sessionStorage.setItem(OPENK, JSON.stringify([...openN])); } catch { /* */ } };
    frame(s.name, `
      <div class="spotbar"><span class="seg" role="group" aria-label="순서">
        <button data-sort="region" class="on">지역별</button><button data-sort="near">${icon('navigation-arrow')}가까운 순</button><button data-sort="az">이름 ㄱ→ㅎ</button><button data-sort="za">이름 ㅎ→ㄱ</button><button data-sort="best">오늘 판정 좋은 순</button>
      </span><small class="muted" id="sortnote"></small></div>
      <div id="spotlist"></div>
      <h2 class="sec-title">찜 목록 <small>${mine.length}</small></h2>
      <ul class="list panel">${mine.map(f => placeRow({ ...f, region: f.region || '' }, `#/detail/${encodeURIComponent(f.id)}/${a.id}`)).join('') || '<li><div class="row muted">지도나 장소에서 별 버튼을 누르면 여기에 모입니다.</div></li>'}</ul>`, opts);
    const best = {}; // 오늘 판정 단계(작을수록 좋음), 칩을 채우면서 모은다
    const row = p => placeRow(p, `#/detail/${p.id}/${a.id}`);
    const draw = () => {
      const box = document.getElementById('spotlist'); if (!box) return;
      let html = '';
      if (sortBy === 'region') {
        const tree = {};
        for (const p of ps) ((tree[contOf(p)] ||= {})[p.region || '기타'] ||= []).push(p);
        html = Object.keys(tree).sort((x, y) => (x === '아시아' ? -1 : y === '아시아' ? 1 : x.localeCompare(y, 'ko'))).map(c => `<h2 class="sec-title grp-c">${esc(c)} <small>${Object.values(tree[c]).flat().length}</small></h2>` +
          Object.keys(tree[c]).sort((x, y) => (x === '한국' ? -1 : y === '한국' ? 1 : x.localeCompare(y, 'ko'))).map(n => {
            const byArea = {}; for (const p of tree[c][n]) (byArea[areaOf(p)] ||= []).push(p);
            return `<details class="panel grp-n" data-n="${esc(n)}" ${openN.has(n) ? 'open' : ''}><summary><b>${esc(n)}</b><small>${tree[c][n].length}곳</small>${icon('caret-down').replace('ph ', 'ph caret ')}</summary>
              ${Object.keys(byArea).sort((x, y) => x.localeCompare(y, 'ko')).map(ar => `<div class="grp-a">${esc(ar)}</div><ul class="list">${byArea[ar].map(row).join('')}</ul>`).join('')}</details>`;
          }).join('')).join('');
      } else {
        let l = [...ps];
        if (sortBy === 'near' && here) l.sort((x, y) => kmBetween(here, x) - kmBetween(here, y));
        if (sortBy === 'az') l.sort((x, y) => x.name.localeCompare(y.name, 'ko'));
        if (sortBy === 'za') l.sort((x, y) => y.name.localeCompare(x.name, 'ko'));
        if (sortBy === 'best') l.sort((x, y) => (best[x.id] ?? 9) - (best[y.id] ?? 9));
        html = `<ul class="list panel">${l.map(p => sortBy === 'near' && here ? placeRow({ ...p, region: `${p.region} · ${Math.round(kmBetween(here, p))}km` }, `#/detail/${p.id}/${a.id}`) : row(p)).join('')}</ul>`;
      }
      box.innerHTML = html || '<p class="muted">아직 없습니다.</p>';
      box.querySelectorAll('details.grp-n').forEach(d => d.addEventListener('toggle', () => { d.open ? openN.add(d.dataset.n) : openN.delete(d.dataset.n); saveOpen(); }));
      fillChips(ps, a, best);
    };
    document.querySelectorAll('[data-sort]').forEach(b => b.onclick = () => {
      sortBy = b.dataset.sort; document.querySelectorAll('[data-sort]').forEach(x => x.classList.toggle('on', x === b));
      const note = document.getElementById('sortnote'); note.textContent = '';
      if (sortBy === 'near' && !here) {
        note.textContent = '위치를 확인하는 중…';
        navigator.geolocation?.getCurrentPosition(pos => { here = { lat: pos.coords.latitude, lon: pos.coords.longitude }; note.textContent = '내 위치 기준'; draw(); },
          () => { note.textContent = '위치를 받지 못해 지역별로 보여 드립니다. 브라우저 위치 허락을 확인하십시오.'; sortBy = 'region'; draw(); }, { timeout: 8000, maximumAge: 600000 });
        return;
      }
      if (sortBy === 'best') note.textContent = '판정을 다 받은 뒤 순서가 맞춰집니다';
      draw();
    });
    draw();
    return;
  }
  if (s.id === 'sim') {
    const tools = TOOLS[a.id] || [];
    if (item != null && tools[+item]) {
      frame(tools[+item].title, `${renderTools(a.id, +item)}<p class="hint">참고용 계산입니다. 안전 판단은 교육과 현장 확인을 따르십시오.</p>`, { ...opts, back: `#/activity/${a.id}/sim` });
      return wireTools($app, a.id);
    }
    const simP = (() => { try { const id = localStorage.getItem(`ac:cplace:${a.id}`); return id ? placeById(id) : null; } catch { return null; } })() || PLACES.find(x => fits(a, x));
    frame(s.name, `<ul class="list panel">
      ${SIMS[a.id] ? `<li><a href="${esc(simUrl(a.id, simP))}"><span class="lead">${icon(SIMS[a.id].i)}</span><span class="txt"><b>${esc(SIMS[a.id].t)}</b><small>${esc(SIMS[a.id].k)} · ${simP ? `${esc(simP.name)} 예보로 시작` : '값을 직접 넣어 봅니다'}</small></span>${icon('caret-right').replace('ph ', 'ph chev ')}</a></li>` : ''}
      ${a.id === 'astrophoto' ? `<li><a href="#/detail/anbandegi/astrophoto"><span class="lead">${icon('moon-stars')}</span><span class="txt"><b>3D 하늘·카메라 보기</b><small>장소 상세의 하늘 탭에서 열립니다</small></span>${icon('caret-right').replace('ph ', 'ph chev ')}</a></li>` : ''}
      ${tools.map((t, k) => `<li><a href="#/activity/${a.id}/sim/${k}"><span class="lead">${icon('calculator')}</span><span class="txt"><b>${esc(t.title)}</b><small>${t.inputs.map(i => i[1]).join(' · ')}</small></span>${icon('caret-right').replace('ph ', 'ph chev ')}</a></li>`).join('')}</ul>`, opts);
    return;
  }
  if (s.id === 'learn' && !NO_DEEP.has(a.id)) {
    // 깊은 배우기(data/learn/<활동>.json): 탭(자격증·용어·안전 시스템·기술) → 항목 → 한 편. 없으면 아래 짧은 글로.
    frame(s.name, `<div id="content">${skeleton(3)}</div>`, opts);
    const my = NAV;
    Promise.all([getJSON(`data/learn/${a.id}.json?v=${BUILD}`), loadImages()]).then(([L]) => {
      if (!stillHere(my)) return;
      const all = L.tabs.flatMap(tb => tb.items.map(it => ({ ...it, tab: tb.id })));
      const art = all.find(x => x.id === item), tabId = art ? art.tab : (L.tabs.find(tb => tb.id === item)?.id || L.tabs[0].id);
      const tab = L.tabs.find(tb => tb.id === tabId), box = document.getElementById('content');
      const srcs = list => `<p class="src">출처: ${(list || []).map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)}</a>${x.type === '공식' ? '' : ' <span class="tag">2차</span>'}`).join(' · ')}</p>`;
      if (art) {
        document.querySelector('.title h1').textContent = art.title;
        document.querySelector('.bar a.icon-btn').setAttribute('href', `#/activity/${a.id}/learn/${tab.id}`);
        const sibs = tab.items, k = sibs.findIndex(x => x.id === art.id);
        const lk = `${a.id}:${tab.id}:${k}`, own = window.__localImg?.learn?.[lk];
        box.innerHTML = `<article class="panel article sec">
          ${own ? photo({ ...ownImg(own, art.title), wide: true }) : ''}
          ${art.summary ? `<p class="lead-text"><b>${esc(art.summary)}</b></p>` : ''}
          ${art.diagram ? diagram(art.diagram) : ''}${({ equalization: 'boyle-lungs', 'skill-equalize': 'boyle-lungs' })[art.id] ? diagram('boyle-lungs') : ''}
          ${art.sections.map(sc => `<h3>${esc(sc.h)}</h3>${(sc.p || []).map(x => `<p>${esc(x)}</p>`).join('')}${sc.list ? `<ul>${sc.list.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`).join('')}
          ${srcs(art.sources)}</article>
          <nav class="pager">${k > 0 ? `<a class="chipbtn" href="#/activity/${a.id}/learn/${sibs[k - 1].id}">${icon('caret-left')}${esc((window.__tr || (x => x))(sibs[k - 1].title).split(' (')[0])}</a>` : '<span></span>'}${k < sibs.length - 1 ? `<a class="chipbtn" href="#/activity/${a.id}/learn/${sibs[k + 1].id}">${esc((window.__tr || (x => x))(sibs[k + 1].title).split(' (')[0])}${icon('caret-right')}</a>` : ''}</nav>
          <p class="hint">기술과 안전 절차는 반드시 인증 강사에게 직접 배우십시오. "확인 필요"는 공식 페이지에서 아직 확인하지 못한 내용입니다.</p>`;
        return;
      }
      box.innerHTML = `<nav class="panes" role="tablist">${L.tabs.map(tb => `<a role="tab" href="#/activity/${a.id}/learn/${tb.id}" class="${tb.id === tab.id ? 'on' : ''}">${esc(tb.name)}</a>`).join('')}</nav>
        ${tab.intro ? `<p class="lead-text">${esc(tab.intro)}</p>` : ''}
        ${tab.compare ? `<section class="panel"><div class="panel-h"><h2>한눈에 비교</h2></div><div class="cmp-wrap"><table class="cmp"><thead><tr><th>단체</th><th>중심</th><th>레벨</th></tr></thead><tbody>${tab.compare.map(c => `<tr><td><b>${esc(c.org)}</b></td><td>${esc(c.focus)}</td><td>${esc(c.levels)}${c.note ? `<br><small class="muted">${esc(c.note)}</small>` : ''}</td></tr>`).join('')}</tbody></table></div></section>` : ''}
        <ul class="list panel">${tab.items.map((it, n) => `<li><a href="#/activity/${a.id}/learn/${it.id}">${window.__localImg?.learn?.[`${a.id}:${tab.id}:${n}`] ? `<img class="thumb" src="${esc(window.__localImg.learn[`${a.id}:${tab.id}:${n}`])}?v=${BUILD}" alt="" loading="lazy">` : `<span class="lead">${tab.id === 'terms' ? `<b style="font-size:13px">${n + 1}</b>` : icon(it.diagram ? 'shapes' : 'book-open')}</span>`}<span class="txt"><b>${esc(it.title)}</b><small>${esc(it.summary || '')}</small></span>${icon('caret-right').replace('ph ', 'ph chev ')}</a></li>`).join('')}</ul>
        ${tab.id === 'terms' ? '<p class="hint">배우는 순서대로 정리했습니다.</p>' : ''}`;
    }).catch(() => { if (!stillHere(my)) return; NO_DEEP.add(a.id); activitySection(a, secId, item); });
    return;
  }
  if (s.id === 'learn' || s.id === 'safety') {
    frame(s.name, `<div id="content">${skeleton(3)}</div>`, item != null ? { ...opts, back: `#/activity/${a.id}/${s.id}` } : opts);
    const my2 = NAV;
    Promise.all([getJSON(`data/content/${a.id}.json?v=${BUILD}`), loadImages()]).then(([j, im]) => {
      if (!stillHere(my2)) return;
      const list = j[s.id] || [], pics = im?.articles?.[a.id]?.[s.id] || [];
      const box = document.getElementById('content');
      if (item != null && list[+item]) {
        const e = list[+item];
        document.querySelector('.title h1').textContent = e.title;
        box.innerHTML = `<article class="panel article">${photo(pics[+item])}
          ${e.body.map(b => `<p>${esc(b)}</p>`).join('')}
          <p class="src">출처: ${e.sources.map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)}</a>${x.type === '공식' ? '' : ' <span class="tag">출처 확인 전</span>'}`).join(' · ')}</p></article>
          <nav class="pager">${+item > 0 ? `<a class="chipbtn" href="#/activity/${a.id}/${s.id}/${+item - 1}">${icon('caret-left')}이전</a>` : '<span></span>'}${+item < list.length - 1 ? `<a class="chipbtn" href="#/activity/${a.id}/${s.id}/${+item + 1}">다음${icon('caret-right')}</a>` : ''}</nav>
          <p class="hint">일반 정보입니다. 규정은 공식 원문을 확인하십시오. "출처 확인 전"은 아직 원문 문장을 대조하지 않았다는 뜻입니다.</p>`;
        return;
      }
      box.innerHTML = `<div class="cards">${list.map((e, k) => `<a class="card panel" href="#/activity/${a.id}/${s.id}/${k}">
          ${pics[k] ? `<img src="${esc(pics[k].url)}" alt="${esc(pics[k].alt || '')}" loading="lazy">` : `<span class="card-ph">${icon(s.icon)}</span>`}
          <span class="card-t"><b>${esc(e.title)}</b><small class="clip3">${esc(e.body[0] || '')}</small></span></a>`).join('')}</div>`;
    }).catch(() => { document.getElementById('content').innerHTML = '<p class="muted">글을 준비 중입니다.</p>'; });
    return;
  }
  if (s.id === 'gear') return gearPage(a, s, opts);
  if (s.id === 'log' || s.id === 'reports') return localBook(a, s, opts);
}


// 내 장비: 종류를 고르고 이름을 치면 공개 사양 목록(data/gear.json)에서 찾아 채운다. 판정·계산·기록에서 불러 쓴다.
const USES = { aircraft: '경비행기 판정의 바람 비교', canopy: '날개 하중 계산, 지상풍 판정 메모', wing: '활공 거리 계산기(활공비)', board: '기록에 붙이기', bag: '캠핑 밤 기온 판정, 침낭 보온 계산기', mat: '기록에 붙이기(R값이 높을수록 바닥 냉기를 막습니다)', fins: '기록에 붙이기', camera: '노출 계산기, 상세 화면의 촬영 설정(화소 크기·크롭)', lens: '노출 계산기, 상세 화면의 촬영 설정(초점 거리·조리개)', tracker: '상세 화면의 촬영 설정(추적 노출)', drone: '드론 판정의 바람 기준, 귀환 계산기', suit: '다이빙 판정의 수온 옆에 표시', tank: '공기 소모량 계산기', computer: '로그 파일 가져오기', other: '기록에 쓴 장비로 붙이기' };
let gearDbP;
const gearDb = () => (gearDbP ||= fetch(`data/gear.json?v=${BUILD}`).then(r => (r.ok ? r.json() : {})).catch(() => ({})));
const DB_KEY = { camera: 'cameras', lens: 'lenses', drone: 'drones', computer: 'divecomputers', tracker: 'trackers', aircraft: 'aircraft', canopy: 'canopies', wing: 'paragliders', bag: 'sleepingbags', mat: 'mats' };
const DB_MAP = { camera: ['pitch_um', 'crop'], lens: ['focal', 'aperture'], drone: ['wind_ms', 'flight_min', 'speed_ms', 'mass_g'], tracker: ['payload_kg'], aircraft: ['xwind_kt', 'cruise_kt'], wing: ['glide'], bag: ['comfort_c'], mat: ['r_value'] };
// 모델 이름 비교: α·알파·Alpha 표기, 띄어쓰기, 하이픈 차이를 무시한다(A7C II = α7C II = Alpha 7C II)
const normName = v => String(v || '').toLowerCase().replace(/α|알파|alpha\s*/g, 'a').replace(/ilce-?/g, '').replace(/[\s\-_.]/g, '');
async function gearPage(a, s, opts) {
  const types = typesOf(a.id);
  // 위 탭: 장비 안내 / 내 장비. 안내는 작은 사진 + 한 줄, 누르면 왜·고르는 법·출처가 펼쳐진다.
  frame(s.name, `
    <nav class="panes" role="tablist" id="gtabs" hidden>
      <button role="tab" data-gt="guide">${icon('book-open')}장비 안내</button>
      <button role="tab" data-gt="mine">${icon('backpack')}내 장비 <small id="cnt2"></small></button>
    </nav>
    <div data-g="guide" id="gguide"></div>
    <div data-g="mine">
      <h2 class="sec-title">내 장비 <small id="cnt"></small></h2>
      <ul class="list panel" id="gl"></ul>
      <section class="panel book">
        <div class="panel-h"><h2>장비 추가</h2><small>계산기·판정·기록에 쓰입니다 · 이 기기에만 저장</small></div>
        <form id="gf">
          <label><span>종류</span><select name="type">${types.map(t => `<option value="${t.id}">${t.name}</option>`).join('')}</select></label>
          <div class="chips-row wrap" id="presets"></div>
          <div class="gear-part" id="main"></div>
          <div class="gear-part" id="pair"></div>
          <label><span>마지막 점검일</span><input name="checked" type="date"></label>
          <p class="hint" id="uses"></p>
          <button class="chipbtn big" type="submit">${icon('plus')}장비 추가</button>
        </form>
      </section>
    </div>`, opts);
  const f = document.getElementById('gf'), db = await gearDb();
  let gtab = myGear(a.id).length ? 'mine' : 'guide';
  const showG = () => {
    document.querySelectorAll('[data-g]').forEach(el => (el.hidden = !document.getElementById('gtabs').hidden && el.dataset.g !== gtab));
    document.querySelectorAll('[data-gt]').forEach(b => { b.classList.toggle('on', b.dataset.gt === gtab); b.setAttribute('aria-selected', b.dataset.gt === gtab); });
  };
  document.querySelectorAll('[data-gt]').forEach(b => b.onclick = () => { gtab = b.dataset.gt; showG(); });
  // 장비 안내(필수·선택). 자료가 있는 활동만 탭을 보인다.
  Promise.all([fetch(`data/gearguide/${a.id}.json?v=${BUILD}`).then(r => (r.ok ? r.json() : null)).catch(() => null), localImg()]).then(([G, li]) => {
    const el = document.getElementById('gguide'); if (!G || !el) { showG(); return; }
    document.getElementById('gtabs').hidden = false;
    const pic = it => li?.gear?.[`${a.id}/${it.slug}`] ? `<img src="${esc(li.gear[`${a.id}/${it.slug}`])}?v=${BUILD}" alt="" loading="lazy">`
      : it.img ? `<img src="${esc(it.img.url)}" alt="" loading="lazy">` : `<span class="gx-ph">${icon('package')}</span>`;
    el.innerHTML = `<p class="gg-lead">${esc(G.intro || '')}</p>` + G.groups.map(gr => `<h2 class="sec-title">${esc(gr.name)} <small>${gr.items.length}가지</small></h2>
      <div class="gx-list">${gr.items.map(it => `<details class="gx panel">
        <summary><span class="gx-img">${pic(it)}</span><span class="gx-t"><b>${esc(it.name)}</b><small>${esc(it.what || '')}</small></span>${icon('caret-down').replace('ph ', 'ph caret ')}</summary>
        <div class="gx-body"><p><b>왜</b><span>${esc(it.why || '')}</span></p><p><b>고르는 법</b><span>${esc(it.how || '')}</span></p>
          ${(it.sources || []).length ? `<small class="gg-src">출처: ${it.sources.map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)}</a>`).join(', ')}</small>` : ''}
          <button class="chipbtn" data-addfrom="${esc(it.name)}">${icon('plus')}내 장비에 추가</button></div>
      </details>`).join('')}</div>`).join('');
    // 안내에서 바로 내 장비로: 종류가 맞는 것이 있으면 그 종류로, 이름을 채워 둔다
    el.querySelectorAll('[data-addfrom]').forEach(b => b.onclick = () => {
      gtab = 'mine'; showG();
      const nm = b.dataset.addfrom, t = types.find(x => nm.includes(x.name.split(/[(·]/)[0].trim())) || types.find(x => x.id === 'other');
      if (t) { f.type.value = t.id; drawSpecs(); }
      f.m_name.value = nm.replace(/\(.*\)/, '').trim(); f.m_name.focus(); f.scrollIntoView({ block: 'center' });
    });
    showG();
  });
  const notes = {};
  const showNotes = t => { document.getElementById('uses').innerHTML = [`쓰이는 곳: ${esc(USES[t.id] || USES.other)}`, ...Object.values(notes).filter(Boolean)].join('<br>'); };
  // 한 부분(바디 또는 렌즈): 이름 칸 + 목록 + 사양 칸. pre 는 입력 이름 앞머리
  const part = (t, pre, title) => {
    const list = db[DB_KEY[t.id]] || [];
    const ph = list.length ? `모델 이름을 치면 ${list.length}개 목록에서 찾습니다` : (t.presets ? '위에서 고르거나 직접 적습니다' : '직접 적습니다');
    return `${title ? `<h3 class="part-h">${title}</h3>` : ''}<label><span>${t.id === 'lens' && pre === 'p' ? '렌즈(모델)' : t.id === 'camera' ? '바디(모델)' : '이름(모델)'}</span><input name="${pre}_name" list="${pre}_list" ${pre === 'm' ? 'required' : ''} autocomplete="off" placeholder="${ph}"></label>
      <datalist id="${pre}_list">${list.map(x => `<option value="${esc(x.name)}">`).join('')}</datalist>
      <div class="chips-row wrap" id="${pre}_sizes"></div>
      <div class="tool-in" style="padding:0">${t.specs.map(([k, n, u]) => `<label><span>${n}</span><span class="inp"><input name="${pre}_${k}" type="number" step="any" inputmode="decimal">${u ? `<em>${u}</em>` : ''}</span></label>`).join('')}</div>`;
  };
  // 목록에서 고르면 공개 사양을 채운다. 크기가 여럿인 장비(캐노피)는 크기를 고르게 한다.
  const wire = (t, pre) => {
    const inp = f[`${pre}_name`];
    inp.oninput = inp.onchange = () => {
      const q = normName(inp.value), hit = q && (db[DB_KEY[t.id]] || []).find(x => normName(x.name) === q);
      const sz = document.getElementById(`${pre}_sizes`); sz.innerHTML = '';
      if (!hit) { notes[pre] = ''; showNotes(cur()); return; }
      const missing = [];
      for (const k of DB_MAP[t.id] || []) { const el = f[`${pre}_${k}`]; if (!el) continue; if (hit[k] != null) el.value = hit[k]; else { el.value = ''; missing.push(t.specs.find(sp => sp[0] === k)?.[1]); } }
      if (Array.isArray(hit.sizes) && f[`${pre}_size_sqft`]) {
        sz.innerHTML = `<span class="hint" style="margin:0">크기</span>` + hit.sizes.map(v => `<button type="button" class="chipbtn" data-sz="${v}">${v}</button>`).join('');
        sz.querySelectorAll('[data-sz]').forEach(b => b.onclick = () => { f[`${pre}_size_sqft`].value = b.dataset.sz; sz.querySelectorAll('[data-sz]').forEach(x => x.classList.toggle('on', x === b)); });
      }
      const extra = [hit.level, hit.en, hit.fill, hit.modes && `모드 ${hit.modes.join('·')}`, hit.cruise_basis && `순항 기준: ${hit.cruise_basis}`, hit.note].filter(Boolean).join(' · ');
      if (/확인 중/.test(hit.type || '')) { notes[pre] = `${esc(hit.name)}: 목록에 있는 모델입니다. 사양 숫자는 출처를 확인하는 중이라 아직 채우지 않습니다. 아는 값은 직접 적어 주십시오.`; showNotes(cur()); return; }
      notes[pre] = `${esc(hit.name)}: 공개 사양을 채웠습니다${extra ? ` (${esc(extra)})` : ''}${hit.src ? ` · <a href="${esc(hit.src)}" target="_blank" rel="noopener">출처</a>` : ''}.${missing.length ? ` ${esc(missing.join(', '))}은(는) 공개 자료에 없어 직접 적어 주십시오.` : ''}`;
      showNotes(cur());
    };
  };
  const cur = () => types.find(x => x.id === f.type.value);
  const drawSpecs = () => {
    const t = cur(), pt = t.pair ? types.find(x => x.id === t.pair) : null;
    for (const k in notes) delete notes[k];
    document.getElementById('main').innerHTML = part(t, 'm', pt ? '바디' : '');
    document.getElementById('pair').innerHTML = pt ? part(pt, 'p', '렌즈') + '<p class="hint" style="margin:0">렌즈가 여러 개면 종류에서 "렌즈만 추가"로 더 넣습니다.</p>' : '';
    wire(t, 'm'); if (pt) wire(pt, 'p');
    showNotes(t);
    const pr = document.getElementById('presets');
    pr.innerHTML = (t.presets || []).map((x, k) => `<button type="button" class="chipbtn" data-pre="${k}">${esc(x.label)}</button>`).join('');
    pr.querySelectorAll('[data-pre]').forEach(b => b.onclick = () => { const x = t.presets[+b.dataset.pre]; f.m_name.value = x.name; for (const [k, v] of Object.entries(x.specs || {})) if (f[`m_${k}`]) f[`m_${k}`].value = v; });
  };
  f.type.onchange = drawSpecs; drawSpecs();
  const draw = () => {
    const l = myGear(a.id);
    document.getElementById('cnt').textContent = l.length; const c2 = document.getElementById('cnt2'); if (c2) c2.textContent = l.length || '';
    document.getElementById('gl').innerHTML = l.length ? l.map((g, k) => {
      const t = types.find(x => x.id === g.type) || { name: '장비', specs: [] };
      const sp = t.specs.filter(([key]) => g.specs?.[key]).map(([key, n, u]) => `${n} ${g.specs[key]}${u}`).join(' · ');
      const kind = g.type === 'camera' ? '바디' : g.type === 'lens' ? '렌즈' : t.name;
      return `<li><div class="row"><span class="txt"><b>${esc(g.name)}</b><small>${esc(kind)}${sp ? ' · ' + esc(sp) : ''}</small><small class="cond">쓰이는 곳: ${esc(USES[g.type] || USES.other)}</small>${overdue(g) ? '<small style="color:var(--warn)">점검한 지 1년이 넘었습니다</small>' : ''}</span><button class="icon-btn" data-del="${k}" aria-label="지우기">${icon('trash')}</button></div></li>`;
    }).join('') : '<li><div class="row muted">아직 없습니다.</div></li>';
    document.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const x = myGear(a.id); x.splice(+b.dataset.del, 1); saveGear(a.id, x); draw(); });
  };
  draw();
  f.onsubmit = e => {
    e.preventDefault();
    const t = cur(), l = myGear(a.id), checked = f.checked.value || null;
    const take = (tt, pre) => { const specs = {}; tt.specs.forEach(([k]) => { const v = f[`${pre}_${k}`].value; if (v !== '') specs[k] = +v; }); return { type: tt.id, name: f[`${pre}_name`].value.trim(), specs, checked }; };
    l.push(take(t, 'm'));
    if (t.pair && f.p_name.value.trim()) l.push(take(types.find(x => x.id === t.pair), 'p'));
    saveGear(a.id, l);
    f.reset(); drawSpecs(); draw();
  };
}

// 내 기록 · 내 장비 · 현장 제보: 지금은 이 기기에만 저장한다(나누려면 서버가 필요하다).
const BOOK = {
  log: { key: 'log', add: '기록 추가', fields: {
    diving: [['depth', '최대 수심', 'm'], ['time', '최장 잠수', '초'], ['dives', '다이브 수', '회']],
    scuba: [['depth', '최대 수심', 'm'], ['time', '잠수 시간', '분'], ['bar', '시작·끝 공기', 'bar'], ['vis', '시야', 'm']],
    astrophoto: [['lens', '렌즈', 'mm'], ['f', '조리개', 'F'], ['iso', 'ISO', ''], ['sec', '셔터', '초']],
    _: [['dur', '활동 시간', '분'], ['score', '만족도', '/5']] } },
  gear: { key: 'gear', add: '장비 추가', fields: { _: [['kind', '종류', ''], ['model', '모델', ''], ['checked', '마지막 점검', '']] } },
  reports: { key: 'rep', add: '제보 남기기', quick: {
    diving: [['시야', ['좋음', '보통', '나쁨']], ['파도', ['잔잔', '출렁', '거침']], ['조류', ['없음', '약함', '강함']]],
    scuba: [['시야', ['좋음', '보통', '나쁨']], ['파도', ['잔잔', '출렁', '거침']], ['조류', ['없음', '약함', '강함']]],
    astrophoto: [['하늘', ['맑음', '구름 조금', '흐림']], ['밝기', ['어두움', '보통', '밝음']]],
    surf: [['파도', ['작음', '좋음', '큼']], ['바람', ['오프쇼어', '없음', '온쇼어']]],
    _: [['상태', ['좋음', '보통', '나쁨']], ['바람', ['약함', '보통', '강함']]] } },
};
function localBook(a, s, opts) {
  const cfg = BOOK[s.id], key = `${cfg.key}:${a.id}`, isLog = s.id === 'log';
  const fields = cfg.fields ? (cfg.fields[a.id] || cfg.fields._) : [];
  const quick = cfg.quick ? (cfg.quick[a.id] || cfg.quick._) : [];
  const placeOpts = [...PLACES.filter(p => fits(a, p)), ...favs().filter(f => !PLACES.find(p => p.id === f.id))];
  const gear = isLog ? myGear(a.id) : [];
  const list = () => store.get(key) || [];
  const importBtn = isLog && ['diving', 'scuba'].includes(a.id) ? `<label class="chipbtn file">${icon('upload-simple')}다이브 컴퓨터 파일(UDDF) 가져오기<input type="file" accept=".uddf,.xml" id="imp" hidden></label>`
    : isLog && a.id === 'astrophoto' ? `<label class="chipbtn file">${icon('image')}사진에서 촬영 정보 읽기<input type="file" accept="image/*" id="imp" multiple hidden></label>` : '';
  frame(s.name, `
    ${isLog ? '<section class="panel stats" id="stats"></section>' : ''}
    ${isLog ? `<div class="tools" style="padding:0">${importBtn}<button class="chipbtn" id="exp">${icon('download-simple')}내보내기(CSV)</button></div>` : ''}
    <section class="panel book">
      <div class="panel-h"><h2>${cfg.add}</h2><small>이 기기에만 저장됩니다</small></div>
      <form id="bf">
        <label><span>장소</span><select name="place">${placeOpts.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}<option value="">직접 적기(메모)</option></select></label>
        ${quick.map(([k, opts2]) => `<fieldset><legend>${k}</legend>${opts2.map((o, j) => `<label class="pick"><input type="radio" name="q_${k}" value="${o}" ${j === 1 ? 'checked' : ''}><span>${o}</span></label>`).join('')}</fieldset>`).join('')}
        ${fields.map(([id, label, unit]) => `<label><span>${label}${unit ? ` (${unit})` : ''}</span><input name="f_${id}" inputmode="decimal"></label>`).join('')}
        ${gear.length ? `<fieldset><legend>쓴 장비</legend>${gear.map((g, k) => `<label class="pick"><input type="checkbox" name="g" value="${esc(g.name)}"><span>${esc(g.name)}</span></label>`).join('')}</fieldset>` : ''}
        <label><span>메모</span><textarea name="memo" rows="2"></textarea></label>
        <button class="chipbtn big" type="submit">${icon('plus')}${cfg.add}</button>
      </form>
    </section>
    <h2 class="sec-title">${s.id === 'reports' ? '내가 남긴 제보' : '목록'} <small id="cnt"></small></h2>
    <ul class="list panel" id="bl"></ul>
    ${isLog ? '<p class="hint">기록은 이렇게 쓰입니다: 같은 장소를 다시 볼 때 근거 탭에 지난 기록이 함께 나오고, 쌓이면 내 기준 판정의 바탕이 됩니다. 내보내기로 강사·버디에게 줄 수 있습니다.</p>' : ''}
    ${s.id === 'reports' ? '<p class="hint">다른 사람과 제보를 나누려면 서버가 필요합니다. 지금은 화면과 흐름을 먼저 만든 상태입니다.</p>' : ''}`, opts);
  const stats = () => {
    if (!isLog) return;
    const l = list(), num = id => l.map(e => parseFloat(e.f?.[id])).filter(x => !isNaN(x));
    const depth = num('depth'), places = new Set(l.map(e => e.place).filter(Boolean));
    document.getElementById('stats').innerHTML = `<dl class="tool-out" style="margin:12px 16px">
      <div><dt>기록</dt><dd>${l.length}회</dd></div><div><dt>다녀온 장소</dt><dd>${places.size}곳</dd></div>
      ${depth.length ? `<div><dt>최대 수심</dt><dd>${Math.max(...depth)}m</dd></div>` : ''}
      <div><dt>최근</dt><dd class="dd-text">${l.length ? esc(l[l.length - 1].title.split(' · ')[0]) : '-'}</dd></div></dl>`;
  };
  const draw = () => {
    const l = list(); document.getElementById('cnt').textContent = l.length; stats();
    document.getElementById('bl').innerHTML = l.length ? l.slice().reverse().map((e, k) => `<li><div class="row"><span class="txt"><b>${esc(e.title)}</b><small>${esc(e.detail)}</small>${e.cond ? `<small class="cond">${esc(e.cond)}</small>` : ''}</span><button class="icon-btn" data-del="${l.length - 1 - k}" aria-label="지우기">${icon('trash')}</button></div></li>`).join('') : '<li><div class="row muted">아직 없습니다.</div></li>';
    document.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const x = list(); x.splice(+b.dataset.del, 1); store.set(key, x); draw(); });
  };
  draw();
  const add = entry => { const l = list(); l.push(entry); store.set(key, l); draw(); };
  document.getElementById('bf').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target), when = new Date();
    const f = {}; fields.forEach(([id]) => { if (fd.get('f_' + id)) f[id] = fd.get('f_' + id); });
    const used = fd.getAll('g');
    const parts = [...quick.map(([k]) => `${k} ${fd.get('q_' + k)}`), ...fields.filter(([id]) => f[id]).map(([id, label, unit]) => `${label} ${f[id]}${unit && unit.length < 3 ? unit : ''}`), ...(used.length ? [`장비 ${used.join(', ')}`] : [])];
    const memo = fd.get('memo') || '';
    const pid = fd.get('place'), p = placeById(pid) || favs().find(x => x.id === pid);
    const title = `${when.getMonth() + 1}/${when.getDate()} ${String(when.getHours()).padStart(2, '0')}:${String(when.getMinutes()).padStart(2, '0')} · ${p ? p.name : '장소 미지정'}`;
    let cond = '';
    if (p) try {
      const data = await loadPlace(placeById(p.id) || p);
      const { now } = nowAndBest(a, placeById(p.id) || p, data);
      if (now) cond = `그때 조건: ${a.verdicts[now.level]} · ` + now.gates.map(g => { const w = g.items.reduce((x, y) => (y.level > x.level ? y : x), g.items[0]); return w ? `${w.label} ${w.value}` : ''; }).filter(Boolean).slice(0, 3).join(' · ');
    } catch { /* 신호가 없으면 조건 없이 저장 */ }
    add({ t: when.getTime(), place: p?.id || '', title, f, gear: used, detail: [...parts, memo].filter(Boolean).join(' · '), cond, verdict: cond ? cond.split(' · ')[0] : '' });
    e.target.reset();
  };
  if (!isLog) return;
  document.getElementById('exp').onclick = () => {
    const l = list(), cols = ['날짜', '장소', ...fields.map(x => x[1]), '장비', '메모·내용', '그때 조건'];
    const rows = l.map(e => [new Date(e.t).toISOString().slice(0, 16).replace('T', ' '), placeById(e.place)?.name || '', ...fields.map(x => e.f?.[x[0]] || ''), (e.gear || []).join(' / '), e.detail, e.cond]);
    const csv = '﻿' + [cols, ...rows].map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    Object.assign(document.createElement('a'), { href: url, download: `${a.short}-기록.csv` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const imp = document.getElementById('imp'); if (!imp) return;
  imp.onchange = async () => {
    const files = [...imp.files]; if (!files.length) return;
    if (a.id === 'astrophoto') {
      // 사진 정보(EXIF): 카메라, 렌즈, 초점 거리, 조리개, ISO, 셔터, 찍은 시각(exifr, MIT)
      if (!window.exifr) await new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/exifr@7.1.3/dist/lite.umd.js'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
      for (const file of files) {
        const x = await window.exifr.parse(file).catch(() => null); if (!x) continue;
        const t = x.DateTimeOriginal ? new Date(x.DateTimeOriginal) : new Date(file.lastModified);
        const f = { lens: x.FocalLength, f: x.FNumber, iso: x.ISO, sec: x.ExposureTime };
        add({ t: t.getTime(), place: '', title: `${t.getMonth() + 1}/${t.getDate()} ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')} · 사진에서 가져옴`, f,
          detail: [x.Model, x.LensModel, x.FocalLength && `${x.FocalLength}mm`, x.FNumber && `F${x.FNumber}`, x.ISO && `ISO ${x.ISO}`, x.ExposureTime && `${x.ExposureTime >= 1 ? x.ExposureTime : '1/' + Math.round(1 / x.ExposureTime)}초`].filter(Boolean).join(' · '), cond: '' });
      }
    } else {
      // UDDF(공개 다이브 로그 형식): 다이브마다 날짜, 최대 수심, 잠수 시간
      for (const file of files) {
        const xml = new DOMParser().parseFromString(await file.text(), 'application/xml');
        for (const d of xml.querySelectorAll('dive')) {
          const dt = d.querySelector('datetime')?.textContent, depth = d.querySelector('greatestdepth')?.textContent, dur = d.querySelector('diveduration')?.textContent;
          const t = dt ? new Date(dt) : new Date();
          const f = a.id === 'scuba' ? { depth: depth && (+depth).toFixed(1), time: dur && Math.round(dur / 60) } : { depth: depth && (+depth).toFixed(1), time: dur && Math.round(+dur) };
          add({ t: t.getTime(), place: '', title: `${t.getMonth() + 1}/${t.getDate()} ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')} · 다이브 컴퓨터에서 가져옴`, f,
            detail: [depth && `최대 수심 ${(+depth).toFixed(1)}m`, dur && `잠수 ${a.id === 'scuba' ? Math.round(dur / 60) + '분' : Math.round(+dur) + '초'}`].filter(Boolean).join(' · '), cond: '' });
        }
      }
    }
    imp.value = '';
  };
}

function status(data) {
  return `<p class="status">${data.offline ? '연결이 없어 저장된 자료를 표시합니다. ' : ''}${ago(data.fetchedAt)} 받은 자료 · ${esc(data.timezone)} 현지 시각</p>`;
}

// ---------- 상세 ----------
// 움직이는 시뮬(sim/*.html): 이 장소·이 시각의 예보를 넣은 채로 연다. 이해용이고 판정에는 쓰지 않는다.
const SIMS = {
  drone: { f: 'drone', t: '드론 비행 시뮬', d: '이 시각 바람으로 직접 날려 봅니다. 높이 올라갈수록 바람이 세지고 귀환할 배터리가 줄어드는 걸 봅니다.', i: 'drone', k: '3D 지형' },
  skydive: { f: 'skydive', t: '이탈 지점 시뮬', d: '바람에 밀리는 거리를 계산해 어디서 뛰어내려야 목표에 내리는지 지도 위에 보입니다.', i: 'parachute', k: '지도' },
  paraglide: { f: 'paraglide', t: '활공 범위 시뮬', d: '이륙 높이·활공비·바람으로 어디까지 미끄러져 갈 수 있는지 3D 지형 위에 그립니다.', i: 'mountains', k: '3D 지형' },
  aviation: { f: 'aviation', t: '측풍 착륙 시뮬', d: '바람을 활주로 방향으로 나눠 측풍·정풍을 보이고, 기수를 얼마나 틀어 내려와야 하는지 봅니다.', i: 'airplane-landing', k: '평면' },
  surf: { f: 'surf', t: '서핑 세트 시뮬', d: '너울 높이·주기로 파도가 무리 지어 들어오는 모습과, 바람이 파도 면을 어떻게 바꾸는지 봅니다.', i: 'waves', k: '단면' },
  diving: { f: 'freedive', t: '부력·조류 시뮬', d: '슈트·웨이트·폐 공기로 몇 m부터 가라앉는지(중성 깊이), 조류에 부이 줄이 얼마나 눕고 줄을 놓치면 얼마나 밀리는지 봅니다.', i: 'arrow-line-down', k: '단면' },
  scuba: { f: 'scuba', t: '조류 표류 시뮬', d: '이 시각 조류를 타고 다이빙하면 어디로 올라오는지, 보트를 기다리는 동안 얼마나 더 밀리는지 지도 위에 그립니다.', i: 'person-simple-swim', k: '지도' },
  astrophoto: { f: 'astro', t: '은하수 촬영 미리보기', d: '이 시각·이 방향으로 내 렌즈를 겨누면 실제 별 지도(NASA) 위 은하수가 사진 틀에 어떻게 들어오는지, 별이 점인지 선인지, 달·구름이 얼마나 밝히는지 봅니다.', i: 'star', k: '실제 하늘' },
  camping: { f: 'camping', t: '캠핑 밤 시뮬', d: '오늘 밤 기온이 언제 얼마나 내려가는지 침낭 컴포트 온도와 비교하고, 결로가 생기는 시각과 돌풍에 텐트가 얼마나 흔들리는지 봅니다.', i: 'tent', k: '밤 곡선' },
  fishing: { f: 'fishing', t: '찌 흐름·물때 시뮬', d: '던진 찌가 조류·바람에 몇 분 동안 어디로 흘러가는지, 오늘 물때(들물·날물)에서 지금이 어디쯤인지 봅니다.', i: 'fish-simple', k: '위에서 본 그림' },
  hike: { f: 'hike', t: '높이별 날씨 시뮬', d: '오를수록 기온·바람·체감온도가 어떻게 바뀌는지, 구름 바닥(운해)과 영하가 되는 높이를 산 단면에 그립니다.', i: 'mountains', k: '산 단면' },
};
function simUrl(aid, p, ms) {
  const S = SIMS[aid]; if (!S) return null;
  const q = new URLSearchParams();
  if (p) { q.set('p', `${(+p.lat).toFixed(4)},${(+p.lon).toFixed(4)}`); q.set('n', p.name); if (!p.custom && p.id) q.set('id', p.id); }
  if (ms) q.set('t', String(ms));
  if ((aid === 'surf' || aid === 'fishing') && p?.seaward != null) q.set('sw', String(Math.round(p.seaward)));
  return `sim/${S.f}.html?${q}`;
}
function simPanel(aid, p, ms, offset) {
  const S = SIMS[aid]; if (!S) return '';
  const L = ms ? local(ms, offset) : null;
  return `<section class="panel simcard" data-pane="sim">
    <div class="sim-hero"><span class="sim-ic">${icon(S.i)}</span><div><span class="sim-k">${S.k} · 이해용</span><b>${S.t}</b></div></div>
    <p>${S.d}</p>
    <p class="sim-ctx">${icon('map-pin')}${esc(p.name)}${L ? ` · ${dayLabel(L)} ${String(L.h).padStart(2, '0')}:00 예보로 시작` : ''}<small>시뮬 안에서 바람·값을 손으로 바꿀 수 있습니다</small></p>
    <a class="btn primary sim-go" href="${esc(simUrl(aid, p, ms))}">${icon('play')}시뮬 열기</a>
    <p class="hint">눈으로 이해하려고 단순화한 모형입니다. 판정은 위 근거를 따르고, 실제 결정은 교육·현장 확인을 따르십시오.</p>
  </section>`;
}

// 판정 카드 + 날짜 + 시간별 막대: 조건 화면과 상세 화면이 똑같이 쓴다(한 부품).
// 날짜·시간을 누르면 그 화면 안에서 바뀐다(다른 화면으로 넘어가지 않는다).
function topBlock(a, data, days, di, hi, { place = null, weatherOnly = false, lock = '', st = null } = {}) {
  const night = a.window.to <= a.window.from;
  const day = days[di];
  const ahead = day.hours.filter(x => x.ms + 3600e3 > Date.now());
  const best = dayBest(day);
  if (hi == null) hi = bestAt(day, best);
  const h = day.hours[Math.min(hi, day.hours.length - 1)];
  const L = local(h.ms, data.offset);
  const sum = summarize(a, h, day.hours, data.offset);
  const ptNote = weatherOnly;
  // 12-15 P2(사용자 승인 (나)안): 판정하지 않는 곳은 위쪽 상태 띠 글 전부를 판정 자리 머리 띠 하나로. 같은 뜻 두 문장은 띠의 문장 하나만
  // (허가 필요(restricted)인데 판정 안 하는 곳은 띠 문장이 '판정은 날씨만 본 값'이라 아래 '판정하지 않는 곳입니다' 줄을 그대로 둔다)
  const sp = lock ? statusParts(st) : null, core = verdictCore(a, h);
  const html = `      <section class="panel verdict" data-lv="${lock ? 'lock' : h.level}" aria-live="polite">
        ${criteriaRows(a).length ? `<div class="v-skill"><span>판정 기준</span>${criteriaRows(a).some(r => r.scaled) ? `<div class="seg sm" role="radiogroup" aria-label="실력">${SKILLS.map(sk => `<button role="radio" data-skill="${sk.id}" aria-checked="${skillOf(a.id) === sk.id}" class="${skillOf(a.id) === sk.id ? 'on' : ''}">${sk.name}</button>`).join('')}</div>` : ''}<button class="linkish" data-crit>기준 숫자 보기</button></div>` : ''}
        ${lock ? `<div class="v-band v-head">
          <div class="v-top">
            <span class="v-icon">${icon('prohibit')}</span>
            <div><div class="v-word">${esc(lock)}</div><div class="v-when">${sp?.since ? `<span>${sp.since}</span> · ` : ''}<span>${place ? `${esc(place.name)} · ` : ''}${dayLabel(L)} ${String(L.h).padStart(2, '0')}:00 기준</span></div></div>
          </div>
          ${sp?.reason ? `<p class="v-reason">${esc(sp.reason)}</p>` : ''}
          <p class="v-msg">${sp ? sp.msg : LOCK_MSG}${sp?.src ? ` <a href="${esc(sp.src)}" target="_blank" rel="noopener">출처</a>` : ''}</p>
          ${core.key}
        </div>` : `<div class="v-head"><div class="v-top">
          <span class="v-icon">${icon(LV_ICON[h.level])}</span>
          <div><div class="v-word">${ptNote ? `날씨 ${['좋음', '괜찮음', '주의', '나쁨'][h.level]}` : sum.verdict}</div><div class="v-when">${place ? `${esc(place.name)} · ` : ''}${dayLabel(L)} ${String(L.h).padStart(2, '0')}:00 기준</div></div>
        </div>
        ${core.key}</div>`}
        <div class="v-body">${wxTiles(dayWx(data, day.label.key), icon)}
        ${!lock && h.blockedAt >= 0 ? (() => { const t = String(sum.text || ''), k = t.indexOf(':'); const head = k > 0 ? t.slice(0, k) : t, rest = k > 0 ? t.slice(k + 1).trim() : ''; return rest ? `<details class="v-subd"><summary>${esc(head)}${icon('caret-down').replace('ph ', 'ph caret ')}</summary><p>${esc(t)}</p></details>` : `<p class="v-sub">${esc(t)}</p>`; })() : ''}
      <div class="days" role="tablist" aria-label="날짜">${days.map((d, k) => `
        <button class="day ${k === di ? 'on' : ''}" data-day="${k}" role="tab" aria-selected="${k === di}">
          <span>${k === 0 ? (night ? '오늘 밤' : '오늘') : dayLabel(d.label)}</span>${wxCell(dayWx(data, d.label.key), icon)}<b data-lv="${d.best.level}">${['GO', 'GO', '주의', 'NO-GO'][d.best.level]}</b>${k >= 3 ? '<small class="far">예보 흐림</small>' : ''}
        </button>`).join('')}${extCells(data, days, icon)}</div>
      <button type="button" class="days-more" data-daysmore></button></div>
      </section>
      <section class="panel v-basis">${core.why}
        ${lock && sp?.type !== 'restricted' ? '' : `<div class="v-best">${lock ? '판정하지 않는 곳입니다. 아래는 그곳의 날씨 값입니다.' : best.level >= 3 ? `이 날은 ${a.verdicts[3]} 상태가 이어집니다. 다른 날짜를 확인하십시오.`
          : `이 날 최적 시간 <b>${hhmm(best.from, data.offset)}~${hhmm(best.to, data.offset)}</b> · ${a.verdicts[best.level]} · ${best.count}시간`}</div>`}
        ${(() => { const ag = agreement(data, h.i, ['astrophoto', 'skydive', 'aviation', 'paraglide', 'camping'].includes(a.id)), far = farLabel(di);
          return (ag || far) ? `<div class="v-trust">${ag ? `<details data-lv="${ag.level}"><summary>${icon(ag.level ? 'git-fork' : 'check-circle')}<b>${ag.word}</b>${icon('caret-down').replace('ph ', 'ph caret ')}</summary><small>${esc(ag.names)} · ${esc(ag.text)}</small></details>` : ''}${far ? `<details data-lv="${di >= 5 ? 2 : 1}"><summary>${icon('hourglass')}<b>${di}일 뒤 예보 · ${far}</b>${icon('caret-down').replace('ph ', 'ph caret ')}</summary><small>예보는 대개 3일까지 잘 맞습니다. 전날과 당일 아침에 다시 확인하십시오.</small></details>` : ''}</div>` : ''; })()}
      </section>

      <section class="panel profile">
        <div class="panel-h" style="padding:0"><h2>시간별 판정</h2><small>막대를 누르면 그 시간 기준으로 바뀝니다</small></div>
        <div class="hr-now" data-lv="${h.level}"><b>${local(h.ms, data.offset).h}시</b><span>${['GO', 'GO', '주의', 'NO-GO'][h.level]}</span><small>${h.gates.map(g => g.items?.[0] ? `<span><span>${esc(g.items[0].label)}</span> <span>${esc(g.items[0].value)}</span></span>` : '').filter(Boolean).slice(0, 3).join('<i> · </i>')}</small></div>
        <div class="bars" style="--n:${day.hours.length}">${day.hours.map((x, k) => `
          <button class="hr ${k === hi ? 'on' : ''} ${x.ms + 3600e3 < Date.now() ? 'past' : ''}" data-hr="${k}" data-lv="${x.level}" ${x.blockedAt === 0 ? 'data-block="1"' : ''}
            aria-label="${local(x.ms, data.offset).h}시 ${a.verdicts[x.level]}"></button>`).join('')}</div>
        <div class="hours" style="--n:${day.hours.length}">${day.hours.map(x => `<span>${local(x.ms, data.offset).h}</span>`).join('')}</div>
        <div class="legend-line">${a.verdicts.map((v, k) => `<span data-lv="${k}"><i></i>${v}</span>`).join('')}<span><i class="block"></i>${a.gates[0].name} 관문에서 막힘</span></div>
      </section>

`;
  return { html, h, hi, day, best };
}

/* 12-28 첫 방문이 느림: 날씨를 기다리는 동안 진짜 큰 사진과 이름을 먼저 보여 줌. 판정이 올 화면과 같은 부품(vd.js heroHtml)을 같은 자리에 그리고 판정 글자 자리만 비워 둠.
   날씨가 오면 render 가 통째로 다시 그리되 이미 받은 사진은 그대로 옮겨 씀(keepHero) */
let VDM = null; const loadVD = () => import('./ui/vd.js?v=20270101011900').then(m => (VDM = m));
window.__warmVD = cc => loadVD().then(VD => cc && VD.loadHol(cc)).catch(() => {});
const grabHero = root => { const s = root?.querySelector('[data-early] .slides'), im = s?.querySelector('.slide img'); return im ? { im, x: s.scrollLeft } : null; };
const keepHero = (g, root) => { const v = g && root.querySelector('.vhero'), n = v?.querySelector('.slide img'); if (!n || n.src !== g.im.src) return; n.replaceWith(g.im); if (innerWidth > 1099 && g.im.naturalWidth && g.im.naturalWidth < 820) v.classList.add('sm'); if (g.x) v.querySelector('.slides').scrollLeft = g.x; };
function paintEarly(box, p, m, a, g = grabHero(box)) {
  if (!VDM || !box?.isConnected) return; const PC = matchMedia('(min-width: 1100px)').matches, where = [...new Set([p.area, p.region].filter(Boolean))].join(' · ');
  /* 휴무·시즌 밖·막힌 곳은 판정 글자가 작아 이름 자리가 다름 → 날씨 없이 아는 것은 그 글자로 자리를 잡아 둠(안 보임) */
  let w = 'GO'; try { const k = lockOf(p), n = new Date(); if (n.getHours() >= 20) n.setDate(n.getDate() + 1); w = k ? k.split(' · ')[0] : noGoDay(p, (getTrip()?.from || `${n.getFullYear()}-${n.getMonth() + 1}-${n.getDate()}`).split('-').map(Number).join('-'))?.[0] || 'GO'; } catch { /* GO 자리 */ }
  const hero = VDM.heroHtml({ m, name: p.name, sub: `${PC && a ? `<span>${esc(a.name)}</span> · ` : ''}${where ? `<span>${esc(where)}</span>` : ''}`, at: '오늘은', w, c: w === 'GO' ? 'ht' : 'off ht', s: [], acts: p.lat == null ? '' : `<div class="pacts" style="visibility:hidden" aria-hidden="true">${TR.bagBtn(p)}${likeBig(p)}${PC ? bellBtn(p) : ''}${navMenu(p)}${shareBtn(p)}</div>` }).replace('<p class="vat">', '<p class="vat" style="visibility:hidden">');
  box.innerHTML = `<div class="a7d a7${PC ? ' pc' : ''}" data-early aria-busy="true" style="min-height:100vh">${PC ? '<nav class="jump" style="visibility:hidden" aria-hidden="true"><div class="in"></div></nav>' : ''}<div class="${PC ? 'wrap' : 'page'}">${hero}<div class="vwait" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div></div>`;
  keepHero(g, box); window.__hideSplash?.();
}
/* 밖에서 장소 주소로 바로 들어온 때(WAITF 화면): 장소 자료를 아는 순간 nh.js 가 부름 */
window.__early = async (p, photos) => { const n = NAV, box = document.querySelector('#app > main'); if (!box?.querySelector(':scope > [data-wait]')) return; await Promise.all([loadVD(), loadSS()]); if (n !== NAV || !box.querySelector(':scope > [data-wait]')) return; const a = activityById(p.acts[0]), t = $app.querySelector('.bar .title'); document.body.classList.add('pl-on'); if (t) { t.classList.add('ghost'); t.innerHTML = `<h1>${esc(p.name)}</h1><small>${esc(p.a0 === 'snorkel' ? '스노클링' : a?.name || '')}</small>`; }   /* 위 막대 높이가 다음 화면과 같게 */ paintEarly(box, p, { photos }, a); };
async function detail(pid, aid, o = {}) {
  const p = placeById(pid); let a = activityById(aid);
  if (p && !p.custom && p.acts?.length && !(a && fits(a, p))) {   /* 6차: 이 장소 종목이 아닌 주소(스쿠버 장소인데 /hike 등)는 이 장소 첫 종목으로 고쳐 연다 */
    const fa = firstAct(p);
    if (fa && fa.id !== a?.id) { a = fa; const h = `#/detail/${encodeURIComponent(p.id)}/${fa.id}`; curRoute = h; syncUrl(h, o.t3 ? { t3: o.t3 } : {}); if (HSTACK.length) HSTACK[HSTACK.length - 1] = h; }
  }
  /* 12-25 점검 4번: 세계 장소의 주소(#/detail/w…/종목)를 새 창·새로고침으로 열면 자료가 아직 없어 지도로 튕기던 것 → 그 장소 자료를 받아 같은 화면을 엶 */
  if (!p && !String(pid).startsWith('pt:')) { const m = await import('./ui/nh.js?v=20270101011900'); if (!document.querySelector('#app > main')) WAITF(); const nav = NAV; return m.openPlace(pid, null, true).then(() => { if (nav !== NAV || !location.hash.startsWith(`#/detail/${pid}`)) return; if (placeById(pid)) return detail(pid, aid, o); setTimeout(() => { if (nav === NAV && location.hash.startsWith(`#/detail/${pid}`)) location.replace('#/'); }, 400); }); }   // 12-26 피클 N5·N6: 합친 옛 번호 주소가 첫 화면으로 빠지던 것, 같은 탭에서 주소만 바꾸면 앞 장소가 남던 것
  if (!p || !a) return (location.hash = '#/choose');
  // ← : 이 창에서 처음 연 화면이면(검색·공유 링크로 바로 들어옴) 지도로, 앱 안에서 왔으면 뒤로(frame 이 history.back)(12-15)
  const backTo = NAVS <= 1 ? (p.zid ? `#/go/${p.zid}` : '#/') : `#/place/${encodeURIComponent(p.id)}`;
  // 장소 페이지(/p/<id>/)로 들어옴: 빌드가 미리 넣은 세 탭 글(data-pre)을 지우지 않고 그 위에 앱이 이어 그린다(12-15)
  const pre = o.pre ? [...document.querySelectorAll('#app [data-pre-root]')].find(x => x.dataset.preRoot === p.id) : null;
  if (pre) {
    const nav = NAV; loadPlace(p).catch(() => {});   // 예보는 먼저 받기 시작
    await (window.__i18nReady || Promise.resolve());   // 다른 언어: 번역 사전을 받은 뒤 그려야 앱 글이 한국어로 번쩍이지 않는다
    if (nav !== NAV) return;
    frame(p.name, '', { back: backTo, sub: a.name, keep: true });
    return mountDetail(pre, p, a, { pre: true, t3: o.t3, skyAr: o.skyAr });
  }
  const g0 = grabHero($app);
  frame(p.name, `<div id="d"><div class="skel-wait">${skeleton(4)}</div></div>`, { back: backTo, sub: p.a0 === 'snorkel' ? '스노클링' : a.name });
  { const b = $app.querySelector('.bar .title'), d = document.getElementById('d'); b?.classList.add('ghost'); const un = () => { if (d.isConnected && d.querySelector('[data-early]')) return setTimeout(un, 500); if (!d.__dtObs) b?.classList.remove('ghost'); }; setTimeout(un, 4000);
    if (p.world) { const go = () => { if (d.querySelector(':scope > .skel-wait')) paintEarly(d, p, knownMedia(p.id), a, g0); }; if (VDM) go(); else loadVD().then(go).catch(() => {}); } }   // 위 막대 이름이 잠깐 떴다 사라지던 것(12-23)
  return mountDetail(document.getElementById('d'), p, a, { t3: o.t3, skyAr: o.skyAr });
}
// 상세 본문: 상세 화면(#/detail)과 조건 화면(장소 칸 아래)이 같은 것을 그린다. root 안에만 그린다.
// o.pre: 장소 페이지의 미리 넣은 글(소개·준비 칸, data-pre)은 그대로 두고 판정 칸·예보만 앱이 그린다. o.t3: 처음 열 탭(here 소개 / fc 예보 / prep 준비)
async function mountDetail(root, p, a, o = {}) {
  const tok = (root.__tok = {}), stale = () => root.__tok !== tok || !root.isConnected;
  const pre = !!o.pre;
  WHY_OPEN = false; FIGS_OPEN = false;   // 12-15 L1·L2: 상세를 새로 열면 판정 근거·시간별 값 그림은 접힌 채로
  let data; const side = Promise.all([camsNear(p), mediaOf(p.id)]); side.catch(() => {}); window.__warmVD(p.zid ? String(p.zid).slice(0, 2) : ''); loadBig();   // 날씨를 기다리는 동안 같이 받음(12-23)
  try { data = await loadPlace(p); data.fresh = p.sea === false && !p.custom; } catch (e) { if (!stale()) { const box = pre ? root.querySelector('.dl, [data-pre-v]') || root : root; box.innerHTML = errRetry(e); box.querySelector('[data-retry]').onclick = () => mountDetail(root, p, a, o); } return; }
  if (stale()) return;
  const pl = { ...p, sea: data.sea, fresh: p.sea === false && !p.custom };
  // 지도에서 아무 데나 찍은 지점: 바다 위 땅 종목·지정 장소 종목은 판정하지 않고, 나머지는 "날씨만" 표시
  let chk = pointCheck(a, p, data);
  const forced = (() => { try { return !!sessionStorage.getItem(`ac:force:${p.id}:${a.id}`); } catch { return false; } })();
  if (chk.block && !(chk.block === 'site' && forced)) {
    const near = PLACES.filter(x => fits(a, x)).map(x => ({ x, d: kmBetween(x, p) })).sort((m, n) => m.d - n.d).slice(0, 4);
    const into = (pre && root.querySelector('.dl, [data-pre-v]')) || root;   // 장소 페이지: 미리 넣은 글은 두고 왼쪽 칸에만
    into.innerHTML = `<section class="panel pt-block"><p class="pt-msg">${icon(chk.block === 'sea' ? 'waves' : 'map-pin-line')}<span>${chk.note}</span></p>
      ${near.length ? `<h3>가까운 ${esc(SITE[a.id] || a.short + ' 장소')}</h3><ul class="list">${near.map(o => `<li><a href="#/detail/${encodeURIComponent(o.x.id)}/${a.id}"><span class="txt"><b>${esc(o.x.name)}</b><small>${esc([o.x.area, o.x.region].filter(Boolean).join(' · '))} · ${Math.round(o.d)}km</small></span>${icon('caret-right').replace('ph ', 'ph chev ')}</a></li>`).join('')}</ul>` : ''}
      ${chk.block === 'site' ? '<button class="linkish" data-force>그래도 이 지점 날씨만 보기</button>' : ''}</section>`;
    root.querySelector('[data-force]')?.addEventListener('click', () => { try { sessionStorage.setItem(`ac:force:${p.id}:${a.id}`, '1'); } catch { /* */ } mountDetail(root, p, a, o); });
    return;
  }
  const ptNote = chk.block ? forcedNote(a) : chk.note;
  const WJ = p.world ? await import('./ui/world_judge.js?v=20270101011900') : null; if (WJ) a = WJ.actFor(p, a);   // 12-23 판정은 목록·지도와 같은 식, 기준표·시간대도 그 종류 것으로
  if (WAITS) await spotsReady; const VD = await loadVD(), CC = p.zid ? String(p.zid).slice(0, 2) : await isoOfPlace(p).catch(() => ''), HOL = await Promise.race([Promise.all([VD.loadHol(CC), loadBig()]).then(x => x[0]), new Promise(r => setTimeout(() => r({}), 1500))]);   // 12-24 판정이 주인공 화면 + 그 나라 공휴일(늦으면 없이)
  let hiPick = false; const foldOpen = new Set();
  let days = buildDays(a, data, pl);
  if (!days.length) { ((pre && root.querySelector('.dl, [data-pre-v]')) || root).innerHTML = '<p class="muted">계산할 시간이 없습니다.</p>'; return; }
  const night = a.window.to <= a.window.from;
  const [cams, media] = await side;
  if (stale()) return;
  let di = 0, hi = null, pane = 'all', stopMo = null, dPick = 0;
  // 12-26 뮤즈 4차: 일몰 보는 곳은 해 지는 시각이 든 칸(이름에 일출이 있으면 해 뜨는 칸)을 먼저 봄. 새벽 5시로 열리던 것
  const sunPin = day => { if (p.a0 !== 'sunset') return -1; try { const D = day.label, t = sunTimes(Date.UTC(D.y, D.m - 1, D.d) - data.offset * 1000, p.lat, p.lon), z = (day.best?.sun ? day.best.sun === 'rise' : /일출|해돋이|sunrise/i.test(p.n0 || p.name || '')) ? t.sunrise : t.sunset; return z ? day.hours.findIndex(x => x.ms <= z && z < x.ms + 3600e3) : -1; } catch { return -1; } };
  // 쉽게 보기(시범 장소만): 기본은 쉽게, 한 번 '자세히'를 고르면 기억
  const pilot = EASY_ALL || EASY_PILOT.has(p.id);   // 쉽게 보기: 모든 장소
  let easy = pilot && (() => { try { return localStorage.getItem('ac:easy') !== '0'; } catch { return true; } })();
  if (noJudge(p)) easy = false;   // 판정 안 하는 곳(제한구역 등): '쉽게 보기'는 판정 문장이라 숨겨져 예보 칸이 통째로 비었다(12-11) → 값만 있는 '자세히'로
  try { const k = `ac:detailday:${p.id}:${a.id}`, j = JSON.parse(sessionStorage.getItem(k)); if (j) { di = Math.min(j.di || 0, days.length - 1); hi = j.hi ?? null; sessionStorage.removeItem(k); } } catch { /* */ }
  const open0 = (a.id === 'indoor' || VD.nightPlace(p.prac, days[0].label.key, pracDay)) && VD.openYet(p.prac, days[0].label.key, data.offset, pracDay) && !noGoDay(p, days[0].label.key), past0 = days[0].hours.every(h => h.ms + 3600e3 <= Date.now());
  const over0 = days[1] && !open0 && (past0 || VD.doneToday(p.prac, days[0].label.key, data.offset, pracDay));   // 12-24: 오늘 갈 수 있는 시간이 다 지났으면(저녁) 지난 시간의 'GO, 6시부터 8시' 대신 내일 판정부터
  let od = -1; try { const f = JSON.parse(sessionStorage.getItem('ac:od') || '{}')[p.id]; if (f && !di) od = days.findIndex(d => VD.key10(d.label.key) === f); } catch { /* */ }   // 1-1 새해 카드에서 온 곳은 카드와 같은 날로
  if (od >= 0) { di = od; if (!di && past0 && hi == null) hi = days[0].hours.length - 1; }
  else if (!di) { const f = getTrip()?.from || (WJ && WJ.tripDate()); if (f) { const kk = f.split('-').map(Number).join('-'), i = days.findIndex(d => `${d.label.y}-${d.label.m}-${d.label.d}` === kk); if (i > 0) di = i; } if (!di) { const n = new Date(), v = (y, m, d) => y * 1e4 + m * 100 + d, i = days.findIndex(x => v(x.label.y, x.label.m, x.label.d) >= v(n.getFullYear(), n.getMonth() + 1, n.getDate())); if (i > 0) di = i; } if (!di && over0) di = 1; } if (!di && open0 && past0 && hi == null) hi = days[0].hours.length - 1;   // 12-23 새 화면에서 고른 날짜로 연다. 12-27 대표 '창문은 닫혔는데 왜 GO야': 현지가 아직 어제인 곳(과테말라 26일)도 창문·목록과 같은 보는 사람의 오늘로 연다
  const myAct = (() => { try { return (JSON.parse(localStorage.getItem('nh:mine') || '[]')).includes(a.id); } catch { return false; } })();
  // 상세 아래쪽: "전체"는 전부를 순서대로 깐다(근거 → 현장 지도 → 하늘 → 촬영 설정 → 시간별 값). 나머지 탭은 하나씩.
  const astro = a.id === 'astrophoto';
  const PANES = [
    { id: 'all', name: '전체', icon: 'rows', show: true },
    { id: 'why', name: '근거', icon: 'list-checks', show: true },
    { id: 'sim', name: '시뮬', icon: 'play-circle', show: !!SIMS[a.id] },   // "전체"에는 넣지 않는다
    { id: 'map', name: '현장 지도', icon: 'map-trifold', show: true },
    { id: 'cam', name: '현장 영상', icon: 'video-camera', show: cams.length > 0 },
    { id: 'sky', name: '하늘', icon: 'moon-stars', show: astro },
    { id: 'shoot', name: '촬영 설정', icon: 'camera', show: astro },
    { id: 'charts', name: '시간별 값', icon: 'chart-line', show: true },
  ];
  const host = root;
  host.style.display = 'contents';
  // 시안(12-09): 상세 아래를 질문별 탭 3개로 — 예보(언제 가나)·준비(뭘 챙기나)·이곳(어떤 곳인가). 판정·날짜는 위에 그대로.
  // 부나켄 일대만 켠다(주소에 ?p3 를 붙이면 다른 장소도). 확정되면 모든 장소에 적용.
  const P3 = !/[?&]nop3\b/.test(location.search);   // 소개/예보/준비 세 탭: 부나켄 시안(12-09)을 전 장소로
  let t3 = ['here', 'fc', 'prep'].includes(o.t3) ? o.t3 : 'fc', t3go = null; try { t3go = sessionStorage.getItem('ac:t3go'); sessionStorage.removeItem('ac:t3go'); } catch { /* */ }
  if (t3go === 'safety') t3 = 'prep';
  if (t3go === 'story' || t3go === 'reviews' || t3go === 'reviewsw') t3 = 'here';   // 카드의 '소개 ›'·후기 '더보기'(12-11)
  const proto3 = () => {
    const dl = host.querySelector('.dl'), dr = host.querySelector('.dr'); if (!dl || !dr) return;
    root.classList.add('p3'); root.dataset.t3 = t3; root.__app = 1;
    host.querySelector('nav.panes')?.remove();
    const T = [['here', '소개', 'map-pin'], ['fc', '예보', 'cloud-sun'], ['prep', '준비', 'backpack']];
    // 장소 페이지: 미리 넣은 탭 줄(이미 그 언어로 번역됨)을 그대로 쓴다. 다시 만들면 자리가 들썩인다
    let anchor = pre && dr.querySelector(':scope > .p3anchor'), nav = pre && dr.querySelector(':scope > nav.p3tabs');
    if (!anchor) { anchor = document.createElement('div'); anchor.className = 'p3anchor'; anchor.dataset.g3 = 'all'; }
    if (!nav) { nav = document.createElement('nav'); nav.className = 'p3tabs'; nav.dataset.g3 = 'all'; nav.setAttribute('role', 'tablist'); nav.setAttribute('aria-label', '이 장소 보기');
      nav.innerHTML = T.map(([id, n, ic]) => `<button role="tab" data-t3="${id}" aria-selected="${t3 === id}" class="${t3 === id ? 'on' : ''}"><span>${icon(ic)}<b>${n}</b></span></button>`).join(''); }
    else nav.querySelectorAll('[data-t3]').forEach(x => { x.classList.toggle('on', x.dataset.t3 === t3); x.setAttribute('aria-selected', x.dataset.t3 === t3); });
    const g = (el, k) => { if (!el) return; el.dataset.g3 = k; if (k !== 'fc') el.removeAttribute('data-pane'); };
    // 이곳: 사진·사진 묻기·볼거리/시기·바다 단면·현장 지도·현장 영상
    [...dr.querySelectorAll(':scope > .pm-hero, :scope > .pm-ask, :scope > .pm-ask-link')].forEach(el => g(el, 'here'));
    ['#slot-beach', '#slot-map', '#slot-cam'].forEach(id => g(host.querySelector(id)?.parentElement, 'here'));
    const tags = dl.querySelector(':scope > .d-tags');
    // 준비: 규정·안전·장비·계산·촬영 설정
    const rules = dr.querySelector(':scope > .rules:not([data-pre])'); g(rules, 'prep');   // 장소 페이지의 '가기 전 확인'(미리 넣은 규정)은 소개 탭 그대로
    const preSafe = pre ? dr.querySelector(':scope > .safety[data-pre]') : null;   // 장소 페이지: 미리 넣은 안전 묶음을 앱 것(지도·길찾기)으로 바꿔 끼운다(받기 실패하면 미리 넣은 글 그대로)
    const safe = document.createElement('div'); if (!preSafe) safe.innerHTML = safetyShell(p); const safeEl = preSafe || safe.firstElementChild;
    if (safeEl && !safeEl.__wired && (safeEl.__wired = 1)) wireSafety(safeEl, p, a, { dark: isDark() }).then(() => { if (t3go === 'safety') requestAnimationFrame(() => { const off = (document.querySelector('header.bar')?.offsetHeight || 56) + (host.querySelector('.p3tabs')?.offsetHeight || 0) + 10; window.scrollTo({ top: safeEl.getBoundingClientRect().top + window.scrollY - off }); }); });
    const gear = dr.querySelector('[data-k="gear"]'); let gearSec = null;
    if (gear) { gearSec = document.createElement('section'); gearSec.className = 'figs'; gearSec.appendChild(gear); g(gearSec, 'prep'); }
    [...dr.querySelectorAll(':scope > [data-pane="sim"], :scope > [data-pane="shoot"]')].forEach(el => g(el, 'prep'));
    [...dr.querySelectorAll(':scope > .pt-note')].forEach(el => g(el, 'all'));
    // 예보: 쉽게/자세히·쉬운 설명·알림 신청 + 근거·시간표·시간별 값(나머지 전부)
    const fc = [...dl.querySelectorAll(':scope > .ez-toggle, :scope > .profile, :scope > .easy, :scope > .want')];
    dr.prepend(anchor, nav, ...fc);
    if (tags) { g(tags, 'here'); const h0 = dr.querySelector(':scope > .pm-ask, :scope > .pm-ask-link, :scope > .pm-hero'); h0 ? h0.after(tags) : nav.after(tags); }
    const firstPrep = rules || nav; if (safeEl && !preSafe) { g(safeEl, 'prep'); (rules ? rules.after(safeEl) : fc.length ? fc[fc.length - 1].after(safeEl) : nav.after(safeEl)); }
    if (gearSec) (safeEl || firstPrep).after(gearSec);
    [...dr.children].forEach(el => { if (!el.dataset.g3) g(el, 'fc'); });
    nav.querySelectorAll('[data-t3]').forEach(b => b.onclick = e => {
      e.preventDefault();   // 장소 페이지의 탭은 자바스크립트 없이도 움직이게 링크(#pre-…)라서 주소가 바뀌지 않게
      t3 = b.dataset.t3; root.dataset.t3 = t3;
      if (window.__placePath() && history.state?.r) try { history.replaceState({ ...history.state, t3 }, ''); } catch { /* */ }   // 뒤로 왔을 때·새로고침해도 같은 탭
      nav.querySelectorAll('[data-t3]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
      let y = 0; for (let e = anchor; e; e = e.offsetParent) y += e.offsetTop;
      if (window.scrollY > y - 60) window.scrollTo({ top: y - 60 });
      requestAnimationFrame(() => { skyCtl?.resize(); mapCtl?.resize(); });
    });
  };

  // 장소 페이지: 이름 줄·왼쪽 판정 칸은 앱 것으로 통째로, 오른쪽 칸은 미리 넣은 글(data-pre)을 그 자리에 둔 채 앱 것만 바꾼다.
  // 미리 넣은 글을 옮기거나 다시 만들지 않아야 구글 검색의 '찾은 문장으로 내려가 노란 표시'가 지워지지 않는다
  const applyPre = html => {
    const tpl = document.createElement('div'); tpl.innerHTML = html;
    const grid = host.querySelector(':scope > .dgrid'), tg = tpl.querySelector(':scope > .dgrid');
    if (!grid || !tg) { host.innerHTML = html; return; }
    [...host.children].forEach(el => { if (el !== grid) el.remove(); });
    [...tpl.children].forEach(el => { if (el !== tg) grid.before(el); });
    grid.querySelector(':scope > .dl').replaceChildren(...tg.querySelector(':scope > .dl').childNodes);
    const dr = grid.querySelector(':scope > .dr');
    [...dr.children].forEach(el => { if (!el.hasAttribute('data-pre') || el.hasAttribute('data-pre-fc')) el.remove(); });   // 미리 넣은 예보 설명은 진짜 예보로 바뀐다
    dr.append(...tg.querySelector(':scope > .dr').childNodes);
  };

  /* ---------- 7안 자세히 보기(12-16 사용자 확정): 탭 없이 한 페이지 + 바로가기 띠(지금 구간에 불) ----------
     폰: 머리 → 사진 → 띠 → 판정 → 날짜 → 근거 → 시간별 → 시기 → 소개 → 현장 → 준비 → 후기·알림·출처, 아래 바
     PC: 머리 줄 → 전체 폭 사진 → 두 칸(왼쪽 내용 / 오른쪽 380px 따라오는 판정 카드) */
  const A7PC = () => matchMedia('(min-width: 1100px)').matches;
  // 접힌 줄에도 결론을 적음(12-24 피클 점검): 펼치지 않아도 알 수 있게
  const foldSay = R => { const x = R.filter(r => r.lv >= 2); return !R.length ? '조건을 하나씩 봅니다' : !x.length ? '<span>걸리는 조건이 없습니다</span>' : `<span>걸리는 조건</span> ${x.slice(0, 3).map(r => `<span>${esc(r.label)}</span>`).join(', ')}`; };
  const modelSay = H => (/gv-lv0/.test(H) ? '예보가 서로 비슷합니다' : /gv-lv1/.test(H) ? '예보가 조금 다릅니다' : /gv-lv2/.test(H) ? '예보가 엇갈립니다. 전날 다시 확인하십시오' : '여러 예보를 견준 값입니다');
  const hourSay = (data, day) => { const T = day.hours.map(x => x.i), g = k => T.map(i => data.v[k]?.[i]).filter(x => x != null), t = g('temp'), r = g('rain'), w = g('wind'); if (!t.length || !w.length) return '기온, 비, 바람을 시간별로 봅니다';
    return `<span>기온</span> <span data-noi18n>${Math.round(Math.min(...t))}~${Math.round(Math.max(...t))}°C</span>, <span>비</span> <span data-noi18n>${Math.round(r.reduce((a, b) => a + b, 0) * 10) / 10}mm</span>, <span>바람 최대</span> <span data-noi18n>${Math.round(Math.max(...w))}m/s</span>`; };
  const fold7 = (icn, title, sub, body, cls = '', open = false) => (body ? `<details class="fold row-fold${cls ? ` ${cls}` : ''}"${open ? ' open' : ''}><summary class="row-link">${icon(icn)}<span class="txt"><span class="t-h3">${title}</span>${sub ? `<p class="t-sub">${sub}</p>` : ''}</span>${icon('caret-down').replace('ph ', 'ph fold-caret ')}</summary><div class="fold-body">${body}</div></details>` : '');
  const sec7 = (id, head, sub, inner, extra = '') => `<section class="a7s" id="${id}" data-jump="${id}"><div class="sec-head"><h2 class="t-h2">${head}</h2>${sub ? `<span class="t-sub">${sub}</span>` : ''}${extra}</div>${inner}</section>`;
  let wantAR = false;
  function a7Page(top) {
    const PC = A7PC(), lock = lockOf(p), night = a.window.to <= a.window.from, h = top.h, day = days[di], best = VD.clipOpen(top.best, VD.hoursToday(p.prac, day.label.key, pracDay), data.offset), wo = !!ptNote;
    const sp = lock ? statusParts(p.status) : null, L = local(h.ms, data.offset);
    const band = lock ? `<div class="verdict" data-lv="lock"><div class="v-band v-head"><div class="v-top"><span class="v-icon">${icon('prohibit')}</span><div><div class="v-word">${esc(lock)}</div><div class="v-when">${sp?.since ? `<span>${sp.since}</span> · ` : ''}<span>${dayLabel(L)} ${String(L.h).padStart(2, '0')}:00 기준</span></div></div></div>${sp?.reason ? `<p class="v-reason">${esc(sp.reason)}</p>` : ''}<p class="v-msg">${sp ? sp.msg : LOCK_MSG}${sp?.src ? ` <a href="${esc(sp.src)}" target="_blank" rel="noopener">출처</a>` : ''}</p></div></div>` : '';
    const seg = criteriaRows(a).some(r => r.scaled) && !lock ? `<span class="seg" role="radiogroup" aria-label="판정 기준">${SKILLS.map(sk => `<button type="button" role="radio" data-skill="${sk.id}" aria-checked="${skillOf(a.id) === sk.id}" class="${skillOf(a.id) === sk.id ? 'on' : ''}">${sk.name}</button>`).join('')}</span>` : '';
    const toAr = astro && !lock ? '<a class="to-ar" href="#" data-goar>그 시간 은하수 위치 보기 ›</a>' : '';
    const ng = lock ? null : noGoDay(p, day.label.key), off = !!ng;   // 12-23 쉬는 날엔 날씨가 좋아도 GO 라고 하지 않음(루브르 화요일)
    const core = a7Core({ a, data, days, di, h, weatherOnly: wo, skillSeg: seg, lock: lock || (off ? ng[0] : ''), band: off ? `<div class="vd-w offw"><span class="t-verdict">${ng[0]}</span>${p.prac && ng[0] === '휴무' ? '<button type="button" class="t-sub" data-go="prac">운영 시간 보기</button>' : ''}</div><p class="offt">${esc(ng[1])}</p>` : band });
    const hrX = p.prac?.h || '', hrU = /\d:\d\d|공연|서로 달라/.test(hrX) && (a.id === 'indoor' || /공연|서로 달라/.test(hrX)) && !VD.hoursToday(p.prac, day.label.key, pracDay);   /* 12-27 피클 9차: 여는 시간을 읽지 못한 실내·공연은 '최적 시간'을 말하지 않음 */
    const bestL = lock || off || hrU ? '' : a7Best({ a, data, best, weatherOnly: wo, toAr });
    const sunL = (() => { let t; try { const D = day.label, st = Date.UTC(D.y, D.m - 1, D.d) - data.offset * 1000; t = sunTimes(st, pl.lat, pl.lon); } catch { return ''; }
      return t.sunrise && t.sunset ? `<div class="best sunl">${icon('sun-horizon')}<span>해 뜨는 시각</span><b class="num">${hhmm(t.sunrise, data.offset)}</b><span>해 지는 시각</span><b class="num">${hhmm(t.sunset, data.offset)}</b></div>` : ''; })(), modelL = lock ? '' : a7Model({ a, data, h, di });
    const vs3 = !lock && !off && WJ?.votesSay ? WJ.votesSay(h) : null; if (p.world && !lock && !off && di <= 7 && !h.votes) splitLine(p, day.label.key, h.level);
    const stv = p.status && !lock ? statusBanner(p.status) : '';
    /* 12-22 3판: 시즌 밖이면 이름 아래 회색 칸 '시즌은 6~8월입니다'(판정 색 아님). 고른 여행 날짜(없으면 오늘) 기준 */
    const ssnS = seasonMonthsOf(p), ssnMo = moOf(day.label.key);
    const ssnQ = ssAt(p, VD.key10(day.label.key)), ssnT = ssSay(p, seasonText(ssnS)) || (ssnS ? `시즌은 ${seasonText(ssnS)}입니다` : ''), ssnBox = !off && ssnT && (ssnQ == null ? a.id !== 'indoor' && ssnS && !ssnS.has(ssnMo) : ssnQ > 0)   /* 실내는 정해진 날이 아니면 시즌을 말하지 않음(12-28 탄광 박물관 '시즌은 5~9월') */ ? `<div class="ssn-box"><b>${ssnT}</b><small>${ssnMo}월은 시즌 밖입니다</small></div>` : '';
    /* 12-24 판정이 주인공: 큰 사진 위 판정 + 쉬운 두 문장 + 항목마다 값·기준·통과 */
    const clos = key => noGoDay(p, key)?.[0] || '', vlv = a7Lv(a, data, h.level), vrows = lock ? [] : VD.rowsOf({ W: WJ, a, p, data, day, h });
    if (vrows.length && Math.max(...vrows.map(r => r.lv)) < Math.min(vlv, 2) && a.needsSea && !data.sea) vrows.push({ k: 'nosea', label: '바다 자료', val: '없음', lv: 2, why: '파도 없이 날씨만 본 판정입니다' });
    const indoorV = a.id === 'indoor', vnt = lock ? { html: '', facts: {} } : VD.notesOf({ a, p, data, day, h, di, H: HOL, cc: CC, pracDay, ssn: ssnBox ? `<span>${ssnT}</span>` : '' });
    const vw = lock ? lock.split(' · ')[0] : off ? ng[0] : a7GoWord(vlv), vc = lock || off ? 'off' : VD.colOf(vlv), vat = lock ? '' : VD.dayAt(days, di, night, hiPick ? L.h : null);
    const opH = VD.hoursToday(p.prac, day.label.key, pracDay), outOp = t => { if (hrU) return /시부터 \d+시까지/.test(t || ''); const m = opH && !opH.all && /(\d+)시부터 (\d+)시까지가 가장/.exec(t || ''); return !!m && (m[1] * 60 < opH.a - 30 || m[2] * 60 > opH.b); };   /* 12-26 여는 시간 밖을 '가장 좋습니다'라고 하지 않게 */
    const vsay = VD.sayOf({ rows: vrows, lv: vlv, a, data, h, facts: vnt.facts, off: off ? (/^(?:지금 갈|20\d\d년)/.test(ng[1]) && /니다$/.test(p.prac?.off || '') ? p.prac.off : ng[1]).replace(/[.]$/, '') : '', lockMsg: lock ? esc(sp?.reason || LOCK_MSG) : '', next: lock ? '' : VD.nextGo(a, data, days, di, clos), indoor: indoorV, picked: hiPick, best, tell: hiPick || outOp(best?.say?.say) ? h.say?.() : best?.say, ssn: !!ssnBox }).map(s => (/^오늘/.test(vat) ? s : String(s).replace(/^오늘은 /, '')));   /* 12-25: 시즌 밖이면 NO-GO 에도 시즌을 적고 '다음 GO' 는 말하지 않음(목록과 같게) */
    /* 머리: 카드와 같은 부품 + 위경도 + 특징 칩 + 소개 두 줄 */
    const ask = p.custom || !p.acts?.length ? '' : askHtml(media);
    const hasPh = !!media?.photos?.length, photos = PC ? '' : a7Photos(media, hasPh ? '' : ask);   /* 12-23 사진이 있으면 '더 좋은 사진'은 맨 아래 '틀린 정보' 옆으로 */
    /* 바로가기 띠 */
    const J = PC ? [['dates', '열리는 날', 1], ['why', '판정', 1], ['where', '위치'], ['hourly', '시간별'], ['season', '시기'], '|', ['intro', '소개', 1], ['field', '현장'], '|', ['prep', '준비', 1], ['travel', '공항·공관'], ['gear', astro ? '촬영 준비' : '장비·계산'], '|', ['reviews', '후기', 1]]
      : [['verdict', '판정', 1], ['intro', '소개', 1], ['prep', '준비', 1], ['reviews', '후기', 1]];   // 12-22 위 탭 4칸(대표가 Claude에 맡김): 예보는 판정 아래, 현장은 소개 아래로 이어짐
    const J2 = J.filter(j => j === '|' || !(lock && (j[0] === 'why')));
    const jump = `<nav class="jump${PC ? '' : ' jump6 jump4'}" aria-label="바로가기"><div class="in">${J2.map(j => (j === '|' ? '<span class="sep" aria-hidden="true"></span>' : `<a href="#${j[0]}" data-go="${j[0]}"${j[2] ? ' class="g"' : ''}>${j[1]}</a>`)).join('')}</div></nav>`;
    const tzD = data.offset == null ? 0 : (data.offset + new Date().getTimezoneOffset() * 60) / 3600, tzN = Math.round(Math.abs(tzD) * 4) / 4, kst = new Date().getTimezoneOffset() === -540;   // 시차 한 줄(12-25 점검 31번)
    const metaP = `${p.area || p.region ? `<span>${esc([...new Set([p.area, p.region].filter(Boolean))].join(' · '))}</span>` : ''}${tzN >= 1 && !p.custom ? ` · <span>${kst ? '한국보다' : '지금 계신 곳보다'} ${tzN % 1 ? `${Math.floor(tzN)}시간 ${tzN % 1 * 60}분` : `${tzN}시간`} ${tzD < 0 ? '늦습니다' : '빠릅니다'}</span>` : ''}`, actsP = p.lat == null ? '' : `<div class="pacts" role="group" aria-label="이 장소">${TR.bagBtn(p)}${likeBig(p)}${PC ? bellBtn(p) : ''}${navMenu(p)}${shareBtn(p)}</div>`;
    const FS = festOf({ a: p.a0, n: p.n0, m: p.m, s: p.best, key: VD.key10(day.label.key) });
    const shk = !lock && !off && vlv === 1 && !indoorV ? VD.shaky({ rows: vrows }) : '';   // 덜 찬 GO: 초록 밑줄이 짧음(12-28 대표)
    const holT = VD.holOf(HOL, day.label.key) ? '공휴일' : '', hero = VD.heroHtml({ m: media, name: p.name, sub: PC ? `<span>${esc(a.name)}</span> · ${metaP}${metaPills(p)}` : metaP, at: vat, w: vw, c: vc, s: vsay, ask: hasPh ? '' : ask, acts: actsP, chips: VD.festLine(FS?.from ? FS : VD.festCx(p.cx, p.best) || FS, ssnS && seasonText(ssnS)) + VD.tagLine(p.tg), hol: holT, side: lock || off ? '' : FS?.off ? (vlv === 3 ? '' : '<span>축제 기간 아님</span>') : ssnBox ? `<span>${ssnT}</span>` : vlv !== 3 && mayShut(p.a0 || a.id, CC, VD.key10(day.label.key), p.prac) ? '<span>휴무일 수 있음</span>' : shk, half: !!shk });
    /* 판정(폰) */
    const verdictPh = PC || !stv ? '' : stv;
    /* 날짜 */
    const calS = a7Cal(a, data, days, di, night, !!lock, clos), datesN = days.length + extDays(data, new Set(days.map(d => d.label.key))).length;
    const dates = !lock ? VD.daysHtml({ half: d => { try { return !indoorV && !!VD.shaky({ rows: VD.rowsOf({ W: WJ, a, p, data, day: d, h: d === day ? h : d.hours[bestAt(d, d.best)] }) }); } catch { return false; } }, a, data, days, di, night, closed: clos, H: HOL, over: over0, extra: `<div class="folds">${fold7('calendar-blank', '달력으로 보기', `<span>${datesN}일치</span> <span>날씨를 함께 봅니다</span>`, calS, 'cal-fold')}</div>${PC ? '' : wantLine(p)}` }) : sec7('dates', '날짜별 판정', '', a7Cal(a, data, days, di, night, !!lock, key => noGoDay(p, key)?.[0] || ''), `<span class="t-sub" style="text-align:right">${days.length + extDays(data, new Set(days.map(d => d.label.key))).length}일${lock ? '' : ' · <span class="nae-key">나음</span> = 오늘보다 나은 날'}</span>`);
    /* 근거: 한눈에 */
    const g = easyGuide(a, data, h) || { words: [] };
    const words = g.words?.length ? `<div class="kv">${g.words.map(([w, d]) => `<span class="k">${esc(w)}</span><span class="v">${esc(d)}</span>`).join('')}</div>` : '';
    const myLog = (() => { const past = (store.get(`log:${a.id}`) || []).filter(e => e.place === p.id).slice(-3).reverse();
      return past.length ? `<ul class="list">${past.map(e => `<li><div class="row"><span class="txt"><b>${esc(e.title)}</b><small>${esc(e.detail)}</small>${e.cond ? `<small class="cond">${esc(e.cond)}</small>` : ''}</span></div></li>`).join('')}</ul>` : ''; })();
    const crit = critPanel(a);
    const why = lock ? '' : VD.whyHtml({ split: vs3 ? `<p class="vsp"><b>예보가 갈립니다</b><br><span>${vs3.who}</span><br><span>${vs3.why}</span>${vs3.from ? `<br><span>${vs3.from}</span>` : ''}</p>` : indoorV ? '' : '<p class="vsp" data-split hidden></p>', rows: vrows, notes: vnt.html, lv: vlv, off, rest: fold7('list-dashes', '이번 판정에 쓰지 않은 항목', '통과 개수에는 넣지 않았습니다', VD.restHtml({ W: WJ, a, p, data, h, rows: vrows })), when: `<span>${VD.dayName2(days, di, night, L)}</span> <span>${L.h}시 기준</span>${over0 && di === 1 ? ` · <span>${p.a0 === 'balloon' ? '오늘 새벽 비행은 끝나 내일 판정을 보여 드립니다' : '오늘 갈 시간은 지나 내일 판정을 보여 드립니다'}</span>` : over0 && !di ? ' · <span>오늘 갈 시간은 지났습니다</span>' : ''}`, seg, note: ptNote ? `<p class="panel pt-note">${icon('info')}<span>${ptNote}</span></p>` : '',
      folds: indoorV ? hitSlot() : `${hitSlot()}<div class="folds">${p.world ? '' : fold7('squares-four', '조건 자세히', foldSay(vrows), `<div class="glance-wrap">${a7Glance(a, p, data, h, day)}</div>`)}${crit ? `<div class="crit-wrap">${crit}</div>` : ''}${fold7('git-fork', '예보끼리 얼마나 맞나요', vs3 ? '예보가 갈립니다' : modelSay(modelL), modelL)}${fold7('book-open', '낱말 풀이', '이 종목에서 쓰는 말 풀이', words)}${fold7('notebook', '이 장소 내 기록', '지난번 조건과 비교', myLog)}</div>` });
    /* 시간별 */
    const figs = `<section class="figs">${a.id === 'astrophoto' && skyFailed ? skyChart(h.ms, pl, data.offset) : ''}${a.id === 'astrophoto' ? nightFacts(day, data, pl, hhmm) : ''}${a.charts.map(c => lineChart(c, day.hours, data, hi)).join('')}${compass(data, h.i)}${['diving', 'scuba', 'surf', 'fishing'].includes(a.id) && data.sea ? tideChart(day.hours, data, hi, pl) : ''}</section>`;
    const hh0 = local(day.hours[0].ms, data.offset).h, hh1 = local(day.hours[day.hours.length - 1].ms, data.offset).h;
    const hourIn = `<div class="hpanel">
      <div class="hp-h">${icon('clock')}${esc(a7Day(days, di, night))} ${hh0}시~${hh1}시<span class="aside">${lock ? '판정하지 않는 곳이라 값만 봅니다' : '칸을 누르면 그 시간 기준으로 바뀝니다'}</span></div>
      ${lock ? '' : `<div class="hp-say"><p class="say">${a7Say(a, h, best, data)}</p>${best && best.level < 3 ? `<p class="t-sub best-sub">이 날 최적 시간 <b>${hhmm(best.from, data.offset)}~${hhmm(best.to, data.offset)}</b> · ${esc(a7Word(a, best.level, wo))} · ${best.count}시간 ${toAr}</p>` : ''}</div>
      ${a7Hours(a, data, day, hi)}<p class="hp-pick num">${a7HourPick(a, data, h)}</p>${a7Legend(a)}`}
      <div class="folds">${fold7('table', '시간표', '같은 시각의 값을 세로로 맞춰 봅니다', heatTable(a, day, data, hi), 'f-heat')}${fold7('chart-bar', '시간별 값 그림', '그림을 누르면 크게 봅니다', figs, 'figs-fold7', FIGS_OPEN)}${fold7('database', '이 장소 날씨·환경 자료', '모든 종목에서 쓰는 값을 한데 모음 · 지금 값과 오늘 범위', envPanel(data).replace('<details class="panel envp">', '<details class="panel envp" open>'), 'f-env')}</div>
      </div>${status(data)}`;
    const hourly = lock ? sec7('hourly', '시간별 값', '', hourIn) : off ? sec7('hourly', '시간별 값', '', `${sunL}<div class="folds">${fold7('chart-bar', '시간마다 값 보기', hourSay(data, day), hourIn, 'hr-fold')}</div>`) /* 12-26 휴무·기간 아님인 날 '모두 GO입니다'가 같이 뜨던 것 */ : VD.hoursHtml({ a, data, day, hi, h, op: VD.hoursToday(p.prac, day.label.key, pracDay), pin: day.hours[sunPin(day)]?.ms, extra: `${sunL}${toAr}<div class="folds">${fold7('chart-bar', '시간마다 값 보기', hourSay(data, day), hourIn, 'hr-fold')}</div>` });
    const season = noJudge(p) || p.cx?.includes('x') /* 완전히 닫힌 곳에 달별 비율은 뜻이 없음 */ ? '' : sec7('season', '언제 가면 좋은가요', '', '<div class="trip-slot" data-trip></div>');
    /* 소개 */
    const intro = sec7('intro', '소개', '', `${PC ? tagsHtml(media) : ''}${media?.card ? `<p class="d-intro">${esc(media.card)}</p>` : ''}<div class="ps-slot" data-story></div>${highlights(media, !!lock)}<div class="bp-slot" data-blogposts hidden></div>${p.lat != null ? `<p class="t-small d-co d-co-intro" data-copyco="${coordCopy(p)}" title="눌러서 복사">위치 · ${coordText(p)}</p>` : ''}${PC ? '' : `<div class="vpills">${metaPills(p)}</div>`}`);   // 12-22 좌표는 여기(소개 맨 아래)와 길찾기 단추로
    /* 현장: (별 사진) 카메라 타일 → 하늘 보기 → 현장 지도 → 움직임 → 현장 영상 → 바다 단면 */
    const arTile = astro && !lock ? `<div class="artile" id="arcam" data-jump="arcam"><div class="ar-tx"><p class="ar-k">${icon('camera')}하늘 보기 · 카메라</p><h3 class="ar-h">카메라로 은하수 찾기</h3><p class="ar-d">휴대폰을 하늘에 비추면 은하수 중심·달 위치가 겹쳐 보입니다.</p><button type="button" class="ar-go" data-ar>${icon('camera')}카메라 열기</button><p class="ar-msg t-small" data-armsg hidden></p></div><div class="ar-fig" aria-hidden="true"><i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i><span class="ar-mw">은하수</span><span class="ar-tag">카메라 보기</span></div></div>` : '';
    const field = sec7('field', '현장', '', `<div class="fpanel">${arTile}<div id="slot-sky"></div><div id="slot-map"></div>${motionPanel(a, data, h)}<div id="slot-cam"></div><div id="slot-beach"></div></div>`);
    /* 준비: 안전 묶음 → 규정 → 공항·공관(안전 묶음 안) → 챙길 것·처음이라면 → 장비·촬영 준비 */
    const bring = g.bring?.length || g.first?.length ? `<div class="sgrp"><h3 class="t-h3">챙길 것</h3></div><ul class="inbox">${(g.bring || []).map(b => `<li>${icon(bringIcon(b))}<span>${esc(b)}</span></li>`).join('')}</ul><div class="sgrp"><h3 class="t-h3">처음이라면</h3></div><ol class="steps">${(g.first || []).map(b => `<li>${esc(b)}</li>`).join('')}</ol>` : '';
    const sunGear = (() => { const sun = a.id !== 'astrophoto' ? sunPanel(day, data, pl) : '', gear = gearPanel(a, data, day, h).replace('<figure', '<figure data-k="gear"'); return sun || gear ? `<section class="figs two">${gear}${sun}</section>` : ''; })();
    const prep = sec7('prep', '준비', '', `${p.prac ? `<div id="prac" data-jump="prac">${pracPanel(p, day.label.key)}</div>` : ''}<div class="safe-slot">${safetyShell(p)}</div>${pre ? '' : rulesPanel(p)}<div class="pre-slot"></div>
      <div id="gear" data-jump="gear">${bring}${sunGear}${a.id === 'drone' ? droneGuideHtml() : ''}${astro ? `<section class="panel" data-pane="shoot" id="shoot">${shootPanel(h)}</section>` : ''}${simPanel(a.id, p, h.ms, data.offset)}</div>`);
    /* 후기 · 알림 · 출처 */
    const reviews = `<section class="a7s" id="reviews" data-jump="reviews"><div class="rv-anchor"></div>${noJudge(p) ? '' : `<div class="rows alert-row">${notifyHtml(p)}</div>`}</section>`;
    const src = `<section class="a7s src-sec" id="src"><p class="t-small">정보 제공용 추정치입니다. 안전 판단의 단독 근거로 사용하지 마십시오.</p>${wxCredit(data)}${criteria(a)}<p class="fixl"><button type="button" data-fix>틀린 정보 알려 주기</button>${hasPh && ask ? '<button type="button" data-ask>더 좋은 사진 보내기</button>' : ''}</p></section>`;
    const co9 = noJudge(p) || !p.zid ? '' : '<section class="a7s cow" id="with" data-with hidden></section>';   // 12-27 대표 '페이지에 보이게': 판정 이유 바로 다음, 같이 가기 좋은 곳
    const wh9 = p.lat == null || !p.zid ? '' : '<section class="a7s" id="where" data-jump="where" data-where><div class="sec-head"><h2 class="t-h2">위치</h2></div><div class="whb"></div></section>';   // 12-28 대표: 어디에 있는지, 둘레에 무엇이 있는지
    const dg9 = p.host && !lock ? window.__doing?.html(p.host, p.id) || '' : '';   // 12-28 대표: 장소와 거기서 하는 일을 가름
    const rest = lock ? dates + season + hourly + intro + field + prep + reviews + src : dg9 + dates + why + co9 + wh9 + hourly + season + intro + field + prep + reviews + src;   // 12-24 항목 → 시간 → 날짜 순, 운영 시간·요금은 준비 맨 앞
    /* PC 옆 카드 */
    const side = PC ? `<aside class="side" aria-label="판정 카드"><div class="verdict-card vd">${a7Lab(days, di, night)}${core}
      <div class="pickwrap"><button type="button" class="pickd" id="pickd" aria-haspopup="listbox" aria-expanded="false" aria-controls="picklist"><span><span class="lab">날짜</span><span class="val">${esc(a7Date(days, di, night))}</span></span>${icon('caret-down').replace('ph ', 'ph pk-caret ')}</button>${a7Pick(a, data, days, di, night, !!lock, key => noGoDay(p, key)?.[0] || '')}</div>
      ${bestL}
      <div class="side-btns"><button type="button" class="cmp" data-dcmp>${icon('plus-square')}비교에 담기</button><button type="button" class="go" data-dbell>${icon('bell')}알림 받기</button></div>
      ${astro && !lock ? `<div class="qrwrap"><button type="button" class="pc-cam" data-qr aria-expanded="false" aria-controls="dqr">${icon('device-mobile-camera')}휴대폰으로 은하수 카메라 열기</button>${a7QrPop('dqr')}</div>` : ''}
      </div>${stv}<p class="under">정보 제공용 추정치입니다. 안전 판단의 단독 근거로 사용하지 마십시오.</p></aside>` : '';
    /* 폰 아래 바 */
    const bar = PC ? '' : `<div class="a7bar a7dbar a7"><div class="info"><button type="button" class="wbtn" data-go="verdict"><span class="w ${lock ? 'v-bad' : off ? 'v-off' : `gonogo gn${a7Lv(a, data, h.level)}${shk ? ' nr' : ''}`}">${esc(lock ? lock.split(' · ')[0] : off ? ng[0] : a7GoWord(a7Lv(a, data, h.level)))}</span></button><p class="t-small num">${lock ? '판정하지 않는 곳' : off ? `<span>${esc(ng[1])}</span>` : ssnBox && !ssOf(p)?.[2] ? `<span>${ssnMo}월은 시즌 밖입니다</span> · ` : ''}${lock || off ? '' : `<span>${esc(a7When(days, data, h))}</span>${off ? '' : ` · <span>${esc(skillInfo(a.id).name)}</span>`}`}</p></div>
      ${lock ? '' : `<button type="button" class="sqb" data-dcmp aria-label="비교에 담기" title="비교에 담기">${icon('plus-square')}</button>`}
      ${astro && !lock ? `<button type="button" class="go" data-ar>${icon('camera')}은하수 카메라</button>` : noJudge(p) ? '' : `<button type="button" class="go" data-dbell>${icon('bell')}알림 받기</button>`}</div>`;
    return PC
      ? `<div class="a7d a7 pc">${jump}<div class="wrap">${hero}<div class="cols"><div class="main"><div class="advat">${ssnBox}</div>${rest}</div>${side}</div></div></div>`
      : `<div class="a7d a7"><div class="page">${hero}<div class="advat"></div>${verdictPh}${jump}${rest}</div>${bar}</div>`;   // 12-22 3판 폰: 사진 → 이름·시즌 → 판정 → 위 탭
  }
  let rendered = false, rendered2 = false, beachHtml = null, preKeep = null;
  try { if (o.skyAr || sessionStorage.getItem('ac:skyar') === p.id) { wantAR = astro; sessionStorage.removeItem('ac:skyar'); } } catch { /* */ }
  // anchor: 누른 줄(날짜 줄·시간 막대·쉽게/자세히·기준). 다시 그린 뒤에도 그 줄이 화면의 같은 높이에 있게 한다
  // (위쪽 내용 길이가 날마다 달라도 누른 줄이 밀리지 않게). 날짜 줄 가로 위치도 그대로.
  const render = (anchor = null, opt = {}) => {   // opt.noKeep: 스크롤 자리를 되돌리지 않는다(부른 쪽이 직접 옮길 때)
    const keepY = window.scrollY;
    // 기준 위치는 애니메이션(이동 효과)에 흔들리지 않는 문서상 위치로 잰다
    const docTop = el => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };
    const ancEl = anchor ? host.querySelector(anchor) : null, ancTop = ancEl ? docTop(ancEl) - window.scrollY : null;
    // PC 두 칸: 왼쪽 칸은 따로 스크롤된다. 누른 줄이 왼쪽 칸 안에 있으면 창은 그대로 두고 왼쪽 칸 스크롤로 같은 자리에 붙잡는다.
    // PC 두 칸: 왼쪽 칸은 붙어 있는(sticky) 칸이라 문서 위치로는 못 잰다. 누른 줄이 왼쪽 칸에 있으면 화면상 위치로 맞춘다.
    const oldCol = host.querySelector('.dl'), colTop = oldCol?.scrollTop || 0;
    const ancCol = !!(ancEl?.closest('.dl') && getComputedStyle(ancEl.closest('.dl')).position === 'sticky'), ancVis = ancEl ? ancEl.getBoundingClientRect().top : null;
    if (rendered) root.classList.add('settled');   // 다시 그릴 땐 그리기 전에 먼저 붙여서 첫 프레임부터 등장 효과가 없게
    const daysLeft = host.querySelector('.days')?.scrollLeft || 0;
    const day = days[di];
    const ahead = day.hours.filter(x => x.ms + 3600e3 > Date.now());
    const best = dayBest(day);
    const sp0 = sunPin(day); if (hi == null) { hi = sp0 > -1 && day.hours[sp0].level <= best.level ? sp0 : bestAt(day, best); } if (!hiPick) { const op = VD.hoursToday(p.prac, day.label.key, pracDay), inO = x => VD.inOpen(op, local(x.ms, data.offset).h); if (op && !op.all && day.hours[hi] && !inO(day.hours[hi])) { const L0 = day.hours[hi].level, fk = f => day.hours.findIndex(x => inO(x) && f(x.level) && x.ms + 3600e3 > Date.now()), k0 = fk(l => l === L0), k = k0 > -1 ? k0 : fk(l => l <= Math.max(1, L0)) /* 둘 다 GO면 됨 */; if (k > -1) hi = k; } }   /* 12-26 여는 시간 안의 같은 판정 시각으로 */
    const top = topBlock(a, data, days, di, hi, { weatherOnly: !!ptNote, lock: lockOf(p), st: p.status });
    hi = top.hi; const h = top.h;
    // PC(넓은 화면)는 두 칸: 왼쪽 = 판정·날짜·시간(고정), 오른쪽 = 사진·규정·근거·지도·그래프. 폰은 한 줄(순서는 CSS order).
    root.classList.toggle('no-judge', noJudge(p));   // 금지·폐업·중단: 맨 위 판정만 고정 문구, 아래 값·색은 그대로(12-11)
    // 머리(12-15 사용자: 지도 카드와 같은 모양) 첫 줄 종목 이름 … ☆ 🔔 길찾기 공유 / 둘째 줄 장소 이름 … 좋아요 / 셋째 줄 지역 글 + 상태 칩. ← 는 바로 위 막대
    // 상태 띠: 판정하지 않는 곳은 판정 자리 머리 띠로 옮겼다(P2, topBlock). 판정하는 곳(허가 필요 등)은 그대로 위에
    /* 7안: 한 페이지. 장소 페이지(/p/)의 미리 넣은 글(data-pre: 이야기·볼거리·규정·안전 묶음·사진 출처)은 지우지 않고 같은 노드를 제자리 칸으로 옮긴다 */
    if (pre && !preKeep) { const q = sel => host.querySelector(sel);
      preKeep = { story: q('section.ps[data-pre]'), secs: [...host.querySelectorAll('section.pre-sec[data-pre]:not(.pre-credits):not(.pre-fc)')], rules: q('section.pre-rules[data-pre]'), credits: q('section.pre-credits[data-pre]'), safe: q('section.safety[data-pre]') }; }
    if (rendered) { foldOpen.clear(); host.querySelectorAll('details.fold[open]').forEach(d => foldOpen.add(d.querySelector('.t-h3')?.textContent)); }
    { const g = grabHero(host); host.innerHTML = a7Page(top); keepHero(g, host); }
    if (rendered) host.querySelectorAll('details.fold').forEach(d => { if (foldOpen.has(d.querySelector('.t-h3')?.textContent)) d.open = true; });
    root.classList.add('a7root'); root.classList.remove('p3');
    if (preKeep) {
      const put = (n, slot, how = 'append') => { if (n && slot) slot[how](n); };
      if (preKeep.story) { const sl = host.querySelector('#intro [data-story]'); if (sl) { sl.replaceChildren(preKeep.story); sl.removeAttribute('data-story'); } }
      preKeep.secs.forEach(n => put(n, host.querySelector('#intro')));
      put(preKeep.rules, host.querySelector('#prep .pre-slot'));
      put(preKeep.credits, host.querySelector('#src'));
      if (preKeep.safe) host.querySelector('#prep .safe-slot')?.replaceChildren(preKeep.safe);
    }
    { const bs = host.querySelector('[data-blogposts]'); if (bs && !p.custom) import('./ui/blogposts.js?v=20270101011900').then(m => m.fillBlogPosts(bs, p.id)).catch(() => {}); }   /* 12-16 이 장소 블로그 글(발행 글이 있을 때만) */
    { const safeEl = host.querySelector('#prep .safe-slot > .safety');
      if (safeEl && !safeEl.__wired && (safeEl.__wired = 1)) wireSafety(safeEl, p, a, { dark: isDark() }).then(() => { const ap = [...safeEl.querySelectorAll('.sf-h')].find(x => /공항/.test(x.textContent)); if (ap) { host.querySelector('#travel')?.removeAttribute('id'); ap.id = 'travel'; } });
      if (!host.querySelector('#travel')) { const r0 = host.querySelector('#prep .rules, #prep .pre-rules'); if (r0) { r0.id = 'travel'; } } }
    { const ts = host.querySelector('[data-trip]'); if (ts) climOf(p.id, a).catch(() => null).then(c => { if (!ts.isConnected) return; if (!c) { ts.closest('#season')?.remove(); return; } const G = goneOf({ a: p.a0, n: p.n0 || p.name, m: p.m, lat: p.lat }); ts.innerHTML = yearHtml(c, seasonMonthsOf(p), `#/season/${encodeURIComponent(p.id)}/${a.id}`, !!a.needsSea, G); wireYear(ts, c, G); }).catch(() => {}); }
    const showPane = (quiet = false) => {
      if (!quiet) root.classList.add('pane-anim'); clearTimeout(root.__pa); root.__pa = setTimeout(() => root.classList.remove('pane-anim'), 450);
      host.querySelectorAll('[data-pane]').forEach(el => (el.hidden = pane === 'all' ? el.dataset.pane === 'sim' : el.dataset.pane !== pane));
      host.querySelectorAll('[data-pane-btn]').forEach(b => { b.classList.toggle('on', b.dataset.paneBtn === pane); b.setAttribute('aria-selected', b.dataset.paneBtn === pane); });
      requestAnimationFrame(() => { skyCtl?.resize(); mapCtl?.resize(); });
    };
    /* 7안은 탭(proto3) 대신 한 페이지 + 바로가기 띠 */
    wirePhotos(host, media); wireAsk(host, p.id); wireNotify(host, p); wireFav(host, p); TR.wireBag(host, p); wireLike(host, p); fillPlaceHit(host, p.id, a.id);
    if (pre) { const ph0 = (media?.photos || []).filter(x => !x.user); host.querySelectorAll('[data-pre] [data-pm] [data-pi]').forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation(); if (ph0.length) openPhotos(ph0, +b.dataset.pi); }); }   // 미리 넣은 사진은 이용자 사진을 섞기 전 순서
    if (!p.custom && !String(p.id).startsWith('pt:')) {   // 장소 후기(12-11): 소개 탭, 볼거리 묶음 아래
      const near = PLACES.filter(q => q.id !== p.id && !q.custom && q.lat != null && kmBetween(p, q) <= 30).map(q => q.id);
      const reg = PLACES.filter(q => q.id !== p.id && !q.custom && q.region && q.region === p.region && !near.includes(q.id)).map(q => q.id);
      const rvSec = mountReviews(host, p, { icon, nearIds: near, regionIds: reg, act: a.id, after: host.querySelector('#reviews .rv-anchor') });
      if (rvSec && (t3go === 'reviews' || t3go === 'reviewsw')) { const w = t3go === 'reviewsw'; t3go = null; const go = () => { const off = (document.querySelector('header.bar')?.offsetHeight || 56) + (host.querySelector('.p3tabs')?.offsetHeight || 0) + 10, d = rvSec.getBoundingClientRect().top - off; if (Math.abs(d) > 30) window.scrollTo({ top: window.scrollY + d }); }; [350, 900, 1600].forEach(t => setTimeout(go, t)); if (w) setTimeout(() => rvSec.querySelector('[data-rvw]')?.click(), 400); }
    }
    { const w7 = host.querySelector('[data-doing]'); if (w7) window.__doing.fill(w7, p.host, p, VD.key10(day.label.key)).catch(() => w7.remove()); }
    { const w8 = host.querySelector('[data-where]'); if (w8) import('./ui/where.js?v=20270101011900').then(m => m.slot(w8, p, dPick ? VD.key10(days[di].label.key) : VD.key10(day.label.key))).catch(() => w8.remove()); }
    { const w9 = host.querySelector('[data-with]'); if (w9) import('./ui/course.js?v=20270101011900').then(m => m.slot(w9, p, { date: p.__day = dPick ? VD.key10(days[di].label.key) : getTrip()?.from || (t => (t && t > new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10) ? t : undefined))(WJ && WJ.tripDate()), photo: media?.photos?.[0]?.url || '' })).catch(() => w9.remove()); }
    wireStory(host, p.id, media).then(el => { if (!el || t3go !== 'story') return; t3go = null; const go = () => { const ps = host.querySelector('.ps'); if (!ps) return; const off = (document.querySelector('header.bar')?.offsetHeight || 56) + (host.querySelector('.p3tabs')?.offsetHeight || 0) + 10, d = ps.getBoundingClientRect().top - off; if (Math.abs(d) > 30) window.scrollTo({ top: window.scrollY + d }); }; [350, 900, 1600].forEach(t => setTimeout(go, t)); });   // 사진 밑 이야기(12-11): 다시 그리기가 위치를 되돌려도 몇 번 다시 맞춘다
    mountAdvisory(host, p, host.querySelector('.advat') ? '.advat' : '.d-title');   // 여행경보 띠(12-10)
    { const dt = host.querySelector('.d-title'), bt = document.querySelector('header.bar .title');
      if (dt && bt && 'IntersectionObserver' in window) { root.__dtObs?.disconnect(); root.__dtObs = new IntersectionObserver(([e]) => bt.classList.toggle('ghost', e.isIntersecting), { rootMargin: '-60px 0px 0px 0px' }); root.__dtObs.observe(dt); } }
    // 날짜 줄 끝까지 넘기면 오른쪽 흐림을 없앤다
    { const dl = host.querySelector('.days'); if (dl) { const upd = () => dl.classList.toggle('at-end', dl.scrollLeft + dl.clientWidth >= dl.scrollWidth - 4); dl.addEventListener('scroll', upd, { passive: true }); requestAnimationFrame(upd); } }
    if (rendered) root.classList.add('settled');
    rendered = true;
    root.classList.toggle('easy-on', !!easy);
    host.querySelectorAll('[data-ez]').forEach(b => b.onclick = () => { easy = b.dataset.ez === '1'; try { localStorage.setItem('ac:easy', easy ? '1' : '0'); } catch { /* */ } render('.ez-toggle'); });
    host.querySelector('[data-ez-more]')?.addEventListener('click', () => {
      easy = false; pane = 'why'; WHY_OPEN = true; try { localStorage.setItem('ac:easy', '0'); } catch { /* */ } render(null, { noKeep: true });   // 12-15: 근거 판이 판정 판 안으로 와서 펼친 채로 보여 준다
      // 쉽게/자세히 스위치가 위 막대 바로 아래 보이게 올린다(바뀐 보기의 처음부터 읽도록)
      requestAnimationFrame(() => { const t = host.querySelector('.ez-toggle'); if (!t) return; const dl = t.closest('.dl'); if (dl && dl.scrollHeight > dl.clientHeight) dl.scrollTo({ top: 0, behavior: 'smooth' });
        const bar = document.querySelector('.bar')?.getBoundingClientRect().bottom || 64; window.scrollTo({ top: Math.max(0, t.getBoundingClientRect().top + scrollY - bar - 12), behavior: 'smooth' }); });
    });
    host.querySelectorAll('[data-pane-btn]').forEach(b => b.onclick = () => { pane = b.dataset.paneBtn; showPane(); });
    host.querySelectorAll('.cal [data-day], .picklist [data-day], .vds [data-day]').forEach(b => b.onclick = () => { const pk = !!b.closest('.picklist'), sx = host.querySelector('.vds')?.scrollLeft || 0; di = +b.dataset.day; dPick = 1; hi = null; hiPick = false; render(pk ? '.side' : `${b.closest('.vds') ? '.vds' : '.cal'} [data-day="${di}"]`); { const v = host.querySelector('.vds'); if (v) v.scrollLeft = sx; } if (pk) requestAnimationFrame(() => host.querySelector('#pickd')?.focus()); });
    // PC 두 칸: 날짜 칸은 5개만, '더보기'로 나머지 + 8~16일 경향(페이지가 길어지지 않게). 고른 날짜가 6번째 이후면 펼친 채로
    { const dlc = host.querySelector('.dl'), mb = host.querySelector('[data-daysmore]');
      if (dlc && mb) {
        const total = days.length + host.querySelectorAll('.days .day.ext').length;
        const paint = () => { const open = root.dataset.daysOpen === '1' || di >= 5; dlc.classList.toggle('days-open', open); mb.innerHTML = open ? `접기 ${icon('caret-up')}` : `더보기 · ${total}일까지 ${icon('caret-down')}`; };
        mb.onclick = () => { root.dataset.daysOpen = root.dataset.daysOpen === '1' || di >= 5 ? '0' : '1'; if (root.dataset.daysOpen === '0' && di >= 5) { di = 0; hi = null; return render('.days'); } paint(); };
        paint();
      } }
    // 판정 근거 판·시간별 값 그림 펼침(12-15 L1·L2): 다시 그려도 연 채로
    host.querySelector('details.v-why')?.addEventListener('toggle', e => { WHY_OPEN = e.currentTarget.open; });
    host.querySelector('details.figs-fold')?.addEventListener('toggle', e => { FIGS_OPEN = e.currentTarget.open; if (FIGS_OPEN) requestAnimationFrame(() => { skyCtl?.resize(); mapCtl?.resize(); }); });
    host.querySelectorAll('[data-skill]').forEach(b => b.onclick = () => { setSkill(a.id, b.dataset.skill); const keep = di; days = buildDays(a, data, pl); di = Math.min(keep, days.length - 1); render('.vwhy .seg'); });
    host.querySelector('[data-crit]')?.addEventListener('click', () => { const c = host.querySelector('#crit'); if (!c) return; c.open = true; if (pane !== 'all' && pane !== 'why') { pane = 'why'; showPane(); } c.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    host.querySelectorAll('[data-hr]').forEach(b => b.onclick = () => { hi = +b.dataset.hr; hiPick = true; render(b.closest('.vhr') ? '.vhr' : '.hrow'); });
    // 내 장비 칸에서 바로 넣기
    host.querySelectorAll('[data-gadd]').forEach(f => {
      const act = f.dataset.gadd, tt = typesOf(act).find(t => t.id === f.dataset.gtype), pre = (tt.presets || []).filter(x => x.specs && Object.keys(x.specs).length);
      f.querySelectorAll('[data-gpre]').forEach(b => b.onclick = () => { const x = pre[+b.dataset.gpre]; f.gname.value = x.name; for (const [k, v] of Object.entries(x.specs)) if (f[k]) f[k].value = v; });
      f.onsubmit = e => { e.preventDefault(); const specs = {}; tt.specs.forEach(([k]) => { if (f[k] && f[k].value !== '') specs[k] = +f[k].value; });
        const l = myGear(act); l.unshift({ type: tt.id, name: f.gname.value.trim() || tt.name, specs }); saveGear(act, l); render(null); };
    });
    // 그림마다 크게 보기
    wireShoot();
    wireDroneGuide(host);
    stopMo?.(); stopMo = startMotion(host, a, data, h, pl);
    host.querySelectorAll('.figs .fig:not(.gearcmp)').forEach(f => {
      const b = document.createElement('button'); b.className = 'icon-btn fig-zoom'; b.setAttribute('aria-label', '크게 보기'); b.innerHTML = icon('arrows-out');
      const title = f.querySelector('figcaption span')?.textContent || '그림';
      const spec = a.charts.find(c => c.key === f.dataset.chart);
      // 값 곡선은 크게 볼 때 7일 전체, 시간마다 값, 기준선의 뜻까지 담은 다른 그래프로 연다
      b.onclick = () => spec
        ? openViewer({ title: `${title} · 7일`, node: lineChartFull(spec, days, data, a) })
        : f.dataset.night ? openViewer({ title: '이 밤 자세히', node: nightFull(day, data, pl, hhmm, h.ms) })
        : openViewer({ title, node: f, zoomable: true });
      f.appendChild(b);
    });
    // 3D 하늘과 현장 지도는 한 번 만들어 두고 시간만 바꾼다(다시 그리면 상태가 날아간다)
    if (a.id === 'astrophoto' && !skyFailed) host.querySelector('#slot-sky').replaceWith(skyBox());
    host.querySelector('#slot-map').replaceWith(mapBox());
    host.querySelector('#slot-cam')?.replaceWith(camBox());
    // 해수욕장 예보: 한 번 받은 내용은 기억해서 다시 그릴 때 바로 넣는다(늦게 끼어들어 화면이 밀리지 않게)
    if (['diving', 'scuba', 'surf', 'fishing'].includes(a.id)) { const sl = host.querySelector('#slot-beach'); if (beachHtml != null) { if (sl && beachHtml) sl.innerHTML = beachHtml; } else beachPanel(p).then(h => { beachHtml = h || ''; const s2 = host.querySelector('#slot-beach'); if (s2 && h) s2.innerHTML = h; }); }
    // 다시 그린 뒤 스크롤 위치를 그대로(같은 틀에서 그 자리 유지)
    { const dlEl = host.querySelector('.dl'); if (dlEl) { dlEl.addEventListener('scroll', () => dlMore(dlEl), { passive: true }); requestAnimationFrame(() => dlMore(dlEl)); } }
    // PC 쉽게 보기: 왼쪽은 판정·날짜(언제), 오른쪽은 규정 → 할 일·지금 느낌 → 챙길 것·처음이라면·낱말 풀이(어떤지·무엇을)
    if (easy && matchMedia('(min-width: 1100px)').matches) {
      const ez = host.querySelector('.dl .panel.easy'), dr = host.querySelector('.dr');
      if (ez && dr) { const side = document.createElement('section'); side.className = 'panel easy easy-side'; ez.querySelectorAll('.ez-two, .ez-words').forEach(n => side.appendChild(n)); const rl = dr.querySelector('.rules'); rl ? rl.after(ez) : dr.prepend(ez); if (side.children.length) ez.after(side); }   // 할 일·지금 느낌도 오른쪽으로: 왼쪽은 판정·날짜만
    }
    { const hr = host.querySelector('.hrow'), hs = hr?.querySelector('.hc.sel'); if (hs) hr.scrollLeft = hs.offsetLeft - hr.offsetLeft - (hr.clientWidth - hs.offsetWidth) / 2; }   // 12-23 고른 시간이 늘 보이게
    if (rendered2 && !opt.noKeep) {
      const dl = host.querySelector('.days'); if (dl) dl.scrollLeft = daysLeft;
      const fix = () => {
        const el = anchor ? host.querySelector(anchor) : null, col = host.querySelector('.dl');
        if (col) { col.scrollTop = colTop; dlMore(col); }
        if (ancCol && el && col) { window.scrollTo(0, keepY); col.scrollTop += el.getBoundingClientRect().top - ancVis; dlMore(col); return; }
        if (el && ancTop != null) window.scrollTo(0, docTop(el) - ancTop); else window.scrollTo(0, keepY);
      };
      fix(); requestAnimationFrame(fix);
    }
    rendered2 = true;
    updateOverlays(h);
    wireA7();
  };


  /* 7안 연결: 바로가기 띠(누르면 그 구간, 지금 구간에 불) · 한눈에 칸 · 쉽게/자세히 · PC 날짜 상자 · QR · 비교 · 알림 · 카메라 · 더 읽기 */
  function goSec(id, instant = false) {
    const el = host.querySelector(`#${CSS.escape(id)}`); if (!el) return;
    const off = (document.querySelector('header.bar')?.offsetHeight || 56) + (host.querySelector('.jump')?.offsetHeight || 48) + 6;
    window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - off), behavior: instant ? 'auto' : 'smooth' });
  }
  async function openAR(fromTap = false) {
    wantAR = true; goSec('arcam', !fromTap);
    const msg = host.querySelector('[data-armsg]');
    if (!skyCtl) { if (skyEl && !skyEl.__forced) { skyEl.__forced = 1; skyEl.dispatchEvent(new Event('a7:mount')); } return; }
    try { if (skyCtl.mode !== 'ar') await skyCtl.startAR(); skyEl?.querySelectorAll('[data-mode]').forEach(x => x.classList.toggle('on', x.dataset.mode === 'ar')); wantAR = false; if (msg) msg.hidden = true; requestAnimationFrame(() => skyEl?.scrollIntoView({ block: 'center' })); }
    catch (e) { wantAR = false; if (msg) { msg.hidden = false; msg.textContent = `${e?.message || '카메라를 열 수 없습니다.'} 휴대폰에서 방향 센서와 카메라를 허락하면 열립니다. 지금은 아래 하늘 보기(올려다보기)로 보여 드립니다.`; } }
  }
  let spyOn = null;
  function wireA7() {
    const pg = host.querySelector('.a7d'); if (!pg) return;
    document.querySelectorAll('body > .a7dbar').forEach(x => x.remove());
    { const bar = pg.querySelector('.a7dbar'); if (bar) { document.body.appendChild(bar); bar.querySelectorAll('[data-go]').forEach(x => x.onclick = e => { e.preventDefault(); goSec(x.dataset.go); }); bar.querySelectorAll('[data-dcmp]').forEach(b => b.onclick = () => addCompare({ p, act: a })); bar.querySelectorAll('[data-dbell]').forEach(b => b.onclick = () => pg.querySelector('[data-want]')?.click()); bar.querySelectorAll('[data-ar]').forEach(b => b.onclick = () => openAR(true)); } }   /* 아래 바는 body 바로 아래(본문 이동 효과 안에서는 화면에 붙지 않음) */
    wirePhotos(pg, media); a7Slides(pg, media);
    const links = [...pg.querySelectorAll('.jump a[data-go]')], ids = links.map(x => x.dataset.go);
    pg.querySelectorAll('[data-go]').forEach(x => x.onclick = e => { e.preventDefault(); goSec(x.dataset.go); });
    const spy = () => {
      if (!pg.isConnected) { removeEventListener('scroll', spy); document.querySelectorAll('body > .a7dbar').forEach(x => x.remove()); return; }
      const line = (document.querySelector('header.bar')?.offsetHeight || 56) + (pg.querySelector('.jump')?.offsetHeight || 48) + 24;
      let cur = ids[0]; ids.forEach(id => { const el = host.querySelector(`#${CSS.escape(id)}`); if (el && el.getBoundingClientRect().top <= line) cur = id; });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = ids[ids.length - 1];
      if (cur === spyOn) return; spyOn = cur;
      links.forEach(x => x.classList.toggle('on', x.dataset.go === cur));
      const on = pg.querySelector('.jump a.on'), inn = pg.querySelector('.jump .in');
      if (on && inn && inn.scrollWidth > inn.clientWidth + 2) { const l = on.offsetLeft - 40; if (l < inn.scrollLeft || on.offsetLeft + on.offsetWidth > inn.scrollLeft + inn.clientWidth) inn.scrollTo({ left: Math.max(0, l), behavior: 'smooth' }); }
    };
    spyOn = null; removeEventListener('scroll', root.__spy || (() => {})); root.__spy = spy; addEventListener('scroll', spy, { passive: true }); spy();
    pg.querySelectorAll('.gc[data-g]').forEach(c => c.onclick = () => { const open = !c.classList.contains('on'), gi = c.dataset.g;
      pg.querySelectorAll('.gc').forEach(x => { x.classList.toggle('on', open && x === c); x.setAttribute('aria-expanded', open && x === c ? 'true' : 'false'); });
      pg.querySelectorAll('.gd').forEach(d => d.classList.toggle('on', open && d.dataset.gd === gi)); });
    pg.querySelector('[data-fix]')?.addEventListener('click', () => import('./ui/together.js?v=20270101011900').then(m => m.openWrite(pg, { kind: 'tip', board: 'free', icon, place: p.id })).catch(() => { location.hash = '#/together'; }));
    { const eb = pg.querySelector('[data-ezall]'), wy = pg.querySelector('#why'); if (eb && wy) { if (root.__ezAll == null) root.__ezAll = myAct; const set = on => { root.__ezAll = on; wy.classList.toggle('ez-detail', on); eb.setAttribute('aria-expanded', on); eb.textContent = on ? '숫자 접기' : '숫자 모두 펼치기'; }; set(root.__ezAll); eb.onclick = () => set(!root.__ezAll); } }
    const pk = pg.querySelector('#pickd'), pl = pg.querySelector('#picklist');
    if (pk && pl) { const set = on => { pk.setAttribute('aria-expanded', on ? 'true' : 'false'); pl.hidden = !on; if (on) pl.querySelector('.pk.sel')?.focus(); };
      pk.onclick = e => { e.stopPropagation(); set(pk.getAttribute('aria-expanded') !== 'true'); };
      if (!root.__pkDoc) { root.__pkDoc = 1; document.addEventListener('click', e => { const b = host.querySelector('#pickd'); if (b && b.getAttribute('aria-expanded') === 'true' && !e.target.closest?.('.picklist, #pickd')) { b.setAttribute('aria-expanded', 'false'); host.querySelector('#picklist').hidden = true; } }); document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; const b = host.querySelector('#pickd'); if (b?.getAttribute('aria-expanded') === 'true') { b.setAttribute('aria-expanded', 'false'); host.querySelector('#picklist').hidden = true; b.focus(); } }); } }
    a7Qr(pg, p.id, a.id);
    pg.querySelectorAll('[data-dcmp]').forEach(b => b.onclick = () => addCompare({ p, act: a }));
    pg.querySelectorAll('[data-dbell]').forEach(b => b.onclick = () => pg.querySelector('[data-want]')?.click());
    pg.querySelectorAll('[data-ar]').forEach(b => b.onclick = () => openAR(true));
    pg.querySelectorAll('[data-goar]').forEach(b => b.onclick = e => { e.preventDefault(); goSec('arcam'); });
    /* 소개 더 읽기 ↔ 접기: 펼치면 단추가 글 끝으로 가서 '접기' */
    const fixMore = () => pg.querySelectorAll('#intro details.ps-more').forEach(d => { if (d.__a7) return; d.__a7 = 1; const sm = d.querySelector('summary span'); const upd = () => { if (sm) sm.textContent = d.open ? '접기' : '더 읽기'; if (!d.open && d.getBoundingClientRect().top < 60) d.scrollIntoView({ block: 'center' }); }; d.addEventListener('toggle', upd); upd(); });
    fixMore(); setTimeout(fixMore, 900); setTimeout(fixMore, 2500);
    pg.querySelector('details.figs-fold7')?.addEventListener('toggle', e => { FIGS_OPEN = e.currentTarget.open; });
    if (!root.__a7first) { root.__a7first = 1;
      const go = { safety: 'prep', story: 'intro', reviews: 'reviews', reviewsw: 'reviews', dates: 'dates' }[t3go] || (o.t3 === 'prep' ? 'prep' : null);
      if (wantAR) setTimeout(() => openAR(false), 400);
      else if (go) { [350, 1000, 1800].forEach(t => setTimeout(() => goSec(go, true), t)); if (t3go === 'reviewsw') setTimeout(() => host.querySelector('[data-rvw]')?.click(), 500); t3go = null; } }
  }
  // ----- 촬영 설정: 내 바디·렌즈로 노출 시간, 화각에 은하수 중심과 지평선이 같이 들어오는지 -----
  let lensK = 0, tryG = null, editG = false;   // tryG: 촬영 설정 칸에서 넣어 본 장비(저장 전), editG: 바꾸기 칸 열림
  function shootPanel(h) {
    const gear = myGear('astrophoto');
    const body = gear.find(g => g.type === 'camera'), lenses = gear.filter(g => g.type === 'lens'), tracker = gear.find(g => g.type === 'tracker');
    const lens = lenses[Math.min(lensK, lenses.length - 1)];
    const mine = !tryG && !!(body && lens), trying = !!tryG;
    const pitch = trying ? tryG.pitch : +body?.specs?.pitch_um || 5.9, crop = trying ? tryG.crop : +body?.specs?.crop || 1, fl = trying ? tryG.fl : +lens?.specs?.focal || 20, N = trying ? tryG.N : +lens?.specs?.aperture || 1.8;
    const who = mine ? '내 장비' : trying ? '넣어 본 장비' : '예시 장비';
    const npf = (35 * N + 30 * pitch) / fl, r500 = 500 / (fl * crop);
    const sensorW = 36 / crop, sensorH = 24 / crop;
    const fovW = 2 * Math.atan(sensorW / (2 * fl)) * 180 / Math.PI, fovH = 2 * Math.atan(sensorH / (2 * fl)) * 180 / Math.PI;
    const g = gcPos(h.ms, p.lat, p.lon), mo = moonPos(h.ms, p.lat, p.lon), illum = Math.round(100 * (moonIllum(h.ms)));
    const DIR = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'], dn = d => DIR[Math.round(d / 45) % 8];
    const iso = N <= 2 ? '1600~3200' : N <= 2.8 ? '3200~6400' : '6400 이상';
    const moonBright = mo.altitude > 0 && illum > 30;
    let frame_;
    if (g.altitude <= 0) frame_ = `이 시간에는 은하수 중심이 지평선 아래(${dn(g.azimuth)} 쪽)에 있습니다. 은하수 띠의 다른 부분은 보일 수 있습니다.`;
    else if (g.altitude + 3 <= fovH) frame_ = `가로로 찍으면 은하수 중심(높이 ${Math.round(g.altitude)}°)과 지평선이 한 장에 들어옵니다(세로 화각 ${Math.round(fovH)}°).`;
    else if (g.altitude + 3 <= fovW) frame_ = `세로로 세워 찍으면 은하수 중심(높이 ${Math.round(g.altitude)}°)과 지평선이 한 장에 들어옵니다(세로로 세웠을 때 화각 ${Math.round(fovW)}°). 가로로는 들어오지 않습니다.`;
    else frame_ = `은하수 중심이 높아(${Math.round(g.altitude)}°) 이 렌즈로는 지평선과 한 장에 담기지 않습니다. 파노라마로 여러 장을 이어 붙이거나 더 넓은 렌즈를 씁니다.`;
    // 내 장비로 은하수가 되나: 조리개(빛)와 화각(풀프레임 환산 초점 거리)으로 본다
    const eq = Math.round(fl * crop), aL = N <= 2 ? 0 : N <= 2.8 ? 0 : N <= 4 ? 1 : 2, fL = eq <= 24 ? 0 : eq <= 35 ? 1 : 2, gL = Math.max(aL, fL);
    const gearWord = ['충분합니다', '가능합니다(조건부)', '어렵습니다'][gL];
    const gearWhy = [
      N <= 2 ? `F${N}로 매우 밝아 ISO를 낮게 쓸 수 있습니다.` : N <= 2.8 ? `F${N}이면 은하수에 충분한 밝기입니다.` : N <= 4 ? `F${N}은 어두운 편이라 ISO 6400 이상이 필요하고 노이즈가 늘어납니다. 같은 구도로 여러 장 찍어 합치면 나아집니다.` : `F${N}은 너무 어둡습니다. F2.8보다 밝은 렌즈를 권합니다.`,
      eq <= 24 ? `풀프레임 환산 ${eq}mm라 은하수와 지평선을 넓게 담습니다.` : eq <= 35 ? `풀프레임 환산 ${eq}mm라 화면이 좁습니다. 세로로 찍거나 여러 장 이어 붙이면 됩니다.` : `풀프레임 환산 ${eq}mm는 너무 좁아 은하수 일부만 담깁니다. 24mm보다 넓은 렌즈를 권합니다.`,
      crop >= 1.5 ? '크롭 센서는 풀프레임보다 노이즈가 많아 밝은 렌즈일수록 유리합니다.' : '',
      N > 2 ? `F1.8 렌즈보다 빛이 약 ${Math.round((N / 1.8) ** 2)}분의 1입니다. 같은 설정으로 ${Math.round((N / 1.8) ** 2)}장쯤 찍어 겹치면(스태킹) 노이즈가 F1.8 한 장과 비슷해집니다.` : ''].filter(Boolean).join(' ');
    const tlI = Math.ceil(npf) + 2;
    const CROPS = [[1, '풀프레임'], [1.5, 'APS-C(니콘·소니·후지)'], [1.6, 'APS-C(캐논)'], [2, '마이크로포서드'], [2.7, '1인치']];
    const mp0 = trying ? tryG.mp : +body?.specs?.mp || Math.round(((36 / crop) / (pitch / 1000)) ** 2 / 1.5 / 1e6) || 24;
    const editor = `<form class="gear-try" data-gtry ${editG ? '' : 'hidden'}>
        <label>센서 <select name="crop">${CROPS.map(([c, n]) => `<option value="${c}" ${c === crop ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <label>화소 수 <span><input name="mp" type="number" min="8" max="120" step="1" value="${mp0}"> MP</span></label>
        <label>초점 거리 <span><input name="fl" type="number" min="8" max="600" step="any" value="${fl}"> mm</span></label>
        <label>최대 조리개 <span>F <input name="N" type="number" min="0.95" max="22" step="any" value="${N}"></span></label>
        <div class="gt-acts"><button type="submit" class="btn">이 장비로 보기</button><button type="button" class="btn ghost" data-gsave>내 장비로 저장</button>${trying ? '<button type="button" class="btn ghost" data-greset>처음 값으로</button>' : ''}</div>
        <small class="hint">판정·노출·ISO·화각이 바로 바뀝니다. 저장하면 다른 장소에서도 이 장비로 봅니다(이 기기에만 저장).</small>
      </form>`;
    return `<div class="panel-h"><h2>촬영 설정</h2><small>${who} 기준 · ${hhmm(h.ms, data.offset)}</small></div>
      <div class="gear-verdict" data-lv="${gL}">${icon(['check-circle', 'warning-circle', 'x-circle'][gL])}<div><b>${who}로 은하수 촬영: ${gearWord}</b><p>${esc(gearWhy)}</p></div></div>
      <div class="shoot">
        <div class="kit">${mine ? `<b>${esc(body.name)}</b>${lenses.length > 1 ? `<span class="chips-row wrap">${lenses.map((l, k) => `<button class="chipbtn ${l === lens ? 'on' : ''}" data-lens="${k}">${esc(l.name)}</button>`).join('')}</span>` : `<span>${esc(lens.name)}</span>`}`
          : `<span>${esc(CROPS.find(c => c[0] === crop)?.[1] || `크롭 ${crop}`)} · ${fl}mm F${N} ${trying ? '(넣어 본 값, 저장 전)' : '예시입니다'}.</span>`}<button type="button" class="linkish gt-open" data-gedit>${icon('sliders-horizontal')}${editG ? '닫기' : mine ? '다른 장비로 보기' : '내 장비로 바꾸기'}</button></div>
        ${editor}
        <dl class="tool-out">
          <div><dt>최대 노출(별이 점으로)</dt><dd>${Math.round(npf * 10) / 10}초</dd><small>NPF 규칙 · 느슨하게 보면 ${Math.round(r500 * 10) / 10}초(500 규칙)</small></div>
          <div><dt>조리개</dt><dd>F${N}</dd><small>최대 개방. 주변부 별이 늘어지면 한 단계 조입니다</small></div>
          <div><dt>시작 ISO</dt><dd>${iso}</dd><small>${moonBright ? `달이 떠 있고 밝기 ${illum}%라 한 단계 낮춰도 됩니다` : '어두운 하늘 기준'}. 사진을 보고 조정합니다</small></div>
          <div><dt>화각</dt><dd>${Math.round(fovW)}° × ${Math.round(fovH)}°</dd><small>초점 거리 ${fl}mm${crop !== 1 ? ` · 크롭 ${crop}` : ''}</small></div>
        </dl>
        <ul class="shoot-notes">
          <li>${icon('compass')}<span><b>은하수 중심</b> ${g.altitude > 0 ? `${dn(g.azimuth)} 쪽 ${Math.round(g.azimuth)}°, 높이 ${Math.round(g.altitude)}°` : '지평선 아래'}. ${frame_}</span></li>
          <li>${icon('moon')}<span><b>달</b> ${mo.altitude > 0 ? `${dn(mo.azimuth)} 쪽에 떠 있습니다(밝기 ${illum}%). 달을 등지는 구도가 유리합니다.` : '지평선 아래입니다.'}</span></li>
          <li>${icon('crosshair')}<span><b>초점</b> 라이브뷰를 최대로 확대해 밝은 별 하나가 가장 작은 점이 되게 맞춥니다. 무한대 표시 끝은 대개 정확하지 않습니다.</span></li>
          <li>${icon('timer')}<span><b>흔들림</b> 2초 타이머나 원격 셔터를 씁니다. 렌즈 손떨림 보정은 삼각대에서 끕니다.</span></li>
          ${tracker ? `<li>${icon('arrows-clockwise')}<span><b>${esc(tracker.name)}</b> 추적하면 하늘은 수십 초~수 분 노출할 수 있습니다. 땅은 추적을 끄고 따로 찍어 합칩니다.</span></li>` : ''}
        </ul>
        <details class="tl-calc"><summary>${icon('film-strip')}<b>타임랩스 계산</b><small>몇 장, 몇 분, 몇 GB</small></summary>
          <div class="tl-in">
            <label>영상 길이 <input type="number" min="1" max="120" value="10" data-tl="sec"> 초</label>
            <label>초당 장면 <select data-tl="fps"><option>24</option><option>30</option></select></label>
            <label>한 장 간격 <input type="number" min="1" max="120" value="${tlI}" data-tl="int"> 초</label>
            <label>한 장 용량 <input type="number" min="1" max="200" value="30" data-tl="mb"> MB</label>
          </div>
          <p class="tl-out" data-tl-out></p>
          <small class="hint">간격은 노출 시간(${Math.round(npf * 10) / 10}초)에 저장 시간 1~2초를 더한 값으로 시작합니다. RAW 한 장 용량은 카메라마다 다릅니다(대개 20~60MB). 추운 밤에는 배터리가 빨리 닳으니 촬영 시간이 길면 여분 배터리나 USB 전원을 준비하십시오.</small>
        </details>
      </div>`;
  }
  function wireShoot() {
    const tl = host.querySelector('.tl-calc');
    if (tl) { const g = k => +tl.querySelector(`[data-tl="${k}"]`).value || 0, out = tl.querySelector('[data-tl-out]');
      const calc = () => { const n = Math.ceil(g('sec') * g('fps')), min = n * g('int') / 60, gb = n * g('mb') / 1024;
        out.innerHTML = `<b>${n}장</b> · 촬영 <b>${min >= 60 ? `${Math.floor(min / 60)}시간 ${Math.round(min % 60)}분` : `${Math.round(min)}분`}</b> · 메모리 <b>${gb.toFixed(1)}GB</b> 이상`; };
      tl.querySelectorAll('[data-tl]').forEach(el => el.oninput = calc); calc(); }
    const redrawShoot = () => { const el = host.querySelector('#shoot'); if (el) { el.innerHTML = shootPanel(curHour || days[di].hours[hi]); wireShoot(); } };
    host.querySelector('[data-gedit]')?.addEventListener('click', () => { editG = !editG; redrawShoot(); });
    const gf = host.querySelector('[data-gtry]');
    if (gf) {
      const read = () => { const crop = +gf.crop.value || 1, mp = Math.max(8, +gf.mp.value || 24), fl = Math.max(8, +gf.fl.value || 20), N = Math.max(0.95, +gf.N.value || 1.8);
        return { crop, mp, fl, N, pitch: Math.round((36 / crop) / Math.sqrt(mp * 1e6 * 1.5) * 1e4) / 10 }; };   // 화소 크기(㎛) = 센서 가로(mm) ÷ 가로 화소 수
      gf.onsubmit = e => { e.preventDefault(); tryG = read(); redrawShoot(); };
      gf.querySelector('[data-greset]')?.addEventListener('click', () => { tryG = null; redrawShoot(); });
      gf.querySelector('[data-gsave]').onclick = () => {
        const t = read(), cn = { 1: '풀프레임', 1.5: 'APS-C', 1.6: 'APS-C', 2: '마이크로포서드', 2.7: '1인치' }[t.crop] || `크롭 ${t.crop}`;
        const l = myGear('astrophoto').filter(g => !(g.auto && (g.type === 'camera' || g.type === 'lens')));   // 여기서 저장한 것끼리는 덮어쓴다
        l.unshift({ type: 'camera', name: `카메라(${cn} ${t.mp}MP)`, specs: { pitch_um: t.pitch, crop: t.crop, mp: t.mp }, auto: 1 }, { type: 'lens', name: `렌즈 ${t.fl}mm F${t.N}`, specs: { focal: t.fl, aperture: t.N }, auto: 1 });
        saveGear('astrophoto', l); tryG = null; editG = false; lensK = 0; redrawShoot();
      };
    }
    host.querySelectorAll('[data-lens]').forEach(b => b.onclick = () => { lensK = +b.dataset.lens; const el = host.querySelector('#shoot'); if (el) { el.innerHTML = shootPanel(curHour || days[di].hours[hi]); wireShoot(); } });
  }

  // 지도·3D 하늘은 그 칸이 화면에 보일 때 만든다(12-15: 장소 페이지 첫 화면은 소개 탭이라, 안 보이는 지도 라이브러리·three.js 를 미리 받지 않게)
  /* 6차 perf: 현장 칸의 3D(하늘·현장 지도)는 처음엔 정지 그림 + 켜기 단추, 누르면 만든다. 켠 뒤 화면에서 멀리(위아래 화면 2장 밖) 벗어나면 정리하고 정지 그림으로 */
  // 12-22 피클 11: 체험·명소·실내 장소에 등산객 그림이 뜨던 것 → 장소 자기 사진(이용자 사진 제외 첫 장)이 있으면 그것, 없으면 종목 그림
  const posterImg = () => { const own = (media?.photos || []).find(x => !x.user && x.url); return own ? own.url : `img/covers/${COVER_OF(a.id)}-wide.jpg?v=${BUILD}`; };
  const fxPoster = (img, label) => `<button type="button" class="fx-poster" data-fx-on><img src="${img}" alt="" loading="lazy" decoding="async"><span class="fx-on">${icon('play-circle')}<b>${label}</b><small>누르면 움직이는 3D로 봅니다.</small></span></button>`;
  const whenFar = (el, go) => { if (!('IntersectionObserver' in window)) return null; let seen = false; const io = new IntersectionObserver(es => { const on = es[0].isIntersecting; if (on) seen = true; else if (seen) { io.disconnect(); go(); } }, { rootMargin: '200% 0px' }); io.observe(el); return io; };
  // 현장 영상은 한 번 만들어 두고 다시 그리지 않는다(재생이 끊기지 않게)
  let camEl;
  function camBox() { if (camEl) return camEl; const d = document.createElement('div'); d.innerHTML = camPanel(cams); camEl = d.firstElementChild || d; wireCam(d, cams); return camEl; }

  // ----- 3D 하늘: 올려다보기 / 하늘 전체 / 카메라(AR). 도구는 하늘 안에 얹어 크게 보기에도 따라간다 -----
  let skyEl, skyCtl, skyFailed = false;
  function skyBox() {
    if (skyEl) return skyEl;
    skyEl = document.createElement('section');
    skyEl.className = 'panel';
    skyEl.innerHTML = `<div class="panel-h"><h2>하늘 보기</h2><small>끌어서 둘러보기, 두 손가락으로 확대</small></div>
      <div class="skywrap">
        <div class="sky3d">${fxPoster('vendor/sky/starmap_4k.jpg', '하늘 보기 켜기')}</div>
        <div class="map-ui top"><span class="seg" role="group" aria-label="하늘 보기 방식">
          <button data-mode="look" class="on">올려다보기</button><button data-mode="dome">하늘 전체</button><button data-mode="ar">${icon('camera')}카메라</button>
        </span></div>
        <div class="map-ui bottom right"><span class="btns">
          <button class="fab" data-look="gc" title="은하수 중심 쪽 보기">${icon('star-four')}</button><button class="fab" data-look="moon" title="달 쪽 보기">${icon('moon')}</button><button class="fab" data-big title="크게 보기">${icon('arrows-out')}</button>
        </span></div>
      </div>
      <p class="note">선택한 시간의 하늘입니다. 지평선 아래 흙빛 부분은 땅에 가려 보이지 않는 하늘입니다. 카메라 보기는 휴대폰에서 방향 센서와 카메라 허락이 필요하며, 나침반 오차로 몇 도 어긋날 수 있습니다. 별 배경: NASA/GSFC Scientific Visualization Studio, Gaia DR2: ESA/Gaia/DPAC.</p>`;
    const wrap = skyEl.querySelector('.skywrap'), box = skyEl.querySelector('.sky3d');
    let skyGo = false;
    const skyPoster = () => { box.innerHTML = fxPoster('vendor/sky/starmap_4k.jpg', '하늘 보기 켜기'); box.querySelector('[data-fx-on]').onclick = mountIt; };
    const mountIt = () => { if (skyGo) return; skyGo = true; box.innerHTML = '<div class="skel" style="padding:16px"><span></span></div>'; import('./ui/sky3d.js?v=20270101011900').then(m => m.mountSky(box, { lat: p.lat, lon: p.lon, ms: curMs }))
      .then(c => { box.querySelector('.skel')?.remove(); skyCtl = c; c.setTime(curMs); if (wantAR) openAR(false);
        whenFar(box, () => { if (skyCtl !== c || c.mode === 'ar' || wantAR) return; c.dispose(); skyCtl = null; skyGo = false; skyPoster(); }); })
      .catch(() => { skyFailed = true; skyEl?.remove(); skyEl = null; render(); }); };
    box.querySelector('[data-fx-on]').onclick = mountIt; skyEl.addEventListener('a7:mount', mountIt);   /* 7안: 카메라 바로 열기(QR·아래 바)는 보이기 전에도 만든다 */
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
    const astro = a.id === 'astrophoto', seaMap = ['diving', 'scuba', 'surf', 'fishing'].includes(a.id) && data.sea;
    const focus = astro
      ? `<button class="chipbtn" data-focus="gc"><i style="background:${C.gc}"></i>은하수 중심</button><button class="chipbtn" data-focus="moon"><i style="background:${C.moon()}"></i>달</button>`
      : `<button class="chipbtn" data-focus="wind"><i style="background:${C.wind()}"></i>바람</button>${seaMap ? `<button class="chipbtn" data-focus="wave"><i style="background:${C.wave}"></i>파도</button><button class="chipbtn" data-focus="cur"><i style="background:${C.cur}"></i>해류</button>` : ''}`;
    const explain = astro
      ? '하늘을 땅에 펼친 그림입니다. <b>가운데가 머리 위, 점선 원이 지평선</b>이고 방향은 지도와 같습니다. 노란 길이 오늘 밤 은하수 중심, 흰 길이 달이 지나가는 길이며 움직이는 점이 시간 흐름입니다. 은하수 중심이 지나가는 쪽 지평선에 산이나 도시 불빛(야간 불빛 단추)이 없고, 달은 반대편이거나 지평선 아래일 때가 좋습니다.'
      : !seaMap ? '바람 선은 바깥에서 지점 쪽으로 들어옵니다. 움직이는 점이 바람이 부는 방향이고, 빠를수록 셉니다. 선이나 이름을 누르면 숫자가 뜹니다.'
      : '움직이는 점이 흐르는 방향입니다(빠를수록 셈). 바람·파도 선은 바깥에서 지점 쪽으로 들어옵니다. 선이 시작되는 쪽에서 불어오고 밀려온다는 뜻입니다. 해류 점선은 지점에서 물이 흘러가는 쪽입니다. 포인트가 그 방향으로 열려 있으면 영향이 크고, 섬이나 곶 뒤라면 줄어듭니다.';
    mapEl.innerHTML = `<div class="panel-h"><h2>현장 지도</h2><small>${astro ? '선을 누르면 설명이 뜹니다' : '선·이름을 누르면 숫자가 뜹니다'}</small></div>
      <div class="mapbox">
        <div class="map small">${fxPoster(posterImg(), '현장 지도 켜기')}</div>
        <div class="map-ui top"><span class="chips-row">${focus}${astro ? `<button class="chipbtn" data-ov="lights">${icon('lightbulb')}야간 불빛</button>` : ''}<button class="chipbtn" data-ov="clouds">${icon('cloud')}구름</button></span></div>
        <div class="map-ui bottom">
          <span class="baseslot"></span>
          <span class="btns"><button class="fab" data-terrain aria-pressed="false" title="3D 지형">${icon('mountains')}<span>3D</span></button><button class="fab" data-big title="크게 보기">${icon('arrows-out')}</button></span>
        </div>
      </div>
      ${astro ? '<p class="sky-sum" id="skysum"></p>' : ''}
      <p class="note">${explain}</p>`;
    const mapDiv = mapEl.querySelector('.map'), box = mapEl.querySelector('.mapbox');
    const mapOn = () => { mapDiv.innerHTML = '<p class="mb-wait">지도를 불러오는 중이에요…</p>'; mountMap(mapDiv, { center: { lat: p.lat, lon: p.lon }, zoom: 10, dark: isDark(), pickable: false, places: [{ ...p, name: p.name }], pixelRatio: Math.min(devicePixelRatio || 1, 1.5) }).then(c => {
      mapDiv.querySelector(".mb-wait")?.remove();
      mapCtl = c; updateOverlays(curHour);
      whenFar(mapDiv, () => { if (mapCtl !== c) return; try { c.map.remove(); } catch { /* */ } mapCtl = null; mkMoon = mkGc = null; box.querySelector('.baseslot').innerHTML = ''; const t = box.querySelector('[data-terrain]'); t.setAttribute('aria-pressed', false); t.classList.remove('on'); box.querySelectorAll('[data-ov]').forEach(x => x.classList.remove('on')); mapDiv.innerHTML = fxPoster(posterImg(), '현장 지도 켜기'); mapDiv.querySelector('[data-fx-on]').onclick = mapOn; });
      // 내 위치: 사진 말풍선 핀(종목 사진 + 이름)
      const pin = document.createElement('div'); pin.className = 'photo-pin';
      pin.innerHTML = `<span class="pp-card"><span class="pp-img" style="background-image:url(img/covers/${COVER_OF(a.id)}.jpg?v=${BUILD})"></span><b>${esc((nm => nm.length > 14 ? nm.slice(0, 14) + '…' : nm)((window.__tr || (x => x))(p.name)))}</b></span><i class="pp-tip"></i>`;
      new window.maplibregl.Marker({ element: pin, anchor: 'bottom', offset: [0, -7] }).setLngLat([p.lon, p.lat]).addTo(c.map);
      // 바다 장소는 위성 바탕으로 연다(산호초·섬이 보여 '온통 파랑'이 아니게)
      box.querySelector('.baseslot').appendChild(baseSwitch(c));
      box.querySelectorAll('[data-ov]').forEach(b => b.onclick = async () => {
        const on = !b.classList.contains('on');
        box.querySelectorAll('[data-ov]').forEach(x => x.classList.toggle('on', on && x === b));
        c.setOverlay(on ? b.dataset.ov : '');
        if (on && b.dataset.ov === 'clouds') { c.setCloudTime(await latestCloudTime()); c.loadStorms(); }
      });
      box.querySelector('[data-terrain]').onclick = e => { const on = c.toggleTerrain(); e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.classList.toggle('on', on); };
      // 현장 지도는 모든 종목 처음부터 3D(지형)로
      c.ready?.then(() => { if (Math.abs(p.lat) > 70) return;   // 극지방은 지도 끝(85°)에서 3D 지형이 한 점으로 쏠려 부채꼴 줄무늬가 생긴다: 기본 3D 끔
        const on = c.toggleTerrain(true), t = box.querySelector('[data-terrain]'); t.setAttribute('aria-pressed', on); t.classList.toggle('on', on); });
      box.querySelectorAll('[data-focus]').forEach(b => b.onclick = () => (astro ? c.focusSky(b.dataset.focus) : c.focusDirection(b.dataset.focus)));
    }).catch(err => { mapDiv.innerHTML = `<p class="err" style="padding:16px">${esc(err.message)}</p>`; }); };
    mapDiv.querySelector('[data-fx-on]').onclick = mapOn;
    box.querySelector('[data-big]').onclick = () => openViewer({ title: `${p.name} 지도`, node: box, onResize: () => mapCtl?.resize() });
    return mapEl;
  }

  let curMs = days[0].hours[0].ms, curHour = null, mkMoon = null, mkGc = null;
  // 달·은하수 중심의 지금 자리에 그림 표식(하늘 원 위). 지평선 아래면 숨긴다.
  function skyMarks(g, m) {
    if (!mapCtl?.map || !window.maplibregl) return;
    const put = (mk, az, alt) => { const ll = mapCtl.skyLngLat(az, alt); if (ll) { mk.setLngLat(ll).addTo(mapCtl.map); } else mk.remove(); };
    const mkEl = (cls, src, title) => { const el = document.createElement('div'); el.className = `sky-mark ${cls}`; el.title = title; if (src) el.style.backgroundImage = `url(${src})`; return el; };
    const ph = window.Astronomy?.MoonPhase(new Date(curMs)) ?? 180;
    if (!mkMoon) mkMoon = new window.maplibregl.Marker({ element: mkEl('moon', moonIcon(ph), '달') });
    else mkMoon.getElement().style.backgroundImage = `url(${moonIcon(ph)})`;
    if (!mkGc) { mkGc = new window.maplibregl.Marker({ element: mkEl('gc', null, '은하수 중심') }); gcIcon().then(u => { if (u) mkGc.getElement().style.backgroundImage = `url(${u})`; }); }
    setTimeout(() => { put(mkMoon, m.azimuth, m.altitude); put(mkGc, g.azimuth, g.altitude); }, 0);
  }
  const DIR8 = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
  const dn = d => (d == null ? '-' : DIR8[Math.round(d / 45) % 8]);
  function updateOverlays(h) {
    curHour = h; curMs = h.ms;
    const sh = host.querySelector('#shoot'); if (sh) { sh.innerHTML = shootPanel(h); wireShoot(); }
    skyCtl?.setTime(h.ms);
    if (!mapCtl) return;
    const v = data.v, i = h.i;
    if (a.id === 'astrophoto') {
      // 하늘 원: 오늘 밤(18시~6시) 은하수 중심과 달이 지나가는 길. 가운데가 머리 위, 바깥 원이 지평선.
      const g = gcPos(h.ms, p.lat, p.lon), m = moonPos(h.ms, p.lat, p.lon), mi = Math.round(moonIllum(h.ms) * 100);
      const Lh = local(h.ms, data.offset).h, start = h.ms - ((Lh - 18 + 24) % 24) * 3600e3;
      const pts = f => Array.from({ length: 25 }, (_, k) => { const ms = start + k * 1800e3, q = f(ms); return { ms, az: q.azimuth, alt: q.altitude, h: k % 2 === 0 ? local(ms, data.offset).h : null }; });
      const gp = pts(ms => gcPos(ms, p.lat, p.lon)), mp = pts(ms => moonPos(ms, p.lat, p.lon));
      const span = list => { const up = list.filter(q => q.alt > 0); return up.length ? `${up[0].h ?? local(up[0].ms, data.offset).h}시~${local(up[up.length - 1].ms, data.offset).h}시` : null; };
      const gTop = gp.reduce((x, y) => (y.alt > x.alt ? y : x));
      const HH = `${String(Lh).padStart(2, '0')}시`;
      mapCtl.setDirections(p, []);
      const ss = root.querySelector('#skysum');
      if (ss) ss.innerHTML = `<span><i style="background:${C.gc}"></i><b>은하수 중심</b> ${span(gp) ? `${span(gp)} · 가장 높을 때 ${dn(gTop.az)}쪽 ${Math.round(gTop.alt)}°` : '오늘 밤 안 뜸'}</span><span><i style="background:${C.moon()}"></i><b>달</b> ${span(mp) ? `${span(mp)} 떠 있음` : '오늘 밤 안 뜸'} · 밝기 ${mi}%</span>`;
      skyMarks(g, m);
      mapCtl.setSkyPaths(p, [
        { key: 'gc', label: '은하수 중심', color: C.gc, pts: gp,
          now: { az: g.azimuth, alt: g.altitude, text: `${HH} · 고도 ${Math.round(g.altitude)}°` },
          info: g.altitude > 0 ? `${HH}에 ${dn(g.azimuth)}쪽 ${Math.round(g.altitude)}° 높이. 오늘 밤 떠 있는 때: ${span(gp) || '-'}. 이 방향 지평선에 산·도시 불빛이 없어야 잘 찍힙니다.`
            : gTop.alt > 0 ? `${HH}에는 지평선 아래. 오늘 밤 ${span(gp)} 사이 ${dn(gTop.az)}쪽에 가장 높이(${Math.round(gTop.alt)}°) 뜹니다.` : '오늘 밤(18~6시)에는 지평선 위로 뜨지 않습니다. 겨울이면 은하수 중심 대신 백조자리·카시오페이아 쪽 띠를 찍습니다.' },
        { key: 'moon', label: `달 (밝기 ${mi}%)`, color: C.moon(), pts: mp,
          now: { az: m.azimuth, alt: m.altitude, text: `달 ${Math.round(m.altitude)}°` },
          info: m.altitude > 0 ? `${HH}에 ${dn(m.azimuth)}쪽 ${Math.round(m.altitude)}° 높이, 밝기 ${mi}%. 달이 높고 밝을수록 하늘이 밝아져 은하수가 묻힙니다. 은하수 반대편이거나 지평선 아래일 때가 좋습니다.`
            : `${HH}에는 지평선 아래(밝기 ${mi}%). ${span(mp) ? `오늘 밤 ${span(mp)}에 떠 있습니다.` : '오늘 밤 내내 지평선 아래라 하늘이 어둡습니다.'}` },
      ]);
    } else {
      const seaAct = ['diving', 'scuba', 'surf', 'fishing'].includes(a.id) && data.sea;
      mapCtl.setDirections(p, [
        { key: 'wind', az: v.windDir[i], label: '바람', color: C.wind(), km: 14, inbound: true, width: 4, speed: (v.wind[i] ?? 3) / 6,
          info: `${dn(v.windDir[i])}쪽에서 불어옴, ${v.wind[i]?.toFixed(1)}m/s (돌풍 ${v.gust[i]?.toFixed(1)})` },
        ...(seaAct ? [{ key: 'wave', az: v.waveDir?.[i], label: '파도', color: C.wave, km: 10, inbound: true, width: 4, speed: (v.wave?.[i] ?? 0.5) / 1.2,
          info: `${dn(v.waveDir?.[i])}쪽에서 밀려옴, 높이 ${v.wave?.[i]?.toFixed(1)}m, 주기 ${Math.round(v.wavePeriod?.[i] ?? 0)}초` },
        { key: 'cur', az: v.currentDir?.[i], label: '해류', color: C.cur, km: 7, dash: true, speed: (v.current?.[i] ?? 0.2) / 0.3,
          info: `${dn(v.currentDir?.[i])}쪽으로 흐름, ${v.current?.[i]?.toFixed(2)}m/s (모델 값)` }] : []),
      ]);
    }
  }
  render();
}

// ---- 조건 화면에서 옮겨 온 패널(해 시간·내 장비 기준) ----
// 받침(을/를): 마지막 글자에 받침이 있으면 '을'
const josa = w => { const c = (w.replace(/\(.*\)$/, '').trim().slice(-1) || '가').charCodeAt(0) - 0xac00; return c >= 0 && c <= 11171 && c % 28 ? '을' : '를'; };
// 해 시간: 낮 활동은 일출·일몰과 박명(어스름)이 언제인지가 계획의 기준이다
const sunPanel = (day, data, pl) => {
  const L = local(day.hours[0].ms, data.offset), start = Date.UTC(L.y, L.m - 1, L.d) - data.offset * 1000;
  let t; try { t = sunTimes(start, pl.lat, pl.lon); } catch { return ''; }
  const f = ms => (ms ? hhmm(ms, data.offset) : '-'), len = t.sunrise && t.sunset ? (t.sunset - t.sunrise) / 3600e3 : null;
  const head = `<figcaption><span>해 시간</span><small class="cap-sub">${dayLabel(L)}</small></figcaption>`;
  if (!len || !t.civilDawn || !t.civilDusk) return `<figure class="fig panel">${head}<dl class="facts">
    <div><dt>밝아짐(시민 박명)</dt><dd>${f(t.civilDawn)}</dd></div><div><dt>일출</dt><dd>${f(t.sunrise)}</dd></div>
    <div><dt>일몰</dt><dd>${f(t.sunset)}</dd></div><div><dt>어두워짐(시민 박명 끝)</dt><dd>${f(t.civilDusk)}</dd></div></dl></figure>`;
  /* 12-23 대표 '꾸밈이 아쉽다': 아이콘 대신 하루 막대 하나(0~24시에서 해가 떠 있는 만큼) */
  const x = ms => Math.max(0, Math.min(100, (ms - start) / 864e3)).toFixed(2), w = (p, q) => (x(q) - x(p)).toFixed(2);
  return `<figure class="fig panel sunp">${head}<div class="sun-b" aria-hidden="true"><i class="tw" style="left:${x(t.civilDawn)}%;width:${w(t.civilDawn, t.civilDusk)}%"></i><i class="dy" style="left:${x(t.sunrise)}%;width:${w(t.sunrise, t.sunset)}%"></i></div>
    <div class="sun-l"><p><span>일출</span><b class="num">${f(t.sunrise)}</b><small><span>밝아짐</span> ${f(t.civilDawn)}</small></p><p><span>낮 길이</span><b><span>${Math.floor(Math.round(len * 60) / 60)}시간 ${Math.round(len * 60) % 60}분</span></b></p><p><span>일몰</span><b class="num">${f(t.sunset)}</b><small><span>어두워짐</span> ${f(t.civilDusk)}</small></p></div></figure>`;
};
// 내 장비 기준: 등록한 장비 사양과 지금 값을 나란히. 없으면 넣는 곳을 알려 준다.
const gearPanel = (a, data, day, h) => {
  const v = data.v, i = h.i, f1 = x => (x == null ? '-' : (Math.round(x * 10) / 10));
  const maxOf = k => Math.max(...day.hours.map(x => v[k]?.[x.i]).filter(x => x != null));
  const minOf = k => Math.min(...day.hours.map(x => v[k]?.[x.i]).filter(x => x != null));
  const row = (k, val, note, lv) => `<li data-lv="${lv ?? 0}"><b>${k}</b><span>${val}</span>${note ? `<small>${note}</small>` : ''}</li>`;
  let rows = [], need = '';
  if (a.id === 'drone') { const g = spec('drone', 'drone', 'wind_ms'); const w = v.wind120?.[i], mx = maxOf('wind120');
    if (g) { const m = g.value - mx; rows = [row(esc(g.name), `최대 풍속 저항 ${g.value}m/s`), row('지금 120m 바람', `${f1(w)}m/s`, `이날 최대 ${f1(mx)}m/s · 여유 ${f1(m)}m/s`, m < 0 ? 3 : m < 3 ? 2 : 0)]; } else need = '기체'; }
  else if (a.id === 'aviation') { const g = spec('aviation', 'aircraft', 'xwind_kt'); const kt = x => x * 1.944, w = v.wind[i], gu = v.gust?.[i];
    if (g) { rows = [row(esc(g.name), `최대 시연 측풍 ${g.value}kt`), row('지금 바람(전부 측풍일 때)', `${f1(kt(w))}kt`, `돌풍 ${f1(kt(gu))}kt · 활주로 방향과의 각도에 따라 측풍 성분은 이보다 작습니다`, kt(gu ?? w) > g.value ? 3 : kt(w) > g.value * 0.7 ? 2 : 0)]; } else need = '항공기'; }
  else if (a.id === 'camping') { const g = spec('camping', 'bag', 'comfort_c'); const mn = minOf('temp');
    if (g) { const m = mn - g.value; rows = [row(esc(g.name), `컴포트 ${g.value}°C`), row('이 밤 최저 기온', `${f1(mn)}°C`, m < 0 ? `컴포트보다 ${f1(-m)}°C 낮습니다. 보온을 더하십시오` : `컴포트보다 ${f1(m)}°C 여유`, m < -3 ? 3 : m < 0 ? 2 : 0)]; } else need = '침낭'; }
  else if (a.id === 'skydive') { const sz = spec('skydive', 'canopy', 'size_sqft'), wt = spec('skydive', 'canopy', 'exit_lb');
    if (sz && wt) { const wl = wt.value / sz.value; rows = [row(esc(sz.name), `${sz.value} sq ft · 이탈 무게 ${wt.value}lb`), row('날개 하중', `${wl.toFixed(2)}`, `지상 바람 ${f1(v.wind[i])}m/s · 하중이 높을수록 착지 속도가 빠릅니다`, wl > 1.3 ? 2 : 0)]; } else need = '캐노피(크기·이탈 무게)'; }
  else if (['diving', 'scuba', 'surf'].includes(a.id)) { const g = spec(a.id, 'suit', 'thick_mm'); const t = v.sst?.[i];
    if (t == null) return ''; const rec = a.id === 'surf' ? (t >= 24 ? '2mm' : t >= 16 ? '3/2mm' : t >= 13 ? '4/3mm' : t >= 10 ? '5/4mm' : '5/4mm 이상 또는 드라이') : t >= 28 ? '1.5~3mm' : t >= 24 ? '3mm' : t >= 20 ? '5mm' : t >= 16 ? '7mm' : '7mm 이상 또는 드라이';   // 12-26 뮤즈: 서핑 슈트를 다이빙 두께로 말하던 것(engine/sea.js 와 같은 선)
    rows = [row('수온', `${f1(t)}°C`, `흔히 쓰는 두께: ${rec} (사람마다 다릅니다)`), g ? row(esc(g.name), `${g.value}mm`) : ''];
    if (!g) need = '슈트'; }
  else if (a.id === 'astrophoto') { const p_ = spec('astrophoto', 'camera', 'pitch_um'), fl = spec('astrophoto', 'lens', 'focal'), N = spec('astrophoto', 'lens', 'aperture');
    if (p_ && fl && N) { const npf = (35 * N.value + 30 * p_.value) / fl.value; rows = [row(`${esc(p_.name)} + ${esc(fl.name)}`, `최대 노출 ${f1(npf)}초`, `NPF 규칙 · F${N.value}, ${fl.value}mm. 장소 상세의 촬영 설정에서 은하수 위치와 화각까지 봅니다`)]; } else need = '카메라 바디와 렌즈'; }
  else if (a.id === 'paraglide') { const g = spec('paraglide', 'wing', 'glide'); if (g) rows = [row(esc(g.name), `활공비 ${g.value}`, `상층 바람 ${f1(v.wind850?.[i])}m/s에서 맞바람이면 실제로 가는 거리가 줄어듭니다`)]; else need = '글라이더'; }
  else return '';
  if (a.id === 'astrophoto') return '';   // 별 사진은 '촬영 설정' 칸에서 장비를 바로 넣고 바꾼다
  // 장비가 없으면 여기서 바로 넣는다(판정에 쓰는 숫자 칸만). 저장하면 이 칸이 비교로 바뀐다.
  const TYPE = { drone: 'drone', aviation: 'aircraft', camping: 'bag', skydive: 'canopy', diving: 'suit', scuba: 'suit', surf: 'suit', paraglide: 'wing' }[a.id];
  const tt = need && typesOf(a.id).find(t => t.id === TYPE);
  const form = tt ? `<form class="gear-add" data-gadd="${a.id}" data-gtype="${tt.id}">
      ${(tt.presets || []).filter(x => x.specs && Object.keys(x.specs).length).length ? `<div class="chips-row wrap">${tt.presets.filter(x => x.specs && Object.keys(x.specs).length).map((x, k) => `<button type="button" class="chipbtn" data-gpre="${k}">${esc(x.label)}</button>`).join('')}</div>` : ''}
      <label>이름 <input name="gname" maxlength="40" placeholder="${esc(tt.name)}"></label>
      ${tt.specs.filter(([k]) => ['wind_ms', 'xwind_kt', 'comfort_c', 'size_sqft', 'exit_lb', 'thick_mm', 'glide'].includes(k)).map(([k, n, u]) => `<label>${esc(n)} <span><input name="${k}" type="number" step="any" required> ${esc(u)}</span></label>`).join('')}
      <button type="submit" class="btn">내 장비에 넣기</button>
      <small class="hint">이 기기에만 저장합니다. 다른 사양은 <a href="#/activity/${a.id}/gear">내 장비</a>에서 더 넣을 수 있어요.</small>
    </form>` : '';
  return `<figure class="fig panel gearcmp"><figcaption><span>내 장비 기준</span></figcaption>
    ${rows.length ? `<ul class="gc">${rows.join('')}</ul>` : ''}
    ${need ? `<p class="muted" style="margin:6px 0 8px">${need}${josa(need)} 넣으면 지금 값과 비교해 드립니다.</p>${form}` : ''}</figure>`;
};
// 현재 조건: 고른 장소의 지금(또는 오늘 최적) 판정, 관문, 7일, 값 그래프. 지도에서 장소를 누르면 바뀐다.

// 현장 지도 그림 표식: 달(오늘 위상), 은하수 중심(별 지도에서 오려 낸 조각)
function moonIcon(phase) {
  const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'), m = 48, r = 40, k = Math.cos(phase * Math.PI / 180), wax = phase < 180;
  g.fillStyle = '#2a3038'; g.beginPath(); g.arc(m, m, r + 4, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(90,96,104,.9)'; g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.fill();
  g.save(); if (!wax) { g.translate(96, 0); g.scale(-1, 1); }
  g.fillStyle = '#f5f1e3'; g.beginPath(); g.arc(m, m, r, -Math.PI / 2, Math.PI / 2, false); g.ellipse(m, m, Math.max(0.01, Math.abs(k) * r), r, 0, Math.PI / 2, k > 0 ? -Math.PI / 2 : Math.PI * 1.5, k > 0); g.fill(); g.restore();
  return c.toDataURL();
}
let gcIconP;
const gcIcon = () => (gcIconP ||= new Promise(ok => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 120; const g = c.getContext('2d');
  const W = im.width, H = im.height, cx = (0.5 - 266.4 / 360 + 1) % 1 * W, cy = (90 + 29) / 180 * H, sz = W * 0.06;
  g.beginPath(); g.arc(60, 60, 58, 0, Math.PI * 2); g.clip(); g.filter = 'brightness(1.9) contrast(1.25) saturate(1.2)'; g.drawImage(im, cx - sz / 2, cy - sz / 2, sz, sz, 0, 0, 120, 120); ok(c.toDataURL()); }; im.onerror = () => ok(null); im.src = `vendor/sky/starmap_4k.jpg`; }));

// ---- 3층 화면: 1층 결론 한 줄(결정적 숫자 vs 기준), 2층 기준선 막대, 3층 시간×항목 비교표 ----
const fmtN = x => (x == null ? '-' : Math.abs(x) >= 10 ? String(Math.round(x)) : (Math.round(x * 10) / 10).toString());
// 기준선과 같아 보이는 값(0.52 → 0.5)은 둘째 자리까지 보여 "기준 넘음"이 어색하지 않게
const fmtIt = it => (it.num == null ? it.value : `${it.lim && it.num < 10 && it.lim.some(l => Math.abs(l - Math.round(it.num * 10) / 10) < 1e-9 && Math.abs(l - it.num) > 1e-9) ? it.num.toFixed(2) : fmtN(it.num)}${it.unit || ''}`);
// 판정을 가른 항목: 막힌 관문의 항목, 없으면 가장 나쁜 항목(같으면 숫자 기준이 있는 것)
function keyItem(h) {
  if (h.blockedAt >= 0) return h.gates[h.blockedAt].items.find(x => x.level >= 3);
  const all = h.gates.flatMap(g => g.items);
  const top = Math.max(...all.map(x => x.level));
  return all.filter(x => x.level === top).sort((x, y) => (y.lim ? 1 : 0) - (x.lim ? 1 : 0))[0];
}
function limText(it, a) {
  if (!it?.lim || it.num == null) return '';
  const [x, y, z] = it.lim, u = it.unit || '', sk = skillInfo(a.id).name;
  // 기준선 바로 위(12-13 평가 "0.04m 넘었다고 비권장"): 판정은 그대로, 표현으로 '살짝 넘음'을 알린다(예보 오차보다 작은 차이)
  const over = L => { const d = it.num - L; return d > 0 && d <= Math.max(Math.abs(L) * 0.05, 0.05) ? ` 살짝 넘음(+${+d.toFixed(2)}${u})` : ' 넘음'; };
  if (it.num <= x) return `${sk} 기준 ${x}${u}까지 좋음`;
  if (it.num <= y) return `${sk} 기준 ${x}${u}${over(x)}`;
  if (it.num <= z) return `${sk} 기준 ${y}${u}${over(y)}`;
  return `${sk} 기준 ${z}${u}${over(z)}`;
}
function gauge(it) {
  if (!it?.lim || it.num == null) return '';
  const [x, y, z] = it.lim, max = Math.max(z * 1.35, it.num * 1.05), pc = v => Math.max(0, Math.min(100, (v / max) * 100));
  return `<span class="gauge" aria-hidden="true"><i data-lv="0" style="width:${pc(x)}%"></i><i data-lv="1" style="width:${pc(y) - pc(x)}%"></i><i data-lv="2" style="width:${pc(z) - pc(y)}%"></i><i data-lv="3" style="width:${100 - pc(z)}%"></i><em style="left:${pc(it.num)}%"></em></span>`;
}
// 1층 + 2층: 결론 한 줄과 '판정 근거' 판(12-15 P1·L1). 판은 처음엔 요약 한 줄(하늘 주의 · 달 참고 · 대기·장비·대상 통과)로 접어 두고,
// 누르면 관문 줄. 관문 줄을 누르면 그 자리에서 항목 설명(값 → 영향)이 펼쳐진다 — 예전 아래쪽 '판정 근거' 판을 여기로 합침(글은 그대로).
// '주의' 이상 관문은 처음부터 펼친 채. 접힘 상태는 다시 그려도(날짜·시각 바꿈) 그대로(WHY_OPEN), 상세를 새로 열면 접힘.
function verdictCore(a, h) {
  const k = keyItem(h), lt = limText(k, a);
  const G = h.gates.map((g, n) => { const skip = h.blockedAt >= 0 && n > h.blockedAt; return { g, n, skip, lv: skip ? 1 : g.level, word: skip ? '참고' : GATE_STATE[g.level] }; });
  const rows = G.map(({ g, n, skip }) => {
    const w = g.items.length ? g.items.reduce((x, y) => (y.level > x.level || (y.level === x.level && y.lim && !x.lim) ? y : x)) : null;
    return `<li data-lv="${g.level}" class="${skip ? 'skip' : ''}" data-gate="${n}"><details class="gate-in"${!skip && g.level >= 2 ? ' open' : ''}><summary>${icon(LV_ICON[g.level])}<b>${g.name}</b><span class="cv">${w ? `${esc(w.label)} <strong>${esc(fmtIt(w))}</strong>` : '-'}</span><em>${skip ? '참고' : GATE_STATE[g.level]}</em>${icon('caret-down').replace('ph ', 'ph caret ')}${w && w.lim && !skip ? gauge(w) : ''}</summary>
      ${skip ? `<p class="note-skip">${h.gates[h.blockedAt].name} 관문에서 막혀 판정에 쓰지 않았습니다.</p>` : ''}
      <ul class="items">${g.items.map(it => `<li data-lv="${it.level}"><i></i><span class="k">${esc(it.label)}</span><span class="v">${esc(it.value)}</span><p>${esc(it.effect)}</p></li>`).join('')}</ul></details></li>`;
  }).join('');
  // 요약 한 줄: 같은 상태끼리 묶어 나쁜 것부터. 관문 이름·상태 낱말은 따로 감싸 번역(i18n)이 낱말 단위로 맞게
  const sum = [3, 2, 1, 0].map(lv => G.filter(x => x.lv === lv)).filter(x => x.length)
    .map(xs => `<span class="vs" data-lv="${xs[0].lv}">${xs.map(x => `<span>${esc(x.g.name)}</span>`).join('<i>·</i>')} <em>${xs[0].word}</em></span>`).join('<i class="sep">·</i>');
  return {
    key: k ? `<p class="v-key">${esc(k.label)} <strong>${esc(fmtIt(k))}</strong>${lt ? `<span> · ${esc(lt)}</span>` : `<span> · ${['좋음', '보통', '주의', '나쁨'][k.level]}</span>`}</p>` : '',
    why: `<details class="v-why"${WHY_OPEN ? ' open' : ''}><summary><span class="vw-h"><b>판정 근거</b><small>관문 순서대로 확인합니다</small></span><span class="vw-sum">${sum}</span>${icon('caret-down').replace('ph ', 'ph caret ')}</summary>
    <ul class="check gauged">${rows}</ul></details>`,
  };
}
// 3층: 시간×항목 비교표. 칸 색은 그 그래프의 기준선으로 정한다(선을 넘은 만큼 나빠짐).
function heatTable(a, day, data, hi) {
  const v = data.v, hrs = day.hours;
  const rows = a.charts.filter(c => v[c.key] && c.heat !== false && hrs.some(h => v[c.key][h.i] != null));
  if (!rows.length) return '';
  const lvOf = (c, x) => { if (x == null || !c.lines?.length) return ''; const n = c.lines.length, over = c.invert ? c.lines.filter(l => x < l).length : c.lines.filter(l => x > l).length; return String(Math.min(3, Math.round(over * 3 / n))); };
  const val = (c, x) => (x == null ? '' : c.key === 'vis' ? fmtN(x / 1000) : fmtN(x));
  return `<section class="panel heat" data-pane="charts"><div class="panel-h"><h2>시간표</h2><small>같은 시각의 값을 세로로 맞춰 봅니다 · 색은 기준선 대비</small></div>
    <div class="heat-scroll"><table><thead><tr><th></th>${hrs.map((h, k) => `<th class="${k === hi ? 'on' : ''}">${local(h.ms, data.offset).h}</th>`).join('')}</tr></thead><tbody>
      <tr class="vrow"><th>판정</th>${hrs.map((h, k) => `<td data-lv="${h.level}" class="${k === hi ? 'on' : ''}"><i></i></td>`).join('')}</tr>
      ${rows.map(c => `<tr><th>${esc(c.label)}<small>${esc(c.key === 'vis' ? 'km' : c.unit || '')}</small></th>${hrs.map((h, k) => { const x = v[c.key][h.i], l = lvOf(c, x); return `<td ${l ? `data-lv="${l}"` : ''} class="${k === hi ? 'on' : ''}">${val(c, x)}</td>`; }).join('')}</tr>`).join('')}
    </tbody></table></div></section>`;
}

// 판정 기준 표: 지금 고른 실력 기준의 숫자. 배율을 쓰지 않는 안전 기준은 그대로 적는다.
function critPanel(a) {
  const rows = criteriaRows(a); if (!rows.length && !(GUIDES[a.id] || []).length) return '';
  const sk = skillInfo(a.id), L = ['좋음', '보통', '주의', '나쁨'], W = rows.some(r => r.parts);
  const band = r => { const [x, y, z] = r.s, u = r.unit || '', out = [`<span data-lv="0">좋음 ~${x}${u}</span>`];
    if (y > x) out.push(`<span data-lv="1">보통 ~${y}${u}</span>`);
    if (z > y) out.push(`<span data-lv="2">주의 ~${z}${u}</span>`, `<span data-lv="3">나쁨 ${z}${u} 초과</span>`); else out.push(`<span data-lv="2">주의 ${y}${u} 초과</span>`);
    return out.join(''); };
  return `<details class="panel crit" id="crit" data-pane="why"><summary><b>판정 기준 숫자</b><small>${W ? '목록·지도와 같은 기준' : `${sk.name} 기준 · 앱 초기값`}</small>${icon('caret-down').replace('ph ', 'ph caret ')}</summary>
    <p class="crit-note">${W ? '이 장소를 판정할 때 실제로 쓰는 숫자입니다. 목록과 지도도 같은 숫자로 판정합니다.' : `${esc(sk.note)} 숫자는 앱이 처음 잡은 값이며 종목 경험자 검토 전입니다. 비·뇌우·해 진 뒤 같은 안전 기준은 실력과 상관없이 같습니다.`}</p>
    <ul class="crit-list">${rows.map(r => `<li><b>${esc(r.label)}</b>${r.s ? `<div class="bands">${band(r)}</div>` : `<p>${r.parts ? r.parts.map(t => `<span>${esc(t)}</span>`).join(' · ') : esc(r.text)}</p>`}${r.note ? `<small>${esc(r.note)}</small>` : ''}</li>`).join('')}</ul>
    ${(GUIDES[a.id] || []).length ? `<h3 class="crit-h">관문별로 보는 것 <small>앞 관문에서 막히면 뒤는 참고만 합니다</small></h3>
      <ol class="crit-guide">${GUIDES[a.id].map(([gate, rs]) => `<li><b>${esc(gate)}</b><ul>${rs.map(([n, good, eff]) => `<li><span>${esc(n)}</span><em>${esc(good)}</em><p>${esc(eff)}</p></li>`).join('')}</ul></li>`).join('')}</ol>` : ''}</details>`;
}

function criteria(a) {
  return '';
}

// ---------- 길 찾기 ----------
let NAV = 0;
const stillHere = n => n === NAV;
const jsonCache = new Map();
const getJSON = url => { if (!jsonCache.has(url)) jsonCache.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).catch(e => { jsonCache.delete(url); throw e; })); return jsonCache.get(url); };
// 위 막대가 오른쪽 위 탭 칸만큼 비켜 서게: 탭 칸 너비를 --tabw 로
const tabRO = window.ResizeObserver ? new ResizeObserver(() => requestAnimationFrame(trackTabW)) : null, tabSeen = new WeakSet();
function trackTabW() { const t = document.querySelector('#app .tabbar, #homekeep:not([hidden]) .tabbar'); if (!t) return; if (tabRO && !tabSeen.has(t)) { tabSeen.add(t); tabRO.observe(t); } document.documentElement.style.setProperty('--tabw', `${Math.ceil(t.getBoundingClientRect().width)}px`); }   /* 12-16: 딱지 숫자·글꼴이 늦게 붙어 탭 칸이 넓어지면 다시 잼(KO·◐가 '지도' 탭과 겹치던 것) */
addEventListener('gonogo:waiting', () => requestAnimationFrame(trackTabW));
addEventListener('resize', () => requestAnimationFrame(trackTabW)); setTimeout(trackTabW, 300); document.fonts?.ready.then(trackTabW);
new MutationObserver(() => requestAnimationFrame(trackTabW)).observe($app, { childList: true });
function homeKeep() { let k = document.getElementById('homekeep'); if (!k) { k = document.createElement('div'); k.id = 'homekeep'; $app.before(k); } return k; }
function unparkHome() { const k = homeKeep(); document.body.classList.add('is-home'); $app.innerHTML = ''; k.hidden = false; HOME?.unpark?.(); }
// 지도 화면을 떠날 때: 지구본은 없애지 않고 숨겨 쉬게 한다(destroy 는 테마를 바꿀 때만)
function leaveHome() { if (HOME) { HOME.park?.(); homeKeep().hidden = true; } document.body.classList.remove('is-home'); }
// ---------- 페이지별 사용법 안내 ----------
// 6차(12-16 외부 평가: 로딩 → 고르기 → 5단계 → 2단계로 겹겹이): 단계별 안내는 자동으로 띄우지 않는다.
// 처음엔 그 자리 한 줄 안내만(s6_onboard.js hint). 단계별 안내는 ?intro 를 붙이거나 '사용법 다시 보기 → 화면마다 짚어 보기'(이 창 동안, ac:tourOn)로만.
const PAGE_TOURS = {
  // 상세 안내는 핵심 세 가지만(12-13 평가: 말풍선이 많고 화면마다 따로 떠서 피곤함)
  detail: { ready: '#verdict, .panel.verdict', steps: () => [   /* 6차: 7안 자세히의 이름(#verdict·#dates .cal·.p3tabs)도 찾게 */
    { sel: '#verdict .verdict-card, .panel.verdict', title: '판정', text: '지금 할 만한지 한눈에 보여 줘요. 줄마다 날씨·바다 같은 항목이 기준을 넘는지 나와요.' },
    { sel: '#dates .cal, .days', title: '날짜', text: '다른 날을 누르면 그날 판정으로 바뀌어요. 판정은 7일까지, 그 뒤 16일까지는 날씨 경향만 보여요.' },
    { sel: '.p3tabs, .panes', title: '더 보기', text: '근거 숫자·시뮬레이션·현장 지도·현장 영상·시간별 값을 골라 봐요.' },
  ] },
  layers: { ready: '.lys-lay', steps: () => [
    { sel: '.lys-lay', title: '날씨 지도', text: '기본·광해·바다 상태·구름을 바꿔 가며 지도에 겹쳐 봐요.' },
    { rect: () => { const a = document.querySelector('.lys-acts'), r = a?.getBoundingClientRect(); return r?.width ? r : document.querySelector('.lys-side')?.getBoundingClientRect() || null; }, title: '종목 거르기', text: '보고 싶은 종목의 포인트만 남겨요.' },
    { rect: () => { const m = document.querySelector('.lys-stage')?.getBoundingClientRect(); if (!m) return null; const r = Math.min(90, m.width * 0.25), cx = m.left + m.width / 2, cy = m.top + m.height / 2; return { left: cx - r, top: cy - r, width: r * 2, height: r * 2, right: cx + r, bottom: cy + r }; }, round: true, pad: 0, title: '점 누르기', text: '점을 누르면 판정이 나와요. 숫자 원은 가까운 포인트 묶음이라 누르면 펼쳐져요.' },
    { sel: '.lys-sec-base', title: '지도 모양', text: '라이트·다크·위성, 3D로 지형까지 볼 수 있어요.' },
    { sel: '.bar-chip', title: '지도로', text: '장소를 고르는 지도 화면으로 돌아갑니다.' },
  ] },
  activities: { ready: '.s5-list .s5-head', steps: () => [
    { sel: '.s5-poster, .s5-srow, .s5-tbl .tr.row', title: '활동 타일', text: '타일 위의 바람·물결·별은 지금 실제 조건대로 움직여요. 누르면 그 활동으로 들어가요.' },
    { sel: '.s5-list .s5-head', title: '묶음', text: '바다·하늘·땅으로 나눠 놨어요.' },
  ] },
  hub: { ready: '.s5-hub .btn-ink', steps: () => [
    { sel: '.s5-hub .btn-ink', title: '조건', text: '지금과 7일 예보, 포인트별 판정을 봐요.' },
    { sel: '.s5-menu, .s5-doc .tgl', title: '활동마다 있는 것', text: '추천 포인트·장비·시뮬레이션·기록·현장 제보·규정·배우기가 있어요.' },
  ] },
};
const pageTourKey = h => { const [, r, x, y] = (h || '').split('/'); if (r === 'detail' || (r === 'activity' && y === 'conditions')) return 'detail'; if (r === 'map' && x === 'layers') return 'layers'; if (r === 'activities') return 'activities'; if (r === 'activity' && x && !y) return 'hub'; return null; };
let tourT = 0;
function maybePageTour() {
  clearTimeout(tourT);
  if (NAVS <= 1 && document.querySelector('#app [data-pre-root]')) return;   // 장소 페이지로 바로 들어온 첫 화면: 검색으로 온 사람은 글부터 읽게 둘러보기를 띄우지 않는다(12-15)
  const k = pageTourKey(window.__hash()); if (!k) return;
  let on = null; try { on = sessionStorage.getItem('ac:tourOn'); } catch { /* */ }
  const force = /[?&]intro\b/.test(location.search) || on === '1';
  if (!force) return pageHint(k);
  const seen = sessionStorage.getItem('ac:tourS:' + k);
  if (seen) return;
  const t0 = Date.now();
  const tick = () => {
    if (pageTourKey(window.__hash()) !== k || document.querySelector('.tour')) return;
    if (!document.querySelector(PAGE_TOURS[k].ready)) { if (Date.now() - t0 < 8000) tourT = setTimeout(tick, 400); return; }
    tourT = setTimeout(() => {
      if (pageTourKey(window.__hash()) !== k || document.querySelector('.tour')) return;
      const y0 = scrollY;
      startTour(PAGE_TOURS[k].steps(), { onDone: () => { store.set('tour:' + k, 1); try { sessionStorage.setItem('ac:tourS:' + k, '1'); } catch { /* */ } window.scrollTo({ top: y0, behavior: 'smooth' }); } });
    }, 900);
  };
  tick();
}
addEventListener('hashchange', () => setTimeout(maybePageTour, 60));
// 6차: 그 자리 한 줄 안내(한 번 보면 안 뜸). 날씨 지도 = 지도 위, 자세히 = 날짜별 판정 달력 위
function pageHint(k) {
  const spec = { layers: ['layers', () => document.querySelector('.lys-stage'), null, 'on-stage'], detail: ['dates', () => document.querySelector('#dates'), h => h.querySelector('.cal'), ''] }[k];
  if (!spec) return;
  const [hk, host, before, cls] = spec, t0 = Date.now();
  const tick = () => { if (pageTourKey(window.__hash()) !== k) return; const h = host(), b = h && before ? before(h) : null;
    if (!h || (before && !b)) { if (Date.now() - t0 < 8000) tourT = setTimeout(tick, 400); return; }
    s6hint(hk, h, { icon, cls, before: b }); };
  tick();
}
function mapHint() {   /* 지도 첫 화면: 고르기를 마친 뒤(또는 이미 고른 사람) 지도 위 한 줄. 점을 눌러 카드가 열리면 지운다 */
  const h2 = HOME?.el?.querySelector('.h2'); if (!h2 || !store.get('welcomed') || h2.dataset.state !== 'globe' || h2.querySelector('.h2-welcome') || document.querySelector('.tour')) return;
  const el = s6hint('map', h2, { icon, cls: 'on-map' }); if (!el) return;
  /* 12-17: 전에는 이 한 줄이 닫히면 0.8초 뒤 같은 자리에 '찜 알림' 안내(12초 뒤 저절로 사라짐)를 이어 띄웠다 → "X로 껐는데 또 뜨고 사라진다, 거슬린다".
     이제 이어 띄우지 않는다. 알림 안내는 '사용법 다시 보기' 짚어 보기 끝(home.js)과 장소의 종 단추에 그대로 있다 */
  const done = () => { mo.disconnect(); el.remove(); };
  const mo = new MutationObserver(() => { if (h2.dataset.state !== 'globe') done(); });
  mo.observe(h2, { attributes: true, attributeFilter: ['data-state'] });
  el.querySelector('.s6-hint-x')?.addEventListener('click', done);
}
addEventListener('gonogo:welcomed', () => setTimeout(mapHint, 300));
// 사용법 다시 보기(설정·운영 정보): 안내 글을 화면별로 모아 보여 주고, '화면마다 짚어 보기'를 누르면 지도부터 이 창 동안 화면마다 한 번씩
function openHelpNow() {
  s6help({ icon, groups: [['장소 자세히', PAGE_TOURS.detail.steps()], ['활동', [...PAGE_TOURS.activities.steps(), ...PAGE_TOURS.hub.steps()]]],
    onReplay: () => {
      try { sessionStorage.setItem('ac:tourOn', '1'); Object.keys(sessionStorage).filter(x => x.startsWith('ac:tourS:')).forEach(x => sessionStorage.removeItem(x)); } catch { /* */ }
      const run = () => { if (HOME && document.body.contains(HOME.el) && !document.getElementById('homekeep')?.hidden) HOME.tour(); };
      if (/^#\/map\/?$/.test(window.__hash())) run(); else { location.hash = '#/m'; setTimeout(run, 1200); }
    } });
}
window.__openHelp = openHelpNow;
// 운영 정보(#/about): 정적 /about/·/en/about/ 과 같은 내용. 운영 주체·메일 칸 값은 data/operator.json
function aboutPage() {
  const back = HSTACK.length > 1 ? HSTACK[HSTACK.length - 2] : '#/m';
  frame('운영 정보', '<div id="about" class="ab"></div>', { back, tab: 'about' });
  renderAbout(document.getElementById('about'), { icon, credits: [SOURCE_CREDIT, AIR_CREDIT, ...CREDITS_REST], onHelp: openHelpNow });
}

// 시기 화면: 지난 5년 기록(반달 24칸)으로 좋은 때·피할 때, 반달 막대, 달별 수온. 예보 아님.
async function seasonPage(pid, aid) {
  const p = placeById(pid), a = activityById(aid) || (p && ACTIVITIES.find(x => fits(x, p)));
  if (!p || !a) return (location.hash = '#/m');
  const back = HSTACK.length > 1 ? HSTACK[HSTACK.length - 2] : `#/detail/${encodeURIComponent(p.id)}/${a.id}`;
  frame('시기', `<div id="season">${skeleton(2)}</div>`, { back, sub: `${p.name} · ${a.name}` });
  const [c0, T] = await Promise.all([climOf(p.id, a), sstOf(p.id)]), G = goneOf({ a: p.a0, n: p.n0 || p.name, m: p.m, lat: p.lat }), c = c0 && G ? { ...c0, bins: c0.bins.map((v, k) => (G.off.has((k >> 1) + 1) ? null : v)) } : c0, sayK = k => (G && c.bins[k] == null ? `${halfName(k)} · ${G.w}` : '');
  const box = document.getElementById('season'); if (!box) return;
  if (!c) { box.innerHTML = '<p class="muted">이 장소는 아직 지난 기록을 계산하지 못했습니다.</p>'; return; }
  const W = seasonWindows(c.bins), now = new Date(), nowK = now.getMonth() * 2 + (now.getDate() > 15 ? 1 : 0), M = months(c.bins);
  const bar = (v, k) => `<button type="button" data-k="${k}" data-b="${band(v)}" class="${k === nowK ? 'now' : ''}" title="${sayK(k) || `${halfName(k)} · 갈 만한 날 ${v ?? '-'}%`}"><i style="--h:${v ?? 0}%"></i></button>`;
  box.innerHTML = `
    <section class="panel sz-sum">
      <p class="sz-row good"><b>추천 시기</b><span>${W.good.length ? W.good.map(esc).join(' · ') : '뚜렷한 추천 시기 없음'}</span></p>
      <p class="sz-row bad"><b>피할 시기</b><span>${W.bad.length ? W.bad.map(esc).join(' · ') : '뚜렷하게 피할 시기 없음'}</span></p>
      <p class="sz-row"><b>최적기</b><span>${halfName(W.best.k)} · 갈 만한 날 ${W.best.v ?? '-'}%</span></p>
    </section>
    <section class="panel sz-bars"><div class="panel-h"><h2>월별 갈 만한 날</h2><small>막대를 누르면 자세히</small></div>
      <div class="sz-ms">${c.bins.map(bar).join('')}</div>
      <div class="sz-mo">${Array.from({ length: 12 }, (_, m) => `<span>${m + 1}</span>`).join('')}</div>
      <p class="sz-say" aria-live="polite">${sayK(nowK) || `${halfName(nowK)}(지금) · ${BAND_WORD[band(c.bins[nowK])]} · 갈 만한 날 ${c.bins[nowK] ?? '-'}%`}</p></section>
    <section class="panel sz-tmax" hidden><div class="panel-h"><h2>월평균 최고기온</h2><small>${c.zone ? 'NASA POWER' : 'ERA5'} · 2021~2025</small></div><div class="sz-t"></div></section>
    ${T ? `<section class="panel sz-sst"><div class="panel-h"><h2>월평균 수온</h2><small>ERA5 · 2021~2025</small></div><div class="sz-t">${T.map((t, m) => `<span class="${m === now.getMonth() ? 'now' : ''}"><small>${m + 1}월</small><b>${t ?? '-'}°</b></span>`).join('')}</div></section>` : ''}
    <section class="panel sz-why" hidden><div class="panel-h"><h2>불가 원인</h2><small data-wk></small></div><div class="sz-fail"></div><p class="muted sz-wnote"></p></section>
    <section class="panel sz-years" hidden><div class="panel-h"><h2>연도별 비교</h2><small data-ym></small></div><div class="sz-yr"></div></section>

    ${c.zone ? `<p class="muted sz-note"><span>지난 5년(2021~2025) 기록에 지금 판정 기준을 대략 적용한 비율입니다. 이 장소는 장소마다가 아니라 ${esc(p.area || '이 지역')} 대표 지점 기록으로 계산했습니다${a?.needsSea ? '. 파도는 넣지 않았습니다' : ''}.</span> <span>Data: NASA Langley Research Center POWER Project (MERRA-2 · CERES)</span></p>` : `<p class="muted sz-note"><span>지난 5년(2021~2025) 기록에 지금 판정 기준을 대략 적용한 비율입니다.</span> <span>자료: Copernicus ERA5 · 파도는 Copernicus Marine 재분석</span></p>`}`;
  const say = box.querySelector('.sz-say');
  // 왜 안 됐나·해마다·최고기온(ERA5 재계산, data/clim/<id>.json)
  let D = null; try { D = await climRec(await climKey(p.id)); } catch { /* 없음 */ }
  const ad1 = (c.ak && D?.a?.[c.ak]) || D?.a?.[a.id] || (a.matchActs || []).map(x => D?.a?.[x]).find(Boolean);
  // 12-26: '이달 0%'인데 연도별은 94%로 나오던 것. 연도별·불가 원인을 옛 기준으로 계산해 둔 장소는 두 칸을 보이지 않음
  const av = l => { const v = l.filter(x => x != null); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null; }, ys = Object.values(ad1?.years || {});
  const gap = ys.length ? av(Array.from({ length: 12 }, (_, m) => { const x = av(ys.map(y => y?.[m])), y = av([c0.bins[m * 2], c0.bins[m * 2 + 1]]); return x == null || y == null ? null : Math.abs(x - y); })) : 0, ad = gap > 6 ? null : ad1;
  const NAMES = { rain: '비', wind: '바람', gust: '돌풍', wave: '파도', cloud: '구름', heat: '더위', cold: '추위', melt: '눈 녹음', weak: '약한 바람' };
  const showK = k => {
    if (ad?.fail) { const sec = box.querySelector('.sz-why'); sec.hidden = false; sec.querySelector('[data-wk]').textContent = `${halfName(k)} · 갈 만하지 않았던 날 기준`;
      const rows = Object.entries(ad.fail).map(([r, arr]) => [r, arr?.[k]]).filter(([, v]) => v != null).sort((x, y) => y[1] - x[1]);
      sec.querySelector('.sz-fail').innerHTML = rows.map(([r, v]) => `<div class="sz-f"><b>${NAMES[r] || r}</b><span><i style="width:${v}%"></i></span><em>${v}%</em></div>`).join('');
      sec.querySelector('.sz-wnote').innerHTML = `<span>하루가 여러 이유로 안 될 수 있어서 합이 100%를 넘을 수 있습니다.</span>`; }
    if (ad?.years) { const m = Math.floor(k / 2), sec = box.querySelector('.sz-years'); sec.hidden = false; sec.querySelector('[data-ym]').textContent = `${m + 1}월 · 갈 만한 날`;
      sec.querySelector('.sz-yr').innerHTML = Object.entries(ad.years).map(([y, arr]) => { const v = arr?.[m]; return `<div class="sz-f" data-b="${band(v)}"><b>${y}</b><span><i style="width:${v ?? 0}%"></i></span><em>${v ?? '-'}%</em></div>`; }).join(''); }
  };
  if (D?.m?.tmax) { const sec = box.querySelector('.sz-tmax'); sec.hidden = false; sec.querySelector('.sz-t').innerHTML = D.m.tmax.map((t, m) => `<span class="${m === now.getMonth() ? 'now' : ''}"><small>${m + 1}월</small><b>${t == null ? '-' : Math.round(t)}°</b></span>`).join(''); }
  showK(nowK);
  box.querySelectorAll('.sz-ms [data-k]').forEach(b => b.onclick = () => { box.querySelectorAll('.sz-ms .sel').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); const k = +b.dataset.k, v = c.bins[k]; say.textContent = sayK(k) || `${halfName(k)} · ${BAND_WORD[band(v)]} · 갈 만한 날 ${v ?? '-'}%`; showK(k); });
}

// 출처 페이지: 이 장소의 근거 링크를 종류별 카드로(data/src/<id>.json, tools/classify_sources.py)
async function sourcesPage(pid) {
  const p = placeById(pid); if (!p) { location.replace('#/about'); const t0 = Date.now(), f = () => { const h = document.querySelector('#about .ab-src')?.closest('section'); if (h) h.scrollIntoView({ block: 'start' }); else if (Date.now() - t0 < 3000) setTimeout(f, 120); }; setTimeout(f, 120); return; }   // 12-26 피클: 바닥의 '자료 출처'가 지도로 가던 것
  const back = HSTACK.length > 1 ? HSTACK[HSTACK.length - 2] : `#/place/${encodeURIComponent(p.id)}`;
  frame('출처', `<div id="srcs">${skeleton(2)}</div>`, { back, sub: p.name });
  let d = null; try { d = await (await fetch(`data/src/${encodeURIComponent(p.id)}.json?v=${BUILD}`)).json(); } catch { /* 없음 */ }
  const box = document.getElementById('srcs'); if (!box) return;
  if (!d?.items?.length) { box.innerHTML = '<p class="muted">이 장소는 아직 정리된 출처가 없습니다.</p>'; return; }
  const what = x => x.role === 'activity' ? (x.act ? `활동 근거 · ${activityById(x.act)?.name || x.act}` : '활동 근거')
    : x.role === 'rule' ? `규정 · ${x.text || ''}` : x.role === 'status' ? `상태 · ${x.text || ''}` : '위치(좌표) 자료';
  const byUrl = new Map();
  for (const x of d.items) { const k = x.url; const e = byUrl.get(k); if (e) { if (!e.whats.includes(what(x))) e.whats.push(what(x)); if (x.role !== 'location') e.loc = false; } else byUrl.set(k, { ...x, whats: [what(x)], loc: x.role === 'location' }); }
  const all = [...byUrl.values()], ORDER = ['official', 'guide', 'community', 'report', 'pending'];
  const L = window.__lang || 'ko';
  const card = x => { let h = ''; try { h = new URL(x.url).host.replace(/^www\./, ''); } catch { /* */ }
    const nm = x.nm?.[L] || x.nm?.en || x.nm?.ko, title = nm?.[0] || x.site || h, desc = nm?.[1] || '';
    return `<a class="src-card" href="${esc(x.url)}" target="_blank" rel="noopener"><b data-noi18n>${esc(title)}</b>${desc ? `<em data-noi18n>${esc(desc)}</em>` : ''}<span class="src-what">${x.whats.map(w => `<span>${esc(w)}</span>`).join('')}</span><small>${esc(h)} ↗</small></a>`; };
  const groups = ORDER.map(k => { const L = all.filter(x => !x.loc && x.kind === k); return L.length ? `<section class="src-group"><h2><span class="mp src-${k}">${SRC[k][0]}</span><small>${L.length}개</small></h2><p>${SRC[k][1]}</p><div class="src-cards">${L.map(card).join('')}</div></section>` : ''; }).join('');
  const loc = all.filter(x => x.loc);
  box.innerHTML = `<p class="muted"><span>이 장소의 활동·규정·상태 근거입니다.</span> <span>출처 종류는 누가 말했는지이고, 믿을 만한 정도를 잰 값은 아닙니다.</span>${p.checked ? ` <span>웹 검색으로 다시 확인한 날: ${esc(p.checked)}</span>` : ''}</p>${groups}
    ${loc.length ? `<section class="src-group"><h2>위치 자료 <small>${loc.length}개</small></h2><p>좌표를 잡을 때 쓴 지도·데이터입니다.</p><div class="src-cards">${loc.map(card).join('')}</div></section>` : ''}`;
}

// ---------- 주소(12-15) ----------
// 장소 자세히 보기·장소 화면은 주소창에 구글이 아는 주소 /p/<id>/(다른 언어는 /<언어>/p/<id>/)만 남긴다. 앱 안의 # 주소는 history.state.r 에.
// 그래서 공유·즐겨찾기한 주소가 곧 검색에 잡히는 장소 페이지다. 그 밖의 화면은 앱 첫 주소(/ 또는 /<언어>/) + # 주소.
const LPRE = (location.pathname.match(/^\/(en|ja|zh|es)(?=\/|$)/) || [''])[0];
const placeOfHash = h => { const [, r, x] = (h || '').split('/'); if (r !== 'detail' && r !== 'place') return null; const id = decodeURIComponent(x || ''), p = placeById(id); return p && !p.custom && !String(id).startsWith('pt:') ? p.id : null; };
const firstAct = p => (p?.acts || []).map(activityById).find(Boolean) || ACTIVITIES.find(a => fits(a, p)) || null;
let lastNavKey = '';
const navKey = () => `${location.pathname}${location.hash}|${history.state?.r || ''}`;
/* 기본 장소 가운데 구글용 페이지 이름이 다르거나 없는 곳(12-24 점검): 전에는 없는 주소를 주소창에 남겨서 보내면 '없는 페이지'가 떴음. 빈 글자 = 페이지가 없어 # 주소 그대로 */
const PGID = { 'jeju-munseom': 'munseom', anbandegi: 'gangneung-anbandeogi', 'jeju-hwasun': '', kohtao: '' };
function syncUrl(h, extra = {}) {
  const pid0 = placeOfHash(h), pid = /^w[0-9a-f]{8}/.test(pid0 || '') ? null : (PGID[pid0] ?? pid0) || null;   // 새 지도 장소(w…)는 /p/<id>/ 정적 페이지가 없어서 # 주소 그대로(새로고침하면 404 나던 것, 12-20)
  try {
    if (pid) { const url = `${LPRE}/p/${encodeURIComponent(pid)}/${location.search}`; if (location.pathname + location.search !== url || location.hash || history.state?.r !== h || Object.keys(extra).length) history.replaceState({ ...(history.state || {}), r: h, ...extra }, '', url); }
    else if (window.__placePath()) history.replaceState(null, '', `${LPRE}/${location.search}${h}`);   // 장소 페이지에서 지도 등으로 가면 앱 첫 주소로
  } catch { /* */ }
  lastNavKey = navKey();
}
let curRoute = null;
// 12-23 새 화면: 첫 화면(#/) 찾기 체험 여행지 비교 소식지. 장소(#/w/<id>)는 예전 자세히 보기로 이어 줌
const NHR = ['find', 'acts', 'act', 'go', 'vs', 'compare', 'paper', 'newyear', 'w', 'm', 'trips'];
const NHT = { '': 'home', find: 'home', acts: 'acts', act: 'acts', go: 'home', vs: 'home', paper: 'home', newyear: 'home', m: 'map', trips: 'mine' };
const WAITF = () => frame('', '<div class="a7d a7" data-wait><div class="page"><section class="vhero"></section><div class="vwait" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div></div>', { back: '#/' });   // 밖에서 장소 주소로 바로 들어왔을 때: 첫 화면을 잠깐 보였다 바꾸지 않고 장소 화면 자리부터
async function nhPage(r, x, y) {
  const n = NAV; if (r === 'm') { const o = document.querySelector('#nh .nmx.rd'); if (o?.__go && o.closest('.nh').classList.contains('dk') === isDark()) return o.__go(x && decodeURIComponent(x)); }   // 새 지도: 한 장을 그대로 두고 자리만 옮김
  if (r === 'w' && !/^w[0-9a-f]{8}$/.test(decodeURIComponent(x || ''))) { const q = placeById(decodeURIComponent(x || '')), a = q && firstAct(q); location.replace(`${location.pathname}${location.search}${a ? `#/detail/${encodeURIComponent(q.id)}/${a.id}` : '#/'}`); if (!a && x) (await import('./ui/nh.js?v=20270101011900')).notFound(); return; }   // 예전 장소 id · 12-26 없는 주소면 조용히 첫 화면으로 보내지 않고 찾기 창으로 안내
  if (r === 'w') { const m = await import('./ui/nh.js?v=20270101011900'), id = decodeURIComponent(x || ''); if (document.querySelector('#app > main')) { if (HSTACK.length > 1) HSTACK.pop(); return m.openPlace(id, null, true); } history.replaceState(null, '', '#/'); HSTACK[HSTACK.length - 1] = '#/'; WAITF(); return m.openPlace(id).then(() => { if (!/^#\/(detail|go)\//.test(location.hash)) nhPage(''); }); }   // 12-25: 보던 화면이 있으면 주소를 바꿔 써서 뒤로 가면 그 화면으로(전엔 첫 화면으로 빠짐). 밖에서 바로 온 주소만 첫 화면을 밑에 둠
  const bk = document.documentElement.dataset.nav === 'back' ? (await import('./ui/nh.js?v=20270101011900')).backTo(location.hash) : null; if (n !== NAV) return;   // 장소에서 뒤로: 보던 목록 그대로
  frame('', '<div id="nh"></div>', { wide: true, tab: NHT[r] }); const isBk = document.documentElement.dataset.nav === 'back'; if (bk) { bk(document.getElementById('nh')); return (await import('./ui/nh.js?v=20270101011900')).searchBack(isBk); }
  const m = await import('./ui/nh.js?v=20270101011900'); if (n !== NAV) return;
  const done = m.render(document.getElementById('nh'), r, x, y); m.searchBack(isBk); return done;
}
/* 하트(js/ui/like.js)를 누르면 '좋아요' 앨범에도 남김 */
addEventListener('gonogo:like', e => { const { p, on } = e.detail; if (isFav(p.id) !== on) toggleFav(p); });
addEventListener('nh:again', () => { const [, r = '', x, y] = (location.hash || '#/').split('/'); if (!r || NHR.includes(r)) { NAV++; nhPage(r, x, y); } });
try { if ((navigator.standalone || matchMedia('(display-mode: standalone)').matches) && !sessionStorage.getItem('ac:on')) { if (/^#\/map\/?$/.test(location.hash)) history.replaceState(null, '', '#/'); sessionStorage.setItem('ac:on', '1'); } } catch { /* 저장소 막힘 */ }   // 12-23 대표 '첫 페이지가 계속 지도'
function route() {
  // 장소 페이지(/p/<id>/)로 들어오면: # 주소가 없고 기록(history.state)도 없다 → 그 장소 자세히 보기, 소개 탭 먼저
  let h = location.hash, entry = false;
  // 12-22 피클 16: /p/<id>/#field 처럼 칸 이름만 붙은 링크 — 지도 홈으로 튕기던 것 → 장소 화면을 열고 그 칸으로 내려감
  let anchor = '';
  if (h && !h.startsWith('#/') && !h.startsWith('#:~')) { anchor = decodeURIComponent(h.slice(1)); h = ''; }
  if (!h && window.__placePath()) {
    h = history.state?.r || '';
    if (!h) { const p = placeById(decodeURIComponent(window.__placePath())), a = p && firstAct(p); h = a ? `#/detail/${encodeURIComponent(p.id)}/${a.id}` : '#/m'; entry = true; }
  }
  // 이미 그 장소를 보고 있는데 같은 주소 안에서만 움직인 것(검색 문장 표시 #:~:text= 등): 다시 그리지 않는다(미리 넣은 글·스크롤 유지)
  if (entry && h === curRoute && document.querySelector('#app #d')) { syncUrl(h, { t3: document.getElementById('d').dataset.t3 || 'here' }); return; }
  /* 12-26: 새 장소와 합친 옛 장소 주소(저장한 링크·찜·알림 포함)는 새 장소 화면으로 */
  { const [, r0, x0 = ''] = (h || '').split('/'), w = ['detail', 'place', 'season', 'sources'].includes(r0) && newOf(decodeURIComponent(x0)); if (w) { if (HSTACK.length > 1) HSTACK.pop(); location.replace(`${LPRE}/${location.search}#/w/${w}`); return; } }
  NAV++; NAVS++; curRoute = h;
  document.querySelectorAll('body > .a7dbar').forEach(x => x.remove());   /* 7안 자세히 아래 바는 다른 화면에서 지운다 */
  syncUrl(h, entry ? { t3: 'here' } : {});
  if (NAVS === 1) HSTACK[0] = h || '#/';
  const pre = NAVS === 1 && !!document.querySelector('#app [data-pre-root]');   // 처음 그리기 + 미리 넣은 글 있음: 검색에서 찾은 문장으로 내려가 있을 수 있어 스크롤을 건드리지 않는다
  const [, r, x, y, z] = (h || '#/').split('/');
  if (!pre) window.scrollTo(0, 0);
  document.body.classList.toggle('pl-on', r === 'detail');
  { const mp = !NHR.includes(r) && ['map', 'choose', 'layers', 'alerts'].includes(r); document.body.classList.toggle('mp-on', mp); document.body.classList.toggle('sk-on', !!r && !mp && r !== 'detail' && !NHR.includes(r)); }   // 장소 화면 겉모양(css/pl.css)
  document.getElementById('app')?.classList.toggle('app-wide', r === 'mine');   // 찜 목록(12-13): PC에서 넓게, 카드 여러 칸
  if (r === 'places' || r === 'world' || r === 'picks') { const L = r === 'picks' ? (x === 'weekend' ? 'v=g' : `m=${new Date().getMonth() + 1}`) : ''; location.replace(`${location.pathname}${location.search}#/find${L ? `/${encodeURIComponent(L)}` : ''}`); return; }   // 12-23 옛 목록 셋(나라별·나라별로 보기·추천)은 새 찾기 하나로
  if (!r || NHR.includes(r)) { leaveHome(); return nhPage(r || '', x, y); }   // 12-23 새 화면(js/ui/nh.js)
  import('./ui/nh.js?v=20270101011900').then(m => { const r1 = (location.hash || '#/').split('/')[1]; if (!r1 || NHR.includes(r1)) return; m.stop(); });   // 그새 새 화면으로 옮겨 갔으면 멈추지 않음
  if (r === 'alerts') { setTimeout(() => openPanel(['brief', 'places'].includes(x) ? x : 'inbox'), 300); leaveHome(); return nhPage(''); }   // 알림을 눌러 들어오면(주말 브리핑 등) 첫 화면 위에 알림 창
  if (r === 'layers') { location.replace(`${location.pathname}${location.search}#/map/layers`); return; }   /* 5차: 날씨 지도(레이어 화면) 짧은 주소 #/layers 도 같은 화면으로 */
  if (r === 'map' && (x === 'layers' || ['star', 'sea', 'clouds'].includes(x))) return leaveHome(), mapHome(x === 'layers' ? undefined : x);
  /* 12-23 대표 '옛날 지도로 들어가지는 게 여기저기 흩어져 있다': 옛 지구본 주소(#/map…)는 어디서 눌렀든(검색용 페이지·블로그·저장한 링크 포함) 여기 한 곳에서 새 화면으로 넘긴다. 날씨 지도(#/map/layers)만 그대로 */
  if (r === 'map' || r === 'choose') {
    const id = x === 'p' || x === 'w' ? decodeURIComponent(y || '') : '', q = id && placeById(id), a = q && ((z && activityById(z)) || firstAct(q));
    const to = /^w[0-9a-f]{8}$/.test(id) ? `#/w/${id}` : q && a ? `#/detail/${encodeURIComponent(q.id)}/${a.id}` : (x === 'c' || x === 'z') && y ? `#/m/${y}` : '#/m';
    location.replace(`${location.pathname}${location.search}${to}`); return;
  }
  leaveHome();
  if (r === 'nogo') return nogoPage();
  if (r === 'activities' || r === 'hubs') return location.replace('#/acts/sport');   /* 12-25: 옛 활동 목록은 새 '둘러보기 › 활동'으로 */
  if (r === 'mine') return mineTab();
  if (r === 'picks') { frame('추천', '<div id="picks-root"></div>', { back: '#/m', tab: 'map' }); import('./ui/recommend.js?v=20270101011900').then(m => m.renderPicks(document.getElementById('picks-root'), x)); return; }   /* 3판 추천 페이지(이번 달 · 이번 주말) */
  if (r === 'settings' && x === 'activity') return myActivityTab(y);
  if ((r === 'account' || r === 'settings') && authOut()) { location.replace('#/'); setTimeout(() => window.__openLogin?.(), 250); return; }   // 설정은 로그인한 사람만(12-13)
  if (r === 'account' || r === 'settings') { settingsTab(); if (x === 'delete') { const t0 = Date.now(), n = NAV, f = () => { if (n !== NAV) return; const b = document.querySelector('#acct [data-delete]'); if (b) { b.scrollIntoView({ block: 'center' }); b.focus({ preventScroll: true }); } else if (Date.now() - t0 < 5000) setTimeout(f, 200); }; f(); } return; }   /* 6차: 운영 정보 → 계정 삭제 바로 가기 */
  if (r === 'about') return aboutPage();
  if (r === 'together') return togetherTab(x);
  if (r === 'world') return world(x, y, z);
  if (r === 'place') return place(decodeURIComponent(x));
  if (r === 'activity') return activity(x, y, z);
  if (r === 'sources') return sourcesPage(decodeURIComponent(x || ''));
  if (r === 'season') return seasonPage(decodeURIComponent(x || ''), y);
  if (anchor) { const t0 = Date.now(), n0 = NAV, f = () => { if (n0 !== NAV) return; const el = document.getElementById(anchor); if (el) el.scrollIntoView({ block: 'start' }); else if (Date.now() - t0 < 6000) setTimeout(f, 200); }; setTimeout(f, 300); }
  if (r === 'detail') { const [ya, yq = ''] = String(y || '').split('?'); placeHit(decodeURIComponent(x), ya); return detail(decodeURIComponent(x), ya, { pre, t3: history.state?.t3 || (entry ? 'here' : null), skyAr: /(^|&)sky=ar(&|$)/.test(yq) }); }   /* 7안 QR: ?sky=ar 면 하늘 보기 카메라를 바로 연다 */
  if (r) { try { history.replaceState(history.state, '', '#/'); } catch { /* */ } nhPage(''); toast?.('없는 주소라 첫 화면을 보여 드립니다'); return; }   // 12-22 피클 N5: 주소도 #/map 으로   // 12-22 피클 17: 없는 주소를 아무 말 없이 지도로 보내던 것
  return nhPage('');
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (theme() === 'auto') route(); });
// 아래 '지도' 탭: 지구본 화면에서 다시 누르면 처음 지구본 크기로(장소를 보고 있었으면 닫고)
document.addEventListener('click', e => {
  const a = e.target.closest('.tabbar a[href="#/map"]'); if (!a || !HOME || !/^#\/map(\/(p|a)\/|$)/.test(window.__hash() || '#/m')) return;
  e.preventDefault(); if (location.hash !== '#/m') history.replaceState(null, '', '#/m'); HOME.reset();
});
// 화면 전환: 브라우저 화면 전환 기능이 있으면 이전 화면이 살짝 물러나고 새 화면이 떠오른다(지구본 안 이동은 제외)
// 앞으로 가는지 뒤로 가는지: 지나온 주소를 기억해 직전 주소로 돌아가면 "뒤로"
const HSTACK = [window.__hash() || '#/'];
const navDir = () => { const h = window.__hash() || '#/'; if (HSTACK.length > 1 && HSTACK[HSTACK.length - 2] === h) { HSTACK.pop(); return 'back'; } HSTACK.push(h); if (HSTACK.length > 60) HSTACK.shift(); return 'fwd'; };
// # 주소가 바뀌거나(hashchange) 뒤로·앞으로(popstate, /p/<id>/ 끼리는 # 이 없어 hashchange 가 안 온다). 같은 이동에 둘 다 오면 한 번만
let lastNavT = 0, TABTAP = -9e9;
// 메뉴(찾기·체험·지도…)를 누르면 언제나 맨 위부터. 전엔 바로 전에 보던 화면이면 '뒤로'로 봐서 보던 자리(중간)로 떨어졌음(12-23 대표)
document.addEventListener('click', e => { const a = e.target.closest?.('.tabbar a[href^="#/"], .bar nav a[href^="#/"], a.logo[href^="#/"]'); if (!a || e.metaKey || e.ctrlKey) return; TABTAP = performance.now(); if (a.getAttribute('href') === (location.hash || '#/')) scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, true);
function onNav() {
  /* 6차: 같은 이동에 hashchange·popstate 가 둘 다 오는 것만 거른다(0.4초 안의 같은 주소). 전에는 주소만 비교해서, 지구본이 pushState 로 카드를 연 뒤 '뒤로'로 처음 주소(#/map)에 돌아오면 같은 주소라 화면을 안 바꿔 카드가 남았다 */
  const k = navKey(), now = performance.now(); if (k === lastNavKey && now - lastNavT < 400) return; lastNavKey = k; lastNavT = now;
  document.documentElement.dataset.nav = navDir(); if (performance.now() - TABTAP < 1500) document.documentElement.dataset.nav = 'fwd';
  const inHome = HOME && /^#\/map(\/(p|a|w)\/|$)/.test(window.__hash()) && document.body.contains(HOME.el);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 새 화면이 다 그려질 때까지(최대 0.7초) 기다렸다가 넘긴다. 그래야 빈 화면·로딩이 번쩍 보였다가 바뀌지 않는다.
  // 화면이 안 보일 때(백그라운드)는 전환 없이 바로. 전환이 끊기거나 시간 초과여도 새 화면은 반드시 그린다.
  if (document.startViewTransition && !inHome && !calm && !document.hidden && !document.querySelector('.nhopen:not(.out), #app [data-early]')) {
    let done = false;
    const run = () => { if (done) return; done = true; return route(); };
    try {
      const vt = document.startViewTransition(() => Promise.race([Promise.resolve(run()), new Promise(r => setTimeout(r, 700))]));
      for (const k of ['ready', 'finished', 'updateCallbackDone']) vt[k]?.catch(() => {});
      vt.finished?.catch(() => {}).then(() => { if (!done) run(); });
      setTimeout(() => { if (!done) run(); }, 1200);   // 화면이 그려지지 않는 상황(가려진 창 등)에서 전환이 안 시작돼도 새 화면은 그린다
    } catch { run(); }
  } else { document.documentElement.classList.remove('no-vt'); route(); }
}
wireDrag(); swipeCal();
window.addEventListener('hashchange', onNav);
window.addEventListener('popstate', onNav);
const spotsReady = loadSpots(BUILD);
watchPrefs();
refreshAuth().then(m => { if (m.user) syncPrefs(); else if (m.login) (window.requestIdleCallback || (f => setTimeout(f, 1500)))(() => preloadLogin()); });   // 로그인해 둔 기기는 열 때 계정 설정과 맞춘다
// 알림 발송 작업(GitHub Actions)이 화면 없이 이 사이트를 열어 판정만 받아 간다(12-11). 화면과 같은 엔진·같은 자료라 알림과 카드 판정이 어긋나지 않는다
/* 새 장소(12-23): 예보마다 판정이 다르면 '모델끼리' 줄을 목록과 같은 말로 바꿈. 12-25부터 셋을 합쳐 판정하는 곳은 votesSay 가 그 자리에서 적고, 이건 유럽 예보만으로 판정하는 종류(별·오로라·일출·일몰)만 */
async function splitLine(p, key, lv) {
  try {
    const [N, W] = await Promise.all([import('./ui/nh.js?v=20270101011900'), import('./ui/world_judge.js?v=20270101011900')]), q = await N.placeOf(p.id); if (!q) return;
    const s = (await W.judgePlace(q, key.split('-').map(x => x.padStart(2, '0')).join('-'), q.zid))?.split; if (!s || !s.ec || s.ec !== (lv < 2 ? 'GO' : lv === 2 ? '주의' : 'NO-GO')) return;
    for (let i = 0; i < 20 && !document.querySelector('.best.mdl'); i++) await new Promise(r => setTimeout(r, 100));
    document.querySelectorAll('[data-split]').forEach(e => { e.hidden = false; e.innerHTML = `<b>예보가 갈립니다</b><br><span>${W.splitText(s)}</span><br><span>판정은 유럽 예보 기준입니다</span>`; });
    document.querySelectorAll('.best.mdl').forEach(e => { e.innerHTML = `${icon('git-fork')}<b>예보가 갈립니다</b><span class="sub"><span>${W.splitText(s)}</span> · <span>판정은 유럽 예보 기준입니다</span></span>`; const f = e.closest('details')?.querySelector('summary .t-sub'); if (f) f.textContent = '예보가 갈립니다. 판정은 유럽 예보 기준입니다'; });
  } catch { /* 원래 줄 그대로 */ }
}
window.__gonogoJudge = async (pid, aid, skill, n = 4) => {   // n: 몇 날까지(알림 창 7일 줄은 7)
  await spotsReady.catch(() => {});
  if (/^w[0-9a-f]{8}$/.test(pid)) {   // 새 장소 4만 곳(12-23): 지도·목록과 같은 판정. 휴무·시즌 밖·자료 없는 날은 단계 없이 글만
    const [N, W, M] = await Promise.all([import('./ui/nh.js?v=20270101011900'), import('./ui/world_judge.js?v=20270101011900'), import('./ui/map.js?v=20270101011900')]), q = await N.placeOf(pid); if (!q) return null;
    const name = M.worldToOld(q, '', '').place.name; if (q.lat == null) return { none: true, name }; const pad = x => String(x).padStart(2, '0'), t = new Date(), off = +(q.tz || 0);
    const ks = [...Array(Math.min(n, 7))].map((_, i) => new Date(t.getFullYear(), t.getMonth(), t.getDate() + i)), js = await Promise.all(ks.map(d => W.judgePlace({ ...q, _one: 1 }, `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, q.zid).catch(() => null)));
    const LVN = { 적기: 0, 가능: 1, 주의: 2, 불가: 3 }, days = ks.map((d, i) => { const j = js[i]; return { key: `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`, level: j?.shut ? null : j?.kind === 'indoor' && !j.level ? 1 : LVN[j?.level] ?? null, off: j?.shut ? '휴무' : '', why: j?.say?.list || '' }; });
    return days.some(d => d.level != null || d.off) ? { name, days, offset: off } : { none: true, name };
  }
  const p = placeById(pid), a = activityById(aid);
  if (!p || !a || noJudge(p)) return null;
  if (skill) setSkill(a.id, skill);
  const d = await loadPlace(p), r = judgeFrom(d, a, p);
  if (!r.days) return { none: true, name: p.name };
  return { name: p.name, days: r.days.slice(0, n).map(x => ({ key: x.key, level: x.best.level, from: x.best.from, to: x.best.to, word: a.verdicts[x.best.level] })), offset: d.offset };
};
const later = (fn, ms) => setTimeout(() => (window.requestIdleCallback || (f => f()))(() => fn(), { timeout: 3000 }), ms);
/* 12-25: 첫 화면은 예전 장소 목록(spots)을 쓰지 않으므로 기다리지 않고 바로 그림. 12-26: 비교·찾기·지도·도시 화면(js/ui/nh.js)도 같음 */
const WAITS = /^#\/(w|detail)\/w[0-9a-f]{8}/.test(window.__hash() || '');   // 장소 주소로 바로 들어옴(12-28): 예전 장소 목록(1MB)은 기다리지 않고 화면부터, 판정을 그리기 직전에만 확인(가까운 후기 등)
((WAITS || /^#?\/?$|^#\/(vs|find|m|go)(\/|$)/.test(window.__hash() || '')) && !window.__placePath() ? (spotsReady.then(() => markStops(PLACES)).catch(() => {}), Promise.resolve()) : spotsReady.then(() => markStops(PLACES).catch(() => {}))).then(route).then(() => { window.__hideSplash?.(); maybePageTour(); if (!/^#?\/?$|^#\/(w|detail\/w|find|acts|act|go|vs|paper)/.test(window.__hash() || '')) later(markWaiting, 5000); })   /* 12-22: 사진 기다리는 곳 표시는 첫 화면 뒤에(사진 목록 2.6MB를 첫 화면에서 받던 것) */.catch(() => window.__hideSplash?.());
// 새 판 알림: 깃허브 페이지는 옛 파일을 몇 분 들고 있다. 새 판이 올라왔으면 아래에 알림을 띄우고, 누르면 새 판으로 다시 연다.
// 인터넷이 끊긴 채 저장한 여행의 장소를 볼 때: 언제 받은 예보인지 한 줄(여행 화면은 js/ui/tp.js offLine 이 따로 적음, 12-24)
function offBar() {
  document.querySelector('.offbar')?.remove(); if (navigator.onLine || /^#\/trips\/[^/]+/.test(location.hash)) return;
  let at = 0; try { at = Math.max(0, ...Object.values(JSON.parse(localStorage.getItem('ac:off')) || {}).map(x => x.at)); } catch { /* */ } const d = new Date(at);
  document.body.insertAdjacentHTML('afterbegin', `<p class="offbar" role="status">${at ? `인터넷이 없어 ${d.getMonth() + 1}월 ${d.getDate()}일 ${d.getHours()}시에 받은 예보로 보여 드립니다` : '인터넷이 없습니다. 연결되면 새 예보를 보여 드립니다'}</p>`);
}
if (window.top === window) { ['online', 'offline', 'hashchange'].forEach(n => addEventListener(n, offBar)); if (!navigator.onLine) offBar(); }
async function checkNewBuild() {
  if (window.top !== window) return;   // 오프라인 저장용 작은 창(js/ui/tp_off.js)
  try {
    const j = await fetch(`version.json?r=${Date.now()}`, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null));
    if (BUILD === 'dev' || !j?.v || j.v === BUILD || document.querySelector('.newbuild')) return;
    document.body.insertAdjacentHTML('beforeend', `<div class="newbuild" role="status">${icon('arrow-clockwise')}<span>새 버전이 나왔습니다</span><button>새로고침</button><button class="x" aria-label="닫기">${icon('x')}</button></div>`);
    const el = document.querySelector('.newbuild');
    el.querySelector('button:not(.x)').onclick = () => location.replace(`${location.pathname}?v=${j.v}${location.hash}`);
    el.querySelector('.x').onclick = () => el.remove();
  } catch { /* 오프라인 등은 조용히 넘어간다 */ }
}
setTimeout(checkNewBuild, 4000); setInterval(checkNewBuild, 5 * 60e3);
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkNewBuild(); });
mountDock(icon, LOGO);
{ const pp = !location.hash && !history.state?.r && window.__placePath(); if (pp) pageHit('spv', [`sp:${decodeURIComponent(pp)}`]); else pageHit('pv'); }   // 장소 페이지로 들어온 방문은 전처럼 'spv'(12-15)

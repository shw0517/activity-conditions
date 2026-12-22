// 첫 화면: 지구본에서 장소를 고르고(찍기·지명·주소·좌표) → 확대 전환 → 판정 카드 → 자세히 보기.
// 지도 스타일은 하나(positron)를 쓰고 다크는 색만 바꾼다(라이트·다크에서 글씨 배치가 같다).
import * as TR from './trips.js?v=20261222230820';
import { wireMapI18n } from './map_i18n.js?v=20261222230820';
import { placeHit, placeTime, searchHit } from '../stats.js?v=20261222230820';
import { placeMatch, regionMatch } from '../searchkey.js?v=20261222230820';
import { notifyHtml, wireNotify, bellBtn, wantLine, alertHintOnce } from './notify.js?v=20261222230820';
import { dayWx, wxCell, extCells } from '../engine/wx.js?v=20261222230820';
import { buildDays, bestWindow, local, hhmm, agreement } from '../engine/engine.js?v=20261222230820';
import { SKILLS, skillOf, setSkill, skillInfo, criteriaRows } from '../engine/skill.js?v=20261222230820';
import { ACT_COLOR, MULTI_COLOR, tileWait, fixBorder, addWorldZones, worldOn } from './map.js?v=20261222230820';
import { pointCheck, SITE, forcedNote } from '../engine/spotcheck.js?v=20261222230820';
import { mediaOf, photoStrip, wirePhotos, askHtml, wireAsk } from './placemedia.js?v=20261222230820';
import { ACTIVITIES, activityById } from '../activities/index.js?v=20261222230820';
import { startTour } from './tour.js?v=20261222230820';
import { climOf, sstOf, months, rangePct, band, BAND_WORD, getTrip, setTrip, daysUntil, tripLabel, tripLine, tripDays, monthSay } from '../engine/climate.js?v=20261222230820';
import { metaPills, statusBanner, noJudge, inNogo, lockOf, areaPolygon, placeActs, coordPop } from './pointmeta.js?v=20261222230820';
import { likeBig, wireLike } from './like.js?v=20261222230820';
import { cardReviews } from './together.js?v=20261222230820';
import { mountAdvisory } from './advisory.js?v=20261222230820';
import { nearOf, kmText, safetyGlobe, sfHit, sfOpen } from './safety.js?v=20261222230820';
import { mountS5Map } from './s5_map.js?v=20261222230820';
import { vword as a7Vw, quickV } from './a7.js?v=20261222230820';   /* 6차 perf */
import { verdictCore as a7Verdict, checkFold as a7Check, bestLine as a7Best, modelLine as a7Model, vbLab as a7Lab, weekHtml as a7Week, gates2Html as a7Gates, whenText as a7When, verdictText as a7Word, VC as A7VC, photosPhone as a7Photos, photosGrid as a7Grid, wireSlides as a7Slides, qrPop as a7QrPop, wireQr as a7Qr, CROSS as A7CROSS } from './a7.js?v=20261222230820';

const ML = 'https://unpkg.com/maplibre-gl@5.24.1/dist/maplibre-gl';
const STYLE = 'https://tiles.openfreemap.org/styles/positron';
const weakPc = () => (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4;   // 12-22 회사 PC 버벅임
let libP;
const mlWorkers = () => { try { const n = Math.min(4, Math.max(2, Math.floor((navigator.hardwareConcurrency || 4) / 2))); if (maplibregl.getWorkerCount?.() < n) maplibregl.setWorkerCount(n); } catch { /* 기본값 */ } };   // 12-21 저녁: 지도 계산 일꾼이 1개라 3MB 나라 테두리 계산 뒤에 바탕 지도 타일이 줄 서서 지구본이 8초 비었음 → 2~4개
const loadLib = () => libP ||= new Promise((ok, fail) => {
  if (window.maplibregl) return ok();
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = `${ML}.css`; document.head.appendChild(css);
  const s = document.createElement('script'); s.src = `${ML}.js`; s.onload = () => { mlWorkers(); ok(); }; s.onerror = () => fail(new Error('지도 라이브러리를 불러오지 못했습니다.')); document.head.appendChild(s);
});
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const ico = n => `<i class="ph ph-${n}" aria-hidden="true"></i>`;
const km = (a, b) => { const R = 6371, r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lon - a.lon) * r; const h = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const easeIO = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const LIGHTS = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png';
const SHOW = ['diving', 'scuba', 'astrophoto', 'surf', 'drone', 'camping', 'hike', 'fishing', 'paraglide', 'skydive', 'aviation'];
const HOME_Z = 1.45;   // 휴대폰 기준. PC(넓은 화면)는 homeZ()로 조금 크게
const store = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* */ } } };

// 다크: 같은 스타일의 색만 바꾼다(계기판 남색)
const inKR = (lng, lat) => lat > 32.8 && lat < 38.9 && lng > 124 && lng < 131.9;
// 다국어(window.__lang): 그 언어 이름(name:en·ja·zh·es)이 먼저, 없으면 영어·라틴 표기
const LBL = { en: 'name:en', ja: 'name:ja', zh: 'name:zh', es: 'name:es' }[window.__lang];
const labelExpr = (kr => LBL ? ['coalesce', ['get', LBL], ['get', 'name:en'], ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']] : kr ? ['coalesce', ['get', 'name:ko'], ['get', 'name']] : ['coalesce', ['get', 'name:ko'], ['get', 'name:en'], ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']]);
function paint(map, dark) {
  const cc = map.getCenter(), kr = inKR(cc.lng, cc.lat); map.__kr = kr;
  const P = dark
    ? { bg: '#2b2d30', land: '#2e3033', park: '#2c332c', water: '#15171a', road: '#46494c', road2: '#3b3e41', border: '#6a6e72', text: '#d0d0d0', halo: '#15171a', build: '#37393c' }   // 12-15 지구본이 우주 바탕(#070707)에 묻히지 않게 밝힘. 땅 바탕(bg)과 바다(water)는 반드시 다른 색(같으면 해안선이 사라짐)   // 12-15 다크 ② 중립 회색에 맞춤(남색 뺌)
    : { bg: '#eef2f0', land: '#e9eeec', park: '#dfe9e2', water: '#b8ced9', road: '#ffffff', road2: '#f6f8f7', border: '#9aa9ad', text: '#2c3c43', halo: '#f7f9f8', build: '#dde3e1' };
  const lays = map.getStyle().layers, base = lays.find(l => l.type === 'fill' && /water/.test(l.id))?.source;   // 바탕 지도 층만 다시 칠함(새 지도의 나라 테두리·금색 지역까지 회색으로 덮던 것, 12-20 한국)
  for (const l of lays) {
    try {
      const id = l.id;
      if (l.type !== 'background' && base && l.source !== base) continue;
      if (l.type === 'background') map.setPaintProperty(id, 'background-color', P.bg);
      else if (l.type === 'fill') map.setPaintProperty(id, 'fill-color', /water/.test(id) ? P.water : /park|wood|grass|landcover/.test(id) ? P.park : /building/.test(id) ? P.build : P.land);
      else if (l.type === 'line') map.setPaintProperty(id, 'line-color', /water|river|stream/.test(id) ? P.water : /boundary|admin/.test(id) ? P.border : /minor|service|path|track/.test(id) ? P.road2 : P.road);
      else if (l.type === 'symbol' && l.layout?.['text-field']) {
        map.setPaintProperty(id, 'text-color', /shield/.test(id) ? '#2c3c43' : /water|ocean|sea|marine/.test(id) ? (dark ? '#7d878d' : '#5a7f92') : P.text);
        map.setPaintProperty(id, 'text-halo-color', /shield/.test(id) ? 'rgba(0,0,0,0)' : P.halo);
        if (/name/.test(JSON.stringify(l.layout['text-field'])) && !/housenumber|ref/.test(id)) map.setLayoutProperty(id, 'text-field', fixBorder(labelExpr(kr)));
      }
    } catch { /* 스타일 층마다 속성이 달라도 넘어간다 */ }
  }
  try { map.setSky(dark ? { 'sky-color': '#070707', 'horizon-color': '#8a9298', 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0] } : { 'sky-color': '#cfe0e6', 'horizon-color': '#ffffff', 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0] }); } catch { /* */ }
}

// ---------- 판정 계산·글자 ----------
const fmt = x => (x == null ? '-' : Math.abs(x) >= 10 ? Math.round(x) : Math.round(x * 10) / 10);
const fmtIt = it => (it.num == null ? it.value : `${it.lim && it.num < 10 && it.lim.some(l => Math.abs(l - Math.round(it.num * 10) / 10) < 1e-9 && Math.abs(l - it.num) > 1e-9) ? it.num.toFixed(2) : fmt(it.num)}${it.unit || ''}`);
function keyItem(h) {
  if (h.blockedAt >= 0) return h.gates[h.blockedAt].items.find(x => x.level >= 3);
  const all = h.gates.flatMap(g => g.items), top = Math.max(...all.map(x => x.level));
  return all.filter(x => x.level === top).sort((a, b) => !!b.lim - !!a.lim)[0];
}
function limText(it, act) {
  if (!it?.lim || it.num == null) return ['좋음', '보통', '주의', '나쁨'][it?.level ?? 0];
  const [x, y, z] = it.lim, u = it.unit || '', sk = skillInfo(act.id).name;
  // 기준선 바로 위(12-13 평가 "0.04m 넘었다고 비권장"): 판정은 그대로, 표현으로 '살짝 넘음'을 알린다(예보 오차보다 작은 차이)
  const over = L => { const d = it.num - L; return d > 0 && d <= Math.max(Math.abs(L) * 0.05, 0.05) ? ` 살짝 넘음(+${+d.toFixed(2)}${u})` : ' 넘음'; };
  return it.num <= x ? `${sk} 기준 ${x}${u}까지 좋음` : it.num <= y ? `${sk} 기준 ${x}${u}${over(x)}` : it.num <= z ? `${sk} 기준 ${y}${u}${over(y)}` : `${sk} 기준 ${z}${u}${over(z)}`;
}
function gauge(it) {
  if (!it?.lim || it.num == null) return '';
  const [x, y, z] = it.lim, max = Math.max(z * 1.35, it.num * 1.05), pc = v => Math.max(0, Math.min(100, (v / max) * 100));
  return `<span class="hg" style="--x:${pc(x)}%;--y:${pc(y)}%;--z:${pc(z)}%;--v:${pc(it.num)}%"><em></em></span>`;
}
export function judgeFrom(data, act, p, force = false) {
  if (act.needsSea && !data.sea && !(p.sea === false && !p.custom && (p.acts || []).some(x => (act.matchActs || [act.id]).includes(x)))) return { noSea: true, data };   // 민물 포인트는 판정(12-10)
  let check = pointCheck(act, p, data);
  if (check.block && !(force && check.block === 'site')) return { blocked: check, data };
  if (check.block) check = { block: null, note: forcedNote(act) };
  const pl = { ...p, sea: data.sea, fresh: p.sea === false && !p.custom }, days = buildDays(act, data, pl);
  if (!days.length) return { none: true, data };
  const day = days.find(d => d.hours.some(h => h.ms + 3600e3 > Date.now())) || days[0];
  // 기준 시각은 상세 화면과 같게: 앞으로 남은 시간 중 가장 좋은 구간의 시작. '지금' 값은 따로(now) 두고 다르면 한 줄로 알린다.
  // (12-09: 지도 카드는 '지금 18시 부적합', 상세는 '19시 적합'으로 같은 장소 판정이 클릭 한 번에 뒤집혀 보였다)
  const ahead = day.hours.filter(h => h.ms + 3600e3 > Date.now()), best = ahead.length ? bestWindow(ahead) : day.best;
  const cur = ahead[0] && ahead[0].ms <= Date.now() ? ahead[0] : null;   // 지금 시각이 들어 있는 칸(밤 종목 낮 시간처럼 판정 구간 밖이면 없음)
  const now = cur, h = day.hours.find(x => x.ms === best.from) || ahead[0] || day.hours[0];
  return { data, days, day, h, now, best, check };
}

// 지구본 단추 그림: 실사 사진 대신, 지금 지구본과 같은 색(라이트/다크)으로 땅·바다만 칠한 작은 그림을 만든다(파일 7KB를 재료로 씀)
function themedGlobe(el, dark) {
  const im = new Image();
  im.onload = () => {
    const W = 128, H = 64, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H), px = d.data;
    const land = dark ? [46, 74, 88] : [250, 251, 250], sea = dark ? [12, 33, 49] : [178, 205, 216];
    for (let k = 0; k < px.length; k += 4) { const r = px[k], gg = px[k + 1], b = px[k + 2], water = b > r + 8 && b >= gg - 4; const col = water ? sea : land; px[k] = col[0]; px[k + 1] = col[1]; px[k + 2] = col[2]; }
    g.putImageData(d, 0, 0); el.style.backgroundImage = `url(${c.toDataURL()})`;
  };
  im.src = 'img/globe-tex.jpg';
}
// 지도 첫 화면 사용법 안내 글(6차: 자동으로 띄우지 않고 '사용법 다시 보기'에 글로 남김. 짚어 보기도 같은 글)
export const homeTour = () => [
  { title: '활동 고르기', text: '고른 활동의 포인트만 지도에 떠요. 여러 개 골라도 되고, 숫자는 포인트 수예요.' },
  { title: '포인트 누르기', text: '지구본을 돌리다가 점을 누르면 그 포인트의 날씨, 시기, 볼거리, 주의할 점이 나와요.' },
  { title: '검색', text: '지명·주소·좌표로 바로 찾을 수도 있어요. 등록 안 된 곳도 날씨는 볼 수 있어요.' },
  { title: '날씨 지도', text: '광해(밤하늘 밝기)·바다 상태·구름을 큰 지도로 볼 수 있어요.' },
  { title: innerWidth >= 760 ? '메뉴' : '아래 메뉴', text: '활동별 규정·장비·시뮬레이션은 "활동"에, 저장한 포인트는 "찜 목록"에 있어요.' },
];
export function mountHome(root, { loadPlace, places, dark, initial, onDetail, onCompare, fits, topRight = '', envHtml = null, fav = null }) {
  let act = activityById(initial?.act || store.get('ac:homeAct') || 'diving') || ACTIVITIES[0];
  // 여러 종목: 첫째가 대표(주소·자세히 보기), 나머지는 같은 장소에서 한 줄씩 함께 판정
  let acts = (store.get('ac:homeActs') || [act.id]).map(activityById).filter(Boolean);
  if (!acts.some(a => a.id === act.id)) acts = [act, ...acts];
  // 주소로 들어온 종목이 저장된 묶음에 없으면 그 종목 하나만(의도치 않은 여러 개 방지)
  if (initial?.act && !(store.get('ac:homeActs') || []).includes(initial.act)) acts = [act];
  acts = [act, ...acts.filter(a => a.id !== act.id)];
  let lastData = null;
  let resetGlobe = () => {};
  let cardDi = 0, nearMk = [];   /* 7안: 카드에서 고른 날짜 · 고른 점 근처 라벨 */
  let drawn = null;   /* 12-16: 마지막으로 그린 카드(장소·판정·폰/PC). 창 넓이가 760을 넘나들면 그 모양으로 다시 그린다 */
  let s5 = null;   /* 5차 지도 첫 화면 판(s5_map.js): 폰 아래 판 3단 · PC 왼쪽 판 */
  let state = 'globe', chosen = null, spinning = !reduce(), idleT, popup, marker, map, destroyed = false, req = 0;
  let camBusy = false;   /* 6차 perf: 장소로 날아가는 중(이때 그린 카드는 지도 여백을 건드리지 않는다) */
  root.innerHTML = `
    <div class="h2" data-state="globe">
      <div class="h2-map" id="h2map" aria-label="지구본. 끌어서 돌리고 눌러서 장소를 고릅니다"></div>
      <div class="h2-scrim" aria-hidden="true"></div>
      <a class="h2-logo logo" href="#/map" aria-label="GONOGO"><svg viewBox="-16 -16 315 72" class="logo-wm" aria-hidden="true" focusable="false"><path d="M33.4 8.8 A17.5 17.5 0 1 0 37.5 20 L21.0 20" fill="none" stroke="var(--fg)" stroke-width="5" stroke-linecap="butt" stroke-linejoin="miter"/><circle cx="67" cy="20" r="17.5" fill="none" stroke="var(--fg)" stroke-width="5"/><path d="M96.5 40 L96.5 2.5 L121.5 37.5 L121.5 0" fill="none" stroke="var(--fg)" stroke-width="5" stroke-linejoin="miter"/><circle cx="151" cy="20" r="17.5" fill="none" stroke="var(--fg)" stroke-width="5"/><path d="M211.4 8.8 A17.5 17.5 0 1 0 215.5 20 L199.0 20" fill="none" stroke="var(--fg)" stroke-width="5" stroke-linecap="butt" stroke-linejoin="miter"/><circle cx="254" cy="20" r="20" fill="var(--sig)" stroke="var(--sig)" stroke-width="0"/><line class="ray" x1="254.0" y1="-4.0" x2="254.0" y2="-12.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="266.0" y1="-0.8" x2="270.0" y2="-7.7" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="274.8" y1="8.0" x2="281.7" y2="4.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="278.0" y1="20.0" x2="286.0" y2="20.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="274.8" y1="32.0" x2="281.7" y2="36.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="266.0" y1="40.8" x2="270.0" y2="47.7" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="254.0" y1="44.0" x2="254.0" y2="52.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="242.0" y1="40.8" x2="238.0" y2="47.7" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="233.2" y1="32.0" x2="226.3" y2="36.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="230.0" y1="20.0" x2="222.0" y2="20.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="233.2" y1="8.0" x2="226.3" y2="4.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="242.0" y1="-0.8" x2="238.0" y2="-7.7" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/></svg></a><div class="gn-dd"></div><div class="gn-ddp" id="gn-ddp" role="dialog" aria-label="종목 고르기" hidden></div><section class="h2-hero"><h1>액티비티 포인트 찾기</h1><p class="lede">날씨, 시기, 볼거리, 주의할 점까지 한번에 알아보기</p><div class="h2-when-wrap"><button type="button" class="h2-when" data-when aria-haspopup="dialog">${ico('calendar-blank')}<span>언제 가요?</span></button><div class="h2-when-pop" hidden role="dialog" aria-label="여행 날짜"><label>가는 날<input type="date" data-wf></label><label>오는 날<input type="date" data-wt></label><div class="row"><button type="button" data-wclear>이번 주로</button><button type="button" class="go" data-wok>적용</button></div><small>16일 넘게 남은 날짜는 예보가 아니라 지난 5년 기록으로 봐요.</small></div></div></section>
      <div class="h2-ctl">
        <form class="h2-search" role="search" autocomplete="off"><label>${ico('magnifying-glass')}<input id="h2q" type="search" enterkeyhint="search" placeholder="지명·주소·좌표 (예: 울진, 우도, 33.25 126.56)"></label><ul class="h2-res" id="h2res" hidden></ul></form>
        <nav class="h2-acts" aria-label="종목"></nav>
      </div>
      <button class="h2-reset" hidden aria-label="지구본으로 돌아가기" title="지구본으로"><span class="gl" aria-hidden="true"></span></button><button class="h2-locate" type="button" aria-label="내 위치로" title="내 위치로">${ico('crosshair-simple')}</button>
      <div class="h2-top"><div class="h2-tools"><a class="h2-layer h2-tool" href="#/map/layers" title="광해·바다·구름을 크게 보는 날씨 지도">${ico('stack')}<span>날씨 지도</span></a><button class="h2-night h2-tool" type="button" aria-pressed="false" title="광해 지도(밤 위성 불빛) 켜고 끄기">${ico('lightbulb')}<span>광해 지도</span></button><button class="h2-safe h2-tool" type="button" aria-pressed="false" title="감압챔버·응급실 위치 켜고 끄기">${ico('first-aid')}<span>안전 시설</span></button><button class="h2-drone h2-tool" type="button" aria-pressed="false" title="드론 비행 장소(예전 드론 종목) 켜고 끄기">${ico('drone')}<span>드론 비행</span></button><button class="h2-nogo h2-tool" type="button" aria-pressed="false" title="금지·중단·여행 금지 권고 장소 켜고 끄기">${ico('prohibit')}<span>제한구역</span></button></div>${topRight}</div>
      <aside class="h2-sheet" aria-live="polite" aria-label="고른 장소의 판정"><button class="h2-grip" aria-label="크게/작게"></button><div class="h2-body" id="h2sheet"></div></aside>
    </div>`;
  const $ = s => root.querySelector(s), app = $('.h2');
  // 카드를 위로 밀면 머리(이름·태그)가 붙어 있는 채로 커서 판정 글씨를 반쯤 가렸다(12-10) → 밀었을 때는 이름 한 줄만
  // 카드 머리 접기(12-11 다시: 접히는 순간 머리 높이만큼 내용이 튀고, 문턱 근처에서 접힘·펼침이 번갈아 '팅기던' 것)
  // → 머리 높이만큼 내린 뒤에만 접고, 줄어든 높이만큼 스크롤을 되돌려 내용이 제자리에 있게. 펼침은 맨 위로 왔을 때만
  setTimeout(() => { const bd = root.querySelector('.h2-body'); if (bd) bd.addEventListener('scroll', () => {
    const h = bd.querySelector('.hs-head'); if (!h) return;
    if (!h.classList.contains('stuck')) { const a = h.offsetHeight; if (bd.scrollTop > a) { h.classList.add('stuck'); const d = a - h.offsetHeight; if (d > 0) bd.scrollTop -= d; } }
    else if (bd.scrollTop < 6) h.classList.remove('stuck');
  }, { passive: true }); }, 0);
  themedGlobe($('.h2-reset .gl'), dark());
  const wide = () => innerWidth >= 760;
  const cardW = () => Math.min(880, Math.max(720, innerWidth * 0.5));
  const sheetPad = () => (wide() ? { left: Math.min(cardW() + 32, innerWidth - 240), top: 60, right: 60, bottom: 0 } : { left: 0, top: 70, right: 0, bottom: ($('.h2-sheet').offsetHeight || 300) + 8 });
  // PC: 지구본 지름이 화면 높이의 약 62%가 되게(작은 노트북~큰 모니터 모두 비슷한 비율)
  const homeZ = () => (wide() ? Math.min(2.5, Math.max(HOME_Z, Math.log2((0.31 * innerHeight * 2 * Math.PI) / 512))) : HOME_Z - 0.05);   // 폰: 줄일 수 있는 가장 작은 크기가 기본
  const homePad = () => (s5 ? (wide() ? { left: s5.padLeft(), top: 56, right: 0, bottom: 0 } : { left: 0, top: 56, right: 0, bottom: s5.padBottom() }) : wide() ? { left: Math.max(innerWidth * 0.35, 600), top: 0, right: 0, bottom: 0 } : { left: 0, top: 150, right: 0, bottom: 170 });   /* 5차: 판이 차지한 쪽만 비움 */
  const fitsOne0 = (a, p) => fits ? fits(a, p) : (a.matchActs || [a.id]).some(x => (p.acts || []).includes(x));
  // 제한구역(12-11): 금지·중단·여행 금지 권고 장소는 평소 종목 점·개수에서 빼고, '제한구역' 칩을 켜면 제한구역'만' 회색 점으로 본다(다시 누르면 원래대로)
  let nogoOn = store.get('ac:homeNogo') === 1;
  let actsOff = store.get('ac:homeActsOff') === 1;
  if (store.get('ac:merge1221') !== 1) { actsOff = true; nogoOn = false; store.set('ac:homeActsOff', 1); store.set('ac:homeNogo', 0); store.set('ac:merge1221', 1); }   // 12-21 대표 '필터·판정 합치기': 예전 11종목 칩은 왼쪽 판에서 빠짐 → 처음 한 번 예전 점을 끄고, 드론·제한구역은 지도 메뉴 단추로만 켬   // 12-13: '전체 해제'는 진짜 전부 끔(제한구역이 꺼져 있으면 지도에 점이 없다)   // 12-11: 제한구역도 종목 칩 하나처럼. 종목을 다 끄고 제한구역만 켤 수 있다(그때 판정용 대표 종목은 안에만 남김)
  const fitsOne = (a, p) => !noJudge(p) && fitsOne0(a, p);
  const nogoOf = list => places.filter(p => inNogo(p) && list.some(a => fitsOne0(a, p)));
  const fitsAct = p => fitsOne(act, p);
  const fitsAny = p => acts.some(a => fitsOne(a, p));
  // 점 색: 고른 종목 중 이곳에서 되는 게 하나면 그 종목 색, 둘 이상이면 겹침 색(흰색) 하나로
  const spotsGeo = () => ({ type: 'FeatureCollection', features: places.filter(p => (!actsOff && fitsAny(p)) || (nogoOn && inNogo(p))).map(p => { const m = acts.filter(a => fitsOne(a, p)); return { type: 'Feature', geometry: { type: 'Point', coordinates: [p.lon, p.lat] }, properties: { id: p.id, color: noJudge(p) ? '#8a8f98' : m.length > 1 ? MULTI_COLOR : (ACT_COLOR[m[0]?.id] || '#35d0c4'), multi: m.length > 1 ? 1 : 0 } }; }) });
  const areasGeo = () => ({ type: 'FeatureCollection', features: places.filter(p => p.kind === 'area' && !actsOff && fitsAny(p)).map(p => { const m = acts.filter(a => fitsOne(a, p)); return areaPolygon(p, { color: m.length > 1 ? MULTI_COLOR : (ACT_COLOR[m[0]?.id] || '#35d0c4') }); }) });
  const refreshSpots = () => { map?.getSource('spots')?.setData(spotsGeo()); map?.getSource('areas')?.setData(areasGeo()); };

  // 칩 줄이 옆으로 넘치면 넘친 쪽 끝만 은은하게 흐리게(뚝 잘려 보이지 않게)
  const actsFade = () => { const el = $('.h2-acts'); if (!el) return; const over = el.scrollWidth - el.clientWidth > 2; el.classList.toggle('fade-l', over && el.scrollLeft > 2); el.classList.toggle('fade-r', over && el.scrollLeft < el.scrollWidth - el.clientWidth - 2); };
  // ---------- 종목 ----------
  addEventListener('gonogo:waiting', () => { if ($('.h2-acts')?.isConnected) drawActs(); });
  const drawActs = () => {
    const on = id => !actsOff && acts.some(a => a.id === id);
    const allOn = SHOW.every(id => on(id));
    $('.h2-acts').innerHTML = `<button type="button" class="all-btn" data-all aria-pressed="${allOn}" aria-label="${allOn ? '전체 해제' : '전체 선택'}" title="${allOn ? '전체 해제' : '전체 선택'}">${ico(allOn ? 'x-circle' : 'check-circle')}<span>${allOn ? '전체 해제' : '전체 선택'}</span></button>` + SHOW.map(id => activityById(id)).filter(Boolean).map(a => `<button data-act="${a.id}" class="${on(a.id) ? 'on' : ''}${a.id === act.id && acts.length > 1 ? ' main' : ''}" aria-pressed="${on(a.id)}" style="--ac:${ACT_COLOR[a.id] || 'var(--accent)'}"><i class="ad" aria-hidden="true"></i>${ico(a.icon)}${esc(a.short)}<small class="cnt" aria-label="장소 ${places.filter(p => fitsOne(a, p)).length}곳">${places.filter(p => fitsOne(a, p)).length}</small></button>`).join('')
      + (() => { const all = places.filter(p => inNogo(p)).length; return all ? `<button type="button" data-nogo class="nogo${nogoOn ? ' on' : ''}" aria-pressed="${nogoOn}"><i class="ad" aria-hidden="true"></i>${ico('prohibit')}제한구역<small class="cnt">${all}</small></button>` : ''; })()
      + (actsOff ? (nogoOn ? `<span class="h2-acts-hint"><b>제한구역 ${places.filter(p => inNogo(p)).length}곳</b> · <a href="#/nogo">목록으로 보기</a></span>` : '<span class="h2-acts-hint"><b>종목을 골라 주세요</b> · 지금은 지도에 점이 없습니다</span>') : '')
      + (actsOff ? '' : `<span class="h2-acts-hint"><b>점 ${places.filter(p => fitsAny(p) || (nogoOn && inNogo(p))).length}곳</b>${(() => { const w = window.__waitIds ? places.filter(fitsAny).filter(p => window.__waitIds.has(p.id)).length : 0; return w ? ` · <a class="h2-wait" href="#/together/photos">사진 보내 주실 곳 ${w}곳</a>` : ''; })()} · ${acts.length > 1 ? `종목 ${acts.length}개 · <i class="ad multi"></i>흰 점은 여러 종목이 되는 곳` : '여러 개 고를 수 있어요'}</span>`);
    // 전체 선택 ↔ 전체 해제(해제하면 지금 보던 대표 종목 하나만 남긴다 — 종목이 하나도 없으면 판정할 게 없어서)
    $('.h2-acts [data-all]').onclick = () => {
      const wasAll = SHOW.every(id => on(id));
      actsOff = wasAll; store.set('ac:homeActsOff', wasAll ? 1 : 0);   // 전체 해제 = 진짜 전부 끔(판정용 대표 종목은 안에만 남긴다)
      acts = wasAll ? [act] : SHOW.map(id => activityById(id)).filter(Boolean);
      if (!acts.some(x => x.id === act.id)) act = acts[0];
      store.set('ac:homeActs', acts.map(x => x.id)); store.set('ac:homeAct', act.id);
      drawActs(); refreshSpots(); applyAct();
      if (chosen && state === 'place') show(chosen, 'none');
    };
    $('.h2-acts').querySelectorAll('[data-nogo]').forEach(b => b.onclick = () => {   // 제한구역 칩: 다른 종목 칩처럼 켜고 끔. 종목이 다 꺼진 채 이것까지 끄면 대표 종목으로 돌아감
      nogoOn = !nogoOn;
      store.set('ac:homeNogo', nogoOn ? 1 : 0); store.set('ac:homeActsOff', actsOff ? 1 : 0); drawActs(); refreshSpots(); });
    $('.h2-acts').querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
      const a = activityById(b.dataset.act);
      if (actsOff) { actsOff = false; acts = [a]; act = a; }   // 제한구역만 보던 중: 누른 종목부터 다시
      else if (on(a.id)) {
        if (acts.length === 1) actsOff = true;   // 마지막 종목을 끄면 전부 꺼짐(제한구역이 켜져 있으면 제한구역만)
        else { acts = acts.filter(x => x.id !== a.id); if (act.id === a.id) act = acts[0]; }
      }
      else acts = [...acts, a];
      store.set('ac:homeActsOff', actsOff ? 1 : 0);
      store.set('ac:homeActs', acts.map(x => x.id)); store.set('ac:homeAct', act.id);
      drawActs(); refreshSpots(); applyAct();
      if (chosen) { if (state === 'place') history.replaceState({ home: 1 }, '', `#/map/p/${encodeURIComponent(chosen.id)}/${act.id}`); show(chosen, 'none'); }
    });
    requestAnimationFrame(actsFade);
    drawDD();
    syncTools();
  };
  // 12-21: 지도 메뉴 '드론 비행'·'제한구역' = 숨긴 예전 칩 줄의 같은 단추를 대신 누름(켜고 끄는 규칙·저장·지도 다시 그리기는 그쪽 그대로)
  const syncTools = () => { const d = $('.h2-drone'), n = $('.h2-nogo'), dOn = !actsOff && acts.some(a => a.id === 'drone');
    if (d) { d.classList.toggle('on', dOn); d.setAttribute('aria-pressed', dOn); }
    if (n) { n.hidden = !$('.h2-acts [data-nogo]'); n.classList.toggle('on', nogoOn); n.setAttribute('aria-pressed', nogoOn); } };
  /* 5차 9: PC 위 막대 '종목 ▾' 펼침 판. 장소 카드가 열려 왼쪽 칩 줄이 안 보일 때 막대에 [종목 N ▾] + 고른 칩(×로 빼기).
     판 칩·× 는 왼쪽 칩 줄(.h2-acts)의 같은 단추를 눌러서 바꾼다(켜고 끄는 규칙·저장·지도 다시 그리기는 그쪽 그대로) */
  let ddHit = false;   /* 판 칩이 왼쪽 칩 줄 단추를 대신 누르는 중(그 클릭으로 판이 닫히지 않게) */
  const ddBtn = (b, attrs, keepPressed = false) => { const c = b.cloneNode(true); c.classList.add('act'); c.classList.remove('main', 'all-btn');
    ['data-act', 'data-nogo', 'data-all', 'title', ...(keepPressed ? [] : ['aria-pressed'])].forEach(x => c.removeAttribute(x));
    for (const [k, v] of Object.entries(attrs)) c.setAttribute(k, v);
    c.querySelector('small.cnt')?.classList.add('n'); return c; };
  function drawDD() {
    const dd = $('.gn-dd'), pnl = $('.gn-ddp'); if (!dd || !pnl) return;
    const src = [...$('.h2-acts').querySelectorAll('button[data-act], button[data-nogo]')], on = src.filter(b => b.classList.contains('on'));
    const acts0 = src.filter(b => b.dataset.act), open = !pnl.hidden, all = acts0.length > 0 && acts0.every(b => b.classList.contains('on')), show = all ? on.filter(b => !b.dataset.act) : on.slice(0, 3);   /* 전체 = 종목 11개 모두(제한구역은 따로 칩) */
    const key = b => (b.dataset.act ? `data-act="${b.dataset.act}"` : 'data-nogo');
    const name = b => [...b.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim();
    dd.innerHTML = `<button type="button" class="act dd-b" aria-expanded="${open}" aria-controls="gn-ddp">${ico('squares-four')}<span>종목</span> <b>${on.length}</b>${ico('caret-down')}</button><div class="picked"></div>`;
    const pk = dd.querySelector('.picked');
    if (all) pk.insertAdjacentHTML('beforeend', `<button type="button" class="act on" data-pick-all>${ico('check-circle')}<span>전체</span>${ico('x')}</button>`);
    show.forEach(b => { const c = ddBtn(b, { 'data-pick': key(b), 'aria-label': `${name(b)} 빼기` }); c.insertAdjacentHTML('beforeend', ico('x')); pk.appendChild(c); });
    if (on.length > 3 && !all) pk.insertAdjacentHTML('beforeend', `<span class="more-n">외 ${on.length - 3}</span>`);
    pnl.innerHTML = '<div class="ddh"><b>종목 고르기<small>여러 개 고를 수 있어요</small></b></div><div class="ddg"></div>';
    const allB = $('.h2-acts [data-all]'); if (allB) pnl.querySelector('.ddh').appendChild(ddBtn(allB, { 'data-ddall': '' }));
    src.forEach(b => pnl.querySelector('.ddg').appendChild(ddBtn(b, { 'data-ddk': key(b) }, true)));
    const hit = k => { ddHit = true; try { $(`.h2-acts button[${k}]`)?.click(); } finally { ddHit = false; } };
    pnl.querySelectorAll('[data-ddk]').forEach(b => b.onclick = e => { e.stopPropagation(); hit(b.dataset.ddk); });
    pnl.querySelector('[data-ddall]')?.addEventListener('click', e => { e.stopPropagation(); hit('data-all'); });
    pk.querySelectorAll('[data-pick]').forEach(b => b.onclick = e => { e.stopPropagation(); hit(b.dataset.pick); });
    pk.querySelector('[data-pick-all]')?.addEventListener('click', e => { e.stopPropagation(); hit('data-all'); });
    dd.querySelector('.dd-b').onclick = e => { e.stopPropagation(); ddOpen(pnl.hidden); };
    placeDD();
  }
  const placeDD = () => { const dd = $('.gn-dd'), top = $('.h2-top'), pnl = $('.gn-ddp'); if (!dd || innerWidth < 760) return;
    const t = top?.getBoundingClientRect(); if (t?.width) dd.style.right = `${Math.round(innerWidth - t.left + 12)}px`;
    if (!pnl.hidden) { const r = dd.querySelector('.dd-b').getBoundingClientRect(); pnl.style.left = `${Math.max(8, Math.min(r.left, innerWidth - pnl.offsetWidth - 8))}px`; } };
  const ddOpen = v => { const pnl = $('.gn-ddp'), b = $('.gn-dd .dd-b'); if (!pnl) return; pnl.hidden = !v; b?.setAttribute('aria-expanded', v); placeDD(); };
  document.addEventListener('click', e => { const pnl = $('.gn-ddp'); if (pnl && !pnl.hidden && !pnl.contains(e.target) && !$('.gn-dd')?.contains(e.target) && !ddHit) ddOpen(false); });
  // 12-22 대표 '빈 곳 눌러 뜬 위치 정보를 끄려고 Esc를 누르면 고른 지역이 뒤로 감': 지도 말풍선(이름 없는 지점·이동 등)이 떠 있으면 Esc는 그것만 닫는다
  addEventListener('keydown', e => { if (e.key !== 'Escape' || /INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) return; const pops = [...document.querySelectorAll('.maplibregl-popup')]; if (!pops.length) return; e.stopImmediatePropagation(); e.preventDefault(); pops.forEach(pp => { const b = pp.querySelector('.maplibregl-popup-close-button'); if (b) b.click(); else pp.remove(); }); document.querySelectorAll('.pick-pin').forEach(m => m.closest('.maplibregl-marker')?.remove()); }, true);
  addEventListener('keydown', e => { const pnl = $('.gn-ddp'); if (e.key === 'Escape' && pnl && !pnl.hidden) { e.stopImmediatePropagation(); ddOpen(false); $('.gn-dd .dd-b')?.focus(); } }, true);   /* Esc 는 판만 닫음(카드는 그대로) */
  addEventListener('resize', placeDD);
  new MutationObserver(() => { if (app.dataset.state === 'globe') ddOpen(false); else setTimeout(placeDD, 60); }).observe(app, { attributes: true, attributeFilter: ['data-state'] });
  drawActs();
  /* 5차 13: 폰 지도 출처 한 줄은 아래 검색·종목 묶음 바로 위(묶음 높이가 바뀌면 따라감) */
  if (window.ResizeObserver) new ResizeObserver(() => { const c = $('.h2-ctl'); if (c) app.style.setProperty('--ctl-h', `${Math.round(c.offsetHeight)}px`); }).observe($('.h2-ctl'));
  $('.h2-acts').addEventListener('scroll', () => requestAnimationFrame(actsFade), { passive: true });
  addEventListener('resize', actsFade);
  new MutationObserver(() => setTimeout(actsFade, 50)).observe(app, { attributes: true, attributeFilter: ['data-state'] });
  // "어떤 활동 하세요?" 카드: 아직 안 본 사람에게 한 번. 고른 활동의 장소만 지도에 켜 준다. 장소 주소로 바로 들어온 경우엔 띄우지 않는다.
  if ((!initial && !store.get('ac:welcomed') && !worldOn()) || /[?&]intro\b/.test(location.search)) {   // 12-21 대표 '이젠 없애야': 새 지구본엔 '어디 가세요?' 입구가 있어서 첫 활동 묻기 창은 안 띄움(종목은 위 '종목' 버튼). ?intro 로는 여전히 볼 수 있음   // 아직 못 본 사람은 한 번(기존 사용자 포함). 주소에 ?intro를 붙이면 언제든 다시 보기
    const pick = new Set();
    const w = document.createElement('div'); w.className = 'h2-welcome'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 'h2wt');
    w.innerHTML = `<div class="hw-card">
      <button type="button" class="hw-x" data-x aria-label="닫기" title="닫기">${ico('x')}</button>
      <h2 id="h2wt">어떤 활동 하세요?</h2>
      <p>고른 활동의 장소만 지도에 보여 드려요. 여러 개 골라도 되고, 나중에 언제든 바꿀 수 있어요.</p>
      <div class="hw-grid">${SHOW.map(activityById).filter(Boolean).map(a => `<button type="button" data-w="${a.id}" aria-pressed="false" style="--ac:${ACT_COLOR[a.id] || 'var(--accent)'}">${ico(a.icon)}<span>${esc(a.short)}</span></button>`).join('')}</div>
      <button type="button" class="hw-go" disabled>골라 주세요</button>
      <div class="hw-alt"><button type="button" data-all>아직 안 해요, 구경만 할게요</button><button type="button" data-none>제 활동은 여기 없어요</button></div>
    </div>`;
    app.appendChild(w);
    /* 6차: 고르기 창이 첫 화면 제목·소개를 가리지 않게. PC = 왼쪽 판 오른쪽만 덮음, 폰 = 아래 판(소개 줄) 위까지만 덮음 */
    const fitW = () => { if (!w.isConnected) return removeEventListener('resize', fitW); const pn = $('.s5p')?.getBoundingClientRect(), st = $('.s5-strip')?.getBoundingClientRect();
      w.style.left = wide() && pn?.width ? `${Math.round(pn.right)}px` : ''; w.style.bottom = !wide() && st?.height ? `${Math.max(0, Math.round(innerHeight - st.top))}px` : ''; };
    fitW(); requestAnimationFrame(fitW); setTimeout(fitW, 600); addEventListener('resize', fitW);
    requestAnimationFrame(() => w.classList.add('in'));
    const go = w.querySelector('.hw-go');
    const sync = () => { go.disabled = !pick.size; go.textContent = pick.size ? `${pick.size}개로 시작하기` : '골라 주세요'; };
    w.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { const id = b.dataset.w; pick.has(id) ? pick.delete(id) : pick.add(id); b.classList.toggle('on', pick.has(id)); b.setAttribute('aria-pressed', pick.has(id)); sync(); });
    const finish = ids => {
      store.set('ac:welcomed', 1);
      setTimeout(() => (/[?&]intro\b/.test(location.search) ? runTour() : dispatchEvent(new CustomEvent('gonogo:welcomed'))), 450);   /* 6차: 5단계 안내는 자동으로 띄우지 않고 지도 위 한 줄 안내만(?intro 시연과 '사용법 다시 보기'에서만 짚어 줌) */
      if (ids?.length) { acts = ids.map(activityById).filter(Boolean); act = acts[0]; store.set('ac:homeActs', acts.map(x => x.id)); store.set('ac:homeAct', act.id); drawActs(); refreshSpots(); applyAct(); }
      w.classList.remove('in'); setTimeout(() => w.remove(), 350);
    };
    go.onclick = () => finish([...pick]);
    w.querySelector('[data-all]').onclick = () => finish(SHOW);
    w.querySelector('[data-none]').onclick = () => { w.querySelector('.hw-alt').innerHTML = '<p class="hw-note">알려 주셔서 고마워요. 활동은 계속 늘려 갈게요. 지금은 전체 장소를 보여 드릴게요.</p>'; setTimeout(() => finish(SHOW), 1600); };
    w.addEventListener('keydown', e => { if (e.key === 'Escape') finish(null); });
    /* 12-17(피드백: 첫 창이 지도를 막고 '구경만'을 눌러야 닫힘): 닫기 단추·바깥 누르기로도 닫힌다(Esc 와 같음: 고르지 않고 지도로) */
    w.addEventListener('click', e => { if (e.target === w || e.target.closest('[data-x]')) finish(null); });
    setTimeout(() => w.querySelector('[data-w]')?.focus({ preventScroll: true }), 400);
  }
  // 사용법 안내: 활동 카드 다음에 한 번(또는 ?intro). 지구본 위 실제 단추들을 차례로 가리킨다.
  function runTour() {
    if (destroyed) return;
    const globeSpot = () => {   // 지금 화면에 보이는 지구본 전체(가운데·반지름을 지도에서 읽음). 확대돼 있으면 지도 영역 전체
      const el = $('#h2map').getBoundingClientRect();
      if (map && map.getZoom() < 3) { const c = map.project(map.getCenter()), r = 512 * 2 ** map.getZoom() / (2 * Math.PI) + 6, cx = el.left + c.x, cy = el.top + c.y; return { left: cx - r, top: cy - r, width: r * 2, height: r * 2, right: cx + r, bottom: cy + r }; }
      return { left: el.left + 12, top: el.top + 80, width: el.width - 24, height: el.height - 260, right: el.right - 12, bottom: el.bottom - 180 };
    };
    const sel = ['.h2-acts', null, '.h2-search', '.h2-top .h2-layer', '.tabbar'];   /* 12-15: 날씨 지도 = 폰·PC 모두 맨 윗줄 막대의 첫 칸 */
    startTour(homeTour().map((t, i) => (i === 1 ? { ...t, rect: globeSpot, round: true, pad: 0, tip: 'auto' } : i === 4 ? { ...t, sel: sel[i], pad: 4 } : { ...t, sel: sel[i] })), { onDone: () => { store.set('ac:toured', 1); alertHintOnce(); } });
  }
  /* 6차: 고르기를 이미 한 사람에게도 5단계 안내를 자동으로 띄우지 않는다(전에는 여기서 1.2초 뒤 띄움) */
  // 종목에 따라 바뀌는 지도: 별 사진이면 밤의 지구
  // 밤 지구본(밤 위성 불빛 + 보라 점): 별 사진 하나만 골랐을 때 저절로. 섞어 고르면 보통 지구본이고 "밤 불빛" 단추로 켠다.
  // 광해 범례는 '언제 가요?' 버튼 바로 아래(PC·모바일)(제목 크기가 화면마다 달라 고정 위치면 겹친다)
  // 광해 안내 줄은 뺐다(12-13 "거슬린다"). PC 검색·종목 묶음 자리 맞추기만 남김
  const placeLegend = () => { const lg = $('.h2-legend'), h = $('.h2-hero'); if (!h) return; const t = h.offsetTop + h.offsetHeight + (innerWidth >= 760 ? 8 : 18); if (lg) { lg.style.top = `${t}px`; lg.style.transformOrigin = `0 ${h.offsetTop - t}px`; }
    // PC: 검색·종목 묶음은 범례 자리(켜져 있든 아니든)까지 비우고 그 아래에. 제목 줄이 길어져도 안 겹치게
    if (innerWidth >= 760) { const ct = Math.max(170, t + (lg?.offsetHeight || 0) + 20); /* 12-15: 제목이 작아져서 최소 300 → 170(여행 날짜와 검색칸 사이가 벌어지던 것) */ app.style.setProperty('--ctl-top', `${ct}px`); app.style.setProperty('--ctl-origin', `0 ${h.offsetTop - ct}px`); }
  };
  // 설명 줄은 무조건 한 줄, 제목 폭을 넘지 않게(넘으면 글씨를 줄인다). 윗줄도 같은 크기
  let fitBusy = false;
  const fitLede = () => { if (fitBusy) return; fitBusy = true; try { fitLede0(); } finally { fitBusy = false; } };
  const fitLede0 = () => { const l = $('.h2-hero .lede'), t = $('.h2-hero h1'); if (!l || !t || app.classList.contains('zoomed')) return;
    if (app.classList.contains('s5')) { l.style.fontSize = t.style.fontSize = t.style.maxWidth = l.style.whiteSpace = l.style.maxWidth = ''; return; }   /* 5차: 제목은 판 안 고정 크기(맞추기 없음) */   /* 확대 중엔 묶음이 축소돼 있어 재지 않는다 */
    l.style.fontSize = t.style.fontSize = t.style.maxWidth = '';   // 12-15: 앞 주석에 먹혀 꺼져 있던 초기화(윗줄 .eyebrow 는 지운 요소라 뺌)
    const w = el => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width; };
    // 제목도 한 줄: 오른쪽 단추(광해 지도 등)와 같은 높이에 걸치면 그 앞까지만 쓰고, 넘치면 글씨를 줄인다(언어마다 길이가 달라서)
    // 12-15: 폰은 제목 묶음 오른쪽(.h2-hero right)이 지구본·내 위치 단추 기둥 앞에서 끝나므로 묶음 폭이 곧 쓸 수 있는 폭
    const tr0 = t.getBoundingClientRect(), lr0 = l.getBoundingClientRect(), hr = $('.h2-hero').getBoundingClientRect(); let room = Math.min(app.getBoundingClientRect().right - 12, hr.right) - tr0.left;
    // 제목~설명 줄 높이에 걸친 오른쪽 단추들(맨 윗줄 막대·지구본·내 위치) 앞까지가 쓸 수 있는 폭
    app.querySelectorAll('.h2-top, .h2-tools, .h2-reset:not([hidden]), .h2-locate').forEach(b => { const r = b.getBoundingClientRect(); if (r.width && r.bottom > tr0.top + 4 && r.top < lr0.bottom - 2 && r.left > tr0.left) room = Math.min(room, r.left - tr0.left - 10); });
    t.style.maxWidth = ''; t.style.whiteSpace = 'nowrap';   // 한 줄로 폈을 때 길이로 잰다
    const tw = w(t); t.style.whiteSpace = '';
    if (tw > room && room > 80) {   // 한 줄로 줄여 보고, 20px 아래로 가야 하면(일본어처럼 긴 제목) 20px 로 두 줄
      const fs = Math.floor(parseFloat(getComputedStyle(t).fontSize) * room / tw);
      if (fs >= 20) t.style.fontSize = `${fs}px`; else { t.style.fontSize = '20px'; t.style.maxWidth = `${Math.round(room)}px`; }
    }
    l.style.whiteSpace = l.style.maxWidth = '';
    const lim = room, lw = w(l), k = lim / lw;   // 12-15: 제목이 작아져서(폰 24px) 설명 줄은 제목 폭이 아니라 묶음 폭까지 쓴다
    if (k < 1) {   // 한 줄로 줄이되 12px 아래로는 안 줄인다. 그래도 길면(긴 언어) 두 줄로 접는다
      const f0 = parseFloat(getComputedStyle(l).fontSize), f = Math.max(12, Math.floor(f0 * k * 10) / 10);
      l.style.fontSize = `${f}px`;
      if (f === 12 && w(l) > lim + 1) { l.style.whiteSpace = 'normal'; l.style.maxWidth = `${Math.round(room)}px`; }
    } };
  // 12-15: 날씨 지도·광해 지도·안전 시설은 .h2-top 안의 .h2-tools 묶음으로 옮겼다 → 예전 placeLayer/placeSafe(자바스크립트로 자리 잡기)는 뺐다.
  //  폰: 묶음이 풀려(display: contents) 맨 윗줄 한 막대의 앞 3칸. PC: 오른쪽 위 글자 있는 세로 3줄 판(CSS).
  // 지구본·내 위치 둥근 단추는 CSS로 막대 바로 아래 오른쪽(폰) / 세로 3줄 판 바로 아래(PC)에 고정
  addEventListener('resize', fitLede); document.fonts?.ready.then(fitLede); requestAnimationFrame(fitLede);
  addEventListener('i18n-ready', () => setTimeout(() => { fitLede(); placeLegend(); }, 30));   // 번역이 글을 바꾼 뒤 다시 맞춤
  // 제목·설명 글이 바뀌면(번역 등) 다시 맞추고, 단추 자리가 늦게 잡히는 경우를 위해 몇 번 더
  new MutationObserver(() => requestAnimationFrame(fitLede)).observe($('.h2-hero'), { subtree: true, childList: true, characterData: true });
  [400, 1200, 3000].forEach(ms => setTimeout(fitLede, ms));
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => requestAnimationFrame(fitLede)); [$('.h2-top')].forEach(x => x && ro.observe(x)); }   // 설명 줄은 지켜보지 않는다(맞추기가 서로를 다시 부르는 고리가 생김)
  // PC: 위쪽 메뉴(탭) 폭은 언어·칸 수에 따라 달라진다 → 레이어·언어·화면모드 단추를 메뉴 왼쪽에 붙인다
  const placeTop = () => { const tb = document.querySelector('body.is-home .tabbar'), top = $('.h2-top'); if (!top) return;
    if (innerWidth < 760 || !tb) { top.style.right = ''; return; }
    const r = tb.getBoundingClientRect(); if (r.width) top.style.right = `${Math.round(innerWidth - r.left + 8)}px`; };
  addEventListener('resize', placeTop); addEventListener('i18n-ready', () => setTimeout(placeTop, 40)); [0, 300, 1200, 3000].forEach(ms => setTimeout(placeTop, ms));
  if (window.ResizeObserver) { const tb = document.querySelector('.tabbar'); if (tb) new ResizeObserver(() => placeTop()).observe(tb); }
  addEventListener('resize', placeLegend); document.fonts?.ready.then(placeLegend); if (window.ResizeObserver) new ResizeObserver(() => placeLegend()).observe($('.h2-hero'));
  let nightPick = store.get('ac:homeNight') ?? null;   /* null = 종목에 따라 저절로(별 사진 하나만 골랐을 때만 켬), true/false = 사용자가 단추로 직접 고름(이 기기에 기억). 6차(12-16 사용자): 저절로 켜지는 건 별 사진 하나일 때만 */
  const autoNight = () => acts.length === 1 && acts[0].id === 'astrophoto';
  let safeOn = false;   // 지구본 '안전 시설' 단추
  function applyAct() {
    const night = nightPick ?? autoNight();
    if (state !== 'place') clearNear();   /* 6차: 고른 장소가 풀린 뒤 종목을 바꾸거나 전체 해제해도 근처·응급실 표시가 남던 것 */
    if (safeOn && map) safetyGlobe(map, true, acts.map(x => x.id));
    app.classList.toggle('night', night);
    placeLegend();
    const nb = $('.h2-night'); nb.classList.toggle('on', night); nb.setAttribute('aria-pressed', night);
    if (!map?.getLayer('lights')) return;
    const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#35d0c4';
    map.setLayoutProperty('lights', 'visibility', night ? 'visible' : 'none');
    map.setPaintProperty('spots', 'circle-color', night ? '#b9a3ff' : ['get', 'color']);
    map.setPaintProperty('spots-glow', 'circle-color', night ? '#b9a3ff' : ['get', 'color']);
    // 라이트 화면에서 밤 지구본을 켜면 어두운 글자가 검은 땅에 묻힌다 → 글자를 밝게. 끄면 원래 색으로.
    if (night && !dark()) { for (const l of map.getStyle().layers) if (l.type === 'symbol' && l.layout?.['text-field'] && !/shield/.test(l.id)) try { map.setPaintProperty(l.id, 'text-color', '#e6eef2'); map.setPaintProperty(l.id, 'text-halo-color', '#0a1118'); } catch { /* */ } app.dataset.nightLabels = '1'; }
    else if (app.dataset.nightLabels) { delete app.dataset.nightLabels; paint(map, dark()); }
  }
  // 여행 날짜(언제 가요?): 하루 또는 범위. 저장해 두고 카드에서 '지난 기록'으로 그 시기를 알려 준다.
  const whenBtn = $('[data-when]'), whenPop = $('.h2-when-pop');
  const whenLabel = () => { const t = getTrip(); whenBtn.querySelector('span').textContent = t ? tripLabel(t) : '여행 날짜'; whenBtn.classList.toggle('on', !!t); };
  whenLabel();
  addEventListener('ac:trip', () => { whenLabel(); if (chosen && state === 'place') { chosen._tripDone = 0; show(chosen, 'none'); } });   // 12-22 검색칸 옆 달력에서 바꿔도 열린 카드가 새 날짜로
  whenBtn.onclick = e => { e.stopPropagation(); const t = getTrip(); $('[data-wf]').value = t?.from || ''; $('[data-wt]').value = t?.to || ''; whenPop.hidden = !whenPop.hidden; };
  $('[data-wf]').onchange = e => { const to = $('[data-wt]'); if (!to.value || to.value < e.target.value) to.value = e.target.value; to.min = e.target.value; };
  const whenApply = t => { setTrip(t); whenPop.hidden = true; };
  $('[data-wok]').onclick = () => { const f = $('[data-wf]').value, t = $('[data-wt]').value || f; whenApply(f ? { from: f, to: t < f ? f : t } : null); };
  // '이번 주로'(12-13 평가: 눌러도 아무 날짜가 안 들어감): 오늘부터 6일 뒤까지로 맞춘다
  $('[data-wclear]').onclick = () => { const d = n => { const x = new Date(); x.setDate(x.getDate() + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; }; whenApply({ from: d(0), to: d(6) }); };
  document.addEventListener('click', e => { if (!whenPop.hidden && !e.target.closest('.h2-when-wrap')) whenPop.hidden = true; });
  // 내 위치: 브라우저에 한 번 묻고 그 자리로 날아간다(위치는 저장·전송하지 않고 이 화면에서만 쓴다)
  let meMarker = null;
  $('.h2-locate').onclick = () => {
    const b = $('.h2-locate');
    if (!navigator.geolocation) { b.title = '이 브라우저는 위치를 지원하지 않아요'; return; }
    b.classList.add('busy');
    navigator.geolocation.getCurrentPosition(pos => {
      b.classList.remove('busy');
      const ll = [pos.coords.longitude, pos.coords.latitude];
      if (!meMarker) { const el = document.createElement('div'); el.className = 'me-dot'; meMarker = new maplibregl.Marker({ element: el }).setLngLat(ll).addTo(map); } else meMarker.setLngLat(ll);
      map.flyTo({ center: ll, zoom: Math.max(map.getZoom(), 8.5), pitch: 0, bearing: 0, duration: reduce() ? 0 : 1800, essential: true });
    }, () => { b.classList.remove('busy'); b.classList.add('denied'); b.title = '위치 권한이 꺼져 있어요(브라우저 설정에서 허용)'; setTimeout(() => b.classList.remove('denied'), 1500); }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 });
  };
  { const sb = $('.h2-safe');
    sb.onclick = () => { safeOn = !safeOn; sb.classList.toggle('on', safeOn); sb.setAttribute('aria-pressed', safeOn); if (map) safetyGlobe(map, safeOn, acts.map(x => x.id)); };
    const again = () => { if (safeOn && map && !map.getSource('sf')) safetyGlobe(map, true, acts.map(x => x.id)); };
    setTimeout(() => map?.on('styledata', again), 1500); }
  $('.h2-night').onclick = () => { nightPick = !(nightPick ?? autoNight()); store.set('ac:homeNight', nightPick); applyAct(); };
  $('.h2-drone').onclick = () => { const on = !actsOff && acts.some(a => a.id === 'drone');
    if (on && acts.length > 1) { acts = [activityById('drone')]; act = acts[0]; }   // 다른 예전 종목이 같이 켜져 있던 기기: 드론만 남기고 끔
    $('.h2-acts [data-act="drone"]')?.click(); };
  $('.h2-nogo').onclick = () => { $('.h2-acts [data-nogo]')?.click(); };
  if (initial?.place) { state = 'place'; app.dataset.state = 'place'; $('#h2sheet').innerHTML = `<div class="hs-sk"><span></span><span></span><span></span></div>`; }

  // ---------- 지도 ----------
  loadLib().then(() => {
    if (destroyed) return;
    wireMapI18n(); map = new maplibregl.Map({ container: $('#h2map'), style: STYLE, fadeDuration: 0, pixelRatio: weakPc() ? 1 : Math.min(devicePixelRatio || 1, 2), maxTileCacheSize: 400,   // 12-22: 약한 PC는 지도를 1배로 그림(그리는 양 1/4), 지나온 바탕 조각은 넉넉히 기억(다시 받지 않게)
        // 그림 핀(안전 시설)이 돌릴 때 흐려졌다 나타나는 잔상 없앰
      center: [initial?.place?.lon ?? 127.5, initial?.place ? initial.place.lat : 24], zoom: initial?.place ? 9 : homeZ(), minZoom: HOME_Z - 0.05, attributionControl: { compact: true }, maxPitch: 70 });
    $('#h2map').__map = map;   // 점검용
    tileWait(map, $('#h2map'));   /* 6차: 확대한 곳 타일이 늦으면 '지도 불러오는 중' */
    map.getContainer().addEventListener('click', e => { const b = e.target.closest('.maplibregl-ctrl-attrib'); if (b && !e.target.closest('a')) b.classList.toggle('user-open');   /* 5차 13: 출처 한 줄 글을 누르면 다 펼침(단추 없음) */ });
    map.on('style.load', () => {
      try { map.setProjection(worldOn() ? { type: ['interpolate', ['linear'], ['zoom'], 3.6, 'vertical-perspective', 5.2, 'mercator'] } : { type: 'globe' }); } catch { try { map.setProjection({ type: 'globe' }); } catch { /* 평면 */ } }   // 새 지도: 나라·지역 높이부터는 평면(곡면 때문에 지역이 누워 보이던 것, 12-20)
      // 12-22 대표 '회사 PC 버벅임': 활동 지도에 필요 없는 바탕 층(공항 활주로·기찻길 점선·부두·건물·도로 번호판 등 17개)을 빼서 움직일 때마다 그리는 양을 줄임
      for (const id of ['building', 'aeroway-taxiway', 'aeroway-runway-casing', 'aeroway-area', 'aeroway-runway', 'road_area_pier', 'road_pier', 'tunnel_motorway_casing', 'tunnel_motorway_inner', 'railway_transit', 'railway_transit_dashline', 'railway_service', 'railway_service_dashline', 'railway_dashline', 'highway-shield-non-us', 'highway-shield-us-interstate', 'road_shield_us']) try { if (map.getLayer(id)) map.removeLayer(id); } catch { /* 스타일에 없으면 넘어감 */ }
      paint(map, dark());
      if (worldOn()) { addWorldZones(map, !dark()).catch(e => console.warn('world layer', e)); import('./world_home.js?v=20261222230820').then(m => { m.mountWorldSides(map.getContainer().parentElement, map); setTimeout(() => m.mountWorldSheet(map.getContainer().parentElement, map), 800); }).catch(e => console.warn('world sides', e)); import('./world_entry.js?v=20261222230820').then(m => m.mountEntry(map.getContainer().parentElement, map)).catch(e => console.warn('world entry', e));   /* 첫 화면 '어디 가세요?'(12-20) */ }   /* 공사 4단계·개편 B 미리보기 */
      // 밤의 지구(별 사진): NASA 밤 위성 불빛. 밝을수록 광해가 크다. 글자 아래, 점 아래에 깐다.
      const firstSym = map.getStyle().layers.find(l => l.type === 'symbol')?.id;
      map.addSource('lights', { type: 'raster', tiles: [LIGHTS], tileSize: 256, maxzoom: 8, attribution: 'NASA GIBS Black Marble' });
      map.addLayer({ id: 'lights', type: 'raster', source: 'lights', layout: { visibility: 'none' }, paint: { 'raster-opacity': 0.95, 'raster-fade-duration': 300 } }, firstSym);
      // 일대 포인트: 확대했을 때만 흐린 원(멀리서는 점만)
      map.addSource('areas', { type: 'geojson', data: areasGeo() });
      map.addLayer({ id: 'areas-fill', type: 'fill', source: 'areas', minzoom: 6, paint: { 'fill-color': ['get', 'color'], 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 6, 0, 8, 0.1] } });
      map.addLayer({ id: 'areas-line', type: 'line', source: 'areas', minzoom: 6, paint: { 'line-color': ['get', 'color'], 'line-width': 1.2, 'line-dasharray': [2, 2], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 6, 0, 8, 0.55] } });
      map.addSource('spots', { type: 'geojson', data: spotsGeo() });
      const c = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#35d0c4';
      map.addLayer({ id: 'spots-glow', type: 'circle', source: 'spots', minzoom: 5, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 0, 8, 16], 'circle-color': c, 'circle-opacity': 0.2, 'circle-blur': 0.7 } });
      map.addLayer({ id: 'spots', type: 'circle', source: 'spots', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, worldOn() ? 1.2 : 2.4, 4, worldOn() ? 1.8 : 3.4, 8, worldOn() ? 4.5 : 6.5], 'circle-color': c, 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 4, dark() ? 1.2 : 1.5, 6, 2], 'circle-stroke-color': ['step', ['zoom'], dark() ? '#05090d' : '#13232c', 5, '#ffffff'] } });   /* 5차 10: 지도(확대) 점 = 색 점 + 흰 테두리 2. 지구본 크기에선 전처럼 진한 테두리 */   // 라이트: 흰 테두리는 밝은 땅에 묻혀(12-13 평가) 진한 테두리로
      applyAct();
    });
    map.setPadding(homePad());
    if (location.hostname === 'localhost') window.__h2map = map;   // 개발 중 확인용(배포 주소에선 안 붙는다)
    let first = true;
    map.on('style.load', () => { if (!first) return; first = false; if (initial?.place) show(initial.place, 'quick'); });
    // 지구본 상태에서 확대하면: 제목을 접고, "지구본으로" 단추를 보인다
    const zoomUi = () => { const big = map.getZoom() > homeZ() + 0.9, z = state === 'globe' && big; if (app.classList.contains('zoomed') !== z) { app.classList.toggle('zoomed', z); setTimeout(placeLegend, 420); } $('.h2-reset').hidden = !big; };
    map.on('zoomend', zoomUi); map.on('moveend', zoomUi);
    // 지구본 단추: 장소를 보고 있으면 장소를 닫고, 어디서든 처음 지구본 크기로 날아간다
    // 왼쪽 위 GONOGO 로고: 확대해 있어도 누르면 처음 지구본으로(전엔 같은 주소라 아무 반응이 없었다)
    $('.h2-logo').onclick = e => { e.preventDefault(); e.stopPropagation(); resetGlobe(); };
    $('.h2-reset').onclick = resetGlobe = () => {
      popup?.remove();
      if (state !== 'globe') { history.replaceState(null, '', '#/map'); req++; chosen = null; state = 'globe'; app.dataset.state = 'globe'; marker?.remove(); setStage(0, { pad: false }); }
      dispatchEvent(new Event('world:reset'));   // 새 지도(world): 고른 나라·지역·목록 풀기
      camBusy = false; clearNear(); setDock(null, null);   /* 6차: 지구본 단추·로고로 풀 때도 근처·응급실 표시와 아래 바를 지움 */
      // 처음 모습으로: 위도·확대·기울기·방향을 처음 값으로(경도는 지금 그대로 두어 크게 휙 돌지 않게). flyTo는 중간에 줌이 출렁여서 easeTo
      map.stop(); const c0 = map.getCenter();
      map.easeTo({ center: [c0.lng, 24], zoom: homeZ(), pitch: 0, bearing: 0, padding: homePad(), duration: reduce() ? 0 : 1100, easing: easeIO });
      map.once('moveend', () => { zoomUi(); touched = false; spinning = !reduce(); spin(); });   /* 12-16 저녁(사용자): 처음 크기로 되돌리면 다시 돈다(한 번 손댄 표시를 풀어 줌) */
    };
    map.on('load', () => { $('#h2map').classList.add('ready'); if (!initial?.place) spin(); });
    setTimeout(() => $('#h2map')?.classList.add('ready'), 6000);   // 느린 연결에서도 언젠가는 보이게
    map.on('moveend', () => { const c = map.getCenter(); if (map.isStyleLoaded() && inKR(c.lng, c.lat) !== map.__kr) { paint(map, dark()); delete app.dataset.nightLabels; applyAct(); } });
    // 손가락·마우스가 닿는 순간(지도보다 먼저, 잡는 단계에서) 회전을 멈춘다. 떼고 6초 뒤 다시.
    const box = map.getCanvasContainer();
    // 지구본 밖(우주)인지: 화면 좌표가 지구본 원 바깥이면 true(확대해서 지구본이 화면을 채우면 항상 false)
    const inSpace = ev => { if (map.getZoom() >= 3) return false; const t = ev.touches?.[0] || ev, rc = box.getBoundingClientRect(), x = t.clientX - rc.left, y = t.clientY - rc.top; if (spotHit({ x, y })) return false; const g = globeC(); return Math.hypot(x - g.x, y - g.y) > g.r + 2; };
    // 우주를 누르면: 회전도 안 멈추고, 두 번 눌러도 확대하지 않는다(지구본 위에서는 두 번 눌러 확대 그대로)
    ['pointerdown', 'touchstart', 'mousedown'].forEach(ev => box.addEventListener(ev, e => { const sp = inSpace(e); if (sp) map.doubleClickZoom.disable(); else { map.doubleClickZoom.enable(); touched = true; userBusy = true; pauseSpin(); } }, { passive: true, capture: true }));
    box.addEventListener('wheel', () => { touched = true; userBusy = true; pauseSpin(); }, { passive: true, capture: true });
    ['pointerup', 'touchend', 'touchcancel', 'mouseup'].forEach(ev => addEventListener(ev, () => { userBusy = false; }, { passive: true }));
    // 점 누르기: 손가락 둘레(폰 22px, PC 14px) 안에 점이 있으면 빈 땅보다 점을 먼저 잡는다(가장 가까운 점)
    $('#h2map').__map = map;   // 점검용(작은 지도와 같은 방식)
    const tapR = () => Math.max(matchMedia('(pointer: coarse)').matches ? 22 : 14, map.getZoom() < 3 ? 24 : 0);   /* 6차: 지구본 크기에선 최소 24px 둘레 */
    const spotHit = pt => { if (!map.getLayer('spots')) return null; const r = tapR();
      const fs = map.queryRenderedFeatures([[pt.x - r, pt.y - r], [pt.x + r, pt.y + r]], { layers: ['spots'] }); if (!fs.length) return null;
      let best = null, bd = Infinity; for (const f of fs) { const q = map.project(f.geometry.coordinates), d = Math.hypot(q.x - pt.x, q.y - pt.y); if (d < bd) { bd = d; best = f; } } return best && { f: best, d: bd }; };
    const nearSpot = pt => spotHit(pt)?.f || null;
    // 12-21 대표 '하와이 화산 국립공원 초록 점이 안 눌림': 예전 등록 장소 점이 세계 점보다 누른 자리에 더 가까우면 등록 장소가 이김(map.js 도 이걸 보고 양보)
    const homeWins = pt => { const sp0 = spotHit(pt); if (!sp0) return false;
      const ws = map.getLayer('wp-dot') ? map.queryRenderedFeatures([[pt.x - 10, pt.y - 10], [pt.x + 10, pt.y + 10]], { layers: ['wp-dot'] }) : [];
      const wd = Math.min(Infinity, ...ws.map(x => { const q = map.project(x.geometry.coordinates); return Math.hypot(q.x - pt.x, q.y - pt.y); }));
      return sp0.d < wd; };
    map.__homeWins = homeWins;
    const spotsNear = pt => { const r = tapR(); return new Set(map.queryRenderedFeatures([[pt.x - r, pt.y - r], [pt.x + r, pt.y + r]], { layers: ['spots'] }).map(f => f.properties.id)).size; };
    /* 6차: 지구본 테두리 1px(바탕과 지구본 경계가 보이게). 반지름은 화면에서 지구본 표면이 끝나는 곳을 재서 쓴다(위도·여백에 따라 공식이 틀림) */
    const rim = document.createElement('div'); rim.className = 'h2-rim'; rim.setAttribute('aria-hidden', 'true'); map.getContainer().appendChild(rim);
    const placeRim = () => { if (destroyed) return; const z = map.getZoom(); if (z >= 3.2) { rim.hidden = true; return; } const g = globeC(); rim.hidden = false; rim.style.cssText = `left:${g.x - g.r}px;top:${g.y - g.r}px;width:${g.r * 2}px;height:${g.r * 2}px`; };
    map.on('move', placeRim); map.on('resize', placeRim); map.on('load', placeRim); placeRim();
    let hoverId = null;   /* 6차 perf: 점에 마우스를 올리면 그 장소 자료를 미리 받는다 */
    map.on('mousemove', e => { const f = nearSpot(e.point), id = f?.properties.id || null; if (id && id !== hoverId) { const p = places.find(x => x.id === id); if (p) warm(p); } hoverId = id; });
    // 지도 누르기(12-11 사용자와 정함): 점→점은 옮겨 가고, 무엇이 떠 있을 때 빈 땅을 누르면 닫기만 한다. 아무것도 없을 때만 그 지점 날씨
    map.on('click', e => {
      if (map.getLayer('wz-dot') && map.queryRenderedFeatures([[e.point.x - 10, e.point.y - 10], [e.point.x + 10, e.point.y + 10]], { layers: ['wz-dot', 'wp-dot', 'wc-dot', 'wb-hit', 'wr-fill'].filter(id => map.getLayer(id)) }).length && !homeWins(e.point)) return;   /* 지역 점은 지역 옆판이 받음. 12-21: 지도 쪽(map.js)과 같은 10px 둘레로 봄 — 전엔 누른 한 점만 봐서, 점 옆을 누르면 지도 쪽은 새 카드를 열고 여기선 '빈 땅'으로 보고 카드를 닫아 껌뻑였다 */
      const sh = sfHit(map, e.point, tapR()), sp = spotHit(e.point);
      if (map.getZoom() < 3) {   /* 지구본 밖(우주)을 누르면 아무것도 안 한다. 6차: 반지름을 실제 지구본 경계로 재고(북쪽으로 돌린 지구본에서 가장자리 점이 안 눌리던 것), 점이 잡히면 우주 판정보다 점이 먼저 */
        const g = globeC(), d = Math.hypot(e.point.x - g.x, e.point.y - g.y);
        if (!sp && !sh && d > g.r + 2) return;
        /* 가장자리에 걸린 점이나 겹친 점 묶음: 장소를 바로 열지 않고 그 자리로 옮겨 확대(묶음이 펼쳐지게). 12-16 저녁 사용자: 이 동작은 그대로 두기로.
           전엔 지구본 가운데를 잘못 재서(globeR) 가운데 점까지 확대만 됐다 */
        if (sp && state === 'globe' && (d > g.r * 0.8 || spotsNear(e.point) > 1)) { popup?.remove(); spinning = false; clearTimeout(idleT); touched = true; map.flyTo({ center: sp.f.geometry.coordinates, zoom: Math.min(6, Math.max(4, map.getZoom() + 2.4)), pitch: 0, bearing: 0, duration: reduce() ? 0 : 1100, essential: true }); return; }
      }
      if (sh && (!sp || sh.d <= sp.d)) { popup?.remove(); return sfOpen(map, sh); }   // 안전 시설(병원·공항 등): 손가락 둘레 안 가장 가까운 것
      if (sp) { const p = places.find(x => x.id === sp.f.properties.id); if (p) { map.__sfPop?.remove(); if (state === 'globe' && s5?.spot(p)) return; if (document.body.classList.contains('ws-world')) { go(p, 'stay'); window.__wReveal?.([p.lon, p.lat]); return; } return pick(p, true); } }   /* 12-21 대표 '포인트 누르니 지도가 누워버림': 새 지도 안에선 등록 장소도 세계 점처럼(기울이기·날기·근처 이름표 없음, 카드에 가리면 옆으로만) */   // 장소 점 → 그 장소로
      if (map.__sfPop) { map.__sfPop.remove(); map.__sfPop = null; return; }   // 안전 시설 말풍선이 떠 있으면 닫기만
      if (popup?.isOpen()) { popup.remove(); return; }   // '이름 찾는 중' 같은 빈 땅 말풍선이 떠 있으면 닫기만(다른 땅을 또 찾지 않는다)
      if (state === 'place' || state === 'flying') return back();   // 카드가 떠 있으면 선택만 푼다
      pick({ lat: e.lngLat.lat, lon: e.lngLat.lng }, false); });
    map.on('mousemove', e => { map.getCanvas().style.cursor = nearSpot(e.point) || sfHit(map, e.point, tapR()) ? 'pointer' : ''; });
    map.on('mouseenter', 'spots', () => (map.getCanvas().style.cursor = 'pointer'));
    map.on('mouseleave', 'spots', () => (map.getCanvas().style.cursor = ''));
  }).catch(e => { $('#h2map').innerHTML = `<p class="err" style="padding:24px">${esc(e.message)}</p>`; });
  // 저절로 도는 지구본: 이어 붙인 easeTo 대신 프레임마다 조금씩 돌린다(사용자 조작과 부딪치지 않게, 조작 중·움직이는 중엔 쉼)
  let spinRaf = 0, spinLast = 0, userBusy = false, parked = false, touched = false;   // touched(12-13 평가): 한 번 손대면 저절로 돌기는 멈춘다(휠 확대 중 회전이 끼어들어 엉뚱한 곳으로 튀던 것)   // parked: 다른 화면에 가 있는 동안(지구본은 살려 두고 쉼)
  function spin() {
    if (spinRaf || destroyed || parked) return;
    const step = now => {
      spinRaf = 0; if (destroyed || parked || !map) return;
      const dt = Math.min(0.05, (now - (spinLast || now)) / 1000); spinLast = now;
      if (spinning && state === 'globe' && !userBusy && !map.isMoving() && !popup?.isOpen() && map.getZoom() <= homeZ() + 0.5) { const c = map.getCenter(); map.setCenter([c.lng - 5 * dt, c.lat]); }
      if (spinning && state === 'globe') spinRaf = requestAnimationFrame(step); else spinLast = 0;
    };
    spinRaf = requestAnimationFrame(step);
  }
  /* 화면에서 지구본 원(가운데 x·y, 반지름 px). 12-16 저녁: 지도 가운데 점이 지구본 원의 가운데가 아닐 때가 있어(여백·위도) 테두리가 엇나가던 것.
     가운데를 지나는 세로 줄의 지구본 구간 → 그 가운데 높이가 원의 가운데 높이, 그 높이의 가로 구간 → 가운데 x와 반지름 */
  function globeC() {
    const t = map?.transform, c = map.project(map.getCenter()), P = window.maplibregl?.Point;
    const on = (x, y) => t.isPointOnMapSurface(new P(x, y));
    if (t?.isPointOnMapSurface && P && on(c.x, c.y)) {
      const edge = (dx, dy, x0, y0) => { let lo = 0, hi = 8000; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (on(x0 + dx * m, y0 + dy * m)) lo = m; else hi = m; } return lo; };
      const up = edge(0, -1, c.x, c.y), dn = edge(0, 1, c.x, c.y), cy = c.y + (dn - up) / 2;
      const rt = edge(1, 0, c.x, cy), lf = edge(-1, 0, c.x, cy);
      return { x: c.x + (rt - lf) / 2, y: cy, r: (rt + lf) / 2 };
    }
    return { x: c.x, y: c.y, r: 512 * 2 ** map.getZoom() / (2 * Math.PI) * Math.cos(map.getCenter().lat * Math.PI / 180) };
  }
  /* 6차 perf: 장소 자료 미리 받기(점에 마우스 올림·카드 줄 넘김·검색 결과·근처 장소). 한 번에 3곳까지, 받은 것은 loadPlace 가 기억해 다시 쓴다 */
  const warmQ = [], warmOn = new Set();
  function warm(p) {
    if (!p?.id || p.custom || String(p.id).startsWith('pt:') || warmOn.has(p.id) || warmQ.some(x => x.id === p.id)) return;
    warmQ.unshift(p); if (warmQ.length > 6) warmQ.length = 6; pumpWarm();
  }
  function pumpWarm() { while (warmOn.size < 3 && warmQ.length) { const p = warmQ.shift(); warmOn.add(p.id); Promise.resolve(loadPlace(p)).catch(() => {}).finally(() => { warmOn.delete(p.id); pumpWarm(); }); } }
  function pauseSpin() { spinning = false; clearTimeout(idleT); if (touched) return; idleT = setTimeout(() => { if (state === 'globe' && !reduce() && !popup?.isOpen() && !userBusy) { spinning = true; spin(); } else if (state === 'globe') pauseSpin(); }, 6000); }
  addEventListener('resize', onResize);
  function onResize() { if (!map || parked) return; map.setPadding(state === 'globe' ? homePad() : sheetPad()); }
  /* 12-16: 카드는 그릴 때의 넓이로 폰·PC 모양이 정해진다. 좁게 열었다가 넓히면(또는 그 반대) 폰 모양이 남던 것 → 760을 넘나들면 같은 판정으로 다시 그림 */
  function reflow() {
    if (destroyed || state !== 'place' || !drawn || drawn.w === wide() || chosen?.id !== drawn.p.id) return;
    const keep = stageNow; render(drawn.p, drawn.r, drawn.single);
    if (!wide()) requestAnimationFrame(() => setStage(Math.max(1, Math.min(2, keep || 2))));
    else if (map && !parked) map.setPadding(sheetPad());
  }
  addEventListener('resize', reflow);

  // ---------- 찍기: 지구본 상태에서는 확인 말풍선, 판정 상태에서는 바로 옮긴다 ----------
  // 새 자료(world) 장소를 기존 카드로(12-20): 장소 목록에 넣고 사진을 붙인 뒤 같은 카드 흐름(go)으로
  window.__worldPick = async (p, photos, extra) => { try { const pm = await import('./placemedia.js?v=20261222230820'); await pm.addMedia(p.id, photos, extra); } catch { /* 사진 없이 */ } if (!places.some(x => x.id === p.id)) places.push(p); go(p, 'stay'); };
  function pick(p0, isSpot) {
    if (state === 'place' || isSpot) return go(p0);
    pauseSpin();
    popup?.remove();
    const near = places.filter(fitsAny).map(x => ({ x, d: km(x, p0) })).filter(o => o.d < 60).sort((a, b) => a.d - b.d).slice(0, 2);
    const el = document.createElement('div'); el.className = 'h2-pop';
    el.innerHTML = `<b data-n class="wait">이름 찾는 중…</b><small data-c>${p0.lat.toFixed(3)}, ${p0.lon.toFixed(3)}</small>
      <div class="h2-pop-b"><button class="go" data-go>${ico('airplane-takeoff')}이동</button></div>
      ${near.length ? `<p>근처 등록 장소</p>${near.map((o, k) => `<button class="near" data-k="${k}">${esc(o.x.name)} <small>${Math.round(o.d)}km</small></button>`).join('')}` : ''}`;
    popup = new maplibregl.Popup({ closeButton: true, maxWidth: '260px', className: 'h2-popup', offset: 10 }).setLngLat([p0.lon, p0.lat]).setDOMContent(el).addTo(map);
    el.querySelector('[data-go]').onclick = () => { popup.remove(); go(p0); };
    el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { popup.remove(); go(near[+b.dataset.k].x); });
    // 근처 등록 장소에 사진이 있으면 썸네일을 붙인다(찍은 지점 자체 사진은 띄우지 않는다)
    near.forEach((o, k) => mediaOf(o.x.id).then(m => { const ph = m?.photos?.[0], b = el.querySelector(`[data-k="${k}"]`); if (!ph || !b) return; b.classList.add('has-ph'); b.insertAdjacentHTML('afterbegin', `<img src="${esc(ph.url)}" alt="">`); popup?.setMaxWidth?.('320px'); }));
    popup.on('close', () => pauseSpin());
    // 지명: 한국어 → 영어 → 현지 이름 순. 한글·로마자가 아닌 글자(한자·태국어 등)면 영어 이름을 쓴다. 나라는 한국어로.
    // 다국어판: 그 언어 지명을 먼저 받는다(일본어·중국어판은 한자·가나도 읽을 수 있는 글자로 본다)
    const GL = window.__lang && window.__lang !== 'ko' ? window.__lang : 'ko';
    const readable = t => !!t && (GL === 'ja' ? /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Latin}\d\s.,'’()·&/ー-]+$/u : GL === 'zh' ? /^[\p{Script=Han}\p{Script=Latin}\d\s.,'’()·&/-]+$/u : GL === 'ko' ? /^[\p{Script=Hangul}\p{Script=Latin}\d\s.,'’()·&/-]+$/u : /^[\p{Script=Latin}\d\s.,'’()·&/-]+$/u).test(t);
    const nameEl = el.querySelector('[data-n]'), subEl = el.querySelector('[data-c]');
    const setName = (n, sub) => { if (!el.isConnected) return; nameEl.classList.remove('wait'); nameEl.textContent = n; if (sub) subEl.textContent = sub; };
    fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&accept-language=${GL === 'zh' ? 'zh-CN' : GL}&namedetails=1&lat=${p0.lat}&lon=${p0.lon}`).then(r => r.json()).then(r => {
      const A = r.address || {}, nd = r.namedetails || {};
      const n = [nd[`name:${GL}`], A.city, A.county, A.town, A.village, nd['name:en'], A.state, A.region, r.name].find(readable) || nd['name:en'];
      const country = readable(A.country) ? A.country : '';
      if (!n) { setName(country ? `${country} 앞바다·외딴 곳` : '이름 없는 지점'); p0.name = '고른 지점'; return; }
      setName(`${n} 근처`, [readable(A.state) && A.state !== n ? A.state : '', country].filter(Boolean).join(' · '));
      p0.name = `${n} 근처`; p0.area = [readable(A.state) ? A.state : '', country].filter(Boolean).join(' · ');
    }).catch(() => setName('이름 없는 지점'));
  }
  function placeOf(p0) {
    if (p0.id) return p0;
    const snap = places.filter(x => fitsAct(x) && km(x, p0) < 3).sort((a, b) => km(a, p0) - km(b, p0))[0];
    return snap || { id: `pt:${p0.lat.toFixed(4)},${p0.lon.toFixed(4)}`, lat: p0.lat, lon: p0.lon, name: p0.name || '고른 지점', area: p0.area || `${p0.lat.toFixed(3)}, ${p0.lon.toFixed(3)}`, custom: true };
  }
  // 주소에 남겨 뒤로가기·새로고침이 같은 곳으로 오게 한다
  /* 6차: 주소의 종목 = 이 장소가 실제로 판정하는 종목(고른 칩이 이 장소 종목이 아니면 고른 칩 중 맞는 것 → 이 장소 첫 종목). 전에는 칩 종목이 그대로 남아 등산 장소가 /diving 이었다 */
  const urlAct = p => { if (p?.world && p.acts?.[0] && activityById(p.acts[0])) return p.acts[0]; const reg = !!(p?.id && !String(p.id).startsWith('pt:') && p.acts?.length); if (!reg || fitsOne0(act, p)) return act.id; return (acts.find(a => fitsOne0(a, p)) || ACTIVITIES.find(a => fitsOne0(a, p)) || act).id; };
  const fixUrl = p => { if (state !== 'place' || chosen?.id !== p?.id) return; const h = `#/map/p/${encodeURIComponent(p.id)}/${urlAct(p)}`; if (location.hash.startsWith('#/map/p/') && location.hash !== h) history.replaceState(history.state || { home: 1 }, '', h); };
  let stayCam = false;
  function go(p0, how0) {
    const p = placeOf(p0), h = `#/map/p/${encodeURIComponent(p.id)}/${urlAct(p)}`;
    if (p.custom && p.name && p.name !== '고른 지점') try { sessionStorage.setItem(`ac:ptname:${p.id}`, JSON.stringify({ name: p.name, area: p.area })); } catch { /* */ }
    if (state === 'globe') history.pushState({ home: 1 }, '', h); else history.replaceState({ home: 1 }, '', h);
    show(p, how0 || (state === 'globe' ? 'fly' : 'hop'));
  }
  function pin(p) {
    if (!marker) { const el = document.createElement('div'); el.className = 'h2-pin'; el.innerHTML = '<i></i><i></i><b></b>'; marker = new maplibregl.Marker({ element: el }); }
    marker.setLngLat([p.lon, p.lat]).addTo(map);
  }
  let worldPrevAct = null;   // 새 지도 장소를 여는 동안만 그 장소 종목(구경 종목 등)으로 카드를 그리고, 닫으면 원래 고른 종목으로(12-20 '프리다이빙'이 뜨던 것)
  async function show(p, how = 'fly') {
    { const wa = p?.world && p.acts?.[0] && activityById(p.acts[0]); if (wa) { if (!worldPrevAct) worldPrevAct = act; act = wa; } else if (worldPrevAct) { act = worldPrevAct; worldPrevAct = null; } }
    placeHit(p?.id, act?.id); s5?.seen(p, urlAct(p));   /* 12-17: 최근 본 곳에 고른 칩 종목이 아니라 이 장소가 실제로 판정하는 종목(마야베이가 '등산'으로 남던 것) */
    const prevId = chosen?.id, my = ++req; chosen = p; spinning = false; clearTimeout(idleT); popup?.remove();
    const wasPlace = state === 'place' && stageNow >= 1, keepStage = stageNow;
    const prevSt = state;
    sheet.classList.remove('dk-off');   // 다른 장소를 고르면 접어 둔 왼쪽 카드를 다시 폄
    state = 'place'; app.dataset.state = how === 'fly' ? 'flying' : 'place';
    if (!wasPlace || prevId !== p.id) cardDi = 0; clearNear(); drawn = null;
    const swap = how === 'stay' && prevSt === 'place' && !!prevId;   /* PC는 stageNow 가 0이라 wasPlace 가 늘 거짓 → 매번 사라졌다 나타남 */   // 새 지도에서 장소 → 장소로 넘길 땐 카드를 고정하고 내용만 바꿈(사라졌다 나타나는 효과 빼기, 12-21 대표 '바대관·해저세계만 껌뻑임')
    { const sh = $('#h2sheet'), sc = sh.closest('.h2-body') || sh, top = sc.scrollTop;   // 넘길 땐 카드 높이·스크롤을 붙잡아 둠: 빈 틀(날씨 기다림)로 줄었다 다시 커지는 껌뻑임 빼기(12-21)
      if (swap) { sh.style.minHeight = sh.offsetHeight + 'px'; } else sh.style.minHeight = '';
      sh.innerHTML = quick(p); if (swap) sc.scrollTop = top; }
    if (!swap) $('.h2-body').classList.remove('in'); setDock(p, { loading: true, statusOnly: noJudge(p) });
    extras($('#h2sheet'), p, { loading: true, statusOnly: noJudge(p) });   // 장소 자료는 날씨를 기다리지 않고 바로
    if (!swap) requestAnimationFrame(() => $('.h2-body').classList.add('in'));
    if (!wide() && !wasPlace) setStage(how === 'stay' ? 1 : 2, { pad: false });
    pin(p); markMain(p, null);
    const job = loadPlace(p).then(d => { lastData = d; if (noJudge(p)) return { statusOnly: true, data: d };
      if (p.world) { const own = (p.acts || []).map(activityById).filter(Boolean);   /* 구경 종목(activities/scenic.js)도 — 목록 밖이라 '판정하지 않는 곳'이 뜨던 것(12-20) */ if (!own.length) return { statusOnly: true, data: d }; return own.length > 1 ? { multi: own.map(a => ({ a, r: judgeFrom(d, a, p) })), data: d } : judgeFrom(d, own[0], p); }   // 새 지도 장소: 그 장소에서 실제로 하는 종목만 판정(위에서 고른 칩 11개를 아무 데나 대던 것 — 칭다오역 스카이다이빙, 12-20)
      const reg = !!(p.id && !String(p.id).startsWith('pt:') && p.acts?.length);   // 12-22: 위 줄 끝 주석에 묻혀 'reg is not defined'로 등록 장소 판정이 전부 안 나오던 것
      // 등록 포인트인데 고른 종목이 여기 등록돼 있지 않으면(검색으로 들어온 경우 등) 그곳에 등록된 종목들로 보여 준다
      if (acts.length === 1 && reg && !fitsOne(act, p)) { const own = ACTIVITIES.filter(a => fitsOne(a, p)); if (own.length) return { multi: own.map(a => ({ a, r: judgeFrom(d, a, p) })), data: d }; }
      return acts.length > 1 ? { multi: acts.map(a => ({ a, r: judgeFrom(d, a, p) })), data: d } : judgeFrom(d, act, p); }).catch(e => ({ err: e.message }));
    /* 6차 perf: 자료가 오면 카메라 이동이 끝나기를 기다리지 않고 바로 판정을 그린다(지도 여백 맞추기만 이동 뒤에) */
    stayCam = how === 'stay';   // 새 지도(world)에서 점을 누를 땐 지도를 안 움직임(12-20 대표: 근처 점을 연달아 눌러 봐야 하는데 화면이 날아가고 누워서 못 누름)
    let drawnBy = 0; camBusy = how !== 'none' && how !== 'stay';
    job.then(r => { if (my !== req || destroyed || !camBusy) return; drawnBy = my; render(p, r); nearLabels(p); });
    const padNow = () => (wide() ? sheetPad() : dock() ? dockPad() : { left: 0, top: 70, right: 0, bottom: stageH(wasPlace ? keepStage : 2) + 8 });
    const cam = { center: [p.lon, p.lat], zoom: p.custom ? (p.name === '고른 지점' ? 6.5 : 9.6) : 11, pitch: wide() ? 50 : 42, bearing: -14, padding: padNow() };
    // 이미 카드가 떠 있으면(옆 장소로 옮김) 그 높이를 유지.
    const peekAt = () => {};   // 12-15: 이름만 살짝 보이는 단계 없앰(내용이 그려지면 바로 2단계)
    if (how === 'fly' && !reduce()) { peekAt(1800); map.flyTo({ ...cam, duration: 2600, curve: 1.6, easing: easeIO }); await new Promise(r => map.once('moveend', r)); }
    else if (how === 'stay' && dock()) { map.easeTo({ center: [p.lon, p.lat], padding: dockPad(), duration: reduce() ? 0 : 520, easing: easeIO }); }   // 폰 왼쪽 카드: 확대·기울기는 그대로, 포인트만 카드 오른쪽 그 자리로
    else if (how === 'none' || how === 'stay') { /* 종목만 바꿈·새 지도 점 누르기: 지도는 그대로 */ }
    else if (how === 'hop' && !reduce() && km({ lat: map.getCenter().lat, lon: map.getCenter().lng }, p) > 250) { peekAt(1200); map.flyTo({ ...cam, duration: 1800, curve: 1.5, easing: easeIO }); await new Promise(r => map.once('moveend', r)); }
    else if (how === 'hop' && !reduce()) { peekAt(500); map.easeTo({ ...cam, zoom: map.getZoom() > 8 ? map.getZoom() : cam.zoom, duration: 900, easing: easeIO }); await new Promise(r => map.once('moveend', r)); }
    else { map.jumpTo(cam); }
    if (my === req) camBusy = false;
    const r = await job;
    if (my !== req || destroyed) return;
    app.dataset.state = 'place';
    if (drawnBy !== my) { render(p, r); nearLabels(p); }
    // 2단계: 줌인이 끝나고 내용이 그려지면 반 화면으로 스르륵(옆 장소로 옮긴 경우는 보던 단계 유지)
    // 새 지도 점(stay) — 폰: 이름 줄만 올려 지도를 가리지 않게(끌어 올리면 자세히)
    requestAnimationFrame(() => requestAnimationFrame(() => { if (how === 'stay') { if (!wide()) setStage(1, { pad: false }); return; } if (wide()) map.setPadding(sheetPad()); else setStage(wasPlace ? keepStage : 2); }));
  }
  /* 6차: 한 번에 닫기. 전엔 history.back() 의 주소 변화(#/map)가 이미 본 주소라 무시돼 카드가 남고 두 번 눌러야 닫혔다 */
  function back() { if (history.state?.home) history.back(); else history.replaceState(null, '', '#/map'); if (state !== 'globe') toGlobe(); }
  // 장소를 닫아도 지금 보던 확대 상태는 그대로(줌아웃 안 함). 처음 지구본은 구석 지구본 단추로.
  function toGlobe() {
    if (worldPrevAct) { act = worldPrevAct; worldPrevAct = null; }
    placeTime(null);   // 장소별 머문 시간: 지구본으로 돌아가면 끝
    clearNear(); setDock(null, null);
    req++; camBusy = false; chosen = null; state = 'globe'; app.dataset.state = 'globe'; marker?.remove(); popup?.remove(); setStage(0, { pad: false });
    if (stayCam) { stayCam = false; map.fire('zoomend'); return; }   // 새 지도 점 카드를 닫을 땐 지도 그대로
    if (reduce()) map.jumpTo({ pitch: 0, bearing: 0, padding: homePad() }); else map.easeTo({ pitch: 0, bearing: 0, padding: homePad(), duration: 700, easing: easeIO });
    map.once('moveend', () => { map.fire('zoomend'); spinning = !reduce() && !touched; spin(); });
  }

  // ---------- 판정 카드 ----------
  const head = p => `<header class="hs-head"><button class="hs-back" aria-label="뒤로" data-back>${ico('arrow-left')}</button><div class="hs-t has-co">${placeActs(p, { fav: fav ? `<button class="pa pa-fav ${fav.is(p.id) ? 'on' : ''}" data-hfav aria-pressed="${fav.is(p.id)}" aria-label="찜하기" title="찜하기">${ico('star')}</button>` : '', bell: bellBtn(p) })}<p class="eyebrow" data-co>${(() => { const reg = !!(p.id && !String(p.id).startsWith('pt:') && p.acts?.length); const L = reg ? ACTIVITIES.filter(a => fitsOne(a, p)) : acts; return L.length > 3 ? `${L.slice(0, 2).map(a => esc(a.short)).join(' · ')} 외 ${L.length - 2}개` : L.length > 1 ? L.map(a => esc(a.short)).join(' · ') : esc((L[0] || act).name); })()}${p.id && !String(p.id).startsWith('pt:') && p.acts?.length ? '' : `<em class="co">${p.lat.toFixed(3)}°, ${p.lon.toFixed(3)}°</em>`}</p><h2 data-co>${esc(p.name)}</h2>${coordPop(p)}<p class="sub">${esc([p.area, p.region].filter(Boolean).join(' · '))}${metaPills(p)}</p>${likeBig(p)}</div></header><div class="hs-ph" data-ph></div>`;
  // 판정을 불러오는 2~4초 동안 카드 모양 자리를 보여 준다(12-13 평가: 비어 보여 멈춘 줄 알았다)
  // 12-15 2차 수정안 2-4: 점을 누르면 카드를 바로 연다. 장소 자료(이름·사진·시기·응급실·후기·알림)는 먼저, 판정·날짜·근거 자리만 같은 모양의 회색 자리 잡기.
  // 비교에 담기·자세히 보기는 판정이 오기 전에도 누를 수 있다.
  const actsHtml = p => `<div class="hs-acts">${onCompare ? `<button class="hs-cmp" data-cmp>${ico('plus-square')}비교에 담기</button>` : ''}<a class="hs-go" href="#/detail/${encodeURIComponent(p.id)}/${act.id}" data-detail>자세히 보기 ${ico('arrow-right')}</a></div>`;
  const skDay = '<span class="sk-day"><i class="sk" style="width:34px;height:12px"></i><i class="sk" style="width:22px;height:22px;border-radius:50%"></i><i class="sk" style="width:30px;height:16px"></i><i class="sk" style="width:24px;height:3px"></i><i class="sk" style="width:30px;height:12px"></i></span>';
  const skeleton = p => noJudge(p) ? `${head(p)}<div class="hs-stack is-loading"><section class="hs-pv hs-pv-lock">${statusBanner(p.status)}</section></div>`
    : `${head(p)}<div class="hs-stack is-loading"><section class="hs-pv hs-pv-sk" aria-busy="true"><div class="hs-band"><i class="sk" style="width:132px;height:30px"></i><i class="sk" style="width:240px;height:15px;margin-top:12px"></i><i class="sk" style="width:200px;height:20px;margin-top:10px"></i></div><div class="hs-pvb"><div class="hs-days hs-days-sk">${skDay.repeat(6)}</div></div></section>
      <section class="hs-pn hs-pn-sk" aria-hidden="true"><i class="sk" style="width:90px;height:15px"></i>${'<i class="sk sk-ln"></i>'.repeat(4)}</section>
      <section class="hs-pn hs-seasonp"></section><section class="hs-pn hs-rows"><div class="hs-rvslot"></div></section>${notifyHtml(p)}</div>`;
  /* 6차 perf: 판정 자료가 오기 전 카드. 회색 덩어리 대신 실제 7안 칸 모양 그대로 두고 값 자리만 얇은 '확인 중'.
     지도 라벨·카드 줄에서 이미 받은 오늘 판정이 있으면 판정 자리에 먼저(오늘 · 확인 중). 날짜 7칸·근거는 자료가 오면 채운다 */
  const hintOf = p => quickV.get(`${p.id}|${act.id}`) || null;
  const QV = '<i class="qv" aria-hidden="true"></i>';
  const quick = p => {
    if (noJudge(p)) return skeleton(p);
    const hv = hintOf(p), lv = hv && hv.word === act.verdicts[hv.lv] ? hv.lv : -1, night = act.window.to <= act.window.from;
    const scale = `<span class="scale" aria-label="판정 단계">${[0, 1, 2, 3].map(k => `<span class="${k === lv ? `on ${A7VC[k]}` : ''}">${esc(a7Vw(act, k))}</span>`).join('')}</span>`;
    const cell = (i, k) => `<div>${ico(i)}<span class="v">${QV}</span><span class="k">${k}</span></div>`;
    const vb = `<p class="vb-lab"><span>${night ? '오늘 밤' : '오늘'}</span> 판정</p><div class="vd-r1">${scale}</div>
      <div class="vd-w"><span class="t-verdict ${hv ? A7VC[hv.lv] : 'q-wait'}">${hv ? esc(hv.word) : '판정 확인 중'}</span><span class="t-sub num q-sub">${hv ? '오늘 · 확인 중' : ''}</span></div>
      <p class="vc-reason num">${QV}</p><div class="wx5 ico" aria-hidden="true">${cell('cloud-sun', '날씨')}${cell('thermometer-hot', '최고')}${cell('thermometer-cold', '최저')}${cell('drop', '하루 비')}${cell('wind', '최대 바람')}</div>`;
    const t0 = new Date(Date.now() + Math.round((p.lon || 0) / 15) * 3600e3), WD = ['일', '월', '화', '수', '목', '금', '토'];
    const days = Array.from({ length: 7 }, (_, k) => { const d = new Date(t0.getTime() + k * 864e5); return `<span class="day q" aria-hidden="true"><span class="wd2">${WD[d.getUTCDay()]}</span><span class="d num">${k === 0 ? '오늘' : k === 1 ? '내일' : d.getUTCDate()}</span>${ico('minus')}<span class="w">${QV}</span><span class="t num">${QV}</span><span class="nae"></span></span>`; }).join('');
    const wk = `<div class="sec-head wk-head"><h2 class="t-h2">날짜별 판정</h2><span class="t-sub">확인 중</span></div><div class="week">${days}</div>`;
    const lower = `<section class="a7s a7g" data-gsec><div class="sec-head"><h2 class="t-h2">판정 근거</h2><span class="t-sub">확인 중</span></div><p class="q-ln">${QV}</p><p class="q-ln">${QV}</p></section>
        <section class="hs-pn hs-seasonp"></section><section class="hs-pn hs-rows"><div class="hs-rvslot"></div></section>${notifyHtml(p)}`;
    return wide() ? `${head(p)}<div class="hs-stack a7 a7c a7pc is-quick" aria-busy="true"><div class="pcols"><div class="pl"><div class="a7lead" data-lead></div>${lower}</div>
        <aside class="pr" aria-label="판정"><div class="verdict-card vd"><div data-vbox>${vb}</div><div class="wk">${wk}</div></div></aside></div></div>`
      : `${head(p)}<div class="hs-stack a7 a7c is-quick" aria-busy="true"><section class="a7s a7v"><div class="verdict-card vbox vd" data-vbox>${vb}</div></section><section class="a7s a7w">${wk}</section>${lower}</div>`;
  };
  /* ---------- 7안 아래 바: [판정 낱말 + 기준] | [비교 40px] | [카메라(별 사진만)] | [자세히 보기(잉크)] ---------- */
  function setDock(p, r, k = 0) {
    const sh = $('.h2-sheet'); let d = sh?.querySelector(':scope > .a7bar');
    if (!r || !sh) { d?.remove(); sh?.classList.remove('has-bar'); return; }
    if (!d) { d = document.createElement('div'); d.className = 'a7bar a7'; sh.appendChild(d); }
    sh.classList.add('has-bar');
    const sa = r.statusOnly ? (p.acts?.includes(act.id) ? act.id : (p.acts?.[0] || act.id)) : act.id;
    const href = `#/detail/${encodeURIComponent(p.id)}/${sa}`, astro = sa === 'astrophoto' && !r.statusOnly && !r.loading;
    let info;
    if (r.loading) { const hv = hintOf(p); info = hv ? `<div class="w ${A7VC[hv.lv]}">${esc(hv.word)}</div><p class="t-small num">오늘 · 확인 중</p>` : `<div class="w sk-w">판정 확인 중</div><p class="t-small num">${esc(act.name)}</p>`; }
    else if (r.statusOnly) info = `<div class="w v-bad">${esc(lockOf(p) || '판정하지 않는 곳')}</div><p class="t-small">판정하지 않는 곳입니다</p>`;
    else { const days = r.days, h = k === 0 ? r.h : (days[k].hours.find(x => x.ms === days[k].best.from) || days[k].hours[0]);
      info = `<div class="w ${A7VC[h.level]}">${esc(a7Word(act, h.level, !!r.check?.note))}</div><p class="t-small num"><span>${esc(a7When(days, r.data, h))}</span> · <span>${esc(skillInfo(act.id).name)}</span></p>`; }
    const W = wide();
    d.innerHTML = `<div class="info">${info}</div>
      ${onCompare && !r.statusOnly ? (W ? `<button type="button" class="cmp" data-bcmp>${ico('plus-square')}비교에 담기</button>` : `<button type="button" class="sqb" data-bcmp aria-label="비교에 담기" title="비교에 담기">${ico('plus-square')}</button>`) : ''}
      ${astro ? (W ? `<button type="button" class="camb sm" data-qr aria-expanded="false" aria-controls="cqr">${ico('device-mobile-camera')}휴대폰 카메라</button>` : `<a class="camb" href="${href}" data-bcam aria-label="은하수 카메라">${ico('camera')}<span class="lbl">카메라</span></a>`) : ''}
      <a class="go" href="${href}" data-bgo>자세히 보기${ico('arrow-right')}</a>${astro && W ? a7QrPop('cqr', true) : ''}`;
    d.querySelector('[data-bcmp]')?.addEventListener('click', () => onCompare(r.loading ? { p, act } : { p, act, r }));
    d.querySelector('[data-bgo]').onclick = e => { e.preventDefault(); if (!r.statusOnly) try { localStorage.setItem('ac:easy', '1'); } catch { /* */ } expandTo(href); };
    d.querySelector('[data-bcam]')?.addEventListener('click', e => { e.preventDefault(); try { sessionStorage.setItem('ac:skyar', p.id); } catch { /* */ } expandTo(href); });
    if (astro && W) a7Qr(d, p.id, sa);
  }
  /* ---------- 7안 지도 라벨: 고른 점 = 이름 + 판정 낱말(판정 색). 고른 때만 근처 같은 종목 장소 · 가장 가까운 응급실 ---------- */
  function markMain(p, r, k = 0) {
    const el = marker?.getElement(); if (!el) return;
    if (p?.world || document.body.classList.contains('ws-world')) { el.querySelector('.h2-lab')?.remove(); return; }   // 12-21 대표: 새 지도에선 점 밑 이름표가 옆 점을 가림 → 이름·판정은 카드에만
    let lab = el.querySelector('.h2-lab'); if (!lab) { lab = document.createElement('span'); lab.className = 'h2-lab'; el.appendChild(lab); }
    let w = '', lv = '';
    if (r?.statusOnly) { w = lockOf(p) ? lockOf(p).split(' · ')[0] : '판정 안 함'; lv = 'lock'; }
    else if (r?.days) { const d = r.days[k], h = k === 0 ? r.h : (d.hours.find(x => x.ms === d.best.from) || d.hours[0]); w = a7Word(act, h.level, !!r.check?.note); lv = String(h.level); if (k === 0) quickV.set(`${p.id}|${act.id}`, { lv: h.level, word: w }); }
    else if (!r && hintOf(p)) { const hv = hintOf(p); w = hv.word; lv = String(hv.lv); }
    lab.innerHTML = `${esc(p.name)}${w ? ` <small data-lv="${lv}">${esc(w)}</small>` : ''}`;
  }
  function clearNear() { nearMk.forEach(m => m.remove()); nearMk = []; $('.h2-lgd')?.remove(); }
  function nearLabels(p) {
    clearNear(); if (!map || !window.maplibregl || !p?.id || String(p.id).startsWith('pt:') || p.world || document.body.classList.contains('ws-world')) return;   /* 새 지도: '근처 ○○ 1.4km' 이름표도 점을 가려서 뺌(12-21) */
    const my = req, mk = (cls, html, ll) => { const e = document.createElement('div'); e.className = `h2-nl ${cls}`; e.innerHTML = html; const m = new maplibregl.Marker({ element: e, anchor: 'left', offset: [-6, 0] }).setLngLat(ll).addTo(map); nearMk.push(m); return m; };
    const same = places.filter(x => x.id !== p.id && fitsAct(x) && x.lat != null).map(x => ({ x, d: km(x, p) })).filter(o => o.d <= 40).sort((m, n) => m.d - n.d).slice(0, 2);
    same.forEach(o => warm(o.x));   /* 6차 perf: 근처 같은 종목 장소 자료 미리 */
    same.forEach(o => mk('sport', `<i style="background:${ACT_COLOR[act.id] || '#a99cf5'}"></i><span>${esc(o.x.name)} <small>${o.d < 10 ? o.d.toFixed(1) : Math.round(o.d)}km</small></span>`, [o.x.lon, o.x.lat]));
    import('./safety.js?v=20261222230820').then(m => m.safetyOf(p.id)).then(sf => {
      if (my !== req || state === 'globe' || chosen?.id !== p.id || !sf?.f?.length) return;
      const er = sf.f.filter(f => f.t === 'er' && f.lat != null).map(f => ({ f, d: km(f, p) })).sort((m, n) => m.d - n.d)[0];
      if (er) mk('er', `<i class="erdot"></i><span>${esc((er.f.e || er.f.n || '').replace(/ (Medical Centre|Hospital|Clinic).*$/, ''))} 응급 <small>${er.d < 10 ? er.d.toFixed(1) : Math.round(er.d)}km</small></span>`, [er.f.lon, er.f.lat]);
      const lg = document.createElement('div'); lg.className = 'h2-lgd';
      lg.innerHTML = `<span><i class="lg-pick"></i>고른 장소</span>${same.length ? `<span><i style="background:${ACT_COLOR[act.id] || '#a99cf5'}"></i>다른 ${esc(act.short || act.name)} 장소</span>` : ''}${er ? '<span><i class="erdot"></i>가장 가까운 응급실</span>' : ''}`;
      if (state === 'place') $('.h2').appendChild(lg);
    });
  }
  function render(p, r, single = false) {
    const box = $('#h2sheet');
    if (box.style.minHeight) requestAnimationFrame(() => requestAnimationFrame(() => { box.style.minHeight = ''; }));   // 넘길 때 붙잡아 둔 높이는 다 그린 뒤 풂
    fixUrl(p);
    drawn = { p, r, single, w: wide() };
    setDock(p, null);
    if (r.statusOnly) {   // 제한구역·중단 등: 판정은 없어도 상세(사진·이야기·날씨 값)로 가는 길은 다른 장소와 똑같이(12-11)
      const sa = p.acts?.includes(act.id) ? act.id : (p.acts?.[0] || act.id), href = `#/detail/${encodeURIComponent(p.id)}/${sa}`;
      const reg0 = p.id && !String(p.id).startsWith('pt:');
      box.innerHTML = `${head(p)}<div class="hs-stack"><section class="hs-pv hs-pv-lock">${statusBanner(p.status)}</section>${reg0 ? '<section class="hs-pn hs-rows"><div class="hs-rvslot"></div></section>' : ''}</div>`;
      setDock(p, reg0 ? r : null, 0); markMain(p, r, 0); }
    else if (r.multi) {
      const lvWord = (a, x) => x.blocked ? '판정 안 함' : x.noSea ? '바다 아님' : x.none ? '-' : (x.check?.note ? `날씨 ${['좋음', '괜찮음', '주의', '나쁨'][x.h.level]}` : (a.verdicts[x.h.level].split(' ').slice(1).join(' ') || a.verdicts[x.h.level]));
      // 이곳에서 해당 없는 종목(바다 아님·등록 장소 아님 등)은 줄을 아예 빼고, 되는 것만 보인다
      const reg = !!(p.id && !String(p.id).startsWith('pt:') && p.acts?.length);   // 등록 포인트는 등록된 종목만(날씨로 될 것 같아도 근거 없는 종목은 빼기)
      const ok = r.multi.map((m, n) => ({ ...m, n })).filter(({ a, r: x }) => !x.blocked && !x.noSea && !x.none && !x.err && (!reg || fitsOne(a, p)));
      // 여기서 되는 종목이 하나뿐이면 목록 없이 바로 그 종목 판정 카드(뒤로는 지구본으로)
      if (ok.length === 1) { const it = ok[0]; act = it.a; store.set('ac:homeAct', act.id); acts = [act, ...acts.filter(x => x.id !== act.id)]; drawActs(); fixUrl(p); return render(p, it.r); }
      if (!ok.length) { const near = places.filter(fitsAny).map(x => ({ x, d: km(x, p) })).sort((m, n) => m.d - n.d).slice(0, 3);
        box.innerHTML = `${head(p)}<p class="hs-msg">${ico('info')}<span>고른 종목 중 이곳에서 할 수 있는 게 없어요.</span></p>${near.length ? `<p class="hs-lbl">가까운 장소</p><div class="hs-near">${near.map((o, k) => `<button data-near="${k}">${esc(o.x.name)}<small>${Math.round(o.d)}km</small></button>`).join('')}</div>` : ''}`;
        box.querySelectorAll('[data-near]').forEach(b => b.onclick = () => go(near[+b.dataset.near].x));
      } else
      /* 12-16 저녁(사용자: 여러 종목 카드가 직관적이지 않음): 종목 줄을 이름 바로 아래로 올리고 소제목. 사진·시기·응급실은 그 아래 */
      box.innerHTML = head(p).replace('<div class="hs-ph" data-ph></div>', () => `<section class="hs-mwrap"><p class="hs-lbl hs-mlbl">이 장소에서 하는 종목 ${ok.length}개</p><ul class="hs-multi">${ok.map(({ a, r: x, n }) => { const k = x.h ? keyItem(x.h) : null;
        return `<li><button data-pick="${n}" data-lv="${x.h && !x.blocked ? x.h.level : ''}" class="${a.id === act.id ? 'main' : ''}">${ico(a.icon)}<span class="mn">${esc(a.short)}</span><b>${esc(lvWord(a, x))}</b><small>${k && !x.blocked ? `<span>${esc(k.label)}</span> <span>${esc(fmtIt(k))}</span>` : x.blocked ? '등록 장소 아님' : ''}${x.best && !x.blocked ? ` · 최적 ${hhmm(x.best.from, x.data.offset)}–${hhmm(x.best.to, x.data.offset)}` : ''}</small>${ico('caret-right')}</button></li>`; }).join('')}</ul>
        <p class="hs-lbl hs-mhint">줄을 누르면 그 종목만 자세히 봅니다</p></section><div class="hs-ph" data-ph></div>`);
      box.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { const it = r.multi[+b.dataset.pick]; act = it.a; store.set('ac:homeAct', act.id); acts = [act, ...acts.filter(x => x.id !== act.id)]; drawActs(); history.replaceState({ home: 1 }, '', `#/map/p/${encodeURIComponent(p.id)}/${act.id}`); render(p, it.r, true); });
    } else if (r.err || r.none) box.innerHTML = `${head(p)}<p class="hs-msg">${r.err ? `자료를 받지 못했습니다. ${esc(r.err)} <button class="linkish" data-retry>다시 시도</button>` : '계산할 시간이 없습니다.'}</p>`;
    else if (r.blocked) {
      const near = places.filter(fitsAct).map(x => ({ x, d: km(x, p) })).sort((a, b) => a.d - b.d).slice(0, 3);
      box.innerHTML = `${head(p)}<p class="hs-msg">${ico(r.blocked.block === 'sea' ? 'waves' : 'map-pin-line')}<span>${r.blocked.note}</span></p>
        ${near.length ? `<p class="hs-lbl">가까운 ${esc(SITE[act.id] || act.short + ' 장소')}</p><div class="hs-near">${near.map((o, k) => `<button data-near="${k}">${esc(o.x.name)}<small>${Math.round(o.d)}km</small></button>`).join('')}</div>` : ''}
        ${r.blocked.block === 'site' ? '<button class="linkish hs-force" data-force>그래도 이 지점 날씨만 보기</button>' : ''}`;
      box.querySelectorAll('[data-near]').forEach(b => b.onclick = () => go(near[+b.dataset.near].x));
      box.querySelector('[data-force]')?.addEventListener('click', () => { try { sessionStorage.setItem(`ac:force:${p.id}:${act.id}`, '1'); } catch { /* */ } render(p, judgeFrom(r.data, act, p, true)); });
    } else if (r.noSea) {
      const near = places.filter(fitsAct).map(x => ({ x, d: km(x, p) })).sort((a, b) => a.d - b.d).slice(0, 3);
      box.innerHTML = `${head(p)}<p class="hs-msg">${ico('waves')}<span>여기는 바다 자료가 없는 육지입니다. ${esc(act.short)}는 해안이나 바다 위를 눌러 주십시오.</span></p>
        ${near.length ? `<p class="hs-lbl">가까운 ${esc(act.short)} 장소</p><div class="hs-near">${near.map((o, k) => `<button data-near="${k}">${esc(o.x.name)}<small>${Math.round(o.d)}km</small></button>`).join('')}</div>` : ''}`;
      box.querySelectorAll('[data-near]').forEach(b => b.onclick = () => go(near[+b.dataset.near].x));
    } else {
      /* 7안(12-16): 사진·제목 → 판정 부품(DJI) → 날짜 7칸 → 판정 근거 두 줄 → 시기 → 응급실·후기·알림 → 자료. 날짜를 누르면 카드 안에서 그 날로 바뀐다 */
      const { days, data } = r, night = act.window.to <= act.window.from, wo = !!r.check?.note;
      const _tr = p.trip || getTrip()?.from;   // 12-22 Fable 검수: 옛 포인트 카드는 고른 여행 날짜를 안 따라가고 늘 '오늘'로 뜨던 것
      if (_tr && p._tripDone !== 1) { p._tripDone = 1; const [y, m, d] = _tr.split('-').map(Number), k = days.findIndex(x => x.key === `${y}-${m}-${d}`); if (k > 0) cardDi = k; }   // 새 지도: 사진 줄과 같은 날(여행 날짜) 칸으로 열기
      cardDi = Math.min(cardDi, days.length - 1);
      const pickH = k => { if (k === 0) return { h: r.h, best: r.best }; const d = days[k], b = d.best; return { h: d.hours.find(x => x.ms === b.from) || d.hours[0], best: b }; };
      const seg = () => (criteriaRows(act).some(x => x.scaled) ? `<span class="seg" role="radiogroup" aria-label="판정 기준">${SKILLS.map(sk => `<button type="button" role="radio" data-cskill="${sk.id}" aria-checked="${skillOf(act.id) === sk.id}" class="${skillOf(act.id) === sk.id ? 'on' : ''}">${sk.name}</button>`).join('')}</span>` : '');
      const vbox = k => { const { h, best } = pickH(k);
        const nowl = k === 0 && r.now && r.now.ms !== h.ms && r.now.level !== h.level && !wo ? (() => { const n = local(r.now.ms, data.offset), nk = keyItem(r.now); return `<p class="hs-nowline" data-lv="${r.now.level}"><span>지금(${String(n.h).padStart(2, '0')}:00)은</span> <span>${esc(act.verdicts[r.now.level])}</span>${nk ? ` · <span>${esc(nk.label)}</span> <span>${esc(fmtIt(nk))}</span>` : ''}</p>`; })() : '';
        return a7Lab(days, k, night) + (v => { const c = wo ? '' : a7Check(act, p, data, h, days[k]), i = v.indexOf('<div class="wx5'); return i < 0 ? v + c : v.slice(0, i) + c + v.slice(i); })(a7Verdict({ a: act, data, days, di: k, h, weatherOnly: wo, skillSeg: seg() })) + nowl +   /* 12-22 대표: 접기 줄은 판정 글 밑·날씨 칸 위 */ a7Best({ a: act, data, best, weatherOnly: wo }); };
      const gsec = k => { const { h } = pickH(k); return `<div class="sec-head"><h2 class="t-h2">판정 근거</h2><span class="t-sub">관문 순서대로 확인합니다</span></div>${a7Gates(act, p, data, h, days[k])}${a7Model({ a: act, data, h, di: k })}`; };
      const wk = a7Week(act, data, days, cardDi, night);
      const note = r.check?.note ? `<p class="hs-note">${ico('info')}<span>${r.check.note}</span></p>` : '';
      const lower = `<section class="a7s a7g" data-gsec>${gsec(cardDi)}</section>
        <section class="hs-pn hs-seasonp"></section>
        <section class="hs-pn hs-rows"><div class="hs-rvslot"></div></section>
        ${notifyHtml(p)}`;
      /* PC: 카드 폭 사진 격자 아래 두 칸(왼쪽 칩·소개·근거·시기·응급실 / 오른쪽 352px 따라오는 판정 + 날짜 7칸) */
      box.innerHTML = wide() ? `${head(p)}<div class="hs-stack a7 a7c a7pc">${note}<div class="pcols"><div class="pl"><div class="a7lead" data-lead></div>${lower}</div>
          <aside class="pr" aria-label="판정"><div class="verdict-card vd"><div data-vbox>${vbox(cardDi)}</div>${wantLine(p)}<div class="wk">${wk.head}${wk.body}</div></div></aside></div></div>`
        : `${head(p)}<div class="hs-stack a7 a7c">${note}
        <section class="a7s a7v"><div class="verdict-card vbox vd" data-vbox>${vbox(cardDi)}</div>${wantLine(p)}</section>
        <section class="a7s a7w">${wk.head}${wk.body}</section>
        ${lower}</div>`;
      wireNotify(box, p);
      const pickDay = k => {
        cardDi = k; const vb = box.querySelector('[data-vbox]'), gs = box.querySelector('[data-gsec]');
        if (vb) vb.innerHTML = vbox(k); if (gs) gs.innerHTML = gsec(k);
        box.querySelectorAll('.week [data-day]').forEach(b => { const on = +b.dataset.day === k; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
        wireSkill(); setDock(p, r, k); markMain(p, r, k);
      };
      const wireSkill = () => box.querySelectorAll('[data-cskill]').forEach(b => b.onclick = e => { e.stopPropagation(); setSkill(act.id, b.dataset.cskill); const keep = cardDi; render(p, judgeFrom(r.data, act, p)); if (keep) { const d2 = box.querySelector(`.week [data-day="${keep}"]`); d2?.click(); } });
      wireSkill();
      box.querySelectorAll('.week [data-day]').forEach(b => b.onclick = e => { e.stopPropagation(); pickDay(+b.dataset.day); });
      box.querySelector('[data-to15]')?.addEventListener('click', e => { e.preventDefault(); e.stopPropagation();
        try { sessionStorage.setItem(`ac:detailday:${p.id}:${act.id}`, JSON.stringify({ di: cardDi })); sessionStorage.setItem('ac:t3go', 'dates'); } catch { /* */ }
        expandTo(`#/detail/${encodeURIComponent(p.id)}/${act.id}`); });
      setDock(p, r, cardDi); markMain(p, r, cardDi);
    }
    extras(box, p, r, single);
  }
  // 판정과 상관없는 장소 자료(경보 띠·좋아요·후기·여행 줄·시기·안전 한 줄·사진·태그·소개)와 단추 연결.
  // 12-15 2-4: 판정을 받기 전(r.loading)에도 같은 것을 먼저 붙인다. 판정이 오면 render 가 다시 그리며 한 번 더 부른다.
  function extras(box, p, r, single = false) {
    if (r.loading) {
      wireNotify(box, p);
      box.querySelector('[data-detail]')?.addEventListener('click', e => { e.preventDefault(); const href = e.currentTarget.getAttribute('href'); if (!r.statusOnly) try { localStorage.setItem('ac:easy', '1'); } catch { /* */ } expandTo(href); });
      box.querySelector('[data-cmp]')?.addEventListener('click', () => onCompare({ p, act }));
    }
    // 이 장소 날씨·환경 자료: 종목과 상관없이 모든 값을 겹치지 않게 묶어 맨 아래 접어 둔다(장소 화면·판정 화면과 같은 규칙)
    if (p.id && !String(p.id).startsWith('pt:')) mountAdvisory(box, p, '.hs-head');   // 여행경보 띠(12-10)
    wireLike(box, p);   // 좋아요(12-11)
    if (r.loading && worldOn()) import('./world_home.js?v=20261222230820').then(m => m.mountAlt(box, p)).catch(() => {});   /* 개편 F 미리보기: 맨 아래 대안 칸 */
    { const rvs = box.querySelector('.hs-rvslot');   // 카드 후기 최대 3개(12-11). '더보기'·'첫 후기'는 상세 소개 탭의 후기 칸으로
      if (rvs) { const sa = p.acts?.includes(act.id) ? act.id : (p.acts?.[0] || act.id), go = k => { try { sessionStorage.setItem('ac:t3go', k); } catch { /* */ } expandTo(`#/detail/${encodeURIComponent(p.id)}/${sa}`); };
        cardReviews(rvs, p, { icon: ico, onMore: () => go('reviews'), onWrite: () => go('reviewsw'), onSize: () => { if (box === $('#h2sheet') && !wide() && stageNow >= 1) requestAnimationFrame(() => setStage(stageNow)); } }); } }
    if (p.status && !r.statusOnly) box.querySelector('.hs-head')?.insertAdjacentHTML('afterend', statusBanner(p.status));   // 제한(허가 필요) 같은 상태는 판정 위에 안내만
    const envData = r.data || (r.multi ? lastData : null);
    if (envHtml && envData && !r.err) (box.querySelector('.hs-stack') || box).insertAdjacentHTML('beforeend', envHtml(envData));
    box.querySelector('[data-hfav]')?.addEventListener('click', e => { e.stopPropagation(); const b = e.currentTarget, on = fav.toggle(p); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); TR.onFavToggled(p, on); });
    if (p.id && !String(p.id).startsWith('pt:') && !box.querySelector('[data-trip-line]')) box.querySelector('.hs-t')?.insertAdjacentHTML('beforeend', TR.lineHtml(p.id));   // 12-21 여행 폴더: '○○ 여행에 들어 있음'
    box.querySelector('[data-back]').onclick = single && acts.length > 1 && lastData ? () => render(p, { multi: acts.map(a => ({ a, r: judgeFrom(lastData, a, p) })), data: lastData }) : back;
    box.querySelector('[data-retry]')?.addEventListener('click', () => show(p, 'hop'));
    // 여행 날짜(고른 경우): 판정 바로 위에 한 줄 — 멀면 지난 기록, 이번 주면 날짜 칸 표시. 자료가 아직 없어도 날짜는 늘 보인다.
    const anchor = box.querySelector('[data-ph]');
    const seaP = box.querySelector('.hs-seasonp');   // 2차 수정안: 여행 줄·시기 줄과 12달 막대는 시기 판 하나에
    if (!r.statusOnly && anchor) { const tsl = `<div class="trip-slot">${tripLine(null, getTrip())}</div>`; if (seaP) seaP.insertAdjacentHTML('afterbegin', tsl); else anchor.insertAdjacentHTML('afterend', tsl); if (getTrip() && daysUntil(getTrip().from) > 6) (box.querySelector('.hs-days-wrap') || box.querySelector('.hs-days'))?.insertAdjacentHTML('beforebegin', '<p class="days-cap">이번 주 예보</p>'); }
    // 여러 종목 카드: 여행 줄은 이 장소에서 되는 첫 종목의 지난 기록으로
    if (r.multi) { const fa = (r.multi.find(x => !x.r?.err)?.a) || act; climOf(p.id, fa).then(c => { const sl = box.querySelector('.trip-slot'); if (sl && box === $('#h2sheet')) sl.innerHTML = tripLine(c, getTrip()); }); }
    // 12달 막대(지난 기록): 날짜 줄 바로 아래(단계 2 안)
    if (!r.statusOnly && !r.multi) climOf(p.id, act).then(c => {
      if (box !== $('#h2sheet')) return;
      const slot = box.querySelector('.trip-slot'); if (slot) { slot.innerHTML = tripLine(c, getTrip()); const tl = slot.querySelector('.trip-line'); if (tl && c) { tl.classList.add('go'); tl.setAttribute('role', 'link'); tl.tabIndex = 0; tl.onclick = e => { e.stopPropagation(); location.hash = `#/season/${encodeURIComponent(p.id)}/${act.id}`; }; } }
      if (!c || box.querySelector('.hs-season')) return;
      const M = months(c.bins), now = new Date().getMonth(), t = getTrip();
      const tm = new Set(); if (t) for (let d = new Date(t.from + 'T00:00'), e = new Date((t.to || t.from) + 'T00:00'); d <= e && tm.size < 13; d.setDate(d.getDate() + 1)) tm.add(d.getMonth());
      const html = `<div class="hs-season"><div class="ms" role="img" aria-label="달마다 갈 만했던 날 비율(지난 기록)">${M.map((v, m) => `<button type="button" class="${m === now ? 'now' : ''}${tm.has(m) ? ' trip' : ''}" data-m="${m}" data-b="${band(v)}" title="${m + 1}월 · 갈 만한 날 ${v ?? '-'}%"><i style="--h:${v ?? 0}%"></i><small>${m + 1}</small></button>`).join('')}</div>
        <div class="ms-pc" aria-hidden="true">${M.map((v, m) => `<span class="${m === now ? 'now' : ''}">${v ?? '-'}</span>`).join(' ')}</div>
        <p class="ms-say" aria-live="polite"><span class="vh">월별 갈 만한 날 · 지난 5년간 기록${c.wave ? '' : ' · 날씨만'}</span></p></div>`;   // 12-15 P5: 달마다 % 숫자 줄 · D3: 위 시기 줄과 같은 설명은 화면에서 빼고 읽어 주기에만
      const sp2 = box.querySelector('.hs-seasonp'); if (sp2) sp2.insertAdjacentHTML('beforeend', html);   // 시기 판: 시기 줄 → 12달 막대 → % 줄
      else (box.querySelector('.hs-days-wrap') || box.querySelector('.hs-days') || box.querySelector('.hs-mwrap + .hs-ph') || box.querySelector('.hs-head')).insertAdjacentHTML('afterend', html);   // 7일 → 8~16일 경향 → 12달 막대 순
      const say = box.querySelector('.ms-say');
      box.querySelectorAll('.ms [data-m]').forEach(bt => bt.onclick = e => { e.stopPropagation(); const m = +bt.dataset.m, v = M[m]; box.querySelectorAll('.ms .sel').forEach(x => x.classList.remove('sel')); bt.classList.add('sel'); sstOf(p.id).then(T => { say.innerHTML = monthSay(m, v, T?.[m]); }); });
      if (!wide() && stageNow >= 1) requestAnimationFrame(() => setStage(stageNow));
    });
    // 안전 한 줄(12-09): 가장 가까운 챔버(다이빙 종목) 또는 응급실 + 반경 50km 안 개수. 누르면 자세히 보기 '준비' 탭의 안전 묶음으로
    const dvAct = ['scuba', 'diving'].includes(act.id) ? act.id : ['scuba', 'diving'].find(x => (p.acts || []).includes(x));
    if (!r.statusOnly && p.id && !String(p.id).startsWith('pt:') && p.acts?.length) nearOf(p.id).then(n => {
      if (box !== $('#h2sheet') || !n || box.querySelector('.hs-safe')) return;
      const dv = dvAct && n.ch != null, goAct = dvAct || (p.acts.includes(act.id) ? act.id : p.acts[0]);
      if (!dv && n.er == null) return;
      const el = document.createElement('button'); el.type = 'button'; el.className = `hs-safe${dv ? ' ch' : ''}`;
      // 12-10 사용자: '응급실 n · 병원 n' 개수는 애매 → 가장 중요한 곳 하나를 거리로. 확인된 응급실 > 큰 병원 > 병원
      const hosLine = n.erc != null ? ['가장 가까운 응급실', n.erc, ''] : n.bg != null ? ['가장 가까운 큰 병원', n.bg, '응급실 확인 필요'] : ['가장 가까운 병원', n.er, '응급실 확인 필요'];
      const title = dv ? ['가장 가까운 감압챔버', n.ch] : hosLine;
      const sub = dv ? (hosLine[1] == null ? '' : `<span>${hosLine[0].replace('가장 가까운 ', '')}</span><i>·</i><span>직선 ${kmText(hosLine[1])}</span>${hosLine[2] ? `<i>·</i><span>${hosLine[2]}</span>` : ''}`) : `${hosLine[2] ? `<span>${hosLine[2]}</span><i>·</i>` : ''}<span>목록·지도 보기</span>`;
      el.innerHTML = `${A7CROSS}<span class="hs-sf-t"><b><span>${title[0]}</span> <span>직선 ${kmText(title[1])}</span></b><small>${sub}</small></span>${ico('caret-right')}`;
      el.onclick = e => { e.stopPropagation(); try { sessionStorage.setItem('ac:t3go', 'safety'); } catch { /* */ } expandTo(`#/detail/${encodeURIComponent(p.id)}/${goAct}`); };
      const rowsP = box.querySelector('.hs-rows');   // 2차 수정안: 응급실·후기는 한 판 안의 두 줄
      const after = box.querySelector('.hs-season') || box.querySelector('.hs-days-wrap') || box.querySelector('.hs-days') || box.querySelector('.trip-slot');
      if (rowsP) rowsP.prepend(el); else if (after) after.after(el); else return;
      if (!wide() && stageNow >= 1) requestAnimationFrame(() => setStage(stageNow));
    });
    // 장소 사진 줄(등록 장소만)
    mediaOf(p.id).then(m => {
      // 기대 단어(세계 3대 다이빙 · 혹등고래 …): 출처 있는 특징 문장에서 뽑은 것만. 자세한 건 '자세히'에서
      const tg = m?.tags?.length && (box.querySelector('[data-lead]') || box.querySelector('.hs-t')); if (tg && !tg.querySelector('.hs-tags')) tg.insertAdjacentHTML('beforeend', `<p class="hs-tags">${m.tags.slice(0, 5).map(t => `<span>${esc(t)}</span>`).join('')}</p>`);
      // 무엇으로 유명한가 한두 줄(12-11). 누르면 상세 '소개' 탭의 이야기로
      const ht = m?.card && (box.querySelector('[data-lead]') || box.querySelector('.hs-t')), sa = p.acts?.includes(act.id) ? act.id : (p.acts?.[0] || act.id); if (ht && !ht.querySelector('.hs-why')) { ht.insertAdjacentHTML('beforeend', `<p class="hs-why"><span>${esc(m.card)}</span> <a href="#/detail/${encodeURIComponent(p.id)}/${sa}" data-story>소개 ›</a></p>`); if (m.rain) ht.insertAdjacentHTML('beforeend', `<p class="hs-rain"><b>비 오면</b> ${esc(m.rain)}</p>`);   /* 12-21 대표 결정 ③ 비 오는 날 대안(새 장소 자료 '날씨대안') */ ht.querySelector('[data-story]').onclick = e => { e.preventDefault(); e.stopPropagation(); try { sessionStorage.setItem('ac:t3go', 'story'); } catch { /* */ } expandTo(`#/detail/${encodeURIComponent(p.id)}/${sa}`); }; }
      const el = box.querySelector('[data-ph]'); if (!el) return; const reg = p.id && !String(p.id).startsWith('pt:') && p.acts?.length; if (!m?.photos?.length && !reg) return; el.innerHTML = ((wide() || innerWidth < 760) ? a7Grid(m, reg ? askHtml(m) : '') : a7Photos(m, reg ? askHtml(m) : ''));   /* 12-22 대표: 폰 왼쪽 카드도 PC처럼 사진 여러 장 */ wirePhotos(el, m); a7Slides(el, m); wireAsk(el, p.id); if (!wide() && stageNow >= 1) requestAnimationFrame(() => setStage(stageNow)); });
    requestAnimationFrame(() => requestAnimationFrame(() => $('.h2-body').classList.add('in')));
    if (!wide() && stageNow >= 1) requestAnimationFrame(() => setStage(stageNow));   // 내용이 바뀌면 같은 단계의 높이를 다시 맞춤
  }
  // 자세히 보기: 카드가 화면을 덮으며 커지는 동안 지도는 더 기울어 다가가고, 그 뒤 상세로 넘어간다
  function expandTo(href) {
    return (location.hash = href);   // 카드가 화면을 덮었다가 넘어가는 효과는 폰·PC 모두 끊겨 보여서 뺐다(12-09)
    app.classList.add('expanding');
    if (chosen) map.easeTo({ center: [chosen.lon, chosen.lat], zoom: map.getZoom() + 1.2, pitch: 62, duration: 650, easing: easeIO });
    setTimeout(() => { location.hash = href; }, 520);
  }
  // ---------- 폰 카드 단계 ----------
  // 0 = 닫힘(끝까지 내리면 선택 해제), 1 = 장소 이름·칩·소개까지(지도를 보며 다른 곳 고르기), 2 = 사진~날짜 줄(처음 열 때).
  // 12-15 사용자 지시로 두 단계만 둔다: 카드를 더 키우는 3단계는 없애고, 2단계 높이 그대로 카드 안에서 스크롤(스크롤 막대는 숨김).
  // 장소를 열 때도 이름만 살짝 보이는 중간 단계 없이, 내용이 그려지면 바로 2단계로 올라온다.
  const sheet = $('.h2-sheet');
  let stageNow = 0;
  const PEEK = 118, TAB = 70;
  // 내용 실제 높이(마지막 칸 아래 끝까지). scrollHeight 는 카드를 끌어 키우면 같이 커져서(빈 칸 포함) 짧은 카드가 끝없이 올라가고 그 자리에 멈췄다
  const contentH = () => { const b = $('.h2-body'), l = b?.lastElementChild; if (!l) return 26;
    const pb = parseFloat(getComputedStyle(b).paddingBottom) || 0;
    return Math.round(l.getBoundingClientRect().bottom - b.getBoundingClientRect().top + b.scrollTop + pb) + 26 + barH(); };
  const barH = () => sheet.querySelector(':scope > .a7bar')?.offsetHeight || 0;
  // 2단계(12-15 사용자 지시, 첨7): 위에 지도가 조금(약 150px, 위 단추 줄 포함)만 남을 만큼 높이. 내용이 짧으면 내용만큼. 넘치는 건 카드 안 스크롤.
  const compactH = () => Math.min(contentH(), innerHeight - TAB - 150);
  const nameH = () => {
    const body = $('.h2-body'), h = body?.querySelector('.hs-head');
    if (!h) return PEEK;
    // 12-22 대표 '최소로 내리면 반을 가림 — 제목과 좋아요 단추까지만': 머리 전체(태그·소개 글 포함) 대신 제목·좋아요 줄 아래 끝까지
    const ends = [...h.querySelectorAll('.hs-t > h2, .hs-t > .like-big, .hs-t > .sub')].map(x => x.getBoundingClientRect().bottom).filter(Boolean);
    const bot = ends.length ? Math.max(...ends) : h.getBoundingClientRect().bottom;
    return Math.round(bot - body.getBoundingClientRect().top + body.scrollTop + 26 + 6 + barH());
  };
  const stageH = n => n === 0 ? 0 : n === 1 ? nameH() : compactH();
  const padTo = h => { if (!map || wide() || camBusy) return;
    if (dock()) { map.easeTo({ ...(chosen?.lat != null ? { center: [chosen.lon, chosen.lat] } : {}), padding: dockPad(), duration: reduce() ? 0 : 480, easing: easeIO }); return; }   // 여백만 바꾸면 포인트로 가던 이동이 중간에 끊겨 엉뚱한 곳에 멈췄음 → 늘 고른 포인트를 그 자리로
    map.easeTo({ padding: { left: 0, top: 70, right: 0, bottom: h + 8 }, duration: reduce() ? 0 : 480, easing: easeIO }); };
  // 12-22 대표 '폰도 PC처럼 판정 카드를 왼쪽 접이식 칸에, 옆으로 밀면 접힘. 아래 판은 검색·목록': 폰 새 지구본에서 장소 카드 = 왼쪽 칸
  const dock = () => !wide() && document.body.classList.contains('ws-world');
  // 12-22 대표 '포인트를 누를 때마다 카드 오른쪽 그 자리에 포인트가': 지도 여백 = 왼쪽 카드(0.75배로 줄인 실제 폭, CSS --dkw와 같은 식) + 위 막대 + 아래 판 → 포인트가 카드 오른쪽 빈칸 한가운데
  const dockPad = () => ({ left: sheet.classList.contains('dk-off') ? 0 : Math.round(Math.min(innerWidth * 0.76, 320) * 0.75) + 20, top: 70, right: 0, bottom: dockBottom() });
  const dockBottom = () => {   // 왼쪽 칸 아래 끝 = 아래 판(지역 목록 또는 검색판) 위
    const B = document.body.classList, r = app.getBoundingClientRect();
    const bot = [B.contains('wl-on') && document.querySelector('.wl'), document.querySelector('.s5p')].find(x => x && x.getClientRects().length && x.getBoundingClientRect().height);
    const top = bot ? bot.getBoundingClientRect().top - r.top : r.height - 150;
    return Math.max(12, Math.round(r.height - top + 10));
  };
  let dkT = null;
  const dockPlace = () => {
    if (!dock()) return;
    app.style.setProperty('--dockb', dockBottom() + 'px');
    if (!dkT) {
      dkT = document.createElement('button'); dkT.type = 'button'; dkT.className = 'ws-t dk-t'; dkT.setAttribute('aria-label', '판정 카드 접고 펴기');
      dkT.innerHTML = '<svg viewBox="0 0 26 88" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0 C0 12 26 14 26 27 L26 61 C26 74 0 76 0 88 Z"/><path class="ol" d="M0 0 C0 12 26 14 26 27 L26 61 C26 74 0 76 0 88"/></svg><span>‹</span>';
      dkT.onclick = () => dockFold(!sheet.classList.contains('dk-off'));
      let hx = null;   // 손잡이를 잡고 밀어도 열고 닫힘(오른쪽 = 열기, 왼쪽 = 닫기)
      dkT.addEventListener('touchstart', e => { hx = e.touches[0].clientX; }, { passive: true });
      dkT.addEventListener('touchend', e => { if (hx == null) return; const dx = e.changedTouches[0].clientX - hx; hx = null; const off = sheet.classList.contains('dk-off'); if (dx > 24 && off) dockFold(false); else if (dx < -24 && !off) dockFold(true); }, { passive: true });
      app.appendChild(dkT);
    }
    requestAnimationFrame(() => {
      const ar = app.getBoundingClientRect(), sr = sheet.getBoundingClientRect();
      dkT.style.top = Math.round(sr.top - ar.top + sr.height / 2 - 44) + 'px';
      // 12-22 대표 '인덱스가 너무 따로 움직이고 반응도 느려': 가로 자리는 CSS(카드 폭 --dkw, 접힘 body.dk-folded)가 카드와 같은 움직임으로 잡음
      dkT.style.removeProperty('left'); document.body.classList.toggle('dk-folded', sheet.classList.contains('dk-off'));
      dkT.querySelector('span').textContent = sheet.classList.contains('dk-off') ? '›' : '‹';
    });
  };
  // 처음 열 땐 새 지구본(ws-world) 표시가 카드보다 늦게 붙음 → 붙는 순간·아래 판 높이가 바뀔 때마다 자리 다시 잡기
  const dockSync = () => { if (state === 'place' && dock()) { dockPlace(); } };
  new MutationObserver(m => { const was = m.some(r => !String(r.oldValue || '').includes('ws-world')); if (state === 'place' && dock() && was) { dispatchEvent(new Event('s5:peek')); setTimeout(() => padTo(0), 320); } dockSync(); }).observe(document.body, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });
  addEventListener('resize', dockSync); addEventListener('wl:stage', () => setTimeout(dockSync, 300));
  setTimeout(() => { const pn = document.querySelector('.s5p'); if (pn) new MutationObserver(() => setTimeout(dockSync, 280)).observe(pn, { attributes: true, attributeFilter: ['data-s'] }); }, 1500);
  const dockFold = off => { sheet.classList.toggle('dk-off', off); document.body.classList.toggle('dk-folded', off); dkT?.querySelector('span') && (dkT.querySelector('span').textContent = off ? '›' : '‹'); dockPlace(); setTimeout(dockPlace, 280); padTo(0); };
  function setStage(n, { pad = true } = {}) {
    if (wide()) { stageNow = n; return; }
    if (dock()) { stageNow = Math.min(n, 2); app.dataset.stage = stageNow; sheet.style.removeProperty('--sh'); if (n >= 1) { dispatchEvent(new Event('s5:peek')); dockPlace(); setTimeout(dockPlace, 300); if (pad) padTo(0); } return; }
    n = Math.min(n, 2);
    const changed = n !== stageNow; stageNow = n; app.dataset.stage = n;
    if (changed || n <= 1) { const b = $('.h2-body'); if (b) b.scrollTop = 0; }   // 같은 단계에서 내용만 바뀔 땐 읽던 자리 유지
    const h = stageH(n); sheet.style.setProperty('--sh', `${h}px`);
    if (pad && n >= 1) padTo(Math.max(h, PEEK));
  }
    // 끌기: 카드가 손가락을 그대로 따라가고, 놓으면 가장 가까운 단계로 붙는다(빠르게 튕기면 그 방향 다음 단계).
  // 맨 아래(0)까지 내리면 카드가 사라지며 장소 선택이 풀린다. 1단계는 카드 어디서나, 2단계는 머리·손잡이 또는 안쪽이 맨 위일 때 아래로(그 밖엔 카드 안 스크롤).
  let drag = null, dragMoved = false;
  $('.h2-grip').onclick = () => { if (!dragMoved && state === 'place') setStage(stageNow >= 2 ? 1 : 2); };
  const dragStart = (x, y, extra) => { const t = performance.now(); drag = { x, y, h: sheet.offsetHeight, moved: false, ly: y, lt: t, v: 0, ...extra }; dragMoved = false; };
  function dragMove(y) {
    const dy = y - drag.y;
    if (!drag.moved) { if (Math.abs(dy) < 6) return; drag.moved = dragMoved = true; sheet.classList.add('dragging'); }
    const t = performance.now(); if (t > drag.lt) { drag.v = drag.v * 0.4 + ((y - drag.ly) / (t - drag.lt)) * 0.6; drag.ly = y; drag.lt = t; }
    sheet.style.setProperty('--sh', `${Math.max(0, Math.min(stageH(2) + 24, drag.h - dy))}px`);
  }
  function dragEnd() {
    const d = drag; drag = null; if (!d?.moved) return;
    sheet.classList.remove('dragging');
    const cur = sheet.offsetHeight, hs = [0, stageH(1), stageH(2)];
    let i = hs.reduce((bi, h, k) => (Math.abs(h - cur) < Math.abs(hs[bi] - cur) ? k : bi), 0);
    if (d.v > 0.5) { i = 0; for (let k = 2; k >= 0; k--) if (hs[k] < cur - 4) { i = k; break; } }        // 아래로 튕김
    else if (d.v < -0.5) { i = 2; for (let k = 0; k <= 2; k++) if (hs[k] > cur + 4) { i = k; break; } }  // 위로 튕김
    if (i === 0) { sheet.style.setProperty('--sh', '0px'); back(); }
    else requestAnimationFrame(() => setStage(i));
    setTimeout(() => { dragMoved = false; }, 60);
  }
  const bodyEl = () => $('.h2-body');
  // 손가락(폰)
  // 폰 왼쪽 카드: 왼쪽으로 밀면 손가락을 따라 밀려 나가고, 놓을 때 3분의 1 넘게 밀었거나 빠르게 튕겼으면 접힘, 아니면 제자리(12-22 대표)
  let dkx = null;
  sheet.addEventListener('touchstart', e => { dkx = (dock() && e.touches.length === 1 && !sheet.classList.contains('dk-off') && !e.target.closest('.hs-tags, input, [class*="carousel"], [class*="slide"]'))
    ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now(), on: false, dx: 0, l0: 0 } : null; }, { passive: true });
  sheet.addEventListener('touchmove', e => { const d = dkx; if (!d) return; const dx = e.touches[0].clientX - d.x, dy = e.touches[0].clientY - d.y;
    if (!d.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { dkx = null; return; } if (dx > -8) return; d.on = true; sheet.style.setProperty('transition', 'none', 'important'); if (dkT) dkT.style.setProperty('transition', 'none', 'important'); }
    d.dx = Math.min(0, dx); sheet.style.setProperty('transform', `translateX(${d.dx}px) scale(var(--dkz, 1))`, 'important'); if (dkT) dkT.style.setProperty('transform', `translateX(${d.dx}px)`, 'important'); }, { passive: true });
  const dkEnd = () => { const d = dkx; dkx = null; if (!d?.on) return; const v = d.dx / Math.max(1, performance.now() - d.t);
    sheet.style.removeProperty('transition'); sheet.style.removeProperty('transform'); if (dkT) { dkT.style.removeProperty('transition'); dkT.style.removeProperty('transform'); }
    if (-d.dx > sheet.offsetWidth * 0.25 || v < -0.35) dockFold(true); else dockPlace(); };
  sheet.addEventListener('touchend', dkEnd, { passive: true }); sheet.addEventListener('touchcancel', dkEnd, { passive: true });
  sheet.addEventListener('touchstart', e => {
    if (wide() || dock() || state !== 'place' || e.touches.length > 1 || e.target.closest('input')) return;
    const head = !!e.target.closest(stageNow >= 2 ? '.h2-grip' : '.h2-grip, .hs-head');   // 2단계에선 머리를 밀어도 카드 안이 스크롤되게(끌기는 손잡이, 또는 맨 위에서 아래로)
    if (!head && !e.target.closest('.h2-body')) return;
    const t = e.touches[0]; dragStart(t.clientX, t.clientY, { touch: true, head, top: bodyEl().scrollTop <= 0 });
  }, { passive: true });
  sheet.addEventListener('touchmove', e => {
    if (!drag?.touch) return;
    if (e.touches.length > 1) { drag = null; sheet.classList.remove('dragging'); return; }
    const t = e.touches[0], dx = t.clientX - drag.x, dy = t.clientY - drag.y;
    if (!drag.moved) {
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 6) { drag = null; return; }                      // 가로(사진 줄 넘기기)는 그대로
      if (stageNow >= 2 && !drag.head && !(drag.top && dy > 0 && bodyEl().scrollTop <= 0)) { if (Math.abs(dy) > 6) drag = null; return; }   // 안쪽 스크롤 우선
    }
    e.preventDefault(); dragMove(t.clientY);
  }, { passive: false });
  sheet.addEventListener('touchend', () => { if (drag?.touch) dragEnd(); });
  sheet.addEventListener('touchcancel', () => { if (drag?.touch) dragEnd(); });
  // 마우스(폰 크기로 줄인 PC 창)
  sheet.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || wide() || dock() || state !== 'place' || e.button > 0) return;
    if (!e.target.closest('.h2-grip, .hs-head') && !(stageNow <= 1 && e.target.closest('.h2-body'))) return;
    if (e.target.closest('button:not(.h2-grip), a, input')) return;
    dragStart(e.clientX, e.clientY, { id: e.pointerId });
  });
  const movePtr = e => { if (drag && !drag.touch && e.pointerId === drag.id) dragMove(e.clientY); };
  addEventListener('pointermove', movePtr, { passive: true });
  const endPtr = e => { if (drag && !drag.touch && e.pointerId === drag.id) dragEnd(); };
  addEventListener('pointerup', endPtr); addEventListener('pointercancel', endPtr);
  addEventListener('keydown', onKey);
  function onKey(e) { if (parked) return; if (e.key === 'Escape' && state === 'place') back(); }

  // ---------- 찾기: 등록 장소 → 지명(Photon) → 엔터 때 주소(Nominatim) → 좌표 ----------
  const q = $('#h2q'), res = $('#h2res');
  let tq;
  const coordOf = s => { const m = s.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/); return m && Math.abs(+m[1]) <= 90 && Math.abs(+m[2]) <= 180 ? { lat: +m[1], lon: +m[2] } : null; };
  const hay = x => [x.name, x.area, x.region, ...(x.aliases || [])].join(' ').toLowerCase();
  // 결과 목록은 검색칸 위 남은 화면 안에서만(폰 키보드가 올라와도 위가 잘리지 않게), 넘치면 안에서 스크롤
  const fitRes = () => { if (res.hidden) return; const vv = window.visualViewport, top = vv ? vv.offsetTop : 0, r = q.getBoundingClientRect();
    const room = innerWidth >= 760 ? innerHeight - r.bottom - 24 : r.top - top - 16; res.style.maxHeight = `${Math.max(140, room)}px`; };
  window.visualViewport?.addEventListener('resize', fitRes); window.visualViewport?.addEventListener('scroll', fitRes);
  // 검색 결과가 떠 있는 동안 커뮤니티 단추가 결과를 가리지 않게(12-13 평가)
  new MutationObserver(() => { if (res.hidden) document.body.classList.remove('h2-searching'); }).observe(res, { attributes: true, attributeFilter: ['hidden'] });
  /* 12-17(피드백: '한라산'에 동명 지명·무관한 결과가 섞임): 등록 장소가 있으면 일반 지명·주소는 3개까지, '다른 지명·주소' 구분 줄 아래로 */
  const isLoc = it => it.kind === 'spot' || it.kind === 'region' || it.kind === 'coord';
  const list = (items, note = '') => {
    if (items.some(isLoc)) { let n = 0; items = items.filter(it => isLoc(it) || n++ < 3); }
    const sepAt = items.some(isLoc) ? items.findIndex(it => !isLoc(it)) : -1;
    res.hidden = false; requestAnimationFrame(fitRes); document.body.classList.add('h2-searching');
    items.filter(it => it.place).slice(0, 3).forEach(it => warm(it.place));   /* 6차 perf: 검색 결과 앞 3곳 자료 미리 */
    res.innerHTML = (items.length ? items.map((it, k) => `${k === sepAt ? '<li class="sep" role="presentation">다른 지명·주소</li>' : ''}<li><button type="button" data-k="${k}">${ico(it.kind === 'spot' ? 'star-four' : it.kind === 'region' ? 'globe-hemisphere-east' : it.kind === 'coord' ? 'crosshair' : it.kind === 'addr' ? 'house-line' : 'map-pin')}<span><b>${esc(it.name)}</b><small>${esc(it.sub)}</small></span><em>${{ spot: '등록 장소', region: '지역', addr: '주소', coord: '좌표', name: '지명' }[it.kind]}</em></button></li>`).join('') : '<li class="none">찾지 못했습니다. 엔터를 누르면 주소로도 찾아봅니다.</li>') + (note ? `<li class="note">${note}</li>` : '');
    res.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const it = items[+b.dataset.k]; res.hidden = true; q.value = ''; q.blur(); pickItem(it); });
  };
  const pickItem = it => {
      if (it.kind === 'region') {   // 나라·지역: 그 포인트들이 지도에 다 보이게
        const la = it.places.map(p => p.lat), lo = it.places.map(p => p.lon);
        if (state !== 'globe') { history.replaceState(null, '', '#/map'); toGlobe?.(); }
        setTimeout(() => { if (!map) return; spinning = false; clearTimeout(idleT);   // 지구본 회전이 이동을 덮어쓰지 않게
          // fitBounds 는 왼쪽 패널 여백(padding)까지 빼고 계산해 오히려 멀어진다 → 보이는 칸 넓이로 직접 계산해 그쪽 가운데로
          const pd = map.getPadding(), el = map.getContainer(), aw = Math.max(220, el.clientWidth - (pd.left || 0) - (pd.right || 0) - 80), ah = Math.max(220, el.clientHeight - (pd.top || 0) - (pd.bottom || 0) - 80);
          const lonSpan = Math.max(0.5, Math.max(...lo) - Math.min(...lo)), latSpan = Math.max(0.5, Math.max(...la) - Math.min(...la));
          const z = Math.max(2.5, Math.min(7, Math.log2(Math.min(aw * 360 / (512 * lonSpan), ah * 170 / (512 * latSpan)))));
          map.flyTo({ center: [(Math.max(...lo) + Math.min(...lo)) / 2, (Math.max(...la) + Math.min(...la)) / 2], zoom: z, pitch: 0, bearing: 0, duration: reduce() ? 0 : 1600, essential: true });
          map.once('moveend', () => pauseSpin()); }, 60);
        return;
      }
      go(it.place || { lat: it.lat, lon: it.lon, name: it.name, area: it.sub });
  };
  async function names(s) {
    const c = map?.getCenter() || { lat: 36, lng: 127 };
    const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(s)}&limit=8&lat=${c.lat.toFixed(2)}&lon=${c.lng.toFixed(2)}`).then(r => r.json()).catch(() => ({}));
    const PLACE = /^(county|city|town|village|hamlet|suburb|island|islet|archipelago|beach|bay|cape|peak|mountain|volcano|reef|strait|state|region|province|district|locality|neighbourhood|nature_reserve|national_park|coastline|water|lake|aerodrome)$/;
    const seen = new Set();
    // 12-22 뮤즈 재검 '우도에 우루과이': 한글로 찾았는데 한글 이름이 찾는 말과 겹치지 않으면(비슷한 글자만) 뺌
    const nz = t => String(t || '').replace(/\s+/g, ''), hq = /[가-힣]/.test(s), sq = nz(s);
    return (r.features || []).map(f => ({ f, P: f.properties })).filter(({ P }) => P.name && !(hq && /[가-힣]/.test(P.name) && !nz(P.name).includes(sq) && !sq.includes(nz(P.name))) && !seen.has(P.name + P.state) && seen.add(P.name + P.state))
      .sort((a, b) => PLACE.test(b.P.osm_value) - PLACE.test(a.P.osm_value)).slice(0, 4)
      .map(({ f, P }) => ({ kind: 'name', name: P.name, sub: [P.county, P.state, P.country].filter(Boolean).join(' · '), lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0] }));
  }
  // 등록 장소 찾기 + 나라·지역 이름이면 '○○ 포인트 N곳 · 지도에서 모두 보기'를 맨 위에
  const spotItems = s => {
    const inReg = places.filter(p => regionMatch(p, s));
    const reg = inReg.length >= 3 ? [{ kind: 'region', name: `${s} 포인트 ${inReg.length}곳`, sub: '지도에서 모두 보기', places: inReg }] : [];
    return [...reg, ...(places.filter(p => placeMatch(p, s)).sort((a, b) => fitsAny(b) - fitsAny(a)).slice(0, reg.length ? 5 : 4).map(p => ({ kind: 'spot', name: p.name, sub: [[p.area, p.region].filter(Boolean).join(' · '), (p.acts || []).map(id => activityById(id)?.short).filter(Boolean).join('·')].filter(Boolean).join(' · '), place: p })))];
  };
  q.oninput = () => {
    clearTimeout(tq); const s = q.value.trim(); if (!s) { res.hidden = true; return; }
    const c = coordOf(s); if (c) return list([{ kind: 'coord', name: `${c.lat}, ${c.lon}`, sub: '이 좌표로 이동', ...c }]);
    // 등록 장소는 지금 켠 종목과 상관없이 전부 찾는다(종목은 작게 표시)
    const loc = spotItems(s);
    list(loc, '지명 찾는 중…');
    searchHit(s, loc.length > 0);   // 사이트 안 검색어(등록 장소가 없으면 '없던 검색어')
    tq = setTimeout(async () => { const n = await names(s); if (q.value.trim() === s) list([...loc, ...n], '지명 © OpenStreetMap (Photon)'); }, 280);
  };
  $('.h2-search').onsubmit = async e => {
    e.preventDefault(); const s = q.value.trim(); if (!s) return;
    const c = coordOf(s); if (c) { res.hidden = true; return go(c); }
    const loc = spotItems(s);
    list(loc, '주소 찾는 중… (OpenStreetMap)');   // 등록 장소 결과는 지우지 않는다(엔터 치면 사라져 '찾지 못했다'로 보이던 문제)
    // OSM 주소 검색은 입력 중 자동 검색이 금지라 엔터 때 한 번만 부른다. 6초 안에 답이 없으면 포기
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), 6000);
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=${window.__lang && window.__lang !== 'ko' ? (window.__lang === 'zh' ? 'zh-CN' : window.__lang) : 'ko'}&q=${encodeURIComponent(s)}`, { signal: ac.signal }).then(r => r.json()).catch(() => []);
    clearTimeout(to);
    const n = await Promise.race([names(s), new Promise(ok => setTimeout(() => ok([]), 5000))]);
    if (q.value.trim() !== s) return;
    list([...loc, ...(Array.isArray(r) ? r : []).map(x => ({ kind: 'addr', name: x.display_name.split(',')[0], sub: x.display_name.split(',').slice(1, 4).join(',').trim(), lat: +x.lat, lon: +x.lon })), ...n], '주소·지명 © OpenStreetMap');
  };
  root.addEventListener('click', e => { if (!e.target.closest('.h2-search')) res.hidden = true; });
  // 12-22 대표 '검색창 하나로': 가운데 '어디 가세요?' 칸이 등록 장소·지명·주소·좌표도 찾도록 여기 찾기를 빌려 줌
  window.__h2 = { coordOf, spots: spotItems, names, pick: pickItem, hit: searchHit,
    addr: async s => { const ac = new AbortController(), to = setTimeout(() => ac.abort(), 6000);
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=${window.__lang && window.__lang !== 'ko' ? (window.__lang === 'zh' ? 'zh-CN' : window.__lang) : 'ko'}&q=${encodeURIComponent(s)}`, { signal: ac.signal }).then(r => r.json()).catch(() => []);
      clearTimeout(to); return (Array.isArray(r) ? r : []).map(x => ({ kind: 'addr', name: x.display_name.split(',')[0], sub: x.display_name.split(',').slice(1, 4).join(',').trim(), lat: +x.lat, lon: +x.lon })); } };
  s5 = mountS5Map({ root, app, places, loadPlace, warm: p => warm(p), judge: judgeFrom, fitsOne, go: p => go(p), getMap: () => map, isGlobe: () => state === 'globe', pad: () => homePad(), state: () => ({ act, acts, actsOff }),
    stopSpin: () => { spinning = false; clearTimeout(idleT); }, repad: () => { if (map && !parked && state === 'globe') map.easeTo({ padding: homePad(), duration: reduce() ? 0 : 400 }); } });

  return {
    // 주소가 바뀌었을 때(뒤로가기 등): 장소가 있으면 그곳, 없으면 지구본
    sync(place, actId) {
      if (actId && actId !== act.id && activityById(actId)) { act = activityById(actId); if (!acts.some(x => x.id === act.id)) acts = [act]; else acts = [act, ...acts.filter(x => x.id !== act.id)]; store.set('ac:homeActs', acts.map(x => x.id)); drawActs(); refreshSpots(); }
      if (!map) return;
      if (place) { if (!chosen || chosen.id !== place.id) show(place, 'hop'); }
      else if (state !== 'globe') toGlobe();
    },
    destroy() { destroyed = true; cancelAnimationFrame(spinRaf); removeEventListener('resize', onResize); removeEventListener('resize', reflow); removeEventListener('keydown', onKey); removeEventListener('pointerup', endPtr); removeEventListener('pointercancel', endPtr); removeEventListener('pointermove', movePtr); try { map?.remove(); } catch { /* */ } },
    // 다른 화면으로 갈 때 지구본을 없애지 않고 쉬게 했다가, 돌아오면 그대로 다시 보여 준다(매번 새로 만들면 지구본이 늦게 그려져 버벅였다)
    park() { parked = true; cancelAnimationFrame(spinRaf); spinRaf = 0; },
    unpark() { parked = false; app.classList.remove('expanding'); if (!map) return; map.resize(); onResize(); if (spinning && state === 'globe') spin(); },
    get el() { return root; },
    reset() { resetGlobe(); },
    tour() { runTour(); },   /* 6차: 사용법 다시 보기에서 지도 안내 짚어 보기 */
  };
}

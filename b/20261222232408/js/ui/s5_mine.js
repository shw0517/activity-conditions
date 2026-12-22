/* 5차 찜 목록(12-16 사용자 최종안 a5). 시안: reports/GONOGO 디자인 시안 5차 핵심 화면 (2026-12-16)/만져보기/mine/a5
   맨 위 검색 + 화면 안 탭 [장소별 · 날짜별 · 지도 │ 나라별 장소].
   장소별 = 애플 날씨식 장소 판(오늘 가장 좋은 판정 낱말 · 오늘 24시간 띠). 줄 전체를 누르면 장소 화면(폰은 넘어가고 PC는 오른쪽).
   장소 화면 = 머리 · 판정 · 종목 칩 · 오늘 24시간 띠 · 7일 [막대 | 표] · 잉크 '장소 카드 열기' · '지도에서 보기'.
   날짜별 = 주간 계획(폰 날짜 기둥 / PC 옆판 + 주 격자). 지도 = 지도 + 낮은 카드(PC 왼쪽 목록). 나라별 = 나라 → 지역 → 장소 + 별.
   판정은 저장한 장소만, 지도 카드와 같은 엔진(home.js judgeFrom)으로. 7일 = 카드 날짜 7칸과 같은 계산(판정 날 뒤는 날씨만).
   저장·알림 자료는 app.js(favs·toggleFav)·notify.js 것을 그대로 쓴다(모양을 바꾸지 않음). */
import * as TR from './trips.js?v=20261222232408';
import { judgeFrom } from './home.js?v=20261222232408';
import { vword, verdictText, ic, esc } from './a7.js?v=20261222232408';
import { local, hhmm } from '../engine/engine.js?v=20261222232408';
import { dayWx, extDays } from '../engine/wx.js?v=20261222232408';
import { bellBtn, wireNotify, alertCountLine } from './notify.js?v=20261222232408';
import { mountMini, ACT_COLOR } from './map.js?v=20261222232408';
import { noJudge, lockOf } from './pointmeta.js?v=20261222232408';
import { placeMatch, skey } from '../searchkey.js?v=20261222232408';

const DAY = 86400e3;
const isPC = () => matchMedia('(min-width: 900px)').matches;
const STAR_F = '<svg class="s5m-starf" viewBox="0 0 256 256" aria-hidden="true"><path fill="currentColor" d="M234.3 98.8a14 14 0 0 0-12.1-9.7l-59-5.1-23.1-55a14 14 0 0 0-25.8 0l-23 55-59.1 5.1a14 14 0 0 0-8 24.6l44.8 39.1-13.4 58a14 14 0 0 0 20.9 15.2l50.5-30.7 50.6 30.7a14 14 0 0 0 20.9-15.2l-13.4-58 44.8-39.1a14 14 0 0 0 3.9-14.9Z"/></svg>';
const star = on => (on ? STAR_F : ic('star'));

/* ---------- 상태(화면을 다시 그려도 남는다) ---------- */
const S = { trip: null, view: 'place', place: null, d7: 'bar', act: {}, cell: null, dsel: null, flt: true, hide: {}, sel: null, fd: null, day: 0, pick: null, hl: null, c: null, r: null, q: '', more: {} };
const R = new Map();   /* 장소 id → { st: wait|ok|err|lock, data, acts } */
let C = null, root = null, mapCtl = null, ptMaps = new Map(), io = null, redrawT = 0, lastPC = null;

/* ---------- 저장한 장소 ---------- */
const favList = () => C.favs().filter(f => !S.trip || (TR.trips().find(t => t.id === S.trip)?.ids || []).includes(f.id)).map(f => {   /* 12-21 여행 고르면 그 여행 장소만 */
  const p0 = C.placeById(f.id), custom = String(f.id).startsWith('pt:');
  const p = p0 || { ...f, custom };
  return { f, p, id: f.id, n: f.name || p.name, custom: !!p.custom || custom };
});
const subOf = x => (x.custom ? (x.p.area || '지도에서 고른 지점') : [x.p.area, x.p.region].filter(Boolean).join(' · '));
const byId = id => favList().find(x => x.id === id) || null;
const bellOn = p => / on"/.test(bellBtn(p).split('>')[0]);
const inKorea = p => p.lat != null && p.lat > 32.5 && p.lat < 39 && p.lon > 124 && p.lon < 132.2;

/* ---------- 자료 받기: 보이는 것부터, 세 곳씩 ---------- */
const Q = []; let running = 0;
function compute(p, data) {
  if (noJudge(p)) return { st: 'lock', data, lock: lockOf(p), acts: [] };
  const tagged = a => !p.acts || (a.matchActs || [a.id]).some(x => p.acts.includes(x));
  const acts = [];
  for (const a of C.ACTIVITIES.filter(a => C.fits(a, p, data) && tagged(a))) {
    let r; try { r = judgeFrom(data, a, p); } catch { continue; }
    if (!r?.days || !r.best) continue;
    acts.push({ a, r, idx0: Math.max(0, r.days.indexOf(r.day)), wo: !!r.check?.note });
  }
  return { st: 'ok', data, acts };
}
function want(x, front = false) {
  const e = R.get(x.id);
  if (e && e.st !== 'err') return;
  R.set(x.id, { st: 'wait' });
  if (front) Q.unshift(x); else Q.push(x);
  pump();
}
function pump() {
  while (running < 3 && Q.length) {
    const x = Q.shift(); running++;
    C.loadPlace(x.p).then(d => R.set(x.id, compute(x.p, d))).catch(err => R.set(x.id, { st: 'err', msg: err?.message || '' }))
      .finally(() => { running--; pump(); later(); });
  }
}
function later() { if (redrawT) return; redrawT = requestAnimationFrame(() => { redrawT = 0; if (root && document.body.contains(root) && S.view !== 'places') draw(); }); }

/* ---------- 판정 값 ---------- */
const bestAt = (x, k) => (k === 0 ? x.r.best : x.r.days[x.idx0 + k]?.best);
const dayAt = (x, k) => (k === 0 ? x.r.day : x.r.days[x.idx0 + k]);
const lvAt = (x, k) => bestAt(x, k)?.level;
const word = (x, lv) => (x.wo ? verdictText(x.a, lv, true) : vword(x.a, lv));
const WO = ['좋음', '괜찮음', '주의', '나쁨'];
const cword = (x, lv) => (x.wo ? WO[lv] : vword(x.a, lv));   /* 표 칸: 날씨만 판정은 '날씨'를 빼고(칸이 좁음) */
const vb = (x, lv) => `<b class="s5m-v" data-lv="${lv}">${esc(word(x, lv))}</b>`;
const tm = (x, b, off) => (b ? `${hhmm(b.from, off)}~${hhmm(b.to, off)}` : '');
const hh = (b, off) => (b ? `${hhmm(b.from, off).slice(0, 2)}~${hhmm(b.to, off).slice(0, 2)}` : '');
function topAt(e, k) {
  let t = null;
  for (const x of e.acts) { const b = bestAt(x, k); if (!b) continue; if (!t || b.level < t.b.level || (b.level === t.b.level && b.count > t.b.count)) t = { x, b }; }
  return t;
}
const judgedN = e => Math.max(0, ...e.acts.map(x => x.r.days.length - x.idx0));
const offOf = e => e?.data?.offset ?? -new Date().getTimezoneOffset() * 60;
const dLab = (k, off) => local(Date.now() + k * DAY, off);
function wxAt(e, k) {
  const L = dLab(k, offOf(e));
  return dayWx(e.data, L.key) || extDays(e.data).find(z => z.label.key === L.key) || null;
}
function nowWx(e) {
  const d = e.data, now = Date.now(), i = d?.times?.findIndex(ms => ms <= now && now < ms + 3600e3);
  const t = i >= 0 ? d.v.temp?.[i] : null, w = dayWx(d, dLab(0, d.offset).key);
  return t == null ? null : { icon: w?.icon || 'thermometer', t: Math.round(t) };
}
const focusAct = e => e.acts.find(x => x.a.id === S.act[S.place]) || topAt(e, 0)?.x || e.acts[0];

/* ---------- 24시간 띠(06시 → 다음 날 06시). 시간마다 판정 색, 가장 좋은 때는 진하게 ---------- */
function band(x, k, off, today) {
  const d = dayAt(x, k), b = bestAt(x, k); if (!d) return '<div class="s5m-bd"></div>';
  const base = d.label.key, pos = H => Math.max(0, Math.min(100, (H - 6) / 24 * 100));
  const hr = h => { const L = local(h.ms, off); return L.h + (L.key !== base ? 24 : 0); };
  const segs = [];
  d.hours.forEach(h => {
    const H = hr(h), on = b && h.ms >= b.from && h.ms < b.to, last = segs[segs.length - 1];
    if (last && last.lv === h.level && last.on === on && Math.abs(last.e - H) < 0.01) last.e = H + 1; else segs.push({ s: H, e: H + 1, lv: h.level, on });
  });
  let now = '';
  if (today) { const L = local(Date.now(), off); const H = L.h + new Date().getMinutes() / 60 + (L.key !== base ? 24 : 0); if (H >= 6 && H <= 30) now = `<span class="now" style="left:${pos(H)}%"></span>`; }
  return `<div class="s5m-bd" role="img" aria-label="${esc(`${x.a.short} 좋은 때 ${tm(x, b, off)}`)}">${segs.map(s => `<i data-lv="${s.lv}" class="${s.on ? '' : 'dim'}" style="left:${pos(s.s)}%;width:${pos(s.e) - pos(s.s)}%"></i>`).join('')}${now}</div>`;
}
const bdLab = '<div class="s5m-bdlab"><span>06</span><span>12</span><span>18</span><span>00</span><span>06</span></div>';

/* ---------- 위: 검색 + 보기 전환 ---------- */
const countries = () => { const m = new Map(); C.PLACES.forEach(p => m.set(p.region, (m.get(p.region) || 0) + 1)); return [...m.entries()].sort((a, b) => b[1] - a[1]); };
const areaOf = p => (p.area || '기타').split(' ')[0];
function srch() {
  return `<label class="s5m-srch" role="search">${ic('magnifying-glass')}<input type="search" id="s5mq" placeholder="장소 이름, 지역, 나라" aria-label="장소 검색" autocomplete="off" value="${esc(S.q)}">${S.q ? `<button type="button" class="clr" data-clr aria-label="지우기">${ic('x')}</button>` : ''}</label>`;
}
function tabs() {
  const n = favList().length, it = [['place', `장소별 <span class="n">${n}</span>`], ['day', '날짜별'], ['map', '지도']];
  return `<nav class="s5m-tabs" aria-label="보기">${it.map(([v, t]) => `<button type="button" data-view="${v}" class="${S.view === v ? 'on' : ''}" aria-pressed="${S.view === v}">${t}</button>`).join('')}<span class="sp"></span><button type="button" data-view="places" class="ctry${S.view === 'places' ? ' on' : ''}" aria-pressed="${S.view === 'places'}">나라별 장소 <span class="n">${countries().length}개 나라</span></button></nav>`;
}
/* 12-21 여행 폴더 칩: 전체 · 여행별(여행이 하나라도 있을 때만) */
function tripChips() {
  const L = TR.trips(); if (!L.length) return `<nav class="s5m-trips" aria-label="여행">${TR.myTripLink('', '내 여행 만들기')}</nav>`;   /* 3판: 찜 → 내 여행(js/ui/mytrip.js) */
  if (S.trip && !L.some(t => t.id === S.trip)) S.trip = null;
  const all = C.favs().length;
  return `<nav class="s5m-trips" aria-label="여행">${[`<button type="button" data-trip="" class="${!S.trip ? 'on' : ''}" aria-pressed="${!S.trip}">전체 <span class="n">${all}</span></button>`, ...L.map(t => `<button type="button" data-trip="${esc(t.id)}" class="${S.trip === t.id ? 'on' : ''}" aria-pressed="${S.trip === t.id}"><i class="tr-ring"></i>${esc(t.name)} <small>${esc(TR.dates(t))}</small> <span class="n">${t.ids.length}</span></button>`)].join('')}${TR.myTripLink(S.trip, '내 여행 · 날마다 판정')}</nav>`;
}
const topHtml = () => (isPC() ? `<div class="s5m-top">${tabs()}${srch()}</div>${tripChips()}` : `<div class="s5m-top">${srch()}${tabs()}</div>${tripChips()}`);
const nudge = () => (C.nudge() || '').replace('class="ac-nudge panel"', 'class="ac-nudge panel s5m-nudge"');
const headLine = sub => `<div class="s5m-head"><h2>저장한 장소</h2><small>${favList().length}곳 · ${sub}</small></div>`;
function emptyPan(big = true) {
  return `<section class="panel s5m-empty">${ic('star')}<b>저장한 장소가 없습니다</b><small>장소나 지도에서 고른 지점의 별 버튼을 누르면 여기에 모입니다.</small>${big ? `<a class="s5m-ink" href="#/map">${ic('map-trifold')}지도로 가기</a><button type="button" class="s5m-lk" data-view="places">나라별 장소 보기</button>` : ''}</section>`;
}
const loadingTxt = '<span class="s5m-wait">불러오는 중</span>';

/* ---------- 장소 줄(애플 날씨식) · 줄 전체가 단추 ---------- */
function rowHead(x, k = 0) {
  const e = R.get(x.id) || { st: 'wait' }, off = offOf(e);
  const nm = `<span class="nm"><b>${x.custom ? ic('crosshair-simple') : ''}<span class="t">${esc(x.n)}</span></b><small>${esc(subOf(x))}</small></span>`;
  const bell = !x.custom && bellOn(x.p) ? `<span class="mark" title="알림 걸어 둠">${ic('bell-ringing')}알림</span>` : '';
  let vd = '', bd = '', oth = '', wx = '';
  if (e.st === 'ok' && e.acts.length) {
    const t = topAt(e, k);
    if (t) {
      vd = `<span class="vd"><small>${ic(t.x.a.icon)}${esc(t.x.a.short)}</small><b class="t-verdict s5m-v" data-lv="${t.b.level}">${esc(word(t.x, t.b.level))}</b></span>`;
      bd = `<span class="band">${band(t.x, k, off, k === 0)}<span class="bt">${k === 0 ? '오늘' : `${dLab(k, off).d}일`} 좋은 때 <b>${t.b.level >= 3 ? '없음' : tm(t.x, t.b, off)}</b></span></span>`;
      const os = e.acts.filter(y => y !== t.x && bestAt(y, k));
      oth = os.length ? os.map(y => `<span>${esc(y.a.short)} ${vb(y, lvAt(y, k))}</span>`).join('') : '<span class="none">다른 종목 없음</span>';
    } else vd = '<span class="vd"><small>이 날은 판정이 없습니다.</small></span>';
    const w = k === 0 ? nowWx(e) : wxAt(e, k);
    wx = w ? `<span class="wx">${ic(w.icon)}${k === 0 ? w.t : w.tmax}°</span>` : '';
  } else if (e.st === 'ok') vd = '<span class="vd"><small>판정할 종목이 없습니다.</small></span>';
  else if (e.st === 'lock') vd = `<span class="vd"><small>${esc(e.lock)}</small></span>`;
  else if (e.st === 'err') vd = '<span class="vd"><small>자료 없음</small></span>';
  else { vd = `<span class="vd">${loadingTxt}</span>`; bd = '<span class="band"><span class="s5m-bd sk"></span></span>'; }
  return `<button type="button" class="s5m-hd" data-go="${esc(x.id)}" aria-label="${esc(x.n)} 장소 화면 열기">${nm}${vd}${bd}<span class="ft"><span class="others">${oth}</span>${bell}${wx}${ic('caret-right', 'car')}</span></button>`;
}
function list(k = 0, sel = null) {
  return `<ul class="s5m-list">${favList().map(x => `<li class="s5m-row panel${sel === x.id ? ' sel' : ''}${S.hl === x.id ? ' hl' : ''}" data-row="${esc(x.id)}">${rowHead(x, k)}</li>`).join('')}</ul>`;
}

/* ---------- 장소 화면 ---------- */
function chips(e, f) {
  return `<div class="s5m-acts" role="group" aria-label="종목">${e.acts.map(x => `<button type="button" class="s5m-act${x === f ? ' on' : ''}" aria-pressed="${x === f}" data-a="${x.a.id}"><i class="dot" style="background:${ACT_COLOR[x.a.id] || 'var(--fg3)'}"></i>${ic(x.a.icon)}${esc(x.a.short)} <small class="s5m-v" data-lv="${lvAt(x, 0)}">${esc(word(x, lvAt(x, 0)))}</small></button>`).join('')}</div>`;
}
const dName = (k, L) => (k === 0 ? `오늘<small>${L.d}</small>` : k === 1 ? `내일<small>${L.d}</small>` : `${L.d}<small>${L.wd}</small>`);
function days7(e, f) {
  const off = offOf(e), jn = judgedN(e);
  return `<ul class="s5m-days">${[0, 1, 2, 3, 4, 5, 6].map(k => {
    const L = dLab(k, off), w = wxAt(e, k), b = bestAt(f, k), cls = S.dsel === k ? ' class="sel"' : '';
    if (!b) return `<li class="wonly"${cls}><span class="dd">${dName(k, L)}</span>${w ? ic(w.icon) : ic('minus')}<span class="w">날씨만</span><span class="t-small">${jn ? `판정은 ${jn}일째까지` : ''}</span><span class="tm"></span></li>`;
    return `<li${cls}><span class="dd">${dName(k, L)}</span>${w ? ic(w.icon) : ic('minus')}<span class="w">${vb(f, b.level)}</span>${band(f, k, off, k === 0)}<span class="tm">${b.level >= 3 ? '—' : tm(f, b, off)}</span></li>`;
  }).join('')}</ul>`;
}
function bestDay(e) {
  let bd = 0, bv = 9;
  for (let k = 0; k < 7; k++) { const t = topAt(e, k); if (t && t.b.level < bv) { bv = t.b.level; bd = k; } }
  return bd;
}
function table(e, f) {
  const off = offOf(e), ks = [0, 1, 2, 3, 4, 5, 6];
  let h = `<div class="s5m-t7s"><table class="s5m-t7"><thead><tr><th class="c0" scope="col">종목 · ${e.acts.length}</th>${ks.map(k => {
    const L = dLab(k, off), w = wxAt(e, k), wo = !e.acts.some(x => bestAt(x, k));
    return `<th scope="col" class="dh${k === 0 ? ' today' : ''}${S.dsel === k ? ' sel' : ''}${wo ? ' wonly' : ''}"><small>${k === 0 ? '오늘' : k === 1 ? '내일' : L.wd}</small><b>${L.d}</b>${w ? ic(w.icon) : ''}</th>`;
  }).join('')}</tr></thead><tbody>`;
  e.acts.forEach(x => {
    const on = x === f;
    h += `<tr${on ? ' class="on"' : ''}><th class="c0" scope="row"><button type="button" data-a="${x.a.id}" aria-pressed="${on}">${ic(x.a.icon)}<span>${esc(x.a.short)}</span></button></th>`;
    ks.forEach(k => {
      const cs = S.dsel === k ? ' class="colsel"' : '', b = bestAt(x, k);
      if (!b) { h += `<td${cs}><span class="s5m-cl wo">—</span></td>`; return; }
      const sel = S.cell && S.cell[0] === x.a.id && S.cell[1] === k, L = dLab(k, off);
      h += `<td${cs}><button type="button" class="s5m-cl${sel ? ' sel' : ''}" data-lv="${b.level}" data-cell="${x.a.id},${k}" aria-label="${esc(`${L.m}/${L.d}(${L.wd}) ${x.a.short} ${word(x, b.level)}`)}">${esc(cword(x, b.level))}${b.level <= 1 ? `<span class="tm">${hh(b, off)}</span>` : ''}</button></td>`;
    });
    h += '</tr>';
  });
  h += '</tbody></table></div>';
  const cx = S.cell && e.acts.find(y => y.a.id === S.cell[0]);
  let inf;
  if (cx && bestAt(cx, S.cell[1])) {
    const k = S.cell[1], L = dLab(k, off), b = bestAt(cx, k);
    inf = `<p class="s5m-t7i" aria-live="polite"><span><b>${L.m}/${L.d}(${L.wd})</b> · ${esc(cx.a.short)} ${vb(cx, b.level)}${b.level < 3 ? ` · 좋은 때 ${tm(cx, b, off)}` : ''}</span><button type="button" class="s5m-lk" data-cellx>선택 풀기</button></p>`;
  } else {
    const k = bestDay(e), L = dLab(k, off), g = e.acts.filter(x => (lvAt(x, k) ?? 9) <= 1);
    inf = `<p class="s5m-t7i"><span>이번 주 가장 좋은 날 <b>${L.m}/${L.d}(${L.wd})</b>${g.map(x => ` · ${esc(x.a.short)} ${vb(x, lvAt(x, k))}`).join('')}</span><small>칸을 누르면 그 날 그 종목</small></p>`;
  }
  return h + inf;
}
const legend = e => { const jn = judgedN(e), L = dLab(jn, offOf(e)); return `<p class="s5m-leg"><span><i data-lv="0"></i>적기</span><span><i data-lv="1"></i>가능</span><span><i data-lv="2"></i>주의</span><span><i data-lv="3"></i>불가 · 비권장</span>${jn < 7 ? `<span>${L.d}일부터 날씨만</span>` : ''}</p>`; };
function placeScreen(x) {
  const e = R.get(x.id) || { st: 'wait' };
  const reg = !x.custom && x.p.acts?.length;
  const bell = reg ? bellBtn(x.p).replace('class="pa pa-bell', 'class="pa pa-bell s5m-sq') : '';
  const tools = `<span class="tools">${bell}<button type="button" class="s5m-sq on" data-unsave="${esc(x.id)}" aria-label="저장 취소" title="저장 취소">${star(true)}</button></span>`;
  const w = e.st === 'ok' ? nowWx(e) : null;
  const meta = `<p class="meta"><span>${esc(subOf(x))}</span>${reg && bellOn(x.p) ? `<span class="mark">${ic('bell-ringing')}알림</span>` : ''}${w ? `<span class="wx">${ic(w.icon)}지금 ${w.t}°</span>` : ''}</p>`;
  const t = e.st === 'ok' ? topAt(e, 0) : null, off = offOf(e);
  const vd = t ? `<p class="vd"><b class="t-verdict s5m-v" data-lv="${t.b.level}">${esc(word(t.x, t.b.level))}</b><span>${ic(t.x.a.icon)}${esc(t.x.a.short)} · 오늘 최적${t.b.level < 3 ? ` · 좋은 때 <b>${tm(t.x, t.b, off)}</b>` : ''}</span></p>`
    : `<p class="vd">${e.st === 'wait' ? loadingTxt : `<span>${esc(e.st === 'lock' ? e.lock : e.st === 'err' ? '자료 없음' : '판정할 종목이 없습니다.')}</span>`}</p>`;
  const hd = `<header class="s5m-phd"><div class="nm"><h2 class="s5m-name">${x.custom ? ic('crosshair-simple') : ''}${esc(x.n)}</h2>${meta}</div>${tools}${vd}</header>`;
  const pt = x.custom ? `<div class="s5m-ptmap"><div data-ptslot="${esc(x.id)}"></div><span class="cap">지도에서 고른 지점 · ${(+x.p.lat).toFixed(2)}, ${(+x.p.lon).toFixed(2)}</span></div>` : '';
  let body = '';
  if (e.st === 'ok' && e.acts.length) {
    const f = focusAct(e), b0 = bestAt(f, 0);
    body = `<section class="blk"><h3>종목<small>${e.acts.length}개 · 누르면 24시간·7일이 그 종목으로</small></h3>${chips(e, f)}</section>`
      + `<section class="blk"><h3>오늘 24시간<small>06시부터 · 세로 눈금 = 지금</small></h3><div class="s5m-bdcap"><span><b>${esc(f.a.short)}</b>${b0.level < 3 ? ` · 좋은 때 <b>${tm(f, b0, off)}</b>` : ''}</span>${vb(f, b0.level)}</div>${band(f, 0, off, true)}${bdLab}</section>`
      + `<section class="blk"><div class="h3r"><h3>7일<small>${S.d7 === 'table' ? '종목 × 날짜 · 판정 + 좋은 때' : `${esc(f.a.short)} · 막대 = 좋은 때`}</small></h3><div class="seg s5m-d7" role="group" aria-label="7일 보기"><button type="button" data-d7="bar" class="${S.d7 === 'bar' ? 'on' : ''}" aria-pressed="${S.d7 === 'bar'}">${ic('chart-bar-horizontal')}막대</button><button type="button" data-d7="table" class="${S.d7 === 'table' ? 'on' : ''}" aria-pressed="${S.d7 === 'table'}">${ic('table')}표</button></div></div>${S.d7 === 'table' ? table(e, f) + legend(e) : days7(e, f)}</section>`;
  } else if (e.st === 'wait') body = '<section class="blk"><div class="skel"><span></span><span></span><span></span></div></section>';
  const act = (e.st === 'ok' && e.acts.length ? focusAct(e).a.id : x.p.acts?.[0]) || '';
  const bt = `<div class="s5m-btns"><a class="s5m-ink" href="#/map/p/${encodeURIComponent(x.id)}${act ? `/${act}` : ''}">${ic('cards')}장소 카드 열기</a>${x.p.lat != null ? `<button type="button" class="s5m-btn" data-map="${esc(x.id)}">${ic('map-trifold')}지도에서 보기</button>` : ''}</div>`;
  if (isPC()) return `<section class="panel s5m-det" aria-live="polite">${hd}${pt}${body}${bt}</section>`;
  return `<div class="s5m-ps">${hd}${pt}<section class="panel s5m-det">${body}${bt}</section></div>`;
}

/* ---------- 날짜별(주간 계획) ---------- */
function evs(k) {
  const thr = S.flt ? 1 : 3, out = []; let hidden = 0, wait = 0;
  favList().forEach(x => {
    if (S.hide[x.id]) return;
    const e = R.get(x.id);
    if (!e || e.st === 'wait') { wait++; return; }
    if (e.st !== 'ok') return;
    const t = topAt(e, k); if (!t) return;
    if (t.b.level > thr) { hidden++; return; }
    out.push({ x, e, t, more: e.acts.filter(y => y !== t.x && (lvAt(y, k) ?? 9) <= thr).length });
  });
  out.sort((a, b) => a.t.b.level - b.t.b.level);
  return { list: out, hidden, wait };
}
const wkLab = k => { const d = new Date(Date.now() + k * DAY); return { d: d.getDate(), m: d.getMonth() + 1, wd: '일월화수목금토'[d.getDay()] }; };
const isWo = k => !favList().some(x => { const e = R.get(x.id); return e?.st === 'ok' && e.acts.some(y => bestAt(y, k)); });
function evBtn(v, k, pc) {
  const on = S.sel && S.sel[0] === v.x.id && S.sel[1] === k, off = offOf(v.e), b = v.t.b, a = v.t.x.a;
  const bell = !v.x.custom && bellOn(v.x.p) ? ic('bell-ringing') : '';
  return `<button type="button" class="s5m-ev${b.level > 1 ? ' dim' : ''}${on ? ' on' : ''}" data-ev="${esc(v.x.id)},${k}" aria-expanded="${!!on}"><i class="lvbar" data-lv="${b.level}"></i>`
    + `<span><span class="t1">${esc(v.x.n)}</span><span class="t2">${pc ? `${vb(v.t.x, b.level)}` : ''}${ic(a.icon)}${esc(a.short)}${!pc && b.level < 3 ? ` · ${tm(v.t.x, b, off)}` : ''}${v.more ? ` · +${v.more}` : ''}${bell}</span>${pc && b.level < 3 ? `<span class="t2">${tm(v.t.x, b, off)}</span>` : ''}</span>`
    + `${pc ? '' : `<span class="w">${vb(v.t.x, b.level)}</span>`}</button>`;
}
function detailX(id, k, pop) {
  const x = byId(id), e = x && R.get(id); if (!e || e.st !== 'ok') return '';
  const off = offOf(e), L = wkLab(k);
  const ul = `<ul>${e.acts.filter(y => bestAt(y, k)).sort((a, b) => lvAt(a, k) - lvAt(b, k)).map(y => `<li>${ic(y.a.icon)}<span>${esc(y.a.short)} ${vb(y, lvAt(y, k))}</span><small>${lvAt(y, k) < 3 ? tm(y, bestAt(y, k), off) : ''}</small></li>`).join('')}</ul>`;
  const t = topAt(e, k);
  const bt = `<div class="bt"><a class="s5m-ink" href="#/map/p/${encodeURIComponent(id)}/${t ? t.x.a.id : ''}">${ic('cards')}장소 카드 열기</a><button type="button" class="s5m-btn" data-go="${esc(id)}" data-go-d="${k}">${ic('calendar-dots')}7일 보기</button></div>`;
  const bell = !x.custom && bellOn(x.p);
  if (pop) return `<section class="panel s5m-pop" role="dialog" aria-label="${esc(x.n)}"><div class="phd"><div><h3>${esc(x.n)}</h3><small>${L.m}/${L.d}(${L.wd}) · ${esc(subOf(x))}${bell ? ' · 알림' : ''}</small></div><button type="button" class="s5m-sq" data-close aria-label="닫기">${ic('x')}</button></div>${ul}${bt}</section>`;
  return `<div class="s5m-x"><p class="sub">${esc(subOf(x))}${bell ? ' · 알림 걸어 둠' : ''}</p>${ul}${bt}</div>`;
}
const fltB = () => `<button type="button" class="s5m-flt" data-flt aria-pressed="${S.flt}"><span class="s5m-tg${S.flt ? ' on' : ''}"><i></i></span>적기·가능만</button>`;
const navB = () => `<div class="s5m-sqg"><button type="button" disabled aria-label="지난주">${ic('caret-left')}</button><button type="button" data-next aria-label="다음 주">${ic('caret-right')}</button></div>`;
const rangeTxt = () => { const a = wkLab(0), b = wkLab(6); return `${a.m}월 ${a.d}일 ~ ${b.m === a.m ? '' : `${b.m}월 `}${b.d}일`; };
function agenda() {
  return `<div class="s5m-ag">${[0, 1, 2, 3, 4, 5, 6].map(k => {
    const L = wkLab(k); let body;
    if (isWo(k) && k > 0 && favList().every(x => R.get(x.id)?.st && R.get(x.id).st !== 'wait')) body = `<p class="s5m-wo">${ic('cloud')}날씨만 · 판정 없는 날</p>`;
    else {
      const E = evs(k);
      body = E.list.length ? E.list.map(v => evBtn(v, k, false) + (S.sel && S.sel[0] === v.x.id && S.sel[1] === k ? detailX(v.x.id, k) : '')).join('') : `<p class="s5m-none">${E.wait ? '불러오는 중' : '갈 만한 곳 없음'}</p>`;
      if (E.hidden && S.flt) body += `<p class="s5m-none">주의·불가 ${E.hidden}곳은 숨김</p>`;
    }
    return `<section class="s5m-day${k === 0 ? ' today' : ''}"><div class="dn"><small>${k === 0 ? '오늘' : k === 1 ? '내일' : L.wd}</small><b>${L.d}</b></div><div class="evs">${body}</div></section>`;
  }).join('')}</div>`;
}
function mini() {
  const t = new Date(), y = t.getFullYear(), m = t.getMonth(), today = t.getDate(), last = new Date(y, m + 1, 0).getDate(), first = new Date(y, m, 1).getDay();
  const end = today + 6;
  let h = `<div class="s5m-mini"><h3>${y}년 ${m + 1}월</h3><table><thead><tr>${'일월화수목금토'.split('').map(w => `<th>${w}</th>`).join('')}</tr></thead><tbody>`;
  let d = 1 - first;
  while (d <= last) {
    h += `<tr class="${d + 6 >= today && d <= end ? 'wkr' : ''}">`;
    for (let c = 0; c < 7; c++, d++) {
      if (d < 1 || d > last) { h += '<td></td>'; continue; }
      const inwk = d >= today && d <= end, cls = [inwk ? 'wk' : '', d === today ? 'today' : '', inwk && (d === today || c === 0) ? 'first' : '', inwk && (d === end || c === 6) ? 'last' : '', d < today ? 'past' : '', d > end ? 'later' : ''].filter(Boolean).join(' ');
      h += `<td class="${cls}"><button type="button" data-md="${d - today}" aria-label="${m + 1}월 ${d}일">${d}</button></td>`;
    }
    h += '</tr>';
  }
  return `${h}</tbody></table></div>`;
}
function wkSide() {
  const L = favList();
  return `<aside class="s5m-wside">${mini()}${nudge()}<div><h4>저장한 장소<small>${L.length}곳 · 끄면 격자에서 뺍니다</small></h4>${!L.length ? '<p class="s5m-none">저장한 장소가 없습니다</p>'
    : `<ul class="s5m-cks">${L.map(x => { const on = !S.hide[x.id]; return `<li><button type="button" data-ck="${esc(x.id)}" class="${on ? 'on' : ''}" aria-pressed="${on}"><span class="bx">${on ? ic('check') : ''}</span><span class="nm"><b>${esc(x.n)}</b><small>${esc(subOf(x))}</small></span>${!x.custom && bellOn(x.p) ? ic('bell-ringing') : ''}</button></li>`; }).join('')}</ul>`}</div><div><h4>거르기</h4>${fltB()}</div></aside>`;
}
function week() {
  const empty = !favList().length;
  const cols = [0, 1, 2, 3, 4, 5, 6].map(k => {
    const L = wkLab(k), done = favList().every(x => R.get(x.id)?.st && R.get(x.id).st !== 'wait'), wo = !empty && done && isWo(k);
    let body, cnt = '';
    if (wo) body = `<p class="s5m-wo">${ic('cloud')}<span>날씨만<br>판정 없는 날</span></p>`;
    else {
      const E = evs(k); cnt = empty ? '' : `갈 만한 곳 ${E.list.filter(v => v.t.b.level <= 1).length}`;
      body = E.list.map(v => evBtn(v, k, true)).join('') + (E.list.length || empty ? '' : `<p class="s5m-none">${E.wait ? '불러오는 중' : '갈 만한 곳 없음'}</p>`) + (E.hidden && S.flt ? `<p class="s5m-none">주의·불가 ${E.hidden}곳 숨김</p>` : '');
      if (S.sel && S.sel[1] === k) body += detailX(S.sel[0], k, true);
    }
    return `<section class="s5m-col${k === 0 ? ' today' : ''}${wo ? ' wonly' : ''}${S.fd === k ? ' fd' : ''}"><div class="ch"><small>${k === 0 ? '오늘 · ' : k === 1 ? '내일 · ' : ''}${L.wd}</small><b>${L.d}</b><span class="cnt">${wo ? '날씨만' : cnt}</span></div><div class="cb" data-col="${k}">${body}</div></section>`;
  }).join('');
  return `<div class="s5m-gwrap"><div class="s5m-grid">${cols}</div>${empty ? `<div class="s5m-efloat">${emptyPan(true).replace('panel s5m-empty', 'panel s5m-empty pop')}</div>` : ''}</div>`
    + '<p class="s5m-leg"><span><i data-lv="0"></i>적기</span><span><i data-lv="1"></i>가능</span><span><i data-lv="2"></i>주의</span><span><i data-lv="3"></i>불가 · 비권장</span><span>칸 = 장소마다 그 날 가장 좋은 종목 · +N = 같은 날 갈 만한 다른 종목</span></p>';
}
function dayView() {
  if (isPC()) return `<div class="s5m-wpc">${wkSide()}<div class="s5m-wmain"><div class="s5m-wtop">${navB()}<button type="button" class="s5m-btn" data-today>오늘</button><h2>${new Date().getFullYear()}년 ${rangeTxt()}</h2></div>${week()}</div></div>`;
  return `${nudge()}${headLine('날짜마다 그 날 갈 만한 곳')}<div class="s5m-wk"><h2>${rangeTxt()}</h2>${navB()}<span class="sp"></span>${fltB()}</div>${favList().length ? agenda() : emptyPan(true)}`;
}

/* ---------- 지도(지도 보기 + 낮은 카드) ---------- */
function mapDays() {
  return `<div class="seg s5m-mdays" role="group" aria-label="날짜">${[0, 1, 2, 3, 4, 5].map(k => { const L = wkLab(k); return `<button type="button" data-mday="${k}" class="${S.day === k ? 'on' : ''}" aria-pressed="${S.day === k}">${k === 0 ? '오늘' : k === 1 ? '내일' : L.wd}<small>${L.d}</small></button>`; }).join('')}</div>`;
}
function pickCard() {
  const x = byId(S.pick); if (!x) return '';
  const e = R.get(x.id) || { st: 'wait' }, off = offOf(e);
  let vd = '', ot = '';
  if (e.st === 'ok' && e.acts.length) {
    const t = topAt(e, S.day);
    if (t) { vd = `<span class="vd">${vb(t.x, t.b.level)}${esc(t.x.a.short)}${t.b.level < 3 ? ` · ${tm(t.x, t.b, off)}` : ''}</span>`; const os = e.acts.filter(y => y !== t.x && bestAt(y, S.day)); if (os.length) ot = `<span class="ot">${os.slice(0, 2).map(y => `${esc(y.a.short)} ${vb(y, lvAt(y, S.day))}`).join(' · ')}${os.length > 2 ? ` · +${os.length - 2}` : ''}</span>`; }
    else vd = '<span class="vd">이 날은 판정이 없습니다.</span>';
  } else vd = `<span class="vd">${e.st === 'wait' ? loadingTxt : esc(e.st === 'lock' ? e.lock : '자료 없음')}</span>`;
  const t0 = e.st === 'ok' ? topAt(e, S.day) : null;
  return `<section class="panel s5m-mcard"><button type="button" class="cover" data-go="${esc(x.id)}" aria-label="${esc(x.n)} 장소 화면 열기"></button><div class="im">${ic(t0 ? t0.x.a.icon : x.custom ? 'crosshair-simple' : 'map-pin')}</div><div class="tx"><b class="nm">${esc(x.n)}</b><span class="rg">${esc(subOf(x))}${!x.custom && bellOn(x.p) ? ' · 알림' : ''}</span>${vd}${ot}</div><div class="side"><button type="button" class="s5m-sq" data-unsave="${esc(x.id)}" aria-label="저장 취소" title="저장 취소">${star(true)}</button>${ic('caret-right', 'car')}</div></section>`;
}
function mapBox() {
  const L = favList(), kr = L.filter(x => inKorea(x.p)), ab = kr.length ? L.filter(x => !inKorea(x.p) && x.p.lat != null) : [];
  const abB = ab.length ? `<button type="button" class="s5m-btn fill s5m-abroad" data-abroad>${ic('globe-hemisphere-east')}한국 밖 ${ab.length}곳</button>` : '';
  return `<div class="s5m-map" id="s5mMap"><div data-mapslot></div><div class="s5m-mbar">${mapDays()}${abB}</div>${!L.length ? `<div class="s5m-efloat">${emptyPan(true).replace('panel s5m-empty', 'panel s5m-empty pop')}</div>` : pickCard()}</div>`;
}
function mapView() {
  if (!isPC()) return mapBox();
  const sub = `${S.day === 0 ? '오늘' : `${wkLab(S.day).m}/${wkLab(S.day).d}(${wkLab(S.day).wd})`} 종목마다 가장 좋은 때`;
  return `<div class="s5m-mpc"><aside class="side">${nudge()}${headLine(sub)}${favList().length ? list(S.day, S.pick) : emptyPan(false)}</aside>${mapBox()}</div>`;
}
async function mountMapIn() {
  const slot = root.querySelector('[data-mapslot]'); if (!slot) return;
  const box = root.querySelector('#s5mMap');
  if (!isPC()) {   /* 폰: 탭 아래부터 아래 탭 위까지 */
    const tb = root.querySelector('.s5m-tabs'), bar = document.querySelector('#app .tabbar');
    box.style.top = `${Math.round(tb.getBoundingClientRect().bottom + 6)}px`;
    if (bar) box.style.bottom = `${Math.max(0, Math.round(innerHeight - bar.getBoundingClientRect().top))}px`;
  }
  const dark = C.isDark();
  if (mapCtl && mapCtl.dark !== dark) { try { mapCtl.map?.remove(); } catch { /* */ } mapCtl = null; }
  if (!mapCtl) {
    const el = document.createElement('div'); el.className = 's5m-mapc';
    slot.replaceWith(el);
    mapCtl = { el, dark, map: null, mk: [], fitted: false };
    try {
      const m = await mountMini(el, { center: { lat: 36.3, lon: 127.8 }, dark, zoom: 5.6 });
      try { m.cooperativeGestures?.disable(); } catch { /* */ }
      mapCtl.map = m; m.resize();
    } catch { el.innerHTML = '<p class="s5m-none" style="padding:24px">지도를 불러오지 못했습니다.</p>'; return; }
  } else { slot.replaceWith(mapCtl.el); mapCtl.map?.resize(); }
  paintMarkers();
}
function fitMap() {
  const m = mapCtl?.map; if (!m) return;
  const L = favList().filter(x => x.p.lat != null), kr = L.filter(x => inKorea(x.p)), use = kr.length ? kr : L;
  if (!use.length) return;
  const pc = isPC(), pad = pc ? { top: 80, bottom: 60, left: 40, right: 200 } : { top: 70, bottom: 130, left: 30, right: 150 };
  if (use.length === 1) m.jumpTo({ center: [use[0].p.lon, use[0].p.lat], zoom: 8 });
  else {
    const lo = use.map(x => +x.p.lon), la = use.map(x => +x.p.lat);
    try { m.fitBounds([[Math.min(...lo), Math.min(...la)], [Math.max(...lo), Math.max(...la)]], { padding: pad, maxZoom: 9, duration: 0 }); } catch { /* 지도가 너무 작으면 그대로 */ }
  }
}
function paintMarkers() {
  const m = mapCtl?.map, ML = window.maplibregl; if (!m || !ML) return;
  mapCtl.mk.forEach(k => k.remove()); mapCtl.mk = [];
  if (!mapCtl.fitted) { fitMap(); mapCtl.fitted = true; }
  favList().forEach(x => {
    if (x.p.lat == null) return;
    const e = R.get(x.id), t = e?.st === 'ok' ? topAt(e, S.day) : null;
    const el = document.createElement('div'); el.className = 's5m-mk';
    el.innerHTML = `<i class="dot" style="background:${t ? ACT_COLOR[t.x.a.id] || 'var(--fg3)' : 'var(--fg3)'}"></i><button type="button" class="s5m-lab${S.pick === x.id || S.hl === x.id ? ' on' : ''}" data-pick="${esc(x.id)}">${esc(x.n)} ${t ? `<small class="s5m-v" data-lv="${t.b.level}">${esc(t.x.a.short)} ${esc(word(t.x, t.b.level))}</small>` : `<small>${e?.st === 'wait' || !e ? '불러오는 중' : '판정 없음'}</small>`}</button>`;
    mapCtl.mk.push(new ML.Marker({ element: el, anchor: 'left', offset: [-6, 0] }).setLngLat([+x.p.lon, +x.p.lat]).addTo(m));
  });
  layoutLabels();
  if (!mapCtl.lay) { mapCtl.lay = true; m.on('moveend', layoutLabels); }
}
/* 가까운 두 곳의 라벨이 겹치면 뒤의 것을 점 왼쪽으로(그래도 겹치면 위아래로 비킴) */
function layoutLabels() {
  const m = mapCtl?.map; if (!m) return;
  const boxes = [];
  const hit = r => boxes.some(b => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top);
  mapCtl.mk.map(k => ({ k, y: m.project(k.getLngLat()).y })).sort((a, b) => a.y - b.y).forEach(({ k }) => {
    const el = k.getElement(); el.classList.remove('flip'); k.setOffset([-6, 0]);
    let r = el.getBoundingClientRect();
    const fx = () => -(el.offsetWidth - 6);
    if (hit(r)) { el.classList.add('flip'); k.setOffset([fx(), 0]); r = el.getBoundingClientRect(); }
    if (hit(r)) { k.setOffset([el.classList.contains('flip') ? fx() : -6, r.height + 2]); r = el.getBoundingClientRect(); }
    boxes.push(r);
  });
}

/* ---------- 나라별 장소(나라 → 지역 → 장소 + 별) ---------- */
function placeLi(p) {
  const on = C.favs().some(f => f.id === p.id);
  const acts = (p.acts || []).map(id => C.ACTIVITIES.find(a => a.id === id)).filter(Boolean);
  return `<li><a class="pn" href="#/place/${encodeURIComponent(p.id)}"><b>${esc(p.name)}</b><small>${esc(p.area || '')}${acts.length ? ' · ' : ''}${acts.map(a => `<span>${ic(a.icon)} ${esc(a.short)}</span>`).join('')}</small></a><button type="button" class="s5m-sq${on ? ' on' : ''}" data-star="${esc(p.id)}" aria-pressed="${on}" aria-label="찜하기">${star(on)}</button></li>`;
}
function regions(c) {
  const m = new Map(); C.PLACES.filter(p => p.region === c).forEach(p => { const k = areaOf(p); if (!m.has(k)) m.set(k, []); m.get(k).push(p); });
  return [...m.entries()].sort((a, b) => b[1].length - a[1].length);
}
function regionList(c) {
  return `<ul class="sub">${regions(c).map(([g, P]) => {
    const open = S.r === g && S.c === c, key = `${c}/${g}`, n = S.more[key] ? P.length : 20;
    return `<li class="${open ? 'open' : ''}"><button type="button" class="lv2" data-r="${esc(g)}" data-c="${esc(c)}" aria-expanded="${open}"><span>${esc(g)}</span><small>${P.length}곳</small>${ic('caret-right')}</button>${open ? `<ul class="pl">${P.slice(0, n).map(placeLi).join('')}</ul>${P.length > n ? `<button type="button" class="s5m-lk more" data-more="${esc(key)}">외 ${P.length - n}곳 더 보기 ›</button>` : ''}` : ''}</li>`;
  }).join('')}</ul>`;
}
function ctryList() {
  return `<section class="panel"><ul class="s5m-ctry">${countries().map(([c, n]) => { const open = S.c === c; return `<li class="${open ? 'open' : ''}"><button type="button" class="lv1" data-c="${esc(c)}" aria-expanded="${open}"><b>${esc(c)}</b><small>${n}곳</small>${ic('caret-right')}</button>${open ? regionList(c) : ''}</li>`; }).join('')}</ul></section>`;
}
function results() {
  const q = S.q.trim(), k = skey(q);
  const cs = countries().filter(([c]) => skey(c).includes(k));
  const rs = []; countries().forEach(([c]) => regions(c).forEach(([g, P]) => { if (skey(g).includes(k)) rs.push([c, g, P.length]); }));
  const ps = C.PLACES.filter(p => placeMatch(p, q)).slice(0, 20);
  if (!cs.length && !rs.length && !ps.length) return `<section class="panel s5m-empty">${ic('magnifying-glass')}<b>찾는 장소가 없습니다.</b><small>등록되지 않은 곳은 지도에서 아무 지점이나 누르면 됩니다.</small></section>`;
  const g = (t, arr, f) => (arr.length ? `<div class="s5m-head"><h2>${t}</h2><small>${arr.length}</small></div><section class="panel"><ul class="s5m-rows">${arr.map(f).join('')}</ul></section>` : '');
  return g('나라', cs.slice(0, 10), ([c, n]) => `<li><button type="button" class="r" data-goc="${esc(c)}"><span><b>${esc(c)}</b><small>${n}곳</small></span>${ic('caret-right')}</button></li>`)
    + g('지역', rs.slice(0, 10), ([c, r, n]) => `<li><button type="button" class="r" data-goc="${esc(c)}" data-gor="${esc(r)}"><span><b>${esc(r)}</b><small>${esc(c)} · ${n}곳</small></span>${ic('caret-right')}</button></li>`)
    + (ps.length ? `<div class="s5m-head"><h2>장소</h2><small>${ps.length}</small></div><section class="panel"><ul class="s5m-ctry"><li class="open"><ul class="pl flat">${ps.map(placeLi).join('')}</ul></li></ul></section>` : '');
}
function placesView() {
  const hint = '<p class="s5m-hint">등록되지 않은 곳은 지도에서 아무 지점이나 누르면 됩니다.</p>';
  if (!isPC()) return (S.q.trim() ? results() : `<div class="s5m-head"><h2>나라</h2><small>등록된 장소 수 · 누르면 지역 → 장소</small></div>${ctryList()}`) + hint;
  if (S.q.trim()) return `<div class="s5m-two"><aside class="side">${results()}${hint}</aside><div class="main"><section class="panel s5m-empty">${ic('magnifying-glass')}<b>왼쪽 결과를 누르면 여기에 지역이 펼쳐집니다.</b></section></div></div>`;
  const all = countries(), cc = all.find(([c]) => c === S.c) || all[0];
  const side = `<div class="s5m-head" style="margin-top:0"><h2>나라</h2><small>등록된 장소 수</small></div><section class="panel"><ul class="s5m-rows">${all.map(([c, n]) => `<li><button type="button" class="r${cc[0] === c ? ' on' : ''}" data-pcc="${esc(c)}"><span><b>${esc(c)}</b><small>${n}곳</small></span>${ic('caret-right')}</button></li>`).join('')}</ul></section>`;
  const main = `<section class="panel s5m-det"><header class="s5m-phd"><div class="nm"><h2 class="s5m-name">${esc(cc[0])}</h2><p class="meta"><span>${cc[1]}곳 · 지역 ${regions(cc[0]).length}개</span><span>지역을 누르면 장소가 펼쳐집니다.</span></p></div></header><div class="blk"><ul class="s5m-ctry"><li class="open">${regionList(cc[0])}</li></ul></div></section>`;
  return `<div class="s5m-two"><aside class="side">${side}${hint}</aside><div class="main">${main}</div></div>`;
}

/* ---------- 장소별(기본) ---------- */
function placeView() {
  const L = favList(), hd = headLine('종목마다 오늘 가장 좋은 때의 판정');
  if (!isPC()) return nudge() + alertCountLine() + hd + (L.length ? list(0) : emptyPan(true));
  if (!L.length) return `<div class="s5m-two"><aside class="side">${nudge()}${alertCountLine()}${hd}<section class="panel s5m-empty sm">${ic('star')}<b>저장한 장소가 없습니다</b></section></aside><div class="main">${emptyPan(true)}</div></div>`;
  const c = byId(S.place) || L[0]; S.place = c.id;
  return `<div class="s5m-two"><aside class="side">${nudge()}${alertCountLine()}${hd}${list(0, c.id)}</aside><div class="main">${placeScreen(c)}</div></div>`;
}

/* ---------- 그리기 ---------- */
const phoneScreen = () => !isPC() && S.view === 'place' && S.place && byId(S.place);
function draw() {
  if (!root) return;
  const had = document.activeElement?.id === 's5mq', cpos = had ? document.activeElement.selectionStart : 0;
  if (mapCtl?.el?.isConnected) mapCtl.el.remove();
  const ps = phoneScreen();
  const h = ps ? placeScreen(ps) : topHtml() + (S.view === 'places' ? placesView() : S.view === 'day' ? dayView() : S.view === 'map' ? mapView() : placeView());
  root.innerHTML = h;
  const main = root.closest('main');
  main?.classList.toggle('s5m-mapmode', !isPC() && S.view === 'map' && !ps);
  /* 보이는 것부터 자료 받기 */
  io?.disconnect();
  const L = favList();
  if (ps) want(ps, true);
  else if (S.view === 'place' || (S.view === 'map' && isPC())) {
    if (isPC() && S.view === 'place' && L.length) want(byId(S.place) || L[0], true);
    io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { const x = byId(en.target.dataset.row); if (x) want(x, true); } }), { rootMargin: '200px' });
    root.querySelectorAll('[data-row]').forEach(el => io.observe(el));
    if (S.view === 'map') L.forEach(x => want(x));
  } else if (S.view === 'day' || S.view === 'map') L.forEach(x => want(x));
  /* 장소 화면 알림 단추 */
  const sx = ps || (isPC() && S.view === 'place' && byId(S.place));
  if (sx && !sx.custom) wireNotify(root, sx.p);
  /* 지도에서 고른 지점: 작은 지도 조각 */
  root.querySelectorAll('[data-ptslot]').forEach(slot => {
    const x = byId(slot.dataset.ptslot); if (!x) return;
    let el = ptMaps.get(x.id);
    if (el) { slot.replaceWith(el); el.__map?.resize(); return; }
    el = document.createElement('div'); el.className = 's5m-ptmapc'; slot.replaceWith(el); ptMaps.set(x.id, el);
    mountMini(el, { center: { lat: +x.p.lat, lon: +x.p.lon }, dark: C.isDark(), zoom: 9 }).then(m => { const d = document.createElement('i'); d.className = 's5m-ptdot'; new window.maplibregl.Marker({ element: d }).setLngLat([+x.p.lon, +x.p.lat]).addTo(m); }).catch(() => { el.remove(); });
  });
  if (S.view === 'map' && !ps) mountMapIn();
  const pop = root.querySelector('.s5m-pop');
  if (pop) {
    const ev = root.querySelector('.s5m-col .s5m-ev.on'), col = +pop.parentNode.dataset.col;
    pop.style.top = `${ev ? ev.offsetTop + ev.offsetHeight + 6 : 8}px`;
    if (col >= 4) pop.style.right = '6px'; else pop.style.left = '6px';
  }
  const inp = root.querySelector('#s5mq');
  if (inp) {
    if (had) { inp.focus(); try { inp.setSelectionRange(cpos, cpos); } catch { /* */ } }
    inp.addEventListener('input', () => { S.q = inp.value; if (S.q.trim() && S.view !== 'places') setView('places'); else draw(); });
  }
}
const hashOf = v => (v === 'places' ? '#/places' : v === 'day' ? '#/mine/day' : v === 'map' ? '#/mine/map' : '#/mine');
function setView(v) {
  S.view = v; S.sel = null; S.cell = null;
  if (!isPC()) S.place = null;
  try { history.replaceState(history.state, '', `${location.pathname}${location.search}${hashOf(v)}`); } catch { /* */ }
  window.scrollTo(0, 0); draw();
}
function toast(msg, undo) {
  document.querySelectorAll('.share-toast.s5m-toast').forEach(t => t.remove());
  const t = document.createElement('div'); t.className = 'share-toast s5m-toast'; t.setAttribute('role', 'status');
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button">되돌리기</button>' : ''}`;
  document.body.appendChild(t);
  if (undo) t.querySelector('button').onclick = () => { undo(); t.remove(); };
  setTimeout(() => t.remove(), undo ? 4000 : 2200);
}
function goPlace(id, k = null) {
  S.place = id; S.cell = null; S.dsel = k; S.sel = null;
  if (isPC()) { S.view = 'place'; try { history.replaceState(history.state, '', `${location.pathname}${location.search}#/mine/p/${encodeURIComponent(id)}`); } catch { /* */ } window.scrollTo(0, 0); draw(); }
  else location.hash = `#/mine/p/${encodeURIComponent(id)}`;
}
function onClick(ev) {
  const t = ev.target.closest('button, a'); if (!t || !root.contains(t)) return;
  const d = t.dataset;
  if (d.view) { ev.preventDefault(); S.q = ''; if (d.view === 'map' && !S.pick && !isPC()) S.pick = favList()[0]?.id || null; return setView(d.view); }
  if (d.trip != null) { S.trip = d.trip || null; S.place = null; S.sel = null; return draw(); }
  if (d.clr != null) { S.q = ''; return draw(); }
  if (d.go) { ev.preventDefault(); return goPlace(d.go, d.goD != null ? +d.goD : null); }
  if (d.a && t.closest('.s5m-acts, .s5m-t7')) { S.act[S.place] = d.a; S.cell = null; return draw(); }
  if (d.d7) { S.d7 = d.d7; S.cell = null; return draw(); }
  if (d.cell) { const [a, k] = d.cell.split(','); S.cell = S.cell && S.cell[0] === a && S.cell[1] === +k ? null : [a, +k]; S.act[S.place] = a; return draw(); }
  if (d.cellx != null) { S.cell = null; return draw(); }
  if (d.map) { S.pick = d.map; S.hl = d.map; if (!isPC()) S.place = null; if (mapCtl) mapCtl.fitted = true; setView('map'); flyTo(d.map); return; }
  if (d.unsave) {
    const x = byId(d.unsave); if (!x) return;
    const i0 = C.favs().findIndex(f => f.id === x.id);
    C.toggleFav(x.p);
    if (S.place === x.id) S.place = null;
    if (S.pick === x.id) S.pick = favList()[0]?.id || null;
    if (!isPC() && String(window.__hash()).startsWith('#/mine/p/')) location.hash = '#/mine'; else draw();
    toast('저장을 취소했습니다', () => { const l = C.favs(); if (!l.some(f => f.id === x.id)) { l.splice(Math.max(0, i0), 0, x.f); C.setFavs(l); } if (root && document.body.contains(root)) draw(); });
    return;
  }
  if (d.ev) { const [id, k] = d.ev.split(','); S.sel = S.sel && S.sel[0] === id && S.sel[1] === +k ? null : [id, +k]; return draw(); }
  if (d.close != null) { S.sel = null; return draw(); }
  if (d.flt != null) { S.flt = !S.flt; return draw(); }
  if (d.ck) { S.hide[d.ck] = !S.hide[d.ck]; if (S.sel && S.sel[0] === d.ck) S.sel = null; return draw(); }
  if (d.next != null) return toast('다음 주 판정은 아직 없습니다');
  if (d.today != null) { S.fd = 0; return draw(); }
  if (d.md != null) { const k = +d.md; if (k >= 0 && k <= 6) { S.fd = k; draw(); } else toast(k < 0 ? '지난 날은 판정이 없습니다' : '판정은 오늘부터 7일까지 있습니다'); return; }
  if (d.mday != null) { S.day = +d.mday; return draw(); }
  if (d.abroad != null) { const ab = favList().filter(x => !inKorea(x.p) && x.p.lat != null); if (!ab.length) return; const i = (ab.findIndex(x => x.id === S.pick) + 1) % ab.length; S.pick = ab[i].id; S.hl = ab[i].id; draw(); flyTo(ab[i].id); return; }
  if (d.pick) { ev.preventDefault(); S.pick = d.pick; S.hl = d.pick; draw(); if (isPC()) root.querySelector(`[data-row="${CSS.escape(d.pick)}"]`)?.scrollIntoView({ block: 'nearest' }); return; }
  if (d.c && t.classList.contains('lv1')) { S.c = S.c === d.c ? null : d.c; S.r = null; return draw(); }
  if (d.r) { S.c = d.c; S.r = S.r === d.r ? null : d.r; return draw(); }
  if (d.pcc) { S.c = d.pcc; S.r = null; return draw(); }
  if (d.goc) { S.c = d.goc; S.r = d.gor || null; S.q = ''; return draw(); }
  if (d.more) { S.more[d.more] = 1; return draw(); }
  if (d.star) {
    ev.preventDefault();
    const p = C.placeById(d.star); if (!p) return;
    const on = C.toggleFav(p); t.classList.toggle('on', on); t.setAttribute('aria-pressed', on); t.innerHTML = star(on);
    root.querySelectorAll('.s5m-tabs [data-view="place"] .n').forEach(n => { n.textContent = favList().length; });
    toast(on ? '찜 목록에 담았습니다' : '저장을 취소했습니다');
  }
}
function flyTo(id) {
  const x = byId(id); if (!x || x.p.lat == null) return;
  const go = () => { const m = mapCtl?.map; if (m) m.flyTo({ center: [+x.p.lon, +x.p.lat], zoom: Math.max(m.getZoom(), 8), duration: 600 }); else setTimeout(go, 300); };
  setTimeout(go, 50);
}
function onOver(e) {
  if (S.view !== 'map' || !isPC()) return;
  const r = e.target.closest('[data-row]'), id = r ? r.dataset.row : null;
  if (id === S.hl) return; S.hl = id;
  root.querySelectorAll('.s5m-lab').forEach(b => b.classList.toggle('on', b.dataset.pick === id || b.dataset.pick === S.pick));
}

/* ---------- 바깥(app.js)에서 부르는 곳: #/mine(… /day · /map · /p/<id>) 와 #/places(/<나라>/<지역>) ---------- */
export function renderMine(ctx, kind = 'mine', args = []) {
  C = ctx;
  const parts = (window.__hash() || '').split('/');
  if (kind === 'places') {
    S.view = 'places';
    const [c, r] = args.map(v => (v ? decodeURIComponent(v) : null));
    if (c) { S.c = c; S.r = r || null; } else if (!isPC()) { S.c = S.c || null; }
  } else {
    const x = parts[2], y = parts[3] ? decodeURIComponent(parts[3]) : null;
    if (x === 'day') S.view = 'day';
    else if (x === 'map') { S.view = 'map'; if (y) S.pick = y; }
    else { S.view = 'place'; S.place = x === 'p' ? y : (isPC() ? S.place : null); }
  }
  if (S.view === 'map' && !S.pick) S.pick = favList()[0]?.id || null;
  /* 저장해 둔 자료로 판정만 다시(기준·시간이 바뀌었을 수 있음) */
  for (const [id, e] of R) { const x = byId(id); if (e.st === 'ok' || e.st === 'lock') { if (x) R.set(id, compute(x.p, e.data)); else R.delete(id); } }
  const ps = phoneScreen();
  C.frame('찜 목록', '<div class="s5m" id="s5m"></div>', ps ? { back: '#/mine', tab: 'mine' } : { tab: 'mine' });
  document.getElementById('app')?.classList.add('app-wide');
  root = document.getElementById('s5m');
  root.addEventListener('click', onClick);
  root.addEventListener('mouseover', onOver);
  lastPC = isPC();
  draw();
}
addEventListener('resize', () => {
  if (!root || !document.body.contains(root)) return;
  if (isPC() !== lastPC) { lastPC = isPC(); const h = window.__hash() || ''; renderMine(C, /^#\/places/.test(h) ? 'places' : 'mine', h.split('/').slice(2)); return; }
  if (S.view === 'map' && mapCtl?.el?.isConnected && !isPC()) { const box = root.querySelector('#s5mMap'), bar = document.querySelector('#app .tabbar'); if (box && bar) box.style.bottom = `${Math.max(0, Math.round(innerHeight - bar.getBoundingClientRect().top))}px`; mapCtl.map?.resize(); }
});

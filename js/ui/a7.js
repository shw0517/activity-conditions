import { cap } from './placemedia.js?v=20261226175502';
/* 7안(12-16 사용자 확정) 공유 부품: 지도 카드(home.js)와 자세히 보기(app.js)가 같은 마크업을 쓴다.
   정답 시안: reports/GONOGO 디자인 시안 3차/만져보기 묶음/a7 (a7.js · detail.js). 모양은 styles.css 맨 끝 '7안' 묶음(.a7 안쪽).
   판정 부품(DJI) · 날짜 7칸 · 15일 달력 · 판정 근거 두 줄 · 한눈에 칸 · 시간별 판 · 사진 넘기기 · 아래 바 · QR. */
import { local, hhmm, agreement, farLabel } from '../engine/engine.js?v=20261226175502';
import { dayWx, extDays } from '../engine/wx.js?v=20261226175502';
import { skillInfo } from '../engine/skill.js?v=20261226175502';
import { easyFeels, easyAction } from './easy.js?v=20261226175502';

export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const ic = (n, c) => `<i class="ph ph-${n}${c ? ` ${c}` : ''}" aria-hidden="true"></i>`;
export const VC = ['v-ok', 'v-fair', 'v-warn', 'v-bad'];
export const CROSS = '<svg class="cross" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M9 3.5h6v5.5h5.5v6H15v5.5H9V15H3.5V9H9z"/></svg>';
/* 6차 perf: 지도 라벨·카드 줄에서 이미 받은 오늘 판정(장소|종목 → {lv, word}). 카드가 자료를 기다리는 동안 판정 자리에 먼저 보인다 */
export const quickV = new Map();
/* 판정 낱말 뒤쪽(촬영 주의 → 주의) */
export const vword = (a, lv) => ['GO', 'GO', '주의', 'NO-GO'][lv] || '';   /* 12-20 판정 3단어: 단계 줄에선 0단계를 '적기'로(가능이 두 번 보이지 않게) */
const WO = ['좋음', '괜찮음', '주의', '나쁨'];
/* 12-23 새 화면: 큰 판정 글자는 어디서나 GO / 주의 / NO-GO, 종목별 말(입수 가능 등)은 옆 작은 글자로 */
/* 바다 종목인데 파도 자료가 없으면 GO라고 크게 쓰지 않는다 */
export const showLv = (a, data, lv) => (a.needsSea && !data.sea && !data.fresh && lv <= 1 ? 2 : lv);
/* 화면에 찍는 판정 낱말은 어디서나 셋(12-23) */
export const goWord = lv => (lv <= 1 ? 'GO' : lv === 2 ? '주의' : 'NO-GO');
export const verdictText = (a, lv, weatherOnly) => (weatherOnly ? `날씨 ${WO[lv]}` : ['GO', 'GO', '주의', 'NO-GO'][lv] || '');   /* 12-23 판정 낱말은 GO·주의·NO-GO 셋뿐 */

const fmtN = x => (x == null ? '-' : Math.abs(x) >= 10 ? String(Math.round(x)) : (Math.round(x * 10) / 10).toString());
export const fmtIt = it => (it.num == null ? it.value : `${it.lim && it.num < 10 && it.lim.some(l => Math.abs(l - Math.round(it.num * 10) / 10) < 1e-9 && Math.abs(l - it.num) > 1e-9) ? it.num.toFixed(2) : fmtN(it.num)}${it.unit || ''}`);
export function keyItem(h) {
  if (h.blockedAt >= 0) return h.gates[h.blockedAt].items.find(x => x.level >= 3);
  const all = h.gates.flatMap(g => g.items); if (!all.length) return null;
  const top = Math.max(...all.map(x => x.level));
  return all.filter(x => x.level === top).sort((x, y) => (y.lim ? 1 : 0) - (x.lim ? 1 : 0))[0];
}
/* 기준 글: '보통 기준 35% 넘음' (지금 고른 실력 이름) */
export function limText(it, a) {
  if (!it?.lim || it.num == null) return '';
  const [x, y, z] = it.lim, u = it.unit || '', sk = skillInfo(a.id).name;
  const over = L => { const d = it.num - L; return d > 0 && d <= Math.max(Math.abs(L) * 0.05, 0.05) ? ` 살짝 넘음(+${+d.toFixed(2)}${u})` : ' 넘음'; };
  if (it.num <= x) return `${sk} 기준 ${x}${u}까지 좋음`;
  if (it.num <= y) return `${sk} 기준 ${x}${u}${over(x)}`;
  if (it.num <= z) return `${sk} 기준 ${y}${u}${over(y)}`;
  return `${sk} 기준 ${z}${u}${over(z)}`;
}
/* 기준 한 줄(넘지 않았을 때도): '보통 기준 35%' */
const critOf = (it, a) => (it?.lim ? `${skillInfo(a.id).name} 기준 ${it.lim[1]}${it.unit || ''}` : '');

/* 날짜 이름: 오늘(밤)·내일·12/18 */
/* 시차로 그곳 날짜가 내 날짜와 다르면 '오늘·내일' 대신 날짜로(12-25 점검 31번: 위는 12월 25일, 아래 막대는 내일이던 것) */
export const sameDay = days => { const d = new Date(), L = days[0]?.label; return !!L && L.d === d.getDate() && L.m === d.getMonth() + 1; };
const MDT = (m, d) => window.__md?.(m, d) || `${m}/${d}`;   // 스페인어는 '25 dic'
export const dayName = (days, k, night) => (!sameDay(days) ? MDT(days[k].label.m, days[k].label.d) : k === 0 ? (night ? '오늘 밤' : '오늘') : k === 1 ? (night ? '내일 밤' : '내일') : MDT(days[k].label.m, days[k].label.d));
export function whenText(days, data, h) {
  const L = local(h.ms, data.offset), k = days.findIndex(d => d.hours.some(x => x.ms === h.ms));
  const nm = k === 0 && sameDay(days) ? '오늘' : k === 1 && sameDay(days) ? '내일' : `${L.m}/${L.d}`;
  /* 12-17(피드백 '같은 날 판정이 위와 날짜 칸이 다름'): 지금 시각 칸이면 '지금'으로. 날짜 칸은 그날 가장 좋은 시간이라 달력 밑에 따로 적음 */
  const lc = data.offset != null && Math.abs(data.offset + new Date().getTimezoneOffset() * 60) >= 1800 ? '현지 ' : '';   // 12-22 피클 26: 나와 시간대가 다른 곳이면 '현지'
  if (Date.now() >= h.ms && Date.now() < h.ms + 36e5) return `지금 ${lc}${String(L.h).padStart(2, '0')}:00 기준`;
  return `${nm} ${lc}${String(L.h).padStart(2, '0')}:00 기준`;
}
const dateLab = (days, di, night) => { const L = days[di].label; return `${di <= 1 && sameDay(days) ? `${dayName(days, di, night)} · ` : ''}${L.m}/${L.d}(${L.wd})`; };

/* ---------- 판정 부품 (DJI): 단계 띠 + 기준 · 낱말 28 + 기준 시각 · 이유 값 · 날씨 다섯 칸 ---------- */
export function verdictCore({ a, data, days, di, h, weatherOnly = false, skillSeg = '', lock = '', band = '' }) {
  const day = days[di], w = dayWx(data, day.label.key);
  const k = lock ? null : keyItem(h), lt = k ? limText(k, a) : '';
  const scale = `<span class="scale" aria-label="판정 단계">${[0, 1, 2, 3].map(lv => `<span class="${!lock && lv === h.level ? `on ${VC[lv]}` : ''}">${esc(weatherOnly ? WO[lv] : vword(a, lv))}</span>`).join('')}</span>`;
  const head = lock ? band : `<div class="vd-r1">${scale}${skillSeg}</div>
    <div class="vd-w"><span class="t-verdict gonogo gn${showLv(a, data, h.level)}" data-b="word"${showLv(a, data, h.level) === 2 ? '' : ' data-noi18n'}>${goWord(showLv(a, data, h.level))}</span><span class="t-sub num"><span>${esc(verdictText(a, h.level, weatherOnly))}</span> · ${esc(whenText(days, data, h))}</span></div>
    ${k ? `<p class="vc-reason num"><span class="rz"><b><span>${esc(k.label)}</span> <span>${esc(fmtIt(k))}</span></b></span>${lt ? ` <span class="rz">· ${esc(lt)}</span>` : ''}</p>` : ''}`;
  const wet = w ? (w.snow >= 0.1 ? ['cloud-snow', `${w.snow}cm`, '하루 내린 눈'] : ['drop', w.rain >= 0.1 ? `${w.rain}mm` : '없음', '하루 비']) : null;
  const wx = w ? `<div class="wx5 ico" role="group" aria-label="그날 하루 날씨">
      <div>${ic(w.icon)}<span class="v">${esc(w.word)}</span><span class="k">날씨</span></div>
      <div>${ic('thermometer-hot')}<span class="v num">${w.tmax}°</span><span class="k">최고</span></div>
      <div>${ic('thermometer-cold')}<span class="v num">${w.tmin}°</span><span class="k">최저</span></div>
      <div>${ic(wet[0])}<span class="v num">${wet[1]}</span><span class="k">${wet[2]}</span></div>
      <div>${ic('wind')}<span class="v num">${Math.round(w.wind)}m/s</span><span class="k">최대 바람</span></div></div>` : '';
  return head + wx;
}
/* 이 날 최적 시간 · 모델끼리 · 먼 날 예보 */
export function bestLine({ a, data, best, weatherOnly = false, toAr = '' }) {
  if (!best) return '';
  if (best.level >= 3) return `<div class="best">${ic('clock')}<span>이 날은 ${esc(verdictText(a, 3, weatherOnly))} 상태가 이어집니다. 다른 날짜를 확인하십시오.</span></div>`;
  return `<div class="best">${ic('clock')}<span>이 날 최적 시간</span><b class="num">${hhmm(best.from, data.offset)}~${hhmm(best.to, data.offset)}</b><span>· ${esc(verdictText(a, best.level, weatherOnly))} · ${best.count}시간</span>${toAr}</div>`;
}
export function modelLine({ a, data, h, di }) {
  const ag = agreement(data, h.i, ['astrophoto', 'skydive', 'aviation', 'paraglide', 'camping'].includes(a.id)), far = farLabel(di);
  const W = ['일치', '조금 다름', '엇갈림'];
  return (ag ? `<div class="best mdl">${ic(ag.level ? 'git-fork' : 'check-circle')}<span>모델끼리</span><span class="gv-lv${ag.level}">${W[ag.level]}</span><span class="sub">${esc(ag.names)} · ${esc(ag.text)}</span></div>` : '')
    + (far ? `<div class="best">${ic('hourglass')}<span>${di}일 뒤 예보 · ${far}</span><span class="sub">예보는 대개 3일까지 잘 맞습니다. 전날과 당일 아침에 다시 확인하십시오.</span></div>` : '');
}
export const vbLab = (days, di, night) => `<p class="vb-lab"><span>${esc(dateLab(days, di, night))}</span> 판정</p>`;

/* ---------- 날짜: 카드 = 오늘부터 7칸 한 줄 / 자세히 = 15일 달력 ---------- */
const better = (days, k) => k > 0 && days[k].best.level < days[0].best.level;
function judgedCell(a, data, days, k, di, night, { wd = true, lock = false, closed = null } = {}) {
  const d = days[k], w = dayWx(data, d.label.key), shut = lock ? '' : closed?.(d.label.key) || '', nae = !lock && !shut && better(days, k), lv = d.best.level;   /* 12-23 쉬는 날은 날씨가 좋아도 GO 라고 하지 않음 */
  const lab = k === 0 ? '오늘' : k === 1 ? '내일' : d.label.d;
  return `<button type="button" class="day${k === di ? ' sel' : ''}" data-day="${k}" aria-pressed="${k === di}" aria-label="${esc(`${dateLab(days, k, night)} ${lock ? (w?.word || '') : shut ? shut : a.verdicts[lv]}`)}">
    ${wd ? `<span class="wd2">${d.label.wd}</span>` : ''}<span class="d num">${lab}</span>${w ? ic(w.icon) : ic('minus')}
    <span class="w ${lock ? '' : shut ? 'v-off' : VC[lv]}">${esc(lock ? (w?.word || '') : shut ? shut : goWord(showLv(a, data, lv)))}</span><span class="t num">${w ? `<b>${w.tmax}°</b> ${w.tmin}°` : ''}</span>
    <span class="nae"${nae ? '' : ' aria-hidden="true"'}>${nae ? '나음' : ''}</span></button>`;
}
const wonlyCell = (x, wd = true) => `<div class="day wonly trend" title="판정 없이 날씨만" aria-label="${x.label.m}/${x.label.d} 날씨만 · ${esc(x.trend || x.word)} · 최고 ${x.tmax}° 최저 ${x.tmin}°">
  ${wd ? `<span class="wd2">${x.label.wd}</span>` : ''}<span class="d num">${x.label.d}</span>${ic(x.icon)}<span class="w">${esc(x.trend || x.word)}</span><span class="t num"><b>${x.tmax}°</b> ${x.tmin}°</span><span class="nae" aria-hidden="true"></span></div>`;
export function weekHtml(a, data, days, di, night) {
  const ext = extDays(data, new Set(days.map(d => d.label.key)));
  const cells = [], wn = [];
  for (let k = 0; k < 7; k++) {
    if (days[k]) cells.push(judgedCell(a, data, days, k, di, night));
    else if (ext[k - days.length]) { const x = ext[k - days.length]; wn.push(x.label.d); cells.push(wonlyCell(x)); }
  }
  return { head: `<div class="sec-head wk-head"><h2 class="t-h2">날짜별 판정</h2><span class="t-sub"><span class="nae-key">나음</span> = 오늘보다 나은 날${wn.length ? ` · ${wn.join('·')}일은 날씨만` : ''} · <a class="to-detail" data-to15 href="#">15일 ›</a></span></div>`,
    body: `<div class="week">${cells.join('')}</div>` };
}
/* 15일 달력(월요일부터). 지난 날은 날씨만 흐리게(받은 자료에 지난 시간이 있을 때). 첫 줄 뒤는 '더보기 · M/D까지' */
export function calHtml(a, data, days, di, night, lock = false, closed = null) {
  const L0 = days[0].label, off = ('일월화수목금토'.indexOf(L0.wd) + 6) % 7;
  const head = ['월', '화', '수', '목', '금', '토', '일'].map(w => `<div class="wd">${w}</div>`).join('');
  const past = [];
  for (let j = off; j >= 1; j--) {
    const dt = new Date(Date.UTC(L0.y, L0.m - 1, L0.d - j)), key = `${dt.getUTCFullYear()}-${dt.getUTCMonth() + 1}-${dt.getUTCDate()}`, w = dayWx(data, key);
    past.push(w && w.tmax != null && w.tmin != null ? `<div class="day past" aria-label="${dt.getUTCMonth() + 1}/${dt.getUTCDate()} 지난 날 · ${esc(w.word)} · 최고 ${w.tmax}° 최저 ${w.tmin}°"><span class="d num">${dt.getUTCDate()}</span>${ic(w.icon)}<span class="w">${esc(w.word)}</span><span class="t num"><b>${w.tmax}°</b> ${w.tmin}°</span><span class="nae" aria-hidden="true"></span></div>`
      : `<div class="day past empty" aria-hidden="true"><span class="d num">${dt.getUTCDate()}</span></div>`);
  }
  const judged = days.map((_, k) => judgedCell(a, data, days, k, di, night, { wd: false, lock, closed }));
  const ext = extDays(data, new Set(days.map(d => d.label.key)));
  /* 12-16 저녁(사용자): 판정 날 → 날씨만 날을 한 판에 요일 칸 그대로 이어 붙인다. 전엔 가운데 '여기부터 날씨만' 줄이 끼어 요일이 어긋나고 줄 끝이 비었다.
     날씨만 첫 칸 왼쪽에 점선, 몇 일부터인지는 더보기 줄에 */
  const seq = judged.concat(ext.map((x, k) => wonlyCell(x, false).replace('class="day wonly trend"', `class="day wonly trend${k === 0 ? ' wfirst' : ''}"`)));
  const first = past.concat(seq).slice(0, 7), rest = seq.slice(7 - past.length);
  const last = ext.length ? ext[ext.length - 1].label : days[days.length - 1].label;
  const open = di >= 7 - past.length;
  const from = ext.length && rest.length ? `<span class="cal-from">${ext[0].label.d}일부터 날씨만</span>` : '';   /* 번역이 토막마다 되도록 따로 감쌈, 앞 구분점은 css */
  return `<div class="cal">${head}${first.join('')}</div>${rest.length ? `<details class="fold cal-more"${open ? ' open' : ''}><summary>더보기 · ${last.m}/${last.d}까지${from} ${ic('caret-down', 'fold-caret')}</summary><div class="cal">${rest.join('')}</div></details>` : ''}<p class="cal-note">날짜 칸은 그날 가장 좋은 시간의 판정입니다. 오늘은 지금부터 남은 시간 중에서 고릅니다.</p>`;
}

/* ---------- 판정 근거: 관문마다 쉬운 판단 · 값과 세부 · 기준 ---------- */
const GICON = [[/하늘|시정|구름/, 'cloud'], [/달/, 'moon'], [/대기|장비/, 'drop'], [/대상|촬영지/, 'star-four'], [/날씨|기상/, 'cloud-sun'], [/바다|파도|서핑/, 'waves'], [/바람|지상풍|상층|열기류/, 'wind'], [/물속|다이빙|프리|스쿠버/, 'drop-half'], [/안전|규정/, 'shield-check'], [/산|코스|캠핑|이륙|비행|장소|포인트|스팟/, 'map-pin']];
const gIcon = n => (GICON.find(([r]) => r.test(n)) || [0, 'circle'])[1];
const ST = ['통과', '참고', '주의', '막힘'];
const nk = s => String(s || '').replace(/\s|·|\(.*\)/g, '');
export function gateInfo(a, p, data, h, day) {
  let feels = []; try { feels = easyFeels(a, p, data, h, day) || []; } catch { /* 쉬운 낱말이 없으면 값만 */ }
  return h.gates.filter(g => g.items.length).map((g, n) => {
    const skip = h.blockedAt >= 0 && h.gates.indexOf(g) > h.blockedAt;
    const w = g.items.reduce((x, y) => (y.level > x.level || (y.level === x.level && y.lim && !x.lim) ? y : x));
    const hit = it => feels.find(f => { const a1 = nk(f.k), b1 = nk(it.label); return a1 && b1 && (a1.includes(b1) || b1.includes(a1) || a1.slice(0, 2) === b1.slice(0, 2)); });
    const items = [w, ...g.items.filter(x => x !== w && x.lim && x.num != null)].slice(0, 2);
    const easy = items.map(it => { const f = hit(it); return f ? [f.f[0], f.f[1]].filter(Boolean).map(t => `<span>${esc(t)}</span>`).join(', ') : ''; }).filter(Boolean);   /* 6차: 쉬운 말 두 토막을 따로 감싼 html(다른 언어에서 토막마다 번역) */
    return { g, n: h.gates.indexOf(g) + 1, skip, icon: gIcon(g.name), name: g.name, lv: skip ? 1 : g.level, st: skip ? '참고' : ST[g.level], w, items,
      easy: easy.length ? easy : [], val: items.map(it => { const v = String(it.value || ''), k = v.indexOf('('), tail = k > 0 && v.length - k < 40 ? v.slice(k) : '', f = fmtIt(it), main = tail && f.endsWith(tail) ? f.slice(0, -tail.length) : f; return `<b><span>${esc(it.label)}</span> <span>${esc(main)}</span></b>${tail ? ` ${esc(tail)}` : ''}`; }), crit: items.map(it => limText(it, a) || critOf(it, a)).filter(Boolean) };
  });
}
/* 카드: 관문마다 두 줄. 구절(.c)은 inline-block 묶음이라 구절 사이에서만 줄이 바뀐다 */
const chunks = (arr, cls = '') => arr.map((t, i) => `<span class="c${i === 0 && cls ? ` ${cls}` : ''}">${t}</span>`).join('');
/* 12-22 대표 결정(판정 근거 한 줄 시안 C안): 판정 바로 밑 '이 판정에 확인한 것 N가지' — 기본은 접힘, 누르면 관문·예보 비교 목록 */
export function checkFold(a, p, data, h, day) {
  let G = []; try { G = gateInfo(a, p, data, h, day); } catch { /* */ }
  const rows = G.map(x => `<li>${ic(x.icon)}<span><b>${esc(x.name)}</b> <span class="${VC[x.lv]}">${x.st}</span>${!x.skip && x.val.length ? ` <span class="num vv">${x.val.join(' · ')}</span>` : ''}</span></li>`);
  const ag = agreement(data, h.i, ['astrophoto', 'skydive', 'aviation', 'paraglide', 'camping'].includes(a.id));
  if (ag) rows.push(`<li>${ic(ag.level ? 'git-fork' : 'check-circle')}<span><b>예보 비교</b> <span class="gv-lv${ag.level}">${['일치', '조금 다름', '엇갈림'][ag.level]}</span> <span class="vv">${esc(ag.names)}</span></span></li>`);
  if (!rows.length) return '';
  return `<details class="vchk"><summary><span>이 판정에 확인한 것 <b>${rows.length}가지</b></span>${ic('caret-down', 'cv')}</summary><ul>${rows.join('')}</ul></details>`;
}
export function gates2Html(a, p, data, h, day) {
  const G = gateInfo(a, p, data, h, day);
  return `<div class="g2s">${G.map(x => `<div class="g2${x.skip ? ' skip' : ''}">${ic(x.icon)}<div class="g2t">
    <div class="ln"><div class="in"><span class="c c0"><span class="gn">${esc(x.name)}</span> · <span class="gs ${VC[x.lv]}">${x.st}</span></span>${x.skip ? `<span class="c ge nd">${esc(h.gates[h.blockedAt].name)} 관문에서 막혀 참고만</span>` : chunks(x.easy, 'ge nd').replace(/class="c"/g, 'class="c ge"')}</div></div>
    <div class="ln gv num"><div class="in">${chunks([x.val.join(' · '), ...x.crit.map(esc)], 'c0')}</div></div></div></div>`).join('')}</div>`;
}
/* 자세히: '한눈에' 칸 + 누르면 진한 4구간 막대와 기준선 */
function gbar(it, a) {
  if (!it?.lim || it.num == null) return '';
  const [x, y, z] = it.lim, max = Math.max(z * 1.35, it.num * 1.05, 1e-9), u = it.unit || '', p = v => `${Math.max(0, Math.min(100, v / max * 100)).toFixed(2)}%`;
  const zs = [[x, 'ok', `좋음 ~${x}`], [y, 'fair', `보통 ~${y}`], [z, 'warn', `주의 ~${z}`], [max, 'bad', '나쁨']];
  let prev = 0; const W = zs.map(([e, c, l]) => { const wd = Math.max(0, (e - prev) / max * 100); prev = e; return [wd, c, l]; });
  return `<div class="gbar"><div class="zones">${W.map(([wd, c]) => `<i class="z-${c}" style="width:${wd.toFixed(2)}%"></i>`).join('')}</div>
    <span class="base" style="left:${p(y)}"><span>${esc(skillInfo(a.id).name)} 기준 ${y}${u}</span></span>
    <span class="mk" style="left:${p(Math.max(it.num, max * 0.012))}"><b>${esc(fmtIt(it))}</b></span>
    <div class="zl">${W.map(([wd, , l]) => `<span style="width:${wd.toFixed(2)}%">${wd > 9 ? l : ''}</span>`).join('')}</div></div>`;
}
export function glanceHtml(a, p, data, h, day) {
  const G = gateInfo(a, p, data, h, day);
  const cells = G.map((x, i) => `<button type="button" class="gc${G.length % 2 && i === G.length - 1 ? ' wide' : ''}" data-g="${i}" aria-expanded="false">
    <span class="gt">${ic(x.icon)}${x.n} ${esc(x.name)} <b class="${VC[x.lv]}">${x.st}</b></span>
    ${x.skip ? `<span class="gs">${esc(h.gates[h.blockedAt].name)} 관문에서 막혀 판정에 쓰지 않았습니다.</span>` : x.easy.length ? `<span class="ge ${VC[x.lv]}">${x.easy[0]}</span>${x.easy[1] ? `<span class="gs">${x.easy[1]}</span>` : ''}` : ''}
    <span class="gv num">${x.val.map(v => `<span class="c">${v}</span>`).join('<span class="c"> · </span>')}</span>
    ${x.crit.length ? `<span class="gk t-small">${x.crit.map(c => `<span class="c">${esc(c)}</span>`).join(' · ')}</span>` : ''}${ic('caret-down', 'cv')}</button>`).join('');
  const det = G.map((x, i) => `<div class="gd" data-gd="${i}"><div class="gd-h">${x.n} ${esc(x.name)} <span class="${VC[x.lv]}">${x.st}</span>${x.easy.length ? `<span class="t-small">${x.easy.join(' · ')}</span>` : ''}</div>
    ${x.skip ? `<p class="t-sub">${esc(h.gates[h.blockedAt].name)} 관문에서 막혀 판정에 쓰지 않았습니다.</p>` : ''}
    ${x.items.map(it => gbar(it, a)).join('')}
    <div class="kv">${x.g.items.map(it => `<span class="k">${esc(it.label)}</span><span class="v"><b class="${VC[it.level]}">${esc(it.value)}</b> <small>${esc(it.effect || '')}</small></span>`).join('')}</div></div>`).join('');
  return `<div class="glance">${cells}</div><div class="gds">${det}</div>`;
}
/* 왜? 한 줄 */
export function whyLine(a, h) { const k = keyItem(h); if (!k) return ''; const lt = limText(k, a); return `<p class="why-line num"><span>왜?</span> <b><span>${esc(k.label)}</span> <span>${esc(fmtIt(k))}</span></b>${lt ? ` <span>· ${esc(lt)}</span>` : ''} <span>· 칸을 누르면 막대와 숫자 풀이가 열립니다</span></p>`; }
export function sayLine(a, h, best, data) {
  const t = best && best.level < 3 ? `${hhmm(best.from, data.offset)}~${hhmm(best.to, data.offset)}` : null;
  try { return easyAction(a, Math.max(0, Math.min(3, h.level)), t).split(/(?<=\.)\s+/).map(s => `<span>${esc(s)}</span>`).join(' '); } catch { return ''; }
}

/* ---------- 시간별 판(12칸, 폰은 옆으로 밂) ---------- */
const HIC = (v, i, night) => { const c = v.cloud?.[i], r = v.rain?.[i]; return r >= 0.3 ? 'cloud-rain' : c == null ? 'circle' : c < 25 ? (night ? 'moon' : 'sun') : c < 70 ? (night ? 'cloud-moon' : 'cloud-sun') : 'cloud'; };
const hourVal = (h, a) => { const it = h.gates[0]?.items.find(x => x.num != null) || h.gates.flatMap(g => g.items).find(x => x.num != null); return it ? fmtIt(it) : ''; };
export function hourRow(a, data, day, hi) {
  const night = a.window.to <= a.window.from, v = data.v;
  return `<div class="hrow" style="--n:${day.hours.length}">${day.hours.map((x, k) => { const L = local(x.ms, data.offset), blk = x.blockedAt === 0;
    return `<button type="button" class="hc${k === hi ? ' sel' : ''}${x.ms + 3600e3 < Date.now() ? ' past' : ''}" data-hr="${k}" aria-pressed="${k === hi}" aria-label="${L.h}시 ${esc(a.verdicts[x.level])}">
      <span class="h num">${L.h}시</span>${ic(HIC(v, x.i, night && (L.h >= 18 || L.h < 6)))}<span class="hb ${blk ? 'blk' : `b-${['ok', 'fair', 'warn', 'bad'][x.level]}`}"></span>
      <span class="w ${blk ? 'v-bad' : VC[x.level]}">${blk ? '막힘' : goWord(showLv(a, data, x.level))}</span><span class="c num">${esc(hourVal(x, a))}</span></button>`; }).join('')}</div>`;
}
export function hourPick(a, data, h) {
  const L = local(h.ms, data.offset), blk = h.blockedAt === 0;
  const parts = h.gates.map(g => g.items.length ? g.items.reduce((x, y) => (y.level > x.level ? y : x)) : null).filter(Boolean).slice(0, 4).map(it => `<span>${esc(it.label)}</span> <span>${esc(fmtIt(it))}</span>`);   /* 6차: 이름과 값을 따로 감싸 다른 언어에서 따로 번역 */
  return `<b>${String(L.h).padStart(2, '0')}시 </b>${blk ? `<b class="v-bad">${esc(h.gates[0].name)} 관문에서 막힘</b>` : `<b class="${VC[h.level]}">${esc(verdictText(a, h.level))}</b>`}${parts.map(x => ` <span>· ${x}</span>`).join('')}`;
}
export const hourLegend = a => `<div class="legend">${[['ok', 'GO'], ['warn', '주의'], ['bad', 'NO-GO']].map(([k, w]) => `<span><i class="lg-${k}"></i>${w}</span>`).join('')}<span><i class="blk"></i>${esc(a.gates[0].name)} 관문에서 막힘</span></div>`;

/* ---------- 사진: 폰 = 큰 사진 한 장 넘기기 · PC = 큰 1 + 작은 n ---------- */
const who = a => esc(String(a || '').replace(/^ⓒ?\s*/, ''));
/* 6차: 설명·찍은 사람·사용 조건을 조각마다 감싼다(한 덩어리면 이름 하나 때문에 다른 언어에서 줄 전체가 한국어로 남았다) */
const whoH = a => { const w = who(a), m = w.match(/^(한국관광공사 포토코리아)-(.+)$/); return m ? `<span>${m[1]}</span>-<span>${m[2]}</span>` : `<span>${w}</span>`; };
export const credit = ph => (!ph ? '' : `${ph.caption ? `<span>${esc(ph.caption)}</span> · ` : ''}${/unsplash/i.test(ph.license || '') ? `${whoH(ph.author)} / Unsplash` : /pixabay/i.test(ph.license || '') ? `${whoH(ph.author)} / Pixabay` : `${whoH(ph.author)}${ph.license ? ` · <span>${esc(ph.license)}</span>` : ''}`}`);
/* 12-23 대표: 사진 출처는 사진 안 아래에 한 줄. 파일 이름뿐인 설명은 빼고(크게 보기에는 그대로), 길면 설명만 줄이고 찍은 사람·사용 조건은 늘 보임 */
export const creditIn = ph => { if (!ph) return ''; const c = cap(ph).replace(/\s*\(\d+x\d+\)$/, ''), ok = /[가-힣]/.test(c) && !/\.(jpe?g|png)$/i.test(c) && (window.__lang || 'ko') === 'ko'; return `${ok ? `<span class="cc">${esc(c)}</span>` : ''}<span class="cb">${credit({ ...ph, caption: '' }).replace(/^\s*·\s*/, '')}</span>`; };
const fpos = x => (x?.focus ? ` style="object-position:${esc(x.focus)}"` : '');
export function photosPhone(m, ask = '') {
  const ph = m?.photos || []; if (!ph.length) return ask ? `<div class="credit-row only-ask">${ask}</div>` : '';
  const n = ph.length;
  return `<div class="ph-wrap ph-under" data-pm><div class="slides" data-slides>${ph.map((x, i) => `<button type="button" class="slide" data-pi="${i}" aria-label="${esc(cap(x) || '사진')} 크게 보기"><img src="${esc(x.url)}" alt="${esc(cap(x))}" draggable="false"${i ? ' loading="lazy"' : ''}${fpos(x)}></button>`).join('')}</div>${n > 1 ? `<span class="cnt-pill num" data-cnt aria-label="사진 순서">1/${n}</span>` : ''}<span class="ph-cr" data-credit>${creditIn(ph[0])}</span></div>${ask}`;
}
export function photosGrid(m, ask = '', { big = false } = {}) {
  const ph = m?.photos || []; if (!ph.length) return ask ? `<div class="credit-row only-ask">${ask}</div>` : '';
  const k = big ? 5 : 3, sh = ph.slice(0, k);
  return `<div class="${big ? 'dgrid7' : 'pgrid'} n${sh.length}" data-pm>${sh.map((x, i) => `<button type="button" class="pg${i === 0 ? ' big' : ''}" data-pi="${i}" aria-label="${esc(cap(x) || '사진')} 크게 보기"><img src="${esc(x.url)}" alt="${esc(cap(x))}"${fpos(x)}></button>`).join('')}
    ${ph.length > 1 ? `<button type="button" class="all" data-pi="0">${ic('dots-nine')}사진 모두 보기 · ${ph.length}장</button>` : ''}<span class="ph-cr">${creditIn(ph[0])}</span></div>${ask}`;
}
export function wireSlides(root, m) {
  const sl = root.querySelector('[data-slides]'); if (!sl) return;
  const ph = m?.photos || [], cnt = root.querySelector('[data-cnt]'), cr = root.querySelector('[data-credit]'); let cur = 0;
  /* 12-25 피클: 사진 파일이 안 뜨면 그 칸을 빼고 다음 사진을 보여 줌(문섬 첫 화면이 까맣던 것). 마지막 한 장은 남겨 둠 */
  let vis = ph.map((_, i) => i); const show = () => { const k = Math.max(0, Math.min(vis.length - 1, Math.round(sl.scrollLeft / Math.max(1, sl.clientWidth)))), i = vis[k]; if (!ph[i]) return; cur = i; if (cnt) { cnt.textContent = `${k + 1}/${vis.length}`; cnt.hidden = vis.length < 2; } if (cr) cr.innerHTML = creditIn(ph[i]); };
  const drop = i => { if (vis.length < 2 || !vis.includes(i)) return; vis = vis.filter(x => x !== i); root.querySelectorAll(`[data-slides] [data-pi="${i}"],.vth [data-pi="${i}"]`).forEach(b => { b.style.display = 'none'; }); show(); const f = sl.querySelector(`[data-pi="${vis[0]}"] img`); if (f) f.loading = 'eager'; };
  sl.querySelectorAll('[data-pi]').forEach(b => { const im = b.querySelector('img'), i = +b.dataset.pi, o = im?.dataset.o; if (!im) return; let left = o && new URL(o, location.href).href !== im.src ? 2 : 1; if (im.complete && !im.naturalWidth && im.src && left === 1) return drop(i); im.addEventListener('error', () => { if (--left < 1) drop(i); }); });
  sl.addEventListener('scroll', () => { const i = vis[Math.round(sl.scrollLeft / Math.max(1, sl.clientWidth))]; if (i === cur || !ph[i]) return; show(); }, { passive: true });
  let sx = 0, s0 = 0, down = false, moved = false;
  sl.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; s0 = sl.scrollLeft; sl.classList.add('drag'); });
  addEventListener('pointermove', e => { if (!down) return; if (Math.abs(e.clientX - sx) > 4) moved = true; sl.scrollLeft = s0 - (e.clientX - sx); });
  addEventListener('pointerup', e => { if (!down) return; down = false; sl.classList.remove('drag'); const dx = e.clientX - sx, w = sl.clientWidth, i = Math.round(s0 / w) + (dx < -40 ? 1 : dx > 40 ? -1 : 0); sl.scrollTo({ left: Math.max(0, Math.min(vis.length - 1, i)) * w, behavior: 'smooth' }); });
  sl.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
}

/* ---------- 휴대폰 카메라 QR(PC). 주소는 그 장소 자세히 + 하늘 보기 카메라 바로 열기 ---------- */
export const arUrl = (pid, aid) => `${location.origin}${(location.pathname.match(/^\/(en|ja|zh|es)(?=\/|$)/) || [''])[0]}/#/detail/${encodeURIComponent(pid)}/${aid}?sky=ar`;
let qrLib;
export const loadQr = () => (qrLib ||= new Promise((ok, fail) => { if (window.qrcode) return ok(window.qrcode); const s = document.createElement('script'); s.src = '/vendor/qrcode/qrcode.js?v=1'; s.onload = () => ok(window.qrcode); s.onerror = () => fail(new Error('QR')); document.head.appendChild(s); }));
export async function drawQr(box, text) {
  try {
    const q = (await loadQr())(0, 'M'); q.addData(text); q.make();
    const n = q.getModuleCount(), cell = 4, pad = 4 * cell, size = n * cell + pad * 2;
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${pad + c * cell} ${pad + r * cell}h${cell}v${cell}h-${cell}z`;
    box.innerHTML = `<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="QR 코드" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
    box.dataset.qr = text;
  } catch { box.textContent = 'QR'; }
}
export const qrPop = (id, up = false) => `<div class="qrpop${up ? ' up' : ''}" id="${id}" hidden><span class="qr" data-qrbox aria-hidden="true"></span><p>휴대폰 카메라로 찍으면 이 장소 하늘 보기의 카메라 화면이 열립니다</p></div>`;
export function wireQr(root, pid, aid) {
  root.querySelectorAll('[data-qr]').forEach(b => {
    const pop = root.querySelector(`#${b.getAttribute('aria-controls')}`); if (!pop) return;
    const set = on => { b.setAttribute('aria-expanded', on ? 'true' : 'false'); pop.hidden = !on; if (on) { const bx = pop.querySelector('[data-qrbox]'); if (bx && !bx.dataset.qr) drawQr(bx, arUrl(pid, aid)); } };
    b.onclick = e => { e.stopPropagation(); set(b.getAttribute('aria-expanded') !== 'true'); };
    if (!root.__qrDoc) { root.__qrDoc = 1; document.addEventListener('click', e => { if (!e.target.closest?.('.qrpop, [data-qr]')) root.querySelectorAll('[data-qr][aria-expanded="true"]').forEach(x => x.click()); }); document.addEventListener('keydown', e => { if (e.key === 'Escape') root.querySelectorAll('[data-qr][aria-expanded="true"]').forEach(x => x.click()); }); }
  });
}

/* PC 날짜 상자 목록: 판정 날 + 여기부터 날씨만(흐리게, 못 고름) */
export function pickList(a, data, days, di, night, lock = false, off = null) {
  const ext = extDays(data, new Set(days.map(d => d.label.key)));
  return `<div class="picklist" id="picklist" role="listbox" aria-label="날짜 고르기" hidden>${days.map((d, k) => { const w = dayWx(data, d.label.key), lv = d.best.level, no = lock ? '' : off?.(d.label.key) || '';
    return `<button type="button" class="pk${k === di ? ' sel' : ''}" role="option" data-day="${k}" aria-selected="${k === di}"><span class="pk-d num">${esc(dateLab(days, k, night))}</span>${w ? ic(w.icon) : '<span></span>'}<span class="pk-w ${lock || no ? '' : VC[lv]}">${esc(lock ? (w?.word || '') : no || goWord(lv))}</span><span class="pk-t num">${w ? `<b>${w.tmax}°</b> ${w.tmin}°` : ''}</span></button>`; }).join('')}
    ${ext.length ? `<div class="pk-split">여기부터 날씨만</div>${ext.map(x => `<div class="pk wonly" aria-disabled="true"><span class="pk-d num">${MDT(x.label.m, x.label.d)}(${x.label.wd})</span>${ic(x.icon)}<span class="pk-w">${esc(x.trend || x.word)}</span><span class="pk-t num"><b>${x.tmax}°</b> ${x.tmin}°</span></div>`).join('')}` : ''}</div>`;
}
export const dateText = (days, di, night) => dateLab(days, di, night);

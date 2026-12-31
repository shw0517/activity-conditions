import { cap, heroUrl as big } from './placemedia.js?v=20261231143923';
// 장소 화면의 판정 자리(12-24 대표 확정: 시안 1 '판정이 주인공' + 판정 항목 쫘르륵 + 공휴일 + 문 닫기까지 남은 시간 + 옷차림)
// 큰 사진 위 판정 → 왜 GO인가요(항목마다 값·기준·통과) → 몇 시에 갈까요 → 다른 날은 어떤가요. 판정 계산은 여기서 하지 않음(world_judge.js·engine 결과를 보여 주기만)
import { esc, ic, goWord, showLv, fmtIt, limText, creditIn } from './a7.js?v=20261231143923';
import { local } from '../engine/engine.js?v=20261231143923';
import { hoursPlus } from './hours.js?v=20261231143923';
import { loadT, noteFor } from './taste.js?v=20261231143923';
import { whySay, unusedOf } from './why.js?v=20261231143923';
const p2 = n => String(n).padStart(2, '0'), WD = '일월화수목금토';
export const key10 = k => String(k).split('-').map(p2).join('-');
const COL = ['go', 'go', 'cau', 'nog'], STI = ['check', 'check', 'warning', 'x'];
const num = v => (Math.abs(v) >= 10 ? Math.round(v) : Math.round(v * 10) / 10);

/* ---------- 공휴일 ---------- */
const _hol = new Map();
export const loadHol = cc => { if (!/^[A-Z]{2}$/.test(cc || '')) return Promise.resolve({}); if (!_hol.has(cc)) _hol.set(cc, fetch(`/data/world/hol/${cc}.json?v=20261231143923`).then(r => (r.ok ? r.json() : {})).catch(() => ({}))); return _hol.get(cc); };
const LI = { ko: 0, en: 1, ja: 2, zh: 3, es: 4 };
export function holOf(H, key) { const r = H?.[key10(key)]; return r ? { name: r[LI[window.__lang || 'ko'] ?? 0] || '' } : null; }
const cname = cc => { try { if (cc === 'KR' && (window.__lang || 'ko') === 'ko') return '한국'; return new Intl.DisplayNames([window.__lang || 'ko'], { type: 'region' }).of(cc).replace(/\s*[(（].*$/, ''); } catch { return ''; } };

/* ---------- 오늘 운영 시간 ---------- */
const mins = t => { const m = /(\d{1,2}):(\d\d)/.exec(t); return m ? +m[1] * 60 + +m[2] : null; };
export function hoursToday(prac, key, pracDay) {   // {a,b}(분) · {all:1} · null(확실하지 않으면 안 씀)
  const h = String(prac?.h || '').trim(); if (!h) return null;
  if (/^(?:상시|24시간|연중무휴 24시간|매일 24시간)/.test(h) && !/\d{1,2}:\d\d/.test(h)) return { all: 1 };
  const P = hoursPlus(h, key, prac._s);   // 12-27 피클 9차: 계절마다·점심에 닫음·'목요일은 21:00까지'
  if (P?.off) return null; if (P?.s) { const z = P.s, f2 = m => `${p2(Math.floor(m / 60) % 24)}:${p2(m % 60)}`; if (z.length === 1 && z[0][0] === 0 && z[0][1] === 1440) return { all: 1 }; return { a: z[0][0], b: z[z.length - 1][1], t: z.map(r => `${f2(r[0])}~${f2(r[1])}`).join(', '), ...(z.length > 1 ? { s: z } : {}) }; }
  const d = pracDay?.(h, key); let s = d?.map?.[d.wd] || ''; if (!s) { const w = /^([월화수목금토일])(?:요일)?\s*[–~\-]\s*([월화수목금토일])(?:요일)?\s+(\d{1,2}:\d\d)\s*[–~\-]\s*(\d{1,2}:\d\d)$/.exec(h), K = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(key || ''); if (w && K) { const W = '월화수목금토일', a = W.indexOf(w[1]), n = (W.indexOf(w[2]) - a + 7) % 7, x = (new Date(+K[1], K[2] - 1, +K[3]).getDay() + 6) % 7; if ((x - a + 7) % 7 <= n) s = `${w[3]}–${w[4]}`; else return null; } }
  if (!s) { const w = /^((?:[월화수목금토일](?:요일)?\s*[·,]?\s*)+)\s(\d{1,2}:\d\d)\s*[–~\-]\s*(\d{1,2}:\d\d)\s*(?:$|[;,(])/.exec(h), K = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(key || ''); if (w && K) { const x = '일월화수목금토'[new Date(+K[1], K[2] - 1, +K[3]).getDay()]; if (!w[1].replace(/요일/g, '').includes(x)) return null; s = `${w[2]}–${w[3]}`; } }   // 12-27: '토·일요일 16:00~22:00'
  if (!s) { const m = /^(?:매일\s*)?(\d{1,2}:\d\d)\s*[–~\-]\s*(\d{1,2}:\d\d)(.*)$/s.exec(h); if (!m || /\d{1,2}:\d\d/.test(m[3].replace(/[(,·;.\s]*(?:최종|마지막|입장|매표|입장권|본?공연|퍼레이드)[^;,·)]*\d{1,2}:\d\d[^;,·)]*/g, '')) || /계절|겨울|여름|동절|하절|월~|요일/.test(m[3])) return null; s = `${m[1]}–${m[2]}`; }
  const t = s.split(/[–~\-]/); let a = mins(t[0]), b = mins(t[1]); if (a == null || b == null) return null; if (b <= a) b += 1440; return { a, b, t: `${p2(Math.floor(a / 60))}:${p2(a % 60)}~${p2(Math.floor(b / 60) % 24)}:${p2(b % 60)}` };
}
const span = m => (m >= 60 ? (m % 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${Math.floor(m / 60)}시간`) : `${m}분`);

/* ---------- 옷차림: 고른 시간의 체감온도·비·바람 ---------- */
const DRY = new Set(['diving', 'scuba', 'surf', 'indoor']);
export function wearOf(a, data, i) {
  if (DRY.has(a.id)) return ''; const v = data.v || {}, t = v.feels?.[i] ?? v.temp?.[i]; if (t == null) return '';
  const w = t <= -10 ? '아주 두꺼운 패딩, 장갑, 모자' : t <= 0 ? '두꺼운 패딩, 목도리' : t <= 6 ? '두꺼운 외투' : t <= 12 ? '코트나 두꺼운 점퍼' : t <= 17 ? '재킷이나 가디건' : t <= 22 ? '얇은 긴소매' : t <= 27 ? '반소매와 얇은 겉옷' : '반소매와 모자';
  const add = (v.rain?.[i] || 0) >= .3 || (v.pop?.[i] || 0) >= 40 ? (t <= 0 ? '방수 신발' : '우산') : (v.wind?.[i] || 0) >= 8 ? '바람막이' : ''; return `<span>${w}</span>${add ? `, <span>${add}</span>` : ''}`;
}

/* ---------- 판정 항목 ---------- */
const near = r => { const q = num(r.v); return r.a != null && (q >= r.a && q <= r.b) !== (r.lv < 2) ? Math.round(r.v * 10) / 10 : q; };   // 14.6이 15로 보여 '15부터'와 어긋나는 일 막기
const NOTE = /^(은하수 중심|비행 구역|물때|열기류|내 기종|일광)$/;
export function rowsOf({ W, a, p, data, day, h }) {
  let L = null; try { L = W?.itemsAt(p, data, key10(day.label.key), h.i); } catch { /* 관문 항목으로 */ }
  const s = W?.whyKind?.(p, a) || a.id, done = R => R.map(r => ({ ...r, why: a.id === 'indoor' ? r.sub || '' : whySay(r, s) }));
  if (L?.length && h.gates.some(g => g.items.some(x => x.level > 1 && /자료 없음/.test(String(x.value))))) L.push({ k: 'nosea', old: 1, label: '파고', t: '자료 없음', lv: 2 });   // 파도 자료가 없어 '주의'로 묶인 곳: 이유 칸에도 보이게
  if (L?.length) return done(L.map(r => ({ ...r, val: r.v != null ? `${r.k === 'mm' ? Math.floor(r.v * 10 + 1e-6) / 10 : near(r)}${r.u}` : r.t })));
  return done(h.gates.flatMap(g => g.items).filter(x => !/^-(\D|$)/.test(fmtIt(x)) && !NOTE.test(x.label)).map(x => { const lim = x.lim && x.num != null ? x.lim : null; return { k: '', old: 1, label: x.label, val: fmtIt(x), lv: x.level, v: lim ? x.num : null, u: x.unit || '', sub: String(limText(x, a) || (x.level > 1 ? x.effect : '')).replace(/^.*? 기준 (?=\S)/, ''), lim }; }));
}
/* 12-25 대표 확정: 두 칸, 채운 표시, 통과한 값은 한 톤 낮게. 밑 글은 'GO 조건'이 아니라 왜 GO를 안 주는지(ui/why.js). 값이나 글이 길면 한 줄을 다 씀 */
const SVG = { nog: '<circle cx="12" cy="12" r="10.5" fill="var(--c)"/><path d="M8.3 8.3l7.4 7.4M15.7 8.3l-7.4 7.4" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>', cau: '<path d="M10.4 3.2a1.9 1.9 0 0 1 3.2 0l8.6 15a1.9 1.9 0 0 1-1.6 2.8H3.4a1.9 1.9 0 0 1-1.6-2.8z" fill="var(--c)"/><path d="M12 8.8v5" stroke="#1b1b1b" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="17.2" r="1.35" fill="#1b1b1b"/>', go: '<circle cx="12" cy="12" r="10.5" fill="var(--c)"/><path d="M7.4 12.4l3.1 3.1 6.1-6.6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' };
const em = t => [...String(t)].reduce((n, c) => n + (/[가-힣]/.test(c) ? .9 : c === ' ' ? .28 : .56), 0);
const itemLi = (r, off) => { const c = COL[r.lv]; return `<li class="${off === true ? 'go' : c}${em(r.val) > 8.6 || em(r.why) > 14.6 ? ' wide' : ''}"><div class="l">${off === true ? '' : `<svg class="st" viewBox="0 0 24 24" role="img" aria-label="${c === 'go' ? 'GO' : c === 'cau' ? '주의' : 'NO-GO'}">${SVG[c]}</svg>`}<span class="k">${esc(r.label)}</span></div><b class="num">${esc(r.val)}</b>${r.why ? `<small class="num">${esc(r.why)}</small>` : ''}</li>`; };
/* 이번 판정에 쓰지 않은 항목(접어 둠): 통과 개수에는 안 넣음 */
export function restHtml({ W, a, p, data, h, rows }) {
  if (a.id === 'indoor' || !rows.length) return ''; const U = unusedOf(rows, W?.whyKind?.(p, a) || a.id, data.v || {}, h.i), one = ([k, v, t]) => `<div><dt>${k}</dt><dd class="num">${v}</dd><p>${t}</p></div>`;
  return `<dl class="vrest">${U.list.map(one).join('')}${U.sea ? '<div class="w"><dt><span>파도</span>, <span>해류</span>, <span>수온</span></dt><p>바다에서 하는 활동이 아닙니다</p></div>' : ''}</dl>`;
}
/* 12-27 대표 '나안': 색 칸 안에 그림. st: ok 초록(걸리는 것 없음) · w 노랑(확인할 것) · 없으면 회색(그냥 정보). sub 는 값 밑 작은 글 */
const noteLi = (icon, k, v, st = '', sub = '') => `<li class="nt${st === 1 ? ' w' : st ? ' ' + st : ''}${[v, sub].some((x, i) => x.replace(/<[^>]*>/g, '').length > [10, 14][i]) ? ' wide' : ''}"><div class="hd"><span class="tl"><i class="ph ph-${icon}" aria-hidden="true"></i></span><span class="k">${k}</span></div><b class="num">${v}</b>${sub ? `<small>${sub}</small>` : ''}</li>`;

/* 오늘 문 닫는 시각이 지났는지(12-26 뮤즈 6차: '오늘은 GO'와 '오늘 운영 종료'가 같이 나오던 것 → 내일 판정부터) */
/* 12-26: 밤에 여는 실내(카니발 매직 17:00~23:30)는 낮 예보 칸이 다 지나도 아직 갈 수 있음 */
export const openYet = (prac, key, offset, pracDay, now = Date.now()) => { try { const L = local(now, offset); if (key10(key) !== `${L.y}-${p2(L.m)}-${p2(L.d)}`) return false; let o = hoursToday(prac, key, pracDay); if (!o) { const m = /^(?:매일\s*)?(\d{1,2}:\d\d)\s*[–~\-]\s*(\d{1,2}:\d\d)/.exec(String(prac?.h || '').trim()); if (!m) return false; o = { a: mins(m[1]), b: mins(m[2]) }; if (o.b <= o.a) o.b += 1440; } return !o.all && o.b - 60 > L.h * 60 + new Date(now + offset * 1000).getUTCMinutes(); } catch { return false; } };
/* 최적 시간은 문 여는 시간 안으로(12-27 피클 8차: 17시에 닫는데 '9시부터 18시까지') */
export function clipOpen(best, o, off) { if (!best || !o || o.all) return best;
  if (o.s) { const L = o.s.map(([a, b]) => clipOpen(best, { a, b, k: 1 }, off)).filter(x => x); return L.sort((x, y) => (y.to - y.from) - (x.to - x.from))[0] || best; }   // 점심에 닫는 곳: 더 긴 쪽
  const d0 = best.from - ((((best.from + off * 1000) % 864e5) + 864e5) % 864e5), from = Math.max(best.from, d0 + o.a * 6e4), to = Math.min(best.to, d0 + o.b * 6e4); return (from === best.from && to === best.to) || to - from < 18e5 ? (o.k && to - from < 18e5 ? null : best) : { ...best, at: best.at ?? best.from, from, to, count: Math.max(1, Math.round((to - from) / 36e5)) }; }
export const nightPlace = (prac, key, pracDay) => { try { const o = hoursToday(prac, key, pracDay); return !!o && !o.all && o.a >= 900; } catch { return false; } };   // 12-27: 야시장·밤 공연처럼 오후 3시 뒤에 여는 바깥 장소도 문 닫기 전까지는 오늘 판정
export const doneToday = (prac, key, offset, pracDay, now = Date.now()) => { try { const L = local(now, offset); if (key10(key) !== `${L.y}-${p2(L.m)}-${p2(L.d)}`) return false; const o = hoursToday(prac, key, pracDay); return !!(o && !o.all && o.b > o.a && L.h * 60 + new Date(now + offset * 1000).getUTCMinutes() >= o.b); } catch { return false; } };

/* 확인할 것(판정은 안 바뀜): 운영 시간 · 남은 시간 · 공휴일 · 시즌 · 옷차림 */
export function notesOf({ a, p, data, day, h, di, H, cc, pracDay, ssn, now = Date.now() }) {
  const out = [], key = day.label.key, L = local(now, data.offset), isToday = key10(key) === `${L.y}-${p2(L.m)}-${p2(L.d)}`, o = hoursToday(p.prac, key, pracDay), hol = holOf(H, key), facts = {};
  if (o?.all) out.push(noteLi('clock', '운영 시간', '항상 열림', 'ok'));
  else if (o) {
    out.push(noteLi('clock', '운영 시간', o.t)); const nowM = L.h * 60 + new Date(now + data.offset * 1000).getUTCMinutes();
    if (isToday) { const left = o.b - nowM; if (nowM < o.a) out.push(noteLi('hourglass', '문 여는 시각까지', span(o.a - nowM))); else if (left <= 0) { facts.closed = 1; out.push(noteLi('hourglass', '오늘 운영', '종료', 1)); } else { if (left <= 150) facts.left = left; out.push(noteLi('hourglass', '문 닫기까지', `<span>${span(left)}</span> <span>남음</span>`, left <= 150 ? 1 : 'ok')); } }
  }
  if (hol) { facts.hol = `${cname(cc)}`; out.push(noteLi('calendar-star', isToday ? '오늘은 공휴일' : '공휴일', `<span>${esc(hol.name || cname(cc))}</span>`, 1, hol.name ? `<span>${esc(cname(cc))}</span>` : '')); }
  else if (cc && H && Object.keys(H).length) {
    const k0 = key10(key), nx = Object.keys(H).filter(k => k > k0).sort()[0], near = nx && Date.parse(nx) - Date.parse(k0) < 45 * 864e5 ? holOf(H, nx) : null;   // 45일 안의 다음 공휴일(12-24 대표: '아닙니다' 말고 '공휴일 아님')
    out.push(noteLi('calendar-blank', '공휴일', '공휴일 아님', 'ok', near?.name ? `<span>다음은</span> ${new Intl.DateTimeFormat(window.__lang || 'ko', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(nx))} <span>${esc(near.name)}</span>` : ''));
  }
  if (ssn) out.push(noteLi('leaf', '시즌', '시즌 밖', 1, ssn));
  const w = wearOf(a, data, h.i); if (w) out.push(noteLi('t-shirt', '옷차림', w));
  /* 내 취향(12-24): 판정은 그대로 두고, 싫음으로 고른 것에 걸리면 알려 드림 */
  const inn = a.id === 'indoor', tn = noteFor(loadT(), { feel: inn ? null : data.v?.feels?.[h.i] ?? data.v?.temp?.[h.i], rain: inn ? 0 : data.v?.rain?.[h.i] || 0, act: a.id, free: String(p.prac?.fee || '').startsWith('무료') });
  if (tn) out.push(noteLi('heart', '내 취향', `<span>${tn}</span>`));
  return { html: out.join(''), facts };
}

/* 왜 GO인가요 */
export function whyHtml({ rows, notes, lv, when, seg = '', folds = '', note = '', off = '', rest = '', split = '' }) {
  const S = [...rows].sort((x, y) => y.lv - x.lv), ok = rows.filter(r => r.lv < 2).length, W = goWord(lv), bad = rows.length - ok;
  return `<section class="a7s vwhy" id="why" data-jump="why"><div class="vh"><h2>${off ? '날씨' : '판정 이유'}</h2>${seg}</div>
    <p class="vs"><span>${when}</span> · <span>${off ? '날씨만 본 내용입니다' : bad ? `${rows.length}가지 가운데 ${ok}가지를 통과했습니다` : `${rows.length}가지를 모두 통과했습니다`}</span></p>${note}
    <ul class="vit">${S.map(r => itemLi(r, !!off)).join('')}</ul>${split}${rest ? `<div class="folds vrf">${rest}</div>` : ''}${notes ? `<h3 class="vh3">가기 전에 확인하십시오</h3><ul class="vit nts">${notes}</ul>` : ''}${folds}</section>`;
}

/* 여는 시간 안의 시각인지(12-26 뮤즈 7차: 17시에 여는 야시장에 '9시부터 13시까지 GO'가 나오던 것) */
export const inOpen = (o, h) => !o || o.all || (o.s ? o.s.some(([a, b]) => inOpen({ a, b }, h)) : (h * 60 >= o.a - 30 && h * 60 + 30 < o.b) || (h * 60 + 1440 + 30 < o.b));

/* 몇 시에 갈까요 */
export function runOf(a, data, day, pin = 0, now = Date.now(), op = null) {   // 남은 시간 중 추천 시각이 든 GO 구간, 없으면 가장 긴 구간(12-26 뮤즈 4차: 일몰 장소에 '5시부터 8시까지'가 나오던 것)
  let b = null, c = null, k = null; const z = pin || day.best?.ms; for (const x of day.hours) { const go = showLv(a, data, x.level) < 2 && x.ms + 3600e3 > now && (!op || inOpen(op, local(x.ms, data.offset).h)); if (go) { if (c && x.ms - c.to < 1000) { c.to = x.ms + 3600e3; } else c = { from: x.ms, to: x.ms + 3600e3 }; if (x.ms === z) k = c; if (!b || c.to - c.from > b.to - b.from) b = c; } else c = null; } return k || b;
}
export function hoursHtml({ a, data, day, hi, h, lock, word, extra = '', pin = 0, op = null }) {
  const n = day.hours.length, st = n > 14 ? 3 : n > 9 ? 2 : 1, r = lock ? null : runOf(a, data, day, pin, Date.now(), op), inN = op && !op.all ? day.hours.filter(x => inOpen(op, local(x.ms, data.offset).h)).length : 99, none = inN < 3 && op.b - op.a > (inN + 1) * 60,   /* 밤에 여는 곳: 막대가 닿는 시간이 거의 없으면 여는 시간만 */ H = ms => local(ms, data.offset).h, all = r && r.to - r.from >= day.hours.filter(x => x.ms + 3600e3 > Date.now()).length * 3600e3;
  return `<section class="a7s vhour" id="hourly" data-jump="hourly"><div class="vh"><h2>시간별 판정</h2></div>${lock ? '' : `<p class="vs">${a.id === 'indoor' ? '<span>실내라 날씨와 상관없이 갈 수 있습니다</span>' : none ? `<span>운영 시간</span> <b class="num" data-noi18n>${op.t}</b>` : r ? `<b class="num">${H(r.from)}시부터 ${H(r.to) || 24}시까지</b> <span>${all ? '모두 GO입니다' : 'GO입니다'}</span>` : day.best?.sun && day.best.to <= Date.now() ? `<span>${day.best.sun === 'rise' ? '오늘 해는 이미 떴습니다' : '오늘 해는 이미 졌습니다'}</span>` : `<span>${op && !op.all ? '운영 시간에는 GO인 시간이 없습니다' : '이날은 GO인 시간이 없습니다'}</span>`}</p>
    <div class="vhr" style="--n:${n}">${day.hours.map((x, k) => { const l = showLv(a, data, x.level), t = H(x.ms); return `<button type="button" class="${COL[l]}${k === hi ? ' on' : ''}${x.ms + 3600e3 < Date.now() || !inOpen(op, t) ? ' past' : ''}" data-hr="${k}" aria-pressed="${k === hi}" aria-label="${t}시 ${inOpen(op, t) ? goWord(l) : '운영 시간 아님'}"><i></i><small class="num">${k % st === 0 ? t : ''}</small></button>`; }).join('')}</div>
    <p class="vpk num"><b>${H(h.ms)}시</b> <b class="vw ${COL[showLv(a, data, h.level)]}">${goWord(showLv(a, data, h.level))}</b> <span>막대를 누르면 그 시간의 판정으로 바뀝니다</span></p>`}${extra}</section>`;
}

/* 다른 날은 어떤가요 */
const same0 = days => { const d = new Date(), L = days[0].label; return L.d === d.getDate() && L.m === d.getMonth() + 1; };
const dayWd = (days, k, night) => (!same0(days) ? '' : k === 0 ? (night ? '오늘 밤' : '오늘') : k === 1 ? (night ? '내일 밤' : '내일') : '');
export function daysHtml({ a, data, days, di, night, lock, closed, H, over, extra = '', half }) {
  return `<section class="a7s vday" id="dates" data-jump="dates"><div class="vh"><h2>열리는 날</h2></div>
    <div class="vds">${days.slice(0, 10).map((d, k) => { const c = closed?.(d.label.key), l = showLv(a, data, d.best.level), hol = holOf(H, d.label.key), red = hol || d.label.wd === '일'; return `<button type="button" data-day="${k}" class="${k === di ? 'on' : ''}" aria-pressed="${k === di}"><small class="${red ? 'red' : ''}"><span>${dayWd(days, k, night) || `<span class="num">${window.__md?.(d.label.m, d.label.d) || `${d.label.m}/${d.label.d}`}</span>`}</span> <span>${d.label.wd}</span></small>${lock ? '<b class="vw off">-</b>' : c ? `<b class="vw off">${esc(c)}</b>` : `<b class="vw ${COL[l]}${l < 2 && half?.(d) ? ' nr' : ''}">${goWord(l)}</b>`}${hol ? '<em>공휴일</em>' : ''}${over && !k ? '<em class="ovr">시간 지남</em>' : ''}</button>`; }).join('')}</div>
    <p class="vky"><span><b>GO</b> 가도 좋은 날씨</span><span><b>주의</b> 조심해서 갈 날씨</span><span><b>NO-GO</b> 미루는 편이 나은 날씨</span></p>${extra}</section>`;
}

/* ---------- 큰 사진 위 판정 ---------- */
const BAD = { ws: '바람이 셉니다', g: '돌풍이 강합니다', mm: '비가 옵니다', pp: '비가 올 수 있습니다', wave: '파도가 높습니다', sst: '물이 차갑습니다', vis: '시야가 흐립니다', cl: '낮은 구름이 많습니다', c: '구름이 많습니다', r72: '며칠 사이 비가 온 양이 맞지 않습니다', r48: '이틀 사이 비가 많이 왔습니다', r24: '하루 사이 비가 많이 왔습니다', sn24: '눈이 많이 왔습니다', storm: '천둥과 번개가 예보됐습니다' };
const byLabel = [[/천둥/, 'storm'], [/돌풍/, 'g'], [/바람|풍/, 'ws'], [/강수|비|이슬비/, 'mm'], [/파고|파도/, 'wave'], [/시야|시정/, 'vis'], [/수온/, 'sst'], [/낮은 구름/, 'cl'], [/구름|운량/, 'c']];
function issue(r) {
  const k = r.k && BAD[r.k] ? r.k : r.k === 'at' || r.k === 't' ? r.k : (byLabel.find(([x]) => x.test(r.label)) || [])[1];
  if (/^(at|t)$/.test(k) || /체감|기온/.test(r.label)) return r.a != null ? (r.v < r.a ? '많이 춥습니다' : '많이 덥습니다') : r.v > 20 ? '많이 덥습니다' : '많이 춥습니다';
  if (r.c === 'ice' || /결빙|얼/.test(r.label)) return '길이 얼 수 있습니다'; if (/달/.test(r.label)) return '달빛이 밝습니다';
  if (k === 'wave' && r.a != null && r.v < r.a) return '파도가 낮습니다';
  return BAD[k] || '';
}
const LNG = () => window.__lang || 'ko', dfmt = L => new Intl.DateTimeFormat(LNG(), { month: 'short', day: 'numeric', weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(L.y, L.m - 1, L.d)));
export function dayAt(days, k, night, hr = null) {   // '오늘은' · '내일 15시에는' · '12월 26일 토요일은'(다른 언어는 그 언어 날짜)
  const d = days[k].label, near = k <= 1 && same0(days) ? (k ? (night ? '내일 밤' : '내일') : night ? '오늘 밤' : '오늘') : ''; if (near) return hr == null ? `${near}은` : `${near} ${hr}시에는`;
  return LNG() === 'ko' ? `${d.m}월 ${d.d}일 ${d.wd}요일${hr == null ? '은' : ` ${hr}시에는`}` : `${dfmt(d)}${hr == null ? '' : ` ${p2(hr)}:00`}`;
}
export const dayName2 = (days, k, night, L) => { const D = night && L?.h < 12 && L.m ? L : days[k].label; return dayWd(days, k, night) || (LNG() === 'ko' ? `${D.m}월 ${D.d}일` : dfmt(D)); };   // L: 밤 활동에서 자정이 지난 시각이면 그 시각의 날짜(12-26, 아래 막대와 같게)
export function sayOf({ rows, lv, a, data, h, facts = {}, off, lockMsg, next, indoor, picked, best, tell, ssn }) {   // 쉬운 말 두 문장
  const v = data.v || {}, t = v.feels?.[h.i] ?? v.temp?.[h.i], two = [];
  if (lockMsg) return [lockMsg]; const nx = next ? `다음 GO는 ${next}입니다.` : '';
  if (off) return [`${off}.`, nx].filter(Boolean);
  if (facts.closed && lv < 3) return ['오늘 운영은 이미 끝났습니다.', nx].filter(Boolean);
  if (tell?.lead && !indoor) {   // 12-25 대표 확정: 첫 문장은 어떤 곳인지, 둘째 문장은 그날 날씨와 대비할 것(ui/say.js, 목록과 같은 해설)
    const L = [tell.lead, tell.say]; if (facts.left) L.push(`문 닫기까지 ${span(facts.left)} 남아 서둘러야 합니다.`); else if (lv === 3 && !ssn) L.push(nx || '예보가 나온 날 중에는 다음 GO가 없습니다.'); return L.filter(Boolean);
  }
  if (indoor) two.push('실내라 날씨와 상관없이 갈 수 있습니다.');
  else if (lv < 2) {
    const wet = (v.pop?.[h.i] || 0) >= 30 || (v.rain?.[h.i] || 0) > 0, calm = (v.wind?.[h.i] ?? 9) < 4.5, saw = v.pop?.[h.i] != null || v.rain?.[h.i] != null;
    two.push(`<span>가도 좋습니다.</span>${saw && !wet && calm ? ' <span>비가 없고 바람도 약합니다.</span>' : saw && !wet ? ' <span>비 걱정이 없습니다.</span>' : calm ? ' <span>바람이 약합니다.</span>' : ''}`);
  } else { const L = rows.filter(r => r.lv >= 2).sort((x, y) => y.lv - x.lv).map(issue).filter(Boolean), one = L[0] || (lv === 3 ? '날씨가 기준을 넘습니다' : '걸리는 조건이 있습니다'); two.push(`<span>${lv === 3 ? '미루는 편이 좋습니다.' : '조심해서 가십시오.'}</span> <span>${one}.</span>`); }
  if (facts.left) two.push(`문 닫기까지 ${span(facts.left)} 남아 서둘러야 합니다.`);
  else if (lv === 3) ssn || two.push(nx || '예보가 나온 날 중에는 다음 GO가 없습니다.');
  else if (facts.hol) two.push(`${facts.hol} 공휴일이라 붐비거나 문을 닫을 수 있습니다.`);
  else if (!DRY.has(a.id) && t != null && t <= 5) two.push(`체감 ${Math.round(t)}°C라 두꺼운 겉옷을 챙기십시오.`);
  else if (!DRY.has(a.id) && t != null && t >= 30) two.push(`체감 ${Math.round(t)}°C라 물을 넉넉히 챙기십시오.`);
  else if (!indoor && lv < 3 && best && !picked) { const H = ms => local(ms, data.offset).h, x = H(best.from), y = H(best.to) || 24; if (y !== x) two.push(`${x}시부터 ${y}시까지가 가장 좋습니다.`); }
  return two;
}
/* 축제 날짜 한 줄(12-25 묶음 4): 몇 년 날짜인지 적음 */
export const festLine = (f, mon) => { if (!f) return ''; const d = ([m, x]) => `${m}월 ${x}일`; if (!f.from) return mon ? `<p class="vfd">축제는 보통 ${mon}에 열리고 날짜는 해마다 다릅니다</p>` : ''; const t = f.to && String(f.to) !== String(f.from) ? `${d(f.from)}부터 ${f.to[0] === f.from[0] ? `${f.to[1]}일` : d(f.to)}까지` : d(f.from); return `<p class="vfd">${f.y ? `${f.y}년 축제 날짜는 ${t}입니다` : `축제는 해마다 ${t}입니다`}</p>`; };
/* 날짜표에 없는 축제는 행사 기간 표시(e0301-0319)에서 가져옴(12-26 피클 6차: 파야스에 기간 줄이 없던 것) */
export const festCx = (cx, s = '') => { if (/음력/.test(s)) return null; const T = new Date().toISOString().slice(0, 10).replace(/-/g, ''), Y = (cx || []).map(x => /^e(20\d\d)(\d\d)(\d\d)-(20\d{6})$/.exec(x)).filter(x => x && x[4] >= T).sort((p, q) => (p[4] < q[4] ? -1 : 1))[0]; if (Y) return { y: Y[1], from: [+Y[2], +Y[3]], to: [+Y[4].slice(4, 6), +Y[4].slice(6)] };   // 12-29 해가 적힌 행사(새해 불꽃 등)는 그 날짜로. 못 읽어서 '날짜는 해마다 다릅니다'로 나오던 것
  const m = /^e(\d\d)(\d\d)-(\d\d)(\d\d)$/.exec((cx || []).find(x => /^e\d{4}-/.test(x)) || ''); return m ? { y: /(20\d\d)년/.exec(s)?.[1] || '', from: [+m[1], +m[2]], to: [+m[3], +m[4]] } : null; };
/* 태그(12-25 묶음 5): 제목 밑 한 줄, 누르면 그 태그가 붙은 곳이 다 나옴 */
export const tagLine = tg => (tg?.length ? `<p class="vtag">${tg.map(t => `<a href="#/find/q%3D${encodeURIComponent(encodeURIComponent(t))}">${esc(t)}</a>`).join('')}</p>` : '');
/* m: 사진, w: 판정 낱말, c: 색, s: 문장 배열 */
// 12-29 다른 언어인데 이름이 아직 한국어면 사전에서 한 번 더(주소로 바로 열거나 새로고침하면 이름 사전이 늦게 와서 큰 제목만 한국어로 남던 것. 더 늦게 오면 i18n.js again 이 바꿈)
const nmL = n => { if (LNG() === 'ko' || !/[가-힣]/.test(n || '')) return n; const v = window.__tr?.(n, false); return v && !/[가-힣]/.test(v) ? v : n; };
export function heroHtml({ m, name, sub, at, w, c, s, ask = '', acts = '', chips = '', hol = '', side = '', half = 0 }) {   // side: 판정 바로 옆 '시즌은 3~5월입니다' · '휴무일 수 있음'(12-25 점검 27·28번)
  const ph = m?.photos || [], n = ph.length, long = w.length > 5 ? ' s3' : w.length > 3 ? ' s2' : '';
  return `<section class="vhero${n ? '' : ' nop'}" id="verdict" data-jump="verdict" ${n ? 'data-pm' : ''}>${n ? `<div class="slides" data-slides>${ph.map((x, i) => `<button type="button" class="slide" data-pi="${i}" aria-label="${esc(cap(x) || '사진')} 크게 보기"><img src="${esc(i ? x.url : big(x.url))}" data-o="${esc(x.url)}" onerror="if(this.src!==this.dataset.o)this.src=this.dataset.o" alt="${esc(cap(x))}" draggable="false"${i ? ' loading="lazy"' : ` fetchpriority="high" onload="if(innerWidth>1099&&this.naturalWidth<820)this.closest('.vhero').classList.add('sm')"`}${x.focus ? ` style="object-position:${esc(x.focus)}"` : ''}></button>`).join('')}</div>` : ''}
    ${n > 1 ? `<span class="cnt-pill num" data-cnt aria-label="사진 순서">1/${n}</span>` : ''}
    <div class="vt d-title"><h2 data-noi18n data-nm="${esc(name)}">${esc(nmL(name))}</h2><p class="vat"><span>${esc(hol && LNG() !== 'ko' ? at.replace(/^((오늘|내일)( 밤)?)은$/, '$1') : at)}</span>${hol ? ` <em>${esc(hol)}</em>` : ''}</p><div class="vgr"><p class="vgo ${c}${long}${half ? ' nr' : ''}"${w === 'GO' || w === 'NO-GO' ? ' data-noi18n' : ''}><span>${esc(w)}</span></p>${side ? `<b class="vsd">${side}</b>` : ''}</div><div class="vsay">${s.map(x => `<p>${x}</p>`).join('')}</div></div>
    ${n > 1 ? `<div class="vth">${ph.slice(1, 4).map((x, i) => `<button type="button" data-pi="${i + 1}" aria-label="${esc(cap(x) || '사진')} 크게 보기"><img src="${esc(x.url)}" alt="" loading="lazy" draggable="false">${i === 2 && n > 4 ? `<b class="num">+${n - 4}</b>` : ''}</button>`).join('')}</div>` : ''}
    ${n ? `<span class="ph-cr" data-credit>${creditIn(ph[0])}</span>` : ''}</section>
    <div class="vmeta"><p>${sub}</p>${acts}</div>${chips}${ask}`;
}
export const pcOverlay = ({ at, w, c, s }) => `<div class="vov"><p class="vat"><span>${esc(at)}</span></p><p class="vgo ${c}${w.length > 5 ? ' s3' : w.length > 3 ? ' s2' : ''}"${w === 'GO' || w === 'NO-GO' ? ' data-noi18n' : ''}><span>${esc(w)}</span></p><div class="vsay">${s.map(x => `<p>${x}</p>`).join('')}</div></div>`;
/* 아랫단계 GO: 걸리기 직전인 항목이 있으면 말해 줌. 추위·더위는 하루 사이 잘 안 바뀌어 뺌 */
const SHK = { pp: '비', mm: '비', ws: '바람', g: '돌풍', cl: '구름', c: '구름', wave: '파도', vis: '시야' };
export function shaky({ rows, lv, days, di, lvOf }) {
  const r = rows.filter(r => r.lv === 1).map(r => SHK[r.k] || (r.k && !/^(at|t|sst)$/.test(r.k) ? SHK[(byLabel.find(([x]) => x.test(r.label)) || [])[1]] : '')).filter(Boolean);
  return r.length ? `<span>${r[0]} 때문에 바뀔 수 있음</span>` : '';   // 12-28 대표 '배경사진에 글이 엄청 많잖아': 한 줄만. 시즌 글이 들어가는 곳은 짧은 밑줄만
}
export const colOf = lv => COL[lv] || 'off';
export const nextGo = (a, data, days, di, closed) => { const k = days.findIndex((d, j) => j > di && showLv(a, data, d.best.level) < 2 && !closed?.(d.label.key)); if (k < 0) return ''; const d = days[k].label; return k === 1 && same0(days) ? '내일' : LNG() === 'ko' ? `${d.d}일 ${d.wd}요일` : dfmt(d); };

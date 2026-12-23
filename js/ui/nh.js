/* 새 화면(2026-12-23 대표 확정): 첫 화면(#/) · 찾기(#/find) · 체험(#/acts, #/act/<종목>) · 여행지(#/go/<도시 또는 지역>) · 비교(#/vs/<a>/<b>) · 소식지(#/paper)
   - 자료·판정은 그대로 씀(world_judge.js 의 judgePlace). 여기는 그리기만.
   - 장소 화면·지도·내 여행은 예전 화면으로 이어짐.
   - 자료: data/nh/win.json(첫 화면 창문·여행지 30곳), data/nh/idx.json(4만 곳 찾기 목록, tools/nh_index.py), data/nh/ph/(대표 사진) */
import { judgePlace, forecast, trip, setTrip } from './world_judge.js?v=20261223114752';
import { dayWx, extDays } from '../engine/wx.js?v=20261223114752';
import { zoneClimRec } from '../engine/wpack.js?v=20261223114752';
import { trips } from './trips.js?v=20261223114752';
import { thumb as thumb0 } from './map.js?v=20261223114752';

const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = n => `<i class="ph ph-${n}" aria-hidden="true"></i>`;
const J = (u => { const m = new Map(); return p => { if (!m.has(p)) m.set(p, fetch(p).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(e => { m.delete(p); throw e; })); return m.get(p); }; })();
const VQ = (import.meta.url.match(/v=(\d+)/) || [])[1] || '';
const WIN = () => J(`/data/nh/win.json?v=${VQ}`), IDX = () => J(`/data/nh/idx.json?v=${VQ}`), ACTS = () => J('/data/world/index/acts.json'), ZONES = () => J('/data/world/index/zones.json'), CTRY = () => J('/data/world/countries.json');
const thumb = (u, w) => { try { return thumb0(u, w) || u; } catch { return u; } };
const wide = () => innerWidth >= 900, calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = t => new Promise(r => setTimeout(r, t));
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* */ } } };

/* ---------- 날짜 ---------- */
const p2 = n => String(n).padStart(2, '0'), ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const D0 = () => ymd(new Date()), addD = (s, n) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + n); return ymd(d); };
const ahead = s => Math.round((new Date(s + 'T12:00') - new Date(D0() + 'T12:00')) / 864e5);
const WK = '일월화수목금토', wd = s => WK[new Date(s + 'T12:00').getDay()];
let MO = 0;   // 달로 보기(1~12), 0 이면 날짜로 보기
const T = () => trip(), D = () => (MO ? moDate(MO) : T().from);
const moDate = m => { const n = new Date(); let y = n.getFullYear(); if (m < n.getMonth() + 1 || (m === n.getMonth() + 1 && n.getDate() > 1)) y++; let s = `${y}-${p2(m)}-15`; if (ahead(s) < 16) s = `${y}-${p2(m)}-28`; return s; };
const range = () => { if (MO) return [D()]; const t = T(), o = []; for (let d = t.from; d <= t.to && o.length < 7; d = addD(d, 1)) o.push(d); return o; };
const dTxt = s => `${+s.slice(5, 7)}월 ${+s.slice(8)}일`;
const WL = () => { if (MO) return `${MO}월`; const t = T(); return t.to !== t.from ? (t.from.slice(0, 7) === t.to.slice(0, 7) ? `${+t.from.slice(5, 7)}월 ${+t.from.slice(8)}~${+t.to.slice(8)}일` : `${dTxt(t.from)}부터 ${dTxt(t.to)}까지`) : `${dTxt(t.from)} ${wd(t.from)}요일`; };
const WS = () => { if (MO) return `${MO}월`; const t = T(); return t.to !== t.from ? `${+t.from.slice(5, 7)}/${+t.from.slice(8)}~${+t.to.slice(5, 7)}/${+t.to.slice(8)}` : { 0: '오늘', 1: '내일' }[ahead(t.from)] || `${dTxt(t.from)} ${wd(t.from)}`; };
const DL = () => (MO ? `${MO}월` : { 0: '오늘', 1: '내일' }[ahead(T().from)] || `${dTxt(T().from)} ${wd(T().from)}요일`);
const DLJ = () => { const s = DL(); return s + (/월$|일$|늘$/.test(s) ? '은' : '은'); };

/* ---------- 판정 ---------- */
const VB = { surf: '타기', scuba: '들어가기', snorkel: '들어가기', freedive: '들어가기', balloon: '날기', paraglide: '날기', hike: '걷기', climb: '오르기', paddle: '타기' };
const SA = { surf: '서핑', coast: '파도', scuba: '다이빙', snorkel: '스노클링', freedive: '프리다이빙', balloon: '열기구', paraglide: '패러글라이딩', hike: '하이킹', climb: '암벽', stars: '별 보기', aurora: '오로라', paddle: '카약', whale: '고래', view: '전망', zip: '케이블카', castle: '고갯길', land_etc: '' };
const _v = new Map();
const mapV = r => (r.season ? { o: 'off', t: r.text } : r.kind === 'indoor' ? { o: 'in', t: '실내라 날씨와 상관없습니다' } : r.nodata || !r.level ? { o: 'na', t: '이 날짜 예보를 준비하고 있습니다' } : { g: { 적기: 1, 가능: 1, 주의: 0, 불가: -1 }[r.level], l: r.level === '적기' ? 3 : 2, t: r.text, w: r.why || '', f: r.facts || '', clim: r.clim });
export async function PV(p, d = D()) {
  const k = `${p.id}|${d}`; if (!_v.has(k)) _v.set(k, (p.lat == null ? Promise.resolve({ o: 'na', t: '정확한 위치를 확인하고 있습니다' }) : judgePlace({ ...p }, d, p.zid).then(mapV)).catch(() => ({ o: 'na', t: '날씨를 불러오지 못했습니다' })));
  const v = await _v.get(k); if (v.o === 'na') _v.delete(k); return v;
}
// 여러 날을 골랐으면: 되는 날이 하나라도 있으면 그날을 앞세우고 '3일 가운데 2일' 로 알림
export async function PR(p) {
  const ds = range(); if (ds.length < 2) return PV(p);
  const L = await Promise.all(ds.map(d => PV(p, d))), J1 = L.filter(v => !v.o); if (!J1.length) return L[0];
  const g = J1.filter(v => v.g === 1).length, b = J1.slice().sort((x, y) => y.g - x.g)[0];
  return { ...b, days: [g, ds.length] };
}
const num = (s, re) => { const m = (s || '').match(re); return m && m[1]; };
const RS = (p, v) => {   // [짧게, 한 문장]
  if (v.o) return [{ in: '실내', off: '시즌 밖', na: '예보 전' }[v.o], v.t];
  if (v.days) { const s = RS(p, { ...v, days: null })[0]; return [`${v.days[1]}일 가운데 ${v.days[0]}일`, v.days[0] ? `${v.days[1]}일 가운데 ${v.days[0]}일이 좋습니다` : `${s}, ${v.days[1]}일 모두 어렵습니다`]; }
  if (v.clim) { const n = num(v.f, /(\d+)%/); return [`갈 만한 날 ${n}%`, `지난 5년, 이맘때 갈 만했던 날이 ${n}%입니다`]; }
  const w = v.w + ' · ' + v.f, a = p.a, q = v.w.match(/(\d+)~(\d+)시/), r = v.w.match(/(\d+)시 (전|이후) 추천/), sea = num(w, /(?:파고|너울) ([\d.]+)m/), cl = num(w, /구름 (\d+)%/), wi = num(w, /바람 시속 (\d+)km/), gu = num(w, /돌풍 시속 (\d+)km/), ra = num(v.f, /비 (\d+)%/), vb = VB[a] || '보기';
  if (v.g === 1) {
    if (q) return [`${+q[1]}시부터 ${+q[2]}시까지`, `${+q[1]}시부터 ${+q[2]}시까지 ${vb} 좋습니다`];
    if (r) return r[2] === '전' ? [`${r[1]}시 전까지`, `${r[1]}시 전까지 ${vb} 좋습니다`] : [`${r[1]}시 이후`, `${r[1]}시 이후에 ${vb} 좋습니다`];
    if (sea) return [`파도 ${sea}m`, `파도가 ${sea}m라 ${vb} 좋습니다`];
    if (wi && +wi < 20) return [`바람 시속 ${wi}km`, `바람이 시속 ${wi}km로 잔잔합니다`];
    return [ra ? `비 ${ra}%` : '날씨 무난', '날씨가 받쳐 주는 날입니다'];
  }
  if (sea && +sea >= 1) return [`파도 ${sea}m`, `파도가 ${sea}m입니다`];
  if (/aurora|stars/.test(a) && cl && +cl >= 50) return [`구름 ${cl}%`, `구름이 하늘을 ${cl}% 덮습니다`];
  if (wi && +wi >= 25) return [`바람 시속 ${wi}km`, `바람이 시속 ${wi}km로 붑니다`];
  if (gu && +gu >= 20) return [`돌풍 시속 ${gu}km`, `돌풍이 시속 ${gu}km까지 붑니다`];
  if (ra && +ra >= 50) return [`비 ${ra}%`, `비 확률이 ${ra}%입니다`];
  const t = v.t.replace(/[.\s]+$/, ''); return [v.w.split(' · ')[0] || t, /(니다|요)$/.test(t) ? t : `${t}입니다`];
};
const GT = v => (v.o ? `<span class="gt so">${{ in: '실내', off: '시즌 밖', na: '예보 전' }[v.o]}</span>` : v.g === 1 ? '<b class="gt" data-noi18n>GO</b>' : v.g === -1 ? '<b class="gt no" data-noi18n>NO-GO</b>' : '<b class="gt so2 cu">주의</b>');
const gc = v => (v.o ? 'o' : v.g === 1 ? 'g' : v.g === -1 ? 'x' : 'h');
const rk = v => (v.o ? { in: .5, na: -2, off: -3 }[v.o] : v.g * 2 + (v.l === 3 ? .5 : 0));
// 하루 날씨 한 줄(도시용): 예보가 닿으면 비 확률·낮 기온, 아니면 지난 5년 기록
async function dayOf(c, d = D()) {
  if (ahead(d) > 15 || MO) { const m = +d.slice(5, 7), x = c.cl ? c.cl[m - 1] : null; return x == null ? null : { clim: x, tx: c.t?.[m - 1] }; }
  const fc = await forecast(c.lat, c.lon); if (!fc?.raw) return null;
  const w = dayExt(fc.raw, d); if (!w) return null; if (w.ext) return w;
  let pp = 0, any = 0; fc.time.forEach((t, i) => { if (t.startsWith(d) && +t.slice(11, 13) >= 8 && +t.slice(11, 13) <= 20) { any = 1; pp = Math.max(pp, fc.raw.v.pop?.[i] ?? 0); } });
  return any ? { pp: Math.round(pp), ...w } : null;
}
const dKey = d => d.split('-').map(Number).join('-');   // 엔진의 날짜 열쇠는 '2027-1-1' 꼴(0 없음)
const dayExt = (raw, d) => { const k = dKey(d), w = dayWx(raw, k); if (w) return w;
  const L = raw.__ext ||= extDays(raw, new Set(Array.from({ length: 9 }, (_, i) => dKey(new Date(Date.now() + (raw.offset || 0) * 1e3 + i * 864e5).toISOString().slice(0, 10))).filter(q => dayWx(raw, q)))), e = L.find(q => q.label.key === k); return e ? { ...e, ext: 1 } : null; };
const dayTxt = x => (!x ? '예보를 준비하고 있습니다' : x.clim != null ? `갈 만한 날 ${x.clim}%` : x.ext ? `${x.word}, 낮 ${x.tmax}°C` : `비 ${x.pp}%, 낮 ${x.tmax}°C`);
const dayG = x => (!x ? 0 : x.clim != null ? (x.clim >= 70 ? 1 : x.clim >= 45 ? 0 : -1) : x.ext ? (x.rain >= 5 ? -1 : x.rain < 1 && x.tmax >= 8 ? 1 : 0) : x.pp >= 70 ? -1 : x.pp <= 30 && x.tmax >= 8 && x.wind <= 9 ? 1 : 0);

/* ---------- 화면 뼈대 ---------- */
let ROOT = null, RUN = 0;
const css = () => { if (!document.getElementById('nh-css')) { const l = document.createElement('link'); l.id = 'nh-css'; l.rel = 'stylesheet'; l.href = `/css/nh.css?v=${VQ}`; document.head.append(l); return new Promise(r => { l.onload = l.onerror = r; setTimeout(r, 1500); }); } };
const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
export function stop() { RUN++; document.querySelector('.nhfly')?.remove(); document.querySelector('.nhov')?.remove(); document.body.classList.remove('nh-on', 'nh-home', 'nh-cov', 'nh-unc'); try { MAP?.remove(); } catch { /* */ } MAP = null; }
const pageBar = () => `<div class="sr"><button data-nh="search"><small>어디로</small><b>${F.q ? E(F.q) : '어디든'}</b></button><button data-nh="when"><small>언제</small><b>${WS()}</b></button><a class="go" href="#/find" aria-label="찾기">${I('magnifying-glass')}</a></div>`;
const HEAD = (t, l, href) => `<div class="hd"><h2>${t}</h2>${l ? `<a class="lk" href="${href}">${l}</a>` : ''}</div>`;
export async function render(host, r, x, y) {
  stop(); const run = RUN; ROOT = host; document.body.classList.add('nh-on'); document.body.classList.toggle('nh-home', !r);
  host.className = `nh${isDark() ? ' dk' : ''}`; await css(); if (run !== RUN) return;
  const f = { '': HOME, find: FIND, acts: ACTSP, act: ACT, go: GO, vs: VS, paper: PAPER }[r || ''] || HOME;
  try { await f(run, x && decodeURIComponent(x), y && decodeURIComponent(y)); } catch (e) { console.warn('nh', e); if (run === RUN) host.innerHTML = `<div class="sec nar"><h1>화면을 불러오지 못했습니다</h1><p class="sub">인터넷 연결을 확인하고 다시 눌러 주세요</p><button class="bt" data-nh="again">다시 불러오기</button></div>`; }
}
const again = () => dispatchEvent(new Event('nh:again'));

/* ---------- 장소 열기: 예전 자세히 보기 화면으로 ---------- */
let opening = '';
const LOC = id => J(`/data/world/index/loc/${id.slice(1, 3)}.json`).then(m => m[id]);
const warmed = new Set();
/* 미리 받기: 창문이 뜬 뒤 한가할 때, 그리고 손가락이 닿는 순간 */
export async function warm(id) {
  if (warmed.has(id)) return; warmed.add(id);
  try { ZONES(); CTRY(); const L = await LOC(id); if (!L) return; const [cc, zid] = L; J(`/data/world/pt/${cc}/${zid}.json`).catch(() => {}); const k = await import('../engine/wpack.js?v=20261223114752'); k.zoneStory(zid); k.placePrac(zid, id); } catch { warmed.delete(id); }
}
/* 누른 순간 까는 화면: 사진과 이름은 이미 있으니 바로 보여 주고 나머지 줄만 기다림 */
const cover = id => {
  const p = IX.get(id), src = p?.ph || '', o = document.createElement('div'); o.className = `nhopen${isDark() ? ' dk' : ''}`; o.setAttribute('role', 'status'); o.setAttribute('aria-label', '여는 중');
  o.innerHTML = `<span class="im">${src ? `<img src="${E(src)}" alt="">` : ''}</span><div class="bx">${p?.n ? `<b data-noi18n>${E(p.n)}</b>` : '<i class="t"></i>'}<i></i><i class="s"></i><i></i><i class="s"></i></div>`; document.body.append(o); return o;
};
export async function openPlace(id) {
  if (opening === id) return; opening = id; const cv = cover(id), y0 = scrollY;
  const off = () => { cv.classList.add('out'); setTimeout(() => cv.remove(), 160); };
  try {
    const L = await LOC(id); if (!L) throw 0;
    const [cc, zid] = L, [list, zs, cs, m] = await Promise.all([J(`/data/world/pt/${cc}/${zid}.json`), ZONES(), CTRY(), import('./map.js?v=20261223114752')]);
    const p = list.find(q => q.id === id); if (!p) throw 0;
    if (!await m.openWorldDetail(p, cs.find(c => c.code === cc)?.n || '', zs.find(z => z[0] === zid)?.[2] || '', cc, zid)) location.hash = `#/go/${zid}`;
    for (let i = 0; i < 40 && !document.querySelector('#app #d, #app .nh h1'); i++) await wait(25);   // 장소 화면이 그려진 뒤에 걷음
  } catch { scrollTo(0, y0); say('장소를 열지 못했습니다. 다시 눌러 주세요'); } finally { opening = ''; off(); }
}
const say = t => { document.querySelector('.nhts')?.remove(); const o = document.createElement('div'); o.className = 'nhts'; o.setAttribute('role', 'status'); o.textContent = t; document.body.append(o); setTimeout(() => o.remove(), 3000); };

/* ---------- 줄 하나(장소) : 화면에 들어오면 그때 사진과 판정을 받음 ---------- */
const row = (p, o = {}) => `<a class="rw" href="#/w/${p.id}" data-pt="${p.id}"${o.dot ? ' data-dot="1"' : ''}><span class="im">${p.ph ? `<img src="${E(p.ph)}" alt="" loading="lazy" decoding="async">` : ''}</span><span class="tx"><span class="nm"><b>${E(nameOf(p))}</b><span class="vv">${p.v ? GT(p.v) : '<span class="gt so wt"></span>'}</span></span>${p.zn ? `<small><span>${E(p.zn)}</span></small>` : ''}<span class="rs">${p.v ? RS(p, p.v)[1] : ''}</span></span></a>`;
const nameOf = p => { const s = String(p.n || ''); return (window.__lang || 'ko') === 'ko' ? (s.replace(/\s*[(（][^가-힣]*[)）]+\s*$/, '').replace(/^(.*[가-힣][^A-Za-z]*?)\s+[A-Z\u00C0-\u024F][^가-힣]*$/, '$1').trim() || s) : nameEn(s); };
const nameEn = s => { const t = window.__tr?.(s) || s; if (!/[가-힣]/.test(t)) return t; const m = (s.match(/[A-Z\u00C0-\u024F][A-Za-z\u00C0-\u024F0-9'’.,&\- ·]{2,}/g) || []).sort((x, y) => y.length - x.length)[0]; return m ? m.trim().replace(/[·,\-]\s*$/, '').trim() : s; };   // 다른 언어: 사전에 없으면 이름 속 로마자만
const IX = new Map();   // id → p
const lazy = new IntersectionObserver(es => es.forEach(async e => {
  if (!e.isIntersecting) return; const el = e.target; lazy.unobserve(el); const p = IX.get(el.dataset.pt); if (!p) return;
  if (!p.ph && p.ix != null) { try { const L = await J(`/data/nh/ph/${Math.floor(p.ix / 200)}.json?v=${VQ}`), u = L[p.ix % 200]; if (u) { p.ph = thumb(u, 330); el.querySelector('.im').innerHTML = `<img src="${E(p.ph)}" alt="" decoding="async">`; } } catch { /* 사진 없이 */ } }
  const v = await PR(p); p.v = v; if (!el.isConnected) return; el.querySelector('.vv').innerHTML = GT(v); el.querySelector('.rs').textContent = RS(p, v)[1]; el.classList.toggle('n', v.g === -1);
}), { rootMargin: '200px' });
const wire = box => { box.querySelectorAll('.rw[data-pt]').forEach(el => { const im = el.querySelector('img'); if (im) im.onerror = () => im.remove(); lazy.observe(el); }); };
const fromPt = (p, zid, cc, zn) => { const o = { id: p.id, n: p.n, a: p.a, lat: p.lat, lon: p.lon, zid, cc, zn: zn || '', m: p.m || [], wa: p.wa || '', ph: p.ph?.[0]?.u ? thumb(p.ph[0].u, 330) : '' }; IX.set(o.id, o); return o; };
const fromIdx = (X, i) => { const r = X.r[i], z = X.z[r[2]], m = []; for (let k = 0; k < 12; k++) if (r[6] & (1 << k)) m.push(k + 1); const o = IX.get(r[0]) || { id: r[0], n: r[1], a: X.a[r[3]], lat: r[4], lon: r[5], zid: z[0], cc: z[1], zn: z[2], m, wa: r[6] & 4096 ? '실내' : '', ix: i }; o.zn = z[2]; IX.set(o.id, o); return o; };
const fromWin = (W, id) => { const w = W.win[id]; const o = { id, ...w, zn: w.c, ph: w.u ? thumb(w.u, 500) : `/img/nh/${id}-s.jpg`, big: w.u ? thumb(w.u, 1280) : `/img/nh/${id}.jpg` }; IX.set(id, o); return o; };

/* ================= 첫 화면 ================= */
let wa = '', ws = null, WLIST = [];
const WAN = { '': '모두', surf: '서핑', dive: '다이빙', hike: '하이킹', night: '밤하늘', sky: '하늘' };
const WHO = p => `<span>${E(p.c)}</span> <span>${p.id === 'w0bfb7e81' ? '파이프라인' : SA[p.a] || E(p.n)}</span>`;
const WHOT = p => `${p.c} ${p.id === 'w0bfb7e81' ? '파이프라인' : SA[p.a] || p.n}`;
async function windows6(W) {
  const day = Math.floor(new Date(D() + 'T12:00') / 864e5), all = W.wa[wa], L = all.map((_, i) => all[(i + day) % all.length]).map(id => fromWin(W, id));
  const Jd = (await Promise.all(L.map(async p => [p, await PV(p)]))).filter(x => !x[1].o);
  if (wa) return Jd.slice(0, 6);
  const o = [], used = new Set(), put = (g, n) => { for (const x of Jd) if (n && x[1].g === g && !o.includes(x) && !used.has(x[0].k)) { o.push(x); used.add(x[0].k); n--; } };
  put(-1, 2); put(1, 3); put(0, 1); Jd.forEach(x => { if (o.length < 6 && !o.includes(x)) o.push(x); });
  const b = o.filter(x => x[1].g === 1), c = o.filter(x => x[1].g !== 1), r = []; while (b.length || c.length) { if (c.length) r.push(c.shift()); if (b.length) r.push(b.shift()); } return r.slice(0, 6);
}
const HH = (p, v) => `<h1>${WHO(p)}<span class="cm">,</span><br><span>${DLJ()}</span> ${GT(v)}</h1><p>${RS(p, v)[1]}</p><a class="lk" href="#/w/${p.id}">왜 그런지 보기</a>`;
const BZ = (src, small) => `<span class="bz"><span class="gl"><img src="${src}" alt="" draggable="false"><i class="shd"><b data-noi18n>NO-GO${small ? `<small>${small}</small>` : ''}</b></i></span></span>`;
const WI = ([p, v], n) => `<button class="w1 g${v.g} ${n === ws ? 'on' : ''}" data-win="${n}" aria-label="${E(WHOT(p))}, ${v.g === 1 ? 'GO' : v.g === -1 ? 'NO-GO' : '주의'}, ${E(RS(p, v)[1])}">${BZ(p.ph)}<span class="lb"><b>${WHO(p)}</b>${GT(v)}<small>${RS(p, v)[0]}</small></span></button>`;
const WSK = () => Array.from({ length: 6 }, () => `<div class="w1 sk g-1"><span class="bz"><span class="gl"><i class="shd"></i></span></span><span class="lb"><b>&nbsp;</b><small>&nbsp;</small></span></div>`).join('');
const WCH = () => `<div class="wch" role="tablist" aria-label="활동 고르기">${Object.entries(WAN).map(([k, n]) => `<button class="${wa === k ? 'on' : ''}" data-wa="${k}">${n}</button>`).join('')}</div>`;
async function HOME(run) {
  const W = await WIN(); if (run !== RUN) return; ws = null;
  ROOT.innerHTML = `<div class="hb"><span class="hbi"></span><a class="hbt" tabindex="-1" aria-hidden="true"></a><div class="hh"><h1 class="wt1"><span>${DLJ()}</span><br>어디가 좋을까요?</h1><p>&nbsp;</p></div>${pageBar()}</div>
  <div class="cab"><div class="cin"><h2 class="pc">${DL()}의 GO, NO-GO</h2>${WCH()}<div class="wr">${WSK()}</div></div></div>
  <section class="sec">${HEAD('하고 싶은 것', '전체 보기', '#/acts')}<div class="at">${W.tiles.map(t => `<a class="tl" href="#/act/${t[2][0]}" data-tile="${t[0]}"><img src="/img/nh/c-${t[3]}-s.jpg" alt="" loading="lazy"><span><b>${t[1]}</b><small>&nbsp;</small></span></a>`).join('')}</div></section>
  <div id="nh-trip"></div>
  <div class="duo"><section class="sec">${HEAD(`${DL()}, 가기 좋은 곳`, '모두 보기', '#/find')}<div class="rl" id="nh-good">${CSK(3)}</div></section><section class="sec">${HEAD('피할 곳', '갈 수 없는 곳', '#/nogo')}<div class="rl" id="nh-bad">${CSK(2)}</div></section></div>
  <section class="sec" id="nh-mon"></section>
  <section class="sec"><a class="np" href="#/paper"><span class="mh"><b>GONOGO 소식지</b><span>${new Date().getMonth() + 1}월호</span></span><span class="bd"><img src="/img/nh/c-aurora-s.jpg" alt="" loading="lazy"><span><h3>이번 달에만 볼 수 있는 것과<br>다음 달 갈 곳</h3><p>지난 5년 날씨 기록과 장소마다 확인한 시즌으로 골랐습니다</p></span></span></a></section>
  <nav class="ft"><a href="#/about">GONOGO 소개</a><a href="#/sources">자료 출처</a><a href="#/together">소식과 커뮤니티</a><a href="/blog/">블로그</a><a href="#/mine">담아 둔 곳</a><a href="#/settings">내 정보</a></nav>
  <p class="cr" id="nh-cr"></p>`;
  MON(W); TRIP(W); const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); if (run === RUN) CITIES(W, run); } }); io.observe(ROOT.querySelector('.at'));
  await fillWin(W, run, true);
}
async function fillWin(W, run, first) {
  const key = wa + D(); const L = await windows6(W); if (run !== RUN || key !== wa + D()) return; WLIST = L;
  const wr = ROOT.querySelector('.wr'); if (!L.length) { wr.innerHTML = '<p class="sub">날씨를 불러오지 못했습니다. 잠시 뒤에 다시 열어 주세요</p>'; return; }
  ws = Math.max(0, L.findIndex(x => x[1].g === 1)); wr.innerHTML = L.map(WI).join(''); wr.querySelectorAll('img').forEach(im => { im.onerror = () => { im.style.opacity = 0; }; });
  hero(true); credit(); setTimeout(() => (window.requestIdleCallback || setTimeout)(() => { if (run === RUN && !navigator.connection?.saveData) L.forEach(x => warm(x[0].id)); }), 2500);
  const intro = first && !calm() && store.get('nh:intro') !== D0() && !document.hidden;
  if (intro) { store.set('nh:intro', D0()); const n = L.findIndex(x => x[1].g === -1), k = n >= 0 ? n : L.findIndex(x => x[1].g === 0) >= 0 ? L.findIndex(x => x[1].g === 0) : ws; await INTRO(k, run); } else reveal();
}
const credit = () => { const s = WLIST.map(([p]) => `${E(p.n)} ${E(p.by || '')}${p.lic ? ` (${E(p.lic)})` : ''}`).join(', '), el = ROOT.querySelector('#nh-cr'); if (el) el.innerHTML = `<span>사진</span> <span data-noi18n>${s}</span>`; };
const reveal = skip => ROOT.querySelectorAll('.w1').forEach((w, n) => { if (n === skip) return; w.classList.add('pre'); setTimeout(() => w.classList.add('in'), 40 + n * 90); setTimeout(() => w.classList.remove('pre', 'in'), 320 + n * 115); });
function hero(now) {   // 큰 사진과 문구만 바꿈(셔터 장면은 다시 안 나옴)
  const x = WLIST[ws]; if (!x) return; const [p, v] = x, b = ROOT.querySelector('.hbi'), h = ROOT.querySelector('.hh');
  ROOT.querySelector('.hbt').href = `#/w/${p.id}`; ROOT.querySelectorAll('.w1').forEach((w, i) => w.classList.toggle('on', i === ws));
  if (wide()) { const im = new Image(); im.alt = WHOT(p); im.onload = () => { const old = [...b.children]; im.className = now ? 'in' : ''; b.append(im); requestAnimationFrame(() => requestAnimationFrame(() => im.classList.add('in'))); setTimeout(() => old.forEach(o => o.remove()), 500); }; im.src = p.big; }
  h.innerHTML = HH(p, v); if (!now && !calm()) h.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
}
/* 여는 장면: 화면 가득 → 셔터 → 창틀까지 한 덩어리로 줄어들어 아래 창문과 정확히 겹침 */
async function INTRO(n, run) {
  const [p, v] = WLIST[n]; const pic = new Image(); pic.src = p.big; await Promise.race([pic.decode?.().catch(() => {}), wait(3500)]); if (run !== RUN) return;
  const sp = document.getElementById('splash'), spOn = sp && !sp.classList.contains('out');
  if (run !== RUN) return; if (scrollY > 40) return reveal();
  const wr = ROOT.querySelector('.wr'), w = wr.children[n]; if (!wide()) wr.scrollLeft += w.getBoundingClientRect().left - wr.getBoundingClientRect().left - 22;
  const vw = document.documentElement.clientWidth, vh = innerHeight, pw = vw / .83, pad = pw * .085, full = { left: -pad + 'px', top: -pad + 'px', width: pw + 'px', height: vh + 2 * pad + 'px' };
  const f = document.createElement('div'); f.className = `nhfly g${v.g}${isDark() ? ' dk' : ''}`; f.innerHTML = `${BZ(p.big, RS(p, v)[1])}<span class="cap"><b>${WHO(p)}</b><span>${DL()}</span></span><em data-noi18n>GO</em>`; Object.assign(f.style, full); document.body.append(f);
  document.body.classList.add('nh-cov'); [...wr.children].forEach((e, i) => e.classList.add(i === n ? 'hid' : 'pre'));
  let done = false; const end = () => { if (done) return; done = true; f.remove(); w.classList.remove('hid'); document.body.classList.remove('nh-cov'); document.body.classList.add('nh-unc'); setTimeout(() => document.body.classList.remove('nh-unc'), 700); if (run === RUN) reveal(n); };
  f.onclick = end; const dead = () => done || run !== RUN;
  if (spOn) { window.__hideSplash?.(); const t0 = performance.now(); while (!sp.classList.contains('out') && performance.now() - t0 < 4000) await wait(50); }   // 시작 그림 뒤에 미리 깔아 두고, 걷히면 시작
  await wait(950); if (dead()) return end(); f.classList.add('dec'); await wait(v.g === -1 ? 1050 : 800); if (dead()) return end();
  const r = w.querySelector('.bz').getBoundingClientRect(); f.classList.add('go2'); document.body.classList.remove('nh-cov'); document.body.classList.add('nh-unc');
  await f.animate([full, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }], { duration: 820, easing: 'cubic-bezier(.62,.02,.16,1)', fill: 'forwards' }).finished.catch(() => {}); end();
}
/* 여행지 카드 */
const CSK = n => Array.from({ length: n }, () => '<div class="c sk"><span class="im"></span><span class="nm"><b>&nbsp;</b></span><p>&nbsp;</p></div>').join('');
const CC = (k, c, x) => `<a class="c" href="#/go/${k}"><span class="im"><img src="/img/nh/c-${c.u}-s.jpg" alt="" loading="lazy"></span><span class="nm"><b>${E(c.n)}</b><small>${E(c.c)}</small></span><p>${x?.icon ? I(x.icon) : ''}<span>${dayTxt(x)}</span></p></a>`;
const wet = x => x.pp ?? (x.ext ? x.rain : 100 - x.clim);
const safe = c => !(c.adv && c.adv[0] >= 3 && !c.adv[1]);
async function CITIES(W, run) {
  const L = (await Promise.all(Object.entries(W.city).map(async ([k, c]) => [k, c, await dayOf(c).catch(() => null)]))).filter(x => x[2]); if (run !== RUN) return;
  const g = L.filter(x => dayG(x[2]) === 1 && safe(x[1])), b = L.filter(x => dayG(x[2]) === -1).sort((p, q) => wet(q[2]) - wet(p[2]));
  const near = x => (['한국', '일본', '대만', '베트남', '태국'].includes(x[1].c) ? 0 : 1); g.sort((p, q) => near(p) - near(q));
  ROOT.querySelector('#nh-good').innerHTML = g.slice(0, wide() ? 3 : 6).map(x => CC(...x)).join('') || '<p class="sub">이 날짜에는 고를 만한 곳이 적습니다. 날짜를 바꿔 보세요</p>';
  ROOT.querySelector('#nh-bad').innerHTML = b.slice(0, wide() ? 2 : 4).map(x => CC(...x)).join('') || '<p class="sub">이 날짜에는 비가 많이 오는 곳이 없습니다</p>';
  const map = { dive: 'dive', star: 'night', hike: 'hike', balloon: 'sky', aurora: 'night' };
  for (const t of W.tiles) { const ids = W.wa[map[t[0]]].filter(id => t[2].includes(W.win[id].a)).slice(0, 5); Promise.all(ids.map(async id => { const p = fromWin(W, id); return [p, await PV(p)]; })).then(R => { if (run !== RUN) return; const o = R.sort((a, z) => rk(z[1]) - rk(a[1]))[0], el = ROOT.querySelector(`[data-tile="${t[0]}"] small`); if (o && el) el.innerHTML = `<span>${E(o[0].c)}</span> ${GT(o[1])}`; }); }
}
let mm = new Date().getMonth() + 1, mbad = false;
function MON(W) {
  const el = ROOT.querySelector('#nh-mon'); if (!el) return; const L = Object.entries(W.city).filter(x => mbad || safe(x[1])).sort((a, b) => (mbad ? 1 : -1) * (a[1].cl[mm - 1] - b[1].cl[mm - 1])).slice(0, wide() ? 4 : 5);
  el.innerHTML = `<div class="hd"><h2>아직 날짜를 못 정했다면</h2><span class="tgl"><button class="${mbad ? '' : 'on'}" data-mb="0">좋은 곳</button><button class="${mbad ? 'on' : ''}" data-mb="1">피할 곳</button></span></div><div class="mos">${Array.from({ length: 12 }, (_, i) => `<button class="${mm === i + 1 ? 'on' : ''}" data-mm="${i + 1}">${i + 1}월</button>`).join('')}</div><div class="gr">${L.map(([k, c]) => `<a class="rw" href="#/go/${k}" data-mo="${mm}"><span class="im"><img src="/img/nh/c-${c.u}-s.jpg" alt="" loading="lazy"></span><span class="tx"><span class="nm"><b>${E(c.n)}</b></span><small>${E(c.c)}</small><span class="rs">갈 만한 날 ${c.cl[mm - 1]}%, 낮 ${c.t[mm - 1]}°C</span></span></a>`).join('')}</div>`;
  const o = el.querySelector('.mos .on'); if (o) o.parentNode.scrollLeft = o.offsetLeft - 60;
}
function TRIP(W) {
  const el = ROOT.querySelector('#nh-trip'), t = trips().filter(x => x.from && x.from >= D0()).sort((a, b) => (a.from < b.from ? -1 : 1))[0]; if (!t || !el) return; const n = ahead(t.from);
  el.innerHTML = `<a class="nx" href="#/trips/${E(t.id)}"><span><b data-noi18n>${E(t.name)}</b> <span>${n ? `${n}일 뒤 떠납니다` : '오늘 떠납니다'}</span><small>담은 곳 ${t.ids.length}곳</small></span>${I('caret-right')}</a>`;
}

/* ================= 체험 ================= */
const AG = { water: '물에서', sky: '하늘에서', land: '땅에서', scene: '풍경', sight: '둘러보기' };
async function ACTSP(run) {
  const A = await ACTS(); if (run !== RUN) return;
  ROOT.innerHTML = `<section class="sec"><h1>무엇을 하고 싶으세요?</h1><div class="acts">${Object.entries(AG).map(([g, t]) => `<div><h3>${t}</h3><div class="lst">${A.filter(a => a.g === g).map(a => `<a href="#/act/${a.id}"><span>${a.n}</span><i>${a.c.toLocaleString()}곳</i></a>`).join('')}</div></div>`).join('')}</div><p class="sub" style="margin-top:26px">다이빙, 별, 서핑처럼 꾸준히 하는 종목이 있다면 장비와 판정 기준까지 보실 수 있습니다</p><a class="bt l" href="#/activities">내 종목 자세히</a></section>`;
}
const MINE = () => { try { return JSON.parse(localStorage.getItem('nh:mine') || '[]'); } catch { return []; } };
const OLDA = { freedive: 'diving', scuba: 'scuba', surf: 'surf', stars: 'astrophoto', paraglide: 'paraglide', skydive: 'skydive', hike: 'hike', fish: 'fishing', camp: 'camping', flight: 'aviation' };
const HB = { scuba: 'dive', snorkel: 'dive', freedive: 'dive', hike: 'hike', stars: 'star', balloon: 'balloon', aurora: 'aurora' };
async function ACT(run, a) {
  const [A, W, X, M] = await Promise.all([ACTS(), WIN(), IDX(), J(`/data/world/index/cand/${p2(+D().slice(5, 7))}.json`).catch(() => ({}))]); if (run !== RUN) return; const act = A.find(z => z.id === a); if (!act) { location.replace('#/acts'); return; }
  const ai = X.a.indexOf(a), good = new Set((M[a] || []).map(r => r[0])), seen = new Set(), L = [];
  Object.keys(W.win).filter(id => W.win[id].a === a).forEach(id => { seen.add(id); L.push(fromWin(W, id)); });
  const rest = []; X.r.forEach((r, i) => { if (r[3] === ai && !seen.has(r[0]) && r[4] != null) (good.has(r[0]) ? L : rest).push({ lazyIx: i }); }); const all = L.concat(rest);
  ROOT.innerHTML = `<div class="ph1${HB[a] ? '' : ' no'}">${HB[a] ? `<img src="/img/nh/c-${HB[a]}.jpg" alt="">` : ''}<div class="tx"><h1>${act.n}</h1><p>${act.c.toLocaleString()}곳을 ${WL()} 날씨로 봅니다</p></div></div><div class="srw">${pageBar()}</div>${OLDA[a] ? `<section class="sec tight"><button class="minb${MINE().includes(OLDA[a]) ? ' on' : ''}" data-mine="${OLDA[a]}" aria-pressed="${MINE().includes(OLDA[a])}">${MINE().includes(OLDA[a]) ? '내 종목입니다' : '내 종목으로 고르기'}</button> <a class="lk" href="#/activity/${OLDA[a]}">판정 기준과 장비 보기</a></section>` : ''}<div id="nh-res"></div>`;
  RESULT(run, all.length, i => (all[i].lazyIx != null ? fromIdx(X, all[i].lazyIx) : all[i]), 0);
}
/* 결과 목록: 열두 곳씩 판정해 GO → 주의 → NO-GO 로 나눠 보여 줌. want 가 있으면 그 판정만 채워질 때까지 이어서 찾음 */
function RESULT(run, total, at, want) {
  const box = ROOT.querySelector('#nh-res'), S = { g: [], h: [], x: [], o: [] }; let i = 0, busy = false;
  const TT = { g: 'GO', h: '주의', x: 'NO-GO', o: '실내이거나 시즌이 아닌 곳' };
  const draw = () => { const ks = want ? [want] : ['g', 'h', 'x', 'o'], more = i < total; box.innerHTML = ks.map(k => (S[k].length ? `<section class="sec"><h2>${TT[k]}</h2><div class="gr g2">${S[k].map(p => row(p)).join('')}</div></section>` : '')).join('') + (!ks.some(k => S[k].length) && !busy ? `<section class="sec"><p class="sub">${total ? `살펴본 ${Math.min(i, total)}곳 가운데에는 없습니다. 날짜나 조건을 바꿔 보세요` : '조건에 맞는 곳이 없습니다'}</p></section>` : '') + (more ? `<section class="sec tight"><button class="bt l" data-more ${busy ? 'disabled' : ''}>${busy ? '날씨를 보고 있습니다' : '더 보기'}</button><p class="sub sm">${total.toLocaleString()}곳 가운데 ${Math.min(i, total).toLocaleString()}곳을 살펴봤습니다</p></section>` : ''); wire(box); const b = box.querySelector('[data-more]'); if (b) b.onclick = next; };
  const next = async () => {
    if (busy) return; busy = true; draw(); let got = 0, tried = 0;
    while (i < total && got < 12 && tried < (want ? 48 : 12)) { const L = []; while (L.length < 12 && i < total) L.push(at(i++)); tried += L.length; await Promise.all(L.map(async p => { p.v = await PR(p); })); if (run !== RUN || !box.isConnected) return; L.forEach(p => { const k = gc(p.v); S[k].push(p); if (!want || k === want) got++; }); if (i < total && got < 12 && want) draw(); }
    busy = false; draw();
  }; next();
}

/* ================= 찾기(4만 곳 전부) ================= */
const F = { q: '', v: '', a: '', cc: '', zid: '' };
async function FIND(run) {
  ROOT.innerHTML = `<div class="srw top">${pageBar()}</div><section class="sec tight"><p class="sub">찾는 목록을 불러오고 있습니다</p></section>`;
  const [X, A, C] = await Promise.all([IDX(), ACTS(), CTRY()]); if (run !== RUN) return;
  const cs = [...C].sort((a, b) => a.n.localeCompare(b.n, 'ko')), zs = F.cc ? X.z.filter(z => z[1] === F.cc).sort((a, b) => a[2].localeCompare(b[2], 'ko')) : [];
  const nq = s => String(s).toLowerCase().replace(/[\s·()\-]/g, ''), q = nq(F.q), ai = F.a ? X.a.indexOf(F.a) : -1, zok = new Set(); X.z.forEach((z, i) => { if ((!F.cc || z[1] === F.cc) && (!F.zid || z[0] === F.zid)) zok.add(i); });
  const cn = Object.fromEntries(C.map(c => [c.code, nq(c.n)])), zq = new Set(q ? X.z.map((z, i) => (nq(z[2]).includes(q) || cn[z[1]] === q ? i : -1)).filter(i => i >= 0) : []);
  const mon = +D().slice(5, 7), L1 = [], L2 = []; X.r.forEach((r, i) => { if (ai >= 0 && r[3] !== ai) return; if (!zok.has(r[2])) return; if (q && !zq.has(r[2]) && !nq(r[1]).includes(q)) return; const m = r[6] & 4095; ((!m || m & (1 << (mon - 1))) && r[4] != null ? L1 : L2).push(i); }); const L = L1.concat(L2);
  const W = await WIN(), cities = q ? Object.entries(W.city).filter(([, c]) => nq(c.n).includes(q) || nq(c.c) === q) : [], zh = q ? [...zq].filter(i => nq(X.z[i][2]).includes(q)).slice(0, 6) : [];
  ROOT.innerHTML = `<div class="srw top">${pageBar()}</div><section class="sec tight"><h1>${F.q ? `<span data-noi18n>${E(F.q)}</span>` : '찾기'}</h1><p class="sub"><b data-noi18n>${L.length.toLocaleString()}</b><span>곳을 ${WL()} 날씨로 봅니다</span></p>
  <div class="flt"><div class="mos">${[['', '모두'], ['g', 'GO'], ['h', '주의'], ['x', 'NO-GO']].map(([k, n]) => `<button class="${F.v === k ? 'on' : ''}" data-fv="${k}">${n}</button>`).join('')}</div>
  <label><span>종목</span><select data-f="a"><option value="">전체</option>${A.map(a => `<option value="${a.id}" ${F.a === a.id ? 'selected' : ''}>${a.n}</option>`).join('')}</select></label><label><span>나라</span><select data-f="cc"><option value="">전체</option>${cs.map(c => `<option value="${c.code}" ${F.cc === c.code ? 'selected' : ''}>${E(c.n)}</option>`).join('')}</select></label>${F.cc ? `<label><span>지역</span><select data-f="zid"><option value="">전체</option>${zs.map(z => `<option value="${z[0]}" ${F.zid === z[0] ? 'selected' : ''}>${E(z[2])}</option>`).join('')}</select></label>` : ''}${F.q || F.a || F.cc ? '<button class="lk" data-fclear>조건 지우기</button>' : ''}</div></section>
  ${cities.length || zh.length || F.zid ? `<section class="sec tight"><h2>여행지</h2><div class="lst two">${cities.map(([k, c]) => `<a href="#/go/${k}"><span>${E(c.n)}</span><i>${E(c.c)}</i></a>`).join('')}${(F.zid ? [X.z.findIndex(z => z[0] === F.zid)] : zh).filter(i => !cities.some(c => c[1].zid === X.z[i][0] && c[1].n === X.z[i][2])).map(i => `<a href="#/go/${X.z[i][0]}"><span>${E(X.z[i][2])}</span><i>${E(C.find(c => c.code === X.z[i][1])?.n || '')}</i></a>`).join('')}</div></section>` : ''}<div id="nh-res"></div>`;
  RESULT(run, L.length, k => fromIdx(X, L[k]), F.v);
}

/* ================= 여행지 ================= */
let MAP = null;
const km = (a, b, c, d) => { const r = Math.PI / 180, h = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
async function zoneOf(k) {   // 도시 열쇠(bali) 또는 지역 id → 한 모양
  const [W, zs, cs] = await Promise.all([WIN(), ZONES(), CTRY()]), c = W.city[k], z = zs.find(x => x[0] === (c?.zid || k)); if (!z) return null;
  const [list, meta] = await Promise.all([J(`/data/world/pt/${z[1]}/${z[0]}.json`).catch(() => []), J(`/data/world/zones/${z[1]}.json`).catch(() => [])]); const mz = meta.find(x => x.id === z[0]) || {}, rank = new Map((mz.top || []).map((id, i) => [id, i]));
  let P = list.map(p => fromPt(p, z[0], z[1])).sort((a, b) => (rank.get(a.id) ?? 99) - (rank.get(b.id) ?? 99) || !!b.ph - !!a.ph), far = 0;
  if (c) { const n = P.filter(p => p.lat != null && km(c.lat, c.lon, p.lat, p.lon) <= 70); if (n.length >= 8) { far = P.length - n.length; P = n; } }
  let cl = c?.cl, t = c?.t; if (!cl) { const r = await zoneClimRec(z[0]).catch(() => null), b = r?.a?.sightsee?.b; if (b) cl = Array.from({ length: 12 }, (_, i) => Math.round(((b[i * 2] ?? 0) + (b[i * 2 + 1] ?? 0)) / 2)); }
  const hero = c ? `/img/nh/c-${c.u}.jpg` : thumb(mz.hero?.u || list.find(p => p.ph?.[0]?.u)?.ph[0].u || '', 1280);
  return { k, zid: z[0], cc: z[1], n: c?.n || z[2], c: c?.c || cs.find(x => x.code === z[1])?.n || '', lat: c?.lat ?? z[4], lon: c?.lon ?? z[5], P, far, cl, t, hero, bb: z[11] };
}
const DAYS = async (run, z) => {   // 날짜 줄: 날마다 그날 날씨 모양
  const el = ROOT.querySelector('.dy'); if (!el) return;
  if (MO) { el.innerHTML = Array.from({ length: 12 }, (_, i) => `<button class="${MO === i + 1 ? 'on' : ''}" data-mo="${i + 1}"><b>${i + 1}월</b><small>${z.cl ? z.cl[i] + '%' : ''}</small></button>`).join(''); }
  else {
    const ds = Array.from({ length: 16 }, (_, i) => addD(D0(), i)), R = range(); el.innerHTML = ds.map(d => `<button class="${R.includes(d) ? 'on' : ''}" data-day="${d}" aria-label="${dTxt(d)}"><small>${wd(d)}</small><b data-noi18n>${+d.slice(8)}</b><i class="ph"></i><u data-noi18n></u></button>`).join('');
    const fc = await forecast(z.lat, z.lon); if (run !== RUN || !fc?.raw) return; el.querySelectorAll('[data-day]').forEach(b => { const w = dayExt(fc.raw, b.dataset.day); if (w) { b.querySelector('i').className = `ph ph-${w.icon}`; b.querySelector('u').textContent = `${w.tmax}°`; b.title = w.word || ''; } });
  } const o = el.querySelector('.on'); if (o) el.scrollLeft = o.offsetLeft - 80;
};
async function GO(run, k) {
  const z = await zoneOf(k); if (run !== RUN) return; if (!z) { location.replace('#/find'); return; }
  ROOT.innerHTML = `<div class="gh"><span class="gi">${z.hero ? `<img src="${E(z.hero)}" alt="">` : ''}</span><div class="gt1"><small>${E(z.c)}</small><h1><span>${E(z.n)}</span></h1><p class="gv"><span class="wt">${WL()} 날씨를 보고 있습니다</span></p><p class="gd sub"></p><div class="bts"><button class="bt" data-nh="when">날짜 바꾸기</button><button class="bt l" data-vs="${E(k)}">다른 곳과 비교</button></div></div></div><div class="dy"></div>
  <section class="sec cmx"><div class="cl"><h2>할 수 있는 것</h2><div id="nh-cl"><p class="sub">날씨를 보고 있습니다</p></div></div><div class="cr1"><div class="cut" id="nh-map" aria-label="지도"></div><p class="lgd"><span class="g"><u></u><span data-noi18n>GO</span></span><span class="h"><u></u>주의</span><span class="x"><u></u><span data-noi18n>NO-GO</span></span><span class="s"><u></u>다른 장소</span></p></div></section>
  ${z.far ? `<section class="sec tight"><a class="lk" href="#/go/${z.zid}">조금 더 먼 곳 ${z.far}곳까지 보기</a></section>` : ''}
  ${z.cl ? `<section class="sec nar"><h2>언제 가면 좋은가요</h2><div class="yr">${z.cl.map((x, i) => `<button data-mo="${i + 1}" class="${x >= 70 ? 'g' : ''} ${MO === i + 1 ? 'on' : ''}" aria-label="${i + 1}월 ${x}%"><em data-noi18n>${x}</em><i style="height:${Math.round(x * 1.1)}px"></i><span data-noi18n>${i + 1}</span></button>`).join('')}</div><p class="sub sm">지난 5년 가운데 갈 만했던 날의 비율입니다. 금색은 70% 이상입니다</p></section>` : ''}
  <section class="sec nar"><h2>떠나기 전에</h2><div id="nh-adv"></div><a class="lk" href="#/map/z/${z.zid}">큰 지도에서 보기</a></section>`;
  DAYS(run, z); map(run, z); dayOf(z).then(x => { if (run === RUN && x) ROOT.querySelector('.gd').innerHTML = `${x.icon ? I(x.icon) : ''}<span>${dayTxt(x)}</span>`; });
  if (z.cc !== 'KR') import('./advisory.js?v=20261223114752').then(async m => { const h = await m.advisoryHtml({ lat: z.lat, lon: z.lon, cc: z.cc, region: z.c, name: z.n, id: z.zid, world: 1 }); const el = ROOT.querySelector('#nh-adv'); if (run === RUN && h && el) el.innerHTML = h; }).catch(() => {});
  let shown = Math.min(24, z.P.length); const list = async () => {
    const L = z.P.slice(0, shown); await Promise.all(L.map(async p => { p.v = await PR(p); })); if (run !== RUN) return;
    const S = { g: [], h: [], x: [], in: [], o: [] }; L.forEach(p => S[p.v.o === 'in' ? 'in' : gc(p.v)].push(p)); const n = S.g.length, TT = { g: '하기 좋은 것', in: '실내라 언제든 되는 곳', h: '주의할 것', x: '안 되는 것', o: '시즌이 아니거나 확인 중인 것' }, out = S.g.length + S.h.length + S.x.length;
    ROOT.querySelector('.gv').innerHTML = out ? `<span>${DL()}, 바깥에서 할 수 있는 것 ${out}곳 가운데</span> <b class="gt" data-noi18n>GO</b> <span>${n}곳</span>` : `<span>${DL()}, 날씨와 상관없는 곳 ${S.in.length}곳</span>`;
    ROOT.querySelector('#nh-cl').innerHTML = ['g', 'in', 'h', 'x', 'o'].map(q => (S[q].length ? `<h3>${TT[q]}</h3>${S[q].map(p => row(p, { dot: 1 })).join('')}` : '')).join('') + (shown < z.P.length ? `<button class="bt l" data-more2>${z.P.length - shown}곳 더 보기</button>` : '') || '<p class="sub">아직 넣은 장소가 없습니다</p>'; wire(ROOT.querySelector('#nh-cl'));
    const b = ROOT.querySelector('[data-more2]'); if (b) b.onclick = async () => { b.disabled = true; b.textContent = '날씨를 보고 있습니다'; shown = Math.min(z.P.length, shown + 24); await list(); }; dots(z);
  }; await list();
}
/* 지도: 진짜 지도 위에 점. 목록을 누르면 점이 커지고, 점을 누르면 그 장소로 */
const ML = 'https://unpkg.com/maplibre-gl@5.24.1/dist/maplibre-gl';
const lib = () => (window.maplibregl ? Promise.resolve() : (window.__nhml ||= new Promise((ok, no) => { if (!document.querySelector(`link[href^="${ML}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `${ML}.css`; document.head.append(l); } const s = document.createElement('script'); s.src = `${ML}.js`; s.onload = ok; s.onerror = no; document.head.append(s); })));
let DOTS = new Map(), sel = '';
async function map(run, z) {
  const el = ROOT.querySelector('#nh-map'); try { await lib(); } catch { el.innerHTML = '<p class="sub">지도를 불러오지 못했습니다</p>'; return; } if (run !== RUN || !el.isConnected) return; const P = z.P.filter(p => p.lat != null); DOTS = new Map(); sel = '';
  const M = new maplibregl.Map({ container: el, style: `https://tiles.openfreemap.org/styles/${isDark() ? 'dark' : 'positron'}`, center: [z.lon, z.lat], zoom: 8, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, cooperativeGestures: false }); MAP = M; el.__map = M; M.touchZoomRotate.disableRotation(); M.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  if (P.length) { const top = P.slice(0, 40), la = top.map(p => p.lat).sort((a, b) => a - b), lo = top.map(p => p.lon).sort((a, b) => a - b), c = (a, f) => a[Math.min(a.length - 1, Math.floor(a.length * f))]; M.fitBounds([[c(lo, .04), c(la, .04)], [c(lo, .96), c(la, .96)]], { padding: 34, maxZoom: 12, animate: false }); }
  M.on('style.load', () => { if ((window.__lang || 'ko') === 'ko') import('./map_i18n.js?v=20261223114752').then(m => m.wireMapI18n?.()).catch(() => {}); });
  dots(z);
}
function dots(z) {
  if (!MAP) return; for (const p of z.P.slice(0, 150)) {
    if (p.lat == null) continue; const c = p.v ? gc(p.v) : 's'; let d = DOTS.get(p.id);
    if (!d) { const e = document.createElement('button'); e.type = 'button'; e.setAttribute('aria-label', nameOf(p)); e.innerHTML = `<u></u><span>${E(nameOf(p))}</span>`; e.onclick = ev => { ev.stopPropagation(); sel === p.id ? (location.hash = `#/w/${p.id}`) : pick(p.id, 1); }; d = { e, m: new maplibregl.Marker({ element: e }).setLngLat([p.lon, p.lat]).addTo(MAP) }; DOTS.set(p.id, d); }
    d.e.classList.remove('g', 'h', 'x', 'o', 's'); d.e.classList.add('dt', c); if (p.id === sel) d.e.classList.add('on');
  }
}
function pick(id, fromMap) {
  sel = id; DOTS.forEach((d, k) => d.e.classList.toggle('on', k === id)); ROOT.querySelectorAll('.rw[data-dot]').forEach(r => { const q = r.dataset.pt === id; r.classList.toggle('sl', q); if (q && fromMap && wide()) r.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
  const p = IX.get(id); if (p?.lat != null && MAP && !fromMap && !MAP.getBounds().contains([p.lon, p.lat])) MAP.easeTo({ center: [p.lon, p.lat], duration: 400 });
}

/* ================= 비교 ================= */
async function VS(run, a, b) {
  ROOT.innerHTML = '<section class="sec"><p class="sub">두 곳의 날씨를 보고 있습니다</p></section>'; const Z = await Promise.all([zoneOf(a), zoneOf(b)]); if (run !== RUN) return; if (!Z[0] || !Z[1]) { location.replace('#/find'); return; }
  const R = await Promise.all(Z.map(async z => { const L = z.P.filter(p => p.lat != null).slice(0, 14); const V = await Promise.all(L.map(PR)); return { d: await dayOf(z), go: V.filter(v => v.g === 1 || v.o === 'in').length, n: L.length }; })); if (run !== RUN) return; const fcOk = R.every(r => r.d && r.d.clim == null && !r.d.ext), clOk = R.every(r => r.d?.clim != null);
  const rows = [['할 수 있는 것', r => `${r.n}곳 가운데 ${r.go}곳`, r => r.go / Math.max(1, r.n)]]; if (fcOk) rows.push(['비 확률', r => `${r.d.pp}%`, r => -r.d.pp], ['낮 기온', r => `${r.d.tmax}°C`, r => -Math.abs(r.d.tmax - 23)], ['바람', r => `초속 ${Math.round(r.d.wind)}m`, r => -Math.round(r.d.wind)]); if (clOk) rows.push(['갈 만한 날', r => `${r.d.clim}%`, r => r.d.clim]);
  const sc = R.map(r => (r.go / Math.max(1, r.n)) * 60 + dayG(r.d) * 25 - (r.d ? wet(r.d) : 50) * .3), w = Math.abs(sc[0] - sc[1]) < 4 ? -1 : sc[0] > sc[1] ? 0 : 1;
  ROOT.innerHTML = `<div class="vs">${Z.map((z, i) => `<div>${z.hero ? `<img src="${E(z.hero)}" alt="">` : ''}<a href="#/go/${E(z.k)}"><b>${E(z.n)}</b><small>${E(z.c)}</small></a><button data-vsx="${i}">바꾸기</button></div>`).join('')}</div><section class="sec ct"><h1>${w < 0 ? '두 곳이 비슷합니다' : `<span>${DL()}에는</span><br><span>${E(Z[w].n)}</span> <span>쪽이 낫습니다</span>`}</h1></section><section class="sec tight"><div class="vt">${rows.map(r => { const x = r[2](R[0]), y = r[2](R[1]); return `<b class="${x > y ? 'w' : ''}"><em>${r[1](R[0])}</em></b><i>${r[0]}</i><b class="${y > x ? 'w' : ''}"><em>${r[1](R[1])}</em></b>`; }).join('')}</div></section><section class="sec ct"><button class="bt l" data-nh="when">날짜 바꾸기</button></section>`; VSK = [a, b];
}
let VSK = [];

/* ================= 소식지 ================= */
async function PAPER(run) {
  const m = new Date().getMonth() + 1, n = m % 12 + 1, [W, G, X] = await Promise.all([WIN(), J(`/data/world/index/gold/${p2(m)}.json`), IDX()]); if (run !== RUN) return; const cs = k => Object.entries(W.city).filter(x => safe(x[1])).sort((a, b) => b[1].cl[k - 1] - a[1].cl[k - 1]).slice(0, 7), pos = new Map(X.r.map((r, i) => [r[0], i]));
  const only = G.filter(g => pos.has(g.pid)).map(g => fromIdx(X, pos.get(g.pid))).filter(p => p.m.length && p.m.length <= 5 && p.m.includes(m)).slice(0, 8), lst = (L, k) => `<div class="lst">${L.map(([q, c]) => `<a href="#/go/${q}"><span>${E(c.n)}</span><i>${c.cl[k - 1]}%</i></a>`).join('')}</div>`;
  ROOT.innerHTML = `<section class="sec np big"><div class="mh"><b>GONOGO 소식지</b><span>${m}월호</span></div></section><section class="sec cols"><div><h3>이번 달에만 볼 수 있는 것</h3><div class="lst">${only.map(p => `<a href="#/w/${p.id}"><span>${E(nameOf(p))}</span><i>${E(p.zn)}</i></a>`).join('')}</div></div><div><h3>${m}월에 날씨가 고른 곳</h3>${lst(cs(m), m)}</div><div><h3>${n}월 미리 보기</h3>${lst(cs(n), n)}</div></section><section class="sec tight"><p class="sub sm">숫자는 지난 5년 가운데 갈 만했던 날의 비율입니다</p><a class="bt l" href="/blog/">블로그 글 보기</a></section>`;
}

/* ================= 판: 어디로 · 언제 ================= */
const sheet = (t, b) => { document.querySelector('.nhov')?.remove(); const o = document.createElement('div'); o.className = `nhov nh${isDark() ? ' dk' : ''}`; o.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${t}"><div class="hd"><h2>${t}</h2><button data-x aria-label="닫기">${I('x')}</button></div>${b}</div>`; document.body.append(o); o.onclick = e => { if (e.target === o || e.target.closest('[data-x]')) o.remove(); }; return o; };
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelector('.nhov')?.remove(); });
async function searchSheet(pickTo) {   // pickTo: 비교에서 여행지만 고를 때
  const o = sheet(pickTo ? '어느 곳과 비교할까요?' : '어디로', `<label class="fi">${I('magnifying-glass')}<input type="search" placeholder="${pickTo ? '도시나 지역' : '도시, 장소, 하고 싶은 것'}" autocomplete="off" enterkeyhint="search"></label><div class="sl"></div>`), inp = o.querySelector('input'), sl = o.querySelector('.sl'); if (wide()) inp.focus();
  const [W, C, A] = await Promise.all([WIN(), CTRY(), ACTS()]), nq = s => String(s).toLowerCase().replace(/[\s·()\-]/g, ''), tr = s => (window.__tr ? window.__tr(s) : s); let X = null, tk = 0;
  const cityRow = ([k, c]) => `<button data-z="${k}"><span>${E(c.n)}</span><i>${E(c.c)}</i></button>`;
  const draw = async () => {
    const q = nq(inp.value), me = ++tk; if (!q) { sl.innerHTML = `${pickTo ? '' : '<button data-any><span>어디든 좋습니다</span><i>4만 곳에서 찾기</i></button>'}<p class="sub sm">많이 찾는 곳</p>${'jeju tokyo osaka fukuoka danang bangkok taipei bali chiang guam'.split(' ').map(k => cityRow([k, W.city[k]])).join('')}`; return; }
    X ||= await IDX(); if (me !== tk) return; const hit = s => nq(s).includes(q) || nq(tr(s)).includes(q);
    const c1 = Object.entries(W.city).filter(([, c]) => hit(c.n) || hit(c.c)), zs = []; for (const z of X.z) { if (zs.length > 7) break; if (hit(z[2]) && !c1.some(c => c[1].n === z[2])) zs.push(z); } const cc = pickTo ? [] : C.filter(c => hit(c.n)).slice(0, 3), as = pickTo ? [] : A.filter(a => hit(a.n)).slice(0, 4), ps = []; if (!pickTo) for (const r of X.r) { if (ps.length > 11) break; if (nq(r[1]).includes(q)) ps.push(r); }
    sl.innerHTML = c1.map(cityRow).join('') + cc.map(c => `<button data-cc="${c.code}"><span>${E(c.n)}</span><i>나라 전체</i></button>`).join('') + zs.map(z => `<button data-z="${z[0]}"><span>${E(z[2])}</span><i>${E(C.find(c => c.code === z[1])?.n || '')}</i></button>`).join('') + as.map(a => `<button data-a="${a.id}"><span>${a.n}</span><i>하고 싶은 것</i></button>`).join('') + ps.map(r => `<button data-p="${r[0]}"><span>${E(nameOf({ n: r[1] }))}</span><i>${E(X.z[r[2]][2])}</i></button>`).join('') + (pickTo ? '' : `<button data-q><span>모두 찾아보기</span><i>${I('arrow-right')}</i></button>`) || '<p class="sub">찾는 곳이 없습니다. 다른 이름으로 찾아보세요</p>';
  };
  let t; inp.oninput = () => { clearTimeout(t); t = setTimeout(draw, 160); }; const goFind = q => { Object.assign(F, { q, a: '', cc: '', zid: '', v: '' }); o.remove(); location.hash === '#/find' ? again() : (location.hash = '#/find'); };
  inp.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing && inp.value.trim() && !pickTo) goFind(inp.value.trim()); };
  sl.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if ('any' in d) return goFind(''); if ('q' in d) return goFind(inp.value.trim()); o.remove(); if (pickTo) return pickTo(d.z); if (d.z) location.hash = `#/go/${d.z}`; else if (d.a) location.hash = `#/act/${d.a}`; else if (d.p) location.hash = `#/w/${d.p}`; else if (d.cc) { Object.assign(F, { q: '', a: '', cc: d.cc, zid: '', v: '' }); location.hash === '#/find' ? again() : (location.hash = '#/find'); } }; draw();
}
function whenSheet() {
  let tab = MO ? 'm' : 'd', a = MO ? '' : T().from, b = MO ? '' : T().to, off = 0; const o = sheet('언제', '<div class="ww"></div>'), w = o.querySelector('.ww');
  const cal = k => { const n = new Date(); n.setDate(1); n.setMonth(n.getMonth() + k); const y = n.getFullYear(), m = n.getMonth(), days = new Date(y, m + 1, 0).getDate(); return `<h3>${y}년 ${m + 1}월</h3><div class="cal">${[...WK].map(x => `<small>${x}</small>`).join('')}${'<i></i>'.repeat(n.getDay())}${Array.from({ length: days }, (_, i) => { const d = `${y}-${p2(m + 1)}-${p2(i + 1)}`, dis = d < D0(); return `<button data-d="${d}" ${dis ? 'disabled' : ''} class="${d === a || d === b ? 'on' : a && b && d > a && d < b ? 'in' : ''}" data-noi18n>${i + 1}</button>`; }).join('')}</div>`; };
  const draw = () => { w.innerHTML = `<div class="seg"><button class="${tab === 'd' ? 'on' : ''}" data-t="d">날짜로</button><button class="${tab === 'm' ? 'on' : ''}" data-t="m">달로</button></div>${tab === 'd' ? `<div class="cn"><button data-o="-1" ${off ? '' : 'disabled'} aria-label="앞 달">${I('caret-left')}</button><button data-o="1" ${off > 10 ? 'disabled' : ''} aria-label="다음 달">${I('caret-right')}</button></div>${cal(off)}<p class="sub sm">하루만 보려면 한 번, 여러 날이면 떠나는 날과 돌아오는 날을 차례로 누르세요. 15일 뒤까지는 예보로, 그 뒤는 지난 5년 기록으로 알려 드립니다</p><button class="bt" data-ok ${a ? '' : 'disabled'}>${a ? (b && b !== a ? `${dTxt(a)}부터 ${dTxt(b)}까지 보기` : `${dTxt(a)} 보기`) : '날짜를 골라 주세요'}</button>` : `<div class="m12">${Array.from({ length: 12 }, (_, i) => `<button data-m="${i + 1}" class="${MO === i + 1 ? 'on' : ''}">${i + 1}월</button>`).join('')}</div><p class="sub sm">달을 고르면 지난 5년 날씨 기록으로 알려 드립니다</p>`}`; };
  let half = false; w.onclick = e => { const q = e.target.closest('button'); if (!q) return; const d = q.dataset; if (d.t) { tab = d.t; draw(); } else if (d.o) { off += +d.o; draw(); } else if (d.d) { if (half && d.d > a) { b = d.d; half = false; } else { a = b = d.d; half = true; } draw(); } else if (d.m) { MO = +d.m; o.remove(); again(); } else if ('ok' in d) { MO = 0; setTrip({ from: a, to: b || a }); o.remove(); again(); } }; draw();
}

/* ---------- 누르기 ---------- */
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse' || !WLIST?.length) return; const w = e.target.closest?.('.w1[data-win]'); if (!w || !ROOT?.contains(w)) return; const n = +w.dataset.win; warm(WLIST[n][0].id); if (wide() && n !== ws) { ws = n; hero(false); } });
document.addEventListener('pointerdown', e => { const b = e.target.closest?.('.w1[data-win],a[href^="#/w/"]'); if (!b || !ROOT?.contains(b)) return; const id = b.dataset.win != null ? WLIST?.[+b.dataset.win]?.[0].id : b.getAttribute('href').slice(4); if (id) warm(id); }, { passive: true });
document.addEventListener('click', e => {
  if (!ROOT || !ROOT.isConnected || !ROOT.contains(e.target)) return; const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset;
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (d.dot && sel !== d.pt) { e.preventDefault(); return pick(d.pt); }
  const h = b.getAttribute('href') || ''; if (h.startsWith('#/w/')) { e.preventDefault(); b.classList.add('ld'); openPlace(h.slice(4)).finally(() => b.classList.remove('ld')); return; }
  if (d.nh === 'search') return searchSheet(); if (d.nh === 'when') return whenSheet(); if (d.nh === 'again') return again();
  if (d.mine) { const l = MINE(), on = !l.includes(d.mine); localStorage.setItem('nh:mine', JSON.stringify(on ? [...l, d.mine] : l.filter(x => x !== d.mine))); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.textContent = on ? '내 종목입니다' : '내 종목으로 고르기'; if (on) say('이 종목은 장소에서 파고·바람 같은 숫자를 처음부터 펼쳐 보입니다'); return; }
  if (d.win != null) return openPlace(WLIST[+d.win][0].id);   // 12-23 대표: 첫 번은 고르기, 두 번째가 열기였음 → 한 번에 열림(PC는 올려 두면 큰 사진이 바뀜)
  if (d.wa != null) { wa = d.wa; ROOT.querySelectorAll('.wch button').forEach(x => x.classList.toggle('on', x.dataset.wa === wa)); const run = RUN; WIN().then(W => fillWin(W, run, false)); return; }
  if (d.mm) { mm = +d.mm; WIN().then(MON); return; } if (d.mb) { mbad = d.mb === '1'; WIN().then(MON); return; }
  if (d.mo && b.tagName === 'A') { MO = +d.mo; return; }
  if (d.mo) { MO = +d.mo; return again(); } if (d.day) { MO = 0; setTrip({ from: d.day, to: d.day }); return again(); }
  if (d.fv != null) { F.v = d.fv; return again(); } if ('fclear' in d) { Object.assign(F, { q: '', a: '', cc: '', zid: '', v: '' }); return again(); }
  if (d.vs) return searchSheet(k => { location.hash = `#/vs/${d.vs}/${k}`; }); if (d.vsx) return searchSheet(k => { const v = [...VSK]; v[+d.vsx] = k; location.hash = `#/vs/${v[0]}/${v[1]}`; });
});
document.addEventListener('change', e => { const k = e.target.dataset?.f; if (!k || !ROOT?.contains(e.target)) return; F[k] = e.target.value; if (k === 'cc') F.zid = ''; again(); });

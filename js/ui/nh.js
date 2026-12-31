/* 새 화면(2026-12-23 대표 확정): 첫 화면(#/) · 찾기(#/find) · 체험(#/acts, #/act/<종목>) · 여행지(#/go/<도시 또는 지역>) · 비교(#/vs/<a>/<b>) · 소식지(#/paper)
   - 자료·판정은 그대로 씀(world_judge.js 의 judgePlace). 여기는 그리기만.
   - 장소 화면·지도·내 여행은 예전 화면으로 이어짐.
   - 자료: data/nh/win.json(첫 화면 창문·여행지 30곳), data/nh/idx.json(4만 곳 찾기 목록, tools/nh_index.py), data/nh/ph/(대표 사진) */
import { ssAt, ssSay, shutOn, shutWord, inSeason, loadBig, loadSS, mayShut } from '../engine/shut.js?v=20270101011900';
import { seasonText, goneOf } from '../engine/climate.js?v=20270101011900';
import { baseDay, judgePlace, forecast, trip, setTrip, binsOf, warmRules } from './world_judge.js?v=20270101011900';
import { dayWx, extDays } from '../engine/wx.js?v=20270101011900';
import { zoneClimRec, placePrac, zoneStory } from '../engine/wpack.js?v=20270101011900';
import { trips, tpCss } from './trips.js?v=20270101011900';
import { thumb as thumb0, placeName, worldToOld } from './map.js?v=20270101011900';
import { heroUrl } from './placemedia.js?v=20270101011900';
import { worldSrcKinds } from './pointmeta.js?v=20270101011900';
import { loadT, nickOf } from './taste.js?v=20270101011900';
import { koName } from './pname.js?v=20270101011900';
import { focusOf } from './focus.js?v=20270101011900';
import { stack, near as nearPts } from './tapstack.js?v=20270101011900';

const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = n => `<i class="ph ph-${n}" aria-hidden="true"></i>`;
/* 한 번 실패하면 1.5초 뒤 새로 받음(새 버전이 막 퍼지는 순간, 지하철처럼 잠깐 끊길 때) */
const get = (p, nw) => (!nw && window.__preJ?.[p]) || fetch(p, nw ? { cache: 'reload' } : undefined).then(r => { if (!r.ok) throw 0; return r.json(); });
const J = (u => { const m = new Map(); return (p, nw) => { if (nw) m.delete(p); if (!m.has(p)) m.set(p, get(p, nw).catch(() => new Promise(r => setTimeout(r, 1500)).then(() => get(p, 1))).catch(e => { m.delete(p); throw e; })); return m.get(p); }; })();
const VQ = (import.meta.url.match(/v=(\d+)/) || [])[1] || '';
/* 밖에서 해야 뜻이 있는 활동(12-24 점검): 실내 시설(천문관·전시관)을 GO 수에 넣지 않음. 실내로도 하는 스키장·수영장·다이빙 풀은 그대로 */
const OUTA = new Set('stars aurora sunset hike whale safari coast mountain zip bike boat surf snorkel paddle'.split(' '));
const DIVE = ['scuba', 'freedive'];   // 12-23 대표 '프리랑 스쿠버 합치기': 목록에는 '다이빙' 하나, 들어가서 스쿠버·프리다이빙을 고름
const PIC = a => (a === 'dive' ? 'scuba' : a), INA = (sel, a) => !sel || a === sel || (sel === 'dive' && DIVE.includes(a));
let IXV = null;   // 다 받은 색인(누르는 순간 바로 쓰려고)
/* 첫 화면 창문이 뜰 때까지 4만 곳 목록 같은 큰 파일은 기다림(12-25 느린 통신). 화면에 손을 대거나 다른 화면으로 가거나 8초가 지나면 바로 받음 */
let gate = null, gateGo = () => {}; const gateOn = () => { if (gate) return; gate = new Promise(ok => { gateGo = () => { gate = null; gateGo = () => {}; ok(); }; }); setTimeout(() => gateGo(), 8000); };
for (const e of ['pointerdown', 'keydown', 'hashchange', 'wheel', 'touchstart']) addEventListener(e, () => gateGo(), { passive: true, capture: true });
/* 첫 화면용 작은 목록(12-26, tools 의 build_lt.py → data/nh/lt.json, ids.txt). 4만 곳 목록(idx.json 1.7MB) 대신 0.2MB 만 받아 곳 수와 카드를 그림.
   모양은 IDX 와 같음: 자리·지문(h)·활동·나라는 4만 곳 모두, 이름·위치까지 든 줄은 첫 화면에 나올 수 있는 2천여 곳만(lt 가 1). 큰 목록이 이미 있거나 받는 중이면 그것을 씀. 작은 파일이 없으면 큰 목록으로 */
let ixq = 0, _lt = null, LXV = null;
const RW = id => { const X = IXV || LXV, i = X?.pos?.get(id); return i == null ? null : X.r[i]; };   // 이미 받은 목록에서 바로 찾기(큰 목록이 아직이면 작은 목록)
const LT = async () => { if (gate) await gate; if (IXV || ixq) return IDX(); return (_lt ||= (async () => {
  const [q, C] = await Promise.all([J(`/data/nh/lt.json?v=${VQ}`), CTRY(), loadBig()]), at = (t, i) => { const c = t.charCodeAt(i); return c - (c > 92 ? 49 : 48); }, z = [], ch = new Set(q.chi), r = new Array(q.n);
  for (const k in q.z) z[k] = q.z[k]; q.cc.forEach((c, k) => { z[q.nz + k] = ['', c, '']; });
  q.i.forEach((i, k) => { r[i] = q.r[k]; }); for (let i = 0; i < q.n; i++) r[i] ||= ['', '', q.nz + at(q.C, i), at(q.A, i), null, null, ch.has(i) ? 4096 : 0];
  const X = { lt: 1, h: q.h, pv: q.pv, dl: q.dl, ch: q.ch, mv: q.mv, a: q.a, cx: q.cx, z, r, cn: Object.fromEntries(C.map(c => [c.code, c.n])), pos: new Map(q.i.map(i => [r[i][0], i])) }; for (const k in q.mv || {}) X.pos.set(k, q.mv[k]); return LXV = X;
})().catch(() => { _lt = null; return IDX(); })); };
/* 작은 목록 + 모든 번호의 자리(비교 화면: 두 도시에 있는 곳의 미리 판정을 찾음) */
let _lti = null; const LTI = async () => { const q = IXV || ixq || _lti ? null : fetch(`/data/nh/ids.txt?v=${VQ}`); q?.catch(() => {}); const X = await LT(); if (!X.lt) return X; return (_lti ||= (q || fetch(`/data/nh/ids.txt?v=${VQ}`)).then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => { if (t.length !== X.r.length * 8) throw 0; const pos = new Map(); for (let i = 0; i < X.r.length; i++) pos.set('w' + t.slice(i * 8, i * 8 + 8), i); for (const k in X.mv || {}) pos.set(k, X.mv[k]); return { ...X, pos }; }).catch(() => { _lti = null; return IDX(); })); };
const WIN = () => J(`/data/nh/win.json?v=${VQ}`), IDX = async () => { ixq = 1; if (gate) await gate; const [X, C] = await Promise.all([J(`/data/nh/idx.json?v=${VQ}`), CTRY(), loadBig()]); X.cn ||= Object.fromEntries(C.map(c => [c.code, c.n])); if (!X.pos) { X.pos = new Map(X.r.map((q, i) => [q[0], i])); for (const k in X.mv || {}) X.pos.set(k, X.mv[k]); for (const i in X.al || {}) X.r[i]._a = X.al[i].split('|').map(altN).join('|'); moveOld(X); } return IXV = X; }, ACTS = async () => { const L = await J('/data/world/index/acts.json'); if (!L.some(a => a.id === 'dive')) { const c = L.filter(a => DIVE.includes(a.id)); c.forEach(a => { a.par = 'dive'; }); L.unshift({ id: 'dive', n: '다이빙', g: 'water', c: c.reduce((n, a) => n + a.c, 0) }); } return L; }, ZONES = () => J('/data/world/index/zones.json?v=20270101011900'), CTRY = () => J('/data/world/countries.json?v=20270101011900');
const thumb = (u, w) => { try { return thumb0(u, w) || u; } catch { return u; } };
const wide = () => innerWidth >= 900, calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = t => new Promise(r => setTimeout(r, t));
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* */ } } };

/* ---------- 날짜 ---------- */
const p2 = n => String(n).padStart(2, '0'), ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const D0 = () => ymd(new Date()), addD = (s, n) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + n); return ymd(d); };
const ahead = s => Math.round((new Date(s + 'T12:00') - new Date(D0() + 'T12:00')) / 864e5);
const WK = '일월화수목금토', wd = s => WK[new Date(s + 'T12:00').getDay()];
let FAR = '', MO = 0;   // 달로 보기(1~12), 0 이면 날짜로 보기
const T = () => trip(), D = () => (MO ? moDate(MO) : T().from);
const LATE = lon => {   // 12-26: 밤 8시가 넘으면 목록은 오늘, 장소 화면은 내일 판정을 보여 어긋나 보임 → 내일로 넘기는 단추를 한 줄로. lon 이 있으면 그곳 해 시각으로
  if (MO || T().from !== D0() || T().to !== D0()) return ''; const l = lon == null ? null : new Date(Date.now() + lon * 24e4), h = !l ? new Date().getHours() : l.toISOString().slice(0, 10) === D0() ? l.getUTCHours() : 0;
  return h >= 20 ? `<p class="sub nt"><span>밤이 늦어 오늘은 이미 끝난 곳이 많습니다</span> <button class="lk" data-day="${addD(D0(), 1)}">내일로 보기</button></p>` : ''; };
const moDate = m => { const n = new Date(); let y = n.getFullYear(); if (m < n.getMonth() + 1 || (m === n.getMonth() + 1 && n.getDate() > 1)) y++; let s = `${y}-${p2(m)}-15`; if (ahead(s) < 16) s = `${y}-${p2(m)}-28`; return s; };
const range = () => { if (MO) return [D()]; const t = T(), o = []; for (let d = t.from; d <= t.to && o.length < 7; d = addD(d, 1)) o.push(d); return o; };
const dTxt = s => `${+s.slice(5, 7)}월 ${+s.slice(8)}일`;
const WL = () => { if (MO) return `${MO}월`; const t = T(); return t.to !== t.from ? (t.from.slice(0, 7) === t.to.slice(0, 7) ? `${+t.from.slice(5, 7)}월 ${+t.from.slice(8)}~${+t.to.slice(8)}일` : `${dTxt(t.from)}부터 ${dTxt(t.to)}까지`) : `${dTxt(t.from)} ${wd(t.from)}요일`; };
const MDT = (m, d) => window.__md?.(m, d) || `${m}/${d}`, WS = () => { if (MO) return FAR && +FAR.slice(5, 7) === MO ? dTxt(FAR) : `${MO}월`; /* 12-26: 먼 날짜를 고르면 며칠인지도 */ const t = T(); return t.to !== t.from ? `${MDT(+t.from.slice(5, 7), +t.from.slice(8))}~${MDT(+t.to.slice(5, 7), +t.to.slice(8))}` : { 0: '오늘', 1: '내일' }[ahead(t.from)] || `${dTxt(t.from)} ${wd(t.from)}`; };
const DL = () => (!MO && T().to !== T().from ? WL() : MO ? `${MO}월` : { 0: '오늘', 1: '내일' }[ahead(T().from)] || `${dTxt(T().from)} ${wd(T().from)}요일`);
const DLE = () => { const s = DL(); return /까지$/.test(s) ? s + '는' : /^(오늘|내일)$/.test(s) ? s + '은' : s + '에는'; };
const DLJ = () => { const s = DL(); if (/까지$/.test(s)) return s + '는'; return s + (/월$|일$|늘$/.test(s) ? '은' : '은'); };

/* ---------- 판정 ---------- */
const VB = { surf: '타기', scuba: '들어가기', snorkel: '들어가기', freedive: '들어가기', balloon: '날기', paraglide: '날기', hike: '걷기', climb: '오르기', paddle: '타기' };
const SA = { surf: '서핑', coast: '파도', scuba: '다이빙', snorkel: '스노클링', freedive: '프리다이빙', balloon: '열기구', paraglide: '패러글라이딩', hike: '하이킹', climb: '암벽', stars: '별 보기', aurora: '오로라', paddle: '카약', whale: '고래', view: '전망', zip: '케이블카', castle: '고갯길', land_etc: '' };
const _v = new Map(), KNOWN = new Map();   // KNOWN: 이미 나온 판정(누른 순간 까는 화면이 그대로 씀)
const mapV = r => (r.shut ? { o: 'shut', t: r.text } : r.season ? { o: 'off', t: r.text, ev: r.ev } : r.kind === 'indoor' ? { g: 1, l: 2, in: 1, t: '', w: '', f: '' } : r.norec ? { o: 'na', t: '이 산의 지난 기록은 아직 준비하고 있습니다' } : r.nodata || !r.level ? { o: 'na', t: '이 날짜 예보를 준비하고 있습니다' } : { g: { 적기: 1, 가능: 1, 주의: 0, 불가: -1 }[r.level], l: r.level === '적기' ? 3 : 2, y: r.say?.list || '', t: r.text || '', w: r.why || '', f: r.facts || '', clim: r.clim, sp: r.split, near: r.near });
/* 창문 39곳은 미리 판정해 둔 결과를 씀(예보 실행 6시간마다, 9시간 넘으면 그 자리 판정) */
let _pw; const PW = () => (_pw ||= (async () => { for (const u of ['/api/pre?win=1', ...(/^localhost|^127/.test(location.hostname) ? ['/_dev/pre_win.json'] : [])]) { try { const q = await fetch(u); if (q.ok) { const j = await q.json(); if (j?.d && j.made > Date.now() - 9 * 36e5) return j.d; } } catch { /* 다음 */ } } return {}; })());
export async function PV(p, d = D()) { const v = await PV0(p, d); if (v.o !== 'na') KNOWN.set(`${p.id}|${d}`, v); return v; }
async function PV0(p, d) {
  if (p.big && p.ox == null && !shutOn(p.cx, d)) { const w = (await PW())[d]?.[p.id]; if (w) return mapV(w); }
  const k = `${p.id}|${d}`; if (!_v.has(k)) _v.set(k, (p.lat == null ? Promise.resolve({ o: 'na', t: '정확한 위치를 확인하고 있습니다' }) : judgePlace({ ...p }, d, p.zid).then(mapV)).catch(() => ({ o: 'na', t: '날씨를 불러오지 못했습니다' })));
  const v = await _v.get(k); if (v.o === 'na') _v.delete(k); return v.o === 'na' && p.lat < -60 ? { ...v, t: '남극은 아직 날씨 예보가 없습니다' } : v;   // 예보 격자가 남위 60도까지
}
// 여러 날을 골랐으면: 절반 이상이 GO면 GO, 절반 이상이 NO-GO면 NO-GO, 나머지는 주의(12-24. 전에는 6일 가운데 하루만 좋아도 GO였음)
export async function PR(p) {
  const ds = range(); if (ds.length < 2) return PV(p);
  const L = await Promise.all(ds.map(d => PV(p, d))), J1 = L.filter(v => !v.o); if (!J1.length) return L[0];
  const n = J1.length, c = k => J1.filter(v => v.g === k).length, g = c(1), x = c(-1), G = g * 2 >= n ? 1 : x * 2 >= n ? -1 : 0;
  const b = J1.find(v => v.g === G) || J1.slice().sort((p, q) => p.g - q.g)[0]; return { ...b, g: G, days: [g, n, x] };
}
const num = (s, re) => { const m = (s || '').match(re); return m && m[1]; };
const RS = (p, v) => {   // [짧게, 한 문장]
  if (v.o) return [{ off: v.ev ? '기간 아님' : '시즌 밖', shut: shutWord(v.t), na: '예보 전' }[v.o], v.t];
  if (v.in) return ['실내', '실내라 날씨와 상관없이 갈 수 있습니다'];
  if (v.days) { const s = RS(p, { ...v, days: null })[0]; if (v.g === -1 && v.days[2]) return [`NO-GO ${v.days[2]}일`, `NO-GO인 날이 ${v.days[1]}일 가운데 ${v.days[2]}일입니다`]; return [`${v.days[1]}일 가운데 ${v.days[0]}일`, v.days[0] ? `${v.days[1]}일 가운데 ${v.days[0]}일이 좋습니다` : `${v.days[1]}일 모두 조건이 걸립니다`]; }
  if (v.clim) { const n = num(v.f, /(\d+)%/); return [`갈 만한 날 ${n}%`, `지난 5년, 이맘때 갈 만했던 날이 ${n}%입니다`]; }
  if (v.y) return [v.y, v.y];   // 12-25: 장소 화면과 같은 해설(ui/say.js). 아래는 새 해설이 없는 옛 미리 계산에서만
  if (v.g === 0 && /파고 자료 없음|파고·수온 자료 없음/.test(v.w + v.t)) return ['파도 자료 없음', '파도 자료가 없어 현지 확인이 필요합니다'];
  const w = v.w + ' · ' + v.f, a = p.a, q = v.w.match(/(\d+)~(\d+)시/), r = v.w.match(/(\d+)시 (전|이후) 추천/), sea = num(w, /(?:파고|너울) ([\d.]+)m/), cl = num(w, /구름 (\d+)%/), wi = num(w, /바람 시속 (\d+)km/), gu = num(w, /돌풍 시속 (\d+)km/), ra = num(v.f, /비 (\d+)%/), vb = VB[a] || '보기';
  if (v.g === 1) {
    if (q) return [`${+q[1]}시부터 ${+q[2]}시까지`, `${+q[1]}시부터 ${+q[2]}시까지 ${vb} 좋습니다`];
    if (r) return r[2] === '전' ? [`${r[1]}시 전까지`, `${r[1]}시 전까지 ${vb} 좋습니다`] : [`${r[1]}시 이후`, `${r[1]}시 이후에 ${vb} 좋습니다`];
    if (sea && +sea < .1) return ['파도 거의 없음', '파도가 거의 없이 잔잔합니다'];
    if (sea) return [`파도 ${sea}m`, `파도가 ${sea}m라 ${vb} 좋습니다`];
    if (wi && +wi < 20) return [`바람 시속 ${wi}km`, `바람이 시속 ${wi}km로 잔잔합니다`];
    const fe = v.f.match(/체감 (-?\d+)~(-?\d+)°C/), ws = num(v.f, /바람 ([\d.]+)m\/s/); return [ra != null ? `비 ${ra}%` : '날씨 무난', [ra != null ? `비 ${ra}%` : '', fe ? (fe[1] === fe[2] ? `체감 ${fe[1]}°C` : `체감 ${fe[1]}~${fe[2]}°C`) : '', ws != null ? `바람 ${ws}m/s` : ''].filter(Boolean).join(', ') || '날씨가 무난합니다'];
  }
  const mm = num(v.w, /시간당 ([\d.]+)mm/); if (/뇌우|천둥|번개/.test(v.w)) return ['천둥·번개', '천둥·번개 예보가 있습니다'];
  if (v.g === -1 && mm && +mm >= .3) return [`비 ${mm}mm`, `비가 시간당 ${mm}mm 내립니다`];
  if (sea && +sea >= 1) return [`파도 ${sea}m`, `파도가 ${sea}m입니다`];
  if (a === 'sunset') { const c = Math.max(0, ...[...w.matchAll(/구름 (\d+)%/g)].map(x => +x[1])); if (c >= 50 && !(ra && +ra >= 50 && c < 80)) return [`구름 ${c}%`, `구름이 하늘을 ${c}% 덮습니다`]; }   // 낮은 구름 4%·중상층 100%면 많은 쪽이 이유
  if (/aurora|stars/.test(a) && cl && +cl >= 50) return [`구름 ${cl}%`, `구름이 하늘을 ${cl}% 덮습니다`];
  if (wi && +wi >= 25) return [`바람 시속 ${wi}km`, `바람이 시속 ${wi}km로 붑니다`];
  if (gu && +gu >= 20) return [`돌풍 시속 ${gu}km`, `돌풍이 시속 ${gu}km까지 붑니다`];
  if (ra && +ra >= 50) return [`비 ${ra}%`, `비 확률이 ${ra}%입니다`];
  const t = v.t.replace(/[.\s]+$/, ''); return [v.w.split(' · ').find(x => !/^일[몰출] /.test(x)) || t, /(니다|요)$/.test(t) ? t : `${t}입니다`];
};
/* 첫 화면에서만 쓰는 쉬운 말(12-24 대표 '겉은 쉽게, 속은 전문가답게'). 정확한 숫자는 장소·목록·비교 화면이 RS 로 그대로 보여 줌. 딱 맞는 말이 없으면 RS 를 그대로 씀 */
const CLW = n => (n >= 90 ? '거의 매일 좋습니다' : n >= 70 ? '좋은 날이 많습니다' : n >= 45 ? '좋은 날이 절반쯤입니다' : n >= 20 ? '어려운 날이 많습니다' : '거의 매일 어렵습니다');
const TOD = (s, e) => (e < s || s >= 20 ? '밤' : s >= 17 ? '저녁' : e - s >= 9 ? '온종일' : s < 12 && e <= 13 ? '오전' : s >= 12 && e > 16 ? '오후' : '낮');
const EZ = (p, v) => {   // [짧게, 한 문장]
  const R = RS(p, v), o = t => [t, t]; if (v.o || v.in || v.days) return R;
  if (v.clim) { const n = num(v.f, /(\d+)%/); return n == null ? R : [CLW(+n), R[1]]; }
  if (v.y || /자료 없음/.test(R[0])) return R;
  const s = R[0], a = p.a, vb = VB[a] || '보기', T = t => ({ 오전: ['오전이 좋습니다', `오전에 ${vb} 좋습니다`], 낮: ['낮이 좋습니다', `낮에 ${vb} 좋습니다`], 오후: ['오후가 좋습니다', `오후에 ${vb} 좋습니다`], 저녁: ['저녁이 좋습니다', `저녁에 ${vb} 좋습니다`], 밤: ['밤이 좋습니다', `밤에 ${vb} 좋습니다`], 온종일: ['온종일 좋습니다', `온종일 ${vb} 좋습니다`] })[t]; let m;
  if (v.g === 1) {
    if ((m = s.match(/^(\d+)시부터 (\d+)시까지$/))) return T(TOD(+m[1], +m[2]));
    if ((m = s.match(/^(\d+)시 전까지$/))) return +m[1] <= 13 ? T('오전') : R;
    if ((m = s.match(/^(\d+)시 이후$/))) return +m[1] >= 12 ? T(+m[1] >= 20 ? '밤' : +m[1] >= 17 ? '저녁' : '오후') : R;
    if (s === '파도 거의 없음') return ['바다가 잔잔합니다', R[1]];
    if ((m = s.match(/^파도 ([\d.]+)m$/))) return a === 'surf' ? o('파도가 타기 알맞습니다') : +m[1] <= .5 ? o('바다가 잔잔합니다') : o('파도가 세지 않습니다');
    if (/^바람 시속/.test(s)) return o('바람이 잔잔합니다');
    if ((m = s.match(/^비 (\d+)%$/))) {
      if (+m[1] > 20) return o(+m[1] <= 40 ? '비 올 가능성이 낮습니다' : '비가 조금 올 수 있습니다');
      const f = v.f.match(/체감 (-?\d+)~(-?\d+)°C/), w = num(v.f, /바람 ([\d.]+)m\/s/); return ['비 걱정 없습니다', f && +f[2] <= 0 ? '비 걱정은 없지만 춥습니다' : f && +f[2] >= 32 ? '비 걱정은 없지만 덥습니다' : w != null && +w < 5 ? '비 걱정 없고 바람도 약합니다' : '비 걱정 없습니다'];
    }
    return R;
  }
  if ((m = s.match(/^비 ([\d.]+)mm$/))) return /눈/.test(v.w + v.t) ? R : o(+m[1] >= 5 ? '비가 많이 옵니다' : '비가 옵니다');
  if ((m = s.match(/^파도 ([\d.]+)m$/))) return +m[1] >= (a === 'surf' ? 2 : 1.5) ? o('파도가 높습니다') : R;
  if ((m = s.match(/^구름 (\d+)%$/))) return o(v.g === -1 && +m[1] >= 80 ? '구름에 가려 안 보입니다' : '구름에 가릴 수 있습니다');
  if (/^바람 시속/.test(s)) return o('바람이 강합니다');
  if (/^돌풍 시속/.test(s)) return o('돌풍이 붑니다');
  if (/^비 \d+%$/.test(s)) return o('비 올 가능성이 높습니다');
  return R;
};
export const GT = v => (v.o ? `<span class="gt so">${{ off: v.ev ? '기간 아님' : '시즌 밖', shut: shutWord(v.t), na: '예보 전' }[v.o]}</span>` : v.g === 1 ? `<b class="gt${NR(v) ? ' nr' : ''}" data-noi18n>GO</b>` : v.g === -1 ? '<b class="gt no" data-noi18n>NO-GO</b>' : '<b class="gt so2 cu">주의</b>');
/* 이유 줄. 시즌이 아니면 판정은 그대로 두고 시즌을 옆에 적음(12-23) */
const SPL = v => (v?.sp && !v.o && !v.in && !v.days ? '<small class="sz">예보가 갈립니다</small>' : '');
const RSH = (p, v, k, F = RS) => { const t = E(F(p, v)[k]), sp = k ? SPL(v) + (v.g > -1 && !v.o && !v.days && mayShut(p.a, p.cc || String(p.zid || '').slice(0, 2), D(), p.prac) ? '<small class="sz">휴무일 수 있음</small>' : '') : ''; if (!k || v.o === 'off' || v.o === 'shut' || !(ssAt(p, D()) ?? (p.in1 || p.wa === '실내' || (p.a === 'museum' && p.in1 !== 0) ? 0 : inSeason(p.m, +D().slice(5, 7))))) return `<span>${t}</span>${sp}`; return `<span>${t}</span><small class="sz">${ssSay(p, seasonText(new Set((p.m || []).map(Number)))) || `시즌은 ${seasonText(new Set(p.m.map(Number)))}입니다`}</small>${sp}`; };
const KO = () => (window.__lang || 'ko') === 'ko';
/* 덜 찬 GO(12-28 대표 '완벽한 go와 불완전한 go'): 비·바람·구름처럼 하루 사이 바뀌는 조건에 여유가 적은 아랫단계 GO → 초록 밑줄이 짧음. 뜻은 목록 맨 위에 한 번만 */
const NR = v => !!(v && !v.o && !v.in && !v.days && !v.clim && v.g === 1 && v.l === 2 && v.near);
/* 앞으로 7일 글자(4만 곳 미리 판정에서): 새로 받는 것이 없음 */
const WKC = async p => { const P = await PRE(); if (!P) return null; const i = (IXV || LXV)?.pos?.get(p.id); if (i == null) return null; const L = Array.from({ length: 7 }, (_, k) => { const d = addD(D0(), k); return [d, P.d[d]?.[i] || '-']; }); return L.filter(x => x[1] !== '-').length > 4 ? L : null; };
/* 언제 GO 인지 한마디. 말 순서가 달라 다섯 말을 여기에 둠 */
const LGK = () => window.__lang || 'ko', WKL = { ko: null, en: { t: ['today', 'tomorrow'], one: d => `GO ${d} only`, nx: (d, r) => `GO ${r ? '' : 'on '}${d}`, no: 'No GO within 7 days', j: ', ' }, ja: { t: ['今日', '明日'], one: d => `${d}のみGO`, nx: d => `${d}にGO`, no: '7日以内にGOなし', j: '・' }, zh: { t: ['今天', '明天'], one: d => `仅${d} GO`, nx: d => `${d} GO`, no: '7天内无 GO', j: '、' }, es: { t: ['hoy', 'mañana'], one: d => `GO solo ${d}`, nx: (d, r) => `GO ${r ? '' : 'el '}${d}`, no: 'Sin GO en 7 días', j: ', ' } };
const dW = d => { const a = ahead(d); if (KO()) return { 0: '오늘', 1: '내일' }[a] || wd(d); return WKL[LGK()].t[a] || new Date(d + 'T12:00').toLocaleDateString({ zh: 'zh-CN' }[LGK()] || LGK(), { weekday: 'short' }); }, dL = L => { const a = L.map(dW); return KO() ? `${a.join('·')}${/^(오늘|내일)$/.test(a[a.length - 1]) ? '' : '요일'}` : a.join(WKL[LGK()].j); };
const dE = d => dL([d]).replace(/요일$/, '요일에');
const WKT = (v, L, d = D()) => {
  if (!L || MO || v.o || v.in || v.days || T().from !== T().to || !L.some(x => x[0] === d)) return ''; const C = L.map(([q, c]) => [q, q === d ? (v.g === 1 ? 'g' : 'h') : c]), G = C.filter(x => x[1] === 'g' && x[0] >= d).map(x => x[0]), W = WKL[LGK()];
  if (v.g === 1) return G.length <= 3 ? (W ? W.one(dL(G)) : `${dL(G)}만 GO`) : ''; const n = G.find(q => q > d); return n ? (W ? W.nx(dL([n]), ahead(n) < 2) : `${dE(n)} GO`) : W ? W.no : '7일 안에는 GO 없음';
};
/* 짧은 밑줄(대표) + 글자(Claude): 뜻을 따로 배우지 않아도 되게 그 GO 바로 밑에. 목록 맨 위 설명은 없앰(12-28) */
const MB = v => (NR(v) ? '<small class="mb">바뀔 수 있음</small>' : '');
const WKH = (v, L, no) => { const w = WKT(v, L); return w && w !== no ? `<small class="sz wk" data-noi18n>${w}</small>` : ''; };
const gc = v => (v.o ? 'o' : v.g === 1 ? 'g' : v.g === -1 ? 'x' : 'h');
const rk = v => (v.o ? { na: -2, off: -3 }[v.o] : v.g * 2 + (v.l === 3 ? .5 : v.in ? -.5 : 0));
// 하루 날씨 한 줄(도시용): 예보가 닿으면 비 확률·낮 기온, 아니면 지난 5년 기록
async function dayOf(c, d = D()) {
  if (ahead(d) > 15 || MO) { const m = +d.slice(5, 7), x = c.cl ? c.cl[m - 1] : null; return x == null ? null : { clim: x, tx: c.t?.[m - 1] }; }
  const fc = await forecast(c.lat, c.lon, false, '', c.zk || ''); if (!fc?.raw) return null;
  const w = dayExt(fc.raw, d); if (!w) return null; if (w.ext) return w;
  let pp = 0, any = 0; fc.time.forEach((t, i) => { if (t.startsWith(d) && +t.slice(11, 13) >= 8 && +t.slice(11, 13) <= 20) { any = 1; pp = Math.max(pp, fc.raw.v.pop?.[i] ?? 0); } });
  return any ? { pp: Math.round(pp), ...w } : null;
}
const dKey = d => d.split('-').map(Number).join('-');   // 엔진의 날짜 열쇠는 '2027-1-1' 꼴(0 없음)
const dayExt = (raw, d) => { const k = dKey(d), w = dayWx(raw, k); if (w) return w;
  const L = raw.__ext ||= extDays(raw, new Set(Array.from({ length: 9 }, (_, i) => dKey(new Date(Date.now() + (raw.offset || 0) * 1e3 + i * 864e5).toISOString().slice(0, 10))).filter(q => dayWx(raw, q)))), e = L.find(q => q.label.key === k); return e ? { ...e, ext: 1 } : null; };
const dayTxt = x => (!x ? '예보를 준비하고 있습니다' : x.clim != null ? `갈 만한 날 ${x.clim}%` : x.ext ? `${x.word}, 낮 ${x.tmax}°C` : x.kind === 'snow' ? `눈 ${x.pp}%, 낮 ${x.tmax}°C` : `비 ${x.pp}%, 낮 ${x.tmax}°C`);
const dayG = x => (!x ? 0 : x.clim != null ? (x.clim >= 70 ? 1 : x.clim >= 45 ? 0 : -1) : x.ext ? (x.rain >= 5 ? -1 : x.rain < 1 && x.tmax >= 8 ? 1 : 0) : x.pp >= 70 ? -1 : x.pp <= 30 && x.tmax >= 8 && x.wind <= 9 ? 1 : 0);

/* ---------- 4만 곳 미리 판정(.github/wx/pre_all.mjs, 예보가 새로 나올 때마다) : 곳 수·고르기·순서에만 씀. 보이는 카드는 그 자리에서 다시 정확히 판정 ---------- */
/* 원본만(목록 없이): 첫 화면 창문은 이것만 기다림(12-25, 느린 통신에서 4만 곳 목록을 기다리다 시간이 넘어가던 것) */
let _raw = null, _rawH = 0; const PRAW = () => { const H = Math.floor(Date.now() / 36e5); if (_raw && _rawH === H) return _raw; _rawH = H; return (_raw = (async () => { for (const u of ['/api/pre?all=1', '/data/nh/pre0.json']) { try { const q = await fetch(u); if (q.ok) { const j = await q.json(); if (j?.n && j.d && j.h && (u[1] === 'a' || Date.now() - j.made < 1296e5)) return j; } } catch { /* 다음 */ } } return null; })()); };
let _pre, _preH = 0; const PRE = () => { const H = Math.floor(Date.now() / 36e5); if (_pre && H !== _preH) { _pre = null; _st.clear(); KNOWN.clear(); } _preH = H; return (_pre ||= (async () => {   // '오늘'은 남은 시간만 보고 판정 → 시각이 바뀌면 다시 받음(12-24)
     // R2 판정이 없으면 같이 올린 임시 판정(data/nh/pre0.json, 만든 지 36시간 안일 때만)
  { try { const j0 = await PRAW(); if (j0) { const j = { ...j0, d: { ...j0.d } }; { const X = await LT(); if (X.pv && j.h === X.pv[1] && j.n === X.pv[0]) { if (X.dl) { const no = new Set(X.dl); for (const k in j.d) j.d[k] = [...j.d[k]].filter((_, i) => !no.has(i)).join(''); } for (const k in j.d) j.d[k] = (j.d[k] + (j.nw?.h === X.h ? j.nw.d[k] || '' : '')).padEnd(X.r.length, '-'); if (X.ch && j.ch !== `${X.h}/${X.ch.length}` && !j.kr?.endsWith(`/${X.h}/${X.ch.length}`)) /* 12-26 피클: 바뀐 곳을 다시 판정해 둔 것을 못 알아보고 '예보 없음'으로 지우던 것 */ for (const k in j.d) { const a = [...j.d[k]]; for (const i of X.ch) a[i] = X.r[i][6] & 4096 ? 'i' : '-'; j.d[k] = a.join(''); } j.h = X.h; j.n = X.r.length; } return j; } } } catch { /* 다음 */ } } return null; })()); };
const CONT = [['asia', '아시아'], ['europe', '유럽'], ['namerica', '북·중미·카리브'], ['samerica', '남미'], ['mideast', '중동'], ['africa', '아프리카'], ['oceania', '오세아니아·태평양'], ['antarctica', '남극']];
const _st = new Map();
const CXS = (X, s, d) => { if (!s || !X.cx) return s; const a = [...s]; for (const i in X.cx) if (shutOn(X.cx[i], d)) a[i] = 'c'; return a.join(''); };   // 미리 해 둔 판정 위에 휴무(c)를 덮음
/* 여러 날(12-24): 전에는 날짜를 여러 날로 잡으면 판정 없이 후보만 늘어놓아 'GO인 곳'과 'NO-GO인 곳'이 똑같았음 → 날마다의 판정을 합침. 절반 이상이 GO면 GO, 절반 이상이 NO-GO면 NO-GO(PR 과 같은 뜻). w 는 그 판정인 날 수 */
const MIXD = L => { const n = L[0].length, w = new Uint8Array(n), o = new Array(n); for (let i = 0; i < n; i++) { const c = { g: 0, i: 0, h: 0, x: 0, s: 0, c: 0 }; for (const s of L) if (s[i] in c) c[s[i]]++; const j = c.g + c.i + c.h + c.x, q = (c.g + c.i) * 2 >= j ? (c.g ? 'g' : 'i') : c.x * 2 >= j ? 'x' : 'h'; o[i] = j ? q : c.s ? 's' : c.c ? 'c' : '-'; w[i] = q === 'x' ? c.x : c.g; } return [o.join(''), w]; };
/* 이 화면에서 이미 다시 본 판정이 있으면 그 글자, 없으면 미리 해 둔 글자: 지역·비교가 같은 수를 말하게(12-24) */
const codeOf = (X, S, p) => { const r = range(), v = !MO && r.length === 1 && KNOWN.get(`${p.id}|${r[0]}`); return v && v.o !== 'na' ? (v.o === 'shut' ? 'c' : v.o === 'off' ? 's' : v.in ? 'i' : gc(v)) : S.s?.[X.pos.get(p.id)] || '-'; };
async function STAT(d = MO ? D() : range().join(), lt = 0) { PRE(); const k9 = lt && !IXV && !ixq ? `l${d}` : d;   // lt: 작은 목록으로 셈(첫 화면·비교). 지역 번호표(zk)가 달라 따로 담아 둠
    // {code(i), a:{종목:[g,h,x,전체]}, k:{대륙:[…]}, t:[…]} — 자료가 없으면 null
  if (_st.has(k9)) return _st.get(k9); const [X, P, C] = await Promise.all([lt ? LT() : IDX(), PRE(), CTRY()]), ok = P && P.n === X.r.length && P.h === X.h, L = ok ? d.split(',').filter(q => P.d[q]).map(q => CXS(X, P.d[q], q)) : [], [s, w] = L.length > 1 ? MIXD(L) : [L[0] || null, null];
  const co = Object.fromEntries(C.map(c => [c.code, CONT.find(k => k[1] === c.cont)?.[0] || ''])), zk = X.z.map(z => co[z[1]]), o = { s, zk, w, lt: X.lt, nd: L.length, a: {}, k: {}, t: [0, 0, 0, 0, 0] };
  X.r.forEach((q, i) => { const c = { g: 0, i: 0, h: 1, x: 2 }[s?.[i]], A = o.a[X.a[q[3]]] ||= [0, 0, 0, 0, 0], K = o.k[zk[q[2]]] ||= [0, 0, 0, 0, 0]; const ii = s?.[i] === 'i', out = ii && OUTA.has(X.a[q[3]]); for (const t of [A, K, o.t]) { t[3]++; if (ii) t[4]++; if (c != null && !(out && t === A)) t[c]++; } });   /* 12-25: 활동별 수에서만 실내를 빼고, 전체·대륙 수에는 넣음(찾기 목록과 같게) */
  o.a.dive = DIVE.reduce((n, k) => n.map((x, i) => x + (o.a[k]?.[i] || 0)), [0, 0, 0, 0, 0]); _st.set(k9, o); return o;
}
const NN = n => Number(n || 0).toLocaleString();
const CAND = m => J(`/data/world/index/cand/${p2(m)}.json`).catch(() => ({}));

/* ---------- 화면 뼈대 ---------- */
let ROOT = null, RUN = 0;
const css = () => { if (!document.getElementById('nh-css')) { const l = document.createElement('link'); l.id = 'nh-css'; l.rel = 'stylesheet'; l.href = `/css/nh.css?v=${VQ}`; document.head.append(l); return new Promise(r => { l.onload = l.onerror = r; setTimeout(r, 1500); }); } };
export const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
export function stop() { RUN++; document.querySelector('.nhfly')?.remove(); document.querySelector('.nhov')?.remove(); document.body.classList.remove('nh-on', 'nh-home', 'nm-on', 'nh-cov', 'nh-unc'); try { MAP?.remove(); } catch { /* */ } MAP = null; }
/* 새 지도(js/ui/nm.js): 여기 있는 자료·판정·줄 그리기를 넘겨줌 */
async function MAPP(run, x) {
  const { mapPage } = await import('./nm.js?v=20270101011900'); if (run !== RUN) return;
  await mapPage(run, { ROOT, E, I, J, VQ, alive: r => r === RUN, isDark, lib, IDX, PRE, CTRY, ZONES, D, DL, NN, CXS, ahead, wd, wide, calm, say, row, wire, fromIdx, nameOf, thumb, keep: m => { MAP = m; }, setDay: d => { MO = 0; setTrip({ from: d, to: d }); }, search: f => searchSheet(null, null, f) }, x);
}
/* 둘러보기(js/ui/ex.js): 취향·나라 탭과 묶음, 내 취향. 종목 탭은 아래 ACTSP */
async function EXP(run, x, y) {
  const m = await import('./ex.js?v=20270101011900'); if (run !== RUN) return; if (x === 'sport') return ACTSP(run, m);
  await m.explore(exCtx(run), x, y);
}
const exCtx = run => ({ card, wireN: wire, ROOT: () => ROOT, E, I, J, VQ, alive: () => run === RUN, IDX, PRE, CTRY, CITY, CONT, CXS, D, D0, MO: () => MO, NN, wide, calm, say, sheet, fromIdx, nameOf, thumb, PV, OUTA, RS: EZ, km, setDay: d => { MO = 0; setTrip({ from: d, to: d }); } });
/* 첫 화면의 취향 칸. 로그인해서 계정 취향이 들어오면(gonogo:taste) 다시 그림 */
/* 2027 새해(12-29): 1월 2일이 지나면 스스로 안 부름 */
const NYON = () => Date.now() < Date.UTC(2027, 0, 2, 12);
async function NYP(run) { const m = await import('./ny.js?v=20270101011900'); if (run === RUN) await m.page(exCtx(run)); }
const TASTE = async run => { const el = ROOT?.querySelector('#nh-me'); if (!el) return; try { const m = await import('./ex.js?v=20270101011900'); if (run === RUN) await m.homeRow(exCtx(run), el, DL()); } catch (e) { console.warn('taste', e); } };
addEventListener('gonogo:taste', () => { if (ROOT?.querySelector('#nh-me')) TASTE(RUN); });
/* 내 여행(js/ui/tp.js): 앨범 둘(좋아요·배낭)과 여행 계획 */
async function TRIPSP(run, x, y) {
  const [{ tripPage }] = await Promise.all([import('./tp.js?v=20270101011900'), ...tpCss()]); if (run !== RUN) return;
  await tripPage({ ROOT, E, I, J, VQ, alive: () => run === RUN, isDark, lib, IDX, D0, addD, ahead, wd, dTxt, calm, say, wire, card, fromIdx, nameOf, thumb, PV, GT, RS, sheet, dayRange, searchSheet, tzOf: async p => (await forecast(p.lat, p.lon, false, '', p.zid || ''))?.raw?.offset, keep: m => { MAP = m; } }, x, y);
}
/* 12-25 대표 '어디든 말고 검색으로, 나도 1~2초 얼탐': 돋보기 붙은 검색창 하나 + 날짜 단추. 찾기 화면에서만 친 말을 보여 줌(첫 화면에 옛 검색어가 남던 것) */
const pageBar = () => { const q = /^#\/find/.test(location.hash) && F.q; return `<div class="sr"><button class="qsb${q ? ' on' : ''}" data-nh="search">${I('magnifying-glass')}<span${q ? ' data-noi18n' : ''}>${q ? E(window.__tr?.(q) || q) : '도시, 장소, 하고 싶은 것'}</span></button><button class="dsb" data-nh="when" aria-label="날짜 고르기">${I('calendar-blank')}<b>${WS()}</b></button></div>`; };
const HEAD = (t, l, href, n) => `<div class="hd"><h2>${t}${n != null ? ` <small class="cnt">${n}</small>` : ''}</h2>${l ? `<a class="lk" href="${href}">${l}</a>` : ''}</div>`;
export async function render(host, r, x, y) {
  stop(); preN = 0; preS = 0; preP = 0; const run = RUN; ROOT = host; if (r !== 'find' && r !== 'act') KEEP = false; document.body.classList.add('nh-on'); document.body.classList.toggle('nh-home', !r);
  host.className = `nh${isDark() ? ' dk' : ''}`; await css(); if (run !== RUN) return;
  const f = { '': HOME, find: FIND, acts: EXP, act: ACT, go: GO, vs: VS, paper: PAPER, newyear: NYP, m: MAPP, trips: TRIPSP, compare: CMPP }[r || ''] || HOME;
  try { await f(run, x && decodeURIComponent(x), y && decodeURIComponent(y)); } catch (e) { console.warn('nh', e); if (run === RUN) host.innerHTML = `<div class="sec nar"><h1>화면을 불러오지 못했습니다</h1><p class="sub">인터넷 연결을 확인하고 다시 눌러 주세요</p><button class="bt" data-nh="again">다시 불러오기</button></div>`; }
}
const again = () => { KEEP = true; dispatchEvent(new Event('nh:again')); };

/* ---------- 장소 열기: 예전 자세히 보기 화면으로 ---------- */
let opening = '';
const LOC = (id, nw) => J(`/data/world/index/loc/${id.slice(1, 3)}.json?v=20270101011900`, nw).then(m => m[id]);
/* 12-26 피클 G1: 지역을 옮긴 곳이 다시 온 손님에게 안 열리던 것(폰에 남은 옛 위치 색인으로 옛 지역 파일을 엶) → 못 찾으면 색인과 지역 파일을 새로 받아 한 번 더 */
const findP = async id0 => { for (const nw of [0, 1]) { const L = await LOC(id0, nw); if (!L) { if (nw) throw 'none'; continue; } const id = L[3] || id0, list = await J(`/data/world/pt/${L[0]}/${L[1]}.json?v=20270101011900`, nw).catch(e => { if (nw) throw e; return []; }), p = list.find(q => q.id === id); if (p) return { L, id, p }; } throw 0; };
export const notFound = () => setTimeout(async () => { await searchSheet(); document.querySelector('.nhov .fi')?.insertAdjacentHTML('beforebegin', '<p class="sub nf0">장소를 찾을 수 없습니다. 이름으로 찾아 주십시오</p>'); }, 500);
/* 같은 곳을 합쳐 없어진 옛 번호(12-25)가 내 여행·좋아요·배낭에 남아 있으면 남은 곳 번호로 바꿔 둠 */
const moveOld = X => { if (!X.mv) return; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), v = localStorage.getItem(k); if (!v || v.length > 4e5 || !/w[0-9a-f]{8}/.test(v)) continue; const n = v.replace(/w[0-9a-f]{8}/g, w => (X.mv[w] != null ? X.r[X.mv[w]][0] : w)); if (n !== v) localStorage.setItem(k, n); } } catch { /* 저장소를 못 쓰는 브라우저 */ } };
const warmed = new Set();
/* 미리 받기: 창문이 뜬 뒤 한가할 때, 그리고 손가락이 닿는 순간 */
export async function warm(id, wx) {   // wx: 누를 것 같은 곳(마우스를 올림·손가락이 닿음)은 날씨까지 먼저 받음
  if (wx && !warmed.has(id + 'w')) { warmed.add(id + 'w'); wxOf(id).catch(() => warmed.delete(id + 'w')); }
  if (warmed.has(id)) return; warmed.add(id);
  try { ZONES(); CTRY(); J(`/data/world/index/srckind.json`).catch(() => {}); const L = await LOC(id); if (!L) return; const [cc, zid] = L; J(`/data/world/pt/${cc}/${zid}.json?v=20270101011900`).catch(() => {}); const k = await import('../engine/wpack.js?v=20270101011900'); k.zoneStory(zid); k.placePrac(zid, id); } catch { warmed.delete(id); }
}
const wxOf = async (id, pic = 1) => { const L = await LOC(id); if (!L || !window.__loadPlace) return; if (L[3]) id = L[3]; const [l, m] = await Promise.all([J(`/data/world/pt/${L[0]}/${L[1]}.json?v=20270101011900`), import('./map.js?v=20270101011900')]), p = l.find(q => q.id === id); if (p?.lat == null) return; if (pic) bigOf(p); await window.__loadPlace(m.worldToOld(p, '', '').place); READY.add(id); };
const READY = new Set();   // 날씨까지 받아 둔 곳
/* 화면에 0.7초 넘게 보인 창문·카드는 누르기 전에 날씨까지 받아 둠(12-23 대표 '아직 버퍼링 걸리는데?'). 폰 통신이 막히지 않게 두 곳씩, 한 화면에 12곳까지. 이야기 파일은 크니 누를 때 받음 */
let preN = 0, preB = 0, preS = 0, preP = 0;   /* preP: 큰 사진까지 미리 받는 곳은 넷까지(12-28 장소 화면과 같은 큰 폭으로 받게 되어 곳 수를 줄임) */ const preQ = [], preT = new Map();
const preGo = () => { while (preB < 2 && preQ.length && !opening && !jq.length) { const id = preQ.shift(); if (READY.has(id) || warmed.has(id + 'w')) continue; preB++; warmed.add(id + 'w'); Promise.race([wxOf(id, preP++ < 4), new Promise((_, n) => setTimeout(n, 9000))]).then(() => { if (preS++ < 4) warm(id); }).catch(() => warmed.delete(id + 'w')).finally(() => { preB--; preGo(); }); } };
const preIO = typeof IntersectionObserver === 'undefined' || navigator.connection?.saveData ? null : new IntersectionObserver(es => es.forEach(e => { const id = e.target.dataset.preId; clearTimeout(preT.get(id)); if (e.isIntersecting && preN < 12 && !READY.has(id)) preT.set(id, setTimeout(() => { preIO.unobserve(e.target); if (preN++ < 12) { preQ.push(id); preGo(); } }, 700)); }), { threshold: .6 });
const preSee = (el, id) => { if (!preIO || !el || !id || el.dataset.preId === id) return; el.dataset.preId = id; preIO.observe(el); };
/* 창문·카드에서 보던 사진이 장소 화면에서도 첫 사진(12-23 대표 '눌렀더니 다른 사진으로 바뀜') */
const winPh = (W, p) => { const w = W?.win?.[p.id]; if (!w?.pg || w.u) return p; return { ...p, ph: [{ u: `/img/nh/${p.id}.jpg`, by: w.by, lic: w.lic, pg: w.pg }, ...(p.ph || []).filter(x => x.pg !== w.pg)] }; };
const bigOf = p => { const w = IX.get(p.id), u = w?.big && !w.u ? w.big : heroOf(p); if (u) { const i = new Image(); i.fetchPriority = 'low'; i.src = u; } return u; };
/* 누른 순간 까는 화면(12-23 대표 '사진 하나 나오고 한참 있다가 판정'): 이미 아는 판정을 장소 화면과 같은 자리에 바로 보여 줌. 사진은 큰 것으로 */
const phFill = async p => { if (!p.ph && p.ix != null) { try { const L = await J(`/data/nh/ph/${Math.floor(p.ix / 200)}.json?v=${VQ}`), u = L[p.ix % 200]; if (u) p.ph = thumb(u, Math.max(p.pw || 330, 330)); } catch { /* 사진 없이 */ } } return p; };
/* 12-25: 이름을 모르는 곳은 덮개를 깔지 않음('12월'만 뜨던 빈 화면). 판정은 진짜가 있으면 진짜, 없으면 같은 식으로 미리 계산해 둔 것을 처음부터 보여 줌 */
const cover = id => {
  const p = IX.get(id); if (!p?.n) return null; const src = p?.ph || '', o = document.createElement('div'), bar = document.querySelector('#app .bar')?.offsetHeight || 56, tab = document.querySelector('#app .tabbar'), tr = tab?.getBoundingClientRect(), th = tr && tr.height && tr.top > innerHeight / 2 ? tab.offsetHeight : 0;
  o.className = `nhopen${isDark() ? ' dk' : ''}`; o.style.cssText = `top:${bar}px;bottom:${th}px`; o.setAttribute('role', 'status'); o.setAttribute('aria-label', '여는 중');
  const pc = PCW(), c = ROOT?.querySelector(`[data-pt="${id}"][data-c]`)?.dataset.c;
  {   // 12-24 폰·PC 모두: 새 장소 화면(큰 사진 위 판정, js/ui/vd.js heroHtml)과 같은 부품·같은 자리
    if (pc) o.classList.add('pcv'); else o.style.top = '62px';   // 장소 화면 위 막대 높이(첫 화면 막대와 3px 다름)
    const W = v => (v?.o ? [{ off: v.ev ? '기간 아님' : '시즌 밖', shut: shutWord(v.t), na: '' }[v.o] || '', 'off'] : v ? [v.g === 1 ? 'GO' : v.g === -1 ? 'NO-GO' : '주의', v.g === 1 ? 'go' : v.g === -1 ? 'nog' : 'cau'] : ['', '']), C = k => ({ g: ['GO', 'go'], i: ['GO', 'go'], h: ['주의', 'cau'], x: ['NO-GO', 'nog'], s: ['시즌 밖', 'off'], c: [EVP(p) ? '기간 아님' : '휴무', 'off'] }[k] || ['', '']);
    /* 12-24 대표 '주의가 떴다가 NO-GO 로 바뀜, 위치도 다름': 이미 나온 판정만 보여 주고, 미리 계산한 것뿐이면 글자 자리만 비워 둠(보이는 판정은 진짜 하나) */
    const known = !MO && T().from === T().to && KNOWN.get(`${id}|${D()}`), night = /^(stars|aurora)$/.test(p?.a || ''), cl = w => (w.length > 5 ? ' s3' : w.length > 3 ? ' s2' : ''), f0 = T().from, a0 = ahead(f0), dl = a0 === 0 ? '오늘' : a0 === 1 ? '내일' : `${dTxt(f0)} ${wd(f0)}요일`, S1 = !MO && T().from === T().to; const eve = S1 && a0 === 0 && !night && p.lon != null && (l => l.toISOString().slice(0, 10) !== D0() || l.getUTCHours() >= 17)(new Date(Date.now() + p.lon * 24e4)) || (() => { try { return !!JSON.parse(sessionStorage.getItem('ac:od') || '{}')[id]; } catch { return false; } })();   // 장소 화면은 고른 첫날을 엶 → 같은 날짜로(달로 고르면 '12월'이라고 뜨다가 날짜로 바뀌던 것)
    const go = ([w, k], hide) => { const e = o.querySelector('.vgo'); if (e && w) e.outerHTML = `<p class="vgo ${k}${cl(w)}${hide ? ' ht' : ''}"${hide ? ' aria-hidden="true"' : ''}${/GO/.test(w) ? ' data-noi18n' : ''}><span>${w}</span></p>`; };
    o.innerHTML = `<section class="vhero${src || p?.big || (RW(id)?.[6] >> 14 & 7) ? '' : ' nop'}"><div class="slides"><span class="slide im">${src ? `<img src="${E(src)}" alt=""${focusOf(id) ? ` style="object-position:${focusOf(id)}"` : ''}>` : ''}</span></div><div class="vt"><h2 data-noi18n>${p?.n ? E(placeName(p.n)) : ''}</h2><p class="vat"${eve ? ' style="visibility:hidden"' : ''}><span>${/^(오늘|내일)$/.test(dl) ? `${dl}${night ? ' 밤' : ''}은` : `${dl}${/일$|주말$/.test(dl) ? '은' : ''}`}</span></p><p class="vgo ht"><span>GO</span></p><div class="vsay"></div></div></section><div class="vmeta"><p>${p?.n ? [...new Set([p.zn, p.cn])].filter(Boolean).map(x => `<span>${E(x)}</span>`).join(' · ') : ''}</p></div><div class="vwait" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>`; document.body.append(o);
    if (eve) { /* 글자 자리만 */ } else if (known) go(W(known)); else if (c && S1) go(C(c)); else Promise.all([IDX(), STAT()]).then(([X, S]) => { X.pos ||= new Map(X.r.map((q, i) => [q[0], i])); const k = C(S.s?.[X.pos.get(id)]); if (o.isConnected && !o.classList.contains('out')) go(k, S1 ? 0 : 1); }).catch(() => {});
    if (!src) phFill(p).then(() => { const im = o.querySelector('.im'); if (p.ph && im && !im.firstElementChild) im.innerHTML = `<img src="${E(p.ph)}" alt=""${focusOf(id) ? ` style="object-position:${focusOf(id)}"` : ''}>`; });
    if (p?.big && !p.u) sharp(o, p.big); return o;
  }
};
const sharp = (o, u) => { if (!u || o.dataset.b) return; o.dataset.b = u; const i = new Image(); i.alt = ''; i.src = u; { const q = o.querySelector('.im img')?.style.objectPosition; if (q) i.style.objectPosition = q; } i.decode().then(() => { const im = o.querySelector('.im'); if (im) im.firstElementChild ? im.firstElementChild.replaceWith(i) : im.append(i); }).catch(() => {}); };
const PCW = () => innerWidth >= 1100;   // 장소 화면이 두 칸이 되는 폭(app.js A7PC)
const phN = id => { const r = RW(id); return r ? Math.max(1, r[6] >> 14 & 7) : 1; };   // 장소 화면 사진 수(색인에 있음)
/* 장소 화면이 실제로 쓰는 큰 사진 주소. 폭까지 같아야 두 번 받지 않음(12-28) */
const heroOf = p => { const u = worldToOld(p, '', '').photos[0]?.url; return u ? heroUrl(u) : ''; };
/* 장소 자료를 찾는 동안 나란히 받아 둘 것(12-28 '첫 방문이 느림': 하나 받고 다음 것을 받느라 날씨와 사진이 맨 뒤에 있었음) */
const preAll = () => { ZONES().catch(() => {}); CTRY().catch(() => {}); WIN().catch(() => {}); loadSS(); loadBig(); warmRules(); window.__warmVD?.(); import('./doing.js?v=20270101011900').catch(() => {}); };
let HI = null;   // 받는 중인 큰 사진(놓치지 않게 들고 있음)
/* 장소를 아는 순간: 큰 사진·날씨·이야기·운영 정보를 한꺼번에. 밖에서 바로 들어왔으면 이름과 사진을 먼저 그려 둠(app.js __early) */
const preOf = (id, p, cc, zid, still) => {
  if (p.lat == null) return; const u = heroOf(p); if (u) { HI = new Image(); HI.fetchPriority = 'high'; HI.src = u; }
  window.__loadPlace?.(worldToOld(p, '', '').place).catch(() => {}); zoneStory(zid); placePrac(zid, id); worldSrcKinds(p).catch(() => {}); import('./doing.js?v=20270101011900').then(m => m.hostOf(id)).catch(() => {}); window.__warmVD?.(cc);
  (async () => { await window.__i18nReady; const [zs, cs] = await Promise.race([Promise.all([ZONES(), CTRY()]), wait(60).then(() => [[], []])]); if (!still()) return;   /* 지역 이름이 늦으면 이름과 사진부터 */ const o = worldToOld(p, cs.find(c => c.code === cc)?.n || '', zs.find(z => z[0] === zid)?.[2] || ''); window.__early?.(o.place, o.photos); })().catch(() => {});
};
const shown = async small => {   // 장소 화면이 그려질 때까지. 큰 사진이 아직이면 그 자리에 이미 받은 작은 사진을 깔아 둠(회색·흰 칸이 안 보임)
  const t0 = performance.now(), left = () => performance.now() - t0 < 15000; let im = null;   // 12-23: 2.6초가 지나면 걷혀서 느린 통신에서 빈 화면이 보였음 → 내용이 나올 때까지
  while (left()) { const d0 = document.querySelector('#app #d'), d = d0?.querySelector('[data-early]') ? null : d0; /* 미리 그린 사진·이름은 아직 '다 그려진 것'이 아님 */ im = d?.querySelector('.slides img,.dgrid7 .big img,.pgrid .big img'); if (im || d?.querySelector('.verdict,.pt-block,.a7d') || document.querySelector('#app .nh h1') || !/^#\/detail\//.test(location.hash) || (d?.firstElementChild && !d.querySelector('.skel-wait') && performance.now() - t0 > 400)) break; await wait(25); }
  if (!im) { await wait(60); im = document.querySelector('#app #d .slides img,#app #d .dgrid7 .big img'); }
  if (im) { if (small) im.style.background = `center/cover no-repeat url("${small}")`; await Promise.race([im.decode().catch(() => {}), wait(small ? 350 : 1200)]); }
  await new Promise(r => { requestAnimationFrame(() => requestAnimationFrame(r)); setTimeout(r, 120); }); return im;
};
/* 장소에서 뒤로 오면 보던 목록을 그대로 다시 붙임(다시 그리느라 비었다가 채워지던 것) */
let BACK = null;
const sig = () => [D(), MO, window.__lang || 'ko', isDark(), innerWidth > 899].join('|');
const mark = () => { const h = location.hash || '#/'; BACK = ROOT?.isConnected && /^#\/(find|acts?|$)/.test(h) ? { h, root: ROOT, run: RUN, y: scrollY, s: sig(), keep: { ...F } } : null; if (BACK) try { history.scrollRestoration = 'manual'; } catch { /* */ } };
export function backTo(h) {
  const b = BACK; if (!b || b.h !== (h || '#/') || b.s !== sig()) return null; BACK = null;
  return host => { stop(); RUN = b.run; ROOT = b.root; Object.assign(F, b.keep); const w0 = ws; host.replaceWith(b.root); cenW(w0); b.root.querySelectorAll('.hrt').forEach(e => { const on = isMine(e.dataset.hrt); e.classList.toggle('y', on); e.setAttribute('aria-pressed', on); }); document.body.classList.add('nh-on'); document.body.classList.toggle('nh-home', !/^#\/./.test(b.h)); b.root.querySelectorAll('.ld').forEach(e => e.classList.remove('ld')); scrollTo(0, b.y); requestAnimationFrame(() => scrollTo(0, b.y)); setTimeout(jGo, 200); };
}
/* 장소 사진 한 장(알림함 카드, 12-25). 없으면 빈 글 */
export async function photoOf(id) { const X = await IDX(), i = X.pos.get(id); if (i == null) return null; const p = await phFill(fromIdx(X, i)); return p.ph ? { u: p.ph, at: focusOf(id) || '' } : null; }
/* 장소 하나의 자료만(알림 창·알림 보내는 작업이 새 장소를 알아보게, 12-23) */
export async function placeOf(id) { const r = await findP(id).catch(e => { if (e === 'none' || e === 0) return null; throw e; }); return r ? { ...r.p, zid: r.L[1], cc: r.L[0] } : null; }
export async function openPlace(id, sh, rep) {   // sh: 눌렀던 찾기 창
  if (opening === id) return; opening = id; mark(); const cv = cover(id), y0 = scrollY; if (cv) sh?.remove(); preAll();
  const off = () => { if (!cv) return; cv.classList.add('out'); setTimeout(() => cv.remove(), 140); };
  try {
    let r; try { r = await findP(id); } catch (e) { if (navigator.onLine && !/^w[0-9a-f]{8}$/.test(id)) throw 'none'; throw e; } const id0 = id; id = r.id;
    const [cc, zid] = r.L, p = winPh(await WIN().catch(() => null), r.p); preOf(id, p, cc, zid, () => opening === id0);
    if (cv && p.ph?.[0]?.u) sharp(cv, heroOf(p));
    const [zs, cs, m] = await Promise.all([ZONES(), CTRY(), import('./map.js?v=20270101011900'), window.__i18nReady]);
    if (!await m.openWorldDetail(p, cs.find(c => c.code === cc)?.n || '', zs.find(z => z[0] === zid)?.[2] || '', cc, zid, rep)) m.goHash(`#/go/${zid}`);
    if (!cv) { if (sh) { await shown(''); sh.remove(); } return; }
    const im = await shown(cv.querySelector('img')?.src), a = im?.getBoundingClientRect(), b = cv.querySelector('.im').getBoundingClientRect(); if (a && Math.abs(a.top - b.top) > 3) cv.remove();
    /* Fable 피드백: 처음 보여 준 판정(미리 계산)과 방금 예보로 낸 판정이 다르면 조용히 바꾸지 않고 알림 */
    { const n = document.querySelector('#app #d .vhero .vgo')?.textContent, q = cv.querySelector('.vgo:not(.ht)')?.textContent; if (n && q && n !== q && /GO|주의/.test(q)) say('방금 나온 예보로 다시 판정했습니다'); }
    { const n = document.querySelector('#app #d .vhero .vt'), q = cv.querySelector('.vt'), dy = n && q ? n.getBoundingClientRect().top - q.getBoundingClientRect().top : 0; if (Math.abs(dy) > 1 || (n && q && n.querySelector('.vgo')?.textContent !== q.querySelector('.vgo:not(.ht)')?.textContent && q.querySelector('.vgo:not(.ht)'))) q.style.visibility = 'hidden'; }   // 글 높이가 다르면 두 겹으로 보이지 않게 임시 글만 먼저 걷음   // 경고 띠 때문에 사진 자리가 다르면 겹쳐 보이지 않게 바로 걷음
  } catch (e) { if (e === 'none') { sh?.remove(); location.replace('#/'); notFound(); return; } scrollTo(0, y0); if (rep) history.back(); if (sh && !sh.isConnected) searchBack(true); say('장소를 열지 못했습니다. 다시 눌러 주세요'); } finally { opening = ''; off(); setTimeout(() => { jGo(); preGo(); }, 300); }
}
const say = t => { document.querySelector('.nhts')?.remove(); const o = document.createElement('div'); o.className = 'nhts'; o.setAttribute('role', 'status'); o.textContent = t; document.body.append(o); setTimeout(() => o.remove(), 3000); };

/* ---------- 줄 하나(장소) : 화면에 들어오면 그때 사진과 판정을 받음 ---------- */
const row = (p, o = {}) => `<a class="rw" href="#/w/${p.id}" data-pt="${p.id}"${o.dot ? ' data-dot="1"' : ''}><span class="im">${p.ph ? `<img src="${E(p.ph)}" alt="" loading="lazy" decoding="async">` : ''}</span><span class="tx"><span class="nm"><b>${E(nameOf(p))}</b><span class="vv">${p.v ? GT(p.v) + MB(p.v) : '<span class="gt so wt"></span>'}</span></span>${p.zn ? `<small><span>${E(p.zn)}</span></small>` : ''}<span class="rs">${p.v ? RSH(p, p.v, 1) : ''}</span></span></a>`;
const EVP = p => p?.a === 'event' || (p?.cx || []).some(x => x[0] === 'e');   // 축제·행사: '휴무'가 아니라 '기간 아님'(12-26 Fable 4차)
export const VC = (c, p) => ({ g: '<b class="gt" data-noi18n>GO</b>', h: '<b class="gt so2 cu">주의</b>', x: '<b class="gt no" data-noi18n>NO-GO</b>', i: '<b class="gt" data-noi18n>GO</b>', s: '<span class="gt so">시즌 밖</span>', c: `<span class="gt so">${EVP(p) ? '기간 아님' : '휴무'}</span>` }[c] || '<span class="gt so wt"></span>');
const cname = p => p.cn || '';
const card = (p, c, win) => (win ? `<a class="w1 cw g${{ g: 1, x: -1 }[c] ?? 0}" href="#/w/${p.id}" data-pt="${p.id}" data-c="${c || ''}">${BZ('').replace('<img src="" alt="" draggable="false">', '<span class="im"></span>')}<span class="lb"><b>${E(nameOf(p))}</b><small class="wh">${E(cname(p))}</small><span class="vv">${VC(c, p)}</span><small class="rs">&nbsp;</small></span><span class="hrt${isMine(p.id) ? ' y' : ''}" role="button" tabindex="0" data-hrt="${p.id}" aria-pressed="${isMine(p.id)}" aria-label="내 창문에 달기">${HRT}</span></a>`
  : `<a class="cd${c === 'x' ? ' n' : ''}" href="#/w/${p.id}" data-pt="${p.id}" data-c="${c || ''}"><span class="pw"><span class="im"></span><span class="vv">${VC(c, p)}</span></span><b class="t">${E(nameOf(p))}</b><small><span>${E(cname(p))}</span>${p.zn && p.zn !== cname(p) ? ` <span>${E(p.zn)}</span>` : ''}</small><span class="rs"></span></a>`);
/* 외국어 화면: 옮긴 이름이 없으면 한국어를 그대로 두지 않고 비움(사진 출처 줄) */
const noKo = s => { if ((window.__lang || 'ko') === 'ko') return s; const t = window.__tr?.(s) || s; return /[가-힣]/.test(t) ? '' : t; };
export const nameOf = p => { const s = String(p.n || ''); return (window.__lang || 'ko') === 'ko' ? koName(s) : nameEn(s, p.cc); };
const nameEn = (s, cc) => { const t = window.__tr?.(s) || s; if (!/[가-힣]/.test(t) && t.split(')').length === t.split('(').length) return t; if (cc) window.__i18nCC?.(cc); const m = (s.match(/[A-Z\u00C0-\u024F][A-Za-z\u00C0-\u024F0-9'’.,&\- ·]{2,}/g) || []).sort((x, y) => y.length - x.length)[0]; return m ? m.trim().replace(/[·,\-]\s*$/, '').trim() : s; };   // 다른 언어: 사전에 없으면 이름 속 로마자만
/* 사진은 작은 것을 늘리지 않고, 칸을 덮을 만큼 큰 것을 받아 가운데를 자름(12-23 대표 '줄이지 말고 잘라, 메인은 절대 화질 문제 없게').
   크기를 미리 재지 않은 사진이 많아 화면에 뜬 뒤 실제 크기로 봄: 모자라면 더 큰 것으로 바꾸고, 제일 큰 것도 모자라면 첫 화면 목록에서는 뺌 */
const STEP = [500, 960, 1280, 1920, 3840];
/* 어디를 남길까: 가운데만 자르면 볼거리가 한쪽에 있을 때 잘림(12-23 대표 '막 이상한 데 자르고'). 사진을 64칸으로 줄여 선·색이 몰린 쪽을 찾아 창틀만 옮김. 비율은 바꾸지 않음. 절반 넘게 버려야 하는 사진은 첫 화면에서 뺌 */
const focus = async im => {
  const w = im.clientWidth, h = im.clientHeight, a = im.naturalWidth / im.naturalHeight, b = w / h, keep = a > b ? b / a : a / b; if (keep > .88) return;
  if (keep < .5 && im.closest('#nh-good,#nh-bad')) return im.closest('.cd')?.remove();
  im.style.opacity = '0'; const X = a > b;
  try {
    const p = await Promise.race([(async () => { const B = await createImageBitmap(await (await fetch(im.src, { cache: 'force-cache' })).blob()), W = 64, H = Math.max(8, Math.round(64 / a)), c = new OffscreenCanvas(W, H), g = c.getContext('2d'); g.drawImage(B, 0, 0, W, H); return pickAt(g.getImageData(0, 0, W, H).data, W, H, X, keep); })(), wait(900).then(() => null)]);
    if (p != null) im.style.objectPosition = X ? `${p}% 50%` : `50% ${p}%`;
  } catch { if (!X) im.style.objectPosition = '50% 40%'; }   // 못 읽는 사진: 세로 사진은 머리 쪽이 덜 잘리게 조금 위
  im.style.transition = 'opacity .15s'; im.style.opacity = '';
};
export const pickAt = (d, W, H, X, keep) => {
  const L = new Float32Array(W * H), S = new Float32Array(W * H); for (let i = 0; i < W * H; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; L[i] = .3 * r + .59 * g + .11 * b; S[i] = Math.max(r, g, b) - Math.min(r, g, b); }
  const mS = S.reduce((x, y) => x + y, 0) / S.length, n = X ? W : H, e = new Float32Array(n);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x, q = Math.min(90, Math.abs(4 * L[i] - L[i - 1] - L[i + 1] - L[i - W] - L[i + W])); e[X ? x : y] += q + Math.max(0, S[i] - mS) * .5; }
  const k = Math.max(2, Math.round(n * keep)), T = e.reduce((x, y) => x + y, 0) || 1; let best = -1, at = (n - k) / 2;
  for (let s = 0; s <= (n - k) * (X ? 1 : .5); s++) { let v = 0;   // 세로 사진은 가운데보다 아래로 내려가지 않음(첨탑·머리가 잘리지 않게)
    for (let j = 0; j < k; j++) v += e[s + j] * (1 - .55 * Math.abs((j + .5) / k - .5) * 2); const o = n - k ? Math.abs(s / (n - k) - (X ? .5 : .42)) : 0; v = v / T - .16 * o; if (v > best) { best = v; at = s; } }
  if (!X) at = Math.min(at, (n - k) / 2);
  return n - k ? Math.round(at / (n - k) * 100) : 50;
};
const crisp = async im => {
  if (im.dataset.cz || !im.naturalWidth || im.clientWidth < 60 || !/^http/.test(im.src) || getComputedStyle(im).objectFit !== 'cover') return; im.dataset.cz = '1';
  focus(im); if (im.src.startsWith(location.origin)) return; const home = !!im.closest('#nh-good,#nh-bad'), w = im.clientWidth, h = im.clientHeight, k = i => Math.max(w / i.naturalWidth, h / i.naturalHeight), dp = Math.min(2, devicePixelRatio || 1); let best = im;
  if (k(im) * dp > (home ? 1.2 : 1.5)) { const W0 = im.naturalWidth, need = W0 * k(im) * dp, at = STEP.findIndex(x => x >= need * .9), L = STEP.slice(0, at < 0 ? STEP.length : at + 1).filter(x => x > W0).reverse();
    for (const x of L) { const u = thumb(im.src, x); if (u === im.src) break; const n = new Image(); n.src = u; try { await n.decode(); } catch { continue; } if (n.naturalWidth > W0) { best = n; if (im.isConnected) im.src = u; } break; } }
  if (home && k(best) > 1.25 && im.isConnected) im.closest('.cd')?.remove();
};
document.addEventListener('load', e => { if (e.target.tagName === 'IMG' && e.target.closest('.nh,.nhfly')) crisp(e.target); }, true);
const IX = new Map();   // id → p
/* 목록 판정은 화면에 가까운 것부터 다섯 곳씩, 장소를 여는 동안에는 멈춤(12-23: 스무 곳 넘게 한꺼번에 받느라 누른 한 곳이 줄을 섰음) */
const jq = []; let jb = 0;
const jGo = () => { while (jb < 5 && jq.length && !opening) { let k = -1, bd = 1e9; jq.forEach((q, i) => { if (!q.el.isConnected) return; const r = q.el.getBoundingClientRect(), d = Math.abs(r.top - innerHeight / 2) + Math.max(0, r.left - innerWidth); if (d < bd) { bd = d; k = i; } }); if (k < 0) return; const [q] = jq.splice(k, 1); jb++; PR(q.p).then(q.ok, () => q.ok({ o: 'na', t: '' })).finally(() => { jb--; jGo(); if (!jq.length) preGo(); }); } };
const PRq = (p, el) => new Promise(ok => { jq.push({ p, el, ok }); if (jq.length > 400) jq.splice(0, 100); jGo(); });
const lazy = new IntersectionObserver(es => es.forEach(async e => {
  if (!e.isIntersecting) return; const el = e.target; lazy.unobserve(el); const p = IX.get(el.dataset.pt); if (!p) return;
  if (!p.ph && p.ix != null) { try { const L = await J(`/data/nh/ph/${Math.floor(p.ix / 200)}.json?v=${VQ}`), u = L[p.ix % 200]; if (u) { p.ph = thumb(u, Math.max(p.pw || 330, el.classList.contains('cd') && el.closest('.bnd,#nh-no') ? 500 : 330)); } } catch { /* 사진 없이 */ } }
  const bx = el.querySelector('.im'); if (bx && !bx.firstElementChild) { if (p.ph) { bx.innerHTML = `<img src="${E(p.ph)}" alt="" decoding="async">`; bx.firstElementChild.onerror = e2 => { e2.target.remove(); bx.classList.add('np0'); }; } else bx.classList.add('np0'); }
  const [v, wk] = await Promise.all([PRq(p, el), late(WKC(p), 6000)]); p.v = v; if (!el.isConnected) return; el.querySelector('.vv').innerHTML = GT(v) + (el.classList.contains('rw') ? MB(v) : ''); el.querySelector('.rs').innerHTML = RSH(p, v, el.classList.contains('cw') ? 0 : 1, el.dataset.w ? EZ : RS) ; if (!el.classList.contains('cw')) { const r = el.querySelector('.rs'); if (p.rs2 && el.closest('#nh-cl')) r.innerHTML = p.rs2(v, wk, r.innerHTML); else r.insertAdjacentHTML('beforeend', (el.classList.contains('cd') ? MB(v) : '') + WKH(v, wk, '')); } el.classList.toggle('n', v.g === -1);
  if (el.dataset.w && gc(v) !== el.dataset.w) { const g = el.parentNode; el.remove(); if (g?.id === 'nh-bad' && !g.children.length && !kx) ROOT.querySelector('#nh-no').hidden = true; else if (g && /^nh-(good|bad)$/.test(g.id) && !g.children.length) g.innerHTML = `<p class="sub">${g.id === 'nh-good' ? '이 날짜에는 GO인 곳이 없습니다. 날짜를 바꿔 보세요' : '이 날짜에는 NO-GO인 곳이 없습니다'}</p>`; return; } if (el.classList.contains('cw')) { el.classList.remove('g1', 'g0', 'g-1'); el.classList.add(`g${v.o ? 1 : v.g}`); }
}), { rootMargin: '1800px 0px' });
setTimeout(() => { if (navigator.connection?.saveData) return; (gate || Promise.resolve()).then(() => _lt && late(_lt, 12000)).then(() => { ZONES(); CTRY(); J('/data/world/index/srckind.json').catch(() => {}); }); }, 1800);   // 장소를 열 때 꼭 필요한 이름표들은 한가할 때 미리
const wire = box => { box.querySelectorAll('.rw[data-pt],.cd[data-pt],.cw[data-pt]').forEach(el => { const im = el.querySelector('img'); if (im) im.onerror = () => im.remove(); lazy.observe(el); preSee(el, el.dataset.pt); }); };
const fromPt = (p, zid, cc, zn) => { const o = { id: p.id, n: p.n, a: p.a, lat: p.lat, lon: p.lon, zid, cc, zn: zn || '', m: p.m || [], cx: p.cx || (p.ac?.st === 'closed' ? ['x'] : undefined), wa: p.wa || '', in1: p.in1, d: p.d, l: p.l, s: p.s, ph: p.ph?.[0]?.u ? thumb(p.ph[0].u, p.ph[0].r ? Math.min(1920, 250 * p.ph[0].r) : 330) : '' }; IX.set(o.id, o); return o; };
const fromIdx = (X, i) => { const r = X.r[i], z = X.z[r[2]], m = []; for (let k = 0; k < 12; k++) if (r[6] & (1 << k)) m.push(k + 1); const o = IX.get(r[0]) || { id: r[0], n: r[1], a: X.a[r[3]], lat: r[4], lon: r[5], zid: z[0], cc: z[1], zn: z[2], m, wa: r[6] & 4096 ? '실내' : '', in1: r[6] & 4096 ? 1 : 0, cx: X.cx?.[i], ix: i, pw: [330, 500, 960, 1920][r[6] >> 17 & 3] }; o.zn = z[2]; o.cn = X.cn?.[z[1]] || o.cn; o.ix ??= i; IX.set(o.id, o); return o; };
const fromWin = (W, id) => { const w = W.win[id]; const o = { id, ...w, zn: w.c, ph: w.u ? thumb(w.u, 500) : `/img/nh/${id}-s.jpg`, big: w.u ? thumb(w.u, w.bw || 1280) : `/img/nh/${id}${w.pm && innerWidth < 760 ? '-m' : ''}.jpg` }; IX.set(id, o); return o; };

/* ================= 첫 화면 ================= */
let wa = '', ws = null, WLIST = [];
const WAN = { '': '', mine: '내 창문', alley: '골목·마을', castle: '성·궁전', view: '노을·전망', sea: '바다', fall: '폭포', spa: '온천', in: '실내', hike: '하이킹', dive: '다이빙', surf: '서핑', night: '밤하늘', sky: '하늘' };   // 12-24 대표 '디자인은 그대로, 종류만 늘려봐': 새 종류는 tools/win_add.py 에서 고름
const WNM = p => p.t || (p.id === 'w0bfb7e81' ? '파이프라인' : SA[p.a] || p.n), WOWN = p => p.t && p.t.includes(p.c);   // 히메지 히메지성처럼 겹치면 이름만
/* 창문 밑 좁은 칸: 도시까지 쓰면 잘리는 이름은 도시를 뺌(나라가 바로 아래에 나옴) */
const trx = x => (window.__tr ? window.__tr(x) : x) || x;   // 여러 조각을 이은 설명 글은 조각마다 옮겨야 번역됨(12-26)
const WLONG = p => { const tr = x => (window.__tr ? window.__tr(x) : x) || x, ko = (window.__lang || 'ko') === 'ko' || /^(ja|zh)/.test(window.__lang); return p.t && (p.c === p.cn || `${tr(p.c)} ${tr(p.t)}`.length > (ko ? 11 : 20)); };
const WHO = (p, sm) => (WOWN(p) || (sm && WLONG(p)) ? '' : `<span>${E(p.c)}</span> `) + `<span>${E(WNM(p))}</span>`;
const WHOT = p => (WOWN(p) ? '' : `${trx(p.c)} `) + trx(WNM(p));   // 사진 설명(alt)도 그 언어로(12-26 피클 7차)
/* 날마다 다른 곳(12-25 대표 '왜 안 바뀌어?'). 전에는 21곳을 하루 한 칸씩만 밀어 여섯 칸 가운데 한두 칸만 바뀌었음.
   지금은 고른 창문 전부를 종류가 섞이게 늘어놓고 네 묶음으로 나눠 하루 한 묶음. 모자라면 모레, 내일 묶음에서 채우고 어제 묶음은 안 씀 */
const DAYN = () => Math.floor(new Date(D() + 'T12:00') / 864e5);
const TURN = (L, n = 4) => { const d = DAYN() % n, z = Math.ceil(L.length / n), c = Array.from({ length: n }, (_, i) => L.slice(i * z, (i + 1) * z)); return [d, (d + 2) % n, (d + 1) % n].map(i => c[i]); };   // 어제 묶음은 쓰지 않음
const WALL = W => (W.all6 ||= (() => { const g = Object.entries(W.wa).filter(([k]) => k).map(([, v]) => v), o = []; for (let i = 0; i < 40; i++) for (const v of g) if (v[i] && !o.includes(v[i])) o.push(v[i]); const z = Math.ceil(o.length / 4); return Array.from({ length: 4 }, (_, k) => o.filter((_, i) => i % 4 === k)).flatMap(x => x.slice(0, z)); })());
/* 창문 1,000곳(12-25 대표 결정): 들어올 때마다 data/nh/wx/ 의 다음 묶음(40~50곳)을 받아 아직 안 본 곳부터. 고르기는 미리 판정한 글자로, 이유는 고른 여섯 곳만 받음.
   자료가 늦거나 없으면 원래 창문(win.json)으로 */
const WXN = 18, LSG = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
let _wxk = -1, WXE = null, WXH = null; const WXK = () => { if (_wxk < 0) { _wxk = LSG('nh:wxk', Math.floor(Math.random() * WXN)) % WXN; try { localStorage.setItem('nh:wxk', JSON.stringify(_wxk + 1)); } catch { /* 저장 못 해도 됨 */ } } return _wxk; };
const late = (p, ms) => Promise.race([p, wait(ms).then(() => null)]).catch(() => null);
const WXS = async () => { const l = (window.__lang || 'ko').slice(0, 2), [o, t] = await Promise.all([J(`/data/nh/wx/${WXK()}.json?v=${VQ}`), l === 'ko' ? null : J(`/data/nh/wx/${WXK()}.${l}.json?v=${VQ}`)]); if (t) for (const k of Object.keys(o)) { if (k === '$') continue; if (t[k]) [o[k].t, o[k].c] = t[k]; else delete o[k]; } return o; };
let _wxp = null; const WXP = () => { PRAW(); warmRules(); return (_wxp ||= WXS().catch(() => { _wxp = null; return null; })); };   // 첫 화면이 열리자마자 같이 받기 시작
async function wxPick(W) {
  const E1 = WXE || await late(WXP(), 4000); if (!E1) return []; const H = E1.$; delete E1.$; if (H) WXH = H; if (!WXE) { WXE = E1; const C = await CTRY(); for (const [k, w] of Object.entries(E1)) { w.cn = C.find(c => c.code === w.cc)?.n || ''; W.win[k] ||= w; } }
  const S = await late(PRAW(), 4000), d0 = S?.d?.[D()], ik = !d0 || !WXH ? '' : S.h === WXH[0] ? 'ix' : S.h === WXH[1] ? 'ox' : ''; if (!ik) return [];
  const seen = LSG('nh:wsn', []), L = Object.keys(E1).map(k => ({ k, c: shutOn(E1[k].cx, D()) ? 'c' : d0[E1[k][ik]], cc: E1[k].cc, n: seen.indexOf(k) })).filter(x => 'gihx'.includes(x.c)).sort((a, b) => a.n - b.n), o = [], cc = new Set();
  const put = (t, n) => { for (const x of L) if (n && t.includes(x.c) && !o.includes(x) && !cc.has(x.cc)) { o.push(x); cc.add(x.cc); n--; } };
  { const hc = MYC(), x = hc && L.find(x => hc.includes(x.cc) && 'gi'.includes(x.c)); if (x) { o.push(x); cc.add(x.cc); } }   // 사는 나라의 GO 한 곳을 맨 앞에(12-27)
  put('gi', 4 - o.length); put('x', 2); put('h', 2);
  const R = o.map(() => null), got = () => R.filter(Boolean);   // 여덟 곳 가운데 여섯 곳이 먼저 오면 기다리지 않고 보여 줌
  await new Promise(ok => { let n = 0; if (!o.length) ok(); o.forEach(async (x, i) => { const p = fromWin(W, x.k), v = await late(PV(p), 4000); if (v && !v.o) R[i] = [p, v]; const G = got(); if (++n === o.length || (G.length >= 6 && G.some(q => q[1].g === 1) && G.some(q => q[1].g === -1))) ok(); }); });
  return got();
}
const wxSeen = L => { try { const s = LSG('nh:wsn', []), n = L.map(x => x[0].id).filter(k => WXE?.[k]); localStorage.setItem('nh:wsn', JSON.stringify(s.filter(k => !n.includes(k)).concat(n).slice(-900))); } catch { /* 저장 못 해도 됨 */ } };
async function windows6(W, wa) {
  const ex = MO || wa ? [] : (W[`x6|${D()}`] ||= await late(wxPick(W), 7000) || []);
  const day = DAYN(), J6 = async ids => (await Promise.all(ids.map(id => fromWin(W, id)).map(async p => [p, await PV(p)]))).filter(x => !x[1].o);
  if (wa) { const all = W.wa[wa], n = all.length, at = (day + WXK()) * 6; return (await J6(all.map((_, i) => all[(i + at) % n]))).sort((a, b) => b[1].g - a[1].g); }   // 12-28 탭의 GO 수와 창문이 맞게 묶음 전부, GO 부터
  const Jd = [...ex], enough = () => [[-1, 2], [1, 3], [0, 1]].every(([g, n]) => new Set(Jd.filter(x => x[1].g === g).map(x => x[0].k)).size >= n);
  if (ex.length < 6 && !enough()) for (const c of TURN(WALL(W))) { Jd.push(...await J6(c)); if (enough()) break; }
  const o = [], used = new Set(), put = (g, n) => { for (const x of Jd) if (n && x[1].g === g && !o.includes(x) && !used.has(x[0].k)) { o.push(x); used.add(x[0].k); n--; } };
  put(-1, 2); put(1, 3); put(0, 1); Jd.forEach(x => { if (o.length < 6 && !o.includes(x)) o.push(x); });
  const b = o.filter(x => x[1].g === 1), c = o.filter(x => x[1].g !== 1), r = []; while (b.length || c.length) { if (c.length) r.push(c.shift()); if (b.length) r.push(b.shift()); } return r.slice(0, 6);
}
/* 맨 위 판정만 공항 안내판처럼 한 칸씩 넘어감(12-24 대표 영상 확정, 검은 판). 다른 자리에는 쓰지 않기 */
const FLW = v => (v.o ? '' : v.g === 1 ? 'GO' : v.g === -1 ? 'NO-GO' : (window.__tr?.('주의') || '주의')); let flWas = '', flRun = 0;
const FLT = c => `<span class="fc">${['u', 'd', 'u f', 'd f'].map(k => `<i class="${k}"><s>${E(c)}</s></i>`).join('')}</span>`;
const FLP = v => { const w = FLW(v); return w ? `<b class="flap ${v.g === 1 ? (NR(v) ? 'nr' : '') : v.g === -1 ? 'no' : 'cu'}" role="img" aria-label="${E(w)}" data-noi18n>${[...w].map((_, i) => FLT([...flWas][i] || ' ')).join('')}</b>` : GT(v); };
function flap(v, fast) {   // 글자마다 네다섯 번 넘어간 뒤 멈춤
  const el = ROOT?.querySelector('.hh .flap'), w = [...FLW(v)], was = [...flWas], me = ++flRun; flWas = w.join(''); if (!el) return; const h = el.closest('.hh');
  const T = [...el.children].map((c, i) => { const [u, d, uf, df] = c.children, pool = [...'NOGO-GNO'].concat(w), n = 3 + i % 2, L = [was[i] || ' ', ...Array.from({ length: n }, (_, j) => pool[(i * 3 + j * 2 + 1) % pool.length]), w[i]]; return { u, d, uf, df, L, k: -1, c }; });
  const set = (e, t) => { e.firstChild.textContent = t; }, fin = () => { T.forEach(t => { [t.u, t.d, t.uf, t.df].forEach(e => set(e, t.L.at(-1))); t.uf.style.cssText = t.df.style.cssText = 'display:none'; t.c.classList.toggle('ln', t.L.at(-1) === '-'); }); el.classList.add('ok'); h.classList.add('ok'); };
  if (calm() || document.hidden) return fin();
  const D1 = fast ? 620 : 900, G1 = fast ? 70 : 110; let t0 = 0;
  const step = now => { if (me !== flRun || !el.isConnected) return; t0 ||= now; let live = false;
    T.forEach((t, i) => { const m = t.L.length - 1, x = Math.max(0, Math.min(1, (now - t0 - i * G1) / D1)) * m, k = Math.min(m - 1, Math.floor(x)), q = x - k; if (x < m) live = true;
      if (k !== t.k) { t.k = k; set(t.uf, t.L[k]); set(t.d, t.L[k]); set(t.u, t.L[k + 1]); set(t.df, t.L[k + 1]); }
      t.uf.style.cssText = q < .5 ? `transform:rotateX(${-q * 180}deg);filter:brightness(${1 - q * .7})` : 'display:none'; t.df.style.cssText = q >= .5 ? `transform:rotateX(${(1 - q) * 180}deg);filter:brightness(${.65 + q * .35})` : 'display:none'; });
    if (live) requestAnimationFrame(step); else fin(); };
  requestAnimationFrame(step);
}
/* 12-24 대표 확정: 첫 줄 '한국, 서울', 둘째 줄 '경복궁'. 날짜는 바로 아래 '언제' 칸에 있어 쓰지 않음. 영어·스페인어는 도시가 앞 */
const HCT = p => { const n = `<span>${E(p.cn || p.c || '')}</span>`, c = p.c && p.c !== p.cn ? `<span>${E(p.c)}</span>` : '', l = window.__lang || 'ko'; return !c ? n : /^(en|es)/.test(l) ? `${c}, ${n}` : /^(ja|zh)/.test(l) ? `${n} ${c}` : `${n}, ${c}`; };
/* 폰 첫 화면 글은 어떤 언어든 두 줄(12-24 대표): 나라와 도시, 장소. 이름은 자르지 않음 → 글씨를 22px 까지, 그다음 판정 판을 조금, 그래도 길면 글씨를 더 줄임 */
const FIT = h => { const t = h?.querySelector('h1'), n = t?.querySelector('.hn'), f = t?.querySelector('.flap'), m = t?.querySelector('.hc'); if (!n || !f || wide()) return true; const ok = () => n.scrollWidth <= n.clientWidth + 1 && m.scrollWidth <= m.clientWidth + 1; t.style.fontSize = n.style.cssText = f.style.cssText = ''; let z = parseFloat(getComputedStyle(t).fontSize), g = parseFloat(getComputedStyle(f).getPropertyValue('--h')); const no = f.classList.contains('no'), tx = m => { while (!ok() && z > m) t.style.fontSize = `${--z}px`; }; tx(22); while (!ok() && g > (no ? 36 : 56)) f.style.setProperty('--h', `${g -= 2}px`); tx(17); if (ok()) return true; t.style.fontSize = '19px'; n.style.cssText = 'white-space:normal;line-height:1.2'; return false; };   // 끝까지 길면 두 줄로 접음(자르지 않음). 저절로 바뀔 때는 이런 이름을 건너뜀
/* 글꼴이 글자 묶음으로 나뉘어(12-26) 이름에 든 묶음이 나중에 올 수 있음: 올 때마다 크기를 다시 맞춤 */
document.fonts?.addEventListener?.('loadingdone', e => { if (![...e.fontfaces || []].some(f => /SUITv/.test(f.family))) return; const h = ROOT?.querySelector?.('.hh'); if (h?.querySelector('.hn')) FIT(h); });
const HH = (p, v) => `<h1><small class="hc">${HCT(p)}</small><span class="hn"><span>${E(WNM(p))}</span></span>${FLP(v)}</h1><p>${E(EZ(p, v)[1])}</p><a class="lk" href="#/w/${p.id}">자세히 보기</a>`;
const BZ = (src, small) => `<span class="bz"><span class="gl"><img src="${src}" alt="" draggable="false"><i class="shd"><b data-noi18n>NO-GO${small ? `<small>${small}</small>` : ''}</b></i></span></span>`;
const WI = ([p, v], n) => `<div class="w1 g${v.o ? -1 : v.g} ${n === ws ? 'on' : ''}" data-w="${n}"><button class="wb" data-win="${n}" aria-label="${E((WOWN(p) ? '' : `${trx(p.c)} `) + trx(WNM(p)))}, ${v.o ? E(trx(shutW(v))) : v.g === 1 ? 'GO' : v.g === -1 ? 'NO-GO' : trx('주의')}, ${E(trx(EZ(p, v)[1]))}">${v.o ? BZ(p.ph).replace('<b data-noi18n>NO-GO</b>', `<b class="wn"><span>${shutW(v)}</span></b>`) : BZ(p.ph)}<span class="lb"><b>${WHO(p, 1)}</b><small class="wh">${E(p.cn || '')}</small>${GT(v)}<small>${E(EZ(p, v)[0])}</small></span></button><button type="button" class="hrt${isMine(p.id) ? ' y' : ''}" data-hrt="${p.id}" aria-pressed="${isMine(p.id)}" aria-label="내 창문에 달기" title="내 창문에 달기">${HRT}</button></div>`;
const shutW = v => ({ off: v.ev ? '기간 아님' : '시즌 밖', shut: shutWord(v.t), na: '예보 전' }[v.o] || '');
const DSH = () => `<a class="w1 dsh" href="#/find/w%3D1"><span class="bz"><span>${I(wa === 'mine' ? 'plus' : 'squares-four')}<b>${wa === 'mine' ? '새 창문 달기' : '창문 모두 보기'}</b></span></span></a>`;
const WSK = () => Array.from({ length: 6 }, () => `<div class="w1 sk g-1"><span class="bz"><span class="gl"><i class="shd"></i></span></span><span class="lb"><b>&nbsp;</b><small>&nbsp;</small></span></div>`).join('');
const WCH = () => `<div class="wch" role="tablist" aria-label="활동 고르기">${Object.entries(WAN).map(([k, n]) => `<button class="${wa === k ? 'on' : ''}" data-wa="${k}"><span>${k ? n : `${DL()}의 세상`}</span></button>`).join('')}</div>`;
/* 탭 옆 GO 수(12-27 대표 확정): 그 종류로 골라 둔 곳 가운데 고른 날 GO인 곳. 판정이 없는 날(먼 날짜)에는 적지 않음 */
async function SHD(W, run) {
  const w = ROOT.querySelector('.wch'); if (!w) return; const [X, S] = await Promise.all([LT(), STAT(D(), 1)]).catch(() => [null, null]); if (run !== RUN || !w.isConnected || !S?.s) return;
  X.pos ||= new Map(X.r.map((q, i) => [q[0], i]));
  for (const b of w.children) { const L = b.dataset.wa && W.wa[b.dataset.wa]; if (!L) continue; const n = L.filter(id => 'gi'.includes(S.s[X.pos.get(id)] || '-')).length; if (n) b.insertAdjacentHTML('beforeend', `<b class="gt" data-noi18n>GO</b><em data-noi18n>${n}</em>`); }
}
/* ---------- 내 창문과 열리는 날(12-27 대표 확정 '타') ----------
   하트를 누른 곳(ac:favs)이 창문이 됨. 창문은 늘 그날 예보로만 여닫고, 먼 나라는 요일 대신 시즌인 달을 적음 */
const FAVW = () => (LSG('ac:favs', []) || []).filter(f => /^w[0-9a-f]{8}$/.test(f?.id || '')), isMine = id => FAVW().some(f => f.id === id);
const MYC = () => ({ ko: ['KR'], ja: ['JP'], zh: ['TW', 'CN', 'HK', 'MO'] })[(window.__lang || 'ko').slice(0, 2)] || null;
const farW = p => !!MYC() && !!p.cc && !NEAR.includes(p.cc);
const WEEK = p => Promise.all(Array.from({ length: 7 }, (_, i) => addD(D0(), i)).map(d => PV(p, d).then(v => [d, v], () => [d, { o: 'na' }])));
const nextGo = (W, from = D0()) => W.find(([d, v]) => d >= from && !v.o && v.g === 1)?.[0] || '';
const dayW = d => ({ 0: '오늘', 1: '내일' }[ahead(d)] || `${wd(d)}요일`);
/* 시즌인 달: 장소에 적어 둔 달이 있으면 그 달, 없으면 지역의 지난 5년 기록에서 가장 좋은 달과 4% 안쪽인 달. 여덟 달이 넘으면 시즌이라고 하지 않음 */
async function SEAS(p) {
  let m = (p.m || []).map(Number); if (m.length > 8) return null; if (!m.length) { const cl = (await recOf(p.zid).catch(() => null))?.cl; if (!cl || cl.some(x => x == null)) return null; const x = Math.max(...cl); if (x - Math.min(...cl) < 25) return null; m = cl.flatMap((v, i) => (v >= x - 4 ? [i + 1] : [])); if (m.some(k => !m.includes(k % 12 + 1) && !m.includes((k + 10) % 12 + 1))) return null; }   // 달마다 차이가 작거나 한 달씩 흩어지면 시즌이라고 하지 않음(마드리드)
  return m.length && m.length <= 8 ? new Set(m) : null;
}
const D7S = W => { if (!KO()) return ''; const x = W.find(q => q[0] === D()), G = W.filter(q => !q[1].o && q[1].g === 1 && q[0] >= D()).map(q => q[0]); if (!x || x[1].o || W.some(q => q[1].o === 'na')) return ''; const n = G.find(q => q > D()); return `<small>${x[1].in ? '실내라 날마다 갈 수 있습니다' : !G.length ? '7일 안에는 열리지 않습니다' : x[1].g !== 1 && n ? `${dE(n)} 열립니다` : G.length <= 3 ? `${dL(G)}만 열립니다` : ''}</small>`; };
const HTI = () => (FAVW().length ? '' : '<small>하트를 누르면 내 창문에 달립니다</small>');
const D7 = W => `<p><span>열리는 날</span>${HTI() || D7S(W)}</p><div class="dd">${W.map(([d, v], i) => { const c = v.o === 'na' ? 'na' : v.o ? '' : v.g === 1 ? 'g' : v.g === 0 ? 'h' : ''; return `<span class="${c}"><b>${i ? wd(d) : '오늘'}</b>${v.o ? `<small>${v.o === 'na' ? '예보 전' : v.o === 'off' ? (v.ev ? '기간 아님' : '시즌 밖') : shutWord(v.t)}</small>` : ''}</span>`; }).join('')}</div>`;
const M12 = S => `<p>시즌</p><div class="dd mm">${Array.from({ length: 12 }, (_, i) => `<span class="${S.has(i + 1) ? 'g' : ''}"><b data-noi18n>${i + 1}</b></span>`).join('')}</div>`;
let wkq = 0; async function ROWW(p) {
  const el = ROOT?.querySelector('.wd7'); if (!el) return; const q = ++wkq; if (MO || !p) { el.hidden = true; return; } el.classList.add('ld');
  const S = wa === 'mine' && farW(p) ? await SEAS(p) : null, W = S ? null : await WEEK(p); if (W) { const x = W.find(e => e[0] === D()); if (x && x[1].l === 2 && x[1].near == null && !x[1].in && !x[1].o) { const r = await late(judgePlace({ ...p }, D(), p.zid), 5000); if (r?.near) x[1] = { ...x[1], near: r.near }; } } if (q !== wkq || !el.isConnected) return; el.hidden = false; el.innerHTML = S ? M12(S) : D7(W); el.classList.remove('ld');
}
/* 닫힌 창문에는 언제 열리는지(폰), 시즌인 먼 나라 창문에는 이름표 */
async function SHUTW(run, L) {
  for (const [n, [p, v]] of L.entries()) {
    if (run !== RUN || WLIST !== L) return; const w = ROOT.querySelector(`.w1[data-w="${n}"]`); if (!w) continue;
    if (wa === 'mine' && farW(p)) { const S = await SEAS(p); if (S?.has(+D().slice(5, 7)) && w.isConnected) w.querySelector('.bz').insertAdjacentHTML('beforeend', '<i class="sea">시즌</i>'); }
    if (MO || wide() || v.o || v.g !== -1) continue; const d = nextGo(await WEEK(p), D()), b = w.querySelector('.shd b'); if (d && b && w.isConnected) { b.className = 'wn'; b.removeAttribute('data-noi18n'); b.innerHTML = `<span>${dayW(d)}</span><small>열립니다</small>`; }
  }
}
/* 내 창문: 먼저 열리는 곳부터 */
async function MINEW() {
  const [C, Z, W0] = await Promise.all([CTRY(), ZONES().catch(() => []), WIN()]), L = (await Promise.all(FAVW().slice(-24).reverse().map(async f => { try {
    const { L: l, p: q } = await findP(f.id), cc = l[0], zid = l[1], zn = Z.find(z => z[0] === zid)?.[2] || '', h = q.ph?.[0]; const p = { ...fromPt(q, zid, cc, zn), t: W0.win[f.id]?.t || nameOf({ n: q.n, cc }), c: W0.win[f.id]?.c || ((window.__lang || 'ko') === 'ko' && f.region && !C.some(c => c.n === f.region) ? f.region : zn), cn: C.find(c => c.code === cc)?.n || '', prac: q.prac, ph: h ? thumb(h.u, 500) : '', big: h ? thumb(h.u, 1280) : '', by: h?.by, lic: h?.lic };
    IX.set(p.id, p); const W = MO ? [] : await WEEK(p), k = nextGo(W, D()); return [p, await PV(p), farW(p) ? 60 : k ? ahead(k) : 30]; } catch { return null; } }))).filter(Boolean);
  return L.sort((a, b) => a[2] - b[2]).map(x => x.slice(0, 2));
}
const cenW = (n, sm) => { const wr = ROOT?.querySelector('.wr'), w = wr?.querySelectorAll('.w1')[n]; if (w && !wide()) wr.scrollTo({ left: w.offsetLeft - (wr.clientWidth - w.offsetWidth) / 2, behavior: sm && !calm() ? 'smooth' : 'instant' }); };
const HRT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3S3.6 15.4 3.6 9.3A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 8.4 2.6c0 6.1-8.4 11-8.4 11z"/></svg>';
const paintH = id => document.querySelectorAll(`.hrt[data-hrt="${CSS.escape(id)}"]`).forEach(b => { const on = isMine(id); b.classList.toggle('y', on); b.setAttribute('aria-pressed', on); });
async function heartW(id) {
  const p = IX.get(id); if (!p) return; const { likeToggle } = await import('./like.js?v=20270101011900'); likeToggle({ id, name: p.n, region: p.zn || p.c || '', lat: p.lat, lon: p.lon });
}
/* 하트를 누르면(첫 화면이든 장소 화면이든) 창문에 달았는지, 언제 열리는지 잠깐 알림 */
addEventListener('gonogo:like', e => { const { p, on, quiet } = e.detail || {}; if (!/^w[0-9a-f]{8}$/.test(p?.id || '')) return; setTimeout(async () => {
  paintH(p.id); if (wa === 'mine' && ROOT?.querySelector('.wch')) WIN().then(W => fillWin(W, RUN, false)); if (quiet) return;
  document.querySelector('.nhts')?.remove(); const o = document.createElement('div'); o.className = 'nhts hrts'; o.setAttribute('role', 'status'); o.innerHTML = on ? '<span><b>내 창문에 달았습니다</b><small>&nbsp;</small></span><button type="button">알림 받기</button>' : '<span><b>내 창문에서 뺐습니다</b></span><button type="button">되돌리기</button>'; document.body.append(o); const k = setTimeout(() => o.remove(), 6000);
  o.querySelector('button').onclick = async () => { clearTimeout(k); o.remove(); if (!on) { const { likeToggle } = await import('./like.js?v=20270101011900'); return likeToggle(p, true); } const [m, al, r] = await Promise.all([import('./map.js?v=20270101011900'), import('./alerts.js?v=20270101011900'), findP(p.id)]); const q = p.acts?.length ? p : m.worldToOld(r.p, '', '').place; al.openSheet(q, q.acts[0], null, { any: true }); };
  if (on) { const q = IX.get(p.id)?.a ? IX.get(p.id) : await findP(p.id).then(r => fromPt(r.p, r.L[1], r.L[0], '')).catch(() => null), S = q && farW(q) ? await SEAS(q) : null, d = q && !S ? nextGo(await WEEK(q)) : '', s = o.querySelector('small'); if (s) s.textContent = S ? `시즌은 ${seasonText(S)}입니다` : d ? (ahead(d) ? `${dayW(d)}에 열립니다`.replace('내일에', '내일') : '오늘 열려 있습니다') : '이번 주에는 열리는 날이 없습니다'; }
}, 0); });
let homeT = 0, bare = false, waIn = 0;   // 첫 화면을 열기 시작한 때 · 창문보다 화면이 먼저 보였는지
async function HOME(run) {
  homeT = performance.now(); bare = false;
  if (!waIn) { waIn = 1; if (FAVW().length) wa = 'mine'; }   // 창문을 단 사람은 내 창문부터
  if (!IXV) gateOn(); if (!MO && !wa) WXP();
  const [W, C0] = await Promise.all([WIN(), CTRY()]); if (run !== RUN) return; ws = null; for (const w of Object.values(W.win)) w.cn ||= C0.find(c => c.code === w.cc)?.n || '';
  ROOT.innerHTML = `<div class="hmx"><div class="hb"><span class="hbi"></span><a class="hbt" tabindex="-1" aria-hidden="true"></a><div class="hh"><h1 class="wt1"><span>${DLJ()}</span><br>어디가 좋을까요?</h1><p>&nbsp;</p></div>${pageBar()}<div class="wd7 ld"${MO ? ' hidden' : ''}>${D7(Array.from({ length: 7 }, (_, i) => [addD(D0(), i), { g: -1 }]))}</div></div>
  <div class="nyx" id="nh-nyb"></div><div class="cab"><div class="cin"><a class="lk wal" href="#/find/w%3D1">창문 모두 보기</a>${WCH()}<div class="wr">${WSK()}</div></div></div></div>
  <section class="nyc" id="nh-ny" hidden></section>
  <section class="tme" id="nh-me">${loadT() ? `<div class="hd"><h2 data-noi18n>${E(nickOf(loadT(), window.__lang || 'ko'))}</h2><p class="sub">&nbsp;</p></div><div class="cg">${CDK(4)}</div>` : '<div class="tmi"><span class="t3"></span><span><b>여행 성향 테스트</b><small>여덟 장면에 답하면 어울리는 곳을 찾아 드립니다</small></span></div>'}</section>
  <section class="sec big">${HEAD('모두의 버킷리스트', '사진으로 모두 보기', '#/acts/sport', '<span id="nh-an"></span>')}<div class="at">${W.tiles.map(t => `<a class="tl" href="#/act/${t[0] === 'dive' ? 'dive' : t[2][0]}" data-tile="${t[0] === 'dive' ? 'dive' : t[2].join()}"><img src="/img/nh/c-${t[3]}-s.jpg" alt="" loading="lazy" fetchpriority="low"><span><b>${t[1]}</b><small>&nbsp;</small></span></a>`).join('')}</div><div class="agr" id="nh-ag"></div></section>
  <div id="nh-trip"></div>
  <div class="bnd"><section class="sec big" id="nh-now">${HEAD(`${DL()} GO인 곳`, '모두 보기', '#/find/v%3Dg', '<span id="nh-gn"></span>')}<div class="kt" id="nh-kt"></div><div class="cg" id="nh-good">${CDK(8)}</div></section></div>
  <section class="sec big" id="nh-no">${HEAD(`${DL()} NO-GO인 곳`, '모두 보기', '#/find/v%3Dx', '<span id="nh-xn"></span>')}<div class="kt" id="nh-kx"></div><div class="cg" id="nh-bad">${CDK(4)}</div></section>
  <section class="sec big" id="nh-mon"></section>
  <section class="sec"><div class="wy"><a href="#/m">${I('map-trifold')}<span><b>지도에서 보기</b><small>4만 곳을 나라와 지역으로 봅니다</small></span></a><a href="#/nogo">${I('prohibit')}<span><b>갈 수 없는 곳</b><small>날씨와 상관없이 출입이 막힌 곳입니다</small></span></a></div></section>
  <section class="sec"><a class="np" href="#/paper"><span class="mh"><b>GONOGO 소식지</b><span>${new Date().getMonth() + 1}월호</span></span><span class="bd"><img src="/img/nh/c-aurora-s.jpg" srcset="/img/nh/c-aurora-s.jpg 520w, /img/nh/c-aurora.jpg 1600w" sizes="(min-width:900px) 690px, 100vw" alt="" loading="lazy" fetchpriority="low"><span><h3>이번 달에만 볼 수 있는 것과<br>다음 달 갈 곳</h3><p>지난 5년 날씨 기록과 장소마다 확인한 시즌으로 골랐습니다</p></span></span></a></section>
  <nav class="ft"><a href="#/about">GONOGO 소개</a><a href="#/sources">자료 출처</a><a href="#/together">소식과 커뮤니티</a><a href="/blog/">블로그</a><a href="#/trips">담아 둔 곳</a><a href="#/settings">내 정보</a></nav>
  <p class="cr" id="nh-cr"></p>`;
  /* 12-25: 통신이 느려 창문이 늦으면 로고 화면부터 걷어 검색창을 먼저 쓰게 함 */
  if (!WLIST.length) setTimeout(() => { if (run === RUN && !WLIST.length) { bare = true; window.__hideSplash?.(); } }, Math.max(0, 3000 - performance.now()));
  if (NYON()) import('./ny.js?v=20270101011900').then(m => { if (run === RUN) m.home(exCtx(run), ROOT.querySelector('#nh-nyb'), ROOT.querySelector('#nh-ny')); }).catch(e => console.warn('ny', e));
  MON(W); TRIP(W); const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); if (run === RUN) CITIES(W, run); } }, { rootMargin: '99999px 0px 900px 0px' }); io.observe(ROOT.querySelector('.at'));   /* 휙 내려 지나쳐도 채움(위쪽 여백을 끝없이), 닿기 전에 미리 */
  await fillWin(W, run, true); gateGo(); TASTE(run); setTimeout(() => later(run), 5000);
}
/* 큰 목록(검색·찾기·지도에 씀)은 첫 화면이 다 뜬 뒤 한가할 때. 자료 아끼기나 느린 통신이면 검색을 누를 때 받음 */
const later = run => { const c = navigator.connection; if (run !== RUN || IXV || ixq || c?.saveData || /2g|3g/.test(c?.effectiveType || '')) return; const e = performance.getEntriesByType('resource').find(e => /\/nh\/lt\.json/.test(e.name)); if (e && e.duration > 2000) return;   /* 작은 목록(0.2MB)에 2초 넘게 걸린 통신(아이폰은 통신 종류를 알려 주지 않음) */ if (!e && !_lt || jb || jq.length || document.hidden || [...document.images].some(i => !i.complete && i.loading !== 'lazy')) return setTimeout(() => later(run), 1500); (window.requestIdleCallback || setTimeout)(() => { if (run === RUN) IDX().catch(() => {}); }); };
addEventListener('pointerdown', e => { if (e.target.closest?.('[data-nh=search]')) IDX().catch(() => {}); }, { passive: true, capture: true });
async function fillWin(W, run, first) {
  const key = wa + D(), sk = first ? 0 : setTimeout(() => { const e = ROOT.querySelector('.wr'); if (run === RUN && key === wa + D() && e) { WLIST = []; e.innerHTML = WSK(); } }, 250); const L = await (wa === 'mine' ? MINEW() : windows6(W, wa)); clearTimeout(sk); if (run !== RUN || key !== wa + D()) return; WLIST = L; if (wa !== 'mine') wxSeen(L); if (wa && wa !== 'mine') { const e = ROOT.querySelector(`.wch [data-wa="${wa}"] em`), n = L.filter(x => x[1].g === 1).length; if (e && n) e.textContent = n; }
  const wr = ROOT.querySelector('.wr'); if (!L.length && wa === 'mine') { ws = null; wr.onscroll = null; wr.innerHTML = DSH(); cenW(0); ROWW(null); const h = ROOT.querySelector('.hh'); h.classList.remove('ok'); h.innerHTML = '<h1 class="wt1">아직 단 창문이 없습니다</h1><p>마음에 드는 창문의 하트를 누르면 여기에 달리고, 열리는 날이 나옵니다</p>'; if (first) { SHD(W, run); window.__hideSplash?.(); } return; }
  if (!L.length) { wr.innerHTML = '<p class="sub">날씨를 불러오지 못했습니다. 잠시 뒤에 다시 열어 주세요</p>'; return; }
  const hc = MYC() || []; ws = wa === 'mine' ? 0 : Math.max(0, L.findIndex(x => x[1].g === 1 && hc.includes(x[0].cc)), L.some(x => x[1].g === 1 && hc.includes(x[0].cc)) ? 0 : L.findIndex(x => x[1].g === 1)); wr.innerHTML = L.map(WI).join('') + (wide() && wa !== 'mine' ? '' : DSH()); cenW(ws); wr.onscroll = wide() ? null : () => { const c = wr.scrollLeft + wr.clientWidth / 2; let n = 0, bd = 1e9; wr.querySelectorAll('.w1').forEach((e, i) => { const d = Math.abs(e.offsetLeft + e.offsetWidth / 2 - c); if (d < bd) { bd = d; n = i; } }); wr.querySelectorAll('.w1').forEach((e, i) => e.classList.toggle('on', i === n)); clearTimeout(wr._t); wr._t = setTimeout(() => { if (run !== RUN || !WLIST.length || !wr.isConnected || document.querySelector('.nhfly') || n >= WLIST.length) return; if (n !== ws) { ws = n; hero(false); } }, 110); }; SHUTW(run, L); wr.querySelectorAll('img').forEach(im => { im.onerror = () => { im.style.opacity = 0; }; });
  ROOT.querySelectorAll('.w1[data-w]').forEach(w => preSee(w, L[+w.dataset.w]?.[0].id)); const intro = first && !bare && performance.now() - homeT < 2500 && !calm() && store.get('nh:intro') !== D0() && !document.hidden; hero(intro ? 'wait' : true); credit(); setTimeout(async () => { await late(LT(), 12000); (window.requestIdleCallback || setTimeout)(() => { if (run === RUN && !navigator.connection?.saveData) L.forEach(x => warm(x[0].id)); }); }, 2500);   // 미리 받기는 첫 화면의 곳 수와 카드 자료(작은 목록)가 온 뒤에(12-26)
  if (intro) { store.set('nh:intro', D0()); const n = L.findIndex(x => x[1].g === -1), k = n >= 0 ? n : L.findIndex(x => x[1].g === 0) >= 0 ? L.findIndex(x => x[1].g === 0) : ws; const g = ws; try { await INTRO(k, run); } finally { if (run === RUN && g === ws && WLIST[ws]) { if (!wide() && k !== ws) { await wait(350); if (run === RUN && g === ws && ROOT?.querySelector('.wr') && !document.querySelector('.nhov')) { cenW(ws, true); await wait(480); } } if (run === RUN && g === ws && WLIST[ws]) flap(WLIST[ws][1]); } } } else if (first) reveal();
  if (first) { SHD(W, run); if (wide()) auto(W, run); }
  if (first) setTimeout(async () => { if (navigator.connection?.saveData) return; await late(LT(), 12000); for (const k of ['', 'alley', 'castle', 'view']) { if (run !== RUN) return; const L2 = await windows6(W, k); for (const [p] of L2) { const im = new Image(); im.src = p.ph; if (p === L2.find(x => x[1].g === 1)?.[0] && wide()) new Image().src = p.big; } await wait(120); } }, 900);   // 탭 누르기 전에 판정과 사진을 미리(12-23 대표 '전환이 엄청 느리네')
}
let MLIST = [];
const credit = () => { const s = [...WLIST.map(x => x[0]), ...MLIST].map(p => `<span>${E(noKo(nameOf(p)))}</span> <span data-noi18n>${E(p.by || '')}${p.lic ? ` (${E(p.lic)})` : ''}</span>`).join(', '), el = ROOT.querySelector('#nh-cr'); if (el) el.innerHTML = `<span>사진</span> ${s}`; };
const reveal = skip => ROOT.querySelectorAll('.w1').forEach((w, n) => { if (n === skip) return; w.classList.add('pre'); setTimeout(() => w.classList.add('in'), 40 + n * 90); setTimeout(() => w.classList.remove('pre', 'in'), 320 + n * 115); });
/* 맨 위 판정이 8초마다 저절로 바뀜(12-24 대표 요청). 사진까지 보고 고른 창문 장소에서만 무작위로, 종류 탭을 고르면 그 종류 안에서. 만지는 중이거나 안 보일 때는 쉼 */
const AUTO_MS = 8000; let auT = 0, auHold = 0; const auSeen = [];
const auRest = ms => { auHold = Math.max(auHold, Date.now() + ms); };
function auto(W, run) {
  clearInterval(auT); if (calm()) return; let busy = false;
  auT = setInterval(async () => {
    if (run !== RUN || !ROOT?.querySelector('.hh')) return clearInterval(auT);
    const h = ROOT.querySelector('.hh'), f = document.activeElement;
    if (busy || wa === 'mine' || Date.now() < auHold || document.hidden || h.getBoundingClientRect().bottom < 60 || h.matches(':hover') || (f && /INPUT|SELECT|TEXTAREA/.test(f.tagName)) || document.querySelector('.nhfly,.nhov,.nhsh,dialog[open]')) return;
    busy = true;
    try {
      const key = wa + D(), ks = Object.keys(W.wa).filter(k => k && k !== auSeen.k); h.style.minHeight ||= `${h.offsetHeight}px`;
      for (let t = 0; t < 8; t++) {
        const k = wa || ks[Math.floor(Math.random() * ks.length)], ids = W.wa[k].filter(id => !auSeen.includes(id)), id = ids[Math.floor(Math.random() * ids.length)]; if (!id) { auSeen.length = 0; continue; }
        const p = fromWin(W, id); p.cn ||= W.win[id]?.cn || ''; const v = await PV(p); if (v.o || (v.g === -1 && auSeen.g === -1)) continue;
        const c = h.cloneNode(false); c.style.cssText = `position:absolute;visibility:hidden;min-height:0;width:${h.offsetWidth}px`; c.innerHTML = HH(p, v); h.after(c); const tall = c.offsetHeight > parseFloat(h.style.minHeight) + 2 || !FIT(c); c.remove(); if (tall) continue;   // 이름이 길어 두 줄이 되면 아래가 밀리므로 다른 곳
        if (wide()) { const im = new Image(); im.src = p.big; try { await im.decode(); } catch { continue; } }
        if (run !== RUN || key !== wa + D() || Date.now() < auHold || h.matches(':hover')) return;
        auSeen.push(id); if (auSeen.length > 24) auSeen.shift(); auSeen.k = k; auSeen.g = v.g; hero(false, [p, v]); return;
      }
    } catch { /* 예보를 못 받으면 그대로 둠 */ } finally { busy = false; }
  }, AUTO_MS);
}
async function hero(now, ex) {   // 큰 사진과 문구만 바꿈(셔터 장면은 다시 안 나옴). ex: 저절로 바뀔 때 창문 밖 장소
  const x = ex || WLIST[ws]; if (!x) return; if (!ex) auRest(now ? 0 : 16000); const [p, v] = x, b = ROOT.querySelector('.hbi'), h = ROOT.querySelector('.hh');
  { const o = ex ? WLIST.findIndex(q => q[0].id === p.id) : ws; ROOT.querySelectorAll('.w1').forEach((w, i) => w.classList.toggle('on', i === o)); }
  /* 글과 사진은 늘 같은 곳(12-24): 전에는 글이 먼저 바뀌고, 늦게 온 앞 사진이 나중 사진을 덮어 문구와 사진이 어긋났음. 사진을 다 받은 뒤 같이 바꾸고, 그사이 다른 곳을 누르면 앞 것은 버림 */
  const my = (hero.q = {}); let im = null; if (wide()) { im = new Image(); im.alt = WHOT(p); im.src = p.big; if (!now) { await Promise.race([im.decode().catch(() => {}), wait(4000)]); if (hero.q !== my || !h.isConnected) return; } }
  ROOT.querySelector('.hbt').href = `#/w/${p.id}`;
  if (im) { const old = [...b.children], on = () => { if (hero.q !== my) return; im.className = now ? 'in' : ''; b.append(im); requestAnimationFrame(() => requestAnimationFrame(() => im.classList.add('in'))); setTimeout(() => old.forEach(o => o.remove()), 500); }; if (im.complete && im.naturalWidth) on(); else { old.forEach(o => o.remove()); im.onload = on; } }
  ROWW(p); h.classList.toggle('ok', !FLW(v)); h.innerHTML = HH(p, v); FIT(h); { const n = h.querySelector('.hn'), f = () => n.isConnected && FIT(h); if (n && !wide()) { const o = new MutationObserver(f); [n, h.querySelector('.hc')].forEach(e => o.observe(e, { childList: true, subtree: true, characterData: true })); document.fonts?.ready.then(f); } } if (now !== 'wait') flap(v, !now); if (!now && !calm()) h.querySelector('.hn').animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
}
/* 여는 장면: 화면 가득 → 셔터 → 창틀까지 한 덩어리로 줄어들어 아래 창문과 정확히 겹침 */
async function INTRO(n, run) {
  const [p, v] = WLIST[n]; const pic = new Image(); pic.src = p.big; const big = await Promise.race([pic.decode?.().then(() => 1).catch(() => 0), wait(2000)]); if (run !== RUN) return; if (!big) { window.__hideSplash?.(); return reveal(); }   // 큰 사진이 늦으면 여는 장면 없이 바로
  const sp = document.getElementById('splash'), spOn = sp && !sp.classList.contains('out');
  if (run !== RUN) return; if (scrollY > 40) return reveal();
  const wr = ROOT.querySelector('.wr'), w = wr.children[n]; cenW(n);
  const vw = document.documentElement.clientWidth, vh = innerHeight, pw = vw / .83, pad = pw * .085, full = { left: -pad + 'px', top: -pad + 'px', width: pw + 'px', height: vh + 2 * pad + 'px' };
  const f = document.createElement('div'); f.className = `nhfly g${v.g}${isDark() ? ' dk' : ''}`; f.innerHTML = `${BZ(p.big, EZ(p, v)[1])}<span class="cap"><b>${WHO(p)}</b><span>${DL()}</span></span><em data-noi18n>GO</em>`; Object.assign(f.style, full); document.body.append(f);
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
const CDK = n => Array.from({ length: n }, () => '<div class="cd sk"><span class="im"></span><b class="t">&nbsp;</b><small>&nbsp;</small></div>').join('');
/* 고르기: 이달 후보(사진·시기 확인된 곳) 먼저, 나라와 종목이 겹치지 않게 */
async function PICK(code, kont, n, big = 0) {   // 작은 목록으로 먼저 고르고, 후보에서 모자라면(드묾) 큰 목록을 받아 처음부터 다시 고름
  const m = +D().slice(5, 7), [X, S, C, W, EX] = await Promise.all([big ? IDX() : LT(), STAT(undefined, !big), CAND(m), WIN(), J(`/data/nh/ex.json?v=${VQ}`).catch(() => ({}))]);
  if (S.lt && !X.lt) return PICK(code, kont, n, 1);   // 그사이 큰 목록이 왔으면 큰 목록끼리
  const inWin = new Set(TURN(WALL(W))[0]), cur = new Set(Object.values(EX.g || {}).flatMap(g => g.L.map(q => q[0])));   // 12-25: 사진까지 보고 고른 곳을 먼저, 그날 창문에 나올 묶음은 뺌
  X.pos ||= new Map(X.r.map((q, i) => [q[0], i]));
  const fit = i => { const b = X.r[i][6]; return !inWin.has(X.r[i][0]) && /^[가-힣0-9]/.test(X.r[i][1]) && !(b & 1 << 19) && (code !== 'g' || !(b & 4095) || b >> (m - 1) & 1); };   // 첫 화면: 이달이 시즌인 곳만, 흐리거나 작은 사진은 뺌(12-23)
  const L = [...cur, ...Object.values(C).flat().map(q => q[0])].map(id => X.pos.get(id)).filter(i => i != null).concat(X.r.slice(0, 700).map((_, i) => i)).sort((a, b) => a - b).filter(i => X.r[i][6] & 8192 && X.r[i][4] != null && (!kont || S.zk[X.r[i][2]] === kont) && (!S.s || S.s[i] === code) && fit(i)), seen = new Set(), o = [], cc = {}, ac = {};
  if (S.w) { const r = i => S.nd - S.w[i]; L.sort((a, b) => r(a) - r(b) || a - b); }
  { const t = DAYN() % 4, h = i => ((i * 2654435761) >>> 0) % 4, f = [0, 3, 1, 2], g = i => f[(h(i) - t + 4) % 4]; const c = i => (cur.has(X.r[i][0]) ? 0 : 1); const PD = S.s && !MO && T().from === T().to ? (await PRE())?.d : null, W7 = i => { let n = 0, nx = 0; for (let k = 0; k < 7; k++) { const d = addD(D0(), k), q = PD[d]?.[i]; if (q === 'g') { n++; if (d > D()) nx = 1; } } return code === 'g' ? (n > 1 && n < 6 ? 0 : 1) : nx ? 0 : 1; }, w7 = new Map(PD ? L.map(i => [i, W7(i)]) : []), w = i => w7.get(i) || 0; L.sort((a, b) => w(a) - w(b) || g(a) - g(b) || c(a) - c(b)); }   // 12-25: 후보를 네 묶음으로 나눠 하루 한 묶음 먼저(묶음 안 순서는 그대로)
  const lim = kont ? Math.max(2, n >> 1) : 1; for (const L0 of X.lt ? [L] : [L, X.r.map((_, i) => i).filter(i => X.r[i][6] & 8192 && fit(i) && S.s && S.s[i] === code && (!kont || S.zk[X.r[i][2]] === kont) && X.r[i][4] != null)]) for (let t = lim; t <= 99 && o.length < n; t += t < 4 ? 1 : 95) for (const i of L0) { if (o.length >= n) break; if (seen.has(i)) continue; const q = X.r[i], c = X.z[q[2]][1]; if ((cc[c] || 0) >= t || (ac[q[3]] || 0) >= (t > 4 ? 99 : 2)) continue; seen.add(i); cc[c] = (cc[c] || 0) + 1; ac[q[3]] = (ac[q[3]] || 0) + 1; o.push(i); }
  if (X.lt && (o.length < n || o.some(i => !X.r[i][0]))) return PICK(code, kont, n, 1);
  return o.map(i => fromIdx(X, i));
}
let kk = '', kx = '', ago = '';   // GO 대륙 · NO-GO 대륙 · 펼친 분야
async function CITIES(W, run) {
  const [A, S] = await Promise.all([ACTS(), STAT(undefined, 1)]); if (run !== RUN) return; const q = id => ROOT.querySelector(id);
  q('#nh-an').textContent = `${A.filter(a => !a.par).length}가지`;
  ROOT.querySelectorAll('[data-tile]').forEach(t => { const v = t.dataset.tile.split(',').reduce((a, k) => a.map((x, i) => x + (S.a[k]?.[i] || 0)), [0, 0, 0, 0]); t.querySelector('small').innerHTML = S.s ? (v[0] ? `<b class="gt" data-noi18n>GO</b> <span>${NN(v[0])}곳</span>` : `<span>${DL()} GO 없음</span>`) : `<span>${NN(v[3])}곳</span>`; });
  q('#nh-ag').innerHTML = `<div class="agt" role="group" aria-label="분야">${Object.entries(AG).map(([g, t]) => `<button data-ag="${g}" aria-expanded="false" aria-controls="ag-${g}"><span>${t}</span><i>${A.filter(a => a.g === g && !a.par).length}</i>${I('caret-down')}</button>`).join('')}</div>` + Object.keys(AG).map(g => `<div class="agp" id="ag-${g}" hidden><p>${A.filter(a => a.g === g && !a.par).map(a => `<a href="#/act/${a.id}"><span>${a.n}</span><i>${S.s ? (S.a[a.id]?.[0] ? NN(S.a[a.id][0]) : '-') : NN(a.c)}</i></a>`).join('')}</p>${S.s ? `<p class="sub sm">숫자는 ${DL()} GO인 곳입니다</p>` : ''}</div>`).join(''); AGO();
  if (S.s) { q('#nh-gn').textContent = `${NN(S.t[0])}곳`; q('#nh-xn').textContent = `${NN(S.t[2])}곳`; }
  q('#nh-kt').innerHTML = [['', '전 세계', S.t], ...CONT.map(([k, n]) => [k, n, S.k[k] || []])].filter(x => x[2][3] && (!S.s || x[2][0])).map(([k, n, v]) => `<button class="${kk === k ? 'on' : ''}" data-kk="${k}"><span>${n}</span></button>`).join('');
  q('#nh-kx').innerHTML = S.s ? [['', '전 세계', S.t], ...CONT.map(([k, n]) => [k, n, S.k[k] || []])].filter(x => x[2][2]).map(([k, n, v]) => `<button class="${kx === k ? 'on' : ''}" data-kx="${k}"><span>${n}</span></button>`).join('') : '';
  if (kx && !S.k[kx]?.[2]) kx = ''; GOODS(run); BADS(run, true);
}
const AGO = () => { ROOT.querySelectorAll('#nh-ag button').forEach(b => b.setAttribute('aria-expanded', b.dataset.ag === ago)); ROOT.querySelectorAll('#nh-ag .agp').forEach(p => { p.hidden = p.id !== `ag-${ago}`; }); };
async function BADS(run, first) {
  const k = kx, S = await STAT(undefined, 1), b = S.s ? await PICK('x', k, S.w ? 24 : 9) : []; if (run !== RUN || k !== kx) return; const n = ROOT.querySelector('#nh-bad'); n.innerHTML = b.map(p => card(p, 'x').replace('<a ', '<a data-w="x" ')).join(''); n.scrollLeft = 0; wire(n); if (first && !b.length && !k) ROOT.querySelector('#nh-no').hidden = true;
  ROOT.querySelector('#nh-no .hd .lk').href = `#/find/v%3Dx${k ? `%26k%3D${k}` : ''}`;
}
async function GOODS(run) {
  const L = await PICK('g', kk, (await STAT(undefined, 1)).s ? 15 : 30); if (run !== RUN) return; const n = ROOT.querySelector('#nh-good'); n.innerHTML = L.map(p => card(p, 'g').replace('<a ', '<a data-w="g" ')).join('') || '<p class="sub">이 날짜에는 GO인 곳이 없습니다. 날짜를 바꿔 보세요</p>'; wire(n);
  ROOT.querySelector('#nh-now .hd .lk').href = `#/find/v%3Dg${kk ? `%26k%3D${kk}` : ''}`;
}
let mm = new Date().getMonth() + 1, mbad = false;
/* 후보 100곳(12-25 대표 결정): 처음 30곳(win.json)에 mcity.json 을 더함. 좋은 달(70% 이상)인 도시에서 나라마다 한 곳, 한국에서 가까운 곳 하나를 섞고, 들어올 때마다 다른 도시부터 */
const NEAR = ['KR', 'JP', 'TW', 'CN', 'HK', 'MO'];
let mm0 = 0;   // 위에서 달을 고르면 '날짜를 못 정했다면'도 그 달로(12-26 뮤즈 6차)
async function MON(W) {
  const el = ROOT.querySelector('#nh-mon'); if (!el) return; if (MO && MO !== mm0) mm = mm0 = MO; const M = W.mc ||= await J(`/data/nh/mcity.json?v=${VQ}`).catch(() => ({})); if (!el.isConnected) return;
  const K = wide() ? 4 : 5, i = mm - 1, all = [...Object.entries(W.city), ...Object.entries(M)].filter(x => mbad || safe(x[1])), G = all.filter(x => (mbad ? x[1].cl[i] < 20 : x[1].cl[i] >= 70 && x[1].t[i] >= 0)), r = k => { let h = WXK() * 7919 + mm * 131; for (const c of k) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
  G.sort((a, b) => r(a[0]) - r(b[0])); const o = [], cc = new Set(), add = L => { for (const x of L) if (o.length < K && !cc.has(x[1].cc)) { o.push(x); cc.add(x[1].cc); } };
  if (!mbad) add(G.filter(x => NEAR.includes(x[1].cc)).slice(0, 1)); add(G); add(all.sort((a, b) => (mbad ? 1 : -1) * (a[1].cl[i] - b[1].cl[i]))); const L = o.length > 2 && !mbad ? [o[1], o[0], ...o.slice(2)] : o; MLIST = L.filter(x => x[1].ph).map(x => ({ n: x[1].pn, by: x[1].by, lic: x[1].lic })); credit();
  el.innerHTML = `<div class="hd"><h2>날짜를 못 정했다면</h2><a class="lk" href="#/find/m%3D${mm}">${mm}월에 좋은 곳 모두 보기</a></div><div class="hd s2"><span class="tgl"><button class="${mbad ? '' : 'on'}" data-mb="0">좋은 곳</button><button class="${mbad ? 'on' : ''}" data-mb="1">피할 곳</button></span></div><div class="mos">${Array.from({ length: 12 }, (_, i) => `<button class="${mm === i + 1 ? 'on' : ''}" data-mm="${i + 1}">${i + 1}월</button>`).join('')}</div><div class="gr">${L.map(([k, c]) => `<a class="rw" href="#/go/${k}" data-mo="${mm}"><span class="im"><img src="${c.u ? `/img/nh/c-${c.u}-s.jpg` : thumb(c.ph, 330)}" alt="" loading="lazy"></span><span class="tx"><span class="nm"><b>${E(c.l?.[(window.__lang || 'ko').slice(0, 2)] || c.n)}</b></span><small>${E(c.c)}</small><span class="rs"><span>${CLW(c.cl[mm - 1])}</span>, <span>낮 ${c.t[mm - 1]}°C</span></span></span></a>`).join('')}</div>`;
  const on = el.querySelector('.mos .on'); if (on) on.parentNode.scrollLeft = on.offsetLeft - 60;
}
function TRIP(W) {
  const el = ROOT.querySelector('#nh-trip'), t = trips().filter(x => x.from && x.from >= D0()).sort((a, b) => (a.from < b.from ? -1 : 1))[0]; if (!t || !el) return; const n = ahead(t.from);
  el.innerHTML = `<a class="nx" href="#/trips/${E(t.id)}"><span><b data-noi18n>${E(t.name)}</b> <span>${n ? `${n}일 뒤 떠납니다` : '오늘 떠납니다'}</span><small>담은 곳 ${t.ids.length}곳</small></span>${I('caret-right')}</a>`;
}

/* ================= 체험 ================= */
const GON = (S, a) => { const v = S.s && S.a[a.id]; return !v ? '' : v[0] ? `<span class="gl1"><b class="gt" data-noi18n>GO</b> <span>${NN(v[0])}곳</span></span>` : `<span class="gl1">${DL()} GO 없음</span>`; };
const AG = { water: '바다·강', sky: '하늘', land: '산·들', scene: '풍경', sight: '명소' };
async function ACTSP(run, ex) {
  const A = await ACTS(); if (run !== RUN) return;
  const S = await STAT(); if (run !== RUN) return; const m = A.filter(a => !/_etc$/.test(a.id) && !a.par), etc = g => A.filter(a => a.g === g && /_etc$/.test(a.id));
  await ex.exCss(VQ); if (run !== RUN) return; ROOT.innerHTML = `<div class="bq"><div class="in spt">${ex.tabs(2)}<nav class="apj" aria-label="묶음">${Object.entries(AG).map(([g, t], i) => `<button class="${i ? '' : 'on'}" data-apj="${g}">${t}</button>`).join('')}</nav>${Object.entries(AG).map(([g, t]) => `<section class="sec ap" id="ap-${g}"><h2>${t}</h2><div class="apg">${m.filter(a => a.g === g).map(a => `<a href="#/act/${a.id}"><span class="im"><img src="/img/nh/a-${PIC(a.id)}-s.jpg" alt="" loading="lazy" decoding="async"></span><b>${a.n}</b><small>${GON(S, a)}<span class="al">전체 ${NN(a.c)}곳</span></small></a>`).join('')}</div>${etc(g).filter(a => a.c > 4).map(a => `<a class="lk et" href="#/act/${a.id}"><span><span>${a.n}</span> <span>${NN(a.c)}곳</span></span></a>`).join('')}</section>`).join('')}
  <section class="sec"><p class="sub">다이빙, 별, 서핑처럼 꾸준히 하는 활동을 누르면 아래쪽에서 장비와 판정 기준까지 보실 수 있습니다</p></section><p class="cr" id="nh-acr"></p></div></div>`;
  { const n = ROOT.querySelector('.apj'), io = new IntersectionObserver(() => { if (!n.isConnected) return io.disconnect(); const y = n.getBoundingClientRect().bottom + 40; let k = ''; ROOT.querySelectorAll('.ap').forEach(e => { if (e.getBoundingClientRect().top < y) k = e.id.slice(3); }); if (!k) k = 'water'; n.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.apj === k)); }, { threshold: [0, .05, .2, .5, .8, .95, 1], rootMargin: '-110px 0px -40% 0px' }); ROOT.querySelectorAll('.ap').forEach(e => io.observe(e)); }
  J(`/data/nh/actph.json?v=${VQ}`).then(o => { const e = ROOT.querySelector('#nh-acr'); if (e) e.innerHTML = `<span>사진</span> <span data-noi18n>${[...new Set(Object.values(o).map(x => x[0]))].map(E).join(', ')} (Pixabay)</span>`; }).catch(() => {});
}
const MINE = () => { try { return JSON.parse(localStorage.getItem('nh:mine') || '[]'); } catch { return []; } };
const OLDA = { freedive: 'diving', scuba: 'scuba', surf: 'surf', stars: 'astrophoto', paraglide: 'paraglide', skydive: 'skydive', hike: 'hike', fish: 'fishing', camp: 'camping', flight: 'aviation' };
const HB = { scuba: 'dive', snorkel: 'dive', freedive: 'dive', hike: 'hike', stars: 'star', balloon: 'balloon', aurora: 'aurora' };
async function ACT(run, a) {
  const A = await ACTS(); if (run !== RUN) return; const act = A.find(z => z.id === a); if (!act) { location.replace('#/acts'); return; }
  if (!KEEP) Object.assign(F, F0, { a }); F.a = a; KEEP = false; const pic = !/_etc$/.test(a);
  ROOT.innerHTML = `<div class="ph1${pic ? '' : ' no'}"${pic ? ` style="background:#333 url(/img/nh/a-${PIC(a)}-s.jpg) center/cover"` : ''}>${pic ? `<img src="/img/nh/a-${PIC(a)}.jpg" alt="">` : ''}<div class="tx"><h1>${act.n}</h1><p>${act.c.toLocaleString()}곳을 ${WL()} 날씨로 봅니다</p></div></div><div class="srw">${pageBar()}</div>${a === 'dive' || act.par ? `<nav class="sbt" aria-label="다이빙 종류">${[['dive', '전체'], ['scuba', '스쿠버다이빙'], ['freedive', '프리다이빙']].map(([k, t]) => `<a class="${k === a ? 'on' : ''}" href="#/act/${k}"><span>${t}</span><i>${NN(A.find(z => z.id === k)?.c)}</i></a>`).join('')}</nav>` : ''}${OLDA[a] ? `<section class="sec tight"><button class="minb${MINE().includes(OLDA[a]) ? ' on' : ''}" data-mine="${OLDA[a]}" aria-pressed="${MINE().includes(OLDA[a])}">${MINE().includes(OLDA[a]) ? '내 활동입니다' : '내 활동으로 고르기'}</button> <a class="lk" href="#/activity/${OLDA[a]}">판정 기준과 장비 보기</a></section>` : ''}<div id="nh-fd"></div>`;
  LISTING(run, a);
}

/* ================= 찾기(4만 곳 전부) ================= */
const F0 = { q: '', v: '', a: '', k: '', cc: '', zid: '', w: '', o: '' }, F = { ...F0 }; let KEEP = false;
const FQ = () => Object.entries(F).filter(x => x[1]).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).concat(MO ? `m=${MO}` : []).join('&');
const goF = o => { Object.assign(F, F0, o); const h = `#/find${FQ() ? `/${encodeURIComponent(FQ())}` : ''}`; KEEP = true; location.hash === h ? again() : (location.hash = h); };
async function FIND(run, x) {   // #/find/v=g&k=asia 처럼 고른 것이 주소에 남음(뒤로 가기·새로고침·공유해도 그대로)
  if (!KEEP) { Object.assign(F, F0); const o = new URLSearchParams(x || ''); for (const k in F0) if (o.get(k)) F[k] = o.get(k); if (+o.get('m')) MO = +o.get('m'); } KEEP = false;
  ROOT.innerHTML = `<div class="srw top">${pageBar()}</div><div id="nh-fd"></div>`; LISTING(run, '');
}
const VN = [['', '모두'], ['g', 'GO'], ['h', '주의'], ['x', 'NO-GO'], ['o', '시즌 밖·휴무'], ['-', '예보 없음'], ['i', 'GO 가운데 실내']];
/* 도시 이름으로 찾기(12-23 대표 '도시 이름을 치면 가장 위에 도시가 떠야지'): tools/city_index.py 가 만든 1만 6천 도시 */
const CITY = () => J(`/data/nh/city.json?v=${VQ}`).catch(() => []);
const LC = () => ({ en: 2, ja: 3, zh: 4, es: 5 })[window.__lang] || 1, cityNm = r => r[LC()] || (LC() === 5 && r[2]) || (LC() > 1 && r[2]) || r[1];
const CH0 = [0, 0, 2, 3, 3, 5, 6, 7, 7, 9, 9, 11, 12, 12, 12, 0, 3, 7, 18], JU0 = { 5: 1, 7: 3, 10: 15, 11: 15 };   // 칭따오=칭다오, 푸켓=푸껫: 된소리·거센소리·비슷한 모음을 하나로
const fold = s => { let o = ''; for (const c of nqs(String(s).normalize('NFC'))) { const k = c.charCodeAt(0) - 0xac00; if (k < 0 || k > 11171) { o += c; continue; } const v = (k / 28 | 0) % 21; o += String.fromCharCode(0xac00 + CH0[k / 588 | 0] * 588 + (JU0[v] ?? v) * 28 + k % 28); } return o.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC'); };
const cityHits = (L, q0, max = 6) => {   // 꼭 같은 이름 → 앞이 같은 이름, 그 안에서는 사람 많은 도시부터
  const q = nqs(q0).normalize('NFC'), qs = [q, ...(q.length > 2 && /시$/.test(q) ? [q.slice(0, -1)] : [])], fs = qs.map(fold), o = []; if (!q) return [];
  for (const r of L) { let b = 0; const N = r._n ||= [1, 2, 3, 4, 5].map(i => r[i]).concat(r[13] ? r[13].split('|') : []).filter(Boolean).map(x => nqs(x).normalize('NFC')), M = r._f ||= N.map(fold); for (let i = 0; i < N.length && b < 4; i++) b = Math.max(b, qs.includes(N[i]) ? 4 : fs.includes(M[i]) ? 3 : N[i].startsWith(q) ? 2 : q.length > 1 && M[i].startsWith(fs[0]) ? 1 : 0); if (b > 2 || (b && (r[12] >= 30 || r[11] > 4))) o.push([b, r]); }
  o.sort((a, b) => b[0] - a[0] || b[1][12] - a[1][12] || b[1][11] - a[1][11]); const m = o[0]?.[0] || 0, t = o[0]?.[1];   // 꼭 같은 도시가 있으면 비슷한 이름은 빼고, 그 도시 안의 구(종로구 등)도 뺌
  return o.filter(x => (m < 3 || x[0] === m || x[0] === 2) && (m < 3 || x[1] === t || x[0] > 2 || km(t[8], t[9], x[1][8], x[1][9]) > 40)).filter((x, i) => m < 3 || x[0] > 2 || i < 3).slice(0, max).map(x => x[1]);
};
const nqs = s => String(s).toLowerCase().replace(/[\s·()\-]/g, '');
/* 어느 언어로 쳐도 찾기(12-24 대표 'valais 하면 뜨게'): 영문이면 영어·스페인어, 한자·가나면 일본어·중국어 이름 묶음을 처음 한 번 받아 붙임. 만드는 곳 tools/alt_names.py(다듬는 법이 altN 과 같아야 함) */
const AM = { ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', ł: 'l', đ: 'd', ð: 'd', þ: 'th', ı: 'i' };
const altN = s => String(s).normalize('NFKC').toLowerCase().replace(/[ßæœøłđðþı]/g, c => AM[c]).normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 96)).replace(/[^0-9a-zァ-ヺー一-鿿々가-힣ḁ-ỿа-я]/g, '');
const ALTS = async (X, v) => {
  const k = /[ぁ-ヺ一-鿿]/.test(v) ? 'cj' : /[a-z\u00c0-\u024f\u1e00-\u1eff]/i.test(v) ? 'la' : ''; if (!k || X[`_${k}`]) return; const o = await J(`/data/nh/alt/${k}.json?v=${VQ}`).catch(() => null); if (X[`_${k}`] || !o || o.h !== X.h) return; X[`_${k}`] = 1;
  const add = (t, i, v2) => { t[i] = (t[i] || []).concat(v2.split('|').filter(Boolean).map(x => [x, altN(x)])); }; X.az ||= []; X.ac ||= {}; X.aa ||= {}; o.z.forEach((x, i) => add(X.az, i, x)); for (const c in o.c) add(X.ac, c, o.c[c]); for (const a in o.a) add(X.aa, a, o.a[a]); X.r.forEach((r, i) => { if (o.p[i]) r._a = `${r._a || ''}|${o.p[i]}`; });
};
/* 태그(12-25 묶음 5, tools/tag_build.py): 태그 이름이나 숨은 검색어(눈꽃축제)로 치면 그 태그가 붙은 곳을 다 찾음 */
const TAGS = () => J(`/data/nh/tag.json?v=${VQ}`).catch(() => ({ t: {}, al: {} }));
const tagOf = (G, v) => { const q = altN(v || ''), tr = window.__tr || (s => s); if (!q) return ''; return Object.keys(G.t).find(t => altN(t) === q || altN(tr(t)) === q) || Object.entries(G.al).find(([k]) => altN(k) === q)?.[1] || ''; };
const altHit = (L, q) => { let b = 0, n = ''; if (L && q) for (const [x, y] of L) { const s = y === q ? 3 : y.startsWith(q) ? 2 : q.length > 2 && y.includes(q) ? 1 : 0; if (s > b) { b = s; n = x; } } return b ? { s: b, n } : null; };
/* 12-26 Fable: 여행지·지역 이름과 꼭 같은 말('발리')이면 이름이 같은 다른 나라 작은 도시(인도 발리)보다 그 지역이 먼저. 장소가 더 많은 지역 하나를 고름 */
const homeZone = (X, W, v) => { const q = altN(v || ''); if (!q) return -1; if (!X.zc) { X.zc = []; X.r.forEach(r => { X.zc[r[2]] = (X.zc[r[2]] || 0) + 1; }); } let b = -1; X.z.forEach((z, i) => { if ((altN(z[2]) === q || altHit(X.az?.[i], q)?.s === 3) && (X.zc[i] || 0) > (X.zc[b] || 0)) b = i; }); if (b < 0) { const c = Object.values(W?.city || {}).find(c => altN(c.n) === q || Object.values(c.l || {}).some(x => altN(x) === q)); if (c) b = X.z.findIndex(z => z[0] === c.zid); } return b; };
const homeCity = (X, hz) => c => hz < 0 || c[6] === X.z[hz][1] || c[11] > (X.zc[hz] || 0);
const zoneHits = (X, v, ko) => { const q = altN(v); if (!X.zc) { X.zc = []; X.r.forEach(r => { X.zc[r[2]] = (X.zc[r[2]] || 0) + 1; }); } return X.z.map((z, i) => { const a = altHit(X.az?.[i], q), k = altN(z[2]), s = Math.max(a?.s || 0, k === q ? 3 : k.startsWith(q) ? 2 : ko(z) ? 1 : 0); return s && [s, X.zc[i] || 0, z]; }).filter(Boolean).sort((a, b) => b[0] - a[0] || b[1] - a[1]).map(x => x[2]); };   // 꼭 같은 이름 → 앞이 같은 이름 → 장소 많은 곳
const altP = (r, q) => q.length > 1 && !!r._a && r._a.includes(q);
/* 외국어 이름이 얼마나 맞나: 2 꼭 같음 · 1 앞이 같음 · 0 가운데만 듦(12-26 뮤즈: 영어로 Paris 를 치면 필리핀 parish 성당만 나오던 것) */
const altW = (r, q) => (!r._a ? 0 : `|${r._a}|`.includes(`|${q}|`) ? 2 : `|${r._a}`.includes(`|${q}`) ? 1 : 0);
/* 여러 낱말로 찾기(12-24 대표 '칭다오 잔교 치면 왜 안 나옴'): 이름은 '잔교'뿐이고 칭다오는 지역 칸이라 한 덩어리로는 안 걸렸음.
   낱말마다 이름·체험·지역·나라·도시 둘레 어디에든 맞으면 됨. 붙여 쓴 '칭다오잔교'는 앞의 지역 이름을 떼어 봄. 맞춤 값: 2 = 이름이나 체험에도 맞음, 1 = 지역끼리만 맞음 */
const wordsHit = (X, CT, A, v) => {
  let T = String(v).trim().split(/\s+/).map(nqs).filter(Boolean); const has = c => (c._n ||= [1, 2, 3, 4, 5].map(i => c[i]).concat(c[13] ? c[13].split('|') : []).filter(Boolean).map(x => nqs(x).normalize('NFC')));
  if (T.length === 1 && T[0].length > 3) { const q = T[0]; let b = ''; for (const z of X.z) { const n = nqs(z[2]); if (n.length > 1 && n.length > b.length && q.startsWith(n)) b = n; } for (const c of CT) for (const n of has(c)) if (n.length > 1 && n.length > b.length && q.startsWith(n)) b = n; if (b && q.length - b.length > 1) T = [b, q.slice(b.length)]; }
  if (T.length < 2) return null;
  const P = T.slice(0, 5).map(t => { const f = fold(t), c = CT.filter(c => has(c).includes(t)).sort((a, b) => b[12] - a[12])[0]; const n = altN(t); return { t, f, c, n, z: new Set(X.z.map((z, i) => (nqs(z[2]).includes(t) || altHit(X.az?.[i], n)?.s > 1 || altHit(X.ac?.[z[1]], n)?.s > 1 || (t.length > 1 && nqs(X.cn[z[1]] || '').startsWith(t)) ? i : -1)).filter(i => i >= 0)), a: new Set(A.filter(a => t.length > 1 && (nqs(a.n).includes(t) || altHit(X.aa?.[a.id], n))).map(a => X.a.indexOf(a.id))) }; });
  return r => { let own = 0; for (const p of P) { if (p.z.has(r[2]) || (p.c && r[4] != null && km(p.c[8], p.c[9], r[4], r[5]) <= p.c[10] + .5)) continue; if (p.a.has(r[3]) || (r._q ||= nqs(r[1])).includes(p.t) || altP(r, p.n) || (!p.z.size && !p.c && p.f.length > 1 && (r._f ||= fold(r[1])).includes(p.f))) own = 1; else return 0; } return own + 1; };   // 지역으로 읽히는 낱말은 비슷한 소리로 찾지 않음('발리'가 하와이 '나팔리'로 가던 것)
};
/* 찾는 곳이 없을 때 비슷한 이름(12-26 Fable 4차): 글자를 자모로 풀어 몇 개나 다른지 셈. 도시 → 지역 → 장소 순으로 다섯 개까지 */
const jamo = s => fold(s).normalize('NFD'), dist = (a, b, max) => { if (Math.abs(a.length - b.length) > max) return 99; let P = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const C = [i]; let lo = i; for (let j = 1; j <= b.length; j++) { C[j] = Math.min(P[j] + 1, C[j - 1] + 1, P[j - 1] + (a[i - 1] !== b[j - 1])); if (C[j] < lo) lo = C[j]; } if (lo > max) return 99; P = C; } return P[b.length]; };
const likeNames = (X, CT, v0) => {
  const v = v0.trim().replace(/^(.*?)(.)(.)$/, (m, a, b, c) => { const B = b.normalize('NFD'), C = c.normalize('NFD'); return a + b && (b === c || (C.length === 2 && C[0] === 'ᄋ' && B[1] === C[1] && B.length === 2)) ? a + b : m; });   // 제주우→제주, 파리이→파리: 끝소리를 길게 눌러 친 것(12-26 피클 7차)
  const q = jamo(v), max = q.length < 4 ? 0 : q.length < 8 ? 1 : q.length < 14 ? 2 : 3; if (!max) return []; const o = new Map(), put = (n, s, w) => { const d = dist(q, s, max); if (d <= max && (!o.has(n) || o.get(n)[0] > d)) o.set(n, [d, w]); };
  for (const c of CT) if (c[12] >= 30 || c[11] > 4) for (const n of [c[1], cityNm(c)]) if (n) put(cityNm(c), jamo(n), 1e6 + c[12]);
  X.z.forEach((z, i) => put(z[2], jamo(z[2]), 5e5 + (X.zc?.[i] || 0))); if (o.size < 5) for (const p of X.r) { const n = String(p[1]).split('(')[0].trim(); if (n) put(n, jamo(n), 0); }
  return [...o].sort((a, b) => a[1][0] - b[1][0] || b[1][1] - a[1][1]).slice(0, 5).map(x => x[0]);
};
/* 검색 창에서도 비슷한 이름(12-26 뮤즈 7차): 누르면 그 이름으로 다시 찾음 */
/* ---- 12-28 Fable 2차: 검색이 뜻부터 알아듣게 ----
   ① 하고 싶은 것·태그와 꼭 같은 말(오로라, 스키, 별, 바다)은 그것을 맨 위에, 소리만 비슷한 먼 도시는 아래로
   ② '제주도', '오사카 맛집', '오로라 여행'처럼 군말이 붙으면 떼고 다시 찾음(무엇으로 찾았는지 한 줄)
   ③ 둘러보기 묶음 284개도 검색에 나옴(데이트, 혼자, 아이랑, 비 오는 날) */
/* 묶음을 더하면 여기 손대지 않아도 검색됨: 제목·한 줄 설명·검색 낱말(kw, tools/ex_kw.json)을 자료에서 바로 읽음. 예전 묶음 21개(ex.json)도 같이 */
let _ex2; const EX2 = () => (_ex2 ||= (async () => {
  const lg = window.__lang || 'ko', [A, B, T] = await Promise.all([J(`/data/nh/ex2.json?v=${VQ}`), J(`/data/nh/ex.json?v=${VQ}`), lg === 'ko' ? null : J(`/data/nh/ex2.${lg}.json?v=${VQ}`).catch(() => null)]), t = s => (T ? T[s] || window.__tr?.(s) || s : s), g = {};
  for (const [k, v] of Object.entries(B?.g || {})) if (v.L) g[k] = { n: t(v.n), p: '', c: '', I: v.L.map(x => x[0]), kw: T ? T._kw?.[k] || [] : A.kb?.[k] || [] };
  for (const [k, v] of Object.entries(A.g)) g[k] = { n: t(v.n), p: t(v.p), c: t(v.c), mo: v.mo, I: v.I, kw: T ? T._kw?.[k] || [] : v.kw || [] };
  if (T) for (const k in g) if (/[가-힣]/.test(g[k].n)) delete g[k];
  return { g };
})().catch(() => { _ex2 = null; return null; }));
const FILL = new Set('trip travel vacation holiday tour tours 여행 여행지 여행코스 관광 관광지 명소 추천 날씨 구경 코스 일정 가볼만한곳 가볼만한 가볼 만한 곳 갈만한곳 근처 근교 주변 맛집 놀거리 볼거리 할거리 어디 핫플 투어 자유여행 당일치기 비오는날 비오는 비올때 비올 때 날 비 우천 장마 우기 건기 실내 언제 몇월 시기 옷차림'.split(' '));
/* 12-28 '제주 비오는날', '제주 실내'가 0곳이던 것: 곳 이름과 하고 싶은 말을 갈라 읽음 */
const RAINQ = /실내|비\s*오는\s*날?|비\s*올\s*때?|비\s*와도|우천|장마/, ASK = v => { const rain = RAINQ.test(v), mo = +(/(?:^|[^\d])(1[0-2]|[1-9])월/.exec(v) || [])[1] || 0, q = String(v).replace(RAINQ, ' ').replace(/(^|[^\d])(1[0-2]|[1-9])월/g, '$1 ').trim().split(/\s+/).filter(t => t && !FILL.has(t)).join(' '); return { rain, mo, q }; };
const FEND = /(여행지|여행코스|자유여행|여행|관광지|관광|가볼만한곳|갈만한곳|명소|추천|날씨|맛집|근교|근처|당일치기)$/;
const looser = v => {   // 한 단계 느슨한 말. 없으면 ''
  const T = String(v).trim().split(/\s+/).filter(Boolean), K = T.filter(t => !FILL.has(t) && !/^\d{1,2}월$/.test(t)); if (K.length && K.length < T.length) return K.join(' ');
  if (T.length === 1) { const t = T[0], a = t.replace(FEND, ''); if (a && a !== t && a.length > 1) return a; if (t.length > 2 && /[가-힣][도시]$/.test(t)) return t.slice(0, -1); }
  return '';
};
const STOP = new Set('오는 날 좋은 곳 때 갈 만한 하기 가기 싶은 가는 하는 볼 할 수 있는 같이 함께 그리고 에서'.split(' '));
const KONT = { 아시아: 'asia', 유럽: 'europe', 북미: 'namerica', 중미: 'namerica', 남미: 'samerica', 중동: 'mideast', 아프리카: 'africa', 오세아니아: 'oceania', 남극: 'antarctica' };
const JOSA = '이랑 랑 하고 에서 으로 와 과 로 에 의 은 는 이 가 을 를 도'.split(' ');
const SYN = { 맛집: ['먹거리', '먹자골목', '해산물'], 먹거리: ['먹거리', '먹자골목'], 음식: ['먹거리', '먹자골목'], 비: ['비가와도', '비와도', '비오는'], 비오는날: ['비가와도', '비와도', '비오는'], 우천: ['비가와도', '비와도'], 장마: ['비가와도', '비와도'], 실내: ['실내'], 아이: ['아이'], 아기: ['아이'], 애기: ['아이'], 유아: ['아이'], 가족: ['삼대', '아이도'], 부모님: ['삼대'], 효도: ['삼대'], 커플: ['데이트'], 연인: ['데이트'], 신혼여행: ['물위숙소'], 허니문: ['물위숙소'], 당일치기: ['당일로', '하루만에'], 근교: ['당일로'], 혼행: ['혼자'], 친구: ['셋이'], 무료: ['무료', '공짜', '돈안받는', '표없이'], 공짜: ['무료', '공짜', '돈안받는', '표없이'], 겨울: ['겨울'], 눈썰매: ['썰매'], 썰매: ['썰매'], 여름: ['여름', '더위'] };
const bundleHits = (B2, v, ok) => {
  if (!B2?.g) return []; const nq = s => String(s).toLowerCase().replace(/[\s·()\-,]/g, ''), W = String(v).trim().split(/\s+/).filter(Boolean), whole = nq(v), T = new Set();
  const S2 = new Set(); if (SYN[whole]) SYN[whole].forEach(x => S2.add(x)); else for (const w0 of W) { const C = new Set([w0]); if (w0.length > 2) for (const j of JOSA) if (w0.endsWith(j) && w0.length - j.length > 1) C.add(w0.slice(0, -j.length)); for (const t of C) { if (!t || STOP.has(t)) continue; if (SYN[t]) SYN[t].forEach(x => S2.add(x)); if (!FILL.has(t)) T.add(nq(t)); } }
  const mth = new Date().getMonth() + 1, o = [];
  for (const [k, g] of Object.entries(B2.g)) { const n = nq(g.n), p = nq(g.p), kw = (g.kw || []).map(nq); let b = 0; if (kw.includes(whole)) b = 5; else for (const t of T) { if (t.length > 1 && kw.includes(t)) b = Math.max(b, 4); else if (t.length > 1 && /[぀-ヿ一-龥]/.test(t) && n.includes(t)) b = Math.max(b, 3); }   // 검색 낱말이 꼭 맞으면 맨 앞(아이랑 → 아이와 함께)
    const wn = g.n.split(/[\s,·]+/), wp = g.p.split(/[\s,·]+/), st = (L, t) => L.some(x => (t.length < 2 ? x === t || (x.startsWith(t) && x.length === t.length + 1 && /[이가은는을를와과도에의]$/.test(x)) : x.toLowerCase().startsWith(t)));   // 낱말 앞머리로만('스키'가 '위스키'에 걸리지 않게)
    for (const t of T) { if (!t) continue; if (st(wn, t)) b = Math.max(b, 3); else if (st(wp, t)) b = Math.max(b, 2); }
    for (const t of S2) { if (n.includes(t)) b = Math.max(b, 3); else if (p.includes(t)) b = Math.max(b, 2); else if (nq(g.c).includes(t)) b = Math.max(b, 1); }
    if (b) o.push([b, g.mo ? (g.mo.includes(mth) ? 0 : 2) : 1, -(g.I?.length || 0), k, g]); }
  return o.sort((a, b) => b[0] - a[0] || a[1] - b[1] || a[2] - b[2]).filter(x => x[1] < 2 || x[0] > 2).filter(x => !ok || ok(x[4])).slice(0, 3).map(x => [x[3], x[4]]);
};
const likeRow = (X, CT, v) => (L => (L.length ? `<p class="sub sm">비슷한 이름</p>${L.map(n => `<button data-like="${E(n)}"><span data-noi18n>${E(n)}</span></button>`).join('')}` : ''))(likeNames(X, CT, v));
let HERE = null;
async function LISTING(run, fixed) {
  const CT = F.q ? await CITY() : []; if (run !== RUN) return;
  const fd = ROOT.querySelector('#nh-fd'); fd.innerHTML = `<div class="fw"><aside class="fs sk0"></aside><div class="fr"><div class="cg">${CDK(10)}</div></div></div>`;
  const [X, A, C, S, M, W] = await Promise.all([IDX(), ACTS(), CTRY(), STAT(), CAND(+D().slice(5, 7)), WIN()]); if (F.q) await ALTS(X, F.q); const TG = F.q ? await TAGS() : null, tgk = TG ? tagOf(TG, F.q) : ''; if (run !== RUN) return; const qa = altN(F.q || ''), tgs = tgk ? new Set(TG.t[tgk]) : null;
  X.pos ||= new Map(X.r.map((q, i) => [q[0], i])); const mon = 1 << (+D().slice(5, 7) - 1), an = Object.fromEntries(A.map(a => [a.id, a.n])), nx = X.nq ||= X.r.map(q => nqs(q[1])), one = !!S.s;
  const fav = new Map(); { const g = Object.values(M).map(l => l.filter(q => { const k = X.pos.get(q[0]); return k != null && X.r[k][6] & 8192; })); for (let i = 0, n = 0; g.some(l => l[i]); i++) for (const l of g) if (l[i]) { const k = X.pos.get(l[i][0]); if (k != null && !fav.has(k)) fav.set(k, k); n++; } X.r.slice(0, 700).forEach((r, k) => { if (r[6] & 8192 && (!(r[6] & 4095) || r[6] & mon)) fav.set(k, k); }); }
  const RK = { g: 0, h: 1, i: 2, x: 3, s: 4, c: 5 };
  const calc = () => {   // 한 번 훑어 결과와 칸마다의 곳 수를 같이 셈(그 칸 자기 조건만 빼고)
    const q = nqs(F.q), hz = q ? homeZone(X, W, F.q) : -1, zq = q ? new Set(X.z.map((z, i) => (nqs(z[2]).includes(q) || nqs(X.cn[z[1]] || '') === q || altHit(X.az?.[i], qa) || altHit(X.ac?.[z[1]], qa)?.s === 3 || CONT.some(k => nqs(k[1]) === q && S.zk[i] === k[0]) ? i : -1)).filter(i => i >= 0)) : null, aq = q ? new Set(A.filter(a => nqs(a.n).includes(q) || altHit(X.aa?.[a.id], qa)).map(a => X.a.indexOf(a.id))) : null, wq = q ? wordsHit(X, CT, A, F.q) : null;
    /* 이름이 꼭 같은 도시의 장소도 넣고, 그 말이 낱말 중간에만 든 곳은 맨 뒤로(12-25 점검 20번: '파리'에 사파리가 먼저 나오던 것) */
    const ci = q ? CT.filter(c => [1, 2, 3, 4, 5].map(i => c[i]).concat(c[13] ? c[13].split('|') : []).some(x => x && nqs(x).normalize('NFC') === q)).filter(homeCity(X, hz)).sort((a, b) => b[11] - a[11]).slice(0, 4) : [], inC = r => r[4] != null && ci.some(c => km(c[8], c[9], r[4], r[5]) <= c[10] + .5), lo = String(F.q || '').trim().toLowerCase(), back = i => { const r = X.r[i], k = nx[i].indexOf(q); if (k < 0 && qa.length > 1 && altP(r, qa) && !altW(r, qa) && !zq.has(r[2]) && !inC(r)) return true; return q.length > 1 && k > 0 && ![' ', '·', '('].some(s => r[1].toLowerCase().includes(s + lo)) && !nqs(X.z[r[2]][2]).startsWith(q) && !inC(r); };
    const xq = q.length > 1 && (ci.length > 0 || X.z.some(z => nqs(z[2]) === q));   // 12-26 뮤즈: 도시·지역 이름을 쳤으면 낱말 중간에만 든 곳(파리 → 사파리, 발레 → 키발레)은 아예 뺌
    const tq = tgs && /^[가-힣]+$/.test(q) ? new RegExp(`(^|[^가-힣])${[...q].join('\\s*')}(?=$|[^가-힣]|장|점프|리조트|학교|박물관|축제|투어|체험|비행|월드|타운|클럽|코스|하우스|여행|명소|캠프|관측)`) : null;   // 12-26 뮤즈: 활동을 쳤으면 글자만 겹치는 곳(스키 → 스키너 플라자)은 뺌
    const L = [], n = { v: {}, k: {}, cc: {}, a: {}, zid: {} }, add = (o, k) => { o[k] = (o[k] || 0) + 1; };
    X.r.forEach((r, i) => {
      if (q && !tgs?.has(r[0]) && !zq.has(r[2]) && !nx[i].includes(q) && !altP(r, qa) && !aq.has(r[3]) && !wq?.(r) && !inC(r)) return; if (xq && back(i) && !tgs?.has(r[0]) && !aq.has(r[3])) return; if (hz >= 0 && r[2] !== hz && !tgs?.has(r[0]) && !nx[i].includes(q) && !altW(r, qa) && !inC(r)) return; if (tq && !tgs.has(r[0]) && !zq.has(r[2]) && !aq.has(r[3]) && !inC(r) && nx[i].includes(q) && !tq.test(r[1])) return; const z = X.z[r[2]], c = S.s ? S.s[i] : '', k = S.zk[r[2]], a = X.a[r[3]];
      const f = [!F.v || c === F.v || (F.v === 'o' && (c === 's' || c === 'c')) || (F.v === 'g' && c === 'i' && !(F.a && OUTA.has(a))), !F.k || k === F.k, !F.cc || z[1] === F.cc, INA(F.a, a), !F.zid || z[0] === F.zid], no = f.filter(b => !b).length; if (no > 1) return;
      if (!no) L.push(i); if (!no || !f[0]) { add(n.v, c); add(n.v, ''); if (c === 's' || c === 'c') add(n.v, 'o'); if (c === 'i' && !(F.a && OUTA.has(a))) add(n.v, 'g');   /* 12-25: 활동을 고르지 않은 전체 목록에서는 실내를 모두 GO에 넣어 칸을 더하면 전체 수와 같음 */
      } if (!no || !f[1]) add(n.k, k); if (!no || !f[2]) add(n.cc, z[1]); if (!no || !f[3]) { add(n.a, a); if (DIVE.includes(a)) add(n.a, 'dive'); } if (!no || !f[4]) add(n.zid, z[0]);
    });
    const sc = i => { const c = S.s ? S.s[i] : '', r = X.r[i]; return (q && (hz >= 0 ? r[2] === hz : ci.length && inC(X.r[i])) ? -2e7 : q && back(i) ? 2e7 : 0) + (q && /복제|모형|미니어처|미니 |[Rr]eplica|[Mm]iniature/.test(r[1]) && !/복제|모형|미니/.test(q) ? 1.5e7 : 0) + (F.v || !S.s ? 0 : (RK[c] ?? 6) * 1e6) + (fav.has(i) ? fav.get(i) : 1e5 + (r[4] == null ? 5e5 : 0) + (r[6] & 8192 ? 0 : 3e5) + ((r[6] & 4095) && !(r[6] & mon) ? 2e5 : 0) + i); };
    const O = L.map(i => [sc(i), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]), head = O.slice(0, 900), by = new Map(), out = []; if (F.cc) return { L: O, n };
    let g0 = null; const flush = () => { for (let t = 0; by.size; t++) for (const [k, l] of by) { out.push(l.shift()); if (!l.length) by.delete(k); } }; for (const i of head) { const c = F.v || !S.s ? '' : S.s[i], nf = !fav.has(i) + c + (q && ci.length && inC(X.r[i]) ? 'a' : q && back(i) ? 'b' : ''); if (nf !== g0) { flush(); g0 = nf; } const k = X.z[X.r[i][2]][1]; (by.get(k) || by.set(k, []).get(k)).push(i); } flush();   // 앞쪽은 나라를 번갈아(한 나라로 몰리지 않게)
    return { L: out.concat(O.slice(900)), n };
  };
  const it = (on, d, t, c) => `<button class="${on ? 'on' : ''}" ${d}><span>${t}</span>${c != null ? `<i>${NN(c)}</i>` : ''}</button>`;
  let R, at = 0, io;
  // 순서 고르기(12-24 피클 점검): 추천순 말고도 이번 주 GO가 많은 순·가까운 순·이름순
  const PD = S.s && !MO ? await PRE() : null, OD = [['', '추천순', '많이 찾는 곳을 나라를 번갈아 먼저 보여 드립니다'], ...(S.s && !MO ? [['week', '이번 주 GO가 많은 순', '7일 가운데 GO인 날이 많은 곳부터입니다']] : []), ['near', '가까운 순', '지금 계신 곳에서 가까운 곳부터입니다. 위치는 저장하지 않습니다'], ['name', '이름순', '가나다 순서입니다']];
  const order = L => { if (F.o === 'week' && PD) { const ds = Array.from({ length: 7 }, (_, i) => PD.d[addD(D0(), i)]).filter(Boolean), g = i => ds.reduce((n, s) => n + (s[i] === 'g' || (s[i] === 'i' && !OUTA.has(X.a[X.r[i][3]]))), 0), m = new Map(L.map(i => [i, g(i)])); return L.map((i, k) => [i, k]).sort((a, b) => m.get(b[0]) - m.get(a[0]) || a[1] - b[1]).map(x => x[0]); }
    if (F.o === 'near' && HERE) { const m = new Map(L.map(i => [i, X.r[i][4] == null ? 1e9 : km(HERE[0], HERE[1], X.r[i][4], X.r[i][5])])); return [...L].sort((a, b) => m.get(a) - m.get(b)); }
    if (F.o === 'name') { const c = new Intl.Collator('ko'), h = i => (/^[가-힣]/.test(X.r[i][1]) ? 0 : 1); return [...L].sort((a, b) => h(a) - h(b) || c.compare(X.r[a][1], X.r[b][1])); } return L; };
  if (F.o === 'near' && !HERE) F.o = '';
  const side = n => {
    const cs = C.filter(c => (!F.k || CONT.find(k => k[0] === F.k)?.[1] === c.cont) && (n.cc[c.code] || F.cc === c.code)).sort((a, b) => (n.cc[b.code] || 0) - (n.cc[a.code] || 0)), sub = F.v === 'g' ? 'GO' : F.v === 'x' ? 'NO-GO' : '';
    const g = [['o', '순서', OD.map(([k, t]) => it(F.o === k, `data-ff="o" data-fx="${k}"`, t)).join('')], ['v', '판정', S.s && one ? VN.map(([k, t]) => it(F.v === k, `data-ff="v" data-fx="${k}"`, 'ghx'.includes(k || '?') ? VC(k) : k === 'i' && F.a ? '실내' : t, n.v[k] || 0)).join('') : ''],
      ['k', '대륙', it(!F.k, 'data-ff="k" data-fx=""', '전 세계') + CONT.filter(k => n.k[k[0]]).map(([k, t]) => it(F.k === k, `data-ff="k" data-fx="${k}"`, t, n.k[k])).join('')],
      ['cc', '나라', it(!F.cc, 'data-ff="cc" data-fx=""', '모든 나라') + cs.map(c => it(F.cc === c.code, `data-ff="cc" data-fx="${c.code}"`, E(c.n), n.cc[c.code] || 0)).join('')],
      ...(F.cc ? [['zid', '지역', it(!F.zid, 'data-ff="zid" data-fx=""', '모든 지역') + X.z.filter(z => z[1] === F.cc && n.zid[z[0]]).sort((a, b) => n.zid[b[0]] - n.zid[a[0]]).map(z => it(F.zid === z[0], `data-ff="zid" data-fx="${z[0]}"`, E(z[2]), n.zid[z[0]])).join('')]] : []),
      ...(fixed ? [] : [['a', '체험', it(!F.a, 'data-ff="a" data-fx=""', '모든 체험') + A.filter(a => n.a[a.id] && !(/_etc$/.test(a.id) && a.c < 10 && F.a !== a.id) && (!a.par || INA('dive', F.a) && F.a)).sort((a, b) => n.a[b.par || b.id] - n.a[a.par || a.id] || !!a.par - !!b.par).map(a => it(F.a === a.id, `data-ff="a" data-fx="${a.id}"`, a.n, n.a[a.id])).join('')]])];
    const cur = { o: OD.find(o => o[0] === F.o)?.[1], v: VN.find(v => v[0] === F.v)?.[1], k: CONT.find(k => k[0] === F.k)?.[1], cc: X.cn[F.cc], zid: X.z.find(z => z[0] === F.zid)?.[2], a: an[F.a] };
    return g.filter(x => x[2]).map(([k, t, h]) => `<div class="fg f-${k}"><button class="fh${F[k] ? ' set' : ''}" data-fo="${k}"><span>${t}</span><b>${F[k] ? E(cur[k] || '') : ''}</b>${I('caret-down')}</button><div class="fl">${h}</div></div>`).join('');
  };
  const more = () => { const g = fd.querySelector('.cg'); if (!g) return; const N = F.w ? (wide() ? 18 : 12) : 30, h = R.L.slice(at, at + N).map(i => card(fromIdx(X, i), S.s && one ? S.s[i] : '', F.w)).join(''); at += N; g.insertAdjacentHTML('beforeend', h); wire(g); if (F.v && one) g.querySelectorAll('[data-c]').forEach(e => { if ('ghx'.includes(F.v)) e.dataset.w = F.v; }); if (at >= R.L.length) { io?.disconnect(); fd.querySelector('.fe').hidden = true; } };
  const draw = () => {
    R = calc(); R.L = order(R.L); at = 0; io?.disconnect(); const q = nqs(F.q), hz = q ? homeZone(X, W, F.q) : -1, hs = q ? cityHits(CT, F.q).filter(homeCity(X, hz)) : [], hk = new Set(hs.map(r => r[0])), ct = q ? Object.entries(W.city).filter(([k, c]) => !hk.has(k) && (nqs(c.n).includes(q) || nqs(c.c) === q)) : [], zh = q ? zoneHits(X, F.q, z => nqs(z[2]).includes(q)).filter(z => !hk.has(z[0]) && !ct.some(c => c[1].zid === z[0]) && !hs.some(r => r[7] === z[0] && r[11] >= (X.zc?.[X.z.indexOf(z)] || 0) * .95)).slice(0, 6) : F.zid ? X.z.filter(z => z[0] === F.zid) : [], st = fd.querySelector('.fs')?.scrollTop || 0;
    const tt = [F.zid ? E(X.z.find(z => z[0] === F.zid)?.[2] || '') : F.cc ? E(X.cn[F.cc]) : F.k ? CONT.find(k => k[0] === F.k)[1] : F.q ? (tgk && altN(tgk) === qa ? `<span>${E(tgk)}</span>` : `<span data-noi18n>${E(F.q)}</span>`) : '전 세계', !fixed && F.a ? an[F.a] : ''].filter(Boolean);
    const zA = z => `<a href="#/go/${z[0]}"><b>${E(z[2])}</b><small><span>${E(X.cn[z[1]])}</span> · <span>지역 전체</span> · <span>${NN(X.zc?.[X.z.indexOf(z)] || 0)}곳</span></small></a>`;
    const LN = !R.L.length && F.q ? likeNames(X, CT, F.q) : [];
    fd.innerHTML = `<div class="fw"><aside class="fs">${side(R.n)}${MO || T().from !== baseDay() || T().to !== baseDay() || Object.keys(F0).some(k => F[k] && k !== 'w' && k !== 'o' && !(fixed && k === 'a')) ? '<button class="lk fclr" data-fclear>고른 것 모두 지우기</button>' : ''}</aside><div class="fr"><div class="fhd"><div><h1>${tt.map(t => `<span>${t}</span>`).join(' ')}${F.v && S.s ? ` ${'ghx'.includes(F.v) ? VC(F.v) : `<span>${VN.find(v => v[0] === F.v)?.[1] || ''}</span>`}` : ''}</h1><p class="sub"><span>${WL()}</span> <b data-noi18n>${NN(R.L.length)}</b>${/^e[ns]/.test(window.__lang || '') ? ' ' : ''}<span>곳</span></p><p class="sub sm"><span>${!R.L.length ? '' : !F.o && (F.cc || hz >= 0) ? '많이 찾는 곳부터 보여 드립니다' : OD.find(o => o[0] === F.o)?.[2] || ''}</span></p></div><div class="vwm"><button class="${F.w ? '' : 'on'}" data-ff="w" data-fx="">사진</button><button class="${F.w ? 'on' : ''}" data-ff="w" data-fx="1">창문</button></div></div>
    ${hs.length || ct.length || zh.length ? `<div class="zl">${hz >= 0 ? zh.filter(z => z === X.z[hz]).map(zA).join('') : ''}${hs.map(r => `<a href="#/go/${E(r[0])}"><b data-noi18n>${E(cityNm(r))}</b><small><span>${E(X.cn[r[6]] || '')}</span> · <span>도시와 주변</span> · <span>${NN(r[11])}곳</span></small></a>`).join('')}${ct.map(([k, c]) => `<a href="#/go/${k}"><b>${E(c.n)}</b><small>여행지로 보기</small></a>`).join('')}${zh.filter(z => hz < 0 || z !== X.z[hz]).map(zA).join('')}</div>` : ''}
    ${MO && FAR && +FAR.slice(5, 7) === MO ? `<p class="sub nt">${MO}월 ${+FAR.slice(8)}일은 아직 예보가 닿지 않아 ${MO}월의 지난 5년 기록으로 봅니다</p>` : MO ? `<p class="sub nt">${MO}월은 ${MO === +D0().slice(5, 7) ? '한 달 전체를' : '아직 예보가 없어'} 지난 5년 기록으로 봅니다</p>` : !S.s && R.L.length ? '<p class="sub nt">이 날짜는 전체 판정을 미리 해 두지 않아 화면에 보이는 곳부터 판정합니다</p>' : ''}
    ${R.L.length ? LATE() : ''}<div class="cg${F.w ? ' cw0' : ''}"></div>${R.L.length ? '' : `<div class="fnone"><p class="sub"><b>${F.q ? '찾는 곳이 아직 없습니다' : '조건에 맞는 곳이 없습니다'}</b></p><p class="sub">${F.q ? '짧은 이름이나 도시 이름으로 다시 찾아보십시오' : '조건을 하나씩 지우면 다시 나옵니다'}</p>${LN.length ? `<p class="sub"><b>비슷한 이름</b></p><p class="fnb fnl">${LN.map(n => `<a class="lk" href="#/find/${/[&+%#]/.test(n) ? encodeURIComponent(`q=${encodeURIComponent(n)}`) : `q=${encodeURIComponent(n)}`}" data-noi18n>${E(n)}</a>`).join('')}</p>` : ''}<p class="fnb"><button class="lk" data-nh="search">다시 찾기</button><button class="lk" data-fclear>고른 것 모두 지우기</button></p></div>`}<div class="fe"></div></div></div>`;
    fd.querySelector('.fs').scrollTop = st; more(); io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { more(); io.unobserve(fd.querySelector('.fe')); if (at < R.L.length) requestAnimationFrame(() => io.observe(fd.querySelector('.fe'))); } }, { rootMargin: '900px' }); if (at < R.L.length) io.observe(fd.querySelector('.fe'));
  };
  /* 12-25 대표 녹화 '나라 고르면 지역이 안 눌림': 아이폰은 옆으로 미는 줄(.fs) 안의 고정 창을 그 줄에서 잘라 버림. 폰에서는 줄 밖(body)에 뜨는 창으로 고름 */
  const pick = (b, o) => {
    const d = b.dataset; if ('fclear' in d) { const dt = MO || T().from !== baseDay() || T().to !== baseDay(); const n = Object.keys(F0).some(k => F[k] && !'qwo'.includes(k) && !(fixed && k === 'a')); Object.assign(F, F0, { w: F.w, o: F.o, a: fixed, q: n || dt ? F.q : F0.q }); if (dt) { MO = 0; setTrip(null); o?.remove(); if (!fixed) history.replaceState(history.state, '', `#/find${FQ() ? `/${encodeURIComponent(FQ())}` : ''}`); scrollTo(0, 0); return again(); } /* 12-26 뮤즈 4차: 날짜를 지워도 판정 자료가 옛 날짜 것으로 남던 것 */ } else if (d.ff === 'o' && d.fx === 'near' && !HERE) { b.innerHTML = '<span>위치를 확인하고 있습니다</span>'; const no = () => { o?.remove(); draw(); fd.querySelector('.fhd .sm').innerHTML = '<span>위치를 받지 못했습니다. 브라우저 설정에서 위치를 허용해 주십시오</span>'; }; if (!navigator.geolocation) return no(); navigator.geolocation.getCurrentPosition(p => { HERE = [p.coords.latitude, p.coords.longitude]; F.o = 'near'; o?.remove(); draw(); }, no, { timeout: 12000, maximumAge: 6e5 }); return; } else { F[d.ff] = d.fx; if (d.ff === 'k') F.cc = F.zid = ''; if (d.ff === 'cc') F.zid = ''; } o?.remove();
    if (!fixed) history.replaceState(history.state, '', `#/find${FQ() ? `/${encodeURIComponent(FQ())}` : ''}`); { const b = document.querySelector('.qsb')?.closest('.sr'); if (b) b.outerHTML = pageBar(); } draw(); const y = fd.getBoundingClientRect().top + scrollY - 76; if (scrollY > y) scrollTo(0, y);
  };
  fd.onclick = e => {
    const b = e.target.closest('button'), d = b?.dataset; if (!b) return;
    if (d.fo) { if (wide()) return; const o = sheet(b.querySelector('span').textContent, `<div class="fl">${b.nextElementSibling.innerHTML}</div>`); o.querySelector('.fl').onclick = v => { const x = v.target.closest('[data-ff]'); if (x) pick(x, o); }; return; }
    if (d.ff == null && !('fclear' in d)) return; e.stopPropagation(); pick(b);
  };
  draw();
}

/* ================= 여행지 ================= */
let MAP = null;
const km = (a, b, c, d) => { const r = Math.PI / 180, h = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
async function zoneOf(k) {   // 도시 열쇠(bali) 또는 지역 id → 한 모양
  const [W, zs, cs, CL] = await Promise.all([WIN(), ZONES(), CTRY(), k.includes('.') ? J(`/data/nh/city/${k.slice(0, 2)}.json?v=${VQ}`).catch(() => []) : 0]), q0 = CL && CL.find(r => r[0] === k), q = q0 && { zid: q0[7], n: cityNm(q0), lat: q0[8], lon: q0[9], r: q0[10] }, c = W.city[k], z = zs.find(x => x[0] === (c?.zid || q?.zid || k.split('.')[0])); if (!z) return null;
  const [list, meta] = await Promise.all([J(`/data/world/pt/${z[1]}/${z[0]}.json?v=20270101011900`).catch(() => []), J(`/data/world/zones/${z[1]}.json?v=20270101011900`).catch(() => [])]); const mz = meta.find(x => x.id === z[0]) || {}, rank = new Map((mz.top || []).map((id, i) => [id, i]));
  let P = list.map(p => fromPt(p, z[0], z[1])).sort((a, b) => (rank.get(a.id) ?? 99) - (rank.get(b.id) ?? 99) || !!b.ph - !!a.ph), far = 0;
  if (c) { const n = P.filter(p => p.lat != null && km(c.lat, c.lon, p.lat, p.lon) <= 70); if (n.length >= 8) { far = P.length - n.length; P = n; } }
  if (q) { const D2 = p => (p.lat == null ? 1e6 : km(q.lat, q.lon, p.lat, p.lon)), n = P.filter(p => D2(p) <= q.r + .5); far = P.length - n.length; P = n; }
  let cl = c?.cl, t = c?.t; if (!cl) { const r = await zoneClimRec(z[0]).catch(() => null), b = r?.a?.sightsee?.b; if (b) cl = Array.from({ length: 12 }, (_, i) => Math.round(((b[i * 2] ?? 0) + (b[i * 2 + 1] ?? 0)) / 2)); }
  /* 큰 사진(12-24): 그 지역에서 먼저 나오는 곳 가운데 밤하늘·실내가 아닌 첫 사진. 어디 사진인지 이름과 작가를 같이 적음 */
  const LP = new Map(list.map(x => [x.id, x])), HP = P.map(p => LP.get(p.id)).filter(x => x?.ph?.[0]?.u), hp = c ? null : HP.find(x => !/^(stars|aurora|museum|cave|scuba|freedive|snorkel|event)$/.test(x.a || '')) || HP[0], hc = c ? { by: c.by } : hp && { id: hp.id, n: hp.n, by: hp.ph[0].by, lic: hp.ph[0].lic };
  const hero = c ? `/img/nh/c-${c.u}.jpg` : hp ? thumb(hp.ph[0].u, 1280) : mz.hero?.u ? thumb(mz.hero.u, 1280) : '';
  return { k, zk: `${z[1]}~${k}`, zid: z[0], cc: z[1], n: c?.n || q?.n || z[2], c: c?.c || cs.find(x => x.code === z[1])?.n || '', lat: c?.lat ?? q?.lat ?? z[4], lon: c?.lon ?? q?.lon ?? z[5], P, far, cl, t, hero, hc: hero ? hc : null, bb: z[11] };
}
const DAYS = async (run, z) => {   // 날짜 줄: 날마다 그날 날씨 모양
  const el = ROOT.querySelector('.dy'); if (!el) return;
  if (MO) { el.innerHTML = Array.from({ length: 12 }, (_, i) => `<button class="${MO === i + 1 ? 'on' : ''}" data-mo="${i + 1}"><b>${i + 1}월</b><small>${z.cl ? z.cl[i] + '%' : ''}</small></button>`).join(''); }
  else {
    const ds = Array.from({ length: 16 }, (_, i) => addD(D0(), i)), R = range(); el.innerHTML = ds.map(d => `<button class="${R.includes(d) ? 'on' : ''}" data-day="${d}" aria-label="${dTxt(d)}"><small>${wd(d)}</small><b data-noi18n>${+d.slice(8)}</b><i class="ph"></i><u data-noi18n></u></button>`).join('');
    const fc = await forecast(z.lat, z.lon, false, '', z.zk); if (run !== RUN || !fc?.raw) return; el.querySelectorAll('[data-day]').forEach(b => { const w = dayExt(fc.raw, b.dataset.day); if (w) { b.querySelector('i').className = `ph ph-${w.icon}`; b.querySelector('u').textContent = `${w.tmax}°`; b.title = w.word || ''; } });
  } const o = el.querySelector('.on'); if (o) el.scrollLeft = o.offsetLeft - 80;
};
const WHYT = { heat: '한낮 기온이 35°C를 넘는 날이 많습니다', cold: '한낮에도 몹시 추운 날이 많습니다', rain: '비가 많이 오는 날이 잦습니다', wind: '바람이 센 날이 많습니다' };
async function WHY(run, z) {   // 비율이 낮은 달은 왜 낮은지 한 줄로(12-23 룩소르 8월 0%)
  const f = (await zoneClimRec(z.zid).catch(() => null))?.a?.sightsee?.fail, el = ROOT.querySelector('#nh-why'); if (run !== RUN || !el || !f || !z.cl) return; const o = [];
  z.cl.forEach((x, i) => { if (x >= 45) return; const w = Object.entries(f).map(([k, a]) => [k, (a[i * 2] || 0) + (a[i * 2 + 1] || 0)]).sort((a, b) => b[1] - a[1])[0]; if (!w?.[1] || !WHYT[w[0]]) return; const l = o[o.length - 1]; if (l && l.k === w[0] && l.b === i) l.b = i + 1; else o.push({ k: w[0], a: i + 1, b: i + 1 }); });
  if (o.length > 1 && o[0].a === 1 && o[o.length - 1].b === 12 && o[0].k === o[o.length - 1].k) { o[0].a = o.pop().a; }
  el.innerHTML = o.map(r => `<span>${r.a === r.b ? `${r.a}월은 ${WHYT[r.k]}` : `${r.a}월부터 ${r.b}월까지는 ${WHYT[r.k]}`}</span>`).join('<br>');
}
/* 이 달에만 볼 수 있는 곳(12-25 대표 결정, 시안 '정할 것 5'): 시즌이 확인된 축제·꽃·스키·고래·오로라 가운데 고른 달이 시즌인 곳. 없으면 칸이 나오지 않음 */
const ONE_A = { event: 0, flower: 1, aurora: 2, whale: 2, ski: 3 }, ONE_N = /빙설|빙등|눈 ?축제|눈 ?조각|상고대|눈꽃|유빙|얼음 ?축제/;
async function ONLY(run, z) {
  const m = MO || +D().slice(5, 7), L = z.P.filter(p => p.m?.length && p.m.length <= 5 && p.m.map(Number).includes(m) && (p.a in ONE_A || ONE_N.test(p.n)) && !/모름|확인/.test(p.s || '')).map(p => [p, (ONE_N.test(p.n) ? 0 : ONE_A[p.a]) + (p.ix != null || p.ph ? 0 : 5)]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  await Promise.all(L.slice(0, 8).map(p => phFill(p).catch(() => {}))); const el = ROOT.querySelector('#nh-only'), O = L.slice(0, 8).filter(p => p.ph).slice(0, 6); if (run !== RUN || !el || !O.length) return;
  el.innerHTML = `<h2>이 달에만 볼 수 있는 곳</h2><div class="onl">${O.map(p => `<a href="#/w/${p.id}" data-pt="${p.id}"><span class="im"><img src="${E(p.ph)}" alt="" loading="lazy" decoding="async"></span><b>${E(nameOf(p))}</b><small>시즌은 ${seasonText(new Set(p.m.map(Number)))}입니다</small></a>`).join('')}</div>`; el.hidden = false; wire(el);
}
async function GO(run, k) {
  const z = await zoneOf(k); if (run !== RUN) return; if (!z) { location.replace('#/find'); return; }
  ROOT.innerHTML = `<div class="rh${z.hero ? '' : ' nop'}"><span class="gi">${z.hero ? `<img src="${E(z.hero)}" alt="" fetchpriority="high">` : ''}</span><div class="rt">${z.c === z.n ? '' : `<small>${E(z.c)}</small>`}<h1><span>${E(z.n)}</span></h1><p class="rd"><span>${DL()}</span></p><p class="rg"><span class="wt">${WL()} 날씨를 보고 있습니다</span></p><p class="gin"></p><p class="gd"></p></div>${z.hc ? `<p class="rc">${z.hc.id ? `<a href="#/w/${z.hc.id}">${E(nameOf(z.hc))}</a>` : ''}${z.hc.by ? `<span data-noi18n>${E([String(z.hc.by).replace(/<[^>]*>/g, ''), z.hc.lic].filter(Boolean).join(' · '))}</span>` : ''}</p>` : ''}</div><div class="bts rb"><button class="bt" data-nh="when">날짜 바꾸기</button><button class="bt l" data-vs="${E(k)}">다른 곳과 비교</button></div><div class="dy"></div>${(t => (t ? `<div class="ltz">${t}</div>` : ''))(LATE(z.lon))}<section class="sec onm" id="nh-only" hidden></section>
  <section class="sec cmx"><div class="cl"><h2>할 수 있는 것</h2><div id="nh-cl"><p class="sub">날씨를 보고 있습니다</p></div></div><div class="cr1"><div class="cut" id="nh-map" aria-label="지도"></div><p class="lgd"><span class="g"><u></u><span data-noi18n>GO</span></span><span class="h"><u></u>주의</span><span class="x"><u></u><span data-noi18n>NO-GO</span></span><span class="s"><u></u>다른 장소</span></p></div></section>
  ${z.far ? `<section class="sec tight"><a class="lk" href="#/go/${z.zid}">조금 더 먼 곳 ${z.far}곳까지 보기</a></section>` : ''}
  ${z.cl ? `<section class="sec nar"><h2>언제 가면 좋은가요</h2><div class="yr">${z.cl.map((x, i) => `<button data-mo="${i + 1}" class="${x >= 70 ? 'g' : ''} ${MO === i + 1 ? 'on' : ''}" aria-label="${i + 1}월 ${x}%"><em data-noi18n>${x}</em><i style="height:${Math.round(x * 1.1)}px"></i><span data-noi18n>${i + 1}</span></button>`).join('')}</div><p class="sub sm">지난 5년 가운데 야외에서 다니기 좋았던 날의 비율입니다. 초록은 70% 이상입니다</p><p class="sub sm" id="nh-why"></p></section>` : ''}
  <section class="sec nar"><h2 id="nh-advh" hidden>떠나기 전에</h2><div id="nh-adv"></div><a class="lk" href="#/m/${z.zid}">큰 지도에서 보기</a></section>`;
  ONLY(run, z); WHY(run, z); DAYS(run, z); map(run, z); dayOf(z).then(x => { if (run === RUN && x) ROOT.querySelector('.gd').innerHTML = `${x.icon ? I(x.icon) : ''}<span>${dayTxt(x)}</span>`; });
  if (z.cc !== 'KR') import('./advisory.js?v=20270101011900').then(m => { const el = ROOT.querySelector('#nh-adv'); if (run === RUN && el) return Promise.resolve(m.fillAdvisory(el, { lat: z.lat, lon: z.lon, cc: z.cc, region: z.c, name: z.n, id: z.zid, world: 1 })).then(() => { const h = ROOT.querySelector('#nh-advh'); if (h) h.hidden = !el.textContent.trim(); }); }).catch(() => {});
  let shown = Math.min(24, z.P.length), T9 = null; const PS = Promise.all([IDX(), STAT()]).catch(() => [null, null]); const list = async () => {
    const L = z.P.slice(0, shown); await Promise.all(L.map(async p => { p.v = await PR(p); })); const [X9, S9] = await PS, PD9 = (await PRE())?.d; if (run !== RUN) return;
    const S = { g: [], h: [], x: [], in: [], o: [] }; L.forEach(p => S[p.v.in ? 'in' : gc(p.v)].push(p));
    if (!T9) {   // 머리말 숫자는 처음 한 번만 세고, 더 보기를 눌러도 안 바꿈(12-26 뮤즈 '펼칠 때마다 GO 숫자가 바뀐다'). 아직 펼치지 않은 곳은 미리 계산한 것으로, 거기 없는 새 장소는 60곳까지 바로 계산
      const T = { g: S.g.length, i: S.in.length, h: S.h.length, x: S.x.length, o: S.o.filter(p => p.v.o !== 'na').length, na: S.o.filter(p => p.v.o === 'na').length }, R9 = z.P.slice(shown), cd = p => (S9?.s ? codeOf(X9, S9, p) : '-'), M = R9.filter(p => cd(p) === '-').slice(0, 60), MV = new Map(await Promise.all(M.map(async p => [p.id, await PR(p)]))); if (run !== RUN) return;
      for (const p of R9) { const v = MV.get(p.id), c = v ? (v.in ? 'i' : v.o ? (v.o === 'na' ? 'na' : 'o') : gc(v)) : cd(p); T[c === 's' || c === 'c' ? 'o' : c in T ? c : 'na']++; } T9 = T;
    }
    const n = T9.g + T9.i, TT = { g: '하기 좋은 것', in: '실내라 언제든 되는 곳', h: '주의할 것', x: '안 되는 것', o: '휴무이거나 시즌이 아닌 곳' }, out = n + T9.h + T9.x;
    const big = n || !T9.h ? ['go', 'GO', n] : ['cau', '주의', T9.h];   // GO가 없고 주의가 있으면 주의를 크게
    ROOT.querySelector('.rd').innerHTML = `<span>${DL()}, ${out}곳 가운데</span>`; ROOT.querySelector('.rg').innerHTML = `<b class="${big[0]}"${big[0] === 'go' ? ' data-noi18n' : ''}>${big[1]}</b> <span>${big[2]}곳</span>`;
    { const off = T9.o; ROOT.querySelector('.gin').innerHTML = [T9.i && T9.g + T9.h + T9.x ? `그 가운데 ${T9.i}곳은 실내입니다` : '', off > 0 ? `시즌 밖이거나 휴무인 ${off}곳은 뺐습니다` : '', T9.na ? `예보를 준비하는 ${T9.na}곳은 뺐습니다` : ''].filter(Boolean).map(t => `<span>${t}</span>`).join('<br>'); }
    const SAY = {}; if (KO() && !MO) for (const q of ['g', 'h', 'x']) { const c = {}; S[q].forEach(p => { const t = RS(p, p.v)[1]; c[t] = (c[t] || 0) + 1; }); const t = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; if (t && t[1] > 2 && t[1] * 3 >= S[q].length) SAY[q] = [t[0], t[1] === S[q].length ? '' : '대부분 ']; }
    const say1 = p => String(p.l || '').split(/(?<=[.다])\s/)[0].replace(/[.\s]+$/, ''), wks = new Map(KO() ? await Promise.all(L.map(async p => [p.id, await WKC(p)])) : []); if (run !== RUN) return;
    const WC = {}; for (const q of ['g', 'h', 'x']) { const c = {}; S[q].forEach(p => { const t = WKT(p.v, wks.get(p.id)); if (t) c[t] = (c[t] || 0) + 1; }); const t = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; if (t && t[1] > 2 && t[1] * 2 >= S[q].length) WC[q] = t[0]; }
    const RW2 = (p, q) => { const t = say1(p), hide = !!t && KO() && ((SAY[q] && RS(p, p.v)[1] === SAY[q][0]) || q === 'in'); p.rs2 = (v, wk, h) => (hide ? h.replace(/^<span>[^<]*<\/span>/, () => `<span class="wht">${E(t)}</span>`) : h) + WKH(v, wk, WC[q], 1); return row(p, { dot: 1 }).replace(/(<span class="rs">)(.*)(<\/span><\/span><\/a>)$/s, (_, a, b, c) => a + p.rs2(p.v, wks.get(p.id), b) + c); };
    const wetD = (() => { const O9 = z.P, n = O9.length; if (!KO() || !S9?.s || n < 4 || MO) return ''; const R9 = Array.from({ length: 7 }, (_, k) => addD(D0(), k)).filter(d => d >= D()).map(d => { const c = O9.map(p => PD9?.[d]?.[X9.pos.get(p.id)] || '-').filter(c => 'ghx'.includes(c)); return [d, c.length ? c.filter(c => c === 'g').length : null, c.length]; }).filter(r => r[1] != null && r[2] > 3); const w = R9.sort((a, b) => a[1] / a[2] - b[1] / b[2])[0]; return w && w[1] * 2 < w[2] ? `${dL([w[0]])}은 바깥 ${w[2]}곳 가운데 ${w[1] ? `${w[1]}곳만 GO입니다` : 'GO인 곳이 없습니다'}. 그날로 미뤄 두기 좋습니다` : ''; })();
    ROOT.querySelector('#nh-cl').innerHTML = ['g', 'in', 'h', 'x', 'o'].map(q => (S[q].length ? `<h3>${TT[q]}</h3>${SAY[q] || WC[q] ? `<p class="gsh">${[SAY[q] ? SAY[q][1] + E(SAY[q][0]) : '', WC[q] ? `${WC[q]}인 곳이 많습니다` : ''].filter(Boolean).join('. ')}</p>` : q === 'in' && wetD ? `<p class="gsh">${wetD}</p>` : ''}${S[q].map(p => RW2(p, q)).join('')}` : '')).join('') + (shown < z.P.length ? `<button class="bt l" data-more2>${z.P.length - shown}곳 더 보기</button>` : '') || '<p class="sub">아직 넣은 장소가 없습니다</p>'; wire(ROOT.querySelector('#nh-cl'));
    const b = ROOT.querySelector('[data-more2]'); if (b) b.onclick = async () => { b.disabled = true; b.textContent = '날씨를 보고 있습니다'; shown = Math.min(z.P.length, shown + 24); await list(); }; dots(z);
  }; await list();
}
/* 지도: 진짜 지도 위에 점. 목록을 누르면 점이 커지고, 점을 누르면 그 장소로 */
const ML = 'https://unpkg.com/maplibre-gl@5.24.1/dist/maplibre-gl';
/* 자세히 보기의 위치 칸(js/ui/where.js, 12-28 대표 '저 상고대 위치가 어디지 하고 보고싶은데 지도가 없어서'): 둘레 장소와 그날 판정, 가까운 도시 */
export async function around(id, d, n = 60, far = 40) {
  const [X, P, CT] = await Promise.all([IDX(), PRE().catch(() => null), CITY()]); X.pos ||= new Map(X.r.map((r, i) => [r[0], i])); const i0 = X.pos.get(id), me = X.r[i0]; if (!me || me[4] == null) return null;
  const s = P && P.n === X.r.length && P.h === X.h && P.d?.[d] ? CXS(X, P.d[d], d) : '', cc = X.z[me[2]][1], o = [];
  if ((window.__lang || 'ko') !== 'ko') await window.__i18nCC?.(cc);
  X.r.forEach((r, i) => { if (i === i0 || r[4] == null || Math.abs(r[4] - me[4]) > far / 100) return; const k = km(me[4], me[5], r[4], r[5]); if (k <= far) o.push({ id: r[0], lat: r[4], lon: r[5], k, c: s[i] || '-', n: nameOf({ n: r[1], cc: X.z[r[2]][1] }) }); });
  const T = CT.filter(r => r[6] === cc).map(r => [km(me[4], me[5], r[8], r[9]), r]).filter(q => q[0] < 150).sort((a, b) => a[0] - b[0]), t = T.find(q => q[1][12] >= 300 && q[0] < 90) || T[0];
  return { me: { id, lat: me[4], lon: me[5], c: s[i0] || '-', n: nameOf({ n: me[1], cc }) }, L: o.sort((a, b) => a.k - b.k).slice(0, n), city: t && { n: cityNm(t[1]), k: t[0], lat: t[1][8], lon: t[1][9] } };
}
export const lib = () => (window.maplibregl ? Promise.resolve() : (window.__nhml ||= new Promise((ok, no) => { if (!document.querySelector(`link[href^="${ML}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `${ML}.css`; document.head.append(l); } const s = document.createElement('script'); s.src = `${ML}.js`; s.onload = ok; s.onerror = no; document.head.append(s); })));
let DOTS = new Map(), sel = ''; const ST = stack();
/* 점 누르기: 겹친 점은 누를 때마다 다음 곳, 혼자 있는 점이나 이름표를 다시 누르면 그 장소로(12-23) */
const tapDot = (id, ev) => { if (ev.target.closest('span')) { location.hash = `#/w/${id}`; return; } const at = k => { const q = MAP.project(DOTS.get(k).m.getLngLat()); return { id: k, x: q.x, y: q.y }; }, me = at(id), o = ST.tap(me, [me, ...nearPts([...DOTS.keys()].filter(k => k !== id).map(at), me, 14)]); if (o.n === 1 && sel === id) { location.hash = `#/w/${id}`; return; } pick(o.id, o.n > 1 ? 2 : 1); const s = DOTS.get(o.id).e.querySelector('span'); s.dataset.n = o.n > 1 ? `${o.k}/${o.n}` : ''; };
async function map(run, z) {
  const el = ROOT.querySelector('#nh-map'); try { await lib(); } catch { el.innerHTML = '<p class="sub">지도를 불러오지 못했습니다</p>'; return; } if (run !== RUN || !el.isConnected) return; const P = z.P.filter(p => p.lat != null); DOTS = new Map(); sel = ''; ST.clear();
  /* 지역 화면은 지도 탭과 같은 '땅만 잘라 낸' 모양(12-25 대표 '지도도 하자'). 도시는 가까이 봐야 해서 길이 나오는 지도 그대로 */
  const [LM, R] = z.k === z.zid ? await Promise.all([import('./land.js?v=20270101011900'), J(`/data/world/regions/${z.cc}.json?v=20270101011900`)]).catch(() => []) : [], lf = R?.features.find(f => f.properties.zid === z.zid), lb = lf && LM.boxOf(lf), cut = lb && lb[2] - lb[0] < 150 && lb[1] > -72; if (run !== RUN || !el.isConnected) return; el.classList.toggle('ln', !!cut);
  const M = new maplibregl.Map({ container: el, style: cut ? LM.landStyle(lf, isDark()) : `https://tiles.openfreemap.org/styles/${isDark() ? 'dark' : 'positron'}`, center: [z.lon, z.lat], zoom: 8, maxZoom: cut ? 13 : 20, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, cooperativeGestures: !wide(), locale: Object.fromEntries([['Mobile', '지도는 두 손가락으로 움직입니다'], ['Windows', 'Ctrl을 누른 채 굴리면 커집니다'], ['Mac', '⌘를 누른 채 굴리면 커집니다']].map(([k, v]) => [`CooperativeGesturesHandler.${k}HelpText`, window.__tr?.(v) || v])) }); MAP = M; el.__map = M; M.touchZoomRotate.disableRotation(); M.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  if (cut) M.fitBounds([[lb[0], lb[1]], [lb[2], lb[3]]], { padding: 24, maxZoom: 12, animate: false });
  else if (P.length) { const top = P.slice(0, 40), la = top.map(p => p.lat).sort((a, b) => a - b), lo = top.map(p => p.lon).sort((a, b) => a - b), c = (a, f) => a[Math.min(a.length - 1, Math.floor(a.length * f))]; M.fitBounds([[c(lo, .04), c(la, .04)], [c(lo, .96), c(la, .96)]], { padding: 34, maxZoom: 12, animate: false }); }
  M.on('style.load', () => { if ((window.__lang || 'ko') === 'ko') import('./map_i18n.js?v=20270101011900').then(m => m.wireMapI18n?.()).catch(() => {}); });
  dots(z);
}
function dots(z) {
  if (!MAP) return; for (const p of z.P.slice(0, 150)) {
    if (p.lat == null) continue; const c = p.v ? gc(p.v) : 's'; let d = DOTS.get(p.id);
    if (!d) { const e = document.createElement('button'); e.type = 'button'; e.setAttribute('aria-label', nameOf(p)); e.innerHTML = `<u></u><span>${E(nameOf(p))}</span>`; e.onclick = ev => { ev.stopPropagation(); tapDot(p.id, ev); }; d = { e, m: new maplibregl.Marker({ element: e }).setLngLat([p.lon, p.lat]).addTo(MAP) }; DOTS.set(p.id, d); }
    d.e.classList.remove('g', 'h', 'x', 'o', 's'); d.e.classList.add('dt', c); if (p.id === sel) d.e.classList.add('on');
  }
}
function pick(id, fromMap) {
  sel = id; DOTS.forEach((d, k) => d.e.classList.toggle('on', k === id)); ROOT.querySelectorAll('.rw[data-dot]').forEach(r => { const q = r.dataset.pt === id; r.classList.toggle('sl', q); if (q && fromMap === 1 && wide()) r.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
  const dd = DOTS.get(id); if (dd && MAP) dd.e.classList.toggle('lf', MAP.project(dd.m.getLngLat()).x > MAP.getContainer().clientWidth * .55);   // 오른쪽 끝에서는 이름표를 왼쪽으로
  const p = IX.get(id); if (p?.lat != null && MAP && !fromMap && !MAP.getBounds().contains([p.lon, p.lat])) MAP.easeTo({ center: [p.lon, p.lat], duration: 400 });
}

/* ================= 비교 ================= */
/* 비교에 쓰는 지난 5년 기록: 그 지역의 달별 낮 기온·비 온 날(1mm 이상)·바람 센 날(시속 40km 이상)·갈 만했던 날(12-24 대표 '근거도 없이 한 줄밖에 없어') */
const avg = L => { const a = L.filter(x => x != null); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null; }, moN = () => (MO ? [MO] : [...new Set(range().map(d => +d.slice(5, 7)))]);
const recOf = async (zid, bins) => { const r = zid ? await zoneClimRec(zid).catch(() => null) : null, b = bins || r?.a?.sightsee?.b, m = moN(), at = a => (a ? avg(m.map(x => a[x - 1])) : null), cl = b && Array.from({ length: 12 }, (_, i) => Math.round(avg([b[i * 2], b[i * 2 + 1]]))); return { cl, now: at(cl), t: at(r?.m?.tmax), rd: at(r?.m?.rainDays), wd: at(r?.m?.windyDays) }; };
const bestM = cl => { const x = Math.max(...cl), S = new Set(cl.map((v, i) => (v >= x - 4 ? i + 1 : 0)).filter(Boolean)); return S.size > 9 ? ['거의 일 년 내내', x] : [seasonText(S), x]; };
const YR2 = (n, cl, o, G) => (cl ? `<div class="y2"><h3><span>${E(n)}</span></h3><div class="yr">${cl.map((x, i) => `<button data-mo="${i + 1}" class="${moN().includes(i + 1) ? 'on' : ''} ${G?.off.has(i + 1) ? 'x' : o && o[i] < x ? 'up' : ''}" aria-label="${i + 1}월 ${G?.off.has(i + 1) ? G.w : `${x}%`}"><em data-noi18n>${G?.off.has(i + 1) ? '' : x}</em><i style="height:${G?.off.has(i + 1) ? 8 : Math.max(2, Math.round(x * .7))}px"></i><span data-noi18n>${i + 1}</span></button>`).join('')}</div></div>` : '');
/* 지난 날씨 자료는 비와 눈을 나누지 않으므로 낮에도 추운 달이면 '비나 눈'이라고 씀(12-25 점검 9번) */
const cold2 = (a, b) => Math.min(a.t ?? 99, b.t ?? 99) <= 5;
/* 두 곳(또는 가장 나은 곳과 나머지)의 차이를 말로. a 가 나은 것만 */
const WHY2 = (a, b) => { const o = [], d = (x, y) => (x == null || y == null ? 0 : x - y), r1 = Math.round;
  if (Math.min(a.n ?? 9, b.n ?? 9) >= 8 && d(a.go, b.go) >= .05) o.push([d(a.go, b.go) * 40, `GO인 곳의 비율이 ${r1(d(a.go, b.go) * 100)}%p 높습니다`]);
  if (d(a.g7, b.g7) >= 1) o.push([d(a.g7, b.g7) * 5, `앞으로 7일 가운데 GO인 날이 ${d(a.g7, b.g7)}일 더 많습니다`]);
  if (d(a.now, b.now) >= 3) o.push([d(a.now, b.now) * .5, `지난 5년, 이맘때 갈 만했던 날이 ${r1(d(a.now, b.now))}%p 많습니다`]);
  if (a.t != null && b.t != null && Math.abs(b.t - 23) - Math.abs(a.t - 23) >= 3) o.push([(Math.abs(b.t - 23) - Math.abs(a.t - 23)) * .8, a.t > b.t ? `낮 기온이 ${r1(a.t - b.t)}°C 높아 덜 춥습니다` : `낮 기온이 ${r1(b.t - a.t)}°C 낮아 덜 덥습니다`]);
  if (a.pd != null && b.pd != null) { if (b.pd > a.pd) o.push([(b.pd - a.pd) * 6, `${cold2(a, b) ? '비나 눈이' : '비'} 오는 날이 ${b.pd - a.pd}일 적습니다`]); } else if (a.pp != null && b.pp != null) { if (b.pp - a.pp >= 15) o.push([(b.pp - a.pp) * .2, `${cold2(a, b) ? '비나 눈이' : '비'} 올 확률이 ${r1(b.pp - a.pp)}%p 낮습니다`]); } else if (d(b.rd, a.rd) >= 2) o.push([d(b.rd, a.rd) * .8, `${cold2(a, b) ? '비나 눈이' : '비'} 오는 날이 한 달에 ${r1(d(b.rd, a.rd))}일 적습니다`]);
  if (a.w != null && b.w != null) { if (b.w - a.w >= 3) o.push([(b.w - a.w) * 1.2, `바람은 초속 ${r1(a.w)}m로 잔잔한 편이고, 다른 곳은 초속 ${r1(b.w)}m입니다`]); } else if (d(b.wd, a.wd) >= 2) o.push([d(b.wd, a.wd) * .8, `바람 센 날이 한 달에 ${r1(d(b.wd, a.wd))}일 적습니다`]);
  return o.sort((x, y) => y[0] - x[0]); };
const SUM = L => L.reduce((n, x) => n + x[0], 0), WL2 = L => `<ul class="why2">${L.slice(0, 4).map(x => `<li>${x[1]}</li>`).join('')}</ul>`;
async function VS(run, a, b) {
  ROOT.innerHTML = '<section class="sec"><p class="sub">두 곳의 날씨를 보고 있습니다</p></section>'; const XS = Promise.all([LTI(), STAT(undefined, 1)]), FC = Promise.all([a, b].map(k => zoneOf(k).then(z => (z && !MO && ahead(D()) <= 15 ? forecast(z.lat, z.lon, false, '', z.zk).catch(() => null) : null)))), Z = await Promise.all([zoneOf(a), zoneOf(b)]); if (run !== RUN) return; if (!Z[0] || !Z[1]) { location.replace('#/find'); return; } Z.forEach(z => zoneClimRec(z.zid).catch(() => {}));   // 지난 기록도 예보와 같이 받기 시작
  const head = `<div class="vs">${Z.map((z, i) => `<div>${z.hero ? `<img src="${E(z.hero)}" alt="">` : ''}<a href="#/go/${E(z.k)}"><b>${E(z.n)}</b><small>${E(z.c)}</small></a><button data-vsx="${i}">바꾸기</button></div>`).join('')}</div>`; VSK = [a, b];
  ROOT.innerHTML = `${head}<div id="nh-vs"><section class="sec ct vsh"><p class="sub">두 곳의 날씨를 보고 있습니다</p></section></div>`; const [X, S] = await XS; await FC; if (run !== RUN) return;   // 사진은 바로, 나머지는 자료가 오는 대로
  const R = await Promise.all(Z.map(async z => {
    const P = z.P.filter(p => p.lat != null), rec = await recOf(z.zid), fd = MO ? [] : (await Promise.all(range().map(d => (ahead(d) > 15 ? null : dayOf(z, d).catch(() => null))))).filter(d => d && d.clim == null); let C;
    if (S.s) C = P.map(p => [p, codeOf(X, S, p)]); else { const L = P.slice(0, 48), V = await Promise.all(L.map(PR)); C = L.map((p, i) => { p.v = V[i]; return [p, V[i].in ? 'i' : { g: 'g', h: 'h', x: 'x', o: '-' }[gc(V[i])]]; }); }
    const J = C.filter(c => 'gihx'.includes(c[1])), g = J.filter(c => 'gi'.includes(c[1])), full = !MO && fd.length === range().length;
    return { ...rec, cl: z.cl || rec.cl, now: z.cl ? avg(moN().map(m => z.cl[m - 1])) : rec.now, n: J.length, g: g.length, go: J.length ? g.length / J.length : null, out: g.filter(c => c[1] === 'g').concat(g.filter(c => c[1] === 'i')).map(c => c[0]).slice(0, 24), hard: J.length - g.length,
      full, t: full ? avg(fd.map(d => d.tmax)) : rec.t, pd: full && fd.length > 1 ? fd.filter(d => (d.ext ? d.rain >= 1 : d.pp >= 60)).length : null, pp: full && fd.length === 1 && !fd[0].ext ? fd[0].pp : null, mm1: full && fd.length === 1 ? fd[0].rain : null, w: full && fd.every(d => d.wind != null) ? avg(fd.map(d => d.wind)) : null };
  })); if (run !== RUN) return;
  const both = R.every(r => r.full); if (!both) { const q = await Promise.all(Z.map(z => recOf(z.zid))); R.forEach((r, i) => { r.t = q[i].t; r.pd = r.w = null; }); } else if (R.some(r => r.w == null)) R.forEach(r => { r.w = null; }); if (run !== RUN) return;
  const A = WHY2(R[0], R[1]), B = WHY2(R[1], R[0]), df = SUM(A) - SUM(B), w = Math.abs(df) < 4 ? -1 : df > 0 ? 0 : 1, WY = [A, B], dn = range().length;
  const rows = [['GO인 곳', r => `${NN(r.n)}곳 가운데 ${NN(r.g)}곳`, r => r.go], ['갈 만했던 날', r => (r.now == null ? '-' : `${Math.round(r.now)}%`), r => r.now], ['낮 기온', r => (r.t == null ? '-' : `${Math.round(r.t)}°C`), r => (r.t == null ? null : -Math.abs(Math.round(r.t) - 23))],
    both && dn === 1 ? (R.every(r => r.pp != null) ? [cold2(R[0], R[1]) ? '비나 눈 올 확률' : '비 올 확률', r => `${r.pp}%`, r => -r.pp] : ['하루 강수량', r => `${r.mm1}mm`, r => -r.mm1]) : both ? [cold2(R[0], R[1]) ? '비나 눈 오는 날' : '비 오는 날', r => `${dn}일 가운데 ${r.pd}일`, r => -r.pd] : [cold2(R[0], R[1]) ? '비나 눈 오는 날' : '비 오는 날', r => (r.rd == null ? '-' : `한 달 ${Math.round(r.rd)}일`), r => (r.rd == null ? null : -Math.round(r.rd))],
    ...(both && R[0].w != null ? [['바람', r => `초속 ${Math.round(r.w)}m`, r => -Math.round(r.w)]] : [['바람 센 날', r => (r.wd == null ? '-' : `한 달 ${Math.round(r.wd)}일`), r => (r.wd == null ? null : -Math.round(r.wd))]]),
    ...(R.every(r => r.cl) ? [['가장 좋은 달', r => bestM(r.cl)[0], () => 0]] : [])];
  const pick3 = r => { const o = [], k = {}; for (const [t, h] of [[1, 1], [9, 1], [9, 0]]) for (const p of r.out) if (o.length < 6 && !o.includes(p) && (!h || p.ph) && (k[p.a] || 0) < t) { o.push(p); k[p.a] = (k[p.a] || 0) + 1; } return o; }, C3 = R.map(pick3);
  ROOT.querySelector('#nh-vs').innerHTML = `<section class="sec ct vsh"><h1>${w < 0 ? `<span>${DLJ()}</span><br><span>두 곳이 비슷합니다</span>` : `<span>${DLE()}</span><br><span>${E(Z[w].n)}</span> <span>쪽이 낫습니다</span>`}</h1></section>
  ${A.length || B.length ? `<section class="sec tight nar wy">${(w < 0 ? [0, 1] : [w, 1 - w]).filter(i => WY[i].length).map(i => `<div><h2><span>${E(Z[i].n)}</span> <span>쪽이 나은 점</span></h2>${WL2(WY[i])}</div>`).join('')}</section>` : ''}
  <section class="sec nar"><h2>숫자로 보면</h2><div class="vt"><b class="vn"><span>${E(Z[0].n)}</span></b><i></i><b class="vn"><span>${E(Z[1].n)}</span></b>${rows.map(r => { const x = r[2](R[0]), y = r[2](R[1]), ok = x != null && y != null; return `<b class="${ok && x > y ? 'w' : ''}"><em>${r[1](R[0])}</em></b><i>${r[0]}</i><b class="${ok && y > x ? 'w' : ''}"><em>${r[1](R[1])}</em></b>`; }).join('')}</div><p class="sub sm">${both ? '낮 기온과 비, 바람은 고른 날짜의 예보입니다. 갈 만했던 날은 지난 5년 기록입니다' : S.s ? '날짜가 멀어 예보가 아직 다 나오지 않았습니다. 낮 기온과 비, 바람은 지난 5년 평균입니다' : '아직 예보가 없는 날짜라 모두 지난 5년 기록으로 계산했습니다'}</p></section>
  ${R.some(r => r.cl) ? `<section class="sec nar"><h2>달마다 비교하면</h2>${Z.map((z, i) => YR2(z.n, R[i].cl, R[1 - i].cl)).join('')}<p class="sub sm">지난 5년 가운데 야외에서 다니기 좋았던 날의 비율입니다. 더 나은 쪽을 진하게 표시했습니다. 달을 누르면 그 달로 비교합니다</p></section>` : ''}
  ${C3.some(l => l.length) ? `<section class="sec nar"><h2>가면 할 수 있는 것</h2><div class="v2">${Z.map((z, i) => `<div><h3><span>${E(z.n)}</span></h3>${C3[i].map(p => card(p, 'g').replace('<a ', '<a data-w="g" ')).join('') || '<p class="sub">이 날짜에는 GO인 곳이 없습니다</p>'}<a class="lk" href="#/go/${E(z.k)}"><span>모두 보기</span></a></div>`).join('')}</div></section>` : ''}
  <section class="sec ct"><button class="bt l" data-nh="when">날짜 바꾸기</button></section>`; wire(ROOT);
}
let VSK = [];

/* ================= 장소 비교(#/compare) — 12-23 옛 지도 화면을 버리고 새로: 여기서 바로 찾아 더함, 최대 3곳, 종목이 달라도 됨 ================= */
const CK = 'ac:cmp', cmpL = () => { try { return JSON.parse(sessionStorage.getItem(CK)) || []; } catch { return []; } }, cmpS = l => { try { sessionStorage.setItem(CK, JSON.stringify(l.slice(-3))); } catch { /* */ } };
const CA = { diving: 'freedive', scuba: 'scuba', surf: 'surf', astrophoto: 'stars', paraglide: 'paraglide', skydive: 'skydive', aviation: 'flight', fishing: 'fish', hike: 'hike', camping: 'camp', scenic: 'view', sunset: 'sunset', waterfall: 'waterfall', indoor: 'museum' };
const cmpP = async x => { const L = /^w[0-9a-f]{8}$/.test(x.id) ? await LOC(x.id).catch(() => null) : null, P = L && await J(`/data/world/pt/${L[0]}/${L[1]}.json?v=20270101011900`).catch(() => null), q = P?.find(p => p.id === x.id), z = q && (await ZONES()).find(r => r[0] === L[1]); return q ? { ...fromPt(q, L[1], L[0], z?.[2]), ph: q.ph?.[0]?.u ? thumb(q.ph[0].u, 960) : '' } : { id: x.id, n: x.name, a: CA[x.act] || 'sightsee', lat: x.lat, lon: x.lon, m: [], zn: '', ph: '', act: x.act }; };
async function CMPP(run) {
  const l = cmpL(); if (!l.length) { ROOT.innerHTML = '<section class="sec nar"><h1>비교할 곳을 골라 주세요</h1><p class="sub">장소를 세 곳까지 나란히 놓고 판정을 봅니다</p><button class="bt" data-cadd>장소 찾기</button></section>'; return; }
  ROOT.innerHTML = '<section class="sec"><p class="sub">날씨를 보고 있습니다</p></section>'; const P = await Promise.all(l.map(cmpP)); if (run !== RUN) return;
  const wk = MO ? [] : Array.from({ length: 7 }, (_, i) => addD(D0(), i)), V = await Promise.all(P.map(p => PR(p))), K = await Promise.all(P.map(p => Promise.all(wk.map(d => PV(p, d))))), RC = await Promise.all(P.map(async p => recOf(p.zid, await binsOf(p, p.zid).catch(() => null)))), PR9 = await Promise.all(P.map(p => (p.zid ? placePrac(p.zid, p.id).catch(() => null) : null))); if (run !== RUN) return;
  const n7 = K.map(k => k.filter(v => !v.o && v.g === 1).length), sc = V.map((v, i) => (v.o ? -50 : v.g * 20 + (v.clim ? +(num(v.f, /(\d+)%/) || 0) / 10 : (v.days ? v.days[0] : 0))) + n7[i]), top = Math.max(...sc), w = sc.filter(x => x === top).length > 1 || P.length < 2 || V[sc.indexOf(top)].g !== 1 ? -1 : sc.indexOf(top), none = P.length > 1 && !V.some(v => v.g === 1);
  /* 근거(12-24): 가장 나은 곳을 나머지와 견줘 다른 점을 말로 */
  const FX = RC.map((r, i) => ({ ...r, g7: wk.length ? n7[i] : null, ...(V[i].in ? { t: null, rd: null, wd: null } : {}) })), rest = i => { const o = FX.filter((_, k) => k !== i), q = k => avg(o.map(r => r[k])); return o.length === 1 ? o[0] : { now: q('now'), g7: wk.length ? Math.round(q('g7')) : null, t: q('t'), rd: q('rd'), wd: q('wd') }; }, YS = P.length > 1 ? (w >= 0 ? [w] : []).concat(P.map((_, i) => i).filter(i => i !== w)).map(i => [i, WHY2(FX[i], rest(i))]).filter(x => x[1].length) : [];
  const GN = P.map(p => goneOf(p));
  const cell = f => P.map((p, i) => `<div class="${i === w ? 'w' : ''}">${f(p, i)}</div>`).join('') + (P.length < 3 ? '<div></div>' : ''), c = P.length < 3 ? P.length + 1 : 3;
  const some = f => P.some((p, i) => f(p, i)), line = (t, f, ok) => (some(ok) ? `<h3>${t}</h3><div class="cr3 s">${cell((p, i) => (ok(p, i) ? f(p, i) : '<span>-</span>'))}</div>` : ''), txt = x => `<span>${E(x)}</span>`;
  ROOT.innerHTML = `<div class="cp" style="--c:${c}"><div class="ch3">${P.map((p, i) => `<div>${p.ph ? `<img src="${E(p.ph)}" alt="">` : ''}<a href="${p.act ? `#/detail/${encodeURIComponent(p.id)}/${p.act}` : `#/w/${E(p.id)}`}"><b>${E(nameOf(p))}</b><small>${E(p.zn || '')}</small></a><button data-crm="${i}" aria-label="빼기">${I('x')}</button></div>`).join('')}${P.length < 3 ? `<button class="cadd" data-cadd>${I('plus')}<span>${P.length < 2 ? '비교할 곳 찾기' : '한 곳 더'}</span></button>` : ''}</div>
  ${P.length > 1 ? `<section class="sec ct"><h1>${w >= 0 ? `<span>${V.filter(v => !v.o && v.g === V[w].g).length > 1 && !MO ? '앞으로 7일은' : DLE()}</span><br><span>${E(nameOf(P[w]))}</span> <span>쪽이 낫습니다</span>` : none ? `<span>${DLE()}</span><br><span>모두 추천하기 어렵습니다</span>` : '<span>판정이 비슷합니다</span>'}</h1></section>${YS.length ? `<section class="sec tight nar wy">${YS.map(([i, L]) => `<div><h2><span>${E(nameOf(P[i]))}</span> <span>쪽이 나은 점</span></h2>${WL2(L)}</div>`).join('')}</section>` : ''}` : ''}
  <section class="sec tight ctb"><h3>${WL()} 판정</h3><div class="cr3">${cell((p, i) => GT(V[i]))}</div><h3>이유</h3><div class="cr3 s">${cell((p, i) => `<span>${E(RS(p, V[i])[1] || '')}</span>`)}</div>
  ${wk.length ? `<h3>앞으로 7일</h3><div class="cr3 s">${cell((p, i) => `<span class="c7">${K[i].map((v, j) => `<i class="${gc(v)}"><small>${wd(wk[j])}</small></i>`).join('')}</span><span>GO ${n7[i]}일</span>`)}</div>` : ''}
  ${line('지난 5년, 이맘때 갈 만했던 날', (p, i) => `<span>${Math.round(RC[i].now)}%</span>`, (p, i) => RC[i].now != null)}${line('이맘때 낮 기온', (p, i) => `<span>${Math.round(RC[i].t)}°C</span>`, (p, i) => RC[i].t != null)}${line('이맘때 비 오는 날', (p, i) => `<span>한 달 ${Math.round(RC[i].rd)}일</span>`, (p, i) => RC[i].rd != null)}
  ${line('가장 좋은 달', (p, i) => txt(bestM(RC[i].cl)[0]), (p, i) => !!RC[i].cl)}${line('시즌', p => txt(seasonText(new Set(p.m.map(Number)))), p => p.m?.length > 0 && p.m.length < 12)}
  ${(window.__lang || 'ko') !== 'ko' ? '' : `${line('운영시간', (p, i) => txt(PR9[i].h), (p, i) => !!PR9[i]?.h)}${line('휴무', (p, i) => txt(PR9[i].off), (p, i) => !!PR9[i]?.off)}${line('요금', (p, i) => txt(PR9[i].fee), (p, i) => !!PR9[i]?.fee)}`}</section>
  ${P.length > 1 && RC.some(r => r.cl) ? `<section class="sec nar"><h2>달마다 비교하면</h2>${P.map((p, i) => YR2(nameOf(p), RC[i].cl, RC.reduce((o, r, k) => (k === i || !r.cl ? o : r.cl.map((x, m) => Math.max(GN[k]?.off.has(m + 1) ? 0 : x, o ? o[m] : 0))), null), GN[i])).join('')}<p class="sub sm">지난 5년 가운데 갈 만했던 날의 비율입니다. 가장 나은 쪽을 진하게 표시했습니다. 달을 누르면 그 달로 비교합니다</p><p class="sub sm">열기구나 카약처럼 따로 기록이 없는 체험은 야외에서 다니기 좋았던 날로 계산했습니다</p></section>` : ''}<section class="sec ct"><button class="bt l" data-nh="when">날짜 바꾸기</button></section></div>`;
}
async function placeSheet(near, skip, cb) {   // 장소 고르기: 도시를 누르면 그 도시 장소가 펼쳐짐. 처음엔 가까운 곳
  const o = sheet('비교할 곳 찾기', `<label class="fi">${I('magnifying-glass')}<input type="search" placeholder="장소나 도시" autocomplete="off" enterkeyhint="search"></label><div class="sl"><p class="sub">불러오고 있습니다</p></div>`), inp = o.querySelector('input'), sl = o.querySelector('.sl'); pinTop(o); if (wide()) inp.focus();
  const [X, CT, AA] = await Promise.all([IDX(), CITY(), ACTS()]), nq = s => String(s).toLowerCase().replace(/[\s·()\-]/g, ''), dk = r => km(near.lat, near.lon, r[4], r[5]), ok = r => r[4] != null && !skip.includes(r[0]); let ct = null;
  const pr = (r, d) => `<button data-p="${E(r[0])}"><span>${E(nameOf({ n: r[1] }))}</span><i>${E(X.z[r[2]][2])}${d != null ? ` · <span data-noi18n>${d < 10 ? d.toFixed(1) : Math.round(d)}km</span>` : ''}</i></button>`, by = (f, n) => X.r.filter(ok).map(r => [f(r), r]).sort((a, b) => a[0] - b[0]).slice(0, n);
  const draw = (v = TYP(inp.value.trim())[0], again = 1) => { const q = nq(v), fq = fold(v); sl.scrollTop = 0; if (ct) { sl.innerHTML = `<p class="sub sm"><span data-noi18n>${E(cityNm(ct))}</span></p>${by(r => km(ct[8], ct[9], r[4], r[5]), 400).filter(x => x[0] <= ct[10] + .5).slice(0, 120).map(x => pr(x[1])).join('')}`; return; }
    if (!q) { sl.innerHTML = near?.lat != null ? `<p class="sub sm">가까운 곳</p>${by(dk, 20).map(x => pr(x[1], x[0])).join('')}` : '<p class="sub">장소나 도시 이름을 적어 주세요</p>'; return; }
    const hs = cityHits(CT, v, 4), ps = X.r.filter(r => ok(r) && (nq(r[1]).includes(q) || altP(r, altN(v)))).slice(0, 30); if (!ps.length && fq.length > 1) ps.push(...X.r.filter(r => ok(r) && (r._f ||= fold(r[1])).includes(fq)).slice(0, 30)); if (!ps.length) { const wh = wordsHit(X, CT, AA, v); if (wh) ps.push(...X.r.filter(r => ok(r) && wh(r) === 2).slice(0, 30)); }
    const v1 = TYP(inp.value.trim())[1]; if (again && v1 && !hs.length && !ps.length) return draw(v1, 0);
    sl.innerHTML = (q && !hs.length && !ps.length ? '<p class="sub nr">맞는 이름이 없습니다. 도시나 나라 이름으로 찾아 주십시오</p>' + likeRow(X, CT, v) : '') + hs.map(r => `<button data-ct="${E(r[0])}" class="cty"><span>${I('map-pin')}<b data-noi18n>${E(cityNm(r))}</b></span><i>${NN(r[11])}곳에서 고르기</i></button>`).join('') + ps.map(r => pr(r)).join('') || '<p class="sub">찾는 곳이 없습니다. 다른 이름으로 찾아 주십시오</p>'; };
  let t; inp.oninput = () => { ct = null; clearTimeout(t); t = setTimeout(async () => { await ALTS(X, inp.value); draw(); }, 160); }; sl.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.like) { inp.value = b.dataset.like; return draw(); } if (b.dataset.ct) { ct = CT.find(r => r[0] === b.dataset.ct); draw(); return; } const r = X.r.find(q => q[0] === b.dataset.p); o.remove(); cb({ id: r[0], name: r[1], lat: r[4], lon: r[5] }); }; draw();
}
/* 날짜 고르기 칸(새 여행): 가는 날을 누르면 오는 날로 저절로 넘어감 */
export function dayRange(el, v, on) {
  let st = '', n0 = new Date(`${v.from || D0()}T12:00`), off = 0; const min = v.from && v.from < D0() ? v.from : D0();
  const draw = () => { const n = new Date(n0.getFullYear(), n0.getMonth() + off, 1), y = n.getFullYear(), m = n.getMonth(), cnt = new Date(y, m + 1, 0).getDate(), first = `${y}-${p2(m + 1)}-01`;
    el.innerHTML = `<div class="dr2">${[['f', '가는 날', v.from], ['t', '오는 날', v.to]].map(q => `<button type="button" data-s="${q[0]}" class="${st === q[0] ? 'on' : ''}"><small>${q[1]}</small><b>${q[2] ? `${dTxt(q[2])} ${wd(q[2])}요일` : '고르기'}</b></button>`).join('')}</div>${st ? `<div class="dcal"><div class="cn"><button type="button" data-o="-1" ${first <= min ? 'disabled' : ''} aria-label="앞 달">${I('caret-left')}</button><button type="button" data-o="1" aria-label="다음 달">${I('caret-right')}</button></div><h3>${y}년 ${m + 1}월</h3><div class="cal">${[...WK].map(x => `<small>${x}</small>`).join('')}${'<i></i>'.repeat(n.getDay())}${Array.from({ length: cnt }, (_, i) => { const d = `${y}-${p2(m + 1)}-${p2(i + 1)}`; return `<button type="button" data-d="${d}" ${d < (st === 't' ? v.from || min : min) ? 'disabled' : ''} class="${d === v.from || d === v.to ? 'on' : v.to && d > v.from && d < v.to ? 'in' : ''}" data-noi18n>${i + 1}</button>`; }).join('')}</div>${v.from ? '<button type="button" class="tx" data-clr>날짜 비우기</button>' : ''}</div>` : ''}`; };
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.s) st = st === d.s ? '' : d.s === 't' && !v.from ? 'f' : d.s; else if (d.o) off += +d.o; else if ('clr' in d) { v.from = v.to = ''; st = ''; } else if (d.d) { if (st === 'f') { v.from = d.d; if (!v.to || v.to < d.d) v.to = ''; st = 't'; } else { v.to = d.d; st = ''; } } on?.(v); draw(); }; draw();
}

/* ================= 소식지 ================= */
async function PAPER(run) {
  const m = new Date().getMonth() + 1, n = m % 12 + 1, [W, G, X] = await Promise.all([WIN(), J(`/data/world/index/gold/${p2(m)}.json`), IDX()]); if (run !== RUN) return; const cs = k => Object.entries(W.city).filter(x => safe(x[1])).sort((a, b) => b[1].cl[k - 1] - a[1].cl[k - 1]).slice(0, 7), pos = new Map(X.r.map((r, i) => [r[0], i]));
  const only = G.filter(g => pos.has(g.pid)).map(g => fromIdx(X, pos.get(g.pid))).filter(p => p.m.length && p.m.length <= 5 && p.m.includes(m)).slice(0, 8), lst = (L, k) => `<div class="lst">${L.map(([q, c]) => `<a href="#/go/${q}"><span>${E(c.n)}</span><i>${c.cl[k - 1]}%</i></a>`).join('')}</div>`;
  ROOT.innerHTML = `<section class="sec np big"><div class="mh"><b>GONOGO 소식지</b><span>${m}월호</span></div></section><section class="sec cols"><div><h3>이번 달에만 볼 수 있는 것</h3><div class="lst">${only.map(p => `<a href="#/w/${p.id}"><span>${E(nameOf(p))}</span><i>${E(p.zn)}</i></a>`).join('')}</div></div><div><h3>${m}월에 맑은 날이 많은 곳</h3>${lst(cs(m), m)}</div><div><h3>${n}월 미리 보기</h3>${lst(cs(n), n)}</div></section><section class="sec tight"><p class="sub sm">숫자는 지난 5년 가운데 갈 만했던 날의 비율입니다</p><a class="bt l" href="/blog/">블로그 글 보기</a></section>`;
}

/* ================= 판: 어디로 · 언제 ================= */
/* 검색 창은 위에 붙여 자리를 고정하고 결과만 그 안에서 움직임(12-24): 전에는 창이 아래에 붙어 있어 결과 수가 바뀔 때마다 검색칸이 오르내렸음. 자판이 올라오면 보이는 만큼만 씀 */
const pinTop = o => { o.classList.add('srch'); const vv = window.visualViewport, i = o.querySelector('.fi input'), f = () => { if (!o.isConnected) { vv?.removeEventListener('resize', f); vv?.removeEventListener('scroll', f); return; } if (wide() || !vv) { o.style.height = o.style.top = ''; return; } o.style.height = `${Math.round(vv.height)}px`; o.style.top = `${Math.round(vv.offsetTop)}px`; }; vv?.addEventListener('resize', f); vv?.addEventListener('scroll', f); if (i) { i.name = 'search'; i.setAttribute('aria-label', i.placeholder); i.setAttribute('autocorrect', 'off'); } f(); return o; };
/* 글자를 치는 중(칭다오ㅇ, 도쿝)에도 결과가 비지 않게: 덜 쓴 글자를 떼고 다시 찾음 */
const TYP = v => { const a = v.replace(/[ㄱ-ㅎㅏ-ㅣ]+$/, ''), o = a && a !== v ? [a] : [v], z = o[0], k = z.charCodeAt(z.length - 1) - 0xac00; if (k >= 0 && k < 11172 && k % 28) o.push(z.slice(0, -1) + String.fromCharCode(z.charCodeAt(z.length - 1) - k % 28)); return o; };
const sheet = (t, b) => { document.querySelector('.nhov')?.remove(); const o = document.createElement('div'); o.className = `nhov nh${isDark() ? ' dk' : ''}`; o.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${t}"><div class="hd"><h2>${t}</h2><button data-x aria-label="닫기">${I('x')}</button></div>${b}</div>`; document.body.append(o); o.onclick = e => { if (e.target === o || e.target.closest('[data-x]')) o.remove(); }; return o; };
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelector('.nhov')?.remove(); });
/* 12-25 대표 '검색해서 장소 눌렀다 뒤로 가면 메인으로 빠짐': 찾기 창에서 나갈 때 친 말과 자리를 적어 두고, 그 화면으로 '뒤로' 오면 찾기 창을 그대로 다시 엶 */
let SB = null;
export function searchBack(back) { if (!SB || SB.h !== (location.hash || '#/')) return; const s = SB; SB = null; if (back) searchSheet(null, s); }
async function searchSheet(pickTo, seed, onMap) {   // onMap: 지도에서 찾을 때, 고른 곳을 자세히 보기 대신 지도로 넘김(12-28 대표)
    // pickTo: 비교에서 여행지만 고를 때 · seed: 뒤로 왔을 때 되살릴 것
  const o = sheet(pickTo ? '어느 곳과 비교할까요?' : '검색', `<label class="fi">${I('magnifying-glass')}<input type="search" placeholder="${pickTo ? '도시나 지역' : '도시, 장소, 하고 싶은 것'}" autocomplete="off" enterkeyhint="search"></label><div class="sl"></div>`), inp = o.querySelector('input'), sl = o.querySelector('.sl'); pinTop(o); if (seed) { inp.value = seed.q; sl.innerHTML = seed.html; sl.scrollTop = seed.y; o.classList.add('kept'); } else if (wide()) inp.focus();
  const [W, C, A] = await Promise.all([WIN(), CTRY(), ACTS()]), nq = s => String(s).toLowerCase().replace(/[\s·()\-]/g, ''), tr = s => (window.__tr ? window.__tr(s) : s); let X = null, CT = null, SV = null, tk = 0; IDX(); CITY(); STAT().catch(() => 0);
  const cityRow = ([k, c]) => `<button data-z="${k}"><span>${E(c.n)}</span><i>${E(c.c)}</i></button>`;
  let RQ = ''; const draw = async (v0 = TYP(inp.value)[0], dep = 0, orig = '') => {
    const KO = (window.__lang || 'ko') === 'ko', q = nq(v0), me = ++tk; if (!q) { sl.innerHTML = `${pickTo ? '' : '<button data-any><span>어디든 좋습니다</span><i>4만 곳에서 찾기</i></button>'}<p class="sub sm">많이 찾는 곳</p>${'jeju tokyo osaka fukuoka danang bangkok taipei bali chiang guam'.split(' ').map(k => cityRow([k, W.city[k]])).join('')}`; return; }
    if (!CT) { [X, CT, SV] = await Promise.all([IDX(), CITY(), STAT().catch(() => ({}))]); X.pos ||= new Map(X.r.map((r, i) => [r[0], i])); } await ALTS(X, v0); const [G, B2] = pickTo ? [null, null] : await Promise.all([TAGS(), EX2()]); if (me !== tk) return; const qa = altN(v0), t0 = G ? tagOf(G, v0) : '', tgl = G ? [...new Set([t0, ...Object.keys(G.t).filter(t => qa.length > 1 && (altN(t).includes(qa) || altN(tr(t)).includes(qa)))])].filter(Boolean).slice(0, 3) : [], tgr = L => L.map(t => `<button data-t="${E(t)}"><span>${E(t)}</span><i>${NN(G.t[t].length)}곳</i></button>`).join(''), also = (L, n) => { const a = altHit(L, qa); return a && !altN(tr(n)).includes(qa) && !altN(n).includes(qa) ? `<span data-noi18n>${E(a.n)}</span> · ` : ''; }, hs = cityHits(CT, v0, pickTo ? 10 : 6), hk = new Set(hs.map(r => r[0])), hn = new Set(hs.map(r => r[1])), fq = fold(v0), hit = s => nq(s).includes(q) || nq(tr(s)).includes(q);
    const c1 = Object.entries(W.city).filter(([k, c]) => !hk.has(k) && (hit(c.n) || hit(c.c) || k === qa)), zs = zoneHits(X, v0, z => hit(z[2])).filter((z, _, Z) => !hk.has(z[0]) && X.zc[X.z.indexOf(z)] > 0 && (altN(z[2]).startsWith(qa) || altHit(X.az?.[X.z.indexOf(z)], qa)?.s > 1 || !(hs.some(c => (c._n || []).includes(q)) || Z.some(y => altN(y[2]) === qa))) && !c1.some(c => c[1].n === z[2]) && !hs.some(r => r[7] === z[0] && r[11] >= X.zc[X.z.indexOf(z)] * .95)).slice(0, 8), cc = pickTo ? [] : C.filter(c => hit(c.n) || altHit(X.ac?.[c.code], qa)?.s > 1).slice(0, 3), as = pickTo ? [] : A.filter(a => hit(a.n) || altHit(X.aa?.[a.id], qa)).slice(0, 4), ps = [];
    const src0 = orig || v0; let bz = B2 ? bundleHits(B2, src0) : [], weak = false;
    const asX = pickTo ? [] : A.filter(a => nq(a.n) === q || a.n.split('·').map(nq).includes(q) || nq(a.n.split(/[·\s]/)[0]) === q || altHit(X.aa?.[a.id], qa)?.s === 3), INT = !pickTo && (!!t0 || asX.length > 0);   // 12-28: 뜻이 꼭 맞는 말
    if (B2 && asX.length && q.length < 2) { const ai = new Set(asX.map(a => X.a.indexOf(a.id))); bz = bundleHits(B2, src0, g => g.I.filter(k => ai.has(X.r[X.pos.get(k)]?.[3])).length * 3 >= g.I.length); }   // 한 글자 말(눈·별)은 소리만 같은 묶음(눈 뜨면 바다)이 끼므로, 그 활동의 장소가 3분의 1 넘는 묶음만
    if (!pickTo) { /* 이름이 꼭 같은 곳 → 그 말로 시작하는 곳 → 낱말이 그 말로 시작하는 곳 → 낱말 중간(12-25 점검 20번: '파리'에 사파리가 먼저 나오던 것) */
      const b4 = [[], [], [], []], lo = v0.trim().toLowerCase(), sp = q.length > 1 ? [` ${lo}`, `·${lo}`, `(${lo}`] : null; for (const r of X.r) { const n = r._q1 ||= nq(r[1]), at = n.indexOf(q); if (at < 0) { if (altP(r, qa)) { const w = altW(r, qa); b4[w === 2 ? 0 : w ? 2 : 3].push(r); } continue; } b4[at === 0 ? (n === q || nq(r[1].split('(')[0]) === q ? 0 : 1) : sp && sp.some(s => r[1].toLowerCase().includes(s)) ? 2 : 3].push(r); if (b4[0].length + b4[1].length > 40) break; } { /* 도시 이름을 쳤으면 그 도시의 대표 장소를 바로 뒤에(고른 창문 → 사진 많은 곳 순). 12-28: 뜻이 꼭 맞는 말(오로라)이면 이름만 같은 도시의 장소는 끼워 넣지 않음 */ const hz = INT ? -1 : homeZone(X, W, v0), ct = INT ? null : hs.filter(homeCity(X, hz)).find(c => (c._n || []).includes(q)), cs = !ct ? (hz >= 0 ? X.r.filter(r => r[2] === hz).map(r => [(W.win[r[0]] ? 0 : 10) - (r[6] >> 14 & 7), r]).sort((a, b) => a[0] - b[0]).slice(0, 8).map(x => x[1]) : []) : X.r.filter(r => X.z[r[2]][1] === ct[6] && r[4] != null && km(ct[8], ct[9], r[4], r[5]) <= Math.min(ct[10], 30)).map(r => [(W.win[r[0]] ? 0 : 10) - (r[6] >> 14 & 7), r]).sort((a, b) => a[0] - b[0]).slice(0, 8).map(x => x[1]); weak = bz.length > 0 && !b4[0].length && !b4[1].length && !b4[2].length && !cs.length; ps.push(...new Set([...b4[0], ...(cs.length ? [...cs, ...b4[1].slice(0, 4)] : b4[1].slice(0, 12)), ...b4[2], ...(cs.length || weak ? [] : b4[3])])); ps.length = Math.min(ps.length, 12); } if (!ps.length && fq.length > 1 && !weak) for (const r of X.r) { if (ps.length > 11) break; if ((r._f ||= fold(r[1])).includes(fq)) ps.push(r); } if (!ps.length) { const wh = wordsHit(X, CT, A, v0); if (wh) for (const r of X.r) { if (ps.length > 11) break; if (wh(r) === 2) ps.push(r); } } if (t0 && ps.length < 12) { const have = new Set(ps); ps.push(...G.t[t0].map(k => X.r[X.pos.get(k)]).filter(r => r && !have.has(r)).slice(0, 12 - ps.length)); }
      if (INT && asX.length && ps.length < 12) { const ai = new Set(asX.map(a => X.a.indexOf(a.id))), have = new Set(ps), sc = r => (W.win[r[0]] ? 0 : 10) - (r[6] >> 14 & 7); ps.push(...X.r.filter(r => ai.has(r[3]) && !have.has(r)).map((r, i) => [sc(r), i, r]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 12 - ps.length).map(x => x[2])); }
      if (INT && asX.length) { const ai = new Set(asX.map(a => X.a.indexOf(a.id))), tg = new Set(t0 ? G.t[t0] : []), all = X.r.filter(r => ai.has(r[3]) && (r._q1 ||= nq(r[1])).includes(q)).slice(0, 12), L = [...new Set([...ps.filter(r => ai.has(r[3]) || tg.has(r[0])), ...all, ...ps])]; ps.length = 0; ps.push(...L.slice(0, 12)); } }
    const c0 = c1.filter(([k, c]) => altN(c.n) === qa || altN(tr(c.n)) === qa || k === qa);   // 꾸민 30곳(발리 등)과 이름이 꼭 같으면 맨 위
    const zr = z => `<button data-z="${z[0]}"><span>${E(z[2])}</span><i>${also(X.az?.[X.z.indexOf(z)], z[2])}<span>${E((n => (n === z[2] ? '나라 전체' : n))(C.find(c => c.code === z[1])?.n || ''))}</span> · <span>지역 전체</span> · <span>${NN(X.zc[X.z.indexOf(z)] || 0)}곳</span></i></button>`, z1 = zs.filter(z => (altN(z[2]) === qa || altHit(X.az?.[X.z.indexOf(z)], qa)?.s === 3 || altN(tr(z[2])) === qa) && X.zc[X.z.indexOf(z)] > 9 && !hs.some(r => r[7] === z[0]));   // 이름이 꼭 같은 큰 지역은 도시보다 위에(12-24 '발레')
    const none = !hs.length && !c1.length && !zs.length && !cc.length && !as.length && !ps.length && !tgl.length;
    const mo = KO && !pickTo ? (/(^|[^\d])(1[0-2]|[1-9])월/.exec(src0) || [])[2] : '', rain = KO && !pickTo && /실내|비\s*오는|비\s*올|비\s*와도|우천|장마/.test(src0), kt = KO && !pickTo ? KONT[v0.trim()] : '';
    { const lz = none && dep < 4 ? looser(v0) : ''; if (lz) return draw(lz, dep + 2, orig || v0); const v1 = dep || bz.length || mo || rain || kt ? '' : TYP(inp.value)[1]; if (v1 && none) return draw(v1, 1, orig); }
    /* 12-28 Fable 2차: 나오는 순서. 뜻이 꼭 맞으면 태그·하고 싶은 것 → 묶음 → 장소 → 이름이 같은 도시. 아니면 전처럼 도시부터 */
    const exact = c => (c._n || []).includes(q), fz = c => !exact(c) && !(c._n || []).some(n => n.startsWith(q)), pn = ps.filter(r => (r._q1 ||= nq(r[1])).startsWith(q)).length;
    const hsT = INT ? [] : hs.filter(c => !(fz(c) && c[12] < 1000 && pn > 1)), hsB = INT ? hs.filter(exact) : hs.filter(c => !hsT.includes(c)), zsK = INT ? zs.filter(z => altN(z[2]).startsWith(qa) || altHit(X.az?.[X.z.indexOf(z)], qa)?.s > 1) : zs, geoTop = !INT && (hsT.some(exact) || c0.length || z1.length || cc.length || (/\s/.test(src0.trim()) && ps.length > 0));
    const ctyR = r => `<button data-z="${E(r[0])}" class="cty"><span>${I('map-pin')}<b data-noi18n>${E(cityNm(r))}</b></span><i><span>${E(X.cn[r[6]] || '')}</span> · <span>도시와 주변</span> · <span>${NN(r[11])}곳</span></i></button>`, ccR = c => `<button data-cc="${c.code}"><span>${E(c.n)}</span><i>${also(X.ac?.[c.code], c.n)}<span>나라 전체</span></i></button>`, asR = a => `<button data-a="${a.id}"><span>${a.n}</span><i>${also(X.aa?.[a.id], a.n)}<span>하고 싶은 것</span></i></button>`;
    const bzR = bz.map(([k, g]) => `<button data-g="${E(k)}" class="bzr"><span>${E(g.n)}</span><i><span>둘러보기 묶음</span> · <span>${NN(g.I?.length || 0)}곳</span></i></button>`).join(''), spR = (kt ? `<button data-kt="${kt}"><span>${E(v0.trim())}</span><i>대륙 전체</i></button>` : '') + (mo ? `<button data-mo="${mo}"><span>${mo}월 판정으로 보기</span><i>지난 5년 날씨 기록</i></button>` : '') + (rain ? (x => `<button data-vi="${E(x)}"><span>${x ? `<b data-noi18n>${E(x)}</b> ` : ''}비가 와도 괜찮은 실내</span><i>오늘 GO인 실내</i></button>`)(ASK(src0).q) : '');
    const sea = (c, p) => (c === 's' && KO && p?.m?.length && p.m.length < 9 ? `<span class="gt so ssn"><span>시즌은</span> <span data-noi18n>${E(seasonText(new Set(p.m.map(Number))))}</span></span>` : VC(c, p));   // '시즌 밖'만 적지 않고 언제인지
    const psR = (ps.length && SV?.s ? `<p class="sub sm"><span>판정은 ${DL()} 기준입니다</span></p>` : '') + ps.map(r => `<button data-p="${r[0]}" class="pv"><span><b>${E(nameOf({ n: r[1] }))}</b><small>${E(X.z[r[2]][2])}</small></span>${SV?.s ? (c => (c === '-' ? '<span class="gt so">예보 없음</span>' : sea(c, fromIdx(X, X.pos.get(r[0])))))(codeOf(X, SV, { id: r[0] })) : ''}</button>`).join('');
    const geoR = L => L.join(''), nothing = none && !bz.length && !spR, noteR = KO && orig && nq(orig) !== q && !none ? `<p class="sub sm fnd"><b data-noi18n>‘${E(v0.trim())}’</b> <span>결과입니다</span></p>` : '';
    RQ = none ? inp.value.trim() : v0.trim(); sl.scrollTop = 0;
    sl.innerHTML = (nothing ? '<p class="sub nr">맞는 이름이 없습니다. 도시나 나라 이름으로 찾아 주십시오</p>' + likeRow(X, CT, v0) : '') + noteR + tgr(tgl.filter(t => t === t0))
      + (INT ? asX.map(asR).join('') + tgr(tgl.filter(t => t !== t0)) + spR + bzR + psR + ((c0.length || z1.length || hsB.length || zsK.length) ? `<p class="sub sm">이름이 같은 도시와 지역</p>` : '') + geoR([...c0.map(cityRow), ...z1.map(zr), ...hsB.map(ctyR), ...zsK.filter(z => !z1.includes(z)).map(zr)]) + as.filter(a => !asX.includes(a)).map(asR).join('')
        : (geoTop ? (rain ? spR : '') : spR + bzR) + geoR([...c0.map(cityRow), ...z1.map(zr), ...hsT.map(ctyR), ...c1.filter(x => !c0.includes(x)).map(cityRow), ...cc.map(ccR), ...zsK.filter(z => !z1.includes(z)).map(zr)]) + tgr(tgl.filter(t => t !== t0)) + as.map(asR).join('') + psR + (hsB.length ? `<p class="sub sm">이름이 비슷한 도시</p>` + hsB.map(ctyR).join('') : '') + (geoTop ? (rain ? '' : spR) + bzR : ''))
      + (pickTo || nothing ? '' : `<button data-q><span>모두 찾아보기</span><i>${I('arrow-right')}</i></button>`) || '<p class="sub">찾는 곳이 없습니다. 다른 이름으로 찾아 주십시오</p>';
    ps.slice(0, 8).forEach((r, i) => { const p = fromIdx(X, X.pos.get(r[0])); phFill(p).then(() => { if (i < 3 && p.ph && me === tk) new Image().src = p.ph; }); if (i < 3 && !navigator.connection?.saveData) setTimeout(() => { if (me === tk && o.isConnected) warm(r[0], i < 2); }, 350 + i * 150); });   // 누르기 전에 이름·사진·판정을 받아 둠
  };
  let t; inp.oninput = () => { clearTimeout(t); t = setTimeout(() => draw(), 160); }; const SAVE = () => { SB = { h: location.hash || '#/', q: inp.value, y: sl.scrollTop, html: sl.innerHTML }; }, goFind = q => { if (!pickTo) SAVE(); o.remove(); if ((window.__lang || 'ko') === 'ko') { const a = ASK(q); if (a.rain) return goF({ q: a.q, v: 'i' }); if (a.mo && !a.q) { location.hash = `#/find/m%3D${a.mo}`; return; } if (a.q && a.mo) return goF({ q: a.q }); } goF({ q }); };
  inp.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing && inp.value.trim() && !pickTo) goFind(RQ || inp.value.trim()); };
  sl.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.like) { inp.value = d.like; return draw(); } if ('any' in d) return goFind(''); if ('q' in d) return goFind(RQ || inp.value.trim()); if (d.t) return goFind(d.t); if (d.g) { SAVE(); o.remove(); location.hash = `#/acts/${d.g}`; return; } if (d.mo) { SAVE(); o.remove(); location.hash = `#/find/m%3D${d.mo}`; return; } if ('vi' in d) { SAVE(); o.remove(); return goF({ q: d.vi || '', v: 'i' }); } if (d.kt) { SAVE(); o.remove(); return goF({ k: d.kt }); } if (pickTo) { o.remove(); return pickTo(d.z); } if (onMap && (d.p || d.z || d.cc)) { o.remove(); const c = d.z && (W.city[d.z] || (q => q && { zid: q[7], lat: q[8], lon: q[9] })(CT?.find(q => q[0] === d.z))); return onMap({ p: d.p, cc: d.cc, zid: c ? c.zid : d.z, lat: c?.lat, lon: c?.lon }); } SAVE(); if (d.p) { fromIdx(X, X.pos.get(d.p)); b.classList.add('ld'); openPlace(d.p, o); return; } o.remove(); if (d.z) location.hash = `#/go/${d.z}`; else if (d.a) location.hash = `#/act/${d.a}`; else if (d.cc) goF({ cc: d.cc }); };
  sl.onpointerdown = e => { const b = e.target.closest('button[data-p]'); if (b && X) { fromIdx(X, X.pos.get(b.dataset.p)); warm(b.dataset.p, 1); } }; if (!seed) draw(); else if (!X) { [X, CT, SV] = await Promise.all([IDX(), CITY(), STAT().catch(() => ({}))]); X.pos ||= new Map(X.r.map((r, i) => [r[0], i])); }
}
function whenSheet() {
  let tab = MO ? 'm' : 'd', a = MO ? '' : T().from, b = MO ? '' : T().to, off = 0; const o = sheet('언제', '<div class="ww"></div>'), w = o.querySelector('.ww');
  const cal = k => { const n = new Date(); n.setDate(1); n.setMonth(n.getMonth() + k); const y = n.getFullYear(), m = n.getMonth(), days = new Date(y, m + 1, 0).getDate(); return `<h3>${y}년 ${m + 1}월</h3><div class="cal">${[...WK].map(x => `<small>${x}</small>`).join('')}${'<i></i>'.repeat(n.getDay())}${Array.from({ length: days }, (_, i) => { const d = `${y}-${p2(m + 1)}-${p2(i + 1)}`, dis = d < D0(); return `<button data-d="${d}" ${dis ? 'disabled' : ''} class="${d === a || d === b ? 'on' : a && b && d > a && d < b ? 'in' : ''}" data-noi18n>${i + 1}</button>`; }).join('')}</div>`; };
  const draw = () => { w.innerHTML = `<div class="seg"><button class="${tab === 'd' ? 'on' : ''}" data-t="d">날짜로</button><button class="${tab === 'm' ? 'on' : ''}" data-t="m">달로</button></div>${tab === 'd' ? `<div class="cn"><button data-o="-1" ${off ? '' : 'disabled'} aria-label="앞 달">${I('caret-left')}</button><button data-o="1" ${off > 10 ? 'disabled' : ''} aria-label="다음 달">${I('caret-right')}</button></div>${cal(off)}<p class="sub sm">하루만 보려면 한 번, 여러 날이면 떠나는 날과 돌아오는 날을 차례로 누르세요. 15일 뒤까지는 예보로, 그 뒤는 지난 5년 기록으로 알려 드립니다</p><button class="bt" data-ok ${a ? '' : 'disabled'}>${a && ahead(a) > 15 ? `${+a.slice(5, 7)}월 지난 기록으로 보기` : a ? (b && b !== a ? `${dTxt(a)}부터 ${dTxt(b)}까지 보기` : `${dTxt(a)} 보기`) : '날짜를 골라 주세요'}</button>` : `<div class="m12">${Array.from({ length: 12 }, (_, i) => `<button data-m="${i + 1}" class="${MO === i + 1 ? 'on' : ''}">${i + 1}월</button>`).join('')}</div><p class="sub sm">달을 고르면 지난 5년 날씨 기록으로 알려 드립니다</p>`}`; };
  let half = false; w.onclick = e => { const q = e.target.closest('button'); if (!q) return; const d = q.dataset; if (d.t) { tab = d.t; draw(); } else if (d.o) { off += +d.o; draw(); } else if (d.d) { if (half && d.d > a) { b = d.d; half = false; } else { a = b = d.d; half = true; } draw(); } else if (d.m) { MO = +d.m; FAR = ''; o.remove(); again(); } else if ('ok' in d) { if (ahead(a) > 15) { MO = +a.slice(5, 7); FAR = a; } else { MO = 0; setTrip({ from: a, to: b || a }); } o.remove(); again(); } }; draw();   // 12-26 뮤즈 5차: 예보가 닿지 않는 날(16일 뒤부터)을 고르면 말없이 오늘로 돌아갔음 → 그 달의 지난 5년 기록으로 보여 주고 이유를 적음
}

/* ---------- 누르기 ---------- */
let hv = 0; const soon = id => { clearTimeout(hv); warm(id); hv = setTimeout(() => warm(id, 1), 120); };   // 스쳐 지나간 곳까지 날씨를 받지 않게 0.12초 머물면
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const a = e.target.closest?.('a[href^="#/w/"]'); if (a && ROOT?.contains(a) && !a.contains(e.relatedTarget)) { soon(a.getAttribute('href').slice(4)); if (a.dataset.dot && DOTS.has(a.dataset.pt)) pick(a.dataset.pt, 2); } });   // 12-27 뮤즈 8차: 두 번 눌러야 들어가던 것 → 올리면 지도에 표시, 누르면 바로 들어감
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse' || !WLIST?.length) return; const w = e.target.closest?.('.w1[data-w]'); if (!w || !ROOT?.contains(w)) return; const n = +w.dataset.w; soon(WLIST[n][0].id); if (wide() && n !== ws) { ws = n; hero(false); } });
document.addEventListener('pointerdown', e => { const wt = e.target.closest?.('.wch [data-wa]'); if (wt && ROOT?.contains(wt)) { if (wt.dataset.wa === 'mine') return; WIN().then(W => windows6(W, wt.dataset.wa)).then(L => L.forEach(x => { new Image().src = x[0].ph; })).catch(() => {}); return; } const ac = e.target.closest?.('a[href^="#/act/"]'); if (ac) { const k = ac.getAttribute('href').slice(6).split(/[/?]/)[0]; new Image().src = `/img/nh/a-${PIC(k)}.jpg`; return; } const b = e.target.closest?.('[data-win],a[href^="#/w/"]'); if (!b || !ROOT?.contains(b)) return; const id = b.dataset.win != null ? WLIST?.[+b.dataset.win]?.[0].id : b.getAttribute('href').slice(4); if (id) warm(id, 1); }, { passive: true });
document.addEventListener('click', e => {
  if (!ROOT || !ROOT.isConnected || !ROOT.contains(e.target)) return; const hr = e.target.closest('[data-hrt]'); if (hr) { e.preventDefault(); return heartW(hr.dataset.hrt); } const b = e.target.closest('button,a'); if (!b) { if (!wide() && e.target.closest('.hmx .hh') && WLIST[ws]) openPlace(WLIST[ws][0].id); return; } const d = b.dataset;
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  const h = b.getAttribute('href') || ''; if (h.startsWith('#/w/')) { e.preventDefault(); b.classList.add('ld'); openPlace(h.slice(4)).finally(() => b.classList.remove('ld')); return; }
  if (d.nh === 'search') return searchSheet(); if (d.nh === 'when') return whenSheet(); if (d.nh === 'again') return again();
  if (d.mine) { const l = MINE(), on = !l.includes(d.mine); localStorage.setItem('nh:mine', JSON.stringify(on ? [...l, d.mine] : l.filter(x => x !== d.mine))); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.textContent = on ? '내 활동입니다' : '내 활동으로 고르기'; if (on) say('이 활동은 장소에서 파고·바람 같은 숫자를 처음부터 펼쳐 보입니다'); return; }
  if (d.win != null) return !wide() && +d.win !== ws ? cenW(+d.win, 1) : WLIST[+d.win] && openPlace(WLIST[+d.win][0].id);   // 12-23 대표: 첫 번은 고르기, 두 번째가 열기였음 → 한 번에 열림(PC는 올려 두면 큰 사진이 바뀜)
  if (d.wa != null) { wa = d.wa; b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm() ? 'auto' : 'smooth' }); ROOT.querySelectorAll('.wch button').forEach(x => x.classList.toggle('on', x.dataset.wa === wa)); const run = RUN; WIN().then(W => fillWin(W, run, false)); return; }
  if (d.apj) { const e = ROOT.querySelector(`#ap-${d.apj}`), n = ROOT.querySelector('.apj'); if (e) scrollTo({ top: e.getBoundingClientRect().top + scrollY - n.getBoundingClientRect().height - (document.querySelector('.bar')?.offsetHeight || 0) - 8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; }
  if (d.mm) { mm = +d.mm; WIN().then(MON); return; } if (d.mb) { mbad = d.mb === '1'; WIN().then(MON); return; }
  if (d.mo && b.tagName === 'A') { MO = +d.mo; return; }
  if (d.kx != null) { kx = d.kx; ROOT.querySelectorAll('#nh-kx button').forEach(x => x.classList.toggle('on', x.dataset.kx === kx)); return BADS(RUN); }
  if (d.ag) { ago = ago === d.ag ? '' : d.ag; return AGO(); }
  if (d.kk != null) { kk = d.kk; ROOT.querySelectorAll('#nh-kt button').forEach(x => x.classList.toggle('on', x.dataset.kk === kk)); return GOODS(RUN); }
  if (d.mo) { MO = +d.mo; return again(); } if (d.day) { MO = 0; setTrip({ from: d.day, to: d.day }); return again(); }
  if ('cadd' in d) { const l = cmpL(); return placeSheet(l[0], l.map(x => x.id), x => { cmpS([...cmpL(), x]); again(); }); } if (d.crm) { cmpS(cmpL().filter((_, i) => i !== +d.crm)); return again(); }
  if (d.vs) return searchSheet(k => { location.hash = `#/vs/${d.vs}/${k}`; }); if (d.vsx) return searchSheet(k => { const v = [...VSK]; v[+d.vsx] = k; location.hash = `#/vs/${v[0]}/${v[1]}`; });
});


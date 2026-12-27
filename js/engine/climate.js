// '지난 기록' 시즌 값(예보 아님): tools/climate.py 가 만든 data/climate.json 을 읽는다.
// 장소·종목마다 반달(24칸) "갈 만했던 날 비율(0~100)". 2021~2025 날씨(+바다 장소는 파고) 기준의 대략값.
let P = null;
const V = (document.querySelector('script[type=module]')?.src.match(/v=(\d+)/) || [])[1] || '';
export const loadClimate = () => (P ||= fetch(`/data/climate.json?v=${V}`).then(r => (r.ok ? r.json() : {})).catch(() => ({})));
// 종목 자료: 그 종목이 없으면 같은 계열(matchActs)에서 찾는다
// 기본 장소와 1km 안에 겹쳐 합쳐진 추천 장소(places.js ALIAS)는 기록이 추천 장소 id 로 계산돼 있다
// 세계 새 장소(지도에서 고른 3만8천 곳)는 장소마다가 아니라 그 지역(zid) 대표 지점 기록을 쓴다: data/clim/z-<zid>.json (tools/clim_zone.py, NASA POWER, 12-21)
// 옛 장소와 합친 새 장소는 지역 한 점이 아니라 그 자리 날씨(바다는 파도까지)로 계산해 둔 기록을 씀(12-26, tools/old_merge.py): {id: [기록 이름, 종목, 파도, 반달 24칸]}
let OBP = null; export const ownClim = async id => (await (OBP ||= fetch(`/data/nh/ob.json?v=${V}`).then(r => (r.ok ? r.json() : {})).catch(() => ({}))))[id] || null;
export const climKey = async id => { const o = await ownClim(id); if (o) return o[0]; const all = await loadClimate(); if (all[id]) return id; const { ALIAS, placeById } = await import(`../places.js?v=${V}`); const z = placeById?.(id)?.zid; if (z) return `z-${z}`; return Object.keys(ALIAS).find(k => ALIAS[k] === id && all[k]) || id; };
const ZC = {};
const zoneClim = k => (ZC[k] ||= import(`./wpack.js?v=${V}`).then(m => m.zoneClimRec(String(k).replace(/^z-/, ''))));   // 나라 묶음(tools/pack_world.py, 12-21)
// 기록 한 건: 지역(z-…)은 묶음에서, 예전 장소는 장소마다 파일
export const climRec = async key => (String(key).startsWith('z-') ? zoneClim(key) : fetch(`/data/clim/${encodeURIComponent(key)}.json?v=${V}`).then(r => (r.ok ? r.json() : null)).catch(() => null));
// 추워야 하는 곳·바람이 있어야 하는 곳은 5년 기록도 그 기준으로 따로 계산한 것을 씀(12-25, tools/clim_mode.py): 스키장·얼음 축제·눈 풍경·눈 활동 → snow, 카이트서핑 → kite
const SNOW = new Set(['ski', 'icefest', 'snowview', 'snowact']); let MD = null;
export const climMode = k => (SNOW.has(k) ? 'snow' : k === 'kite' ? 'kite' : k === 'aurora' ? 'astrophoto' : k === 'balloon' ? 'none' : '');   // 12-28 오로라는 밤 구름으로(낮 산책 기준이라 2월 6%이던 것), 열기구는 실제로 뜬 날의 기록이 없어 숨김(1월 92%로 나오는데 실제는 29%)
const modeKey = async id => { const M = await (MD ||= fetch(`/data/nh/mode.json?v=${V}`).then(r => (r.ok ? r.json() : {})).catch(() => ({}))); return climMode(M[id] || (await import(`../places.js?v=${V}`)).placeById?.(id)?.a0); };
export async function climOf(id, act) {
  { const o = await ownClim(id); if (o) return { bins: o[3], wave: !!o[2], ak: o[1] }; }
  const key = await climKey(id);
  if (key.startsWith('z-')) {   // 지역 기록: 종목마다 반달 24칸이 a[종목].b 에 있음
    const z = await zoneClim(key); if (!z) return null;
    const mk = await modeKey(id); if (mk === 'none') return null; if (mk === 'snow' && z.a?.[mk]?.b && Math.max(...z.a[mk].b.map(x => x ?? 0)) <= 10) return null;   // 평지 기록이 산 위 눈을 대신 못 함(world_judge.js lowland 와 같은 규칙)
    if (mk && z.a?.[mk]?.b) return { bins: z.a[mk].b, fail: z.a[mk].fail, m: z.m, wave: false, src: z.src, zone: 1, ak: mk };
    for (const k of [act.id, ...(act.matchActs || [])]) if (z.a?.[k]?.b) return { bins: z.a[k].b, fail: z.a[k].fail, m: z.m, wave: false, src: z.src, zone: 1 };
    const s = z.a?.sightsee; return s?.b ? { bins: s.b, fail: s.fail, m: z.m, wave: false, src: z.src, zone: 1, base: 1 } : null;   // 체험처럼 따로 기록이 없는 종목은 야외 구경 기록(목록 판정과 같음, 12-24)
  }
  const c = (await loadClimate())[key]; if (!c) return null;
  const ids = [act.id, ...(act.matchActs || [])];
  for (const k of ids) if (c.a?.[k]) return { bins: c.a[k], wave: !!c.w };
  return null;
}
// 12달 값: 반달 두 칸 평균
// 6차: .5 는 짝수 쪽으로(검색용 장소 페이지 tools/build_static.py 의 파이썬 round 와 같게). 전에는 테카포 9월이 카드 21% · 장소 페이지 20% 로 달랐다
const roundEven = x => { const f = Math.floor(x), d = x - f; return Math.abs(d - 0.5) < 1e-9 ? (f % 2 ? f + 1 : f) : Math.round(x); };
export const months = bins => Array.from({ length: 12 }, (_, m) => { const v = [bins[m * 2], bins[m * 2 + 1]].filter(x => x != null); return v.length ? roundEven(v.reduce((a, b) => a + b, 0) / v.length) : null; });
const halfOf = d => d.getMonth() * 2 + (d.getDate() <= 15 ? 0 : 1);
// 날짜 범위(연도 무관)의 갈 만했던 날 비율: 날마다 그 반달 칸 값을 평균
export function rangePct(bins, from, to) {
  const a = new Date(from), b = new Date(to || from); if (isNaN(a) || isNaN(b)) return null;
  const vals = []; for (let d = new Date(a); d <= b && vals.length < 120; d.setDate(d.getDate() + 1)) { const v = bins[halfOf(d)]; if (v != null) vals.push(v); }
  return vals.length ? Math.round(vals.reduce((x, y) => x + y, 0) / vals.length) : null;
}
// 비율 → 단계(색·말): 70↑ 좋음, 45~69 보통, 45↓ 아쉬움
export const band = v => (v == null ? 'na' : v >= 70 ? 'good' : v >= 45 ? 'mid' : 'low');
export const BAND_WORD = { good: '좋은 시기', mid: '보통', low: '아쉬운 시기', na: '자료 없음' };
// 여행 날짜(지구본에서 고른 것): { from: 'YYYY-MM-DD', to } · 저장 키 ac:trip
export const getTrip = () => { try { const t = JSON.parse(localStorage.getItem('ac:trip')); return t?.from ? t : null; } catch { return null; } };
export const setTrip = t => { try { t ? localStorage.setItem('ac:trip', JSON.stringify(t)) : localStorage.removeItem('ac:trip'); localStorage.removeItem('we:date'); } catch { /* */ } dispatchEvent(new CustomEvent('we:date', { detail: t?.from })); dispatchEvent(new CustomEvent('ac:trip', { detail: t })); };   // 12-22: 날짜 고르는 곳이 하나라 판정 쪽(world_judge)도 같이 새로
export const daysUntil = s => Math.round((new Date(s + 'T00:00') - new Date(new Date().toDateString())) / 864e5);
export const md = s => { const d = new Date(s + 'T00:00'); return `${d.getMonth() + 1}/${d.getDate()}`; };
/* 12-17(피드백: 2027년 3월로 골랐는데 단추엔 '3/10'만): 올해가 아니면 앞에 연도(2027/3/10~3/14). 언어와 상관없이 읽히게 숫자만 */
const yr = s => +String(s).slice(0, 4);
export const tripLabel = t => { const y = yr(t.from), pre = y && y !== new Date().getFullYear() ? `${y}/` : '', to = t.to && t.to !== t.from ? `~${yr(t.to) !== y ? `${yr(t.to)}/` : ''}${md(t.to)}` : ''; return `${pre}${md(t.from)}${to}`; };
// 달별 평균 수온(바다 장소만, 정보용 · 판정에 안 씀): data/sst.json
let Q = null;
export const sstOf = async id => { const T = await (Q ||= fetch(`/data/sst.json?v=${V}`).then(r => (r.ok ? r.json() : {})).catch(() => ({}))); return T[id] || T[await climKey(id)] || null; };
// 여행 날짜 한 줄(카드·상세 공통). 멀면 지난 기록, 이번 주 안이면 예보 칸을 보라고, 지난 날짜면 없음.
// c: climOf 결과(없으면 '계산 중'), t: getTrip()
export function tripLine(c, t) {
  if (!t) return c ? monthLine(c) : '';
  const n = daysUntil(t.from), end = daysUntil(t.to || t.from);
  if (end < 0) return '';
  if (n <= 6) return `<p class="trip-line" data-b="near"><b>${tripLabel(t)}</b><span>이번 주 예보</span><small>아래 날짜 칸에서 확인</small></p>`;
  const v = c ? rangePct(c.bins, t.from, t.to) : null;
  return c ? `<p class="trip-line" data-b="${band(v)}"><b>${tripLabel(t)}</b><span>${BAND_WORD[band(v)]}</span><em>${v == null ? '-' : `갈 만한 날 ${v}%`}</em><small>지난 5년간 기록</small></p>`
    : `<p class="trip-line" data-b="na"><b>${tripLabel(t)}</b><span>지난 기록 준비 중</span><small>이 장소는 아직 계산 중입니다 · 지금은 이번 주 예보만</small></p>`;
}
// 이번 주 날짜 칸 중 여행 날짜에 드는 칸 번호(0~6)
export function tripDays(t) { if (!t) return new Set(); const a = daysUntil(t.from), b = daysUntil(t.to || t.from), s = new Set(); for (let i = Math.max(0, a); i <= Math.min(6, b); i++) s.add(i); return s; }

// 날짜를 안 골랐을 때: 이번 달 지난 5년 기록 한 줄
export function monthLine(c) {
  const m = new Date().getMonth(), v = months(c.bins)[m];
  return `<p class="trip-line" data-b="${band(v)}"><b>${m + 1}월</b><span>${BAND_WORD[band(v)]}</span><em>${v == null ? '-' : `갈 만한 날 ${v}%`}</em><small>지난 5년간 기록${c.wave ? '' : ' · 날씨만'}</small></p>`;
}
// 12달 막대(카드와 같은 모양). 누르면 그 달 값·수온
// 12-22 3판: 장소의 시즌 달(1~12). 새 지도 장소는 p.m, 옛 포인트는 규정 글의 '추천 시기·시즌·개방 6~9월'에서. 10달 넘으면 시즌 없음(null)
export function seasonMonthsOf(p) {
  let m = (p?.m || []).map(Number).filter(x => x >= 1 && x <= 12);
  if (!m.length) {
    const t = typeof p?.rules === 'string' ? p.rules : JSON.stringify(p?.rules || '');
    const r = t.match(/(?:추천 시기|시즌|개방|운영 기간|등반 시즌|트레킹 시즌)[^\d]{0,12}(\d{1,2})\s*월?\s*(?:초|중순|말|하순)?\s*[~\-–]\s*(\d{1,2})\s*월/);
    if (r) { let x = +r[1]; const e = +r[2]; m = []; for (let k = 0; k < 12 && x >= 1 && x <= 12; k++) { m.push(x); if (x === e) break; x = x % 12 + 1; } }
  }
  return m.length && m.length <= 9 ? new Set(m) : null;
}
export const seasonText = S => { if (!S) return ''; const a = [...S].sort((x, y) => x - y), runs = []; for (const x of a) { if (S.has(x === 1 ? 12 : x - 1) && S.size < 12) continue; let e = x; while (S.has(e % 12 + 1) && e % 12 + 1 !== x) e = e % 12 + 1; runs.push(x === e ? `${x}` : `${x}~${e}`); } return runs.join('·') + '월'; };
export function seasonHtml(c, S = null) {
  if (!c) return '';
  const M = months(c.bins), now = new Date().getMonth(), t = getTrip(), tm = new Set();
  if (t) for (let d = new Date(t.from + 'T00:00'), e = new Date((t.to || t.from) + 'T00:00'); d <= e && tm.size < 13; d.setDate(d.getDate() + 1)) tm.add(d.getMonth());
  return `<div class="hs-season"><div class="ms" role="img" aria-label="달마다 갈 만했던 날 비율(지난 기록)">${M.map((v, m) => `<button type="button" class="${m === now ? 'now' : ''}${tm.has(m) ? ' trip' : ''}${S && !S.has(m + 1) ? ' off' : ''}" data-m="${m}" data-b="${band(v)}" title="${m + 1}월 · 갈 만한 날 ${v ?? '-'}%"><i style="--h:${v ?? 0}%"></i><small>${m + 1}</small></button>`).join('')}</div>
    <div class="ms-pc" aria-hidden="true">${M.map((v, m) => `<span class="${m === now ? 'now' : ''}">${v ?? '-'}</span>`).join('')}</div>
    <p class="ms-say" aria-live="polite"><span class="vh">월별 갈 만한 날 · 지난 5년간 기록${c.wave ? '' : ' · 날씨만'}</span></p>${S ? `<p class="ms-ssn">밝은 막대 = 시즌 ${seasonText(S)} · 회색 = 시즌 밖</p>` : ''}</div>`;   // 12-15 P5 % 숫자 줄 · D3 같은 설명은 읽어 주기에만
}
/* 12달 막대를 눌렀을 때 아래 한 줄. 12-16 저녁(사용자: 글씨가 이질감): 굵기·색을 시기 줄과 같게(달 굵게, 시기 낱말은 시기 색, 나머지 회색, 구분점 통일) */
export const monthSay = (m, v, t) => `<b>${m + 1}월</b> <span class="ms-band" data-b="${band(v)}">${BAND_WORD[band(v)]}</span> · 갈 만한 날 ${v ?? '-'}%${t != null ? ` · 수온 ${t}℃` : ''} · 지난 5년간 기록`;
export function wireSeason(root, c, id) {
  if (!root || !c) return;
  const M = months(c.bins), say = root.querySelector('.ms-say');
  root.querySelectorAll('.ms [data-m]').forEach(bt => bt.onclick = e => { e.stopPropagation(); const m = +bt.dataset.m, v = M[m]; root.querySelectorAll('.ms .sel').forEach(x => x.classList.remove('sel')); bt.classList.add('sel'); sstOf(id).then(T => { if (say) say.innerHTML = monthSay(m, v, T?.[m]); }); });
}

/* 장소 화면 '언제 가면 좋은가요'(12-24 대표 '한 포인트 들어가면 달별 %가 안 나와'): 여행지 화면과 같은 달별 막대 + 누른 달 설명 */
const WHYM = { rain: '비가 많이 오는 날이 잦습니다', wind: '바람이 센 날이 많습니다', gust: '돌풍이 부는 날이 많습니다', wave: '파도가 높은 날이 많습니다', cloud: '구름이 많은 날이 많습니다', heat: '한낮 기온이 35°C를 넘는 날이 많습니다', cold: '한낮에도 몹시 추운 날이 많습니다', melt: '기온이 올라 눈과 얼음이 녹는 날이 많습니다', weak: '타기에는 바람이 약한 날이 많습니다' };
/* 그 달에 아예 없는 곳(12-25 대표 결정 3번): 축제는 기간 밖 모든 달, 스키장·개썰매는 시즌에서 한 달 넘게 벗어난 달. 숫자도 숨기고 회색 막대만.
   1년 내내 서 있는 곳(시청·사원·광장), 여름에도 여는 산, 시즌 달이 이상한 곳은 넣지 않음 */
export function goneOf({ a, n = '', m, lat = 0 }) {
  const M = [...new Set((m || []).map(Number))].filter(x => x >= 1 && x <= 12); if (!M.length || M.length > 9 && a !== 'aurora') return null;
  if (a === 'event') { if (/시청|모스크|사원|왓 |광장|공원/.test(n) && !/축제|페스티벌/.test(n)) return null; return { w: '축제 기간 아님', off: new Set(Array.from({ length: 12 }, (_, i) => i + 1).filter(x => !M.includes(x))) }; }
  if (a === 'aurora') {   // 12-26 뮤즈 4차: 해가 한밤에도 깊이 지지 않는 달(북극권 여름)은 비율 0% 대신 '백야 기간'
    const off = new Set(Array.from({ length: 12 }, (_, i) => i + 1).filter(x => !M.includes(x) && Math.abs(lat + 23.44 * Math.sin(2 * Math.PI * (30.4 * (x - 1) + 15 - 81) / 365)) - 90 > -12)); return off.size ? { w: '백야 기간', off } : null;
  }
  if (a !== 'ski' || M.length < 2 || M.length > 7 || Math.abs(lat) < 25 || M.includes(lat > 0 ? 7 : 1)) return null;
  const off = new Set(Array.from({ length: 12 }, (_, i) => i + 1).filter(x => M.every(y => Math.min((x - y + 12) % 12, (y - x + 12) % 12) > 1))); return off.size ? { w: '운영 안 함', off } : null;
}
/* 축제 날짜(12-25 묶음 4): 언제 것인지 적고, 고른 날이 기간 밖이면 off. 날짜가 딱 적힌 것만 날짜로, 아니면 '보통 N월' */
export function festOf({ a, n, m, s = '', key }) {
  if (a !== 'event' || !m?.length || !goneOf({ a, n, m })) return null; const [Y, Mo, D] = String(key).split('-').map(Number);
  const x = /음력/.test(s.split('(')[0]) ? null : /^(?:(20\d\d)년 ?)?(\d{1,2})월 ?(\d{1,2})일?(?: ?[~\-–] ?(?:(\d{1,2})월 ?)?(\d{1,2})일)?(?: ?\(.*| ?\d+일간)?$/.exec(s.trim());
  if (x && /일/.test(s) && !(x[1] && +x[1] < Y)) { const a1 = +x[2] * 100 + +x[3], b1 = +(x[4] || x[2]) * 100 + +(x[5] || x[3]), t = Mo * 100 + D; return { off: (x[1] && +x[1] !== Y) || t < a1 || t > b1, y: x[1] || '', from: [+x[2], +x[3]], to: x[5] ? [+(x[4] || x[2]), +x[5]] : null }; }
  return { off: !m.map(Number).includes(Mo) };
}
export function yearHtml(c, S = null, href = '', sea = false, G = null) {   // sea: 바다 활동일 때만 파도 얘기를 함(12-24 산 화면에 파도 문구가 나오던 것)
  if (!c) return ''; const M = months(c.bins), t = getTrip(), now = (t ? +t.from.slice(5, 7) : new Date().getMonth() + 1) - 1;
  return `<div class="yb${S ? ' hs' : ''}" role="group" aria-label="달마다 갈 만했던 날 비율">${M.map((v, m) => { const x = G?.off.has(m + 1); return `<button type="button" data-m="${m}" class="${x ? 'x' : v >= 70 ? 'g' : ''}${S?.has(m + 1) ? ' sn' : ''}${m === now ? ' on' : ''}" aria-pressed="${m === now}" aria-label="${m + 1}월 ${x ? G.w : `${v ?? '-'}%`}"><em data-noi18n>${x ? '' : v ?? '-'}</em><i style="height:${x ? 8 : Math.max(2, Math.round((v || 0) * .9))}px"></i><span data-noi18n>${m + 1}</span></button>`; }).join('')}</div><p class="yb-s" aria-live="polite"></p>
    <p class="t-small">${c.wave || !sea ? '지난 5년 가운데 갈 만했던 날의 비율입니다. 초록은 70% 이상입니다' : '지난 5년 가운데 갈 만했던 날의 비율입니다. 초록은 70% 이상이고, 파도는 넣지 않았습니다'}</p>${c.base ? '<p class="t-small">이 체험만의 기록은 아직 없어 야외에서 다니기 좋았던 날로 계산했습니다</p>' : ''}${S ? `<p class="t-small">${G ? `시즌은 ${seasonText(S)}입니다` : `시즌은 ${seasonText(S)}이고, 그 달을 진하게 적었습니다`}</p>` : ''}${href ? `<a class="yb-m" href="${href}">해마다의 기록까지 보기</a>` : ''}`;
}
export function wireYear(root, c, G = null) {
  const M = months(c.bins), s = root.querySelector('.yb-s'), B = [...root.querySelectorAll('.yb button')]; if (!s) return;
  const say = m => { if (G?.off.has(m + 1)) { s.innerHTML = `<b>${m + 1}월은 ${G.w}</b>`; B.forEach((b, i) => { b.classList.toggle('on', i === m); b.setAttribute('aria-pressed', i === m); }); return; } const v = M[m], f = c.fail && v != null && v < 70 && Object.entries(c.fail).map(([k, a]) => [k, (a[m * 2] || 0) + (a[m * 2 + 1] || 0)]).sort((a, b) => b[1] - a[1])[0], q = c.m?.tmax?.[m], cold = q != null && q <= 5, w = f && f[1] ? (cold && f[0] === 'rain' ? '비나 눈이 오는 날이 잦습니다' : WHYM[f[0]]) : '';
    s.innerHTML = `<b>${m + 1}월은 ${v ?? '-'}%입니다</b>${w ? ` <span>${w}</span>` : ''}${q != null ? ` <span>낮 기온은 평균 ${Math.round(q)}°C이고, ${cold ? '비나 눈이' : '비'} 오는 날은 한 달에 ${Math.round(c.m.rainDays[m])}일입니다</span>` : ''}`; B.forEach((b, i) => { b.classList.toggle('on', i === m); b.setAttribute('aria-pressed', i === m); }); };
  B.forEach((b, i) => { b.onclick = () => say(i); }); say(Math.max(0, B.findIndex(b => b.classList.contains('on'))));
}

// 반달 칸 이름: 0 → '1월 초'(1~15일), 1 → '1월 말'(16일~)
export const halfName = k => `${Math.floor(k / 2) + 1}월 ${k % 2 ? '말' : '초'}`;
// 이어진 구간 찾기(12월→1월 이어짐 포함). test: 값 → true/false
function runs(bins, test) {
  const n = 24, on = bins.map(v => v != null && test(v)); if (on.every(Boolean)) return [[0, 23]];
  const out = []; let start = on.findIndex(x => !x);
  for (let i = 1; i <= n; i++) { const k = (start + i) % n, prev = (k + n - 1) % n;
    if (on[k] && !on[prev]) out.push([k, k]); else if (on[k] && out.length) out[out.length - 1][1] = k; }
  return out.filter(([a, b]) => ((b - a + n) % n) + 1 >= 2 || out.length === 1);
}
const span = ([a, b]) => (a === b ? halfName(a) : (b === a + 1 && a % 2 === 0) ? `${a / 2 + 1}월` : `${halfName(a)} ~ ${halfName(b)}`);
// 좋은 때(70%↑)·피할 때(45%↓) 구간 이름들
export function seasonWindows(bins) {
  const good = runs(bins, v => v >= 70).map(span), bad = runs(bins, v => v < 45).map(span);
  const best = bins.reduce((bi, v, k) => (v != null && (bins[bi] == null || v > bins[bi]) ? k : bi), 0);
  return { good, bad, best: { k: best, v: bins[best] } };
}

// 블로그 화면 그림(12-16) — 시안 4안(a4 = a2 가이드북 첫 화면 / a3 목록 첫 화면 + 전환, 글 = a2 글 · 제목 → 짧은 답 → 사진).
// 시안이 바뀌면 이 파일(마크업)과 /blog-assets/*.css(시안 css 사본)만 고친다. 시안 원본:
//   reports/GONOGO 블로그/블로그 시안 (2026-12-16)/만져보기/{a2,a3,a4,blog,shared}/
// 서버(Pages Functions)가 완성된 HTML 을 내준다(구글이 읽게). 기기 모양(폰·PC)은 머리 스크립트가 html[data-device] 로 정하고,
// 폰·PC 에서만 보이는 조각은 .only-phone / .only-pc 로 같이 넣어 둔다.
import { TYPES, pathOf, urlOf, BASE, climOf, spots, safetyOf, embassies, dictEn, published, sumOf, monthsOf } from './_blog.js';

export const BLOG_V = '20261217b';   /* /blog-assets/ 파일을 고치면 올린다(브라우저 캐시 꼬리) */
/* 가이드북 첫 화면 맨 위 '게시판 | 블로그 | 사진을 기다리는 곳' 탭 줄(시안 2안 그대로). 사용자 결정 대기 — 빼려면 false */
export const SHOW_TOGETHER_TABS = true;

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ico = (n, c) => `<i class="ph ph-${n}${c ? ' ' + c : ''}" aria-hidden="true"></i>`;
const band = v => (v >= 70 ? 'ok' : v >= 45 ? 'fair' : 'bad');
const MO_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MO_EN_L = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const VW = { ko: { ok: '적기', fair: '가능', warn: '주의', bad: '불가' }, en: { ok: 'Good', fair: 'OK', warn: 'Caution', bad: 'Not suitable' } };
export const ACTS = {
  diving: ['프리다이빙', 'Freediving', 'person-simple-swim'], scuba: ['스쿠버', 'Scuba diving', 'anchor'], astrophoto: ['별 사진', 'Astrophotography', 'moon-stars'],
  surf: ['서핑', 'Surfing', 'waves'], drone: ['드론', 'Drone', 'drone'], camping: ['캠핑', 'Camping', 'tent'], hike: ['등산', 'Hiking', 'mountains'],
  fishing: ['낚시', 'Fishing', 'fish'], paraglide: ['패러글라이딩', 'Paragliding', 'wind'], skydive: ['스카이다이빙', 'Skydiving', 'parachute'],
  aviation: ['경비행기', 'Light aircraft', 'airplane-tilt'], nogo: ['제한구역', 'Restricted area', 'prohibit'],
};
const actName = (a, lang) => (ACTS[a] ? ACTS[a][lang === 'en' ? 1 : 0] : '');

/* 화면 글(한국어·영어). 새 문구는 합니다체 + 마침표 */
const T = {
  ko: {
    blog: '블로그', name: 'GONOGO 블로그', tagline: '언제 가면 되는지, 가도 되는지 근거로 답하는 곳', taglineShort: '근거로 답하는 곳',
    intro: '언제 가면 되는지, 가도 되는지 근거로 답하는 곳입니다. 직접 다녀온 곳이 아니라 공식 자료와 지난 5년 날씨 기록으로 씁니다.',
    introList: '언제 가면 되는지, 가도 되는지 근거로 답하는 곳입니다. 숫자는 지난 5년 기록과 공식 자료에서 가져옵니다.',
    views: [['guide', '가이드북', 'image'], ['list', '목록', 'list-bullets']], viewAria: '보기',
    together: ['게시판', '블로그', '사진을 기다리는 곳'], togetherAria: '같이 만들기',
    types: { all: '전체', GO: 'GO', NOGO: 'NO-GO', when: '언제 갈까', safety: '안전·규정' }, typesAria: '글 종류',
    recent: '최근 글', newest: '최신순', read: '글 읽기', photo: '사진', ourGraph: '우리 그래프',
    note: '사진은 Unsplash · Pexels · 미국 정부 공개 자료 · CC BY만 씁니다.',
    aboutH: '이 블로그는', about: '직접 다녀온 곳이 아니라 공식 자료와 지난 5년 날씨 기록으로 씁니다. 글은 한국어와 영어로 냅니다. 글마다 운영자 한마디와 GONOGO가 만든 그림이 들어갑니다.',
    placesH: '글에 나온 장소', placesN: n => `${n}곳`, none: '아직 없습니다.',
    mapBtn: '지도에서 장소 보기', emptyB: '첫 글을 준비하고 있습니다.', emptyS: '장소마다 지난 5년 기록과 이번 주 판정으로 답하는 글이 이곳에 최신순으로 쌓입니다. 그동안 지도에서 장소 판정을 볼 수 있습니다.',
    emptyF: '이 종류의 글은 아직 없습니다.',
    shortAns: '짧은 답', sample: '예시 글', bestShort: (m, p) => `${m} ${p}%`, noteLine: '직접 다녀온 곳이 아니라 공식 자료와 지난 5년 날씨 기록으로 정리했습니다.',
    readIn: 'Read in English', minRead: n => `읽는 시간 ${n}분`, fixed: '고침',
    inPost: '이 글에서', sources: '출처', photoBy: '사진 ', sep: ' · ',
    week: '이번 주 판정', asOf: d => `${d} 기준`, liveNow: '지금 계산 중', openLive: '장소 판정 화면 보기',
    vnoteSnap: d => `${d}에 GONOGO 예보로 계산한 값입니다. 화면을 열면 지금 예보로 다시 계산합니다.`,
    vnoteLive: '화면을 열 때마다 GONOGO 예보로 다시 계산합니다. 자료: ECMWF open data(CC BY 4.0) 외, GONOGO 계산.',
    vwait: '이번 주 예보 판정을 불러오는 중입니다.', today: '오늘', tomorrow: '내일',
    graphT: '월별 갈 만한 날', graphAlt: (st, bw) => `월별 갈 만한 날 비율 그래프(${st === 'ribbon' ? '달력 띠' : st === 'line' ? '선' : '막대'}): ${bw.best}월 ${bw.bestP}%가 가장 높고 ${bw.worst}월 ${bw.worstP}%가 가장 낮음`, best: '가장 좋음', worst: '가장 어려움', bestM: '가장 좋은 달', worstM: '가장 어려운 달', avg: '1년 평균', months12: '12개월',
    legend: ['70% 이상 좋은 시기', '45% 이상 보통', '그 아래 아쉬운 시기'],
    chartNote: '지난 5년(2021~2025) 날씨 기록으로 계산한 갈 만한 날 비율(예보 아님). 자료: Copernicus ERA5, GONOGO 계산.',
    halfE: '전반', halfL: '후반', mo: m => `${m}월`,
    beforeNote: '거리는 모두 직선 거리입니다. 응급이면 먼저 현지 긴급 번호로 연락하십시오. 시설 위치: © OpenStreetMap 기여자 · 공항은 OurAirports.',
    em: '긴급 번호', er: '가까운 응급실', big: '큰 병원', ap: '가까운 공항', apBig: '대형 국제공항', emb: '가까운 한국 공관', rule: '방문 규정', km: k => `직선 ${k}km`,
    sched: '정기편 공항', yearAvg: (a, m, p) => `1년 평균 ${a}% · 가장 좋은 달 ${m}월 ${p}%`,
    hanmadi: '운영자 한마디', byOp: '— GONOGO 운영자', endB: name => `이번 주 ${name} 판정은 GONOGO에서 볼 수 있습니다.`,
    like: '좋아요', share: '공유', copied: '링크를 복사했습니다.', sub: '새 글 알림', subOn: '알림 받는 중',
    prev: '이전 글', next: '다음 글', related: '관련 글', other: '다른 글',
    foot: ['정보 제공용 추정치입니다. 안전 판단의 단독 근거로 사용하지 마십시오.', '자료: ECMWF (CC BY 4.0) · Copernicus Climate Change Service · OpenStreetMap'],
    back: '뒤로', theme: '화면 모드', lang: '언어: 한국어', menu: '메뉴', about6: '운영 정보',
    tabs: { map: '지도', acts: '활동', together: '소식', blog: '블로그', mine: '찜 목록', settings: '설정' },
    compare: n => `${n}곳 비교`, ban: '금지', limit: '제한', placesUnit: '곳', halfCount: n => `달마다 갈 만한 날이 절반 넘은 곳 수 · ${n}곳`,
  },
  en: {
    blog: 'Blog', name: 'GONOGO Blog', tagline: 'When to go and whether you can, answered from records', taglineShort: 'Answers from records',
    intro: 'We answer when to go and whether you can go, with evidence. We have not visited these places ourselves; posts are built from official sources and five years of weather records.',
    introList: 'We answer when to go and whether you can go, with evidence. Numbers come from five years of weather records and official sources.',
    views: [['guide', 'Guide', 'image'], ['list', 'List', 'list-bullets']], viewAria: 'View',
    together: ['Board', 'Blog', 'Places waiting for photos'], togetherAria: 'Build together',
    types: { all: 'All', GO: 'GO', NOGO: 'NO-GO', when: 'When to go', safety: 'Safety & rules' }, typesAria: 'Post types',
    recent: 'Latest posts', newest: 'Newest first', read: 'Read the post', photo: 'Photo', ourGraph: 'Our chart',
    note: 'We only use photos from Unsplash, Pexels, U.S. government public domain and CC BY.',
    aboutH: 'About this blog', about: 'We have not been to these places. Posts are built from official sources and five years of weather records, in Korean and English. Every post carries a note from the operator and a chart made by GONOGO.',
    placesH: 'Places in these posts', placesN: n => `${n}`, none: 'None yet.',
    mapBtn: 'See places on the map', emptyB: 'The first post is on its way.', emptyS: 'Posts that answer with five years of records and this week’s verdict will appear here, newest first. Meanwhile you can check place verdicts on the map.',
    emptyF: 'No posts of this type yet.',
    shortAns: 'Short answer', sample: 'Sample post', bestShort: (m, p) => `${m} ${p}%`, noteLine: 'We have not been there ourselves. This guide is built from official sources and five years of weather records.',
    readIn: '한국어로 읽기', minRead: n => `${n} min read`, fixed: 'Updated',
    inPost: 'In this post', sources: 'Sources', photoBy: 'Photo: ', sep: ' · ',
    week: 'This week’s verdict', asOf: d => `As of ${d}`, liveNow: 'Live', openLive: 'Open the live verdict',
    vnoteSnap: d => `Calculated from the GONOGO forecast on ${d}. Opening the page recalculates it with the current forecast.`,
    vnoteLive: 'Recalculated from the GONOGO forecast every time the page opens. Data: ECMWF open data (CC BY 4.0) and others, calculated by GONOGO.',
    vwait: 'Loading this week’s forecast verdict.', today: 'Today', tomorrow: 'Tomorrow',
    graphT: 'Good days by month', graphAlt: (st, bw) => `Monthly share of good days (${st === 'ribbon' ? 'calendar strip' : st === 'line' ? 'line chart' : 'bar chart'}): highest in ${MO_EN[bw.best - 1]} at ${bw.bestP}%, lowest in ${MO_EN[bw.worst - 1]} at ${bw.worstP}%`, best: 'Best', worst: 'Hardest', bestM: 'Best', worstM: 'Hardest', avg: 'Average', months12: 'all year',
    legend: ['70%+ good season', '45%+ fair', 'below 45% poor'],
    chartNote: 'Share of good days per month from 2021–2025 weather records (not a forecast). Source: Copernicus ERA5, calculated by GONOGO.',
    halfE: 'early', halfL: 'late', mo: m => MO_EN[m - 1],
    beforeNote: 'Distances are straight-line. In an emergency, call the local number first. Facility locations: © OpenStreetMap contributors · airports from OurAirports.',
    em: 'Emergency', er: 'Nearest emergency care', big: 'Regional hospital', ap: 'Nearest airport', apBig: 'International airport', emb: '', rule: 'Access', km: k => `${k} km`,
    sched: 'scheduled flights', yearAvg: (a, m, p) => `Avg ${a}% · best ${MO_EN[m - 1]} ${p}%`,
    hanmadi: 'Operator’s note', byOp: '— GONOGO operator', endB: name => `Check this week at ${name} on GONOGO`,
    like: 'Like', share: 'Share', copied: 'Link copied.', sub: 'New post alerts', subOn: 'Alerts on',
    prev: 'Previous', next: 'Next', related: 'Related posts', other: 'More posts',
    foot: ['Estimates for information only. Do not use them as the sole basis for safety decisions.', 'Data: ECMWF (CC BY 4.0) · Copernicus Climate Change Service · OpenStreetMap'],
    back: 'Back', theme: 'Theme', lang: 'Language: English', menu: 'Menu', about6: 'About',
    tabs: { map: 'Map', acts: 'Activity', together: 'News', blog: 'Blog', mine: 'Saved', settings: 'Settings' },
    compare: n => `Compares ${n} places`, ban: 'Banned', limit: 'Restricted', placesUnit: '', halfCount: n => `Places with good days on over half the days, by month · ${n} places`,
  },
};
export const TXT = T;

// ---------------- 작은 부품 ----------------
const dateStr = (ms, lang) => {
  if (!ms) return '';
  if (lang === 'en') return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(ms));
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
};
const typeChip = (type, lang, sm) => `<span class="chip${sm ? ' sm' : ''}${type === 'NOGO' ? ' ban' : type === 'safety' ? ' limit' : ''}">${esc(T[lang].types[type] || type)}</span>`;
const actDot = (act, lang) => (act && ACTS[act] ? `<span class="actl"><i class="dot" style="background:var(--c-${act})"></i>${esc(actName(act, lang))}</span>` : '');
const imgUrl = key => (String(key).startsWith('static:') ? `/blog-assets/sample/${String(key).slice(7)}.jpg` : `/blog/img/${key}.jpg`);
/* 12-17 덜어내기(사용자: 'AI 티 나는 그래프·표·카드·알약 덜어내기'): 종류·종목·예시 표시를 알약 대신 글자 한 줄로 */
function kickT(d, lang, seed, stats) {
  const L = T[lang], bw = d.type === 'GO' && stats?.months && stats.unit !== '곳' ? bestWorst(stats.months) : null;
  const parts = [d.type === 'GO' ? '' : L.types[d.type], actName(d.act, lang), bw ? L.bestShort(L.mo(bw.best), bw.bestP) : '', seed ? L.sample : ''].filter(Boolean);
  return parts.length ? `<span class="kt">${esc(parts.join(L.sep))}</span>` : '';
}
const exMark = (lang, on) => (on ? `<span class="mark ex">${lang === 'en' ? 'Sample' : '시안 예시'}</span>` : '');
function runsHtml(runs) {
  return (runs || []).map(r => {
    let h = esc(r.text).replace(/\n/g, '<br>');
    if (r.bold) h = `<b>${h}</b>`;
    if (r.italic) h = `<i>${h}</i>`;
    if (r.underline) h = `<u>${h}</u>`;
    if (r.color) h = `<span class="c-${r.color}">${h}</span>`;
    if (r.link) h = /^https:/.test(r.link) ? `<a href="${esc(r.link)}" target="_blank" rel="noopener nofollow">${h}</a>` : `<a href="${esc(r.link)}">${h}</a>`;
    return h;
  }).join('');
}
const plainRuns = runs => (runs || []).map(r => r.text).join('');
const rich = (r, s) => (Array.isArray(r) && r.length ? runsHtml(r) : esc(s ?? ''));   /* 12-16: 서식 있는 칸(runs)이 있으면 그것, 없으면 글자 */
const cellTxt = x => (Array.isArray(x) ? plainRuns(x) : String(x ?? ''));

/* 월별 막대(7안 시기 부품, 시안 blog.js chart() 그대로) */
function chart(o) {
  const m = o.half || o.months, n = m.length, lang = o.lang, unit = o.unit || '%';
  const vals = m.filter(v => v != null);
  const max = o.max || Math.max(40, Math.ceil(Math.max(...vals, 0) / 10) * 10);
  const bi = m.indexOf(Math.max(...vals)), wi = m.indexOf(Math.min(...vals));
  const bars = m.map((v, i) => {
    const cls = o.neutral ? 'nt' : band(v ?? 0);
    const tag = o.mark && i === bi ? ' best' : o.mark === true && i === wi ? ' worst' : '';
    const lab = o.half ? (lang === 'en' ? `${MO_EN[Math.floor(i / 2)]} ${i % 2 ? 'late' : 'early'}` : `${Math.floor(i / 2) + 1}월 ${i % 2 ? '후반' : '전반'}`) : (lang === 'en' ? MO_EN[i] : `${i + 1}월`);
    return `<i class="b-${cls}${tag}" style="height:${Math.max(3, (v ?? 0) / max * 100)}%" title="${esc(lab)} ${v ?? '-'}${unit}">${o.vals || (o.half && tag === ' best') ? `<em>${v ?? ''}${o.half ? esc(unit) : ''}</em>` : ''}</i>`;
  }).join('');
  const labs = o.half ? Array.from({ length: 12 }, (_, i) => `<span style="grid-column:span 2">${lang === 'en' ? MO_EN[i][0] : i + 1}</span>`).join('')
    : m.map((v, i) => `<span>${lang === 'en' ? MO_EN[i][0] : i + 1}</span>`).join('');
  const pcts = o.half || o.vals ? '' : `<div class="mlab pcts num">${m.map((v, i) => `<span${o.mark && i === bi ? ' class="cur"' : ''}>${v ?? '-'}</span>`).join('')}</div>`;
  return `<div class="mchart${o.half ? ' half' : ''}" style="--mh:${o.h || 72}px;--n:${n}"><div class="months">${bars}</div><div class="mlab num">${labs}</div>${pcts}</div>`;
}
/* 12-17 그래프 섞기 — C 달력 띠: 12칸 진하기(한 색 = 글자색, 다크에서도 테마 변수), 숫자는 최고·최저만. 바탕 판 없음 */
function ribbon(o) {
  const m = o.months, lang = o.lang, unit = o.unit || '%', vals = m.filter(v => v != null);
  const hi = Math.max(...vals), lo = Math.min(...vals), bi = m.indexOf(hi), wi = m.indexOf(lo);
  const a = v => (v == null ? 0.05 : hi === lo ? 0.5 : 0.1 + 0.9 * ((v - lo) / (hi - lo)));
  const cells = m.map((v, i) => `<i style="--a:${a(v).toFixed(2)}" title="${esc(lang === 'en' ? MO_EN[i] : `${i + 1}월`)} ${v ?? '-'}${esc(unit)}"></i>`).join('');
  const labs = m.map((v, i) => `<span${i === bi ? ' class="cur"' : ''}>${lang === 'en' ? MO_EN[i][0] : i + 1}</span>`).join('');
  const nums = o.nums === false ? '' : `<div class="rnum num">${m.map((v, i) => `<span${i === bi ? ' class="cur"' : ''}>${i === bi || i === wi ? `${v}${esc(unit)}` : ''}</span>`).join('')}</div>`;
  return `<div class="rib" style="--rh:${o.h || 28}px">${cells}</div><div class="mlab num">${labs}</div>${nums}`;
}
/* B 선: 그 장소에서 막히는 원인(구름·바람·수온 …) 12달 또는 보름 24칸. low=true 면 낮을수록 좋음(구름). 선은 회색, 가장 좋은 점만 잉크 */
function line(o) {
  const m = o.values, n = m.length, lang = o.lang, unit = o.unit || '%', W = 600, H = 120, P = 10;
  const vals = m.filter(v => v != null), mx = Math.max(...vals), mn = Math.min(...vals), span = mx - mn || 1;
  const x = i => P + (W - 2 * P) * (n === 1 ? 0.5 : i / (n - 1)), y = v => P + (H - 2 * P) * (1 - (v - mn) / span);
  const best = m.indexOf(o.low ? mn : mx), worst = m.indexOf(o.low ? mx : mn);
  let d = '', pen = false;
  m.forEach((v, i) => { if (v == null) { pen = false; return; } d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`; pen = true; });
  const lab = i => (n === 24 ? (lang === 'en' ? `${MO_EN[Math.floor(i / 2)]} ${i % 2 ? 'late' : 'early'}` : `${Math.floor(i / 2) + 1}월 ${i % 2 ? '후반' : '전반'}`) : (lang === 'en' ? MO_EN[i] : `${i + 1}월`));
  const dot = (i, c) => `<circle cx="${x(i).toFixed(1)}" cy="${y(m[i]).toFixed(1)}" r="5" class="${c}"/>`;
  const tag = (i, c) => `<span class="${c}" style="left:${(x(i) / W * 100).toFixed(1)}%;top:${(y(m[i]) / H * 100).toFixed(1)}%">${esc(lab(i))} ${m[i]}${esc(unit)}</span>`;
  const labs = Array.from({ length: 12 }, (_, i) => `<span>${lang === 'en' ? MO_EN[i][0] : i + 1}</span>`).join('');
  return `<div class="bline"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" vector-effect="non-scaling-stroke"/>${dot(worst, 'lo')}${dot(best, 'hi')}</svg>${tag(best, 'hi')}${tag(worst, 'lo')}</div><div class="mlab num">${labs}</div>`;
}
const chartNote = lang => `<p class="cnote">${T[lang].legend.map((t, i) => `<span class="lg"><i class="b-${['ok', 'fair', 'bad'][i]}"></i>${esc(t)}</span>`).join('')}<br>${esc(T[lang].chartNote)}</p>`;
function bestWorst(months) {
  const v = months.filter(x => x != null); if (!v.length) return null;
  const hi = Math.max(...v), lo = Math.min(...v);
  return { best: months.indexOf(hi) + 1, bestP: hi, worst: months.indexOf(lo) + 1, worstP: lo, avg: Math.round(v.reduce((a, b) => a + b, 0) / v.length) };
}

/* 썸네일 오른쪽 위 종류 칩(a4) */
function badge(p, lang, stats) {
  if (p.type === 'GO') {
    const m = stats?.months; const bw = m && bestWorst(m);
    return bw ? `<span class="tb"><b class="v-${band(bw.bestP)}">${esc(T[lang].mo(bw.best))} ${bw.bestP}%</b></span>` : '';
  }
  if (p.type === 'when') return stats?.max ? `<span class="tb">${esc(T[lang].compare(stats.max))}</span>` : '';
  if (p.type === 'NOGO') return `<span class="tb ban">${esc(T[lang].ban)}</span>`;
  return `<span class="tb limit">${esc(T[lang].limit)}</span>`;
}

// ---------------- 틀(머리·아래 탭·바닥) ----------------
function navLinks(lang) {
  const t = T[lang].tabs, pre = lang === 'en' ? '/en/' : '/';
  // 12-20 아래 탭 4개(사이트와 같게): 블로그는 '소식' 안이라 '소식'에 불이 들어옴. 설정은 사이트 위쪽 톱니
  const L = [['map', 'map-trifold', `${pre}#/map`], ['acts', 'squares-four', `${pre}#/activities`], ['together', 'newspaper', `${pre}#/together`], ['mine', 'star', `${pre}#/mine`]];
  return L.map(([k, i, h]) => `<a href="${h}"${k === 'together' ? ' class="on" aria-current="page"' : ''}>${ico(i)}<span>${esc(t[k])}</span></a>`).join('');
}
const LOGO_SVG = '<svg viewBox="0 0 96 48" aria-hidden="true"><circle cx="24" cy="24" r="17" fill="var(--logo-go)"/><circle cx="70" cy="24" r="13.5" fill="none" stroke="var(--logo-no)" stroke-width="5"/></svg>';
const logo = lang => `<a class="gn-logo" href="${lang === 'en' ? '/en/' : '/'}#/map" aria-label="GONOGO">${LOGO_SVG}<b class="wm">G<i class="d"></i>N<i class="r"></i>G<i class="d"></i></b></a>`;
function titleBlock(lang, title, phone) {
  const back = title.back ? `<a class="sq" href="${esc(title.back)}" aria-label="${esc(T[lang].back)}">${ico('arrow-left')}</a>` : '';
  const sub = phone ? title.subPhone ?? title.sub : title.sub;
  return `<div class="gn-title">${back}${phone ? logo(lang) : ''}<div class="tt"><b>${esc(title.text)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div></div>`;
}
function frame(lang, title, alt) {
  const L = T[lang], other = lang === 'en' ? 'ko' : 'en';
  const langBtn = cls => `<a class="${cls}" href="${esc(alt || pathOf(other))}" hreflang="${other}" aria-label="${esc(L.lang)}" title="${other === 'en' ? 'English' : '한국어'}">${lang.toUpperCase()}</a>`;
  const themeBtn = cls => `<button type="button" class="${cls}" data-theme-btn aria-label="${esc(L.theme)}">${ico('circle-half')}</button>`;
  return `<header class="gn-bar only-pc">${logo(lang)}<div class="gn-mid"><span class="vline"></span>${titleBlock(lang, title, false)}</div>` +
    `<div class="gn-right">${langBtn('sq txt')}${themeBtn('sq')}<nav class="gn-nav" aria-label="${esc(L.menu)}">${navLinks(lang)}<a class="tab-about" href="${lang === 'en' ? '/en/' : '/'}#/about">${esc(L.about6)}</a></nav></div></header>` +
    `<header class="gn-ptop solid only-phone">${titleBlock(lang, title, true)}<div class="sqg" role="group">${langBtn('txt')}${themeBtn('')}</div></header>` +
    `<nav class="gn-tab only-phone" aria-label="${esc(L.menu)}">${navLinks(lang)}</nav>`;
}
const foot = lang => `<footer class="foot bfoot">${T[lang].foot.map(x => `<p>${esc(x)}</p>`).join('')}</footer>`;

/* 문서 껍데기: 머리(메타·글꼴·테마·기기), 몸통, 끝 스크립트 */
function page({ lang, title, desc, canonical, alts, og, ld, body, robots, cls, data }) {
  const hl = alts ? Object.entries(alts).map(([l, u]) => `<link rel="alternate" hreflang="${l}" href="${esc(u)}">`).join('') : '';
  return `<!doctype html>
<html lang="${lang}" data-device="pc">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=430, viewport-fit=cover">
<script>(function(){var w=Math.min(screen.width,screen.height);if(w>=440)document.querySelector('meta[name=viewport]').setAttribute('content','width=device-width, initial-scale=1, viewport-fit=cover');})();</script>
<script>(function(){var d=document.documentElement;function dev(){d.setAttribute('data-device',innerWidth>=900?'pc':'phone');}dev();addEventListener('resize',dev);var t=null;try{t=JSON.parse(localStorage.getItem('ac:theme'));}catch(e){}d.setAttribute('data-theme',t==='light'||t==='dark'?t:(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));${cls === 'home' ? "try{if(!/[?&]view=/.test(location.search)&&localStorage.getItem('gb:view')==='list'){var u=new URL(location.href);u.searchParams.set('view','list');location.replace(u.toString());}}catch(e){}" : ''}})();</script>
<meta name="color-scheme" content="light dark">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${robots ? `<meta name="robots" content="${robots}">` : ''}
${canonical ? `<link rel="canonical" href="${esc(canonical)}">` : ''}${hl}
<meta property="og:type" content="${og?.type || 'website'}">
<meta property="og:site_name" content="GONOGO">
<meta property="og:title" content="${esc(og?.title || title)}">
<meta property="og:description" content="${esc(desc)}">
${canonical ? `<meta property="og:url" content="${esc(canonical)}">` : ''}
${og?.image ? `<meta property="og:image" content="${esc(og.image)}"><meta name="twitter:image" content="${esc(og.image)}">` : ''}
<meta property="og:locale" content="${lang === 'en' ? 'en_US' : 'ko_KR'}">
<meta name="twitter:card" content="${og?.image ? 'summary_large_image' : 'summary'}">
<link rel="icon" href="/img/brand/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/img/brand/icon-180.png">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="/vendor/phosphor/style.css">
${['frame', 'page', 'blog', 'a2', 'a3', 'a4', 'site'].map(f => `<link rel="stylesheet" href="/blog-assets/${f}.css?v=${BLOG_V}">`).join('\n')}
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body class="blog-page tabs6"${data ? Object.entries(data).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('') : ''}>
${body}
<div class="toast-zone" aria-live="polite"></div>
<script type="module" src="/blog-assets/blog.js?v=${BLOG_V}"></script>
</body>
</html>`;
}

// ---------------- 장소 자료 → 카드 ----------------
async function placeInfo(ctx, id) {
  const S = await spots(ctx.env, ctx.origin), s = S.get(id); if (!s) return null;
  let name = s.name, reg = [s.area, s.region].filter(Boolean).join(' · ');
  if (ctx.lang === 'en') { const d = await dictEn(ctx.env, ctx.origin); name = d[s.name] || s.aliases?.find(a => /^[\x20-\x7e]+$/.test(a)) || s.name; reg = [s.area, s.region].filter(Boolean).map(x => d[x] || x).join(', '); }
  return { id, name, reg, lat: s.lat, lon: s.lon, acts: s.acts || [], spot: s };
}
const kmBetween = (a, b) => { const R = 6371, r = x => x * Math.PI / 180, dl = r(b.lat - a.lat), dn = r(b.lon - a.lon); const h = Math.sin(dl / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const placeHref = (lang, id) => (lang === 'en' ? `/en/p/${id}/` : `/p/${id}/`);
const HAS = new Map();
async function hasAsset(ctx, path) {
  if (HAS.has(path)) return HAS.get(path);
  let ok = false; try { const r = await ctx.env.ASSETS.fetch(new Request(new URL(path, ctx.origin), { method: 'HEAD' })); ok = r.ok && !/text\/html/.test(r.headers.get('content-type') || ''); } catch { /* */ }
  HAS.set(path, ok); return ok;
}
async function relatedCards(ctx, ids, main) {
  const lang = ctx.lang, L = T[lang], items = [];
  for (const id of ids.slice(0, 8)) {
    const p = await placeInfo(ctx, id); if (!p) continue;
    const act = ctx.doc.act && p.acts.includes(ctx.doc.act) ? ctx.doc.act : p.acts[0];
    const c = await climOf(ctx.env, ctx.origin, id, act), bw = c && bestWorst(c.months);
    const km = main && main.id !== id ? Math.round(kmBetween(main, p)) : null;
    const img = (await hasAsset(ctx, `/img/places/${id}-r1.jpg`)) ? `/img/places/${id}-r1.jpg` : (await hasAsset(ctx, `/img/places/${id}-1.jpg`)) ? `/img/places/${id}-1.jpg` : null;
    const th = img ? `<img src="${img}" alt="" loading="lazy">` : `<span class="noimg">${ico(ACTS[act]?.[2] || 'map-pin')}</span>`;
    items.push(`<li><a href="${placeHref(lang, id)}">${th}<span class="tx"><b>${esc(p.name)}</b><small>${esc(p.reg)}${km ? ` · ${km}km` : ''}</small>${bw ? `<small class="num">${esc(L.yearAvg(bw.avg, bw.best, bw.bestP))}</small>` : ''}</span></a></li>`);
  }
  return items.length ? `<ul class="rel">${items.join('')}</ul>` : '';
}
async function checklist(ctx, b) {
  const lang = ctx.lang, L = T[lang], rows = [];
  const p = await placeInfo(ctx, b.place); if (!p) return '';
  const d = await safetyOf(ctx.env, ctx.origin, b.place) || {};
  const tr = lang === 'en' ? await dictEn(ctx.env, ctx.origin) : null, t = s => (tr && s ? tr[s] || s : s || '');
  const kmT = k => L.km(k < 10 ? (+k).toFixed(1) : Math.round(k));
  const em = (d.em || [])[0];
  if (em) rows.push({ ic: 'phone', k: L.em, v: em.n, s: [t(d.country), t(em.note)].filter(Boolean).join(L.sep) });
  const er = (d.f || []).find(x => (x.r || []).includes('er')), big = (d.f || []).find(x => (x.r || []).includes('big') && x !== er);
  if (er) rows.push({ ic: 'first-aid', red: true, k: L.er, v: kmT(er.km), s: [er.e || er.n, er.addr].filter(Boolean).join(L.sep) });
  if (big) rows.push({ ic: 'hospital', k: L.big, v: kmT(big.km), s: [big.e || big.n, t(big.big)].filter(x => x && x !== '1').join(L.sep) });
  const aps = d.ap || [], ap0 = aps[0], apB = aps.find(x => x.big && x !== ap0);
  if (ap0) rows.push({ ic: 'airplane-tilt', k: ap0.big ? L.apBig : L.ap, v: kmT(ap0.km), s: `${ap0.n}${ap0.iata ? `(${ap0.iata})` : ''}${ap0.big ? '' : L.sep + L.sched}` });
  if (apB) rows.push({ ic: 'airplane-tilt', k: L.apBig, v: kmT(apB.km), s: `${apB.n}${apB.iata ? `(${apB.iata})` : ''}` });
  if (lang === 'ko') {
    const E = await embassies(ctx.env, ctx.origin);
    if (E?.e?.length) { let best = null; for (const e of E.e) { const k = kmBetween(p, { lat: e[0], lon: e[1] }); if (!best || k < best.k) best = { k, e }; } if (best) rows.push({ ic: 'identification-card', k: L.emb, v: kmT(best.k), s: `${best.e[2]}${best.e[4] ? L.sep + best.e[4] : ''} · 영사콜센터 +82-2-3210-0404` }); }
  }
  const rule = (p.spot.rules || [])[0];
  if (rule) rows.push({ ic: 'seal-check', k: L.rule, v: '', s: t(rule.text) });
  for (const x of b.extra || []) rows.push({ ic: x.icon || 'info', k: x.label, v: x.value, s: x.desc });
  if (!rows.length) return '';
  return `<ul class="plain-rows">${rows.map(r => `<li><b>${esc(r.k)}</b><em class="num">${esc(r.v)}</em>${r.s ? `<small>${esc(r.s)}</small>` : ''}</li>`).join('')}</ul><p class="cnote">${esc(L.beforeNote)}</p>`;
}

/* 이번 주 판정 카드: 서버는 날짜 박은 값(blog_snaps)으로 먼저 그리고, /blog-assets/blog.js 가 실시간 값으로 바꾼다 */
export function verdictCard(lang, { place, act, name, snap, liveHref, spot, standalone, ndays = 5 }) {
  const L = T[lang], at = snap ? dateStr(snap.at, lang) : '';
  const days = snap?.data?.days?.length ? snap.data.days.slice(0, ndays) : null;
  const li = (days || Array.from({ length: ndays }, () => null)).map((d, i) => d
    ? `<li${i === 0 ? ' class="now"' : ''}><small>${esc(lang === 'en' ? d.dlabEn || d.labEn || d.lab : d.dlab || d.lab)}</small><b class="v-${esc(d.v)}">${esc(VW[lang][d.v] || '')}</b><span class="num">${d.hi ?? '-'}° ${d.lo ?? '-'}°</span></li>`
    : `<li${i === 0 ? ' class="now"' : ''}><small>&nbsp;</small><b class="v-na">—</b><span class="num">&nbsp;</span></li>`).join('');
  const why = snap?.data ? (lang === 'en' ? snap.data.whyEn : snap.data.why) : '';
  const placeJson = spot ? JSON.stringify({ id: spot.id, name: spot.name, region: spot.region, area: spot.area, lat: spot.lat, lon: spot.lon, sea: !!spot.sea, acts: spot.acts, kind: spot.kind, radius_km: spot.radius_km, tier: spot.tier, rules: spot.rules, nogo: spot.nogo }) : '';
  return `<section class="pan vcard" aria-label="${esc(L.week)}" data-live-place="${esc(place)}" data-live-act="${esc(act)}" data-lang="${lang}" data-ndays="${ndays}" style="--nd:${ndays}"${placeJson ? ` data-spot="${esc(placeJson)}"` : ''}>` +
    `<div class="vh"><b>${esc(L.week)}</b><small class="vat" data-v-at>${esc(at ? L.asOf(at) : L.liveNow)}</small></div>` +
    `<p class="vp">${esc(name)} · ${esc(actName(act, lang))}</p><ol class="vdays" data-v-days>${li}</ol>` +
    `<p class="vwhy" data-v-why>${why ? esc(why) : esc(L.vwait)}</p>` +
    `<a href="${esc(liveHref)}" class="btn-ink vgo"${standalone ? ' target="_blank" rel="noopener"' : ''}>${esc(L.openLive)}${ico('arrow-right')}</a>` +
    `<p class="vnote" data-v-note>${esc(at ? L.vnoteSnap(at) : L.vnoteLive)}</p></section>`;
}
async function snapOf(ctx, place, act) {
  try { const r = await ctx.env.DB.prepare('SELECT at, data FROM blog_snaps WHERE place=? AND act=?').bind(place, act).first(); return r ? { at: r.at, data: JSON.parse(r.data) } : null; } catch { return null; }
}
async function widgetHtml(ctx, b) {
  const p = await placeInfo(ctx, b.place); if (!p) return '';
  return verdictCard(ctx.lang, { place: b.place, act: b.act, name: p.name, snap: await snapOf(ctx, b.place, b.act), liveHref: placeHref(ctx.lang, b.place), spot: p.spot });
}
async function graphHtml(ctx, b) {
  const L = T[ctx.lang], lang = ctx.lang;
  const c = b.values ? null : await climOf(ctx.env, ctx.origin, b.place, b.act);
  if (!b.values && !c) return '';
  const months = b.values ? (b.values.length === 24 ? monthsOf(b.values) : b.values) : c.months, bw = bestWorst(months);
  const st = b.style || 'bars', alt = b.alt || (bw ? L.graphAlt(st, bw) : '');
  const cap = b.note || (b.values ? '' : T[lang].chartNote);
  const head = b.title ? `<b class="gt">${esc(b.title)}</b>` : '';
  let body;
  if (st === 'ribbon') body = ribbon({ months, lang, unit: b.unit });
  else if (st === 'line') body = line({ values: b.values || (b.half ? c.half : c.months), lang, unit: b.unit, low: b.low });
  else body = chart(b.half ? { half: b.values || c.half, lang, h: 96, mark: 'best', neutral: true, unit: b.unit } : { months, lang, h: 88, mark: 'best', neutral: true, unit: b.unit });
  return `<figure class="fig plainfig g-${st}" role="img" aria-label="${esc(alt)}">${head}${body}${cap ? `<figcaption class="cnote">${esc(cap)}</figcaption>` : ''}</figure>`;
}
function imageHtml(b, lang) {
  const L = T[lang];
  const one = (m, cls) => m.key ? `<figure class="pic ${cls}"><img src="${imgUrl(m.key)}" alt="${esc(m.alt)}"${m.w && m.h ? ` width="${m.w}" height="${m.h}"` : ''} loading="lazy"${m.focus ? ` style="object-position:${esc(m.focus)}"` : ''}><figcaption>${esc(m.alt)}${L.sep}${/^AI\b/.test(m.credit) ? '' : esc(L.photoBy)}${esc(m.credit)}</figcaption></figure>` : '';   /* 12-17: AI 그림은 'AI …'로 시작하는 출처 그대로(사진 아님 표시) */
  if (b.size === 'pair') return `<div class="pic-pair">${b.images.map(m => one(m, '')).join('')}${b.caption ? `<p class="cnote">${esc(b.caption)}</p>` : ''}</div>`;
  return b.images.slice(0, 1).map(m => one(m, b.size === 'wide' ? 'wide' : '')).join('') + (b.caption ? `<p class="cnote">${esc(b.caption)}</p>` : '');
}
function tableHtml(b) {
  let rowMax = null;
  const pct = s => { const m = String(s).match(/^(\d+(?:\.\d+)?)\s*%?$/); return m ? +m[1] : null; };
  const cell = (x, ci) => {
    const s = cellTxt(x), h = rich(x, s);
    if (ci > 0 && b.style === 'band' && pct(s) != null && pct(s) === rowMax) return `<td><b>${h}</b></td>`;   /* 12-17: 색·미니 막대 없앰 */
    return `<td>${h}</td>`;
  };
  return `<div class="tbl"><table class="dt num${b.style === 'band' ? ' yr' : ''}${b.style === 'bars' ? ' fl' : ''}">${b.caption ? `<caption>${esc(b.caption)}</caption>` : ''}` +
    (b.header?.length ? `<thead><tr>${b.header.map(h => `<th>${rich(h, cellTxt(h))}</th>`).join('')}</tr></thead>` : '') +
    `<tbody>${b.rows.map(r => { rowMax = Math.max(...r.slice(1).map(x => pct(cellTxt(x)) ?? -1)); return `<tr>${r.map(cell).join('')}</tr>`; }).join('')}</tbody></table>${b.note ? `<p class="cnote">${esc(b.note)}</p>` : ''}</div>`;
}

/* 블록 → HTML. 첫 판정 카드(와 바로 앞 소제목)는 폰에서만 글 안에, PC 는 오른쪽 칸으로 */
async function blocksHtml(ctx, P) {
  const out = [], toc = [], L = T[ctx.lang];
  // 12-22 Fable 검수: '운영자 한마디 자리' 같은 빈칸 문구가 공개돼 있던 것 → 그 칸과 바로 위 '한마디' 제목을 숨김
  const HOLD = /^(운영자 한마디 자리|Operator[’']s note goes here)$/;
  const isHold = b => b?.type === 'note' && HOLD.test(plainRuns(b.runs || []).trim());
  P = { ...P, blocks: (P.blocks || []).filter((b, i, a) => !isHold(b) && !(b.type === 'heading' && isHold(a[i + 1]))) };
  let hn = 0, railCard = '', firstW = P.blocks.findIndex(b => b.type === 'widget');
  for (let i = 0; i < P.blocks.length; i++) {
    const b = P.blocks[i];
    if (b.type === 'heading') {
      const id = b.id || `s-${++hn}`;
      const h = b.level === 3 ? `<h3 id="${esc(id)}">${esc(b.text)}</h3>` : `<h2 id="${esc(id)}">${esc(b.text)}</h2>`;
      if (i + 1 === firstW) { out.push(`<div class="only-phone">${h}`); continue; }
      if (b.level !== 3) toc.push([id, b.text]);
      out.push(h); continue;
    }
    let h = '';
    if (b.type === 'paragraph') h = b.runs.length ? `<p>${runsHtml(b.runs)}</p>` : '';
    else if (b.type === 'quote') h = `<blockquote><p>${runsHtml(b.runs)}</p>${b.cite ? `<cite>${esc(b.cite)}</cite>` : ''}</blockquote>`;
    else if (b.type === 'list') h = `<${b.style === 'number' ? 'ol' : 'ul'} class="blist">${b.items.map(r => `<li>${runsHtml(r)}</li>`).join('')}</${b.style === 'number' ? 'ol' : 'ul'}>`;
    else if (b.type === 'divider') h = '<hr class="bdiv">';
    else if (b.type === 'table') h = tableHtml(b);
    else if (b.type === 'image') h = imageHtml(b, ctx.lang);
    else if (b.type === 'graph') h = await graphHtml(ctx, b);
    else if (b.type === 'widget') {
      h = await widgetHtml(ctx, b);
      if (i === firstW) { railCard = h; const prevH = P.blocks[i - 1]?.type === 'heading'; out.push(prevH ? `${h}</div>` : `<div class="only-phone">${h}</div>`); continue; }
    }
    else if (b.type === 'checklist') h = await checklist(ctx, b);
    else if (b.type === 'places') h = await relatedCards(ctx, b.ids?.length ? b.ids : ctx.doc.places, await placeInfo(ctx, ctx.doc.places[0]));
    else if (b.type === 'note') h = plainRuns(b.runs).trim() ? `<div class="said-p" aria-label="${esc(L.hanmadi)}"><p>${runsHtml(b.runs)}</p><p class="by">${esc(L.byOp)}</p></div>` : '';   /* 12-17: 상자·아이콘 없이 문단 + 이름 */
    out.push(h);
  }
  return { html: out.join(''), toc, railCard };
}

// ---------------- 목록 첫 화면 ----------------
async function statsFor(ctx, doc) {
  if (doc.stats?.months?.some(v => v != null)) return doc.stats;
  if (doc.places?.[0]) { const c = await climOf(ctx.env, ctx.origin, doc.places[0], doc.act); if (c) return { months: c.months, unit: '%', max: null }; }
  return null;
}
function thumb(ctx, it, big) {
  const d = it.doc, L = T[ctx.lang];
  if (d.cover?.key) return `<img src="${imgUrl(d.cover.key)}" alt="${esc(d.cover.alt?.[ctx.lang] || '')}" loading="lazy"${d.cover.focus ? ` style="object-position:${esc(d.cover.focus)}"` : ''}>`;
  const s = it.stats; if (!s?.months) return '';
  const pc = big !== false;
  return `<span class="chart-th rib-th">${ribbon({ months: s.months, lang: ctx.lang, h: pc ? 64 : 88, unit: s.unit })}${s.unit === '곳' && s.max ? `<small>${esc(L.halfCount(s.max))}</small>` : ''}</span>`;
}
const credit = (d, lang) => (d.cover?.key ? `${T[lang].photoBy}${d.cover.credit}` : '');
function card(ctx, it) {
  const d = it.doc, P = d[ctx.lang], L = T[ctx.lang];
  return `<li><a href="${pathOf(ctx.lang, it.slug)}" class="g-card"><span class="im has-tb">${thumb(ctx, it)}</span>` +
    `${kickT(d, ctx.lang, it.seed, it.stats)}<b>${esc(P.title)}</b><small>${esc(sumOf(P))}</small>` +
    (d.cover?.key ? `<small class="cr">${esc(credit(d, ctx.lang))}</small>` : '') + '</a></li>';
}
function row(ctx, it, i) {
  const d = it.doc, P = d[ctx.lang], L = T[ctx.lang];
  const th = d.cover?.key ? `<img src="${imgUrl(d.cover.key)}" alt="${esc(d.cover.alt?.[ctx.lang] || '')}" loading="lazy">` : it.stats?.months ? `<span class="cth rib-th">${ribbon({ months: it.stats.months, lang: ctx.lang, h: 40, unit: it.stats.unit, nums: false })}</span>` : '';
  return `<li><a href="${pathOf(ctx.lang, it.slug)}" class="mrow-a">` +
    `<span class="tx">${kickT(d, ctx.lang, it.seed, it.stats)}<b>${esc(P.title)}</b><small>${esc(sumOf(P))}</small>` +
    `<small class="pl">${esc(it.placeLabel)}${d.cover?.key ? ` · ${esc(credit(d, ctx.lang))}` : it.stats?.months ? ` · ${esc(L.ourGraph)}` : ''}</small></span>` +
    `<span class="th has-tb">${th}</span></a></li>`;
}
const emptyBox = (lang, filtered) => `<div class="emp">${ico('article')}<b>${esc(filtered ? T[lang].emptyF : T[lang].emptyB)}</b>${filtered ? '' : `<small>${esc(T[lang].emptyS)}</small>`}<a href="${lang === 'en' ? '/en/' : '/'}#/map" class="btn">${ico('map-trifold')}${esc(T[lang].mapBtn)}</a></div>`;

async function enrich(ctx, list) {
  for (const it of list) {
    it.stats = await statsFor(ctx, it.doc);
    const P = it.doc[ctx.lang];
    it.placeLabel = P.place_label || (it.doc.places[0] ? (await placeInfo(ctx, it.doc.places[0]))?.name || '' : '');
  }
  return list;
}
const subBtn = (lang, cls) => `<button type="button" class="btn ${cls || ''}" data-blog-sub hidden>${ico('bell')}<span>${esc(T[lang].sub)}</span></button>`;

export async function renderHome(ctx, { view, filter }) {
  const lang = ctx.lang, L = T[lang];
  let pub = []; try { pub = await published(ctx.env, lang); } catch { /* DB 설정 전이면 글 0편으로 */ }
  const all = await enrich(ctx, pub);
  const f = TYPES.includes(filter) ? filter : 'all';
  const list = all.filter(it => f === 'all' || it.doc.type === f);
  const count = k => all.filter(it => k === 'all' || it.doc.type === k).length;
  const q = o => { const p = new URLSearchParams(); if (o.view && o.view !== 'guide') p.set('view', o.view); if (o.f && o.f !== 'all') p.set('f', o.f); const s = p.toString(); return pathOf(lang) + (s ? `?${s}` : ''); };
  const sw = `<div class="a4-sw"><div class="seg" role="radiogroup" aria-label="${esc(L.viewAria)}">${L.views.map(([k, t, i]) => `<a href="${q({ view: k, f })}" role="radio" data-v="${k}" class="${view === k ? 'on' : ''}" aria-checked="${view === k}">${ico(i)}<span>${esc(t)}</span></a>`).join('')}</div>${subBtn(lang, 'sw-sub')}</div>`;
  const keys = ['all', ...TYPES];
  let h = '';
  if (view === 'list') {
    h += `<header class="mast"><div><h1>${esc(L.name)}</h1><p>${esc(L.introList)}</p></div><a href="${lang === 'en' ? '/en/' : '/'}#/map" class="btn">${ico('map-trifold')}${esc(L.mapBtn)}</a></header>`;
    h += `<nav class="tabs-u m-tabs" aria-label="${esc(L.typesAria)}">${keys.map(k => `<a href="${q({ view, f: k })}" class="${f === k ? 'on' : ''}"${f === k ? ' aria-current="page"' : ''}>${esc(L.types[k])} <span class="num">${count(k)}</span></a>`).join('')}</nav>`;
    let main;
    if (!list.length) main = `<section class="pan">${emptyBox(lang, all.length > 0)}</section>`;
    else {
      const lead = list[0], rest = list.slice(1), d = lead.doc, P = d[lang];
      const lth = d.cover?.key ? `<img src="${imgUrl(d.cover.key)}" alt="${esc(d.cover.alt?.[lang] || '')}"${d.cover.focus ? ` style="object-position:${esc(d.cover.focus)}"` : ''}>` : lead.stats?.months ? `<span class="cth big">${chart({ months: lead.stats.months, lang, h: 160, neutral: true, mark: 'best', unit: lead.stats.unit, max: lead.stats.max || undefined, vals: true })}</span>` : '';
      main = `<a href="${pathOf(lang, lead.slug)}" class="m-lead"><span class="im has-tb">${lth}</span>` +
        `<span class="tx">${kickT(d, lang, lead.seed, lead.stats)}<b class="ttl">${esc(P.title)}</b><span class="sm">${esc(sumOf(P))}</span>` +
        `<small class="pl">${esc(lead.placeLabel)}${d.cover?.key ? ` · ${esc(credit(d, lang))}` : ''}</small></span></a>` +
        (rest.length ? `<ol class="m-list">${rest.map((it, i) => row(ctx, it, i + 1)).join('')}</ol>` : '');
    }
    const placeIds = [...new Set(all.flatMap(it => it.doc.places))];
    const pl = [];
    for (const id of placeIds.slice(0, 30)) { const p = await placeInfo(ctx, id); if (p) pl.push(`<li><a class="r" href="${placeHref(lang, id)}"><span><b>${esc(p.name)}</b><small>${esc(p.acts.map(a => actName(a, lang)).filter(Boolean).slice(0, 2).join(' · '))}</small></span><span class="end">${ico('caret-right')}</span></a></li>`); }
    const side = `<aside class="m-side"><section class="pan"><div class="sh"><b>${esc(L.aboutH)}</b></div><p>${esc(L.about)}</p></section>` +
      `<section class="pan"><div class="sh"><b>${esc(L.placesH)}</b><small>${esc(L.placesN(pl.length))}</small></div><ul class="rows">${pl.length ? pl.join('') : `<li><span class="r"><small>${esc(L.none)}</small></span></li>`}</ul></section></aside>`;
    h += `<div class="m-body"><div class="m-main">${main}</div>${side}</div>`;
    h = `<div class="a3 home a4v">${sw}${h}${foot(lang)}</div>`;
  } else {
    if (SHOW_TOGETHER_TABS) {
      const pre = lang === 'en' ? '/en/' : '/';
      h += `<nav class="tabs-u a2-tabs" aria-label="${esc(L.togetherAria)}"><a href="${pre}#/together">${esc(L.together[0])}</a><a href="${pathOf(lang)}" class="on" aria-current="page">${esc(L.together[1])}</a><a href="${pre}#/together/photos">${esc(L.together[2])}</a></nav>`;
    }
    if (!all.length) {
      h += `<section class="g-intro"><h1 class="ttl">${esc(L.name)}</h1><p>${esc(L.intro)}</p></section><section class="pan">${emptyBox(lang)}</section>`;
    } else {
      h += `<h1 class="sr-only">${esc(L.name)}</h1>`;
      const lead = all[0], d = lead.doc, P = d[lang];
      if (f === 'all') {
        const fig = d.cover?.key ? `<figure class="pic has-tb"><img src="${imgUrl(d.cover.key)}" alt="${esc(d.cover.alt?.[lang] || '')}"${d.cover.focus ? ` style="object-position:${esc(d.cover.focus)}"` : ''}><figcaption>${esc(d.cover.alt?.[lang] || '')}${L.sep}${esc(credit(d, lang))}</figcaption></figure>`
          : `<figure class="pic has-tb"><span class="chart-th hero-chart">${lead.stats?.months ? chart({ months: lead.stats.months, lang, h: 200, neutral: true, mark: 'best', unit: lead.stats.unit, max: lead.stats.max || undefined, vals: true }) : ''}</span></figure>`;
        h += `<a href="${pathOf(lang, lead.slug)}" class="g-hero">${fig}<span class="hx">${kickT(d, lang, lead.seed, lead.stats)}<b class="ttl">${esc(P.title)}</b><span class="lead">${esc(sumOf(P))}</span><span class="go">${esc(L.read)} ${ico('arrow-right')}</span></span></a>`;
      }
      h += `<div class="head"><h2>${esc(L.recent)}</h2><small>${esc(L.newest)}</small><div class="right g-flt">${keys.map(k => `<a href="${q({ view, f: k })}" class="act${f === k ? ' on' : ''}" aria-pressed="${f === k}">${esc(L.types[k])} <span class="n">${count(k)}</span></a>`).join('')}</div></div>`;
      const rest = list.filter(it => f !== 'all' || it !== lead);
      h += rest.length ? `<ul class="g-grid">${rest.map(it => card(ctx, it)).join('')}</ul>` : f !== 'all' ? `<section class="pan">${emptyBox(lang, true)}</section>` : '';
      h += `<p class="t-small g-note">${esc(L.note)}</p>`;
    }
    h = `<div class="a2 home a4v">${sw}${h}${foot(lang)}</div>`;
  }
  const title = { text: L.blog, sub: L.tagline, subPhone: L.taglineShort };
  const other = lang === 'en' ? 'ko' : 'en';
  return page({
    lang, cls: 'home', title: `${L.name} · ${L.tagline}`, desc: L.intro, canonical: urlOf(lang), alts: { ko: urlOf('ko'), en: urlOf('en'), 'x-default': urlOf('en') },
    ld: { '@context': 'https://schema.org', '@type': 'Blog', name: L.name, description: L.intro, url: urlOf(lang), inLanguage: lang, publisher: { '@type': 'Organization', name: 'GONOGO', url: BASE[lang] } },
    robots: f !== 'all' || view === 'list' ? 'noindex, follow' : null,
    body: frame(lang, title, pathOf(other)) + `<main id="pg">${h}</main>`, data: { lang, view },
  });
}

// ---------------- 글 ----------------
function readMin(P, lang) {
  const text = [P.lead, ...P.blocks.map(b => (b.runs ? plainRuns(b.runs) : b.items ? b.items.map(plainRuns).join(' ') : b.text || ''))].join(' ');
  return Math.max(1, Math.round(lang === 'en' ? text.split(/\s+/).length / 200 : text.replace(/\s/g, '').length / 500));
}
export async function renderPost(ctx, it, { preview = false, snap = false, siblings = [] } = {}) {
  const lang = ctx.lang, L = T[lang], d = it.doc, P = d[lang];
  ctx.doc = d;
  const st = await statsFor(ctx, d), bw = st?.months && st.unit !== '곳' ? bestWorst(st.months) : null;
  const box = P.lead_off || !P.lead ? '' : `<p class="lede">${rich(P.lead_runs, P.lead)}</p>`;   /* 12-17: 상자·'짧은 답' 딱지·숫자 3칸 없앰(숫자는 문장과 그래프에 있음). facts 값은 저장만 */
  const cov = d.cover?.key ? `<figure class="pic g-mid"><img src="${imgUrl(d.cover.key)}" alt="${esc(d.cover.alt?.[lang] || '')}"${d.cover.w && d.cover.h ? ` width="${d.cover.w}" height="${d.cover.h}"` : ''} fetchpriority="high"${d.cover.focus ? ` style="object-position:${esc(d.cover.focus)}"` : ''}><figcaption>${esc(d.cover.alt?.[lang] || '')}${L.sep}${esc(L.photoBy)}${esc(d.cover.credit)}</figcaption></figure>` : '';
  /* 12-17 그래프 섞기: 첫 블록이 C 달력 띠면 첫 답(lede) 바로 밑, 대표 사진 위에 */
  const rib0 = P.blocks[0]?.type === 'graph' && P.blocks[0].style === 'ribbon' ? await graphHtml(ctx, P.blocks[0]) : '';
  const B = await blocksHtml(ctx, rib0 ? { ...P, blocks: P.blocks.slice(1) } : P);
  const date = dateStr(it.first, lang), mod = it.mod && it.first && it.mod - it.first > 864e5 ? dateStr(it.mod, lang) : '';
  const langsw = it.other ? `<a class="langsw" href="${pathOf(lang === 'en' ? 'ko' : 'en', d.slug)}" hreflang="${lang === 'en' ? 'ko' : 'en'}">${ico('translate')}${esc(L.readIn)}</a>` : '';
  const kt = [d.type === 'GO' ? '' : L.types[d.type], actName(d.act, lang), it.seed ? L.sample : ''].filter(Boolean).join(L.sep);
  const meta = `<span class="meta num">${kt ? `${esc(kt)} · ` : ''}${esc(date)}${mod ? ` · ${esc(L.fixed)} ${esc(mod)}` : ''} · ${esc(L.minRead(readMin(P, lang)))}</span>`;
  const main = d.places[0] ? await placeInfo(ctx, d.places[0]) : null;
  const end = main && !P.blocks.some(x => x.type === 'widget') ? `<p class="endtx"><a href="${placeHref(lang, main.id)}">${esc(L.endB(main.name))}</a></p>` : '';   /* 12-17: 판정 단추가 있으면 같은 말 링크 줄은 뺌 */
  const acts = `<div class="post-acts"><button type="button" class="btn" data-like="blog:${esc(d.slug)}" aria-pressed="false" hidden>${ico('heart')}<b>${esc(L.like)}</b></button>` +
    `<button type="button" class="btn" data-share data-title="${esc(P.title)}">${ico('share-network')}<span>${esc(L.share)}</span></button>${subBtn(lang)}</div>`;
  const srcs = `<section class="srcs"><h2 id="s-src">${esc(L.sources)}</h2>${P.sources.length ? `<ol>${P.sources.map(s => `<li>${esc(s.name)}${s.url ? `<small>${/^https:/.test(s.url) ? `<a href="${esc(s.url)}" target="_blank" rel="noopener nofollow">${esc(s.url.replace(/^https:\/\/(www\.)?/, ''))}</a>` : esc(s.url)}</small>` : ''}</li>`).join('')}</ol>` : ''}</section>`;
  /* 이전·다음 글, 관련 글(같은 장소 → 같은 종류) */
  const idx = siblings.findIndex(x => x.slug === d.slug);
  const newer = idx > 0 ? siblings[idx - 1] : null, older = idx >= 0 ? siblings[idx + 1] : null;
  const pn = newer || older ? `<nav class="prevnext" aria-label="${esc(L.prev)} · ${esc(L.next)}">${older ? `<a href="${pathOf(lang, older.slug)}" class="pn-prev"><small>${ico('arrow-left')}${esc(L.prev)}</small><b>${esc(older.doc[lang].title)}</b></a>` : '<span></span>'}${newer ? `<a href="${pathOf(lang, newer.slug)}" class="pn-next"><small>${esc(L.next)}${ico('arrow-right')}</small><b>${esc(newer.doc[lang].title)}</b></a>` : '<span></span>'}</nav>` : '';
  const others = siblings.filter(x => x.slug !== d.slug);
  const rel = [...others.filter(x => x.doc.places.some(p => d.places.includes(p))), ...others.filter(x => x.doc.type === d.type), ...others].filter((x, i, a) => a.indexOf(x) === i).slice(0, 3);
  await enrich(ctx, rel);
  ctx.doc = d;
  const relH = rel.length ? `<section class="next"><div class="head"><h2>${esc(L.related)}</h2></div><ol class="m-list">${rel.map((x, i) => row(ctx, x, i)).join('')}</ol></section>` : '';
  const toc = `<nav class="rtoc"><b>${esc(L.inPost)}</b>${B.toc.map(([id, t]) => `<a href="#${esc(id)}">${esc(t)}</a>`).join('')}<a href="#s-src">${esc(L.sources)}</a></nav>`;
  const article = `<div class="g-wrap"><article class="col"><header><h1 class="ttl">${esc(P.title)}</h1><div class="mrow">${meta}${langsw}</div></header>` +
    box + rib0 + cov + `<div class="art">${B.html}</div>${end}<p class="madeby">${esc(P.note_line || L.noteLine)}</p>${acts}${srcs}${pn}${relH}${foot(lang)}</article>` +
    `<aside class="rail only-pc">${B.railCard}${toc}</aside></div>`;
  const canon = urlOf(lang, d.slug), img = d.cover?.key ? `${BASE[lang]}${imgUrl(d.cover.key)}` : null;
  const alts = { [lang]: canon };
  if (it.other) { const o = lang === 'en' ? 'ko' : 'en'; alts[o] = urlOf(o, d.slug); alts['x-default'] = urlOf('en', d.slug); }
  const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: P.title, description: sumOf(P), inLanguage: lang, mainEntityOfPage: canon, url: canon,
    datePublished: it.first ? new Date(it.first).toISOString() : undefined, dateModified: new Date(it.mod || it.first || Date.now()).toISOString(),
    author: { '@type': 'Organization', name: 'GONOGO', url: BASE[lang] }, publisher: { '@type': 'Organization', name: 'GONOGO', url: BASE[lang], logo: { '@type': 'ImageObject', url: `${BASE[lang]}/img/brand/icon-180.png` } },
    ...(img ? { image: [img] } : {}), ...(main ? { about: { '@type': 'Place', name: main.name, geo: { '@type': 'GeoCoordinates', latitude: main.lat, longitude: main.lon } } } : {}) };
  return page({
    lang, cls: 'post', title: `${P.title} | ${L.name}`, desc: sumOf(P), canonical: preview ? null : canon, alts: preview ? null : alts, robots: preview ? 'noindex, nofollow' : it.seed ? 'noindex' : null,
    og: { type: 'article', title: P.title, image: img }, ld: preview ? null : ld,
    body: frame(lang, { text: L.blog, sub: L.taglineShort, back: pathOf(lang) }, it.other ? pathOf(lang === 'en' ? 'ko' : 'en', d.slug) : pathOf(lang === 'en' ? 'ko' : 'en')) + `<main id="pg"><div class="a2 post pa">${article}</div></main>`,
    data: { lang, slug: d.slug, ...(preview && snap ? { admin: '1' } : {}) },   /* 12-16 편집기: 미리보기 다시 그리기는 판정 값 저장 안 함, 발행 때(snap=1)만 */
  });
}

export function notFound(lang) {
  const L = T[lang];
  return page({ lang, title: `404 | ${L.name}`, desc: L.intro, robots: 'noindex', body: frame(lang, { text: L.blog, sub: L.taglineShort, back: pathOf(lang) }) + `<main id="pg"><div class="a2 home">${`<section class="pan">${emptyBox(lang, true)}</section>`}</div></main>` });
}

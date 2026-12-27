// 닫는 때와 시즌 규칙 한곳(12-23 대표: "폐쇄 달, 판정은 좋은데 폐쇄 — 이런 건 명확히 명기"). 자료 = pt·idx 의 cx (tools/shut_build.py)
// cx: 'x' 지금 갈 수 없음('x-20270401' 이면 그날 전까지) · 'w1'~'w7' 월~일(뒤에 ':1101-0228' 이면 그 기간의 그 요일만, 'w1@2,4' 매월 둘째·넷째만, 'w7!L' 마지막을 뺀 나머지) · '1001-0514' 해마다 · '20270111-20270211' 그해만 · 'now-20270301' 그날 다시 엶 · 'e1127-1224' 그 기간에만 열림 · 'o20270103' 그날만은 엶
const D = (a, b) => `${+a}월 ${+b}일`;
const inR = (a, b, k) => (a <= b ? k >= a && k <= b : k >= a || k <= b);
export const key10 = k => String(k || '').split('-').map(x => x.padStart(2, '0')).join('-'), moOf = k => +String(k || '').split('-')[1];
export const EVN = ['행사 기간이 아닙니다', '행사 날짜가 해마다 달라 먼저 확인해야 합니다'], shutWord = t => (EVN.includes(t) ? '기간 아님' : '휴무');
/* 매월 몇째 요일(12-27 피클 N10-1): '2,4' 둘째·넷째, 'L' 마지막 */
export const nthOn = (key, t) => { const [y, m, d] = String(key).split('-').map(Number), n = Math.ceil(d / 7); return t.split(',').some(x => (x === 'L' ? d + 7 > new Date(Date.UTC(y, m, 0)).getUTCDate() : +x === n)); };
export function shutOn(cx, key) {   // 닫혀 있으면 한 문장, 아니면 ''
  if (cx?.length) key = key10(key);   // 12-26: 장소 화면의 날짜 칸은 '2027-1-4'처럼 0 없이 옴 → 1~9월·1~9일에 휴무를 못 알아보던 것
  if (!cx?.length || !/^\d{4}-\d\d-\d\d$/.test(key || '')) return '';
  const y = key.replace(/-/g, ''), md = y.slice(4), wd = (new Date(`${key}T12:00:00Z`).getUTCDay() + 6) % 7 + 1; let one = '';
  const ev = cx.filter(c => c[0] === 'e');   // 행사(12-26 끝난 크리스마스 마켓이 GO 로 나오던 것): e1127-1224 = 그 기간에만 열림. 자료 = tools/fest_fix.py
  if (ev.length && !ev.some(c => { const [a, b] = c.slice(1).split('-'); return b && inR(a, b, a.length === 8 ? y : md); })) return ev[0] === 'e0' ? EVN[1] : EVN[0];
  if (cx.includes('o' + y)) return '';   // 12-27 'o20270103' 그날만은 엶(쉬는 요일이어도)
  for (const c of cx) {
    if (c[0] === 'e' || c[0] === 'o') continue;
    if (c[0] === 'x') { if (c.length === 1 || y < c.slice(2)) return '지금 갈 수 없습니다'; continue; }   // 'x-20270401': 다시 여는 때를 몰라 그날까지만 닫힘으로 봄
    if (c[0] === 'n') { if (y < c.slice(4)) return `${c.slice(4, 8)}년 ${+c.slice(8, 10)}월에 다시 열 예정입니다`; continue; }
    if (c[0] === 'w') { if (+c[1] === wd && (c[2] !== '@' || nthOn(key, c.slice(3))) && (c[2] !== '!' || !nthOn(key, c.slice(3))) && (c[2] !== ':' || inR(...c.slice(3).split('-'), md))) one ||= `${'월화수목금토일'[wd - 1]}요일은 휴무입니다`; continue; }
    const [a, b] = c.split('-'), k = a.length === 8 ? y : md; if (!inR(a, b, k)) continue;
    const A = a.slice(-4), B = b.slice(-4); if (A === B) one ||= `${D(A.slice(0, 2), A.slice(2))}은 휴무입니다`; else return `${D(A.slice(0, 2), A.slice(2))}부터 ${D(B.slice(0, 2), B.slice(2))}까지 휴무입니다`;
  }
  return one;
}
// 시즌이 아니면 볼 것이 없거나(꽃·눈·축제·고래) 업체가 안 하거나 위험한 것(높은 산길·얼음·물놀이). 나머지는 GO 는 날씨대로, 시즌은 옆에 따로 적음
const HARD = new Set(['mountain', 'hike', 'climb', 'glacier', 'ski', 'flower', 'event', 'whale', 'safari', 'boat', 'paddle', 'raft', 'swim', 'balloon', 'skydive', 'paraglide', 'zip', 'flight', 'camp', 'land_etc']);
const PASS = /고개|고갯길|패스\b|\bpass\b|빙하|스키|단풍|벚꽃|설경|눈꽃|상고대|개화|축제|festival|glacier/i;
/* 12-28: 꽃·단풍·반딧불은 그때가 아니면 볼 것이 없음(12월에 억새·반딧불·청보리밭이 GO 로 나오던 것). 동굴·천문대·도시처럼 이름에만 든 곳은 뺌 */
const LIFE = /반딧불|고래상어|혹등고래|고래 ?(관찰|시즌|장면|투어)|산란|철새|박쥐 ?비행|다리 박쥐/;   // 12-28 대표 '31곳밖에 안돼?': 꽃 말고 동물도 그때가 아니면 없음
export const BLOOM = { test: n => (LIFE.test(n || '') && !/동굴|박물관/.test(n)) || (/벚꽃|단풍|은행나무|수국|유채|매화|억새|핑크뮬리|양귀비|등나무|연꽃|튤립|라벤더|해바라기|청보리|코스모스|철쭉|진달래|자카란다/.test(n || '') && !/동굴|천문대|협곡|도시|해돋이|일출|일몰|노을|별/.test(n || '')) };
export const bloomM = (n, cc) => (cc !== 'KR' && cc !== 'JP' ? [] : /벚꽃/.test(n) && !/단풍/.test(n) ? [3, 4] : /단풍/.test(n) && !/벚꽃/.test(n) ? [10, 11] : []);   // 좋은 달을 아직 안 적은 한국·일본 벚꽃·단풍만
/* 철의 뜻(2026-12-28 대표 '진짜 딱 행사시기만 보면 곤란해 … 왜 그때를 그거라고 하는지 맥락과 의미를 잘 생각해봐'). 장소마다 읽고 나눈 것: data/nh/ss.json {번호: [뜻, 그때만 있는 것, 남는 것, 날짜]} (tools/season_sense.py)
   N 자연이 그때만(벚꽃·반딧불·고래·눈 녹은 물) · E 사람이 정한 날(축제·불꽃놀이) · O 문을 여는 때(운항·산길·스키) · B 늘 있고 그때가 더 좋음 · W 몸과 물과 길이 맞아야 함
   남는 것 0: 그것이 없으면 갈 까닭이 없음 → 때가 아니면 판정하지 않음. 1: 곳 자체는 남음(송광사 벚꽃길의 절) → 날씨대로 판정하고 '벚꽃은 3~4월입니다'만 옆에 적음 */
let SS = {}, _ss; export const loadSS = () => (_ss ||= fetch(`/data/nh/ss.json?v=${(import.meta.url.match(/v=(\d+)/) || [])[1] || ''}`).then(r => (r.ok ? r.json() : {})).then(j => { SS = j; }).catch(() => { _ss = null; }));
export const setSS = j => { SS = j || {}; };   // 서버(functions/w)는 자료를 직접 넣음
export const ssOf = p => SS[String(p?.id || '').slice(1)] || null;
const CUM = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334], dy9 = x => CUM[+x.slice(0, 2) - 1] + +x.slice(2), DIM = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const winsOf = (t, m) => (t ? t.split(',').map(x => x.split('-').map(dy9)) : (m || []).map(Number).filter(x => x >= 1 && x <= 12).map(x => [CUM[x - 1] + 1, CUM[x - 1] + DIM[x - 1]]));
/* 그날이 그때인가: 0 그때 · 1 앞뒤 보름(자연과 여는 때만. 해마다 조금 이르거나 늦음) · 2 아님 · null 날짜를 모름. 날짜로 재니 때가 되면 저절로 바뀜 */
export const ssAt = (p, date) => { const s = ssOf(p); if (!s || !'NEO'.includes(s[0])) return null; const W = winsOf(s[3], p.m); if (!W.length) return null; const d = dy9(String(date).slice(5, 10).replace('-', '')); if (W.some(([a, b]) => (a <= b ? d >= a && d <= b : d >= a || d <= b))) return 0; return s[0] !== 'E' && W.some(([a, b]) => Math.min((a - d + 365) % 365, (d - b + 365) % 365) <= 15) ? 1 : 2; };
const jo = w => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? '은' : '는'; };
const part = x => { const d = +x.slice(2); return d <= 10 ? '초' : d <= 20 ? '중순' : '말'; };
/* '벚꽃은 3월 말~4월 초' · 축제는 날짜 그대로. 외국어 화면은 아직 '시즌은 3~4월입니다' */
export const ssSay = (p, mon) => {
  const s = ssOf(p); if (!s || !'NEO'.includes(s[0]) || !s[1] || (globalThis.__lang || 'ko') !== 'ko') return '';
  const t = s[3] ? s[3].split(',').map(x => { const [a, b] = x.split('-'), ma = +a.slice(0, 2), mb = +b.slice(0, 2); if (s[0] === 'E' && !(/(01|11|21)$/.test(a) && /(10|20|28|29|30|31)$/.test(b))) return a === b ? `${ma}월 ${+a.slice(2)}일` : `${ma}월 ${+a.slice(2)}일~${ma === mb ? '' : `${mb}월 `}${+b.slice(2)}일`; const u = part(a), v = part(b), full = +a.slice(2) === 1 && +b.slice(2) >= 28; return full ? (ma === mb ? `${ma}월` : `${ma}~${mb}월`) : ma === mb ? (u === v ? `${ma}월 ${u}` : `${ma}월 ${u}~${v}`) : `${ma}월 ${u}~${mb}월 ${v}`; }).join(', ') : mon; if (!t) return '';
  return `${s[1]}${jo(s[1])} ${t}입니다`;
};
export const seasonHard = (a, n = '') => HARD.has(a) || PASS.test(n) || BLOOM.test(n);
export const inSeason = (m, mo) => { const s = (m || []).map(Number).filter(x => x >= 1 && x <= 12); return !s.length || s.length > 9 ? 0 : s.includes(mo) ? 0 : s.some(x => (x - mo + 12) % 12 === 1 || (mo - x + 12) % 12 === 1) ? 1 : 2; };   // 0 안(또는 모름) · 1 앞뒤 한 달 · 2 밖

/* 대부분 문을 닫는 큰 명절(12-25 점검 27번): 표를 사고 들어가는 곳은 GO 옆에 '휴무일 수 있음'. 판정은 그대로. 자료 = data/nh/bigday.json (tools/bigday.py) */
let BIG = null, _big; export const loadBig = () => (_big ||= fetch('/data/nh/bigday.json').then(r => (r.ok ? r.json() : null)).then(j => { BIG = j?.d || null; }).catch(() => {}));
const TICKET = new Set(['museum', 'castle', 'zoo', 'spring', 'culture', 'ruin', 'cave', 'boat', 'whale', 'landmark']);
export const mayShut = (a, cc, key, prac) => !!(BIG && (a === 'indoor' || TICKET.has(a)) && BIG[String(key || '').slice(0, 10)]?.includes(cc) && !/연중무휴|상시|24시간/.test(`${prac?.h || ''} ${prac?.off || ''}`));

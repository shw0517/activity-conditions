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
export const BLOOM = { test: n => /벚꽃|단풍|은행나무|수국|유채|매화|억새|핑크뮬리|양귀비|등나무|연꽃|튤립|라벤더|해바라기|청보리|반딧불|코스모스|철쭉|진달래|자카란다/.test(n || '') && !/동굴|천문대|협곡|도시|해돋이|일출|일몰|노을|별/.test(n || '') };
export const bloomM = (n, cc) => (cc !== 'KR' && cc !== 'JP' ? [] : /벚꽃/.test(n) && !/단풍/.test(n) ? [3, 4] : /단풍/.test(n) && !/벚꽃/.test(n) ? [10, 11] : []);   // 좋은 달을 아직 안 적은 한국·일본 벚꽃·단풍만
export const seasonHard = (a, n = '') => HARD.has(a) || PASS.test(n) || BLOOM.test(n);
export const inSeason = (m, mo) => { const s = (m || []).map(Number).filter(x => x >= 1 && x <= 12); return !s.length || s.length > 9 ? 0 : s.includes(mo) ? 0 : s.some(x => (x - mo + 12) % 12 === 1 || (mo - x + 12) % 12 === 1) ? 1 : 2; };   // 0 안(또는 모름) · 1 앞뒤 한 달 · 2 밖

/* 대부분 문을 닫는 큰 명절(12-25 점검 27번): 표를 사고 들어가는 곳은 GO 옆에 '휴무일 수 있음'. 판정은 그대로. 자료 = data/nh/bigday.json (tools/bigday.py) */
let BIG = null, _big; export const loadBig = () => (_big ||= fetch('/data/nh/bigday.json').then(r => (r.ok ? r.json() : null)).then(j => { BIG = j?.d || null; }).catch(() => {}));
const TICKET = new Set(['museum', 'castle', 'zoo', 'spring', 'culture', 'ruin', 'cave', 'boat', 'whale', 'landmark']);
export const mayShut = (a, cc, key, prac) => !!(BIG && (a === 'indoor' || TICKET.has(a)) && BIG[String(key || '').slice(0, 10)]?.includes(cc) && !/연중무휴|상시|24시간/.test(`${prac?.h || ''} ${prac?.off || ''}`));

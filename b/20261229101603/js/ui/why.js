// 판정 항목 밑 한 줄(12-25 대표 확정): '35%까지 GO'가 아니라 그 선을 넘으면 실제로 무슨 일이 생기는지
// 숫자는 여기에 적지 않고 판정 기준(world_judge.js SPEC·종목 관문)에서 받아 씀 → 기준이 바뀌면 문장 속 숫자도 같이 바뀜
// 말을 고치면 tools/i18n/why_text.py 의 번역도 같이 고치고 돌릴 것. 근거: 추위 캐나다 환경부 체감온도 표, 바람 풍력계급표, 파도 기상청 풍랑경보, 조류 DAN. 나머지 선은 경험칙이라 단정하지 않는 말로
const r1 = v => Math.round(v * 10) / 10;
const NEXT = new Set(['pp', 'mm', 'r72', 'r48', 'r24', 'sn24']);   // 기준이 '이상'인 항목: 다음 눈금부터
const over = (r, x) => { const st = r.k === 'mm' || r.k === 'r48' ? .1 : 1, nine = Math.abs(r.b * 10 % 10 - 9) < 1e-6; return NEXT.has(r.k) ? `${r1(r.b + st)}${r.u}부터 ${x}` : nine && r.u !== '%' ? `${r1(r.b + .1)}${r.u}부터 ${x}` : `${r.b}${r.u} 넘으면 ${x}`; };
const under = (r, x) => `${r.a}${r.u} 아래면 ${x}`;
const deg = v => (v < 0 ? `영하 ${Math.abs(v)}` : `${v}`);
const SNOWY = new Set(['icefest', 'snowview', 'snowact', 'ski', 'glacier']);

/* 종류마다 다른 말. '' 자리는 _ 를 씀 */
const WS = { _: '나무가 흔들립니다', icefest: '눈이 날립니다', snowview: '눈이 날립니다', snowact: '눈이 날립니다', glacier: '눈이 날립니다', kite: '연이 세게 끌립니다', wave: '물보라가 날립니다', waterfall: '물보라가 날립니다', cloudsea: '운해가 흩어집니다', aurora: '몸이 빨리 식습니다', spring: '몸이 빨리 식습니다',
  night: '우산 쓰기 힘듭니다', city: '우산 쓰기 힘듭니다', oldtown: '우산 쓰기 힘듭니다', ruin: '우산 쓰기 힘듭니다', park: '우산 쓰기 힘듭니다', zoo: '우산 쓰기 힘듭니다', culture: '우산 쓰기 힘듭니다', religion: '우산 쓰기 힘듭니다', castle: '성벽 바람이 셉니다', landmark: '우산 쓰기 힘듭니다', view: '우산 쓰기 힘듭니다',
  theme: '운휴가 있습니다', event: '천막이 흔들립니다', zip: '줄이 흔들립니다', bike: '자전거가 밀립니다', horse: '말이 잘 놀랍니다', climb: '몸이 흔들립니다', ski: '운휴가 있습니다', safari: '동물이 숨습니다', balloon: '착륙이 거칩니다', paddle: '배가 밀립니다', whale: '고래를 놓칩니다', boat: '배가 흔들립니다', swim: '물결이 거칩니다', coast: '모래가 날립니다', mountain: '산 위 바람이 셉니다', flower: '꽃잎이 떨어집니다' };
const G = { _: '몸이 휘청합니다', kite: '연이 휘둘립니다', event: '천막이 날립니다', theme: '운휴가 있습니다', zip: '줄이 출렁입니다', bike: '핸들이 흔들립니다', ski: '운휴가 있습니다', balloon: '기구가 휘둘립니다', paddle: '뒤집히기 쉽습니다' };
const COLD = { _: '손발이 시립니다', bike: '손이 굳습니다', climb: '손이 굳습니다', waterfall: '바닥이 얼곤 합니다', raft: '젖은 몸이 식습니다', view: '몸이 굳습니다', mountain: '몸이 굳습니다', cloudsea: '몸이 굳습니다' };
const HOT = { _: '더위 먹기 쉽습니다', zoo: '동물도 지칩니다', safari: '동물이 숨습니다', religion: '돌바닥이 뜨겁습니다', ruin: '그늘이 아쉽습니다', spring: '입욕이 덥습니다' };
const RAIN = { _: '비가 오면 걷기 불편합니다', oldtown: '젖은 돌길은 미끄럽습니다', castle: '젖은 돌길은 미끄럽습니다', ruin: '젖은 돌길은 미끄럽습니다', park: '젖은 흙길은 질퍽합니다', zoo: '비가 오면 동물이 숨습니다', safari: '비가 오면 동물이 숨습니다', theme: '비가 오면 기구가 멈추곤 합니다', event: '비가 오면 취소되기도 합니다', night: '비가 오면 야경이 번집니다',
  icefest: '비가 오면 얼음이 녹습니다', glacier: '비가 오면 얼음이 녹습니다', snowview: '비가 오면 눈이 녹습니다', snowact: '비가 오면 눈이 녹습니다', ski: '비가 오면 눈이 녹습니다', kite: '굵은 비는 앞을 가립니다', wave: '굵은 비는 앞을 가립니다', cloudsea: '비가 오면 운해가 안 보입니다', spring: '굵은 비는 노천욕에 불편합니다', zip: '비가 오면 운휴가 있습니다', bike: '젖은 노면은 미끄럽습니다', horse: '젖은 길은 말도 미끄럽습니다', climb: '젖은 바위는 미끄럽습니다', waterfall: '젖은 바위는 미끄럽습니다',
  balloon: '비가 오면 띄우지 않습니다', paddle: '비가 오면 앞이 흐립니다', whale: '비가 오면 고래 찾기 힘듭니다', boat: '젖은 갑판은 미끄럽습니다', swim: '비가 오면 몸이 식습니다', coast: '비가 오면 바다가 흐립니다', view: '비가 오면 전망이 흐립니다', mountain: '비가 오면 전망이 흐립니다', landmark: '비가 오면 전망이 흐립니다', flower: '비가 오면 꽃잎이 떨어집니다', aurora: '비구름이 오로라를 가립니다' };
const SNOW = { _: '눈이 오면 길이 미끄럽습니다', view: '눈이 오면 전망이 흐립니다', mountain: '눈이 오면 전망이 흐립니다', aurora: '눈구름이 오로라를 가립니다', balloon: '눈이 오면 띄우지 않습니다' };
const VIS = { _: '풍경이 흐립니다', snowact: '길을 잃기 쉽습니다', glacier: '길을 잃기 쉽습니다', ski: '앞이 흐립니다', kite: '배를 못 봅니다', paddle: '배를 못 봅니다', boat: '배를 늦게 봅니다', bike: '차를 늦게 봅니다', safari: '동물이 안 보입니다', whale: '고래를 놓칩니다', balloon: '착륙지가 안 보입니다', view: '전망이 흐립니다', mountain: '전망이 흐립니다', coast: '수평선이 흐립니다' };
const WAVE = { _: '물가가 위험합니다', wave: '해안이 위험합니다', paddle: '뒤집히기 쉽습니다', whale: '뱃멀미가 납니다', boat: '뱃멀미가 납니다', swim: '휩쓸리기 쉽습니다' };
const R72 = { cave: '동굴이 잠기곤 합니다', glacier: '얼음이 미끄럽습니다', raft: '물살이 사납습니다', waterfall: '계곡이 위험합니다' };
const WATER = new Set(['kite', 'paddle', 'raft', 'whale', 'boat', 'swim', 'diving', 'scuba', 'surf', 'fishing', 'wave']), HIGH = new Set(['view', 'mountain', 'ski', 'glacier', 'cloudsea', 'zip', 'climb', 'hike']), AIR = new Set(['balloon', 'paraglide', 'skydive', 'aviation', 'drone']);
const pick = (T, s) => T[s] || T._ || '';
const stormSay = s => (WATER.has(s) ? '물 위는 벼락이 위험합니다' : HIGH.has(s) && s !== 'view' ? '산 위는 벼락이 위험합니다' : AIR.has(s) ? '공중은 벼락이 위험합니다' : '야외에서는 벼락이 위험합니다');

/* 새 종류(SPEC): r = { k, label, v, u, a, b, lo, hi, c, lv } */
function specWhy(r, s) {
  const snow = /^눈/.test(r.label);
  if (r.k === 'storm') return stormSay(s);
  if (r.k === 'moon') return /달 없음/.test(r.val || '') ? '달이 없어 하늘이 어둡습니다' : '70% 넘으면 흐리게 보입니다';
  if (r.c === 'ice' && r.add) return '젖은 길이 얼 수 있습니다';
  if (r.k === 'dark') return '하늘이 아직 밝습니다'; if (r.k === 'time') return '한낮에는 동물이 숨습니다'; if (r.k === 'w120') return '위쪽 바람이 더 셉니다';
  if (r.k === 'r12') return '물이 갑자기 불 수 있습니다'; if (r.k === 'nosea') return r.sub;
  if (r.k === 'mm') return snow ? (SNOWY.has(s) ? '눈은 판정에 지장이 없습니다' : pick(SNOW, s)) : pick(RAIN, s);
  if (r.a == null) return r.k === 'c' ? '흐리면 빛이 약합니다' : r.k === 'pp' ? (snow ? pick(SNOW, s) : pick(RAIN, s)) : r.k === 'at' && r.c === 'water' ? '수온 자료가 없어 기온으로 봅니다' : null;
  const lowSide = r.b === r.hi ? true : r.a === r.lo ? false : r.v < r.a || (r.v <= r.b && r.v - r.a < r.b - r.v);   // 양쪽에 선이 있으면 지금 값에 가까운 쪽
  if (r.k === 'at') { if (!lowSide) return `${deg(r.b)}도 넘으면 ${pick(HOT, s)}`; return r.a === -27 ? '영하 28도부터 동상이 우려됩니다' : `${deg(r.a)}도 아래면 ${pick(COLD, s)}`; }
  if (r.k === 't') return lowSide ? `${deg(r.a)}도 아래면 ${s === 'bike' ? '길이 얼곤 합니다' : '몸이 굳습니다'}` : `${deg(r.b)}도 넘으면 ${s === 'icefest' || s === 'glacier' ? '얼음이 녹습니다' : '눈이 녹습니다'}`;
  if (r.k === 'ws') return lowSide ? under(r, '연이 처집니다') : over(r, pick(WS, s));
  if (r.k === 'g') return over(r, pick(G, s));
  if (r.k === 'pp') return over(r, s === 'cave' || s === 'raft' ? '물이 불 수 있습니다' : snow ? '눈 맞기 쉽습니다' : '비 맞기 쉽습니다');
  if (r.k === 'vis') return under(r, pick(VIS, s)); if (r.k === 'cl') return over(r, s === 'balloon' ? '앞을 가립니다' : '전망을 가립니다'); if (r.k === 'c') return over(r, '하늘을 가립니다');
  if (r.k === 'wave') return over(r, pick(WAVE, s)); if (r.k === 'sst') return `${r.a}도 아래면 ${s === 'swim' ? '몸이 빨리 식습니다' : '저체온이 우려됩니다'}`;
  if (r.k === 'r72') return lowSide ? under(r, s === 'raft' ? '물이 모자랍니다' : '물줄기가 가늡니다') : over(r, R72[s] || '길이 미끄럽습니다');
  if (r.k === 'r48') return over(r, '바위가 젖어 있습니다'); if (r.k === 'r24') return over(r, '노면이 미끄럽습니다'); if (r.k === 'sn24') return over(r, s === 'spring' ? '길이 막히곤 합니다' : s === 'ski' ? '운휴가 있습니다' : '눈사태가 우려됩니다');
  return null;
}

/* 예전 종목(관문 항목): 이름과 종목으로. n = 기준선(고른 실력에 따라 다름) */
const RAIN2 = { diving: '빗속에서는 수면에서 배와 사람을 찾기 어렵습니다', scuba: '빗속에서는 수면에서 배와 사람을 찾기 어렵습니다', surf: '굵은 비는 앞을 가립니다', fishing: '젖은 갯바위는 미끄럽습니다', hike: '젖은 산길은 미끄럽습니다', camping: '비가 세면 텐트가 젖습니다', paraglide: '젖은 날개는 뜨기 어렵습니다', skydive: '비구름 속에서는 땅이 안 보입니다', aviation: '비가 세면 앞이 흐립니다', drone: '기체에 물이 들어갑니다', astrophoto: '비구름이 별을 가립니다', sunset: '비구름이 해를 가립니다' };
const waterSay = (v, a) => (a === 'surf' ? (v < 13 ? '두꺼운 슈트가 맞습니다' : v < 20 ? '전신 슈트가 맞습니다' : v < 24 ? '얇은 슈트가 맞습니다' : '따뜻한 물입니다') : v < 13 ? '드라이슈트가 맞는 찬물입니다' : v < 20 ? '두꺼운 슈트가 맞습니다' : v < 26 ? '얇은 슈트가 맞습니다' : '따뜻한 물입니다');
function oldWhy(r, s) {
  const L = r.label, n = r.lim?.[1], u = r.u || '', v = r.v ?? parseFloat(String(r.val).replace(/^[^\d-]*/, '')), dive = s === 'diving' || s === 'scuba', ov = x => (n == null ? '' : `${n}${u} 넘으면 ${x}`);
  if (/^(강수|비|눈이나 비)$|올 확률$/.test(L) || (L === '눈' && s === 'sunset')) return RAIN2[s] || RAIN._; if (/뇌우|천둥/.test(L)) return stormSay(s); if (L === '강풍') return '바다가 급격히 거칠어지는 바람입니다';
  if (L === '파도') return ov(dive ? '입수가 위험합니다' : '갯바위가 위험합니다');
  if (L === '너울') return dive ? '클수록 물속이 흔들립니다' : v < .6 ? '낮으면 탈 파도가 없습니다' : '너무 크면 휩쓸리기 쉽습니다';
  if (L === '주기') return '5초 아래면 파도에 힘이 없습니다'; if (L === '해류') return `${n}${u}부터 거스르기 힘듭니다`;
  if (L === '바람') return dive ? `${n}${u}부터 흰 파도가 일어납니다` : s === 'surf' ? ov('파도가 흐트러집니다') : s === 'fishing' ? ov('채비가 날립니다') : s === 'astrophoto' ? '바람이 세면 사진이 흔들립니다' : ov(WS._);
  if (L === '바다에서 부는 바람') return '해안 파도가 더 거칠어집니다'; if (L === '육지에서 부는 바람') return '바다 쪽으로 떠밀릴 수 있습니다';
  if (L === '시야 요인') return '빗물이 흘러들면 물이 탁해집니다'; if (L === '수온') return s === 'fishing' ? '어종마다 맞는 수온이 다릅니다' : waterSay(v, s); if (L === '냉수대') return '깊은 곳은 훨씬 찹니다'; if (L === '해무') return '바다에 안개가 낄 수 있습니다';
  if (/^(바다|파도) 자료$/.test(L) || (L === '파고' && r.val === '자료 없음')) return '파도 없이 날씨만 본 판정입니다'; if (L === '물') return '파도와 해류는 보지 않습니다';
  if (L === '낮은 구름') return ov(s === 'skydive' ? '땅이 안 보입니다' : s === 'aviation' ? '낮게 날아야 합니다' : '해를 가립니다') || (s === 'aviation' ? '50% 넘으면 낮게 날아야 합니다' : null); if (L === '전체 구름') return '90% 넘으면 해가 안 보입니다'; if (L === '구름') return s === 'astrophoto' ? ov('별을 가립니다') : '낮은 구름은 해를 가립니다';
  if (L === '달') return /지평선 아래/.test(r.val) ? '달이 없어 하늘이 어둡습니다' : '달이 밝으면 희미한 별이 묻힙니다'; if (L === '하늘 밝기') return '하늘이 아직 밝습니다'; if (L === '이슬') return '차이가 작으면 렌즈에 이슬이 맺힙니다'; if (L === '미세먼지·연무') return ov('별빛이 흐려집니다');
  if (L === '시정') return s === 'aviation' ? '8km 아래면 앞이 잘 안 보입니다' : s === 'astrophoto' ? '낮으면 별빛이 약해집니다' : '낮으면 기체가 안 보입니다'; if (L === '시야') return s === 'sunset' ? '5km 아래면 노을이 흐립니다' : '낮으면 전망이 흐립니다';
  if (L === '해 높이') return '해가 낮아야 노을이 보입니다';
  if (L === '시간대') return s === 'sunset' ? '해가 뜨고 질 때만 보입니다' : null;
  if (L === '지상 바람') return ov(s === 'skydive' ? '착지가 거칩니다' : '옆바람이 부담됩니다'); if (L === '약 1.5km 바람') return '세면 착륙장에서 멀어집니다'; if (L === '약 3km 바람') return '세면 뛴 자리에서 떠밀립니다'; if (L === '이륙장 바람') return ov('이륙이 위험합니다'); if (L === '상층 바람') return '세면 뒤로 밀립니다'; if (L === '120m 바람') return ov('기체가 밀립니다');
  if (L === '돌풍 차') return '날개가 접힐 수 있습니다'; if (L === '대기 불안정') return '구름에 빨려 들 수 있습니다'; if (L === '돌풍') return s === 'hike' ? ov('능선이 위험합니다') : s === 'camping' ? ov('텐트가 날립니다') : '이착륙이 흔들립니다';
  if (L === '체감온도') return s === 'hike' ? '산 위는 이보다 더 춥습니다' : v > 15 ? `33도 넘으면 ${HOT._}` : `영하 5도 아래면 ${COLD._}`; if (L === '기온') return s === 'camping' ? '영하면 침낭이 중요합니다' : '추우면 배터리가 빨리 닳습니다'; if (L === '결로') return '텐트 안에 물이 맺힙니다'; if (L === '눈') return '눈길은 미끄럽습니다';
  return null;
}
export const whySay = (r, s) => { const t = r.old ? oldWhy(r, s) : specWhy(r, s); return t ?? (r.sub || ''); };

/* 이번 판정에 쓰지 않은 항목: 값과 쓰지 않은 까닭. 값이 없으면 '자료 없음' */
const SEA_ACT = new Set(['diving', 'scuba', 'surf', 'fishing', 'kite', 'wave', 'paddle', 'whale', 'boat', 'swim', 'coast']);
export function unusedOf(rows, s, v, i) {
  const has = (k, re) => rows.some(r => r.k === k || re.test(r.label)), at = k => v[k]?.[i] ?? null, n = (x, u, d = 0) => (x == null ? '자료 없음' : `${d && Math.abs(x) < 10 ? r1(x) : Math.round(x)}${u}`), out = [], sky = s === 'aurora' || s === 'astrophoto';
  const wind = has('ws', /바람|강풍/), feel = has('at', /체감/), few = '이 활동에는 영향이 적습니다';
  if (!wind && !has('g', /돌풍/)) out.push(['바람', n(at('wind'), 'm/s', 1), few]);
  if (!has('g', /돌풍|강풍/)) out.push(['돌풍', n(at('gust'), 'm/s', 1), wind ? '바람 항목으로 함께 봅니다' : few]);
  if (!feel && !has('t', /기온/)) out.push(['체감온도', n(at('feels') ?? at('temp'), '°C'), '옷차림으로 맞출 수 있습니다']);
  if (!has('c', /구름/) && !has('cl', /구름/)) out.push(['구름', n(at('cloud'), '%'), '흐려도 판정은 같습니다']);
  if (!has('vis', /시야|시정/)) out.push(['시야', at('vis') == null ? '자료 없음' : at('vis') < 1000 ? `${Math.max(10, Math.round(at('vis') / 10) * 10)}m` : `${r1(Math.min(at('vis') / 1000, 30))}km`, sky ? '구름이 더 중요합니다' : few]);
  out.push(['습도', n(at('rh'), '%'), sky ? '렌즈에 김이 서릴 수 있습니다' : feel ? '체감온도에 들어 있습니다' : few]);
  return { list: out, sea: !SEA_ACT.has(s) };
}

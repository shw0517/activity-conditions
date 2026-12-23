/* 내 취향(12-24 대표 확정): 고른 풍경·활동·답 → 별칭, 맞는 곳 고르기, 장소 화면 한 줄.
   - 이 기기(localStorage nh:taste)에만 저장. 언제든 하나씩 바꿀 수 있음.
   - 안전 기준(판정)은 취향으로 바뀌지 않음. 추천 순서와 넣고 빼기에만 씀.
   - 답은 1 좋음(GO) · 0 보통(주의) · -1 싫음(NO-GO) */
const KEY = 'nh:taste';
export const loadT = () => { try { const t = JSON.parse(localStorage.getItem(KEY)); return t && Array.isArray(t.p) && Array.isArray(t.a) && t.q ? t : null; } catch { return null; } };
export const saveT = t => { try { localStorage.setItem(KEY, JSON.stringify(t)); } catch { /* 저장이 막힌 창 */ } };
export const clearT = () => { try { localStorage.removeItem(KEY); } catch { /* */ } };

/* 풍경 12장: [열쇠, 이름, 별칭 묶음, 종목들, 장소] */
export const PICS = [
  ['canal', '운하 옆 마을', 'alley', ['oldtown'], 'w8d56c6c5'], ['spa', '온천', 'spa', ['spring'], 'wae6516f9'], ['cliff', '절벽 노을', 'sunset', ['sunset', 'view'], 'wfcad1bde'],
  ['castle', '성', 'castle', ['castle'], 'we00d436c'], ['beach', '해변', 'sea', ['coast'], 'wb91fee60'], ['fall', '폭포', 'fall', ['waterfall'], 'w3d52d7d8'],
  ['aurora', '오로라', 'aurora', ['aurora'], 'w675f4417'], ['aqua', '수족관', 'aqua', ['museum'], 'w29c917e5'], ['animal', '동물', 'animal', ['safari', 'zoo'], 'w9ccc348c'],
  ['blue', '파란 골목', 'alley', ['oldtown'], 'w5d3a5b8f'], ['lake', '호수', 'lake', ['mountain'], 'w13bd706a'], ['bath', '노천탕', 'spa', ['spring'], 'w31dd88c3']];
/* 활동 18가지 */
export const ACTG = [['water', '바다·강', [['snorkel', '스노클링'], ['scuba', '스쿠버다이빙'], ['freedive', '프리다이빙'], ['surf', '서핑'], ['paddle', '카약·SUP'], ['whale', '고래·돌고래']]],
  ['land', '산·들', [['hike', '하이킹'], ['ski', '스키'], ['camp', '캠핑'], ['climb', '클라이밍'], ['bike', '자전거'], ['safari', '사파리']]],
  ['sky', '하늘', [['stars', '별 보기'], ['aurora', '오로라'], ['paraglide', '패러글라이딩'], ['skydive', '스카이다이빙'], ['balloon', '열기구'], ['flight', '경비행기']]]];
const AN = Object.fromEntries(ACTG.flatMap(g => g[2]));
export const actName = a => AN[a] || a;
const ANOUN = { snorkel: 'dive', scuba: 'dive', freedive: 'dive', surf: 'surf', paddle: 'paddle', whale: 'animal', hike: 'hike', climb: 'hike', ski: 'ski', camp: 'camp', bike: 'bike', safari: 'animal', stars: 'stars', aurora: 'aurora', paraglide: 'sky', skydive: 'sky', flight: 'sky', balloon: 'balloon' };
/* 질문 여섯: [열쇠, 제목, 아래 줄, 사진 장소, 결과 화면 이름] */
export const ASKS = [['cold', '영하 5도에 야외 구경', '겨울 여행지를 추천할 때 씁니다', 'w675f4417', '영하의 야외'], ['rain', '비 오는 날 우산 쓰고 걷기', '비 예보가 있는 날 씁니다', 'w3a262eff', '우산 쓰고 걷기'],
  ['dawn', '새벽 4시 출발', '열기구를 추천할 때 씁니다', 'w10e4695e', '새벽 4시 출발'], ['stair', '계단 많은 곳', '하이킹과 클라이밍을 추천할 때 씁니다', 'wa565adb6', '계단 많은 곳'],
  ['fly', '10시간 비행', '먼 나라를 추천할 때 씁니다', 'w3d52d7d8', '10시간 비행'], ['fee', '입장료 비싼 곳', '입장료 없는 곳을 추천할 때 씁니다', 'wb7b4b00a', '입장료 비싼 곳']];
export const ANS = [[1, 'GO', '좋음', 'g'], [0, '주의', '보통', 'h'], [-1, 'NO-GO', '싫음', 'x']];

/* 별칭: 앞말(답에서) + 뒷말(풍경·활동에서). 말마다 어순이 달라 사전이 아니라 여기서 다섯 언어를 만듦. [한, 영, 일, 중, 스] */
export const ADJ = {
  allg: ['못 가는 곳이 없는', 'who goes everywhere', 'どこへでも行く', '哪里都能去的', 'que llega a todas partes'],
  allx: ['까다롭기로 소문난', 'who is famously picky', 'こだわりの強い', '出了名挑剔的', 'con fama de exigente'],
  wx1: ['날씨를 안 가리는', 'who goes in any weather', '天気を選ばない', '风雨无阻的', 'que sale con cualquier tiempo'],
  wx0: ['날씨에 예민한', 'who checks every forecast', '天気に敏感な', '对天气敏感的', 'que vive pendiente del tiempo'],
  body1: ['체력이 남아도는', 'with energy to spare', '体力があり余る', '体力用不完的', 'con energía de sobra'],
  body0: ['누워 있고 싶은', "who'd rather lie down", '寝転んでいたい', '只想躺平的', 'que preferiría seguir en la cama'],
  far1: ['통 크게 떠나는', 'who travels big', '豪快に旅する', '出手大方的', 'que viaja a lo grande'],
  far0: ['알뜰하게 다니는', 'who travels on a budget', '節約上手な', '精打细算的', 'que viaja gastando poco'],
  cold1: ['영하에도 끄떡없는', "who doesn't mind the cold", '氷点下でも平気な', '零下也不怕的', 'que no teme al frío'],
  cold0: ['추위는 못 참는', "who can't stand the cold", '寒さが苦手な', '特别怕冷的', 'que no soporta el frío'],
  rain1: ['비가 와도 나가는', 'who goes out in the rain', '雨でも出かける', '下雨也出门的', 'que sale aunque llueva'],
  rain0: ['맑은 날만 고르는', 'who waits for clear skies', '晴れの日だけを選ぶ', '只选晴天的', 'que solo sale con sol'],
  dawn1: ['새벽 4시에 일어나는', 'who is up at 4 a.m.', '朝4時に起きる', '凌晨四点起床的', 'que madruga a las cuatro'],
  dawn0: ['늦잠이 먼저인', 'who sleeps in', '朝寝坊が優先の', '睡懒觉优先的', 'que prefiere dormir más'],
  stair1: ['계단쯤은 가뿐한', 'who takes every stair', '階段も軽々のぼる', '爬台阶不喘气的', 'que sube cualquier escalera'],
  stair0: ['계단은 사양하는', 'who skips the stairs', '階段は遠慮する', '谢绝台阶的', 'que evita las escaleras'],
  fly1: ['지구 끝까지 가는', 'who flies anywhere', '地球の果てまで行く', '天涯海角都去的', 'que vuela adonde sea'],
  fly0: ['가까운 곳이 좋은', 'who stays close to home', '近場が好きな', '偏爱近处的', 'que prefiere ir cerca'],
  fee1: ['입장료는 안 아끼는', 'who never skips a ticket', '入場料を惜しまない', '门票从不省的', 'que no escatima en entradas'],
  fee0: ['가성비에 진심인', 'who loves a bargain', 'コスパに本気な', '认真追求性价比的', 'que siempre busca la ganga'],
  calm: ['어디서나 느긋한', 'who is easy anywhere', 'どこでもマイペースな', '到哪儿都悠闲的', 'que se adapta a todo'] };
export const NOUN = {
  alley: ['골목 탐험가', 'Alley explorer', '路地の探検家', '小巷探险家', 'Trotacallejones'], spa: ['온천 애호가', 'Hot spring devotee', '温泉愛好家', '温泉爱好者', 'Amante de las termas'],
  sunset: ['노을 수집가', 'Sunset collector', '夕日コレクター', '落日收藏家', 'Coleccionista de atardeceres'], castle: ['궁전 단골', 'Palace regular', '宮殿の常連', '宫殿常客', 'Habitual de palacios'],
  sea: ['해변 산책가', 'Beach wanderer', '海辺の散歩人', '海边漫步者', 'Caminante de playas'], fall: ['폭포 추적자', 'Waterfall chaser', '滝ハンター', '瀑布追寻者', 'Cazacascadas'],
  aurora: ['오로라 사냥꾼', 'Aurora hunter', 'オーロラハンター', '极光猎人', 'Cazaauroras'], stars: ['별 사냥꾼', 'Stargazer', '星空ハンター', '观星者', 'Amante de las estrellas'],
  aqua: ['수족관 단골', 'Aquarium regular', '水族館の常連', '水族馆常客', 'Habitual de acuarios'], animal: ['동물 관찰자', 'Wildlife watcher', '動物ウォッチャー', '动物观察家', 'Fan de los animales'],
  lake: ['호수 산책가', 'Lakeside wanderer', '湖畔の散歩人', '湖畔漫步者', 'Caminante de lagos'], dive: ['바닷속 탐험가', 'Undersea explorer', '海中の探検家', '海底探险家', 'Amante del fondo marino'],
  surf: ['파도 사냥꾼', 'Wave chaser', '波ハンター', '逐浪者', 'Cazaolas'], paddle: ['물 위의 여행자', 'Paddling traveler', '水上の旅人', '水上旅人', 'Amante del remo'],
  hike: ['능선 여행자', 'Ridge walker', '稜線の旅人', '山脊行者', 'Caminante de cumbres'], ski: ['설원 질주자', 'Snowfield racer', '雪原の疾走者', '雪原飞驰者', 'Amante de la nieve'],
  camp: ['모닥불 지기', 'Campfire keeper', '焚き火の番人', '篝火守护者', 'Amante de las hogueras'], bike: ['두 바퀴 여행자', 'Two-wheel traveler', '自転車の旅人', '单车旅人', 'Amante de la bici'],
  sky: ['하늘 여행자', 'Sky traveler', '空の旅人', '天空旅人', 'Amante del cielo'], balloon: ['열기구 승객', 'Balloon passenger', '気球の乗客', '热气球乘客', 'Amante de los globos'],
  all: ['만능 여행자', 'All-round traveler', 'オールラウンドな旅人', '全能旅行者', 'Trotamundos todoterreno'] };
/* 서로 어긋나는 짝(추위를 못 참는 설원 질주자 등)은 만들지 않음 */
const BAD = { cold0: ['ski', 'aurora'], wx0: ['ski', 'aurora'], stair0: ['hike'], body0: ['hike', 'ski', 'bike', 'surf', 'balloon'], dawn0: ['balloon'], rain0: ['aqua'], fly0: ['aurora'], far0: ['aurora'], allx: ['all'] };
export const fits = (a, n) => !(BAD[a] || []).includes(n);
export const TOTAL = Object.keys(ADJ).reduce((s, a) => s + Object.keys(NOUN).filter(n => fits(a, n)).length, 0);
const LI = l => ({ en: 1, ja: 2, zh: 3, es: 4 }[String(l || 'ko').slice(0, 2)] || 0);
export const nickText = ([a, n], l) => { const i = LI(l), A = ADJ[a][i], N = NOUN[n][i]; return i === 1 || i === 4 ? `${N} ${A}` : i === 0 ? `${A} ${N}` : `${A}${N}`; };

/* 뒷말: 많이 고른 묶음. 활동은 직접 고른 것이라 같은 수면 활동이 먼저, 다섯 갈래 넘게 고르고 몰린 곳이 없으면 '만능 여행자' */
export function nouns(t) {
  const c = {}, add = (k, w) => { if (k) c[k] = (c[k] || 0) + w; };
  t.p.forEach(k => add(PICS.find(p => p[0] === k)?.[2], 1)); t.a.forEach(k => add(ANOUN[k], 1.1));
  const L = Object.entries(c).sort((a, b) => b[1] - a[1]); if (!L.length) return ['all'];
  const o = L.map(x => x[0]); return L.length >= 6 && L[0][1] < 2 ? ['all', ...o] : o;
}
export function adjs(t) {
  const q = t.q, v = k => q[k] ?? 0, o = [], K = ASKS.map(a => a[0]), g = K.filter(k => v(k) === 1).length, x = K.filter(k => v(k) === -1).length;
  if (g >= 5 && !x) o.push('allg'); if (x >= 5 && !g) o.push('allx');
  for (const [a, b, n] of [['cold', 'rain', 'wx'], ['dawn', 'stair', 'body'], ['fly', 'fee', 'far']]) if (v(a) && v(a) === v(b)) o.push(n + (v(a) > 0 ? 1 : 0));
  for (const k of ['dawn', 'fee', 'stair', 'rain', 'cold', 'fly']) if (v(k)) o.push(k + (v(k) > 0 ? 1 : 0));
  return o.length ? o : ['calm'];
}
/* 이 답에 맞는 별칭들. 첫째가 기본이고, 손님이 다른 것을 고를 수 있음(t.nk) */
export function nicks(t) {
  const A = adjs(t), N = nouns(t).slice(0, 3), o = [];
  for (const n of N) for (const a of A) if (fits(a, n)) o.push([a, n]);
  if (!o.length) o.push(['calm', N[0]]); return o.slice(0, 12);
}
export const nickOf = (t, l) => { const L = nicks(t); return nickText(L[(t.nk || 0) % L.length], l); };

/* 맞는 종목과 무게 */
export function weights(t) {
  const w = {}, off = new Set((t.n || []).flatMap(g => ACTG.find(x => x[0] === g)?.[2].map(a => a[0]) || []));
  t.p.forEach(k => PICS.find(p => p[0] === k)?.[3].forEach(a => { w[a] = (w[a] || 0) + 1; })); t.a.forEach(a => { w[a] = (w[a] || 0) + 1.2; });
  off.forEach(a => { delete w[a]; }); if (t.q.cold === -1) ['ski', 'aurora', 'glacier'].forEach(a => { if (!t.a.includes(a)) delete w[a]; });
  if (t.q.stair === -1) ['hike', 'climb'].forEach(a => { if (!t.a.includes(a)) delete w[a]; }); if (t.q.dawn === -1 && !t.a.includes('balloon')) delete w.balloon;
  return w;
}
/* 장소 화면 '확인할 것'에 붙는 한 줄(판정은 그대로) */
export function noteFor(t, { feel, rain, act, free }) {
  if (!t) return ''; const q = t.q;
  if (q.cold === -1 && feel != null && feel <= 0) return '추위를 싫음으로 고르셨습니다'; if (q.rain === -1 && rain > 0) return '비를 싫음으로 고르셨습니다';
  if (q.stair === -1 && ['hike', 'climb'].includes(act)) return '계단을 싫음으로 고르셨습니다'; if (q.dawn === -1 && act === 'balloon') return '새벽 출발을 싫음으로 고르셨습니다';
  if (q.fee === -1 && free) return '입장료 없는 곳입니다'; return '';
}

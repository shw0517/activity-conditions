/* 내 취향(12-24 대표 확정): 고른 풍경·활동·답 → 별칭, 맞는 곳 고르기, 장소 화면 한 줄.
   - 이 기기(localStorage nh:taste)에 저장하고, 로그인하면 계정에도 저장(account.js, 'gonogo:prefs'). 언제든 하나씩 바꿀 수 있음.
   - 안전 기준(판정)은 취향으로 바뀌지 않음. 추천 순서와 넣고 빼기에만 씀.
   - 답은 1 좋음(GO) · 0 보통(주의) · -1 싫음(NO-GO) */
const KEY = 'nh:taste';
const okT = t => (t && Array.isArray(t.p) && Array.isArray(t.a) && t.q && typeof t.q === 'object' ? t : null);
export const loadT = () => { try { return okT(JSON.parse(localStorage.getItem(KEY))); } catch { return null; } };
/* 계정에서 받은 취향을 이 기기에 놓음. 달라졌을 때만 화면에 알림 */
export const putT = t => { try { const s = okT(t) ? JSON.stringify(t) : null, was = localStorage.getItem(KEY); if (s === was) return; if (s) localStorage.setItem(KEY, s); else localStorage.removeItem(KEY); dispatchEvent(new Event('gonogo:taste')); } catch { /* 저장이 막힌 창 */ } };
export const saveT = t => { try { localStorage.setItem(KEY, JSON.stringify(t)); dispatchEvent(new Event('gonogo:prefs')); } catch { /* 저장이 막힌 창 */ } };
export const clearT = () => { try { localStorage.removeItem(KEY); dispatchEvent(new Event('gonogo:prefs')); } catch { /* */ } };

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
/* 질문 여섯(12-24 대표 '심리테스트처럼, 너 이거 할래? 는 직설적'): 상황을 주고 무엇을 할지 고름. 무엇을 재는지는 결과에서만 말함.
   [열쇠, 상황, 사진 장소, 결과 화면 이름, 답 셋 [값, 글](자리는 질문마다 다름), 결과 이유 { 1, -1 }] */
export const ASKS = [
  ['dawn', '내일 새벽, 이 하늘이 열기구로 가득 찬다고 합니다', 'w10e4695e', '해 뜨기 전 출발', [[1, '알람을 세 개 맞춥니다'], [0, '눈이 떠지면 나가 봅니다'], [-1, '사진으로 보내 달라고 합니다']], { 1: '알람을 세 개 맞추는 분이라 새벽에 뜨는 열기구를 넣었습니다', [-1]: '아침잠을 지키는 분이라 새벽에 출발하는 열기구는 뺐습니다' }],
  ['rain', '처음 온 골목을 걷는데 비가 쏟아집니다', 'w3a262eff', '우산 쓰고 걷는 길', [[0, '창가 자리 카페에 앉습니다'], [1, '우산을 사서 마저 걷습니다'], [-1, '남은 일정을 실내로 바꿉니다']], { 1: '비가 와도 마저 걷는 분이라 주의인 곳도 함께 보여 드립니다', [-1]: '비를 피하는 분이라 비 확률이 50% 미만인 곳을 먼저 보여 드립니다' }],
  ['stair', '절벽 위 전망대까지 계단은 20분, 셔틀은 30분을 기다립니다', 'wa565adb6', '숨이 차는 계단', [[-1, '아래에서 올려다봐도 충분합니다'], [0, '줄이 줄어드는지 지켜봅니다'], [1, '계단으로 먼저 올라갑니다']], { 1: '계단으로 먼저 올라가는 분이라 하이킹을 넣었습니다', [-1]: '걷는 힘을 아끼는 분이라 하이킹과 클라이밍은 뺐습니다' }],
  ['cold', '영하 10도의 한밤중, 창밖에 오로라가 뜹니다', 'w675f4417', '영하의 밤하늘', [[1, '겉옷부터 찾습니다'], [-1, '이불을 턱까지 올립니다'], [0, '창문에 붙어서 봅니다']], { 1: '영하에도 겉옷부터 찾는 분이라 오로라를 넣었습니다', [-1]: '따뜻한 이불을 고른 분이라 스키와 오로라는 뺐습니다' }],
  ['fly', '공항 전광판 앞, 어느 비행기든 타도 됩니다', 'w3d52d7d8', '열 시간 비행', [[0, '언젠가 가려고 적어 둔 도시'], [-1, '저녁이면 도착하는 가까운 도시'], [1, '이름도 처음 보는 먼 도시']], { 1: '이름도 처음 보는 도시를 고른 분이라 거리를 따지지 않았습니다', [-1]: '가까운 도시를 고른 분이라 5,000km 안쪽만 보여 드립니다' }],
  ['fee', '여행 마지막 날, 지갑에 돈이 조금 남았습니다', 'wb7b4b00a', '아껴 둔 입장권', [[-1, '그대로 집에 가져갑니다'], [1, '미뤄 둔 입장권을 삽니다'], [0, '맛있는 저녁을 먹습니다']], { 1: '미뤄 둔 입장권을 사는 분이라 성과 궁전을 넣었습니다', [-1]: '알뜰하게 다니는 분이라 입장료 없는 곳이 앞에 옵니다' }]];
export const ANS = [[1, 'GO', '좋음', 'g'], [0, '주의', '보통', 'h'], [-1, 'NO-GO', '싫음', 'x']];

/* 별칭: 앞말(답에서) + 뒷말(풍경·활동에서). 말마다 어순이 달라 사전이 아니라 여기서 다섯 언어를 만듦. [한, 영, 일, 중, 스] */
export const ADJ = {
  allg: ['지구를 앞마당으로 쓰는', 'who treats the planet as a backyard', '地球を庭だと思っている', '把地球当后院的', 'que tiene el planeta por patio'],
  allx: ['까다롭기로 소문난', 'who is famously picky', 'こだわりの強い', '出了名挑剔的', 'con fama de exigente'],
  wx1: ['비바람에도 웃는', 'who smiles through any storm', '雨風でも笑っている', '风里雨里都在笑的', 'que sonríe hasta con lluvia'],
  wx0: ['날씨 앱을 하루 열 번 보는', 'who checks the forecast ten times a day', '天気アプリを一日十回見る', '一天看十遍天气的', 'que mira el pronóstico diez veces al día'],
  body1: ['체력이 남아도는', 'with energy to spare', '体力があり余る', '体力用不完的', 'con energía de sobra'],
  body0: ['침대와 헤어지지 못한', 'who never quite left the bed', 'ベッドと別れられない', '和床分不开的', 'que nunca se despide de la cama'],
  far1: ['통 크게 떠나는', 'who travels big', '豪快に旅する', '出手大方的', 'que viaja a lo grande'],
  far0: ['적은 돈으로 멀리 웃는', 'who gets the most out of every coin', '少ない予算で大満足の', '花小钱玩得尽兴的', 'que disfruta mucho con poco'],
  cold1: ['영하에도 창문을 여는', 'who opens the window in the snow', '氷点下でも窓を開ける', '零下也要开窗的', 'que abre la ventana aunque nieve'],
  cold0: ['핫팩을 다섯 개 챙기는', 'who packs five hand warmers', 'カイロを五つ持ち歩く', '随身带五个暖宝宝的', 'que nunca suelta la manta'],
  rain1: ['비 오면 더 신나는', 'who cheers up when it rains', '雨が降るとはしゃぐ', '一下雨就兴奋的', 'que se anima cuando llueve'],
  rain0: ['맑은 날만 골라 떠나는', 'who only leaves under blue skies', '晴れの日だけ旅に出る', '只挑晴天出发的', 'que solo viaja con cielo azul'],
  dawn1: ['해보다 먼저 일어나는', 'who beats the sun out of bed', '太陽より先に起きる', '比太阳起得早的', 'que se levanta antes que el sol'],
  dawn0: ['조식 시간에 겨우 맞추는', 'who barely makes it to breakfast', '朝食にぎりぎり間に合う', '踩着点吃早餐的', 'que llega justo al desayuno'],
  stair1: ['계단 앞에서 웃는', 'who grins at a long staircase', '階段を見ると笑顔になる', '看到台阶就笑的', 'que sonríe ante las escaleras'],
  stair0: ['승강기부터 찾는', 'who looks for the elevator first', 'まずエレベーターを探す', '先找电梯的', 'que primero busca el ascensor'],
  fly1: ['지구 끝까지 가는', 'who flies anywhere', '地球の果てまで行く', '天涯海角都去的', 'que vuela adonde sea'],
  fly0: ['옆 동네도 여행이라 부르는', 'who calls the next town a trip', '隣町も旅と呼ぶ', '去隔壁镇也叫旅行的', 'que llama viaje a ir al pueblo de al lado'],
  fee1: ['여행지에서 지갑이 열리는', 'whose wallet opens on the road', '旅先で財布がゆるむ', '一旅行就舍得花钱的', 'que abre la cartera en cada viaje'],
  fee0: ['공짜 전망을 잘 찾는', 'with an eye for free views', '無料の絶景を見つける', '专找免费美景的', 'que siempre encuentra vistas gratis'],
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
  all: ['방랑자', 'Wanderer', '放浪の旅人', '漫游者', 'Trotamundos'] };
/* 서로 어긋나는 짝(추위를 못 참는 설원 질주자 등)은 만들지 않음 */
const BAD = { cold0: ['ski', 'aurora'], wx0: ['ski', 'aurora'], stair0: ['hike'], body0: ['hike', 'ski', 'bike', 'surf', 'balloon'], dawn0: ['balloon'], rain0: ['aqua'], fly0: ['aurora'], far0: ['aurora'], allx: ['all'] };
export const fits = (a, n) => !(BAD[a] || []).includes(n);
export const TOTAL = Object.keys(ADJ).reduce((s, a) => s + Object.keys(NOUN).filter(n => fits(a, n)).length, 0);
const LI = l => ({ en: 1, ja: 2, zh: 3, es: 4 }[String(l || 'ko').slice(0, 2)] || 0);
export const nickText = ([a, n], l) => { const i = LI(l), A = ADJ[a][i], N = NOUN[n][i]; return i === 1 || i === 4 ? `${N} ${A}` : i === 0 ? `${A} ${N}` : `${A}${N}`; };

/* 뒷말: 많이 고른 묶음. 활동은 직접 고른 것이라 같은 수면 활동이 먼저, 다섯 갈래 넘게 고르고 몰린 곳이 없으면 '방랑자' */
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
/* 이 답에 맞는 별칭들. 첫째로 정해 드림(12-24 대표 '고를 수 있는 별칭에는 메리트가 없다') */
export function nicks(t) {
  const A = adjs(t), N = nouns(t).slice(0, 3), o = [];
  for (const n of N) for (const a of A) if (fits(a, n)) o.push([a, n]);
  if (!o.length) o.push(['calm', N[0]]); return o.slice(0, 12);
}
export const nickOf = (t, l) => nickText(nicks(t)[0], l);

/* 별칭의 뒷말을 만든 종목(12-25 점검 32번): '바닷속 탐험가'면 스노클링·다이빙이 추천 첫 줄에 오게 */
export const mainActs = t => { const n = nicks(t)[0][1]; return [...new Set([...t.a.filter(a => ANOUN[a] === n), ...t.p.flatMap(k => { const p = PICS.find(x => x[0] === k); return p?.[2] === n ? p[3] : []; })])]; };
/* 추천마다 붙는 이유 한 줄: 직접 고른 활동 → 고른 풍경 → 답 */
export const whyAct = (t, a) => { const n = t.a.includes(a) ? AN[a] : t.p.map(k => PICS.find(p => p[0] === k)).find(p => p?.[3].includes(a))?.[1] || ASKS.find(x => t.q[x[0]] === 1 && PLUS[x[0]] === a)?.[3]; if (!n) return ''; const c = n.charCodeAt(n.length - 1), b = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 > 0 : /[BPMNL]$/.test(n); return `${n}${b ? '을' : '를'} 고르셔서 추천합니다`; };
/* 맞는 종목과 무게. 사진이나 활동에서 직접 고른 것은 답 때문에 빠지지 않고, 답에서 읽힌 성향은 종목을 하나씩 더함 */
export const chose = t => new Set([...t.a, ...t.p.flatMap(k => PICS.find(p => p[0] === k)?.[3] || [])]);
const PLUS = { dawn: 'balloon', stair: 'hike', cold: 'aurora', fee: 'castle' }, MINUS = { dawn: ['balloon'], stair: ['hike', 'climb'], cold: ['ski', 'aurora', 'glacier'] };
export function weights(t) {
  const w = {}, off = new Set((t.n || []).flatMap(g => ACTG.find(x => x[0] === g)?.[2].map(a => a[0]) || [])), C = chose(t);
  t.p.forEach(k => PICS.find(p => p[0] === k)?.[3].forEach(a => { w[a] = (w[a] || 0) + 1; })); t.a.forEach(a => { w[a] = (w[a] || 0) + 1.2; });
  for (const [k, a] of Object.entries(PLUS)) if (t.q[k] === 1) w[a] = (w[a] || 0) + .6;
  off.forEach(a => { delete w[a]; }); for (const [k, L] of Object.entries(MINUS)) if (t.q[k] === -1) L.forEach(a => { if (!C.has(a)) delete w[a]; });
  return w;
}
/* 결과 화면의 이유: 실제로 넣고 뺀 것만 말함 */
export function whys(t) {
  const C = chose(t), w = weights(t), o = [];
  for (const [k, , , , , y] of ASKS) { const v = t.q[k]; if (!v) continue; if (v === 1 && PLUS[k] && !w[PLUS[k]]) continue; if (v === -1 && MINUS[k]?.some(a => C.has(a))) continue; o.push(y[v]); }
  return o;
}
/* 장소 화면 '확인할 것'에 붙는 한 줄(판정은 그대로) */
export function noteFor(t, { feel, rain, act, free }) {
  if (!t) return ''; const q = t.q;
  if (q.cold === -1 && feel != null && feel <= 0) return '추위를 피하는 취향과는 맞지 않습니다'; if (q.rain === -1 && rain > 0) return '비를 피하는 취향과는 맞지 않습니다';
  if (q.stair === -1 && ['hike', 'climb'].includes(act)) return '계단을 피하는 취향과는 맞지 않습니다'; if (q.dawn === -1 && act === 'balloon') return '아침잠을 지키는 취향과는 맞지 않습니다';
  if (q.fee === -1 && free) return '입장료 없는 곳입니다'; return '';
}

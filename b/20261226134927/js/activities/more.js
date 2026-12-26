// 준비 중이던 8종목의 관문식 판정. 기준값은 처음 잡은 값(초기값)이고, 종목 경험자 기준으로 고친다.
// 법·규정 판단은 하지 않는다. 규정이 걸리는 부분은 "확인 필요"로만 알린다.
import { sunAlt } from '../engine/astro.js?v=20261226134927';
import { dirName } from './diving.js?v=20261226134927';
import { spec } from '../gear.js?v=20261226134927';
import { th } from '../engine/skill.js?v=20261226134927';
import { suitAdvice, waterFeel, shoreWind, tideTalk } from '../engine/sea.js?v=20261226134927';

const f0 = x => (x == null ? '-' : Math.round(x));
const f1 = x => (x == null ? '-' : x.toFixed(1));
const lvBy = (x, [a, b, c]) => (x == null ? 0 : x <= a ? 0 : x <= b ? 1 : x <= c ? 2 : 3);

// 공통 날씨 관문: 비·뇌우(·눈)
function weather({ v, i }, { rainBlock = 0.5, rainWarn = 0.1, snow = false } = {}) {
  const out = [], r = v.rain[i] ?? 0, p = v.pop[i] ?? 0;
  const rl = r >= rainBlock ? 3 : r >= rainWarn || p >= 60 ? 2 : p >= 30 ? 1 : 0;
  out.push({ level: rl, label: '강수', value: `시간당 ${f1(r)}mm, 확률 ${f0(p)}%`, effect: rl >= 3 ? '비가 예보된 시간입니다.' : rl === 2 ? '비가 올 수 있습니다. 출발 전 다시 확인이 필요합니다.' : '강수 영향이 작습니다.' });
  if ([95, 96, 99].includes(v.wcode[i])) out.push({ level: 3, label: '뇌우', value: '예보됨', effect: '낙뢰 위험이 있습니다.' });
  if (snow && (v.snow?.[i] ?? 0) > 0) out.push({ level: 2, label: '눈', value: `시간당 ${f1(v.snow[i])}cm`, effect: '길이 미끄럽고 시야가 줄어듭니다.' });
  return out;
}
const daylight = ({ ms, place }) => sunAlt(ms, place.lat, place.lon) > -0.8;

const mk = (o) => ({ ready: true, needsSea: false, short: o.name, ...o });

export const drone = mk({
  id: 'drone', name: '드론', icon: 'drone', window: { from: 6, to: 19 },
  verdicts: ['비행 가능 · 적기', '비행 가능', '비행 주의', '비행 불가'],
  gates: [
    { id: 'weather', name: '날씨', eval: c => {
      const o = weather(c, { rainBlock: 0.1, rainWarn: 0.05 });
      const vis = c.v.vis[c.i]; if (vis != null && vis < 3000) o.push({ level: 3, label: '시정', value: `${f1(vis / 1000)}km`, effect: '눈으로 기체를 계속 보기 어렵습니다.' });
      return o; } },
    { id: 'wind', name: '바람', eval: ({ v, i }) => {
      const w = v.wind120?.[i] ?? v.wind[i], g = v.gust[i];
      const mine = spec('drone', 'drone', 'wind_ms'), L = mine?.value || 10;
      const o = [{ level: lvBy(w, [L * 0.5, L * 0.75, L]), num: w, lim: [L * 0.5, L * 0.75, L].map(x => +x.toFixed(1)), unit: 'm/s', label: '120m 바람', value: `${f1(w)}m/s, ${dirName(v.windDir120?.[i])}풍`,
        effect: (mine ? `내 기체(${mine.name}) 최대 풍속 저항 ${f1(L)}m/s 기준입니다. ` : '기체를 등록하면 그 기체의 최대 풍속 저항으로 판정합니다(지금은 10m/s 기준). ') + '맞바람 귀환 시 배터리가 빨리 닳습니다.' }];
      const G = th('drone', [12, 15]);
      if (g >= G[0]) o.push({ level: g >= G[1] ? 3 : 2, label: '돌풍', value: `${f1(g)}m/s(지상)`, effect: '이착륙 때 기체가 밀릴 수 있습니다. 바닷가는 돌아오는 길이 맞바람이면 배터리가 먼저 떨어집니다.' });
      return o; } },
    { id: 'ops', name: '비행 여건', eval: c => {
      const o = [];
      if (!daylight(c)) o.push({ level: 3, label: '일광', value: '해가 진 뒤', effect: '한국은 일몰 후~일출 전 비행이 원칙적으로 금지이고 특별비행승인이 있어야 합니다(시행규칙 제310조). 다른 나라는 그 나라 규정을 확인하십시오.' });
      const t = c.v.temp[c.i]; if (t != null && t < 0) o.push({ level: 1, label: '기온', value: `${f1(t)}°C`, effect: '배터리 성능이 떨어져 비행 시간이 줄어듭니다.' });
      o.push({ level: 0, label: '비행 구역', value: '확인 필요', effect: '비행 금지·제한 구역과 승인 필요 여부는 아래 "내 상황이면 신청이 필요할까?"에서 고르면 알려줍니다. 위치 판정은 드론원스톱 지도에서 하십시오.' });
      return o; } },
  ],
  criteria: [
    { label: '120m 바람', text: '내 기체 최대 풍속 저항(없으면 10m/s)의 50%부터 보통, 75%부터 주의, 100% 넘으면 비권장' },
    { label: '지상 돌풍', unit: 'm/s', steps: [12, 12, 15], scaled: true },
    { label: '강수·시정', text: '시간당 0.1mm 이상 비, 시정 3km 미만이면 비권장', note: '실력과 상관없이 같음' },
    { label: '일광', text: '해가 지면 비권장(야간은 별도 승인)', note: '실력과 상관없이 같음' },
  ],
  charts: [{ key: 'wind120', label: '120m 바람', unit: 'm/s', max: 14, lines: [5, 8, 10] }, { key: 'gust', label: '돌풍(지상)', unit: 'm/s', max: 18, lines: [12, 15] }, { key: 'rain', label: '강수', unit: 'mm/h', max: 2, lines: [0.1], bars: true }, { key: 'temp', label: '기온(배터리)', unit: '°C', max: 35, lines: [0, 10] }, { key: 'vis', label: '시정', unit: 'm', max: 30000, lines: [3000, 5000] }],
});

export const skydive = mk({
  id: 'skydive', name: '스카이다이빙', icon: 'parachute', window: { from: 8, to: 18 },
  verdicts: ['점프 가능 · 적기', '점프 가능', '점프 주의', '점프 불가'],
  gates: [
    { id: 'weather', name: '날씨', eval: c => weather(c) },
    { id: 'cloud', name: '구름', eval: ({ v, i }) => {
      const lo = v.cloudLow[i], all = v.cloud[i];
      return [{ level: lvBy(lo, [20, 40, 60]), num: lo, lim: [20, 40, 60], unit: '%', label: '낮은 구름', value: `${f0(lo)}% (전체 ${f0(all)}%)`, effect: '낮은 구름이 많으면 이탈 고도와 착륙장을 눈으로 확인하기 어렵습니다.' }]; } },
    { id: 'upper', name: '상층 바람', eval: ({ v, i }) => [
      { level: lvBy(v.wind850?.[i], th('skydive', [10, 15, 20])), label: '약 1.5km 바람', value: `${f1(v.wind850?.[i])}m/s`, effect: '캐노피 비행 고도의 바람입니다. 강하면 착륙장에서 멀리 밀립니다.' },
      { level: lvBy(v.wind700?.[i], th('skydive', [15, 22, 30])), label: '약 3km 바람', value: `${f1(v.wind700?.[i])}m/s`, effect: '자유낙하 중 표류와 이탈 지점 선정에 영향을 줍니다.' }] },
    { id: 'ground', name: '지상풍', eval: ({ v, i }) => {
      const o = [{ level: lvBy(v.wind[i], th('skydive', [5, 7, 9])), num: v.wind[i], lim: th('skydive', [5, 7, 9]), unit: 'm/s', label: '지상 바람', value: `${f1(v.wind[i])}m/s`, effect: '착륙 속도와 착지 안정성에 영향을 줍니다.' }];
      if (v.gust[i] >= 10) o.push({ level: v.gust[i] >= 12 ? 3 : 2, label: '돌풍', value: `${f1(v.gust[i])}m/s`, effect: '착륙 직전 캐노피가 흔들릴 수 있습니다.' });
      return o; } },
  ],
  criteria: [
    { label: '낮은 구름', unit: '%', steps: [20, 40, 60] },
    { label: '약 1.5km 바람', unit: 'm/s', steps: [10, 15, 20], scaled: true },
    { label: '약 3km 바람', unit: 'm/s', steps: [15, 22, 30], scaled: true },
    { label: '지상 바람', unit: 'm/s', steps: [5, 7, 9], scaled: true },
    { label: '지상 돌풍', text: '10m/s부터 주의, 12m/s부터 비권장' },
  ],
  charts: [{ key: 'cloudLow', label: '낮은 구름', unit: '%', max: 100, lines: [20, 40, 60] }, { key: 'wind850', label: '약 1.5km 바람', unit: 'm/s', max: 25, lines: [10, 15, 20] }, { key: 'wind700', label: '약 3km 바람', unit: 'm/s', max: 30, lines: [15, 20] }, { key: 'wind', label: '지상 바람', unit: 'm/s', max: 12, lines: [5, 7, 9] }, { key: 'gust', label: '지상 돌풍', unit: 'm/s', max: 18, lines: [10, 13] }, { key: 'cloud', label: '전체 구름', unit: '%', max: 100, lines: [50, 80] }],
});

export const aviation = mk({
  id: 'aviation', name: '경비행기', icon: 'airplane-tilt', window: { from: 6, to: 19 },
  verdicts: ['비행 가능 · 적기', '비행 가능', '비행 주의', '비행 불가'],
  gates: [
    { id: 'weather', name: '날씨', eval: c => weather(c, { rainBlock: 2, rainWarn: 0.5 }) },
    { id: 'vfr', name: '시정·구름', eval: ({ v, i }) => {
      const vis = v.vis[i];
      return [
        { level: vis == null ? 0 : vis < 5000 ? 3 : vis < 8000 ? 2 : vis < 10000 ? 1 : 0, label: '시정', value: `${f1((vis ?? 0) / 1000)}km`, effect: '시계비행은 시정 기준을 넘어야 합니다. 기준은 공역마다 다르니 공식 기상을 확인하십시오.' },
        { level: lvBy(v.cloudLow[i], [25, 50, 75]), label: '낮은 구름', value: `${f0(v.cloudLow[i])}%`, effect: '낮은 구름이 많으면 운고가 낮을 수 있습니다. METAR의 운고를 확인하십시오.' }]; } },
    { id: 'wind', name: '바람', eval: ({ v, i }) => [
      { level: lvBy(v.wind[i], th('aviation', [5, 8, 10])), num: v.wind[i], lim: th('aviation', [5, 8, 10]), unit: 'm/s', label: '지상 바람', value: `${f1(v.wind[i])}m/s, ${dirName(v.windDir[i])}풍`, effect: '활주로 방향과의 각도로 측풍 성분이 정해집니다. 계산·시뮬레이션 칸에서 측풍 성분을 계산할 수 있습니다.' },
      ...((ac => ac ? [{ level: v.wind[i] * 1.944 > ac.value ? 2 : 0, label: '내 기종', value: `${ac.name}, 측풍 한계 ${ac.value}kt (지금 바람 ${f1(v.wind[i] * 1.944)}kt)`, effect: v.wind[i] * 1.944 > ac.value ? '바람 전체가 측풍 한계를 넘습니다. 활주로 방향으로 측풍 성분을 계산하십시오.' : '바람이 모두 옆바람이어도 한계 안쪽입니다.' }] : [])(spec('aviation', 'aircraft', 'xwind_kt'))),
      ...(v.gust[i] >= 12 ? [{ level: v.gust[i] >= 15 ? 3 : 2, label: '돌풍', value: `${f1(v.gust[i])}m/s`, effect: '이착륙 때 속도 관리가 어렵습니다.' }] : [])] },
  ],
  criteria: [
    { label: '시정', text: '10km 미만 보통, 8km 미만 주의, 5km 미만 비권장(공식 기상 확인 필수)' },
    { label: '낮은 구름', unit: '%', steps: [25, 50, 75] },
    { label: '지상 바람', unit: 'm/s', steps: [5, 8, 10], scaled: true, note: '내 기종 측풍 한계를 넣으면 따로 비교' },
    { label: '돌풍', text: '12m/s부터 주의, 15m/s부터 비권장' },
  ],
  charts: [{ key: 'vis', label: '시정', unit: 'm', max: 30000, lines: [5000, 8000] }, { key: 'cloudLow', label: '낮은 구름', unit: '%', max: 100, lines: [25, 50, 75] }, { key: 'wind', label: '지상 바람', unit: 'm/s', max: 14, lines: [5, 8, 10] }, { key: 'gust', label: '돌풍', unit: 'm/s', max: 20, lines: [8, 12] }, { key: 'rain', label: '강수', unit: 'mm/h', max: 4, lines: [0.5, 2], bars: true }, { key: 'cloudMid', label: '중간 구름', unit: '%', max: 100, lines: [50, 80] }],
});

export const surf = mk({
  id: 'surf', name: '서핑', icon: 'waves', needsSea: true, window: { from: 5, to: 19 },
  verdicts: ['서핑 가능 · 적기', '서핑 가능', '서핑 주의', '서핑 불가'],
  gates: [
    { id: 'weather', name: '날씨', eval: c => weather(c, { rainBlock: 5, rainWarn: 1 }) },
    { id: 'wave', name: '파도', eval: ({ v, i }) => {
      const h = v.swell?.[i] ?? v.wave?.[i], p = v.swellPeriod?.[i];
      if (h == null) return [{ level: 1, label: '파도 자료', value: '없음', effect: '이 지점은 바다 자료가 없습니다.' }];
      const T = th('surf', [2.0, 3]), lv = h < 0.3 ? 3 : h < 0.6 ? 1 : h <= T[0] ? 0 : h <= T[1] ? 2 : 3;
      return [
        { level: lv, label: '너울', value: `${f1(h)}m, ${dirName(v.swellDir?.[i])}쪽에서`, effect: h < 0.3 ? '탈 만한 파도가 거의 없습니다.' : h > T[1] ? '고른 실력 기준으로 위험한 크기입니다.' : h > T[0] ? '고른 실력 기준으로 큰 파도입니다.' : '탈 만한 크기입니다. 스팟이 그 방향으로 열려 있어야 합니다.' },
        { level: p == null ? 0 : p < 5 ? 2 : p < 6 ? 1 : 0, label: '주기', value: `${f0(p)}초`, effect: p == null ? '' : p < 5 ? '주기 5초 미만은 힘이 약하고 흐트러져 타는 재미가 적습니다.' : p < 6 ? '강습·연습용으로 탈 만한 주기입니다.' : p < 10 ? '정돈된 파도가 들어오는 주기입니다(6~9초는 중급까지 무난).' : '주기 10초 이상은 힘이 세고 조류(이안류)가 강해질 수 있습니다. 초보는 조심하십시오.' }]; } },
    { id: 'wind', name: '바람', eval: ({ v, i, place }) => {
      const w = v.wind[i], sh = shoreWind(place, v.windDir[i], w);
      let lv = lvBy(w, th('surf', [4, 7, 10]));
      if (sh === 'off' && w < 8) lv = Math.max(0, lv - 1);
      if (sh === 'on' && w >= 3) lv = Math.min(3, lv + 1);
      const o = [{ level: lv, num: w, lim: th('surf', [4, 7, 10]), unit: 'm/s', label: '바람', value: `${f1(w)}m/s, ${dirName(v.windDir[i])}풍${sh === 'off' ? ' · 육지에서 부는 바람' : sh === 'on' ? ' · 바다에서 부는 바람' : ''}`,
        effect: sh === 'off' ? '육지에서 바다로 부는 바람(오프쇼어)이라 파도 면이 깨끗해집니다.'
          : sh === 'on' ? '바다에서 육지로 부는 바람(온쇼어)이라 파도가 흐트러지고 거칠어집니다.'
          : '육지에서 바다로 부는 바람(오프쇼어)이면 파도가 깨끗해지고, 바다에서 부는 바람이면 흐트러집니다. 스팟 방향과 비교하십시오.' }];
      const sst = v.sst?.[i];
      if (sst != null) o.push({ level: 0, label: '수온', value: `${f1(sst)}°C`, effect: `${waterFeel(sst)} 일반 안내로는 ${suitAdvice(sst, 'surf')} 정도입니다(체질·바람에 따라 다름).` });
      return o; } },
  ],
  criteria: [
    { label: '너울 높이', text: '0.3m 미만은 탈 파도가 없음(비권장), 0.6m 미만은 보통. 위쪽 한계는 아래 표' },
    { label: '큰 파도', unit: 'm', steps: [2.0, 2.0, 3], scaled: true, note: '초보는 1.5m부터 주의' },
    { label: '주기', text: '5초 미만 주의, 5~6초 강습용, 6~9초 중급까지 무난, 10초 이상 조류 주의' },
    { label: '바람', unit: 'm/s', steps: [4, 7, 10], scaled: true, note: '육지에서 부는 바람이면 한 단계 좋게, 바다에서 불면 한 단계 나쁘게' },
    { label: '강수', text: '비는 판정에 크게 넣지 않음(뇌우는 비권장)' },
  ],
  charts: [{ key: 'swell', label: '너울', unit: 'm', max: 3, lines: [0.3, 0.6, 2, 3], heat: false }, { key: 'swellPeriod', label: '주기', unit: '초', max: 16, lines: [6, 9], invert: true }, { key: 'wind', label: '바람', unit: 'm/s', max: 14, lines: [4, 7, 10] }, { key: 'wave', label: '파도(전체)', unit: 'm', max: 3, lines: [1, 2] }, { key: 'sst', label: '수온', unit: '°C', max: 30, lines: [15, 20], heat: false }],
});

export const paraglide = mk({
  id: 'paraglide', name: '패러글라이딩', icon: 'wind', window: { from: 8, to: 18 },
  verdicts: ['비행 가능 · 적기', '비행 가능', '비행 주의', '비행 불가'],
  gates: [
    { id: 'weather', name: '날씨', eval: c => { const o = weather(c, { rainBlock: 0.1, rainWarn: 0.05 });
      const cape = c.v.cape?.[c.i]; if (cape != null && cape > 1500) o.push({ level: 3, label: '대기 불안정', value: `CAPE ${f0(cape)}`, effect: '적란운이 발달할 수 있습니다. 구름에 빨려 올라갈 위험이 있습니다.' });
      return o; } },
    { id: 'wind', name: '바람', eval: ({ v, i }) => {
      const w = v.wind[i], g = v.gust[i];
      const P = th('paraglide', [6, 8]), o = [{ level: w < 1.5 ? 1 : w <= P[0] ? 0 : w <= P[1] ? 2 : 3, num: w, lim: [P[0], P[0], P[1]], unit: 'm/s', label: '이륙장 바람', value: `${f1(w)}m/s, ${dirName(v.windDir[i])}풍`, effect: '이륙장 방향과 맞는 바람이어야 합니다. 너무 약하면 이륙이 어렵고 강하면 위험합니다.' }];
      if (g - w >= 6) o.push({ level: 2, label: '돌풍 차', value: `평균 ${f1(w)}, 돌풍 ${f1(g)}m/s`, effect: '바람이 들쭉날쭉해 날개가 접힐 수 있습니다.' });
      o.push({ level: lvBy(v.wind850?.[i], th('paraglide', [8, 12, 16])), label: '상층 바람', value: `${f1(v.wind850?.[i])}m/s(약 1.5km)`, effect: '높이 올라갔을 때 뒤로 밀릴 수 있습니다.' });
      return o; } },
    { id: 'thermal', name: '열기류', eval: ({ v, i }) => {
      const cape = v.cape?.[i] ?? 0;
      return [{ level: 0, label: '열기류', value: cape < 100 ? '약함' : cape < 800 ? '좋음' : '강함', effect: cape < 100 ? '오래 떠 있기 어려울 수 있습니다.' : cape < 800 ? '상승 기류를 기대할 수 있습니다.' : '상승이 강해 거칠 수 있습니다.' }]; } },
  ],
  criteria: [
    { label: '이륙장 바람', unit: 'm/s', steps: [6, 6, 8], scaled: true, note: '1.5m/s 미만도 이륙이 어려워 보통' },
    { label: '돌풍 차', text: '돌풍이 평균보다 6m/s 이상 크면 주의' },
    { label: '상층 바람(약 1.5km)', unit: 'm/s', steps: [8, 12, 16], scaled: true },
    { label: '대기 불안정', text: 'CAPE 1500 넘으면 비권장(적란운)' },
  ],
  charts: [{ key: 'wind', label: '이륙장 바람', unit: 'm/s', max: 12, lines: [6, 8] }, { key: 'gust', label: '돌풍', unit: 'm/s', max: 18, lines: [8, 12] }, { key: 'wind850', label: '상층 바람', unit: 'm/s', max: 20, lines: [8, 12, 16] }, { key: 'cape', label: '대기 불안정(CAPE)', unit: '', max: 2000, lines: [100, 800, 1500] }, { key: 'cloudLow', label: '낮은 구름', unit: '%', max: 100, lines: [40, 70] }, { key: 'rain', label: '강수', unit: 'mm/h', max: 3, lines: [0.1], bars: true }],
});

const hikeGust = ({ v, i }) => v.gust[i] >= th('hike', [10, 15, 20])[1], hikeCold = ({ v, i }) => (v.feels?.[i] ?? v.temp[i]) < -10;
export const hike = mk({
  id: 'hike', name: '등산', icon: 'mountains', window: { from: 5, to: 18 },
  verdicts: ['산행 가능 · 적기', '산행 가능', '산행 주의', '산행 불가'],
  gates: [
    { id: 'weather', name: '날씨', /* 12-26 뮤즈·피클·Fable: 눈·돌풍·추위가 한꺼번에 주의인데도 '주의'로만 나오던 것(한라산 0/4 통과).
         눈이 시간당 1cm를 넘거나, 눈·돌풍·추위 가운데 둘이 '주의' 선을 넘어 겹치면 산행 불가 */
      eval: c => weather(c, { rainBlock: 5, rainWarn: 1, snow: true }).map(r => (r.label === '눈' && (c.v.snow[c.i] >= 1 || (c.v.snow[c.i] >= .5 && (hikeGust(c) || hikeCold(c)))) ? { ...r, level: 3 } : r)) },
    { id: 'wind', name: '바람', eval: ({ v, i }) => [{ level: hikeGust({ v, i }) && hikeCold({ v, i }) ? 3 : lvBy(v.gust[i], th('hike', [10, 15, 20])), num: v.gust[i], lim: th('hike', [10, 15, 20]), unit: 'm/s', label: '돌풍', value: `${f1(v.gust[i])}m/s(지상 기준)`, effect: '능선과 정상은 지상보다 바람이 훨씬 강합니다.' }] },
    { id: 'temp', name: '기온', eval: ({ v, i }) => {
      const f = v.feels?.[i] ?? v.temp[i];
      const lv = f < -20 ? 3 : f < -10 ? 2 : f < 0 ? 1 : f > 33 ? 2 : 0;
      return [{ level: lv, label: '체감온도', value: `${f1(f)}°C(산 아래 기준)`, effect: '고도가 100m 오를 때마다 대략 0.6°C 낮아집니다. 정상은 더 춥습니다.' }]; } },
  ],
  criteria: [
    { label: '돌풍(지상)', unit: 'm/s', steps: [10, 15, 20], scaled: true, note: '능선·정상은 이보다 훨씬 셈' },
    { label: '체감온도', text: '0°C 미만 보통, -10°C 미만 주의, -20°C 미만 비권장, 33°C 넘으면 주의' },
    { label: '강수', text: '시간당 5mm 이상 비권장, 1mm부터 주의, 눈은 주의이고 시간당 1cm부터 비권장' },
  ],
  charts: [{ key: 'feels', label: '체감온도', unit: '°C', max: 35, lines: [0] }, { key: 'gust', label: '돌풍', unit: 'm/s', max: 25, lines: [10, 15, 20] }, { key: 'rain', label: '강수', unit: 'mm/h', max: 6, lines: [1, 5], bars: true }, { key: 'temp', label: '기온(산 아래 기준)', unit: '°C', max: 35, lines: [0] }, { key: 'vis', label: '시정(안개)', unit: 'm', max: 30000, lines: [1000, 5000] }, { key: 'pop', label: '강수 확률', unit: '%', max: 100, lines: [30, 60] }],
});

export const fishing = mk({
  id: 'fishing', name: '낚시', icon: 'fish', needsSea: true, window: { from: 4, to: 21 },
  verdicts: ['출조 가능 · 적기', '출조 가능', '출조 주의', '출조 불가'],
  gates: [
    { id: 'weather', name: '날씨', eval: c => weather(c, { rainBlock: 5, rainWarn: 1 }) },
    { id: 'sea', name: '바다', eval: ({ v, i, place }) => {
      const o = [
        { level: lvBy(v.wave?.[i], th('fishing', [1, 1.5, 2.5])), num: v.wave?.[i], lim: th('fishing', [1, 1.5, 2.5]), unit: 'm', label: '파도', value: `${f1(v.wave?.[i])}m`, effect: '갯바위와 방파제는 너울에 휩쓸릴 위험이 있습니다.' },
        { level: lvBy(v.wind[i], th('fishing', [6, 9, 12])), num: v.wind[i], lim: th('fishing', [6, 9, 12]), unit: 'm/s', label: '바람', value: `${f1(v.wind[i])}m/s(돌풍 ${f1(v.gust[i])}), ${dirName(v.windDir[i])}풍`, effect: '채비 조작과 선상 흔들림에 영향을 줍니다.' }];
      if (place?.fresh) { o.shift(); o.push({ level: 0, label: '물', value: '민물(강·호수)', effect: '바다가 아니어서 파도·물때는 판정하지 않습니다. 비가 많이 온 뒤에는 강물이 불고 흐려지니 현지 수위 안내를 확인하십시오.' }); return o; }   // 민물(12-10): 파도 항목 빼기
      if (shoreWind(place, v.windDir[i], v.wind[i]) === 'on' && v.wind[i] >= 5) o.push({ level: 2, label: '바다에서 부는 바람', value: `${dirName(v.windDir[i])}풍`, effect: '파도가 방파제와 갯바위로 밀려옵니다. 너울성 파도가 넘칠 수 있으니 낮은 자리는 피하십시오.' });
      return o; } },
    { id: 'tide', name: '물때·수온', eval: c => { const { v, i } = c;
      const o = [];
      if (v.tide?.[i] != null) { const tt = tideTalk(c.data, c.i);
        o.push({ level: 0, label: '물때', value: tt ? tt.when : `${f1(v.tide[i])}m(평균 해수면 기준)`, effect: '물이 들고 나는 시간(만조·간조 전후)에 입질이 몰리는 경우가 많습니다. ' + (tt ? tt.act : '') }); }
      if (v.sst?.[i] != null) o.push({ level: 0, label: '수온', value: `${f1(v.sst[i])}°C`, effect: '어종마다 활발한 수온이 다릅니다.' });
      return o; } },
  ],
  criteria: [
    { label: '파도', unit: 'm', steps: [1, 1.5, 2.5], scaled: true },
    { label: '바람(평균)', unit: 'm/s', steps: [6, 9, 12], scaled: true, note: '바다에서 부는 바람 5m/s 이상이면 방파제 주의' },
    { label: '강수', text: '시간당 5mm 이상 비권장, 1mm부터 주의' },
  ],
  charts: [{ key: 'wave', label: '파도', unit: 'm', max: 3, lines: [1, 1.5, 2.5] }, { key: 'wind', label: '바람', unit: 'm/s', max: 15, lines: [6, 9, 12] }, { key: 'tide', label: '조위', unit: 'm', max: 3, lines: [] }, { key: 'sst', label: '수온', unit: '°C', max: 30, lines: [] }, { key: 'rain', label: '강수', unit: 'mm/h', max: 4, lines: [1], bars: true }],
});

export const camping = mk({
  id: 'camping', name: '캠핑', icon: 'tent', window: { from: 17, to: 9 },
  verdicts: ['캠핑 가능 · 적기', '캠핑 가능', '캠핑 주의', '캠핑 불가'],
  gates: [
    { id: 'weather', name: '날씨', eval: c => weather(c, { rainBlock: 8, rainWarn: 1, snow: true }) },
    { id: 'wind', name: '바람', eval: ({ v, i, place }) => {
      const coast = place.sea === true || place.seaward != null;
      return [{ level: Math.min(3, lvBy(v.gust[i], th('camping', [8, 13, 18])) + (coast && v.gust[i] >= 6 ? 1 : 0)), num: v.gust[i], lim: th('camping', [8, 13, 18]), unit: 'm/s', label: '돌풍', value: `순간 ${f1(v.gust[i])}m/s (평균 ${f1(v.wind[i])}m/s)`,
        effect: '판정은 평균이 아니라 순간 돌풍으로 합니다. 예보 평균 8m/s여도 돌풍은 10m/s를 쉽게 넘습니다. 텐트와 타프가 흔들리거나 날릴 수 있으니 팩과 스트링을 보강하십시오.' + (coast ? ' 바닷가·섬은 내륙보다 바람이 세서 한 단계 엄격하게 봅니다.' : '') }]; } },
    { id: 'night', name: '밤 기온', eval: ({ v, i }) => {
      const t = v.temp[i], sp = v.dewSpread[i], bag = spec('camping', 'bag', 'comfort_c');
      const o = [bag
        ? { level: t < bag.value - 5 ? 3 : t < bag.value ? 2 : 0, label: '기온', value: `${f1(t)}°C · 내 침낭 컴포트 ${bag.value}°C`, effect: t < bag.value ? '내 침낭이 편안한 온도보다 춥습니다. 보온을 보강하십시오.' : '내 침낭으로 편안한 범위입니다.' }
        : { level: t < -10 ? 2 : t < 0 ? 1 : 0, label: '기온', value: `${f1(t)}°C`, effect: '침낭과 매트의 보온 등급과 비교하십시오. 장비 칸에 침낭을 등록하면 그 온도로 판정합니다.' }];
      if (sp != null && sp <= 2) o.push({ level: 1, label: '결로', value: `기온-이슬점 ${f1(sp)}°`, effect: '텐트 안쪽에 물이 맺힐 수 있습니다. 환기를 해 두십시오.' });
      return o; } },
  ],
  criteria: [
    { label: '순간 돌풍', unit: 'm/s', steps: [8, 13, 18], scaled: true, note: '평균 풍속이 아니라 돌풍 기준. 바닷가·섬은 한 단계 엄격' },
    { label: '밤 기온', text: '침낭 컴포트 온도보다 낮으면 주의, 5°C 넘게 낮으면 비권장(침낭 미등록: 0°C 미만 보통, -10°C 미만 주의)' },
    { label: '강수', text: '시간당 8mm 이상 비권장, 1mm부터 주의' },
  ],
  charts: [{ key: 'temp', label: '기온', unit: '°C', max: 30, lines: [0] }, { key: 'gust', label: '돌풍', unit: 'm/s', max: 22, lines: [8, 13, 18] }, { key: 'rain', label: '강수', unit: 'mm/h', max: 10, lines: [1, 8], bars: true }, { key: 'dewSpread', label: '기온-이슬점(결로)', unit: '°C', max: 10, lines: [2], invert: true }, { key: 'feels', label: '체감온도', unit: '°C', max: 30, lines: [0] }, { key: 'cloud', label: '구름(별 보기)', unit: '%', max: 100, lines: [30, 70] }],
});

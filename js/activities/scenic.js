// 구경 판정(12-20 대표 '예전 화면·엔진을 그대로 쓰고 구경 종목을 추가'): 새 지도 장소(3만 8천 곳) 중 구경하는 곳.
// 기준 숫자: reports/GONOGO 구경·활동 판정 기준표 (2026-12-20) — 비·천둥·체감·바람의 '불가'선은 기상청 특보 기준, 적기·가능 선은 경험칙(표에 〔경험칙〕 표시).
// 활동 목록(ACTIVITIES, 종목 칩·활동 탭)에는 안 넣고 activityById 로만 찾음 — 여행자 화면을 어지럽히지 않게.
import { sunAlt } from '../engine/astro.js?v=20261223003825';

const f0 = x => (x == null ? '-' : Math.round(x));
const f1 = x => (x == null ? '-' : x.toFixed(1));
const mk = o => ({ ready: true, needsSea: false, scenic: true, short: o.name, ...o });

// 공통: 비·천둥(기준표 '공통 > 비·번개')
function weather({ v, i }) {
  const out = [], r = v.rain[i] ?? 0, p = v.pop[i] ?? 0;
  const rl = r >= 0.5 ? 3 : r >= 0.1 || p >= 60 ? 2 : p >= 30 ? 1 : 0;
  out.push({ level: rl, label: '강수', value: `시간당 ${f1(r)}mm, 확률 ${f0(p)}%`, effect: rl >= 3 ? '비가 오는 시간입니다.' : rl === 2 ? '비가 올 수 있습니다. 우산을 챙기십시오.' : rl === 1 ? '비 올 가능성이 조금 있습니다.' : '비 소식 없습니다.' });
  if ([95, 96, 99].includes(v.wcode[i])) out.push({ level: 3, label: '천둥·번개', value: '예보됨', effect: '야외는 피하는 게 좋습니다(미 기상청 번개 안전).' });
  return out;
}
// 공통: 체감온도(기상청 폭염·한파 특보를 체감에 준용, 12~27°C 쾌적은 경험칙)
function temp({ v, i }) {
  const f = v.feels?.[i] ?? v.temp[i];
  const lv = f >= 35 || f <= -15 ? 3 : f >= 33 || f < -5 ? 2 : f > 27 || f < 12 ? 1 : 0;
  return [{ level: lv, label: '체감온도', value: `${f1(f)}°C`, effect: f >= 33 ? '덥습니다. 한낮 야외는 짧게.' : f < -5 ? '춥습니다. 방한 단단히.' : f < 12 ? '쌀쌀합니다. 겉옷을 챙기십시오.' : f > 27 ? '조금 덥습니다.' : '다니기 좋은 기온입니다.' }];
}
// 공통: 바람(평균 풍속, 기상청 강풍주의보 14m/s)
function wind({ v, i }) {
  const w = v.wind?.[i] ?? (v.gust[i] != null ? v.gust[i] / 1.5 : null);
  const lv = w == null ? 0 : w >= 14 ? 3 : w >= 8 ? 2 : w > 5 ? 1 : 0;
  return [{ level: lv, num: w, lim: [5, 8, 14], unit: 'm/s', label: '바람', value: `${f1(w)}m/s`, effect: lv >= 3 ? '강풍 수준입니다.' : lv === 2 ? '바람이 셉니다.' : '바람 괜찮습니다.' }];
}
const COMMON_CRIT = [
  { label: '강수', text: '시간당 0.5mm 이상 불가, 0.1mm 또는 확률 60% 이상 주의, 30% 이상 가능' },
  { label: '체감온도', text: '12~27°C 적기, 33°C·-5°C 넘으면 주의, 35°C 이상·-15°C 이하 불가(기상청 폭염·한파 기준 준용)' },
  { label: '바람', unit: 'm/s', steps: [5, 8, 14], note: '14m/s = 기상청 강풍주의보' },
];
const CH = [{ key: 'feels', label: '체감온도', unit: '°C', max: 35, lines: [12, 27] }, { key: 'rain', label: '강수', unit: 'mm/h', max: 6, lines: [0.1, 0.5], bars: true }, { key: 'gust', label: '돌풍', unit: 'm/s', max: 25, lines: [8, 14] }];

export const sunset = mk({
  id: 'sunset', name: '일출·일몰', icon: 'sun-horizon', window: { from: 4, to: 21 },
  verdicts: ['노을 가능 · 적기', '노을 가능', '노을 주의', '노을 불가'],
  gates: [
    { id: 'sun', name: '해 위치', eval: ({ ms, place }) => { const alt = sunAlt(ms, place.lat, place.lon), ok = alt > -6 && alt < 8; return [{ level: ok ? 0 : 2, label: '해 높이', value: `${f1(alt)}°`, effect: ok ? '해 뜨고 지는 무렵입니다.' : '해 뜨고 지는 시간이 아닙니다.' }]; } },
    { id: 'weather', name: '날씨', eval: weather },
    { id: 'cloud', name: '구름', eval: ({ v, i }) => {
      const lo = v.cloudLow[i] ?? 0, mh = Math.max(v.cloudMid[i] ?? 0, v.cloudHigh[i] ?? 0), all = v.cloud[i] ?? Math.max(lo, mh), vis = v.vis?.[i];
      const lv = (lo > 70 || all > 90 || (vis != null && vis < 1000)) ? 3 : (lo > 40 || (vis != null && vis < 5000)) ? 2 : (lo <= 20 && mh >= 30 && mh <= 70 && (vis == null || vis >= 10000)) ? 0 : 1;
      return [{ level: lv, label: '구름', value: `낮은 ${f0(lo)}% · 중·높은 ${f0(mh)}%${vis != null ? ` · 시야 ${f1(vis / 1000)}km` : ''}`, effect: lv === 0 ? '수평선이 트이고 높은 구름이 빛을 받아 붉게 물들 수 있습니다.' : lv === 1 ? '해는 보이지만 노을 색은 단조로울 수 있습니다.' : lv === 2 ? '수평선 쪽 구름이 해를 가릴 수 있습니다.' : '구름이 가득해 해가 안 보입니다.' }];
    } },
    { id: 'temp', name: '기온', eval: temp },
  ],
  criteria: [{ label: '구름', text: '낮은 구름 20% 이하 + 중·높은 구름 30~70% + 시야 10km 이상이면 적기, 낮은 구름 40% 넘으면 주의, 70% 넘거나 전체 90% 넘으면 불가(경험칙)' }, ...COMMON_CRIT],
  charts: [{ key: 'cloudLow', label: '낮은 구름', unit: '%', max: 100, lines: [20, 40, 70] }, { key: 'cloudHigh', label: '높은 구름', unit: '%', max: 100, lines: [30, 70] }, ...CH],
});

export const scenic = mk({
  id: 'scenic', name: '전망·풍경', icon: 'mountains', window: { from: 7, to: 18 },
  verdicts: ['방문 가능 · 적기', '방문 가능', '방문 주의', '방문 불가'],
  gates: [
    { id: 'weather', name: '날씨', eval: weather },
    { id: 'view', name: '시야', eval: ({ v, i }) => {
      const lo = v.cloudLow[i] ?? 0, vis = v.vis?.[i], fog = [45, 48].includes(v.wcode[i]);
      const lv = (fog || (vis != null && vis < 1000)) ? 3 : (lo > 60 || (vis != null && vis < 5000)) ? 2 : (lo <= 20 && (vis == null || vis >= 20000)) ? 0 : 1;
      return [{ level: lv, label: '시야', value: `${vis != null ? `${f1(vis / 1000)}km · ` : ''}낮은 구름 ${f0(lo)}%`, effect: lv === 0 ? '시야가 트여 멀리까지 보입니다.' : lv === 1 ? '전망은 무난합니다.' : lv === 2 ? '뿌옇거나 구름이 가려 전망이 흐립니다.' : '안개로 전망이 안 보입니다.' }];
    } },
    { id: 'temp', name: '기온', eval: temp },
    { id: 'wind', name: '바람', eval: wind },
  ],
  criteria: [{ label: '시야', text: '낮은 구름 20% 이하·시야 20km 이상 적기, 낮은 구름 60% 넘거나 시야 5km 미만 주의, 안개·1km 미만 불가(경험칙)' }, ...COMMON_CRIT],
  charts: [{ key: 'vis', label: '시야', unit: 'm', max: 30000, lines: [5000, 20000] }, { key: 'cloudLow', label: '낮은 구름', unit: '%', max: 100, lines: [20, 60] }, ...CH],
});

export const waterfall = mk({
  id: 'waterfall', name: '폭포', icon: 'drop', window: { from: 8, to: 17 },
  verdicts: ['방문 가능 · 적기', '방문 가능', '방문 주의', '방문 불가'],
  gates: [{ id: 'weather', name: '날씨', eval: weather }, { id: 'temp', name: '기온', eval: temp }, { id: 'wind', name: '바람', eval: wind }],
  criteria: [{ label: '물줄기', text: '며칠 전 비가 오면 물이 많아 보기 좋음, 호우 뒤에는 계곡 범람 주의(기준표: 직전 3일 비 합)' }, ...COMMON_CRIT],
  charts: CH,
});

export const sightsee = mk({
  id: 'sightsee', name: '야외 방문', icon: 'map-pin', window: { from: 9, to: 18 },
  verdicts: ['방문 가능 · 적기', '방문 가능', '방문 주의', '방문 불가'],
  gates: [{ id: 'weather', name: '날씨', eval: weather }, { id: 'temp', name: '기온', eval: temp }, { id: 'wind', name: '바람', eval: wind }],
  criteria: COMMON_CRIT,
  charts: CH,
});

// 12-21 대표: 카약·래프팅·승마·스키 같은 체험이 '구경 가능'으로 뜨던 것 → '체험 가능'. 기준은 야외 구경과 같고(종류별 기준은 world_judge.js) 제목만 다름
export const experience = mk({
  id: 'experience', name: '체험', icon: 'map-pin', window: { from: 9, to: 18 },
  verdicts: ['체험 가능 · 적기', '체험 가능', '체험 주의', '체험 불가'],
  gates: [{ id: 'weather', name: '날씨', eval: weather }, { id: 'temp', name: '기온', eval: temp }, { id: 'wind', name: '바람', eval: wind }],
  criteria: COMMON_CRIT,
  charts: CH,
});

export const indoor = mk({
  id: 'indoor', name: '실내 관람', icon: 'bank', window: { from: 9, to: 18 },
  verdicts: ['관람 가능 · 적기', '관람 가능', '이동 주의', '이동 주의'],
  gates: [
    { id: 'in', name: '실내', eval: ({ v, i }) => { const wet = (v.pop[i] ?? 0) >= 60 || (v.rain[i] ?? 0) >= 0.1, f = v.feels?.[i] ?? v.temp[i]; return [{ level: 0, label: '날씨', value: '실내라 상관없음', effect: wet ? '비 오는 날 가기 좋은 곳입니다.' : f >= 33 ? '더위 피하기 좋은 곳입니다.' : f <= -5 ? '추위 피하기 좋은 곳입니다.' : '날씨 걱정 없는 실내 관람입니다.' }]; } },
    { id: 'move', name: '오가는 길', eval: ({ v, i }) => { const storm = [95, 96, 99].includes(v.wcode[i]), heavy = (v.rain[i] ?? 0) >= 10; return [{ level: storm || heavy ? 2 : 0, label: '오가는 길', value: storm ? '천둥·번개' : heavy ? `시간당 ${f1(v.rain[i])}mm` : '괜찮음', effect: storm || heavy ? '오가는 길만 조심하십시오.' : '오가는 길도 괜찮습니다.' }]; } },
  ],
  criteria: [{ label: '실내', text: '날씨 상관없음. 비 확률 60% 이상·체감 33°C 이상·-5°C 이하면 "비·더위·추위 피하기 좋음"(경험칙)' }],
  charts: CH,
});

export const SCENIC = [sunset, scenic, waterfall, sightsee, experience, indoor];
// 새 지도 세부 종류(tools/act_taxonomy.py) → 판정 종목
export const SUB_ACT = {
  sunset: 'sunset', view: 'scenic', mountain: 'scenic', coast: 'scenic', city: 'sightsee', flower: 'scenic', waterfall: 'waterfall', event: 'sightsee',
  museum: 'indoor', religion: 'indoor', zoo: 'sightsee', theme: 'sightsee', castle: 'sightsee', ruin: 'sightsee', oldtown: 'sightsee', landmark: 'sightsee', park: 'sightsee',
  culture: 'sightsee', spring: 'sightsee', cave: 'sightsee', safari: 'experience', zip: 'experience', bike: 'experience', horse: 'experience', glacier: 'experience', climb: 'experience', ski: 'experience',
  paddle: 'experience', raft: 'experience', whale: 'experience', boat: 'experience', swim: 'experience', aurora: 'sightsee', balloon: 'experience',
  water_etc: 'experience', sky_etc: 'experience', land_etc: 'experience', scene_etc: 'scenic', sight_etc: 'sightsee',
  // 원래 판정 엔진이 있는 종목
  freedive: 'diving', snorkel: 'diving', scuba: 'scuba', surf: 'surf', stars: 'astrophoto', paraglide: 'paraglide', skydive: 'skydive', flight: 'aviation', fish: 'fishing', hike: 'hike', camp: 'camping',
};

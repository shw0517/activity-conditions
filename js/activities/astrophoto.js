// 별·은하수 사진. 관문 순서: 1 하늘(밝기·구름·비) → 2 달 → 3 대기·장비 → 4 대상(은하수).
import { sunAlt, skyPhase, moonPos, moonIllum, gcPos } from '../engine/astro.js?v=20261222194757';
import { dirName } from './diving.js?v=20261222194757';

export const LIMITS = {
  cloud: [15, 35, 60],   // %
  dewSpread: [1.5, 3],   // 기온-이슬점 °C: 주의 / 보통
  vis: [5000, 10000],    // m
  wind: [8, 12],         // m/s
  gcAlt: 15,             // °
};

const f0 = x => (x == null ? '-' : Math.round(x));
const f1 = x => (x == null ? '-' : x.toFixed(1));

export default {
  id: 'astrophoto',
  name: '별·은하수 사진',
  short: '별 사진',
  icon: 'moon-stars',
  ready: true,
  needsSea: false,
  window: { from: 18, to: 6 },
  verdicts: ['촬영 가능 · 적기', '촬영 가능', '촬영 주의', '촬영 불가'],
  gates: [
    {
      id: 'sky', name: '하늘',
      eval({ v, i, ms, place }) {
        const out = [];
        const ph = skyPhase(sunAlt(ms, place.lat, place.lon));
        if (ph.id === 'day' || ph.id === 'civil' || ph.id === 'nautical')
          return [{ level: 3, label: '하늘 밝기', value: ph.label, effect: '해의 빛이 남아 있어 별 촬영이 어렵습니다.' }];
        if (ph.id === 'astro') out.push({ level: 1, label: '하늘 밝기', value: '천문 박명', effect: '지평선 쪽이 아직 밝습니다. 은하수 대비가 낮습니다.' });
        const c = v.cloud[i];
        const cl = c <= LIMITS.cloud[0] ? 0 : c <= LIMITS.cloud[1] ? 1 : c <= LIMITS.cloud[2] ? 2 : 3;
        out.push({ level: cl, num: c, lim: LIMITS.cloud, unit: '%', label: '구름', value: `${f0(c)}% (낮은 ${f0(v.cloudLow[i])}, 중간 ${f0(v.cloudMid[i])}, 높은 ${f0(v.cloudHigh[i])})`,
          effect: cl === 0 ? '하늘이 대부분 열려 있습니다.'
            : (v.cloudHigh[i] > v.cloudLow[i] ? '높은 엷은 구름이 많아 별빛이 흐려지고 빛 번짐이 생깁니다.' : '낮은 구름이 하늘 일부를 가립니다.') });
        if ((v.rain[i] ?? 0) > 0.1) out.push({ level: 3, label: '강수', value: `시간당 ${f1(v.rain[i])}mm`, effect: '비가 예보된 시간입니다. 촬영 불가.' });
        return out;
      },
    },
    {
      id: 'moon', name: '달',
      eval({ ms, place }) {
        const m = moonPos(ms, place.lat, place.lon), il = moonIllum(ms);
        if (m.altitude <= 0) return [{ level: 0, label: '달', value: `지평선 아래 (밝기 ${f0(il * 100)}%)`, effect: '달빛 영향이 없습니다.' }];
        const lv = il >= 0.5 ? 2 : il >= 0.2 ? 1 : 0;
        return [{ level: lv, label: '달', value: `고도 ${f0(m.altitude)}°, ${dirName(m.azimuth)}쪽, 밝기 ${f0(il * 100)}%`,
          effect: lv === 0 ? '어두운 달이라 영향이 작습니다.' : '달빛이 하늘을 밝혀 희미한 별과 은하수가 묻힙니다. 달 반대쪽 하늘이 유리합니다.' }];
      },
    },
    {
      id: 'air', name: '대기·장비',
      eval({ v, i, place }) {
        const out = [];
        const sp = v.dewSpread[i];
        if (sp != null) {
          const l = sp <= LIMITS.dewSpread[0] ? 2 : sp <= LIMITS.dewSpread[1] ? 1 : 0;
          out.push({ level: l, label: '이슬', value: `기온 ${f1(v.temp[i])}°C, 이슬점 ${f1(v.dew[i])}°C (차이 ${f1(sp)}°)`,
            effect: l === 0 ? '렌즈 결로 가능성이 낮습니다.' : '기온이 이슬점에 가까워 렌즈에 이슬이 맺힐 수 있습니다. 렌즈 열선이 필요합니다.' });
        }
        if (place.sea !== false && v.sst?.[i] != null && v.dew[i] >= v.sst[i] - 0.5)
          out.push({ level: 1, label: '해무', value: '이슬점 ≥ 수온 근처', effect: '바닷가에 안개가 낄 수 있습니다. 습도가 높을수록 가능성이 커집니다.' });
        const vis = v.vis[i];
        if (vis != null) {
          const l = vis < LIMITS.vis[0] ? 2 : vis < LIMITS.vis[1] ? 1 : 0;
          out.push({ level: l, label: '시정', value: `${f1(vis / 1000)}km`, effect: l === 0 ? '대기가 맑습니다.' : '연무나 먼지로 별빛이 약해지고 도시 불빛이 퍼집니다.' });
        }
        // 미세먼지·연무: 구름이 없어도 별빛이 흐려진다. 에어로졸 광학 두께(AOD)가 대기 투명도에 가장 가깝다
        const aod = v.aod?.[i], pm = v.pm25?.[i];
        if (aod != null || pm != null) {
          const al = aod != null ? (aod < 0.1 ? 0 : aod < 0.2 ? 1 : aod < 0.4 ? 2 : 3) : (pm < 15 ? 0 : pm < 35 ? 1 : pm < 75 ? 2 : 3);
          out.push({ level: al, ...(aod != null ? { num: aod, lim: [0.1, 0.2, 0.4], unit: '' } : {}), label: '미세먼지·연무', value: `${aod != null ? `AOD ${aod.toFixed(2)}` : ''}${aod != null && pm != null ? ', ' : ''}${pm != null ? `초미세먼지 ${f0(pm)}㎍/㎥` : ''}`,
            effect: al === 0 ? '대기가 투명합니다. 구름만 없으면 은하수가 선명합니다.'
              : al === 1 ? '약간 뿌옇습니다. 지평선 근처 별이 흐려집니다.'
              : '구름이 없어도 하늘이 뿌옇게 막힙니다. 은하수 대비가 크게 떨어지고 도시 불빛이 퍼집니다.' });
        }
        const w = v.wind[i];
        const l = w >= LIMITS.wind[1] ? 2 : w >= LIMITS.wind[0] ? 1 : 0;
        out.push({ level: l, label: '바람', value: `${f1(w)}m/s`, effect: l === 0 ? '삼각대 흔들림 걱정이 적습니다.' : '긴 노출에서 삼각대가 흔들릴 수 있습니다.' });
        return out;
      },
    },
    {
      id: 'target', name: '대상',
      eval({ ms, place }) {
        const gc = gcPos(ms, place.lat, place.lon);
        if (gc.altitude >= LIMITS.gcAlt) return [{ level: 0, label: '은하수 중심', value: `고도 ${f0(gc.altitude)}°, ${dirName(gc.azimuth)}쪽`, effect: '은하수 중심부가 촬영하기 좋은 높이에 있습니다.' }];
        if (gc.altitude > 0) return [{ level: 0, label: '은하수 중심', value: `고도 ${f0(gc.altitude)}°, ${dirName(gc.azimuth)}쪽`, effect: '중심부가 낮습니다. 그 방향 지평선이 트여 있어야 합니다.' }];
        return [{ level: 0, label: '은하수 중심', value: '지평선 아래', effect: '은하수 중심부 촬영은 어렵습니다. 일반 별 사진과 다른 방향 은하수는 가능합니다.' }];
      },
    },
  ],
  criteria: [
    { label: '구름', unit: '%', steps: LIMITS.cloud },
    { label: '미세먼지·연무(AOD)', text: '0.1 미만 좋음, 0.2 미만 보통, 0.4 미만 주의, 그 이상 나쁨(AOD가 없으면 초미세먼지 15/35/75㎍/㎥)' },
    { label: '달', text: '떠 있으면서 밝기 20% 이상 보통, 50% 이상 주의' },
    { label: '이슬(기온-이슬점)', text: '3°C 이하 보통, 1.5°C 이하 주의(렌즈 열선 필요)' },
    { label: '시정', text: '10km 미만 보통, 5km 미만 주의' },
    { label: '바람', text: '8m/s부터 보통, 12m/s부터 주의(삼각대 흔들림)' },
    { label: '하늘 밝기', text: '해가 -12° 위(항해 박명까지)면 부적합, 천문 박명이면 보통', note: '실력과 상관없이 같음' },
  ],
  charts: [
    { key: 'cloud', label: '구름', unit: '%', max: 100, lines: [15, 35, 60] },
    { key: 'aod', label: '연무(AOD)', unit: '', max: 0.8, lines: [0.1, 0.2, 0.4] },
    { key: 'dewSpread', label: '기온-이슬점', unit: '°C', max: 10, lines: [1.5, 3], invert: true },
    { key: 'wind', label: '바람', unit: 'm/s', max: 14, lines: [8, 12] },
    { key: 'cloudHigh', label: '높은 구름(엷은 막)', unit: '%', max: 100, lines: [15, 35] },
    { key: 'vis', label: '시정', unit: 'm', max: 30000, lines: [10000] },
  ],
  metrics: [
    { key: 'cloud', label: '구름', unit: '%', fmt: f0 },
    { key: 'rh', label: '습도', unit: '%', fmt: f0 },
    { key: 'dewSpread', label: '기온-이슬점', unit: '°C', fmt: f1 },
    { key: 'vis', label: '시정', unit: 'km', fmt: x => (x == null ? '-' : (x / 1000).toFixed(0)) },
    { key: 'pm25', label: '초미세먼지', unit: '㎍/㎥', fmt: f0 },
    { key: 'wind', label: '바람', unit: 'm/s', fmt: f1 },
  ],
};

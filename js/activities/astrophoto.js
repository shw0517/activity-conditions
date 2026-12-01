// 별·은하수 사진. 구름·달·습기·연무·바람을 겹쳐서 그 시간 하늘을 추정한다.
import { sunAlt, skyPhase, moonPos, moonIllum, gcPos } from '../engine/astro.js';

export const LIMITS = {
  cloud: [15, 35, 60],   // % 이하면 좋음 / 보통 / 주의
  dewSpread: [1.5, 3],   // 기온-이슬점 °C: 주의 / 보통
  vis: [5000, 10000],    // m: 주의 / 보통
  wind: [8, 12],         // m/s: 보통 / 주의 (삼각대 흔들림)
  gcAlt: 15,             // 은하수 중심이 이 고도(°) 위면 잘 보임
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
  window: { from: 18, to: 6 },  // 저녁 6시 ~ 다음 날 새벽 6시
  metrics: [
    { key: 'cloud', label: '구름', unit: '%', fmt: f0, sub: (v, i) => `낮은 구름 ${f0(v.cloudLow[i])}%` },
    { key: 'dewSpread', label: '기온-이슬점', unit: '°C', fmt: f1 },
    { key: 'rh', label: '습도', unit: '%', fmt: f0 },
    { key: 'vis', label: '시정', unit: 'km', fmt: x => (x == null ? '-' : (x / 1000).toFixed(0)) },
    { key: 'wind', label: '바람', unit: 'm/s', fmt: f1 },
  ],
  evaluate({ data, i, place }) {
    const v = data.v, ms = data.times[i], out = [];
    const add = (level, text) => out.push({ level, text });
    const { lat, lon } = place;

    const ph = skyPhase(sunAlt(ms, lat, lon));
    if (ph.id === 'day' || ph.id === 'civil' || ph.id === 'nautical') { add(3, `${ph.label}, 아직 밝아`); return out; }
    if (ph.id === 'astro') add(1, '천문 박명, 하늘이 덜 어두워');

    const c = v.cloud[i];
    add(c <= LIMITS.cloud[0] ? 0 : c <= LIMITS.cloud[1] ? 1 : c <= LIMITS.cloud[2] ? 2 : 3,
      `구름 ${f0(c)}% (낮은 ${f0(v.cloudLow[i])} / 중간 ${f0(v.cloudMid[i])} / 높은 ${f0(v.cloudHigh[i])})`);

    const m = moonPos(ms, lat, lon), il = moonIllum(ms);
    if (m.altitude > 0) {
      const lv = il >= 0.5 ? 2 : il >= 0.2 ? 1 : 0;
      add(lv, `달이 떠 있어 (고도 ${f0(m.altitude)}°, 밝기 ${f0(il * 100)}%)`);
    } else add(0, '달 없음');

    const sp = v.dewSpread[i];
    if (sp != null && sp <= LIMITS.dewSpread[0]) add(2, `기온-이슬점 ${f1(sp)}°, 렌즈 이슬·안개 가능, 열선 챙겨`);
    else if (sp != null && sp <= LIMITS.dewSpread[1]) add(1, `기온-이슬점 ${f1(sp)}°, 습기가 높아`);

    if (place.sea && v.sst?.[i] != null && v.dew[i] >= v.sst[i] - 0.5)
      add(1, `이슬점 ≥ 수온 근처, 바닷가 안개 가능`);

    const vis = v.vis[i];
    if (vis != null && vis < LIMITS.vis[0]) add(2, `시정 ${f1(vis / 1000)}km, 연무나 먼지`);
    else if (vis != null && vis < LIMITS.vis[1]) add(1, `시정 ${f1(vis / 1000)}km, 살짝 뿌옇게`);

    const w = v.wind[i];
    if (w >= LIMITS.wind[1]) add(2, `바람 ${f1(w)}m/s, 삼각대 흔들림`);
    else if (w >= LIMITS.wind[0]) add(1, `바람 ${f1(w)}m/s, 긴 노출엔 흔들릴 수 있어`);

    const gc = gcPos(ms, lat, lon);
    if (gc.altitude >= LIMITS.gcAlt) add(0, `은하수 중심 고도 ${f0(gc.altitude)}° (방위 ${f0(gc.azimuth)}°)`);
    // 은하수 중심은 판정을 낮추지 않는다(별 사진 자체는 되니까). 알려만 준다.
    else if (gc.altitude > 0) add(0, `은하수 중심이 낮아 (${f0(gc.altitude)}°), 지평선 쪽이 트여야 해`);
    else add(0, '은하수 중심은 지평선 아래, 은하수 중심 사진은 어렵고 별 사진은 돼');
    return out;
  },
};

// 프리다이빙·스쿠버. 기준은 처음 잡은 값이고, 나중에 사용자가 고칠 수 있게 한곳에 둔다.
import { sunAlt } from '../engine/astro.js';

export const LIMITS = {
  wave: [0.5, 1.0, 1.5],      // m: 이하면 좋음 / 보통 / 주의, 넘으면 나쁨
  wind: [5, 8, 11],           // m/s
  gust: 13,                   // m/s 이상이면 주의
  current: [0.25, 0.5],       // m/s: 보통 / 주의
  rain48: [10, 30],           // mm: 보통 / 주의
  swellLong: { h: 0.8, p: 10 },
};

const step = (x, [a, b, c]) => (x <= a ? 0 : x <= b ? 1 : x <= c ? 2 : 3);
const f1 = x => (x == null ? '-' : x.toFixed(1));

export default {
  id: 'diving',
  name: '프리다이빙·스쿠버',
  short: '다이빙',
  icon: 'person-simple-swim',
  ready: true,
  needsSea: true,
  window: { from: 6, to: 18 },  // 현지 시각
  metrics: [
    { key: 'wave', label: '파도', unit: 'm', fmt: f1 },
    { key: 'swell', label: '너울', unit: 'm', fmt: f1, sub: (v, i) => v.swellPeriod?.[i] != null ? `${Math.round(v.swellPeriod[i])}초 주기` : '' },
    { key: 'wind', label: '바람', unit: 'm/s', fmt: f1, sub: (v, i) => `돌풍 ${f1(v.gust[i])}` },
    { key: 'sst', label: '수온', unit: '°C', fmt: f1 },
    { key: 'current', label: '해류', unit: 'm/s', fmt: x => (x == null ? '-' : x.toFixed(2)) },
    { key: 'rain48', label: '지난 48시간 비', unit: 'mm', fmt: x => (x == null ? '-' : Math.round(x)) },
  ],
  evaluate({ data, i, place }) {
    const v = data.v, out = [];
    const add = (level, text) => out.push({ level, text });

    if (v.wave?.[i] == null) {
      add(1, '바다 자료가 없는 격자야, 파도·수온은 못 봤어');
    } else {
      const w = v.wave[i];
      add(step(w, LIMITS.wave), `파도 ${f1(w)}m`);
      const sw = v.swell[i], sp = v.swellPeriod[i];
      if (sw >= LIMITS.swellLong.h && sp >= LIMITS.swellLong.p)
        add(2, `긴 주기 너울 ${f1(sw)}m·${Math.round(sp)}초, 물속에서 쓸림(서지)이 클 수 있어`);
      const c = v.current[i];
      if (c != null) {
        const lv = c < LIMITS.current[0] ? 0 : c < LIMITS.current[1] ? 1 : 2;
        add(lv, `해류 ${c.toFixed(2)}m/s (8km 격자 모델 값, 포인트 조류는 다를 수 있어)`);
      }
      if (v.sst[i] != null && v.dew[i] != null && v.dew[i] >= v.sst[i] - 0.5)
        add(1, `이슬점 ${f1(v.dew[i])}° ≥ 수온 ${f1(v.sst[i])}° 근처, 바다 안개 가능`);
    }

    add(step(v.wind[i], LIMITS.wind), `바람 ${f1(v.wind[i])}m/s`);
    if (v.gust[i] >= LIMITS.gust) add(2, `돌풍 ${f1(v.gust[i])}m/s`);
    if ([95, 96, 99].includes(v.wcode[i])) add(3, '뇌우 예보');

    const r48 = v.rain48[i];
    if (r48 != null) {
      const lv = r48 < LIMITS.rain48[0] ? 0 : r48 < LIMITS.rain48[1] ? 1 : 2;
      if (lv > 0) add(lv, `지난 48시간 비 ${Math.round(r48)}mm, 민물이 흘러들어 시야가 탁해질 수 있어`);
    }

    if (sunAlt(data.times[i], place.lat, place.lon) < -6) add(1, '해가 진 뒤, 야간 다이빙 준비가 필요해');
    return out;
  },
};

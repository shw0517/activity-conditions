// 프리다이빙(스쿠버는 scuba.js가 같은 관문을 기준만 바꿔 쓴다). 관문 순서: 1 날씨 → 2 바다 → 3 물속.
// 앞 관문에서 막히면 결론은 그 관문에서 나온다. 근거마다 값, 영향, 다른 요인과의 연관을 적는다.
// 비는 주의까지만 올리고, 폭우(시간당 10mm 이상)만 막는다(12-26 대표 결정. 그 전에는 0.3mm부터 막아 가랑비에도 NO-GO 였음). 파도·바람 기준은 그대로.
import { sunAlt } from '../engine/astro.js?v=20261226230208';
import { spec } from '../gear.js?v=20261226230208';
import { th } from '../engine/skill.js?v=20261226230208';
import { suitAdvice, waterFeel, coldUpwelling, shoreWind, tideTalk } from '../engine/sea.js?v=20261226230208';

export const LIMITS = {
  rain: { block: 10, warn: 0.1 },   // mm/h
  pop: { warn: 60, note: 30 },       // % — 확률만으로는 '주의'까지(다른 종목과 같은 기준, 12-13). 비의 양은 위 기준대로
  windStorm: 11, gustStorm: 15,      // m/s, 이 이상이면 날씨 관문에서 막힘
  wave: [0.5, 1.0, 1.5],             // m
  wind: [5, 8],                      // m/s: 보통 / 주의
  current: [0.25, 0.5],              // m/s
  rain48: [10, 30],                  // mm
  swellLong: { h: 0.8, p: 10 },
};

const f1 = x => (x == null ? '-' : x.toFixed(1));
const f0 = x => (x == null ? '-' : Math.round(x));
const DIRS = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
export const dirName = d => (d == null ? '-' : DIRS[Math.round(d / 45) % 8]);
const angleDiff = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

export default {
  id: 'diving',
  name: '프리다이빙',
  short: '프리다이빙',
  icon: 'person-simple-swim',
  ready: true,
  needsSea: true,
  window: { from: 6, to: 18 },
  verdicts: ['입수 가능 · 적기', '입수 가능', '입수 주의', '입수 불가'],
  gates: [
    {
      id: 'weather', name: '날씨',
      eval({ v, i }) {
        const out = [];
        const r = v.rain[i] ?? 0, p = v.pop[i] ?? 0;
        const rl = r >= LIMITS.rain.block ? 3 : r >= LIMITS.rain.warn || p >= LIMITS.pop.warn ? 2 : p >= LIMITS.pop.note ? 1 : 0;   // 12-13 평가: 0.0mm·확률 30%에 '입수 주의'가 뜨던 것
        out.push({
          level: rl, label: '강수', value: `시간당 ${f1(r)}mm, 확률 ${f0(p)}%`,
          effect: rl >= 3 ? '폭우가 예보된 시간입니다. 입수 기준 미충족.'
            : rl === 2 ? (r >= 1 ? '비가 예보된 시간입니다. 입수 전에 수면이 잘 보이는지 확인이 필요합니다.' : r >= LIMITS.rain.warn ? '약한 비가 예보된 시간입니다. 출발 전 다시 확인이 필요합니다.' : '비 확률이 높습니다. 출발 전 다시 확인이 필요합니다.')
            : rl === 1 ? '예보 강수량은 거의 없지만 비 확률이 있습니다. 출발 전 한 번 더 확인하십시오.'
            : '강수 영향 없음.',
        });
        if ([95, 96, 99].includes(v.wcode[i]))
          out.push({ level: 3, label: '뇌우', value: '예보됨', effect: '낙뢰 위험. 수면과 해안 모두 위험합니다.' });
        if (v.wind[i] >= LIMITS.windStorm || v.gust[i] >= LIMITS.gustStorm)
          out.push({ level: 3, label: '강풍', value: `평균 ${f1(v.wind[i])}m/s, 돌풍 ${f1(v.gust[i])}m/s`, effect: '해상 상태가 급격히 나빠지는 바람입니다.' });
        return out;
      },
    },
    {
      id: 'sea', name: '바다',
      eval({ v, i, act, place }) {
        if (v.wave?.[i] == null && place?.fresh) return [{ level: 0, label: '물', value: '민물(호수·세노테·강)', effect: '바다가 아니어서 파도·해류·조석은 판정하지 않습니다. 비가 많이 온 뒤에는 흙탕물로 시야가 나빠질 수 있으니 현지 다이브숍에 시야를 물어보십시오.' }];
        if (v.wave?.[i] == null) return [{ level: 1, label: '바다 자료', value: '없음', effect: '이 지점은 바다 격자 자료가 없습니다. 파도와 수온을 확인하지 못했습니다.' }];
        const out = [];
        const w = v.wave[i], wd = v.waveDir[i], wp = v.wavePeriod[i];
        const W = th(act, LIMITS.wave), wl = w <= W[0] ? 0 : w <= W[1] ? 1 : w <= W[2] ? 2 : 3;
        out.push({
          level: wl, num: w, lim: W, unit: 'm', label: '파도', value: `${f1(w)}m, ${dirName(wd)}쪽에서, 주기 ${f0(wp)}초`,
          effect: wl === 0 ? '수면이 잔잔합니다. 입수와 수면 휴식이 수월합니다.'
            : wl === 1 ? '수면 출렁임이 있습니다. 부이를 잡고 호흡을 고르기가 다소 어렵습니다.'
            : wl === 2 ? '수면이 거칩니다. 입출수와 수면 휴식이 어렵고 얕은 곳은 쓸림이 있습니다.'
            : '파도가 높습니다. 입출수 중 부상 위험이 있습니다.',
        });
        const sw = v.swell[i], sp = v.swellPeriod[i];
        if (sw != null) {
          const long = sw >= LIMITS.swellLong.h && sp >= LIMITS.swellLong.p;
          out.push({
            level: long ? 2 : 0, label: '너울', value: `${f1(sw)}m, 주기 ${f0(sp)}초`,
            effect: long ? '주기가 긴 너울입니다. 물속 깊은 곳까지 앞뒤로 쓸리는 힘(서지)이 전달됩니다.'
              : sp < 6 ? '주기가 짧은 너울입니다. 수면 출렁임에 더해지며 물속 영향은 작습니다.'
              : '너울 영향이 작습니다.',
          });
        }
        const wi = v.wind[i], wdir = v.windDir[i];
        const WI = th(act, LIMITS.wind), wil = wi < WI[0] ? 0 : wi < WI[1] ? 1 : 2;
        const same = wi >= 4 && wd != null && angleDiff(wdir, wd) < 45;
        out.push({
          level: wil, num: wi, lim: [WI[0], WI[1], LIMITS.windStorm], unit: 'm/s', label: '바람', value: `${f1(wi)}m/s, ${dirName(wdir)}풍, 돌풍 ${f1(v.gust[i])}m/s`,
          effect: (wil === 0 ? '수면 잔물결이 적습니다.' : '수면에 잔물결과 물보라가 생겨 수면 호흡이 불편합니다.')
            + (same ? ' 바람과 파도 방향이 같아 파도가 커지는 중입니다.' : ''),
        });
        const sh = shoreWind(place, wdir, wi);
        if (sh === 'on') out.push({ level: wi >= 5 ? 2 : 1, label: '바다에서 부는 바람', value: `${dirName(wdir)}풍이 해안 쪽으로`,
          effect: '바다에서 육지로 부는 바람(온쇼어)입니다. 해변과 가까운 곳은 예보 파고보다 세게 부서질 수 있습니다.' });
        else if (sh === 'off') out.push({ level: wi >= 6 ? 2 : 0, label: '육지에서 부는 바람', value: `${dirName(wdir)}풍이 바다 쪽으로`,
          effect: '육지에서 바다로 부는 바람(오프쇼어)입니다. 해안 가까이는 예보보다 잔잔하지만, 수면에 떠 있으면 바다 쪽으로 밀려 나갑니다.' + (wi >= 6 ? ' 바람이 강해 되돌아오기 힘들 수 있습니다.' : '') });
        return out;
      },
    },
    {
      id: 'under', name: '물속',
      eval({ v, i, ms, place, act, data }) {
        if (v.wave?.[i] == null) return [];
        const out = [];
        const c = v.current[i];
        if (c != null) {
          const C = th(act, LIMITS.current), cl = c < C[0] ? 0 : c < C[1] ? 1 : 2;
          out.push({ level: cl, num: c, lim: [C[0], C[1], +(C[1] * 1.6).toFixed(2)], unit: 'm/s', label: '해류', value: `${c.toFixed(2)}m/s, ${dirName(v.currentDir[i])}쪽으로`,
            effect: (cl === 0 ? '흐름이 약합니다.' : cl === 1 ? '수면 휴식 중 부이 줄이 끌리는 정도입니다.' : '수평 이동이 생깁니다. 부이 고정과 보트 지원이 필요합니다.')
              + ' 8km 격자 모델 값이며 포인트 조류와 다를 수 있습니다.' });
        }
        const r48 = v.rain48[i];
        if (r48 != null) {
          const rl = r48 < LIMITS.rain48[0] ? 0 : r48 < LIMITS.rain48[1] ? 1 : 2;
          out.push({ level: rl, label: '시야 요인', value: `지난 48시간 비 ${f0(r48)}mm`,
            effect: rl === 0 ? '민물 유입이 적어 탁도 요인이 작습니다. 시야는 파도와 바닥 재질의 영향이 큽니다.'
              : '하천과 빗물이 흘러들어 연안 시야가 떨어질 수 있습니다. 파도가 높으면 더 나빠집니다.' });
        }
        if (v.sst[i] != null) {
          const suit = spec(act || 'diving', 'suit', 'thick_mm'), adv = suitAdvice(v.sst[i], 'dive');
          out.push({ level: 0, label: '수온', value: `${f1(v.sst[i])}°C (수면)${suit ? ` · 내 슈트 ${suit.value}mm` : ''}`,
            effect: `${waterFeel(v.sst[i])} 일반 안내로는 ${adv} 정도를 입는 수온입니다(체질·수심·머무는 시간에 따라 다름). 수면 값이라 몇 m 아래는 더 찰 수 있습니다.` + (suit ? '' : ' 장비 칸에 슈트를 등록하면 여기 함께 표시됩니다.') });
          if (coldUpwelling(place, ms, data.offset)) out.push({ level: 1, label: '냉수대', value: '동해 연안 여름',
            effect: '여름 동해안은 바닥 찬물이 올라오는 냉수대가 생겨 수면이 따뜻해도 몇 m 아래가 10도 넘게 차가울 수 있습니다. 국립수산과학원 실시간 수온 정보의 냉수대 소식을 확인하십시오.' });
        }
        const tt = tideTalk(data, i);
        if (tt) out.push({ level: 0, label: '물때', value: tt.when, effect: tt.act + ' 모델 값이라 항구 조석표와 수십 분 다를 수 있습니다.' });
        if (v.sst[i] != null && v.dew[i] != null && v.dew[i] >= v.sst[i] - 0.5)
          out.push({ level: 1, label: '해무', value: `이슬점 ${f1(v.dew[i])}°C ≥ 수온 근처`, effect: '따뜻하고 습한 공기가 찬 바다 위에서 식어 안개가 생길 수 있습니다. 보트 이동과 위치 확인에 영향.' });
        if (sunAlt(ms, place.lat, place.lon) < -6)
          out.push({ level: 1, label: '일광', value: '해가 진 뒤', effect: '야간 다이빙 장비와 준비가 필요합니다.' });
        return out;
      },
    },
  ],
  criteria: [
    { label: '강수', text: '시간당 10mm 이상이면 비권장, 0.1mm 또는 확률 60%부터 주의, 확률 30%부터 메모(가능)', note: '실력과 상관없이 같음' },
    { label: '뇌우·강풍', text: '뇌우 예보, 평균 11m/s 또는 돌풍 15m/s 이상이면 비권장', note: '실력과 상관없이 같음' },
    { label: '파도', unit: 'm', steps: LIMITS.wave, scaled: true },
    { label: '바람', unit: 'm/s', steps: [...LIMITS.wind, LIMITS.wind[1]], scaled: true, note: '주의까지만 올립니다(강풍은 위 기준)' },
    { label: '해류', unit: 'm/s', steps: [...LIMITS.current, LIMITS.current[1]], scaled: true, note: '8km 격자 모델 값' },
    { label: '너울', text: '0.8m 이상이면서 주기 10초 이상이면 주의(물속까지 쓸림)' },
    { label: '시야 요인', text: '지난 48시간 비 10mm부터 보통, 30mm부터 주의' },
  ],
  charts: [
    { key: 'wave', label: '파도', unit: 'm', max: 2, lines: [0.5, 1.0, 1.5] },
    { key: 'wind', label: '바람', unit: 'm/s', max: 14, lines: [5, 8, 11] },
    { key: 'rain', label: '강수', unit: 'mm/h', max: 12, lines: [10], bars: true },
    { key: 'current', label: '해류', unit: 'm/s', max: 1, lines: [0.25, 0.5] },
    { key: 'swell', label: '너울', unit: 'm', max: 2, lines: [0.5, 1] },
    { key: 'sst', label: '수온', unit: '°C', max: 30, lines: [] },
  ],
  metrics: [
    { key: 'wave', label: '파도', unit: 'm', fmt: f1 },
    { key: 'swell', label: '너울', unit: 'm', fmt: f1 },
    { key: 'wind', label: '바람', unit: 'm/s', fmt: f1 },
    { key: 'sst', label: '수온', unit: '°C', fmt: f1 },
    { key: 'current', label: '해류', unit: 'm/s', fmt: x => (x == null ? '-' : x.toFixed(2)) },
    { key: 'pop', label: '강수 확률', unit: '%', fmt: f0 },
  ],
};

// 하루 기본 날씨(판정과 별개로 보여 주는 값): 하늘 모양·최고/최저 기온·비·눈·바람.
// data 는 sources/openmeteo.js 가 돌려준 모양(times, offset, v.temp/wcode/cloud/rain/snow/wind).
import { local } from './engine.js?v=20261207134239';

export const WX = {
  sun: { icon: 'sun', word: '맑음' },
  part: { icon: 'cloud-sun', word: '구름 조금' },
  cloud: { icon: 'cloud', word: '흐림' },
  fog: { icon: 'cloud-fog', word: '안개' },
  rain: { icon: 'cloud-rain', word: '비' },
  snow: { icon: 'cloud-snow', word: '눈' },
  storm: { icon: 'cloud-lightning', word: '뇌우' },
};

const sum = a => a.reduce((x, y) => x + (y || 0), 0);
const avg = a => { const b = a.filter(x => x != null); return b.length ? sum(b) / b.length : null; };

// key: local().key 와 같은 'YYYY-M-D'. 그 현지 날짜 0~24시를 본다. 하늘 모양은 낮(6~20시) 기준.
export function dayWx(data, key) {
  const v = data?.v; if (!v?.temp) return null;
  const all = [], day = [];
  data.times.forEach((ms, i) => { const L = local(ms, data.offset); if (L.key !== key) return; all.push(i); if (L.h >= 6 && L.h <= 20) day.push(i); });
  if (all.length < 6) return null;
  const pick = (k, ix = all) => ix.map(i => v[k]?.[i]);
  const temps = pick('temp').filter(x => x != null);
  const rain = sum(pick('rain')), snow = sum(pick('snow')), codes = pick('wcode').filter(x => x != null);
  const cloud = avg(pick('cloud', day.length ? day : all));
  const fogH = codes.filter(c => c === 45 || c === 48).length;
  const kind = codes.some(c => c >= 95) ? 'storm'
    : snow >= 0.5 ? 'snow'
    : rain >= 1 ? 'rain'
    : fogH >= 6 ? 'fog'
    : cloud == null ? 'part' : cloud < 25 ? 'sun' : cloud < 70 ? 'part' : 'cloud';
  return {
    kind, ...WX[kind],
    tmax: temps.length ? Math.round(Math.max(...temps)) : null,
    tmin: temps.length ? Math.round(Math.min(...temps)) : null,
    rain: Math.round(rain * 10) / 10, snow: Math.round(snow * 10) / 10,
    wind: Math.max(0, ...pick('wind').filter(x => x != null)),
  };
}

// 날짜 칸 안에 넣는 조각(아이콘 + 최고/최저). ico: 아이콘 html 을 만드는 함수
export const wxCell = (w, ico) => (w ? `<em class="wx" title="${w.word}">${ico(w.icon)}</em><u class="tt"><b>${w.tmax}°</b><s>${w.tmin}°</s></u>` : '<em class="wx"></em><u class="tt"></u>');

// 한 줄 요약(자세히 화면): 흐림 · -9° / -18° · 눈 0.2cm · 바람 3m/s. 강수량(precipitation)은 눈 녹은 물까지 포함이라 눈이 오는 날은 눈만 적는다
export const wxLine = w => (w ? [w.word, `${w.tmax}° / ${w.tmin}°`, w.snow >= 0.1 ? `적설 ${w.snow}cm` : '', w.snow < 0.1 && w.rain >= 0.1 ? `비 ${w.rain}mm` : '', `바람 최대 ${Math.round(w.wind)}m/s`].filter(Boolean).join(' · ') : '');

// 자세히 화면: 그날 기본 날씨를 날짜 칸과 같은 모양의 작은 칸들로(하늘 · 최고 · 최저 · 눈/비 · 바람)
export const wxTiles = (w, ico) => {
  if (!w) return '';
  const wet = w.snow >= 0.1 ? ['적설', `${w.snow}cm`] : w.rain >= 0.1 ? ['비', `${w.rain}mm`] : ['비·눈', '없음'];
  const cell = (k, v, cls = '') => `<span class="${cls}"><small>${k}</small><b>${v}</b></span>`;
  return `<div class="wx-tiles" role="group" aria-label="그날 날씨"><span class="sky"><em>${ico(w.icon)}</em><b>${w.word}</b></span>${cell('최고', `${w.tmax}°`, 'hi')}${cell('최저', `${w.tmin}°`, 'lo')}${cell(wet[0], wet[1])}${cell('바람', `${Math.round(w.wind)}m/s`)}</div>`;
};

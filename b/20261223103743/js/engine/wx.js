// 하루 기본 날씨(판정과 별개로 보여 주는 값): 하늘 모양·최고/최저 기온·비·눈·바람.
// data 는 sources/openmeteo.js 가 돌려준 모양(times, offset, v.temp/wcode/cloud/rain/snow/wind).
import { local } from './engine.js?v=20261223103743';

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
  if (temps.length < 6) return null;   /* 기온이 거의 없는 날(지난 날 등)은 값 없음으로: 'null°'·지어낸 하늘 모양이 찍히던 것(12-16) */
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
  // 이 칸은 '그날 하루' 값(합계·최대)이다. 위 판정 줄은 '판정한 그 시각' 값이라 숫자가 달라 보여서(12-13 평가) 이름에 하루를 붙인다
  const wet = w.snow >= 0.1 ? ['하루 적설', `${w.snow}cm`] : w.rain >= 0.1 ? ['하루 비', `${w.rain}mm`] : ['하루 비·눈', '없음'];
  const cell = (k, v, cls = '') => `<span class="${cls}"><small>${k}</small><b>${v}</b></span>`;
  return `<div class="wx-tiles" role="group" aria-label="그날 하루 날씨"><span class="sky"><em>${ico(w.icon)}</em><b>${w.word}</b></span>${cell('최고', `${w.tmax}°`, 'hi')}${cell('최저', `${w.tmin}°`, 'lo')}${cell(wet[0], wet[1])}${cell('최대 바람', `${Math.round(w.wind)}m/s`)}</div>`;
};

// 8~16일 경향(서버 ext: GFS 6시간 간격). 판정은 하지 않고 날마다 하늘·최고/최저·비·바람만. skip: 이미 판정 칸이 있는 날짜 key
export function extDays(data, skip = new Set()) {
  const e = data?.ext; if (!e?.t?.length) return [];
  const by = new Map();
  /* 12-16 저녁: 시간별 자료 끝자락 날(판정 칸이 안 생기는 마지막 날)은 경향(6시간 간격)이 한두 칸뿐이라 빠지던 것 → 그날은 시간별 값으로 채운다 */
  const hourly = new Map();
  (data.times || []).forEach(ms => { if (ms < Date.now()) return; const L = local(ms, data.offset); if (!skip.has(L.key) && !hourly.has(L.key)) hourly.set(L.key, L); });
  e.t.forEach((_, k) => {
    const ms = e.t0Ms + k * e.dtMs, L = local(ms, data.offset);
    if (skip.has(L.key)) return;
    let d = by.get(L.key); if (!d) by.set(L.key, (d = { label: L, t: [], r: 0, w: [], g: [], c: [] }));
    if (e.t[k] != null) d.t.push(e.t[k] / 10);
    if (e.r?.[k] != null) d.r += e.r[k] / 10;
    if (e.w?.[k] != null) d.w.push(e.w[k] / 10);
    if (e.g?.[k] != null) d.g.push(e.g[k] / 10);
    if (e.c?.[k] != null) d.c.push(e.c[k]);
  });
  const list = [...by.values()].filter(d => d.t.length >= 3).map(d => {
    const tmax = Math.round(Math.max(...d.t)), tmin = Math.round(Math.min(...d.t)), cloud = avg(d.c), wind = d.w.length ? Math.max(...d.w) : 0, gust = d.g.length ? Math.max(...d.g) : 0;
    const kind = d.r >= 1 && tmax <= 1 ? 'snow' : d.r >= 1 ? 'rain' : cloud == null ? 'part' : cloud < 25 ? 'sun' : cloud < 70 ? 'part' : 'cloud';
    const trend = d.r >= 10 ? '비 많음' : gust >= 15 || wind >= 10 ? '바람 강함' : WX[kind].word;
    return { label: d.label, kind, ...WX[kind], trend, tmax, tmin, rain: Math.round(d.r * 10) / 10, wind: Math.round(wind), gust: Math.round(gust) };
  });
  const have = new Set(list.map(d => d.label.key)), dn = L => Date.UTC(L.y, L.m - 1, L.d);
  for (const [key, L] of hourly) {
    if (have.has(key)) continue;
    const w = dayWx(data, key); if (!w) continue;
    list.push({ label: L, kind: w.kind, ...WX[w.kind], trend: w.word, tmax: w.tmax, tmin: w.tmin, rain: w.rain, wind: Math.round(w.wind), gust: 0 });
  }
  return list.sort((x, y) => dn(x.label) - dn(y.label)).slice(0, 10);
}
// 경향 칸 줄(카드·상세 공통)
export function extStrip(data, days, ico) {
  const L = extDays(data, new Set((days || []).map(d => d.label.key)));
  if (!L.length) return '';
  const a = L[0].label, b = L[L.length - 1].label;
  return `<div class="ext-days"><p class="ext-cap"><b>${a.m}/${a.d}~${b.m}/${b.d} 경향</b><small>판정 아님 · 날씨만 · 멀수록 잘 안 맞습니다</small></p>
    <div class="ext-row" style="--n:${L.length}">${L.map(d => `<span data-k="${d.kind}" title="${d.label.m}/${d.label.d} ${d.trend} · 비 ${d.rain}mm · 바람 최대 ${d.wind}m/s"><small>${d.label.m}/${d.label.d}</small><em>${ico(d.icon)}</em><b>${d.tmax}°</b><s>${d.tmin}°</s><i class="${d.trend === '비 많음' || d.trend === '바람 강함' ? 'warn' : ''}">${d.trend}</i></span>`).join('')}</div></div>`;
}

// 8~16일 경향 칸을 7일 판정 칸과 같은 줄에(점선, 판정 대신 날씨 한 단어). kind: 'detail' | 'card'
export function extCells(data, days, ico, kind = 'detail') {
  const L = extDays(data, new Set((days || []).map(d => d.label.key)));
  // 판정 칸과 날씨 칸 사이에 이름표(12-13 평가: 단어가 판정에서 날씨로 바뀌는데 설명이 없었다)
  const lab = L.length ? (kind === 'card' ? '<span class="ext-lab" title="7일 뒤로는 판정 없이 날씨 경향만 보여 드립니다"><b>여기부터</b><small>날씨만</small></span>' : '<div class="day ext-lab" title="7일 뒤로는 판정 없이 날씨 경향만 보여 드립니다"><b>여기부터</b><small>날씨 경향만<br>(판정 아님)</small></div>') : '';
  return lab + L.map(d => {
    const day = `${d.label.m}/${d.label.d}`, tip = `${day} 경향(판정 아님) · ${d.trend} · 비 ${d.rain}mm · 바람 최대 ${d.wind}m/s`;
    return kind === 'card'
      ? `<span class="ext far" title="${tip}"><small>${day}</small>${wxCell(d, ico)}<i></i><b>${d.trend}</b></span>`
      : `<div class="day ext" title="${tip}" aria-label="${tip}"><span>${day}(${d.label.wd})</span>${wxCell(d, ico)}<b>${d.trend}</b><small class="far">경향</small></div>`;
  }).join('');
}

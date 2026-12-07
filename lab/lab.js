// 시안(실험용, 검색 제외): 검색 페이지 · 공유 카드 · 위젯이 공통으로 쓰는 것
import { fetchConditions } from '../js/sources/openmeteo.js';
import { derive, buildDays } from '../js/engine/engine.js';
import { activityById } from '../js/activities/index.js';
import { dayWx } from '../js/engine/wx.js';

export const Q = new URLSearchParams(location.search);
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const LV_COLOR = ['#2bd39a', '#9bd35a', '#f5a524', '#ef5b5b'];
export const ICON = { sun: 'sun', part: 'cloud-sun', cloud: 'cloud', fog: 'cloud-fog', rain: 'cloud-rain', snow: 'cloud-snow', storm: 'cloud-lightning' };
const WD = '일월화수목금토';

export async function loadPlace(id) {
  const [S, M] = await Promise.all([fetch('/data/spots.json').then(r => r.json()), fetch('/data/placemedia.json').then(r => r.json())]);
  const p = S.find(s => s.id === id && !s.hidden) || S.find(s => !s.hidden && (s.acts || []).length && M[s.id]?.photos?.length);
  return { p, m: M[p.id] || {} };
}
// 이번 주 날짜별 판정 + 그날 날씨
export async function week(p, actId) {
  const act = activityById(actId && (p.acts || []).includes(actId) ? actId : p.acts[0]);
  const data = derive(await fetchConditions(p));
  const days = buildDays(act, data, { ...p, sea: data.sea }).slice(0, 7).map((d, i) => {
    const dt = new Date(Date.UTC(d.label.y, d.label.m - 1, d.label.d));
    return { label: i === 0 ? '오늘' : `${d.label.m}/${d.label.d}`, wd: WD[dt.getUTCDay()], level: d.best.level, word: act.verdicts[d.best.level].split(' ').slice(1).join(' ') || act.verdicts[d.best.level], wx: dayWx(data, d.label.key) };
  });
  return { act, days };
}
export const appUrl = (p, act) => `/#/map/p/${encodeURIComponent(p.id)}/${act.id}`;

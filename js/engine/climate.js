// '지난 기록' 시즌 값(예보 아님): tools/climate.py 가 만든 data/climate.json 을 읽는다.
// 장소·종목마다 반달(24칸) "갈 만했던 날 비율(0~100)". 2016~2025 날씨(+바다 장소는 파고) 기준의 대략값.
let P = null;
const V = (document.querySelector('script[type=module]')?.src.match(/v=(\d+)/) || [])[1] || '';
export const loadClimate = () => (P ||= fetch(`data/climate.json?v=${V}`).then(r => (r.ok ? r.json() : {})).catch(() => ({})));
// 종목 자료: 그 종목이 없으면 같은 계열(matchActs)에서 찾는다
export async function climOf(id, act) {
  const c = (await loadClimate())[id]; if (!c) return null;
  const ids = [act.id, ...(act.matchActs || [])];
  for (const k of ids) if (c.a?.[k]) return { bins: c.a[k], wave: !!c.w };
  return null;
}
// 12달 값: 반달 두 칸 평균
export const months = bins => Array.from({ length: 12 }, (_, m) => { const v = [bins[m * 2], bins[m * 2 + 1]].filter(x => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; });
const halfOf = d => d.getMonth() * 2 + (d.getDate() <= 15 ? 0 : 1);
// 날짜 범위(연도 무관)의 갈 만했던 날 비율: 날마다 그 반달 칸 값을 평균
export function rangePct(bins, from, to) {
  const a = new Date(from), b = new Date(to || from); if (isNaN(a) || isNaN(b)) return null;
  const vals = []; for (let d = new Date(a); d <= b && vals.length < 120; d.setDate(d.getDate() + 1)) { const v = bins[halfOf(d)]; if (v != null) vals.push(v); }
  return vals.length ? Math.round(vals.reduce((x, y) => x + y, 0) / vals.length) : null;
}
// 비율 → 단계(색·말): 70↑ 좋음, 45~69 보통, 45↓ 아쉬움
export const band = v => (v == null ? 'na' : v >= 70 ? 'good' : v >= 45 ? 'mid' : 'low');
export const BAND_WORD = { good: '좋은 시기', mid: '보통', low: '아쉬운 시기', na: '자료 없음' };
// 여행 날짜(지구본에서 고른 것): { from: 'YYYY-MM-DD', to } · 저장 키 ac:trip
export const getTrip = () => { try { const t = JSON.parse(localStorage.getItem('ac:trip')); return t?.from ? t : null; } catch { return null; } };
export const setTrip = t => { try { t ? localStorage.setItem('ac:trip', JSON.stringify(t)) : localStorage.removeItem('ac:trip'); } catch { /* */ } };
export const daysUntil = s => Math.round((new Date(s + 'T00:00') - new Date(new Date().toDateString())) / 864e5);
export const md = s => { const d = new Date(s + 'T00:00'); return `${d.getMonth() + 1}/${d.getDate()}`; };
export const tripLabel = t => (t.to && t.to !== t.from ? `${md(t.from)}~${md(t.to)}` : md(t.from));

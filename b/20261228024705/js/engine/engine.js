// 엔진: 장소 × 활동 × 시간. 자료처가 준 값에 파생 값을 더하고, 활동 기준으로 시간마다 판정한다.
// 판정은 결론만이 아니라 근거(checks)를 함께 돌려준다.

export const LEVELS = [
  { name: '좋음', cls: 'l0' },
  { name: '보통', cls: 'l1' },
  { name: '주의', cls: 'l2' },
  { name: '나쁨', cls: 'l3' },
];

// 여러 활동이 같이 쓰는 파생 값
export function derive(data) {
  const v = data.v, n = data.times.length;
  v.rain48 = new Array(n).fill(null);
  for (let i = 47; i < n; i++) {
    let s = 0;
    for (let k = i - 47; k <= i; k++) s += v.rain[k] || 0;
    v.rain48[i] = s;
  }
  v.dewSpread = v.temp.map((t, i) => (t == null || v.dew[i] == null ? null : t - v.dew[i]));
  return data;
}

// 그 장소의 현지 시각 조각
export function local(ms, offset) {
  const d = new Date(ms + offset * 1000);
  return {
    y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(),
    wd: '일월화수목금토'[d.getUTCDay()],
    key: `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`,
  };
}
export const hhmm = (ms, offset) => {
  if (ms == null) return '-';
  const d = new Date(ms + offset * 1000);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
};

// 관문을 순서대로 따진다. 처음으로 "부적합(3)"이 나온 관문이 blockedAt 이다.
export function evaluateHour(activity, data, i, place) {
  const ctx = { v: data.v, i, ms: data.times[i], place: { ...place, sea: data.sea ?? place.sea }, data, act: activity.id };
  const gates = activity.gates.map(g => {
    const items = g.eval(ctx);
    return { id: g.id, name: g.name, items, level: items.reduce((m, c) => Math.max(m, c.level), 0) };
  });
  const level = gates.reduce((m, g) => Math.max(m, g.level), 0);
  const blockedAt = gates.findIndex(g => g.level >= 3);
  return { i, ms: data.times[i], level, gates, blockedAt };
}

// 결론 문장. 막힌 관문이 있으면 그것부터, 없으면 주의할 것을 관문 순서대로.
export function summarize(activity, h, hours, offset) {
  const verdict = activity.verdicts[h.level];
  const hh = ms => `${local(ms, offset).h}시`;
  if (h.blockedAt >= 0) {
    const g = h.gates[h.blockedAt];
    const it = g.items.find(x => x.level >= 3);
    let text = `${g.name} 조건 미충족: ${it.label} ${it.value}. ${it.effect}`;
    const later = hours.filter(x => x.ms > h.ms);
    const next = later.find(x => !x.gates[h.blockedAt] || x.gates[h.blockedAt].level < 3);
    if (next) text += ` ${hh(next.ms)}부터 ${g.name} 조건이 풀릴 것으로 예상되며, 그때 판정은 ${activity.verdicts[next.level]}입니다.`;
    else if (later.length) text += ` 이 날 남은 시간에는 ${g.name} 조건이 풀리지 않을 것으로 예상됩니다.`;
    return { verdict, text };
  }
  const lead = h.level >= 2 ? '모든 관문을 넘었으나 주의가 필요한 조건이 있습니다.'
    : h.level === 1 ? '모든 관문을 넘었습니다. 다만 아래 조건을 감안해야 합니다.'
    : '모든 관문을 넘었습니다. 걸리는 조건이 없습니다.';
  return { verdict, text: lead, lines: gateLines(h) };
}

// 관문마다 한 줄: 통과면 대표 값, 아니면 가장 나쁜 항목의 값과 영향
function gateLines(h) {
  return h.gates.filter(g => g.items.length).map(g => {
    const worst = g.items.reduce((a, b) => (b.level > a.level ? b : a));
    if (g.level === 0) return { gate: g.name, level: 0, text: `통과. ${g.items.map(x => `${x.label} ${x.value}`).slice(0, 2).join(', ')}.` };
    return { gate: g.name, level: g.level, text: `${worst.label} ${worst.value}. ${worst.effect}` };
  });
}

// 활동의 시간 창(낮 6~18시, 밤 18~다음 6시)으로 날짜를 나눈다. 오늘부터.
let WORLD = null; export const setWorldDays = f => { WORLD = f; };   // 새 장소(4만 곳)는 목록·지도와 같은 계산식(ui/world_judge.js worldDays)
export function buildDays(activity, data, place) {
  if (WORLD && place?.world) { const r = WORLD(place, activity, data); if (r) return r; }
  const { from, to } = activity.window;
  const overnight = to <= from;
  const now = Date.now();
  const days = new Map();

  data.times.forEach((ms, i) => {
    const L = local(ms, data.offset);
    let inWin, dayMs = ms;
    if (overnight) {
      inWin = L.h >= from || L.h < to;
      if (L.h < to) dayMs = ms - 24 * 3600e3; // 새벽은 전날 밤에 붙인다
    } else inWin = L.h >= from && L.h < to;
    if (!inWin) return;
    const key = local(dayMs, data.offset).key;
    if (!days.has(key)) days.set(key, { key, label: local(dayMs, data.offset), hours: [] });
    days.get(key).hours.push(evaluateHour(activity, data, i, place));
  });

  // 밤 종목은 새벽(끝나는 시각 전)이면 어젯밤이 아직 진행 중이다. 남은 시간이 3시간 이상이면 그 밤부터 보여 준다
  // (새벽 4~5시처럼 1~2시간만 남았으면 오늘 밤부터: 남은 한두 시간이 첫 판정을 차지하면 '오늘 밤'이 '내일'로 밀려 더 헷갈렸다)
  const nowL = local(now, data.offset);
  let todayKey = nowL.key;
  if (overnight && nowL.h < to) { const yk = local(now - 24 * 3600e3, data.offset).key, y = days.get(yk); if (y && y.hours.filter(h => h.ms + 3600e3 > now).length >= 3) todayKey = yk; }
  const list = [...days.values()];
  const start = Math.max(0, list.findIndex(d => d.key === todayKey));
  /* 12-17(피드백 '같은 날 위 판정과 날짜 칸이 다름'): 하루 최적은 그날 '남은 시간'에서 고른다. 전엔 오늘 칸만 이미 지난 아침 시간까지 넣어
     위 판정(남은 시간 최적)보다 좋게 나왔다(한라산 위 '비권장' · 칸 '주의'). 남은 시간이 없으면(오늘 시간대가 끝남) 그날 전체 */
  return list.slice(start).filter(d => d.hours.length >= 3).map(d => { const rest = d.hours.filter(h => h.ms + 3600e3 > now); return { ...d, best: bestWindow(rest.length ? rest : d.hours) }; });
}

// 그날 남은 시간의 최선. 새 장소는 목록과 같은 식으로 이미 골라 둔 값을 그대로(best.at = 이유를 대표하는 시간)
export function dayBest(day) { if (day.w) return day.best; const l = day.hours.filter(h => h.ms + 3600e3 > Date.now()); return l.length ? bestWindow(l) : day.best; }
export const bestAt = (day, best) => Math.max(0, day.hours.findIndex(x => x.ms === (best?.at ?? best?.from)));
// 가장 낮은(좋은) 단계가 가장 길게 이어지는 구간
export function bestWindow(hours) {
  const min = Math.min(...hours.map(h => h.level));
  let best = null, cur = null;
  hours.forEach((h, k) => {
    if (h.level === min) {
      cur = cur ? { ...cur, end: k } : { start: k, end: k };
      if (!best || cur.end - cur.start > best.end - best.start) best = cur;
    } else cur = null;
  });
  return { level: min, from: hours[best.start].ms, to: hours[best.end].ms + 3600e3, count: best.end - best.start + 1 };
}

// 장소 화면에서 쓰는 "다음 창" 요약: 오늘 남은 시간(없으면 다음 날)의 최선
export function nextSummary(activity, data, place) {
  const days = buildDays(activity, data, place);
  const now = Date.now();
  for (const d of days) {
    const rest = d.hours.filter(h => h.ms + 3600e3 > now);
    if (rest.length) return { day: d, best: d.w ? d.best : bestWindow(rest) };
  }
  return null;
}

// 예보 모델끼리 맞는지: 같은 시각에 ECMWF·GFS·ICON 값이 얼마나 다른가. 엇갈리면 예보가 바뀔 가능성이 크다.
export function agreement(data, i, useCloud = false) {
  const ms = data.models || []; if (ms.length < 2) return null;
  const v = data.v, col = k => ms.map(m => v[`m_${k}_${m.id}`]?.[i]).filter(x => x != null);
  const w = col('wind'), r = col('rain'), c = col('cloud'); if (w.length < 2) return null;
  const spread = a => (a.length ? Math.max(...a) - Math.min(...a) : 0);
  const wet = r.filter(x => x >= 0.3).length, ws = spread(w), cs = spread(c);
  const rainSplit = wet > 0 && wet < r.length;
  const cc = useCloud ? cs : 0;
  const level = (rainSplit || ws >= 4 || cc >= 50) ? 2 : (ws >= 2.5 || cc >= 30) ? 1 : 0;
  const parts = [`바람 차이 ${ws.toFixed(1)}m/s`, ...(useCloud ? [`구름 차이 ${Math.round(cs)}%p`] : []), wet === 0 ? '비: 모두 없음' : wet === r.length ? '비: 모두 있음' : `비: ${r.length}개 중 ${wet}개만 있음`];
  return { level, names: ms.map(m => m.name).join('·'), text: parts.join(' · '),
    word: ['모델끼리 일치', '모델끼리 조금 다름', '모델끼리 엇갈림'][level] };
}
// 며칠 뒤 예보인지(0=오늘). 3일이 넘으면 바뀔 가능성이 크다.
export const farLabel = k => (k >= 5 ? '예보 신뢰 낮음' : k >= 3 ? '바뀔 수 있음' : '');

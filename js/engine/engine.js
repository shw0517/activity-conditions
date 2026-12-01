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

export function evaluateHour(activity, data, i, place) {
  const checks = activity.evaluate({ data, i, place });
  const level = checks.reduce((m, c) => Math.max(m, c.level), 0);
  return { i, ms: data.times[i], level, checks };
}

// 활동의 시간 창(낮 6~18시, 밤 18~다음 6시)으로 날짜를 나눈다. 오늘부터.
export function buildDays(activity, data, place) {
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

  const todayKey = local(now, data.offset).key;
  const list = [...days.values()];
  const start = Math.max(0, list.findIndex(d => d.key === todayKey));
  return list.slice(start).filter(d => d.hours.length >= 3).map(d => ({ ...d, best: bestWindow(d.hours) }));
}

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
    if (rest.length) return { day: d, best: bestWindow(rest) };
  }
  return null;
}

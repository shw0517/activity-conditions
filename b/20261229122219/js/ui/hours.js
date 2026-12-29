// 운영 시간 글 읽기(12-27 피클 9차): 계절마다·요일마다·점심에 닫음·'목요일은 21:00까지'. 하나라도 모르는 말이 남으면 null(짐작하지 않음)
// 답: { s: [[여는 분, 닫는 분], …] } 그날 여는 구간들
const T = '(?:[01]?\\d|2[0-4]):[0-5]\\d', R = new RegExp(`^(${T})\\s*[–~\\-]\\s*(?:익일\\s*|다음 날\\s*)?(${T})`), W = '일월화수목금토';
const min = t => { const [h, m] = t.split(':'); return +h * 60 + +m; };
const DAYS = { 초순: 1, 상순: 1, 초: 1, 중순: 11, 하순: 21, 말: 28 };
const NTH = { 봄: [3, 4, 5], 여름: [6, 7, 8], 가을: [9, 10, 11], 겨울: [12, 1, 2], 하절기: [6, 7, 8], 동절기: [12, 1, 2] };
// 기간 조건 하나를 떼어 냄 → [맞는지, 남은 글] 또는 null
function season(t, M, D, south) {
  const md = M * 100 + D, inR = (a, b) => (a <= b ? md >= a && md <= b : md >= a || md <= b);
  let m = /^(\d{1,2})\/(\d{1,2})\s*[–~\-]\s*(\d{1,2})\/(\d{1,2})/.exec(t) || /^(\d{1,2})월 ?(\d{1,2})일\s*[–~\-]\s*(\d{1,2})월 ?(\d{1,2})일/.exec(t);
  if (m) return [inR(m[1] * 100 + +m[2], m[3] * 100 + +m[4]), t.slice(m[0].length)];
  m = /^(\d{1,2})월 (초순|상순|중순|하순|초|말)\s*[–~\-]\s*(\d{1,2})월 (초순|상순|중순|하순|초|말)/.exec(t);
  if (m) { const a = m[1] * 100 + DAYS[m[2]], b = m[3] * 100 + ({ 초순: 10, 상순: 10, 초: 7, 중순: 20, 하순: 31, 말: 31 })[m[4]]; const near = x => Math.abs(M * 30 + D - (Math.floor(x / 100) * 30 + x % 100)) < 11; if (near(a) || near(b)) return null; return [inR(a, b), t.slice(m[0].length)]; }
  m = /^(\d{1,2})월 (\d{1,2})일(?=은|에|\s)|^(\d{1,2})\/(\d{1,2})(?=은|에|\s)/.exec(t); if (m) return [M === +(m[1] || m[3]) && D === +(m[2] || m[4]), t.slice(m[0].length), 3];   // 하루만
  m = /^(\d{1,2})월 (\d{1,2})\s*[~–]\s*(\d{1,2})일(?=은|에|\s)/.exec(t); if (m) return [M === +m[1] && D >= +m[2] && D <= +m[3], t.slice(m[0].length), 3];   // 12월 29~30일
  const one = /^(\d{1,2})월?\s*[–~\-]\s*(?:다음 해 |이듬해 )?(\d{1,2})월|^(\d{1,2})월(?! ?\d{1,2}일|\s*[–~\-]| [초상중하말])/;
  if ((m = one.exec(t))) { let hit = false, s = t; for (;;) { const x = one.exec(s); if (!x) break; const a = +(x[1] || x[3]), b = +(x[2] || x[3]); if (a > 12 || b > 12) return null; hit ||= a <= b ? M >= a && M <= b : M >= a || M <= b; s = s.slice(x[0].length); const c = /^\s*[·,]\s*(?=\d{1,2}월?\s*[–~\-]\s*\d{1,2}월|\d{1,2}월)/.exec(s); if (!c) break; s = s.slice(c[0].length); } return [hit, s]; }
  m = /^(봄|여름|가을|겨울|하절기|동절기)((?:\s*[·,]\s*(?:봄|여름|가을|겨울))*)(?:철)?(?=\s|$|은|에)/.exec(t);
  if (m) { const L = (m[1] + m[2]).split(/\s*[·,]\s*/), k = south ? (M + 5) % 12 + 1 : M; const seas = Object.keys(NTH).slice(0, 4).find(x => NTH[x].includes(k)); return [L.some(x => NTH[x].includes(k)), t.slice(m[0].length), L.length === 1 ? seas : '']; }
  return null;
}
function wdays(t, d, hol) {
  let m = /^(매일|평일|주말)(?:\s*(?:·|과|및|,)\s*공휴일)?(?:은|에는|에)?(?=\s|$)/.exec(t);
  if (m) return [m[1] === '매일' ? true : m[1] === '평일' ? d > 0 && d < 6 : d === 0 || d === 6, t.slice(m[0].length), m[1] === '매일' ? 0 : 1];
  m = /^((?:[월화수목금토일](?:요일)?(?:\s*[·,–~\-]\s*(?=[월화수목금토일공]))?)+)(?:\s*·?\s*공휴일)?(?:은|에는|에)?(?=\s|$)/.exec(t); if (!m || (/^[월화수목금토일]$/.test(m[1]) && !/^\s*(?:\d|휴)/.test(t.slice(m[0].length)) && !/^.은/.test(m[0]))) return null;
  const g = m[1].replace(/요일|\s/g, ''), S = new Set(); for (let i = 0; i < g.length; i++) { const a = W.indexOf(g[i]); if (a < 0) continue; S.add(a); if (/[–~\-]/.test(g[i + 1] || '')) { const b = W.indexOf(g[i + 2]); if (b < 0) return null; for (let k = a; k !== b; k = (k + 1) % 7) S.add(k); } }
  return [S.has(d), t.slice(m[0].length), 1];
}
export function hoursPlus(h0, key, south) {
  const K = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(key || ''); if (!K || !h0) return null;
  const M = +K[2], D = +K[3], wd = new Date(+K[1], M - 1, D).getDay();
  let h = String(h0).trim(); if (/약 ?\d|보통|출발|투어|공연|상영|가게|점포|날짜마다|날마다|시설마다|일출|일몰|해 ?뜰|해 ?질|확인|미사|예배|썰물|간조|기준|안내는|부정기|예약|프로그램|체험|게이트|매장|식당/.test(h)) return null;
  h = h.replace(/^(?:계절|시기|요일|달)마다 다름\s*[:,]\s*/, '').replace(/^운영\s+/, '').replace(/[,\s]*바뀔 수 있음$/, '').replace(/,\s*관람은 [\d:]+\s*[~–-]\s*[\d:]+에 \d+분마다 시작$/, '');
  // 입장 마감·매표처럼 여닫는 시각이 아닌 것은 뺌
  const LAST = `(?:최종|마지막) 입장은? (?:닫기|폐관|폐장|마감) ?\\d+(?:시간|분) 전(?:까지)?|(?:닫기|폐관|폐장|마감) ?\\d+(?:시간|분) 전(?:까지)?(?: 입장| 매표)?(?: 마감)?|(?:매표|입장)는? (?:닫기|폐관|폐장|마감) ?\\d+(?:시간|분) 전까지|(?:최종|마지막)\\s*(?:입장|입실|매표|탑승)(?:은|이)?\\s*(?:${T}|(?:마감|종료|폐장|폐관)?\\s*\\d+(?:시간|분)\\s*전(?:까지)?)(?:까지)?|(?:입장|매표|검표|입장권)(?:은|는)?\\s*${T}(?:까지)?|${T}\\s*(?:입장|매표|입장권 판매)\\s*(?:마감|종료)|${T} 이후 입장 불가`;
  h = h.replace(new RegExp(`\\s*\\((?:${LAST})(?:\\s*[,·]\\s*(?:${LAST}))*\\)`, 'g'), '').replace(new RegExp(`\\s*[,;·]\\s*(?:${LAST})(?=\\s*(?:[,;)]|$))`, 'g'), '');
  // 'T–T(4–10월)' → '4–10월 T–T'
  h = h.replace(new RegExp(`(${T}\\s*[–~\\-]\\s*${T})\\s*\\(((?:\\d{1,2}(?:\\/\\d{1,2}|월)?[^()가-힣]*(?:월[^()가-힣]*)*|봄|여름|가을|겨울|평일|주말|[월화수목금토일–~·\\- ]+))\\)`, 'g'), '$2 $1');
  if (/[()]/.test(h)) return null;
  const P = h.split(/\s*[;,]\s*|\s+\/\s+/).map(x => x.trim()).filter(Boolean); if (!P.length || P.length > 12) return null;
  let sea = { on: true, set: 0 }, day = { on: true, set: 0 }, prevR = false, any = false; const out = []; let baseAll = [];
  for (let t of P) {
    let cS = null, cD = null, touched = false;
    for (let i = 0; i < 3; i++) { const a = !cS && season(t, M, D, south); if (a) { cS = { on: a[0], set: a[2] === 3 ? 3 : 1 }; t = a[1].trim().replace(/^(?:은|에는|에)\s*/, ''); touched = true; continue; } const b = !cD && wdays(t, wd); if (b) { cD = { on: b[0], set: b[2] }; t = b[1].trim(); touched = true; continue; } break; }
    if (cS && cS.set < 3 && !cD && day.set && R.test(t)) return null;   // '화–토 10–14, 15–18(10–5월)' 처럼 요일이 어디까지 걸리는지 모름
    if (cS) { sea = cS; day = cD || { on: true, set: 0 }; } else if (cD) day = cD;
    const on = sea.on && day.on, spec = sea.set + day.set;
    if (/^(?:휴무|휴관|휴장|닫음|휴원|정기 휴무)$/.test(t)) { if (!touched) return null; if (on) out.push({ off: 1, spec }); any = true; prevR = false; continue; }
    if (/^24시간$|^종일$/.test(t)) { if (on) out.push({ r: [0, 1440], spec, n: touched }); any = true; prevR = true; continue; }
    let m = R.exec(t);
    if (m) { let rest = t.slice(m[0].length).trim(); const a = min(m[1]); let b = min(m[2]); if (b <= a) b += 1440; if (b - a > 1440) return null;
      const L = [[a, b]]; while (rest) { const x = /^\s*[·및와과]\s*/.exec(rest); const y = R.exec(rest.slice(x?.[0].length || 0)); if (!x && !y) return null; if (!y) return null; const c = min(y[1]); let e = min(y[2]); if (e <= c) e += 1440; L.push([c, e]); rest = rest.slice((x?.[0].length || 0) + y[0].length).trim(); }
      if (on) L.forEach((r, i) => out.push({ r, spec, n: touched && !i, add: (!touched && prevR) || i > 0 })); any = true; prevR = true; continue; }
    // '목요일은 21:00까지' '토·일은 09:30부터' '4~9월은 17:45까지'
    m = new RegExp(`^(${T})(까지|부터)$`).exec(t);
    if (m && touched && any) { if (on) out.push({ [m[2] === '까지' ? 'to' : 'from']: min(m[1]), spec }); sea = cS && !cD ? { on: true, set: 0 } : sea; continue; }
    return null;
  }
  if (!any) return null;
  // 더 자세한 조건이 이김, 같은 조건이 두 번이면 앞뒤가 다를 때만 모름
  const top = Math.max(-1, ...out.filter(o => o.r || o.off).map(o => o.spec)), L = out.filter(o => (o.r || o.off) && o.spec === top); if (!L.length) return null;
  if (L.some(o => o.off)) return L.every(o => o.off) ? { off: 1 } : null;
  if (L.filter(o => !o.add).length > 1) return null;
  let s = L.map(o => [...o.r]).sort((a, b) => a[0] - b[0]); for (let i = 1; i < s.length; i++) if (s[i][0] < s[i - 1][1]) return null;
  for (const o of out) { if (o.to != null) { let b = o.to; const z = s[s.length - 1]; if (b <= z[0]) b += 1440; z[1] = b; } if (o.from != null) { if (o.from >= s[0][1]) return null; s[0][0] = o.from; } }
  return { s };
}

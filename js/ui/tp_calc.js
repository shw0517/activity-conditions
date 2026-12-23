/* 내 여행 표의 계산(12-23). '=' 로 시작하는 칸만 셈. 글자를 코드로 돌리지 않고 직접 읽음.
   더하기 빼기 곱하기 나누기, 칸 이름(B2), 범위(B2:B5), 함수: 합계 평균 최대 최소 개수 반올림 만약 나누기 환율 (영어 이름도 됨) */
const FN = {
  SUM: a => nums(a).reduce((x, y) => x + y, 0), AVERAGE: a => { const n = nums(a); return n.length ? n.reduce((x, y) => x + y, 0) / n.length : 0; },
  MAX: a => { const n = nums(a); return n.length ? Math.max(...n) : 0; }, MIN: a => { const n = nums(a); return n.length ? Math.min(...n) : 0; }, COUNT: a => nums(a).length,
  ROUND: ([v, d = 0]) => { const k = 10 ** num(d); return Math.round(num(v) * k) / k; }, ABS: ([v]) => Math.abs(num(v)), DIVIDE: ([a, b]) => { if (!num(b)) throw new Error('0'); return num(a) / num(b); },
};
const KO = { 합계: 'SUM', 평균: 'AVERAGE', 최대: 'MAX', 최소: 'MIN', 개수: 'COUNT', 반올림: 'ROUND', 만약: 'IF', 나누기: 'DIVIDE', 환율: 'FX', AVG: 'AVERAGE' };
const flat = a => a.flatMap(x => (Array.isArray(x) ? flat(x) : [x]));
export const num = v => { if (typeof v === 'number') return v; if (v === true) return 1; const m = String(v ?? '').replace(/[,\s]/g, '').match(/-?\d+(?:\.\d+)?/); return m ? +m[0] : 0; };
const isN = v => typeof v === 'number' || /^\s*[^\d\s.-]{0,3}-?[\d,]+(?:\.\d+)?\s*[^\d\s]{0,4}\s*$/.test(String(v ?? ''));   // '120위안', '₩3,000' 도 숫자로
const nums = a => flat(a).filter(isN).map(num);
export const colName = i => String.fromCharCode(65 + i);
const lex = s => { const o = [], re = /\s*(?:(\d+(?:\.\d+)?)|"([^"]*)"|([A-Za-z]\d{1,2})(?![A-Za-z\d(])|([A-Za-z가-힣]+)|(<=|>=|<>|[-+*/(),:<>=%]))/y; let m; re.lastIndex = 0; while (re.lastIndex < s.length) { const at = re.lastIndex; m = re.exec(s); if (!m) { if (!s.slice(at).trim()) break; throw new Error('?'); } o.push(m[1] != null ? ['n', +m[1]] : m[2] != null ? ['s', m[2]] : m[3] ? ['r', m[3].toUpperCase()] : m[4] ? ['f', m[4]] : ['o', m[5]]); } return o; };
/* cells: [[글자…]…], fx(금액, 통화) → 내 돈. 돌려주는 값: { v } 또는 { e: '까닭' } */
export function evalCell(cells, r, c, fx, seen = new Set()) {
  const raw = cells[r]?.[c]; if (typeof raw !== 'string' || raw[0] !== '=') return { v: raw ?? '' };
  const key = `${r},${c}`; if (seen.has(key)) return { e: '자기 자신을 계산합니다' }; const S = new Set(seen).add(key);
  const at = n => { const x = n.charCodeAt(0) - 65, y = +n.slice(1) - 1; if (!cells[y] || cells[y][x] == null) throw new Error('없는 칸입니다'); return [y, x]; };
  const val = n => { const [y, x] = at(n), q = evalCell(cells, y, x, fx, S); if (q.e) throw new Error(q.e); return q.v; };
  try {
    const T = lex(raw.slice(1)); let i = 0; const op = o => T[i]?.[0] === 'o' && T[i][1] === o, eat = o => { if (!op(o)) throw new Error('괄호나 쉼표를 확인해 주세요'); i++; };
    const cmp = () => { let a = add(); while (T[i]?.[0] === 'o' && /^(<|>|=|<=|>=|<>)$/.test(T[i][1])) { const o = T[i++][1], b = add(), s = !isN(a) || !isN(b), x = s ? String(a) : num(a), y = s ? String(b) : num(b); a = o === '<' ? x < y : o === '>' ? x > y : o === '=' ? x === y : o === '<=' ? x <= y : o === '>=' ? x >= y : x !== y; } return a; };
    const add = () => { let a = mul(); while (op('+') || op('-')) { const o = T[i++][1], b = mul(); a = o === '+' ? num(a) + num(b) : num(a) - num(b); } return a; };
    const mul = () => { let a = un(); while (op('*') || op('/')) { const o = T[i++][1], b = un(); if (o === '/' && !num(b)) throw new Error('0으로 나눌 수 없습니다'); a = o === '*' ? num(a) * num(b) : num(a) / num(b); } return a; };
    const un = () => { if (op('-')) { i++; return -num(un()); } if (op('+')) { i++; return un(); } let a = at1(); while (op('%')) { i++; a = num(a) / 100; } return a; };
    const at1 = () => {
      const t = T[i++]; if (!t) throw new Error('식이 끝나지 않았습니다'); if (t[0] === 'n' || t[0] === 's') return t[1];
      if (t[0] === 'r') { if (op(':')) { i++; const e = T[i++]; if (e?.[0] !== 'r') throw new Error('범위를 확인해 주세요'); const [a, b] = at(t[1]), [c2, d] = at(e[1]), o = []; for (let y = Math.min(a, c2); y <= Math.max(a, c2); y++) for (let x = Math.min(b, d); x <= Math.max(b, d); x++) o.push(val(colName(x) + (y + 1))); return o; } return val(t[1]); }
      if (t[0] === 'f') { const n = KO[t[1]] || t[1].toUpperCase(); eat('('); const a = []; if (!op(')')) { a.push(cmp()); while (op(',')) { i++; a.push(cmp()); } } eat(')'); if (n === 'IF') return a[0] ? a[1] ?? '' : a[2] ?? ''; if (n === 'FX') { const v = fx?.(num(a[0]), String(a[1] || '').toUpperCase()); if (v == null) throw new Error('환율이 없는 통화입니다'); return v; } if (!FN[n]) throw new Error('모르는 함수입니다'); return FN[n](a); }
      if (t[1] === '(') { const v = cmp(); eat(')'); return v; } throw new Error('식을 확인해 주세요');
    };
    const v = cmp(); if (i < T.length) throw new Error('식을 확인해 주세요'); return { v: Array.isArray(v) ? v[0] : v };
  } catch (e) { return { e: e.message === '?' || e.message === '0' ? '식을 확인해 주세요' : e.message }; }
}
export const show = v => (typeof v === 'number' ? (Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 100) / 100).toLocaleString() : v === true ? '예' : v === false ? '아니오' : String(v));

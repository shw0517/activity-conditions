// 기상청 단기예보(공공데이터포털 VilageFcstInfoService_2.0/getVilageFcst) — 한국 첫 사흘(1시간 간격 구간)에 덮어쓴다.
// 출처 표기: 기상청(공공누리 제1유형). 키는 환경 값 DATA_GO_KR_KEY 에서만 읽는다(코드·응답에 남기지 않는다).
//
// 격자 변환: 기상청 동네예보 격자(Lambert 정각원추, 5km). 기상청 공개 변환식 상수
//   RE=6371.00877 km, GRID=5 km, SLAT1=30°, SLAT2=60°, OLON=126°, OLAT=38°, XO=43, YO=136
// 범주 문자열(PCP·SNO)·하늘상태 규칙: 기상청 단기예보 활용가이드 '코드값 정보'.

const RE = 6371.00877, GRID = 5.0, SLAT1 = 30.0, SLAT2 = 60.0, OLON = 126.0, OLAT = 38.0, XO = 43, YO = 136;
const D = Math.PI / 180;

export function toGrid(lat, lon) {
  const re = RE / GRID, s1 = SLAT1 * D, s2 = SLAT2 * D, olon = OLON * D, olat = OLAT * D;
  let sn = Math.tan(Math.PI * 0.25 + s2 * 0.5) / Math.tan(Math.PI * 0.25 + s1 * 0.5);
  sn = Math.log(Math.cos(s1) / Math.cos(s2)) / Math.log(sn);
  let sf = Math.tan(Math.PI * 0.25 + s1 * 0.5); sf = Math.pow(sf, sn) * Math.cos(s1) / sn;
  let ro = Math.tan(Math.PI * 0.25 + olat * 0.5); ro = re * sf / Math.pow(ro, sn);
  let ra = Math.tan(Math.PI * 0.25 + lat * D * 0.5); ra = re * sf / Math.pow(ra, sn);
  let theta = lon * D - olon;
  if (theta > Math.PI) theta -= 2 * Math.PI;
  if (theta < -Math.PI) theta += 2 * Math.PI;
  theta *= sn;
  return { nx: Math.floor(ra * Math.sin(theta) + XO + 0.5), ny: Math.floor(ro - ra * Math.cos(theta) + YO + 0.5) };   // XO·YO 는 1부터 세는 격자 번호(원 C 코드의 xo=210/5, +1.5 와 같음)
}

// 남한 둘레(독도·마라도 포함) 안이고 격자 범위(149x253) 안이면 기상청 자료를 쓴다
export function inKorea(lat, lon) {
  if (!(lat >= 32.9 && lat <= 38.7 && lon >= 124.4 && lon <= 132.0)) return false;
  // 네모 칸 안의 일본(규슈·쓰시마·이키·혼슈 서쪽)은 뺀다. 기상청 격자 밖이라 -999(자료 없음)가 와서 값이 망가졌다(12-08, 아소·구주·히라오다이)
  // 울릉도·독도(북위 37°대, 동경 130.8~131.9°)는 위도가 높아 그대로 한국
  if ((lat < 35.0 && lon > 129.15) || (lat < 36.5 && lon > 130.0)) return false;
  const { nx, ny } = toGrid(lat, lon);
  return nx >= 1 && nx <= 149 && ny >= 1 && ny <= 253;
}

// 발표시각: 02·05·08·11·14·17·20·23시(KST), 발표 10분 뒤부터 조회 가능 → 15분 여유
export function baseTime(now = Date.now()) {
  const k = new Date(now + 9 * 3600e3 - 15 * 60e3);
  let h = k.getUTCHours(), day = new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()));
  let bh = [23, 20, 17, 14, 11, 8, 5, 2].find(x => x <= h);
  if (bh == null) { bh = 23; day = new Date(day.getTime() - 864e5); }
  const ymd = `${day.getUTCFullYear()}${String(day.getUTCMonth() + 1).padStart(2, '0')}${String(day.getUTCDate()).padStart(2, '0')}`;
  return { date: ymd, time: `${String(bh).padStart(2, '0')}00`, ms: day.getTime() + (bh - 9) * 3600e3 };
}

export function vilageUrl(key, base, nx, ny) {
  const k = /%[0-9A-Fa-f]{2}/.test(key) ? key : encodeURIComponent(key);   // 인코딩 키·디코딩 키 둘 다 받는다
  return `https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getVilageFcst?serviceKey=${k}&pageNo=1&numOfRows=2000&dataType=JSON&base_date=${base.date}&base_time=${base.time}&nx=${nx}&ny=${ny}`;
}

// 응답 → 항목 배열. 키 오류 등은 JSON 대신 XML 로 온다.
export async function fetchVilage(key, base, nx, ny, fetchFn = fetch) {
  const r = await fetchFn(vilageUrl(key, base, nx, ny), { headers: { 'User-Agent': 'gonogo.kr data pipeline (https://gonogo.kr/)' } });
  const txt = await r.text();
  if (!r.ok) return { error: `HTTP ${r.status}` };
  let j; try { j = JSON.parse(txt); } catch { return { error: (txt.match(/<returnAuthMsg>([^<]+)/) || txt.match(/<resultMsg>([^<]+)/) || [, 'not json'])[1] }; }
  const head = j?.response?.header;
  if (head?.resultCode !== '00') return { error: `${head?.resultCode} ${head?.resultMsg}` };
  return { items: j.response.body?.items?.item || [] };
}

// 'PCP' 1시간 강수량 범주 문자열 → mm. 미만은 절반, 범위는 가운데, 이상은 아래 끝.
export function parseAmount(s) {
  if (s == null) return null;
  s = String(s).trim();
  if (s === '' || s === '-' || /없음/.test(s)) return 0;
  let m = s.match(/^([\d.]+)\s*~\s*([\d.]+)/); if (m) return (Number(m[1]) + Number(m[2])) / 2;
  m = s.match(/^([\d.]+)\s*(mm|cm)?\s*미만/); if (m) return Number(m[1]) / 2;
  m = s.match(/^([\d.]+)\s*(mm|cm)?\s*이상/); if (m) return Number(m[1]);
  m = s.match(/^-?[\d.]+/); return m ? Number(m[0]) : null;
}
// 하늘상태 → 운량(%). 기상청 규칙: 맑음 전운량 0~5, 구름많음 6~8, 흐림 9~10(10분위) → 구간 가운데
export const SKY_CLOUD = { 1: 25, 3: 70, 4: 95 };

// 항목 → { base, hours: Map(UTC ms → {TMP, REH, ...}) } — 1시간 간격이 이어지는 구간만(연장 기간은 3시간·정성 코드라 뺀다)
export function parseVilage(items) {
  const byT = new Map();
  for (const it of items) {
    const t = Date.UTC(+it.fcstDate.slice(0, 4), +it.fcstDate.slice(4, 6) - 1, +it.fcstDate.slice(6, 8), +it.fcstTime.slice(0, 2), +it.fcstTime.slice(2, 4)) - 9 * 3600e3;
    if (!byT.has(t)) byT.set(t, {});
    byT.get(t)[it.category] = it.fcstValue;
  }
  const ts = [...byT.keys()].filter(t => byT.get(t).TMP != null).sort((a, b) => a - b);
  let end = ts.length ? ts[0] : null;
  for (let i = 1; i < ts.length; i++) { if (ts[i] - ts[i - 1] !== 3600e3) break; end = ts[i]; }
  const hours = new Map();
  for (const t of ts) {
    if (t > end) break;
    const x = byT.get(t), num = k => { if (x[k] == null || x[k] === '') return null; const n = Number(x[k]); return !isFinite(n) || n <= -900 || n >= 900 ? null : n; };   // -999·900 이상 = 기상청 '자료 없음'
    hours.set(t, {
      TMP: num('TMP'), REH: num('REH'), WSD: num('WSD'), VEC: num('VEC'), POP: num('POP'),
      PTY: num('PTY'), SKY: num('SKY'), PCP: parseAmount(x.PCP), SNO: parseAmount(x.SNO),
    });
  }
  const it0 = items[0];
  return { base: it0 ? `${it0.baseDate}${it0.baseTime}` : null, nx: it0?.nx, ny: it0?.ny, hours, end };
}

// 압축(캐시 저장용): [[ms, TMP, REH, WSD, VEC, POP, PTY, SKY, PCP, SNO], ...]
const KEYS = ['TMP', 'REH', 'WSD', 'VEC', 'POP', 'PTY', 'SKY', 'PCP', 'SNO'];
export const packKma = k => ({ base: k.base, nx: k.nx, ny: k.ny, end: k.end, rows: [...k.hours].map(([t, x]) => [t, ...KEYS.map(c => x[c])]) });
export const unpackKma = p => ({ base: p.base, nx: p.nx, ny: p.ny, end: p.end, hours: new Map(p.rows.map(r => [r[0], Object.fromEntries(KEYS.map((c, i) => [c, r[i + 1]]))])) });

// 시계열(readPoint 결과)에 기상청 값을 덮어쓴다. 기상청이 주지 않는 값(층별 구름·CAPE·돌풍·시정·120m 바람 등)은 모델 값 그대로.
export function overlayKma(series, kma, lib) {
  const V = series.v, idx = new Map(series.times.map((t, i) => [t, i]));
  let n = 0;
  for (const [t, x] of kma.hours) {
    const i = idx.get(t); if (i == null) continue;
    const set = (k, val) => { if (val != null && isFinite(val) && V[k]) V[k][i] = val; };
    set('temp', x.TMP); set('rh', x.REH); set('wind', x.WSD); set('windDir', x.VEC); set('pop', x.POP);
    if (x.TMP != null && x.REH != null) set('dew', Math.round(lib.dewFrom(x.TMP, x.REH) * 10) / 10);
    set('rain', x.PCP); set('snow', x.SNO);
    if (x.SKY != null && SKY_CLOUD[x.SKY] != null) set('cloud', SKY_CLOUD[x.SKY]);
    if (V.gust[i] != null && x.WSD != null && V.gust[i] < x.WSD) V.gust[i] = x.WSD;
    // 날씨 코드: 강수형태(PTY 0 없음, 1 비, 2 비/눈, 3 눈, 4 소나기) + 양. 모델이 뇌우를 내면 비가 있을 때만 유지
    const wasThunder = V.wcode[i] === 95, r = x.PCP ?? 0, s = x.SNO ?? 0;
    let c;
    if (!x.PTY) c = lib.cloudCode(V.cloud[i]);
    else if (x.PTY === 3 || (x.PTY === 2 && s > 0)) c = lib.snowCode(s, false);
    else c = lib.rainCode(r, x.PTY === 4);
    if (wasThunder && x.PTY && x.PTY !== 3) c = 95;
    V.wcode[i] = c;
    lib.refeel(V, i);
    n++;
  }
  series.kma = { base: kma.base, nx: kma.nx, ny: kma.ny, hours: n, until: kma.end };
  return n;
}

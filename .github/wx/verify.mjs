// 실제 관측으로 채점: compare.mjs 가 저장한 예보(우리·Open-Meteo, 앞으로 72시간)를, 시간이 지난 뒤 근처 공항 실측(METAR)과 맞춘다.
// 관측: NOAA Aviation Weather Center 공개 API(aviationweather.gov, 열쇠 없음, 미국 정부 자료). 장소에서 30km 안 공항만 쓴다.
// 결과: $WX_CACHE/verify_scores.json 에 누적(한국·해외 × 예보 시차 0~24·24~48·48~72시간 × 변수별 오차 합) → 요약 verify_summary.json
// 변수: 기온(℃), 바람·돌풍(m/s), 시정(m, 10km 넘으면 10km로 맞춤), 구름(%), 비(관측 RA·DZ·SN·TS 있음 vs 예보 0.2mm 이상 — 맞으면 0 틀리면 1)
import fs from 'node:fs';
import path from 'node:path';
const CACHE = process.env.WX_CACHE, OUT = process.env.WX_OUT || '.';
if (!CACHE) { console.log('no WX_CACHE'); process.exit(0); }
const VD = path.join(CACHE, 'verify'), SF = path.join(CACHE, 'verify_scores.json');
const UA = 'gonogo.kr data pipeline (https://gonogo.kr/)';
const sleep = ms => new Promise(ok => setTimeout(ok, ms));
async function getJSON(url) { for (let k = 0; k < 3; k++) { try { const r = await fetch(url, { headers: { 'User-Agent': UA } }); if (r.ok) return await r.json(); if (r.status === 204) return []; } catch { /* 다시 */ } await sleep(1500 * (k + 1)); } return null; }
const km = (a, b, c, d) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
const S = fs.existsSync(SF) ? JSON.parse(fs.readFileSync(SF, 'utf8')) : { stations: {}, tot: {}, scored: {} };
for (const B of Object.values(S.tot)) for (const K of Object.values(B)) for (const x of Object.values(K)) if (x.nm == null) x.nm = x.n;   // 예전 기록: Open-Meteo 도 늘 같이 셌다
const now = Date.now();
const COVER = { CLR: 0, SKC: 0, NSC: 0, NCD: 0, CAVOK: 0, FEW: 19, SCT: 44, BKN: 75, OVC: 100, OVX: 100, VV: 100 };
const obsOf = o => {
  const cl = (o.clouds || []).map(c => COVER[c.cover]).filter(x => x != null);
  const vis = o.visib == null ? null : String(o.visib).includes('+') ? 16000 : +o.visib * 1609;
  return { temp: o.temp ?? null, wind: o.wspd == null ? null : o.wspd * 0.5144, gust: o.wgst != null ? o.wgst * 0.5144 : o.wspd != null ? o.wspd * 0.5144 : null,
    vis: vis == null ? null : Math.min(vis, 10000), cloud: cl.length ? Math.max(...cl) : (o.cover && COVER[o.cover] != null ? COVER[o.cover] : null), rain: /RA|DZ|SN|TS|SH|GR|PL/.test(o.wxString || '') ? 1 : 0 };
};
const metarCache = {};
async function stationFor(p) {
  if (p.id in S.stations) return S.stations[p.id];
  const L = await getJSON(`https://aviationweather.gov/api/data/metar?bbox=${(p.lat - 0.3).toFixed(2)},${(p.lon - 0.4).toFixed(2)},${(p.lat + 0.3).toFixed(2)},${(p.lon + 0.4).toFixed(2)}&hours=3&format=json`);
  await sleep(700);
  if (L == null) return undefined;   // 다음에 다시
  const best = (L || []).map(o => ({ id: o.icaoId, d: km(p.lat, p.lon, o.lat, o.lon) })).filter(x => x.d <= 30).sort((a, b) => a.d - b.d)[0];
  return (S.stations[p.id] = best ? best.id : null);
}
async function metars(icao) {
  if (metarCache[icao]) return metarCache[icao];
  const L = await getJSON(`https://aviationweather.gov/api/data/metar?ids=${icao}&hours=96&format=json`); await sleep(700);
  const byH = new Map();
  for (const o of L || []) { const t = o.obsTime * 1000, h = Math.round(t / 3600e3) * 3600e3; if (Math.abs(t - h) > 35 * 60e3) continue; const prev = byH.get(h); if (!prev || o.metarType === 'METAR') byH.set(h, obsOf(o)); }
  return (metarCache[icao] = byH);
}
const add = (reg, b, k, src, e) => { const x = (((S.tot[reg] ||= {})[b] ||= {})[k] ||= { n: 0, ours: 0, om: 0, nm: 0 }); if (src === 'n' || src === 'nm') x[src] = (x[src] || 0) + 1; else x[src] += e; };
let files = fs.existsSync(VD) ? fs.readdirSync(VD).filter(f => f.endsWith('.json')) : [], scoredNow = 0;
for (const f of files) {
  const snap = JSON.parse(fs.readFileSync(path.join(VD, f), 'utf8'));
  if (now - snap.made > 4.5 * 864e5) { fs.rmSync(path.join(VD, f)); continue; }
  const until = S.scored[snap.run] || 0;   // 이미 채점한 시각 다음부터
  const limit = now - 2 * 3600e3;
  for (const p of snap.places) {
    const st = await stationFor(p); if (!st) continue;
    const obs = await metars(st);
    p.times.forEach((t, i) => {
      if (t <= until || t > limit) return;
      const o = obs.get(t); if (!o) return;
      const lead = Math.floor((t - snap.made) / 864e5); if (lead < 0 || lead > 2) return;
      const b = ['0-24h', '24-48h', '48-72h'][lead], reg = p.kr ? 'korea' : 'abroad';
      for (const k of ['temp', 'wind', 'gust', 'vis', 'cloud', 'rain']) {
        let a = p.ours[k]?.[i], m = p.om?.[k]?.[i], ob = o[k];   // m(Open-Meteo)은 12-09부터 보통 없다
        if (a == null || ob == null) continue;
        if (k === 'vis') { a = Math.min(a, 10000); if (m != null) m = Math.min(m, 10000); }
        if (k === 'rain') { a = a >= 0.2 ? 1 : 0; if (m != null) m = m >= 0.2 ? 1 : 0; }
        add(reg, b, k, 'n'); add(reg, b, k, 'ours', Math.abs(a - ob)); if (m != null) { add(reg, b, k, 'nm'); add(reg, b, k, 'om', Math.abs(m - ob)); } scoredNow++;
      }
    });
  }
  S.scored[snap.run] = limit;
}
fs.writeFileSync(SF, JSON.stringify(S));
// 요약: 변수별 평균 오차(우리 vs Open-Meteo)와 이긴 쪽
const sum = { made: new Date().toISOString(), scoredNow, stationsFound: Object.values(S.stations).filter(Boolean).length, stationsNone: Object.values(S.stations).filter(x => x === null).length, table: {} };
for (const [reg, B] of Object.entries(S.tot)) for (const [b, K] of Object.entries(B)) for (const [k, x] of Object.entries(K)) {
  if (!x.n) continue; const o = x.ours / x.n, nm = x.nm ?? x.n, m = nm ? x.om / nm : null;   // 예전 기록(nm 없음)은 n 으로
  ((sum.table[reg] ||= {})[b] ||= {})[k] = { n: x.n, ours: +o.toFixed(2), om: m == null ? null : +m.toFixed(2), better: m == null ? '-' : Math.abs(o - m) < 0.02 * Math.max(o, m, 1e-9) ? '같음' : o < m ? '우리' : 'OM' };
}
fs.writeFileSync(path.join(OUT, 'verify_summary.json'), JSON.stringify(sum));
console.log('verify', JSON.stringify(sum));

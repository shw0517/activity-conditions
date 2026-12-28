// 해·달·은하수 중심 계산. API 없이 계산으로 나온다(astronomy-engine, MIT, 정확도 약 ±1각분).
// vendor/astronomy.browser.min.js 가 전역 Astronomy 를 만든다.
const A = () => window.Astronomy;

// 은하수 중심(궁수자리 A*) J2000 적경·적위. 세차로 생기는 차이는 1° 미만이라 무시한다.
const GC_RA = 17.7611, GC_DEC = -29.0078;

const obs = (lat, lon) => new (A().Observer)(lat, lon, 0);

function altOf(body, ms, lat, lon) {
  const o = obs(lat, lon), d = new Date(ms);
  const eq = A().Equator(body, d, o, true, true);
  return A().Horizon(d, o, eq.ra, eq.dec, 'normal');
}

export const sunAlt = (ms, lat, lon) => altOf('Sun', ms, lat, lon).altitude;
export const moonPos = (ms, lat, lon) => altOf('Moon', ms, lat, lon);
export const moonIllum = ms => A().Illumination('Moon', new Date(ms)).phase_fraction; // 0~1

// 은하 좌표(l, b) → 지평 좌표. 은하수 띠를 그릴 때 쓴다(J2000 은하 북극 기준).
const D = Math.PI / 180;
export function galacticToHorizon(l, b, ms, lat, lon) {
  const aG = 192.85948 * D, dG = 27.12825 * D, lN = 122.93192 * D;
  const L = l * D, B = b * D;
  const sinDec = Math.sin(dG) * Math.sin(B) + Math.cos(dG) * Math.cos(B) * Math.cos(lN - L);
  const dec = Math.asin(sinDec);
  const ra = aG + Math.atan2(Math.cos(B) * Math.sin(lN - L), Math.cos(dG) * Math.sin(B) - Math.sin(dG) * Math.cos(B) * Math.cos(lN - L));
  const raH = (((ra / D) % 360) + 360) % 360 / 15;
  return A().Horizon(new Date(ms), obs(lat, lon), raH, dec / D, 'normal');
}

export function gcPos(ms, lat, lon) {
  return A().Horizon(new Date(ms), obs(lat, lon), GC_RA, GC_DEC, 'normal');
}

// 해 고도로 하늘 밝기 단계를 나눈다
export function skyPhase(sunAltDeg) {
  if (sunAltDeg > -0.833) return { id: 'day', label: '낮' };
  if (sunAltDeg > -6) return { id: 'civil', label: '시민 박명' };
  if (sunAltDeg > -12) return { id: 'nautical', label: '항해 박명' };
  if (sunAltDeg > -18) return { id: 'astro', label: '천문 박명' };
  return { id: 'dark', label: '완전히 어두움' };
}

const t = r => (r ? r.date.getTime() : null);

// 한 밤의 요약: startMs(그날 정오 무렵)부터 다음 날 정오까지
export function nightSummary(startMs, lat, lon) {
  const o = obs(lat, lon), s = new Date(startMs);
  const sunset = t(A().SearchRiseSet('Sun', o, -1, s, 1));
  const dusk = t(A().SearchAltitude('Sun', o, -1, s, 1, -18));
  const dawn = dusk ? t(A().SearchAltitude('Sun', o, +1, new Date(dusk), 1, -18)) : null;
  const sunrise = t(A().SearchRiseSet('Sun', o, +1, new Date(sunset || startMs), 1));
  const moonrise = t(A().SearchRiseSet('Moon', o, +1, s, 1));
  const moonset = t(A().SearchRiseSet('Moon', o, -1, s, 1));
  const mid = dusk && dawn ? (dusk + dawn) / 2 : startMs + 12 * 3600e3;
  return {
    sunset, dusk, dawn, sunrise, moonrise, moonset,
    illum: moonIllum(mid),
    phaseDeg: A().MoonPhase(new Date(mid)),
  };
}

export function moonPhaseName(deg) {
  const names = ['삭(그믐달 없음)', '초승달', '상현달', '차오르는 달', '보름달', '기우는 달', '하현달', '그믐달'];
  return names[Math.round(deg / 45) % 8];
}

// 낮 활동용: 그날 일출·일몰과 시민 박명(해 -6°) 시작·끝
export function sunTimes(dayStartMs, lat, lon) {
  const o = obs(lat, lon), s = new Date(dayStartMs);
  const sunrise = t(A().SearchRiseSet('Sun', o, +1, s, 1));
  const sunset = t(A().SearchRiseSet('Sun', o, -1, s, 1));
  const civilDawn = t(A().SearchAltitude('Sun', o, +1, s, 1, -6));
  const civilDusk = t(A().SearchAltitude('Sun', o, -1, s, 1, -6));
  return { sunrise, sunset, civilDawn, civilDusk };
}

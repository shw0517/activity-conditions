// 직접 계산해서 그리는 그림들(저작권 걱정 없음): 값 곡선, 방향 나침반, 조석 곡선, 밤하늘.
// 색은 CSS 변수(--fg, --muted, --line, --c, --accent)를 따른다.
import { local } from '../engine/engine.js?v=20261211084648';
import { moonPos, moonIllum, gcPos, galacticToHorizon, nightSummary, sunAlt } from '../engine/astro.js?v=20261211084648';
import { dirName } from '../activities/diving.js?v=20261211084648';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- 값 곡선: 실제 값 + 기준선 + 날씨 관문에 막힌 시간 빗금 ----------
export function lineChart(spec, hours, data, hi) {
  const n = hours.length, W = 320, H = 96, P = { l: 30, r: 6, t: 8, b: 16 };
  const cw = (W - P.l - P.r) / n;
  const vals = hours.map(h => data.v[spec.key]?.[h.i]);
  if (vals.every(x => x == null)) return '';
  const max = Math.max(spec.max, ...vals.filter(x => x != null));
  const lo = Math.min(0, ...vals.filter(x => x != null));   // 음수 값(조위 등)이 있으면 바닥을 그만큼 내린다(그래프가 아래로 빠져나가던 것, 12-10)
  const y = val => P.t + (H - P.t - P.b) * (1 - (Math.min(val, max) - lo) / ((max - lo) || 1));
  const x = k => P.l + cw * k + cw / 2;
  const blocked = hours.map((h, k) => h.blockedAt === 0 ? `<rect x="${P.l + cw * k}" y="${P.t}" width="${cw}" height="${H - P.t - P.b}" fill="url(#hatch)"/>` : '').join('');
  const sel = `<rect x="${P.l + cw * hi}" y="${P.t}" width="${cw}" height="${H - P.t - P.b}" class="g-sel"/>`;
  const lines = spec.lines.map(t => t <= max ? `<line x1="${P.l}" x2="${W - P.r}" y1="${y(t)}" y2="${y(t)}" class="g-th"/><text x="${P.l - 4}" y="${y(t) + 3}" class="g-tick" text-anchor="end">${t}</text>` : '').join('');
  let marks;
  if (spec.bars) {
    marks = vals.map((v, k) => v ? `<rect x="${P.l + cw * k + cw * 0.2}" y="${y(v)}" width="${cw * 0.6}" height="${y(0) - y(v)}" class="g-bar"/>` : '').join('');
  } else {
    const pts = vals.map((v, k) => (v == null ? null : `${x(k)},${y(v)}`)).filter(Boolean).join(' ');
    marks = `<polyline points="${pts}" class="g-line"/>` + vals.map((v, k) => v == null ? '' : `<circle cx="${x(k)}" cy="${y(v)}" r="${k === hi ? 3.5 : 2}" class="g-dot"/>`).join('');
  }
  const ticks = hours.map((h, k) => k % 2 === 0 ? `<text x="${x(k)}" y="${H - 3}" class="g-tick" text-anchor="middle">${local(h.ms, data.offset).h}</text>` : '').join('');
  const cur = vals[hi];
  return `<figure class="fig panel" data-chart="${spec.key}">
    <figcaption><span>${esc(spec.label)}</span><b>${cur == null ? '-' : (Math.round(cur * 10) / 10)}<em>${spec.unit}</em></b></figcaption>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(spec.label)} 시간별 값">
      <defs><pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" class="g-hatch"/></pattern></defs>
      ${blocked}${sel}${lines}${marks}${ticks}
    </svg></figure>`;
}

// ---------- 방향 나침반: 바람·파도·너울이 오는 쪽, 해류가 가는 쪽 ----------
export function compass(data, i) {
  const v = data.v, R = 70, C = 90;
  const pt = (deg, r) => [C + r * Math.sin(deg * Math.PI / 180), C - r * Math.cos(deg * Math.PI / 180)];
  const arrowIn = (deg, cls, label) => {
    if (deg == null) return '';
    const [x1, y1] = pt(deg, R + 4), [x2, y2] = pt(deg, 22);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}" marker-end="url(#ah)"><title>${label}</title></line>`;
  };
  const arrowOut = (deg, cls, label) => {
    if (deg == null) return '';
    const [x1, y1] = pt(deg, 18), [x2, y2] = pt(deg, R - 6);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}" marker-end="url(#ah)"><title>${label}</title></line>`;
  };
  const card = ['북', '동', '남', '서'].map((t, k) => { const [x, y] = pt(k * 90, R - 8); return `<text x="${x}" y="${y + 4}" class="g-card" text-anchor="middle">${t}</text>`; }).join('');
  const f1 = x => (x == null ? '-' : x.toFixed(1));
  return `<figure class="fig panel compass">
    <figcaption><span>방향</span></figcaption>
    <svg viewBox="0 0 180 180" role="img" aria-label="바람, 파도, 너울, 해류 방향">
      <defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="g-ah"/></marker></defs>
      <circle cx="${C}" cy="${C}" r="${R}" class="g-ring"/><circle cx="${C}" cy="${C}" r="3" class="g-dotc"/>
      ${card}
      ${arrowIn(v.windDir[i], 'g-wind', '바람')}
      ${arrowIn(v.waveDir?.[i], 'g-wave', '파도')}
      ${arrowIn(v.swellDir?.[i], 'g-swell', '너울')}
      ${arrowOut(v.currentDir?.[i], 'g-cur', '해류')}
    </svg>
    <ul class="legend">
      <li><i class="k-wind"></i>바람 ${dirName(v.windDir[i])}풍 ${f1(v.wind[i])}m/s</li>
      ${v.waveDir?.[i] != null ? `<li><i class="k-wave"></i>파도 ${dirName(v.waveDir[i])}쪽에서 ${f1(v.wave[i])}m</li>` : ''}
      ${v.swellDir?.[i] != null ? `<li><i class="k-swell"></i>너울 ${dirName(v.swellDir[i])}쪽에서 ${f1(v.swell[i])}m</li>` : ''}
      ${v.currentDir?.[i] != null ? `<li><i class="k-cur"></i>해류 ${dirName(v.currentDir[i])}쪽으로 ${v.current[i].toFixed(2)}m/s</li>` : ''}
    </ul>
    <p class="note">화살표 끝이 가운데(포인트)를 향하면 그쪽에서 들어오는 것입니다. 포인트가 열린 방향과 겹치면 영향이 커집니다.</p>
  </figure>`;
}

// ---------- 조석: 해수면 높이 곡선, 만조·간조 시각, 사리·조금 ----------
export function tideChart(hours, data, hi, place) {
  const t = data.v.tide;
  if (!t || hours.every(h => t[h.i] == null)) return '';
  // 이 날 앞뒤로 조금 넓혀서 그린다(만조·간조가 창 밖에 걸릴 수 있다)
  const i0 = Math.max(0, hours[0].i - 3), i1 = Math.min(t.length - 1, hours[hours.length - 1].i + 3);
  const idx = []; for (let k = i0; k <= i1; k++) if (t[k] != null) idx.push(k);
  const vals = idx.map(k => t[k]);
  const mn = Math.min(...vals), mx = Math.max(...vals), W = 320, H = 110, P = { l: 30, r: 6, t: 14, b: 16 };
  const x = k => P.l + (W - P.l - P.r) * (k - i0) / (i1 - i0);
  const y = val => P.t + (H - P.t - P.b) * (1 - (val - mn) / ((mx - mn) || 1));
  const pts = idx.map(k => `${x(k)},${y(t[k])}`).join(' ');
  const ext = [];
  for (let k = i0 + 1; k < i1; k++) {
    if (t[k] == null || t[k - 1] == null || t[k + 1] == null) continue;
    if (t[k] >= t[k - 1] && t[k] > t[k + 1]) ext.push({ k, hi: true });
    if (t[k] <= t[k - 1] && t[k] < t[k + 1]) ext.push({ k, hi: false });
  }
  const hh = k => { const L = local(data.times[k], data.offset); return `${String(L.h).padStart(2, '0')}:00`; };
  const marks = ext.map(e => `<circle cx="${x(e.k)}" cy="${y(t[e.k])}" r="3" class="g-dot"/><text x="${x(e.k)}" y="${y(t[e.k]) + (e.hi ? -5 : 12)}" class="g-tick" text-anchor="middle">${e.hi ? '만조' : '간조'} ${hh(e.k)}</text>`).join('');
  const cur = hours[hi] ? `<line x1="${x(hours[hi].i)}" x2="${x(hours[hi].i)}" y1="${P.t}" y2="${H - P.b}" class="g-now"/>` : '';
  const ph = (window.Astronomy.MoonPhase(new Date(hours[0].ms)) + 360) % 360;
  const nearSyzygy = Math.min(ph, Math.abs(ph - 180), 360 - ph) < 30;
  const nearQuarter = Math.min(Math.abs(ph - 90), Math.abs(ph - 270)) < 30;
  const range = mx - mn;
  return `<figure class="fig panel">
    <figcaption><span>조석 (해수면 높이)</span><b>${range.toFixed(1)}<em>m 조차</em></b></figcaption>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="조석 곡선">
      <polyline points="${pts}" class="g-line"/>${cur}${marks}
    </svg>
    <p class="note">${nearSyzygy ? '사리 무렵(그믐·보름 전후)이라 조차와 조류가 큰 시기입니다.' : nearQuarter ? '조금 무렵(상현·하현 전후)이라 조차와 조류가 작은 시기입니다.' : '사리와 조금 사이입니다.'} 만조·간조 직후 물 흐름이 잠시 멈추는 시간(정조)이 입수에 유리한 경우가 많습니다. 모델 값이라 항구 조석표와 수십 분 차이가 날 수 있습니다.</p>
  </figure>`;
}

// ---------- 밤하늘: 가운데가 머리 위, 바깥 원이 지평선. 은하수 띠, 은하수 중심, 달 ----------
export function skyChart(ms, place, offset) {
  const C = 120, R = 108;
  // 하늘을 올려다본 모양이라 동쪽이 왼쪽이다(성도와 같은 방향)
  const P = (alt, az) => { const r = R * (90 - alt) / 90; return [C - r * Math.sin(az * Math.PI / 180), C - r * Math.cos(az * Math.PI / 180)]; };
  const band = (b, cls) => {
    let path = '', pen = false;
    for (let l = 0; l <= 360; l += 3) {
      const h = galacticToHorizon(l, b, ms, place.lat, place.lon);
      if (h.altitude < 0) { pen = false; continue; }
      const [x, y] = P(h.altitude, h.azimuth);
      path += `${pen ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)} `; pen = true;
    }
    return path ? `<path d="${path}" class="${cls}"/>` : '';
  };
  const gc = gcPos(ms, place.lat, place.lon), m = moonPos(ms, place.lat, place.lon), il = moonIllum(ms);
  const gcM = gc.altitude > 0 ? (() => { const [x, y] = P(gc.altitude, gc.azimuth); return `<circle cx="${x}" cy="${y}" r="5" class="s-gc"/><text x="${x + 8}" y="${y + 4}" class="g-lab">은하수 중심</text>`; })() : '';
  const moonM = m.altitude > 0 ? (() => { const [x, y] = P(m.altitude, m.azimuth); return `<circle cx="${x}" cy="${y}" r="${6 + il * 6}" class="s-moon"/><text x="${x + 12}" y="${y + 4}" class="g-lab">달 ${Math.round(il * 100)}%</text>`; })() : '';
  const rings = [30, 60].map(a => `<circle cx="${C}" cy="${C}" r="${R * (90 - a) / 90}" class="s-ring"/>`).join('');
  const card = [['북', 0], ['동', 90], ['남', 180], ['서', 270]].map(([t, az]) => { const [x, y] = P(-6, az); return `<text x="${x}" y="${y + 4}" class="g-card" text-anchor="middle">${t}</text>`; }).join('');
  const L = local(ms, offset);
  return `<figure class="fig panel sky">
    <figcaption><span>${L.m}/${L.d} ${L.h}시 하늘</span></figcaption>
    <svg viewBox="-12 -12 264 264" role="img" aria-label="밤하늘 지도">
      <circle cx="${C}" cy="${C}" r="${R}" class="s-horizon"/>${rings}
      ${band(10, 's-band-edge')}${band(-10, 's-band-edge')}${band(0, 's-band')}
      ${gcM}${moonM}${card}
    </svg>
    <p class="note">가운데가 머리 위, 바깥 원이 지평선입니다. 하늘을 올려다본 방향이라 동쪽이 왼쪽입니다. 띠는 은하수가 지나는 자리이며 계산값입니다.</p>
  </figure>`;
}

// ---------- 이 밤: 어두운 시간, 달, 은하수 중심 높이를 한 줄 시간표로 ----------
// 10분마다 해·달·은하수 중심 높이를 계산해 띠(하늘 밝기)와 곡선으로 그린다.
function nightModel(day, data, place) {
  const n = nightSummary(day.hours[0].ms - 6 * 3600e3, place.lat, place.lon);
  const t0 = (n.sunset || day.hours[0].ms) - 30 * 60e3;
  const t1 = (n.sunrise && n.sunrise > t0 ? n.sunrise : day.hours[day.hours.length - 1].ms + 3600e3) + 30 * 60e3;
  const S = [];
  for (let t = t0; t <= t1; t += 10 * 60e3) {
    const g = gcPos(t, place.lat, place.lon), m = moonPos(t, place.lat, place.lon);
    S.push({ t, sun: sunAlt(t, place.lat, place.lon), moon: m.altitude, moonAz: m.azimuth, gc: g.altitude, gcAz: g.azimuth });
  }
  const illum = n.illum;
  // 찍기 좋은 때: 완전히 어둡고(해 -18° 아래), 달이 없거나 어둡고, 은하수 중심이 10° 넘게 떠 있음
  S.forEach(x => { x.good = x.sun < -18 && (x.moon < 0 || illum < 0.2) && x.gc > 10; x.dark = x.sun < -18 && (x.moon < 0 || illum < 0.2); });
  return { n, S, t0, t1, illum };
}
const skyBand = alt => alt > 0 ? 'nb-day' : alt > -6 ? 'nb-civil' : alt > -12 ? 'nb-naut' : alt > -18 ? 'nb-astro' : 'nb-night';
function nightSvg(M, data, hhmm, { W, H, full, selMs }) {
  const P = full ? { l: 44, r: 16, t: 34, b: 46 } : { l: 6, r: 6, t: 18, b: 18 };
  const X = t => P.l + (W - P.l - P.r) * (t - M.t0) / (M.t1 - M.t0);
  const lo = -20, hi = 90, Y = a => P.t + (H - P.t - P.b) * (1 - (Math.max(lo, Math.min(hi, a)) - lo) / (hi - lo));
  const step = (X(M.t0 + 10 * 60e3) - X(M.t0)) + 1.2;
  const bands = M.S.map(x => `<rect x="${X(x.t)}" y="${P.t}" width="${step}" height="${H - P.t - P.b}" class="${skyBand(x.sun)}" shape-rendering="crispEdges"/>`).join('');
  const good = M.S.map(x => x.good ? `<rect x="${X(x.t)}" y="${P.t - (full ? 12 : 8)}" width="${step}" height="${full ? 6 : 4}" class="nb-good"/>` : '').join('');
  const line = (k, cls) => `<polyline class="${cls}" points="${M.S.map(x => `${X(x.t).toFixed(1)},${Y(x[k]).toFixed(1)}`).join(' ')}"/>`;
  const horizon = `<line x1="${P.l}" x2="${W - P.r}" y1="${Y(0)}" y2="${Y(0)}" class="nb-hz"/><rect x="${P.l}" y="${Y(0)}" width="${W - P.l - P.r}" height="${Y(lo) - Y(0)}" class="nb-ground"/>`;
  const sel = selMs != null && selMs >= M.t0 && selMs <= M.t1 ? `<line x1="${X(selMs)}" x2="${X(selMs)}" y1="${P.t - 14}" y2="${H - P.b}" class="nb-sel"/>` : '';
  const ev = [['일몰', M.n.sunset], ['어두워짐', M.n.dusk], ['월출', M.n.moonrise], ['월몰', M.n.moonset], ['밝아짐', M.n.dawn], ['일출', M.n.sunrise]].filter(([, t]) => t && t >= M.t0 && t <= M.t1);
  let marks = '', ticks = '', axis = '';
  if (full) {
    marks = ev.map(([nm, t], k) => `<line x1="${X(t)}" x2="${X(t)}" y1="${P.t}" y2="${H - P.b}" class="nb-ev"/><text x="${X(t) + 3}" y="${H - P.b + 30 + (k % 2) * 12}" class="g-mean">${nm} ${hhmm(t, data.offset)}</text>`).join('');
    for (let t = Math.ceil(M.t0 / 3600e3) * 3600e3; t <= M.t1; t += 3600e3) ticks += `<text x="${X(t)}" y="${H - P.b + 14}" class="g-tick" text-anchor="middle">${local(t, data.offset).h}</text>`;
    axis = [0, 30, 60, 90].map(a => `<text x="${P.l - 6}" y="${Y(a) + 4}" class="g-tick" text-anchor="end">${a}°</text>`).join('') + `<text x="${P.l}" y="${P.t - 18}" class="g-mean">초록 띠: 어둡고 달이 없고 은하수 중심이 10° 넘게 뜬 때</text>`;
  } else {
    for (let t = Math.ceil(M.t0 / 3600e3) * 3600e3; t <= M.t1; t += 3 * 3600e3) ticks += `<text x="${X(t)}" y="${H - 4}" class="g-tick" text-anchor="middle">${local(t, data.offset).h}</text>`;
  }
  return `<svg ${full ? `width="${W}" height="${H}"` : ''} viewBox="0 0 ${W} ${H}" role="img" aria-label="이 밤 하늘 시간표">
    ${bands}${horizon}${good}${line('moon', 'nb-moon')}${line('gc', 'nb-gc')}${marks}${ticks}${axis}${sel}</svg>`;
}
export function nightFacts(day, data, place, hhmm) {
  const M = nightModel(day, data, place), n = M.n;
  const t = ms => hhmm(ms, data.offset);
  const g = M.S.filter(x => x.good);
  return `<figure class="fig panel" data-night="1"><figcaption><span>이 밤</span><b style="font-size:var(--fs-sm)">${g.length ? `찍기 좋은 때 ${t(g[0].t)}~${t(g[g.length - 1].t + 600e3)}` : '찍기 좋은 때 없음'}</b></figcaption>
    ${nightSvg(M, data, hhmm, { W: 320, H: 92 })}
    <div class="nb-key"><span><i class="k-gc"></i>은하수 중심 높이</span><span><i class="k-moon"></i>달 높이</span><span><i class="k-good"></i>찍기 좋은 때</span></div>
    <dl class="facts">
    <div><dt>일몰</dt><dd>${t(n.sunset)}</dd></div>
    <div><dt>천문 박명 끝(완전히 어두워짐)</dt><dd>${t(n.dusk)}</dd></div>
    <div><dt>천문 박명 시작(밝아지기 시작)</dt><dd>${t(n.dawn)}</dd></div>
    <div><dt>월출 / 월몰</dt><dd>${t(n.moonrise)} / ${t(n.moonset)}</dd></div>
    <div><dt>달 밝기</dt><dd>${Math.round(n.illum * 100)}%</dd></div>
  </dl></figure>`;
}
// 크게 보기: 넓은 시간표(시간 눈금, 사건 표시, 높이 축) + 시간마다 표
export function nightFull(day, data, place, hhmm, selMs) {
  const M = nightModel(day, data, place);
  const hours = (M.t1 - M.t0) / 3600e3, W = Math.max(720, Math.round(hours * 90)), H = 340;
  const DIR = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'], dn = d => DIR[Math.round(d / 45) % 8];
  const rows = [];
  for (let t = Math.ceil(M.t0 / 3600e3) * 3600e3; t <= M.t1; t += 3600e3) {
    const x = M.S.reduce((a, b) => Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a);
    const i = data.times.indexOf(t), cloud = i >= 0 ? data.v.cloud?.[i] : null;
    const sky = x.sun > 0 ? '낮' : x.sun > -6 ? '시민 박명' : x.sun > -12 ? '항해 박명' : x.sun > -18 ? '천문 박명' : '완전한 밤';
    rows.push(`<tr class="${x.good ? 'good' : ''} ${selMs != null && Math.abs(selMs - t) < 1800e3 ? 'sel' : ''}"><td>${hhmm(t, data.offset)}</td><td>${sky}</td><td>${x.moon > 0 ? `${dn(x.moonAz)} ${Math.round(x.moon)}°` : '지평선 아래'}</td><td>${x.gc > 0 ? `${dn(x.gcAz)} ${Math.round(x.gc)}°` : '지평선 아래'}</td><td>${cloud == null ? '-' : Math.round(cloud) + '%'}</td></tr>`);
  }
  const wrap = document.createElement('div');
  wrap.className = 'fullchart night-full';
  wrap.innerHTML = `<div class="fc-scroll">${nightSvg(M, data, hhmm, { W, H, full: true, selMs })}</div>
    <div class="nb-key"><span><i class="k-gc"></i>은하수 중심 높이</span><span><i class="k-moon"></i>달 높이</span><span><i class="k-good"></i>찍기 좋은 때</span><span><i class="nb-night"></i>완전한 밤</span><span><i class="nb-astro"></i>천문 박명</span><span><i class="nb-naut"></i>항해 박명</span><span><i class="nb-civil"></i>시민 박명</span></div>
    <div class="nt-wrap"><table class="night-table"><thead><tr><th>시각</th><th>하늘</th><th>달(방향·높이)</th><th>은하수 중심(방향·높이)</th><th>구름</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
    <p class="note">달 밝기 ${Math.round(M.illum * 100)}%. 높이는 지평선에서 올려다본 각도입니다. 지평선 아래 갈색 부분은 땅에 가려진 쪽입니다. 구름은 예보 값입니다.</p>`;
  return wrap;
}

// ---------- 크게 보기용 값 곡선: 7일 전체, 시간마다 값, 기준선마다 뜻(그 위·아래 판정), 날짜 구분 ----------
// 화면보다 넓으면 옆으로 밀어서 본다. 손가락을 대면 그 시간 값을 크게 보여 준다.
export function lineChartFull(spec, days, data, activity) {
  const hours = days.flatMap(d => d.hours.map(h => ({ ...h, day: d })));
  const n = hours.length, CW = 34, W = 56 + n * CW + 16, H = 300, P = { l: 56, r: 16, t: 24, b: 44 };
  const vals = hours.map(h => data.v[spec.key]?.[h.i]);
  const max = Math.max(spec.max, ...vals.filter(v => v != null)) * 1.05;
  const lo = Math.min(0, ...vals.filter(v => v != null)) * 1.05;
  const y = v => P.t + (H - P.t - P.b) * (1 - (Math.min(v, max) - lo) / ((max - lo) || 1));
  const x = k => P.l + CW * k + CW / 2;
  // 기준선: 선을 넘으면(기온-이슬점은 밑돌면) 다음 판정이 된다
  const names = activity.verdicts;
  const lines = spec.lines.map((t, k) => {
    const lv = spec.invert ? spec.lines.length - k : k + 1;
    const word = names[Math.min(3, lv)].split(' ')[1];
    return `<line x1="${P.l}" x2="${W - P.r}" y1="${y(t)}" y2="${y(t)}" class="g-th"/>
      <text x="${P.l - 6}" y="${y(t) + 4}" class="g-tick" text-anchor="end">${t}</text>
      <text x="${P.l + 4}" y="${y(t) - 4}" class="g-mean">${spec.invert ? '이 아래' : '이 위'} ${word}</text>`;
  }).join('');
  let sep = '', prev = null;
  hours.forEach((h, k) => {
    if (h.day !== prev) {
      const L = local(h.ms, data.offset);
      sep += `<line x1="${P.l + CW * k}" x2="${P.l + CW * k}" y1="${P.t - 14}" y2="${H - P.b}" class="g-day"/><text x="${P.l + CW * k + 4}" y="${P.t - 6}" class="g-dayl">${L.m}/${L.d}(${L.wd})</text>`;
      prev = h.day;
    }
  });
  const pts = vals.map((v, k) => (v == null ? null : `${x(k)},${y(v)}`)).filter(Boolean).join(' ');
  const marks = spec.bars
    ? vals.map((v, k) => v ? `<rect x="${x(k) - CW * 0.3}" y="${y(v)}" width="${CW * 0.6}" height="${y(0) - y(v)}" class="g-bar"/>` : '').join('')
    : `<polyline points="${pts}" class="g-line"/>`;
  const labels = vals.map((v, k) => v == null ? '' : `<circle cx="${x(k)}" cy="${y(v)}" r="3" class="g-dot"/><text x="${x(k)}" y="${y(v) - 8}" class="g-val" text-anchor="middle">${Math.round(v * 10) / 10}</text>`).join('');
  const blocked = hours.map((h, k) => h.blockedAt === 0 ? `<rect x="${P.l + CW * k}" y="${P.t}" width="${CW}" height="${H - P.t - P.b}" fill="url(#hatchF)"/>` : '').join('');
  const ticks = hours.map((h, k) => `<text x="${x(k)}" y="${H - P.b + 16}" class="g-tick" text-anchor="middle">${local(h.ms, data.offset).h}</text>`).join('');
  const wrap = document.createElement('div');
  wrap.className = 'fullchart';
  wrap.innerHTML = `<div class="fc-scroll"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(spec.label)} 7일 시간별 값">
      <defs><pattern id="hatchF" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" class="g-hatch"/></pattern></defs>
      ${blocked}${sep}${lines}${marks}${labels}${ticks}
      <text x="${P.l}" y="${H - 6}" class="g-tick">시(현지 시각) · 단위 ${spec.unit}</text>
    </svg></div>
    <p class="note">빗금은 ${esc(activity.gates[0].name)} 관문에서 막힌 시간입니다. 옆으로 밀어 7일을 봅니다.</p>`;
  return wrap;
}

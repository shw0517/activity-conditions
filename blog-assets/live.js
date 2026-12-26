/* 이번 주 판정 카드 실시간 값(12-16): 사이트와 같은 엔진(js/engine, js/activities, js/sources)으로 브라우저에서 계산해 카드를 바꾼다.
   블로그 글 안 카드와 위젯(/w/verdict)이 같이 쓴다. 관리자 미리보기(body[data-admin])에서는 계산한 값을 날짜 박은 값으로 저장(구글·첫 화면용). */
const VW = { ko: ['GO', 'GO', '주의', 'NO-GO'], en: ['GO', 'GO', 'Caution', 'NO-GO'] };   // 12-26 사이트와 같은 세 낱말
const VC = ['ok', 'fair', 'warn', 'bad'];
const WD_EN = { 일: 'Sun', 월: 'Mon', 화: 'Tue', 수: 'Wed', 목: 'Thu', 금: 'Fri', 토: 'Sat' };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let mods = null;
function load() {
  return (mods ||= (async () => {
    const v = await fetch('/version.json', { cache: 'no-cache' }).then(r => r.json()).then(j => j.v).catch(() => '');
    const q = v ? `?v=${v}` : '';
    if (!window.Astronomy) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = `/vendor/astronomy.browser.min.js${q}`; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    const [E, A, S] = await Promise.all([import(`/js/engine/engine.js${q}`), import(`/js/activities/index.js${q}`), import(`/js/sources/index.js${q}`)]);
    return { E, A, S, q };
  })());
}
/* 12-26 새 장소는 장소 화면과 같은 계산(world_judge.js)을 써서 글과 화면의 판정이 늘 같게 함 */
async function computeW(p) {
  const { E, q } = await load(), J = await import(`/js/ui/world_judge.js${q}`), out = [];
  const today0 = new Date(Date.now() + 9 * 36e5), key = i => new Date(today0.getTime() + i * 864e5).toISOString().slice(0, 10), LV = { 적기: 'ok', 가능: 'ok', 주의: 'warn', 불가: 'bad' };
  let why = '';
  for (let i = 0; i < 7; i++) {
    const k = key(i), r = await J.judgePlace(p, k, p.zid).catch(() => null), v = LV[r?.level] || (r?.shut ? 'na' : ''); if (!v) { if (!i) throw new Error('nodata'); break; }
    const D = new Date(k + 'T00:00:00Z'), wd = '일월화수목금토'[D.getUTCDay()], d = D.getUTCDate(); if (!i) why = [r.say?.lead, r.say?.say].filter(Boolean).join(' ') || r.text || '';
    out.push({ dlab: `${d} ${wd}`, dlabEn: `${WD_EN[wd]} ${d}`, lab: i === 0 ? '오늘' : i === 1 ? '내일' : `${d} ${wd}`, labEn: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : `${WD_EN[wd]} ${d}`, v, hi: null, lo: null });
  }
  return { days: out, why, whyEn: `Today: ${VW.en[VC.indexOf(out[0].v)] || 'Closed'}.` };
}
export async function compute(spot, actId) {
  if (spot?.w) return computeW(spot);
  const { E, A, S } = await load();
  const act = A.activityById(actId); if (!act) throw new Error('act');
  const data = E.derive(await S.fetchConditions(spot));
  const days = E.buildDays(act, data, { ...spot, sea: data.sea, fresh: spot.sea === false && !spot.custom }).slice(0, 7);
  if (!days.length) throw new Error('days');
  const temps = new Map();
  data.times.forEach((ms, i) => { const k = E.local(ms, data.offset).key, t = data.v.temp?.[i]; if (t == null) return; const o = temps.get(k) || { hi: -1e9, lo: 1e9 }; o.hi = Math.max(o.hi, t); o.lo = Math.min(o.lo, t); temps.set(k, o); });
  const out = days.map((d, i) => {
    const t = temps.get(d.key), L = d.label;
    return { dlab: `${L.d} ${L.wd}`, dlabEn: `${WD_EN[L.wd] || ''} ${L.d}`, lab: i === 0 ? '오늘' : i === 1 ? '내일' : `${L.d} ${L.wd}`, labEn: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : `${WD_EN[L.wd] || ''} ${L.d}`, v: VC[Math.min(3, d.best.level)], hi: t ? Math.round(t.hi) : null, lo: t ? Math.round(t.lo) : null };
  });
  const d0 = days[0], b = d0.best, hh = ms => E.hhmm(ms, data.offset);
  const h0 = d0.hours.find(h => h.ms >= b.from) || d0.hours[0];
  let text = ''; try { text = E.summarize(act, h0, d0.hours, data.offset).text || ''; } catch { /* */ }
  const why = `${out[0].lab} ${hh(b.from)}~${hh(b.to)} ${act.verdicts?.[b.level] || VW.ko[b.level]}. ${text}`.slice(0, 280);
  const whyEn = `${out[0].labEn} ${hh(b.from)}–${hh(b.to)}: ${VW.en[b.level]}.`;
  return { days: out, why, whyEn };
}
const today = lang => (lang === 'en' ? new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date()) : new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()));
export async function fill(card) {
  const lang = card.dataset.lang === 'en' ? 'en' : 'ko';
  let spot = null; try { spot = JSON.parse(card.dataset.spot || 'null'); } catch { /* */ }
  if (!spot) return;
  const why = card.querySelector('[data-v-why]');
  try {
    const r = await compute(spot, card.dataset.liveAct);
    card.querySelector('[data-v-days]').innerHTML = r.days.slice(0, +card.dataset.ndays || 5).map((d, i) => `<li${i === 0 ? ' class="now"' : ''}><small>${esc(lang === 'en' ? d.labEn : d.lab)}</small><b class="v-${d.v}">${VW[lang][VC.indexOf(d.v)] || (lang === 'en' ? 'Closed' : '휴무')}</b>${d.hi == null ? '' : `<span class="num">${d.hi}° ${d.lo}°</span>`}</li>`).join('');
    why.textContent = lang === 'en' ? r.whyEn : r.why;
    const at = card.querySelector('[data-v-at]'); at.textContent = lang === 'en' ? `As of ${today('en')}` : `${today('ko')} 기준`;
    const note = card.querySelector('[data-v-note]'); if (note) note.textContent = lang === 'en' ? 'Calculated just now from the GONOGO forecast. Data: ECMWF open data (CC BY 4.0) and others, calculated by GONOGO.' : '방금 GONOGO 예보로 계산한 값입니다. 자료: ECMWF open data(CC BY 4.0) 외, GONOGO 계산.';
    card.classList.add('is-live');
    if (document.body.dataset.admin === '1') fetch('/api/admin/blog/snap', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ place: spot.id, act: card.dataset.liveAct, ...r }) }).catch(() => {});
    return r;
  } catch {
    if (!card.querySelector('.vdays b:not(.v-na)')) why.textContent = lang === 'en' ? 'Could not load the forecast. Open the live verdict instead.' : '예보를 불러오지 못했습니다. 장소 판정 화면에서 볼 수 있습니다.';
    return null;
  }
}

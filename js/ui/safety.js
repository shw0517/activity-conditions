// 안전 묶음(12-09): 긴급번호 · 작은 지도(장소 + 챔버·응급실·대피소…) · 시설 목록(주소·전화·길찾기·출처).
// 자료: data/safety/p/<id>.json (tools/safety/build.py). 시설은 OpenStreetMap(© 기여자, ODbL) + 사람이 조사한 감압챔버.
// 거리는 직선. 이동 시간은 출처가 있을 때만(손으로 넣은 지역 자료).
import { navMenu } from './pointmeta.js?v=20261227001111';
import { passportLine, passport, isoOfPlace } from './advisory.js?v=20261227001111';
import { mountMini } from './map.js?v=20261227001111';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = n => `<i class="ph ph-${n}" aria-hidden="true"></i>`;
const BUILD = '20261227001111';   // tools/stamp.py 가 바꾼다
const ver = () => BUILD;

export const SF_T = {
  ch: { n: '감압챔버', c: '#7c5cff', i: 'first-aid' },
  er: { n: '응급실', c: '#e5484d', i: 'first-aid-kit' },
  hos: { n: '병원', c: '#8b949e', i: 'hospital' },
  sh: { n: '대피소', c: '#22c55e', i: 'house-line' },
  lg: { n: '라이프가드', c: '#eab308', i: 'lifebuoy' },
  cg: { n: '해상 구조', c: '#3b82f6', i: 'boat' },
  lz: { n: '착륙장', c: '#ec4899', i: 'flag' },
  ap: { n: '공항', c: '#0ea5e9', i: 'airplane' },   // 12-11: 정기편 공항(OurAirports)
};
const ORDER = {
  scuba: ['ch', 'er', 'hos', 'cg'], diving: ['ch', 'er', 'hos', 'cg'], surf: ['lg', 'er', 'hos', 'cg'], fishing: ['er', 'hos', 'cg'],
  hike: ['sh', 'er', 'hos'], camping: ['sh', 'er', 'hos'], paraglide: ['lz', 'er', 'hos'],
};

// 사람이 지역 단위로 확인해 넣은 자료(현지어 문장·이동 시간). 시설은 build.py 자료를 쓴다.
const SULUT = {
  lang: '인도네시아어', langCode: 'id',
  travel: [
    { k: '부나켄 → 마나도 항구', v: '배로 약 30~60분', src: 'https://www.indonesia.travel/au/en/destinations/sulawesi/bunaken' },
    { k: '렘베(비퉁) → 마나도', v: '차로 약 1~1.5시간', src: 'https://www.padi.com/diving-in/lembeh/' },
  ],
  phrases: [
    { t: 'Saya alergi udang. Tolong jangan pakai udang, ebi, terasi, atau kaldu udang.', ko: '새우 알러지가 있어요. 새우, 말린 새우, 새우젓(트라시), 새우 국물을 넣지 말아 주세요.' },
    { t: 'Tolong panggil ambulans!', ko: '구급차를 불러 주세요!' },
    { t: 'Di mana rumah sakit terdekat?', ko: '가장 가까운 병원이 어디예요?' },
    { t: 'Saya penyelam. Mungkin saya kena penyakit dekompresi.', ko: '저는 다이버예요. 감압병일 수 있어요.' },
  ],
};
const HAND = { 'bunaken-area': SULUT, bunaken: SULUT, 'manado-bay': SULUT, 'lembeh-strait': SULUT };
const NOFLY_SRC = 'https://dan.org/health-medicine/health-resources/diseases-conditions/flying-after-diving/';

const cache = new Map();
// 12-23 세계 장소(w…): 나라 파일 하나(data/world/safety/<나라>.json, tools/safety/build_world.py)에서 이 장소가 가리키는 시설만 꺼낸다
const wjs = u => { if (!cache.has(u)) cache.set(u, fetch(u).then(r => (r.ok ? r.json() : null)).catch(() => null)); return cache.get(u); };
async function worldSafety(id) {
  const z = (await wjs(`/data/world/index/loc/${id.slice(1, 3)}.json?v=${ver()}`))?.[id]; if (!z) return null;
  const d = await wjs(`/data/world/safety/${z[0]}.json?v=${ver()}`); if (!d) return null;
  const q = d.p[id] || {};
  const f = (q.f || []).map(([i, km, r = '']) => {
    const x = { ...d.f[i], km }, rr = [r.includes('n') && 'near', r.includes('e') && 'er', r.includes('b') && 'big'].filter(Boolean);
    if (rr.length) x.r = rr;
    if (km > 150) x.far = 1;
    if (r.includes('x')) x.xb = '이웃 나라';
    if (x.osm && !x.osm.startsWith('http')) x.osm = `https://www.openstreetmap.org/${x.osm}`;
    return x;
  });
  return { country: d.country, em: d.em, hot: d.hot, f, ap: (q.ap || []).map(([i, km]) => ({ ...d.ap[i], km })) };
}
/* 12-25: 처음에 넣은 네 곳은 응급실 자료가 다른 이름으로 있어 못 찾던 것 */
const SAME = { 'jeju-munseom': 'munseom', anbandegi: 'gangneung-anbandeogi', kohtao: 'ko-tao' };
export function safetyOf(id) {
  id = SAME[id] || id;
  if (/^w[0-9a-f]{8}$/.test(id)) { const k = `w:${id}`; if (!cache.has(k)) cache.set(k, worldSafety(id)); return cache.get(k); }
  if (!cache.has(id)) cache.set(id, fetch(`data/safety/p/${encodeURIComponent(id)}.json?v=${ver()}`).then(r => (r.ok ? r.json() : null)).catch(() => null));
  return cache.get(id);
}
let nearP;
export const nearOf = id => (nearP ||= fetch(`data/safety/near.json?v=${ver()}`).then(r => (r.ok ? r.json() : {})).catch(() => ({}))).then(m => m[SAME[id] || id] || null);

const kmTxt = k => (k < 1 ? `${Math.round(k * 1000)}m` : k < 10 ? `${k.toFixed(1)}km` : `${Math.round(k)}km`);
export const kmText = kmTxt;
const telHref = n => String(n).split(/[;,/]/)[0].replace(/[^0-9+]/g, '');
const tel = n => `<a class="tel${String(n).split(';')[0].trim().length > 11 ? ' long' : ''}" href="tel:${esc(telHref(n))}">${icon('phone')}${esc(String(n).split(';')[0].trim())}</a>`;
/* 외국어 화면에서 사전에 없는 한국어 지명은 안 보임(12-26) */
const cityOf = c => { if (!c || !window.__lang || window.__lang === 'ko') return c || ''; const t = window.__tr?.(c, false) || c; return /[가-힣]/.test(t) ? '' : t; };
const noKo = s => (!window.__lang || window.__lang === 'ko' ? s || '' : (s || '').replace(/\s*[(（][^()（）]*[가-힣][^()（）]*[)）]/g, '').trim());   // 다른 언어 화면에서 이름 속 한글 괄호 빼기
const fname = f => (window.__lang === 'ko' || !window.__lang ? f.k || (/[가-힣]/.test(f.n || '') && f.n) || f.e || f.n : (f.e || f.n || '').replace(/\s*[(（][^()（）]*[가-힣][^()（）]*[)）]/g, '').trim() || f.e || f.n) || SF_T[f.t].n;
const srcLink = (u, label = '출처') => (u ? `<a class="sf-src" href="${esc(u)}" target="_blank" rel="noopener">${label}</a>` : '');
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };

// 자리만 먼저(목록·지도는 wireSafety 가 채운다)
export function safetyShell(p) {
  if (!p?.id || p.lat == null || String(p.id).startsWith('pt:')) return '';
  return `<section class="panel safety" id="safety" data-safety="${esc(p.id)}"><div class="panel-h"><h2>${icon('first-aid-kit')}안전 묶음</h2><small>떠나기 전에 저장해 두십시오</small></div><div class="sf-body"><p class="sf-wait">불러오는 중…</p></div></section>`;
}

// 챔버 운영 상태: 무엇을 확인했는지 말로(12-10 피드백: '확인 안 됨'만으로는 뭘 못 했는지 모름)
const ST = { '운영 확인': ['운영 확인됨', 'ok'], '확인 안 됨': ['지금 운영하는지 확인 못 함', ''], '문 닫음 보도': ['문 닫았다는 보도 있음', 'bad'], '운영 전 보도': ['아직 운영 전이라는 보도 있음', 'bad'] };
const PHONE = /\+?\d[\d\s\-().]{5,}\d/;
// 메모: 줄마다 반복되던 '전화로 확인 필요'류는 아래 공통 안내로 대신하고 뺀다
const noteParts = t => String(t || '').split(' · ').map(x => x.trim()).filter(x => x && !(/확인 (필요|필수)$/.test(x) && x.length < 18));
const isLatin = x => !/[^\u0000-ɏḀ-ỿ\s\d.,'’()\-/#&+:;]/.test(x || '');
function facRow(f, no, a) {
  const T = SF_T[f.t], nm = fname(f), fn = noKo(f.n), loc = fn && fn !== nm && !/[가-힣]/.test(fn) ? fn : '';
  const tags = [], extraTel = [], notes = [];
  if (f.t === 'ch') {
    const st = ST[f.status]; if (st) tags.push(`<b class="st ${st[1]}">${st[0]}</b>`);
    if (f.hours && !/확인 안 됨/.test(f.hours)) tags.push(esc(f.hours));
    if (f.divers === 'yes') tags.push('다이버 받음');
    if (f.kind && f.kind !== '확인 안 됨') tags.push(esc(f.kind));
    for (const x of noteParts(f.telNote)) {   // 추가 번호는 누르면 걸리게
      const m = x.match(PHONE);
      if (m && m[0].replace(/\D/g, '').length >= 7) extraTel.push(`<a class="tel2" href="tel:${esc(m[0].replace(/[^0-9+]/g, ''))}">${icon('phone')}<span>${esc(x)}</span></a>`);   // 원문 그대로(번역 사전과 맞게)
      else if (!/^(병원 대표|대표)$/.test(x)) notes.push(esc(x));
    }
    notes.unshift(...noteParts(f.conf).map(esc));
  } else if (f.t === 'hos') tags.push('<b class="st">응급실 확인 필요</b>');
  if (f.ele && f.t === 'sh') tags.push(`해발 ${esc(f.ele)}m`);
  if (f.sea && !f.far) tags.unshift('<b class="st">바다 건너 · 배·헬기 이동</b>');   // 직선이 바다를 15km 넘게 지나는 곳(12-10)
  if (f.xb) tags.unshift(`<b class="st bad">국경 너머 · ${esc(f.xb)} · 국경 통과 확인</b>`);   // 같은 나라에 150km 안 병원이 없어 이웃 나라 병원을 넣은 곳
  if (f.far) tags.unshift('<b class="st bad">멀리 있음 · 배·비행기 등 이동 수단 확인</b>');
  if (f.r?.length) {   // 왜 골랐는지(12-10 역할별 고르기): 가장 가까움 · 응급실 확인 · 큰 병원(근거)
    const rt = [];
    if (f.r.includes('near')) rt.push('<b class="st role">가장 가까움</b>');
    if (f.r.includes('evac')) rt.push('<b class="st ok">실제 이송 병원(헬기·비행기)</b>');
    if (f.r.includes('er') && f.t === 'er') rt.push('<b class="st ok">가장 가까운 응급실</b>');
    if (f.big) rt.push(`<b class="st ok">큰 병원 · ${esc(f.big)}</b>`);
    tags.unshift(...rt);
  } else if (f.big && (f.t === 'er' || f.t === 'hos')) tags.unshift(`<b class="st ok">큰 병원 · ${esc(f.big)}</b>`);
  else if (f.t !== 'ch') { if (f.kind) tags.push(`<b class="st ok">${esc(f.kind)}</b>`); if (f.telNote) tags.push(esc(f.telNote)); if (f.hours) tags.push(esc(f.hours)); }
  if (f.t !== 'ch' && f.conf) notes.push(...noteParts(f.conf).map(esc));   // 사람이 넣은 병원의 위치 기준 메모
  const nlen = notes.join(' · ').length, note = notes.map(x => `<span>${x}</span>`).join(' · ');   // 조각마다 나눠야 다른 언어에서 번역이 붙음
  const src = f.src?.length ? (f.src || []).filter(u => !/exa\.ai|\/\/(www\.)?google\./.test(u)).map((u, i) => srcLink(u, host(u) || `출처 ${i + 1}`)).join('') : srcLink(f.osm, 'OpenStreetMap');
  const koUI = !window.__lang || window.__lang === 'ko', hangul = x => /[가-힣]/.test(x || '');
  const addrLocal = f.addr && !isLatin(f.addr) && !(koUI && hangul(f.addr));   // 한국어 화면에서 한글 주소는 그냥 주소 줄로
  return `<li class="sf-f" data-fi="${no}">
    <span class="sf-no" style="--c:${T.c}">${no}</span>
    <div class="sf-m">
      <p class="sf-n"><b>${esc(nm)}</b></p>
      <p class="sf-d">${f.km >= 50 ? `<span class="sf-kmbig"><span>직선 ${kmTxt(f.km)}</span> · <span>먼 거리</span></span>` : `<span>직선 ${kmTxt(f.km)}</span>`}${cityOf(f.city) ? ` · <span>${esc(cityOf(f.city))}</span>` : ''}${f.country && f.country !== a?.country ? ` · ${esc(f.country)}` : ''}</p>
      ${f.addr && !addrLocal ? `<p class="sf-a" data-noi18n>${esc(f.addr)}</p>` : ''}
      ${loc || addrLocal ? `<div class="sf-loc"><small>현지어 · 현지인에게 보여 주십시오</small>${loc ? `<span lang="" data-noi18n>${esc(loc)}</span>` : ''}${addrLocal ? `<span lang="" data-noi18n>${esc(f.addr)}</span>` : ''}</div>` : ''}
      ${f.tel ? `<div class="sf-b">${tel(f.tel)}</div>` : ''}
      ${extraTel.length ? `<div class="sf-b2">${extraTel.join('')}</div>` : ''}
      ${tags.length ? `<p class="sf-tags">${tags.join('<i>·</i>')}</p>` : ''}
      ${note ? (nlen > 70 ? `<details class="sf-c"><summary><span>${esc(noteParts(f.conf)[0] || notes[0] || '')}</span> <u>더 보기</u></summary>${note}</details>` : `<p class="sf-c">${note}</p>`) : ''}
      <p class="sf-s">${src}${f.checked ? ` <span>확인 ${esc(String(f.checked).replace(/-/g, '.'))}</span>` : ''}</p>
    </div>
    <div class="sf-act">${navMenu({ name: nm, lat: f.lat, lon: f.lon, region: a?.country })}<button type="button" class="sf-go" data-fgo="${no}" aria-label="작은 지도에서 보기" title="작은 지도에서 보기">${icon('map-trifold')}</button></div></li>`;   // 길찾기·지도는 줄 오른쪽 끝(이름이 길어 두 줄이 돼도 아래로 안 끼어들게, 12-10)
}

// 가까운 공항(12-10): OurAirports 공개 자료의 '정기편 있음' 공항. 가장 가까운 곳 + (다르면) 대형 국제공항
function apRow(x, a) {
  const koUI = !window.__lang || window.__lang === 'ko';
  const nm = koUI && x.ko ? x.ko : x.n;
  const tags = [x.big ? '<b class="st ok">대형 국제공항</b>' : '정기편 공항'];
  if (x.x) tags.push(`<b class="st warn">국경 너머 · ${esc(x.x)}</b>`);
  const link = x.web || x.wiki;
  return `<li class="sf-f sf-ap">
    <span class="sf-no sf-ico" style="--c:var(--fg-2)">${icon('airplane-takeoff')}</span>
    <div class="sf-m">
      <p class="sf-n"><b>${esc(nm)}</b> <small data-noi18n>${esc(x.iata)}</small></p>
      <p class="sf-d"><span>직선 ${kmTxt(x.km)}</span>${x.city ? ` · <span data-noi18n>${esc(x.city)}</span>` : ''}</p>
      <p class="sf-tags">${tags.join('<i>·</i>')}</p>
      ${link ? `<p class="sf-s">${srcLink(link, host(link) || '공항 정보')}</p>` : ''}
    </div>
    <div class="sf-act">${navMenu({ name: x.n, lat: x.lat, lon: x.lon, region: a?.country })}</div></li>`;
}

// 가까운 한국 공관(12-15): 외교부 재외공관 정보(공공데이터포털, .github/advisory/fetch.py 가 주 1회 data/embassy.json 으로).
// 한국 여권 기준일 때만(경보와 같은 '여권 국가' 원칙), 한국·북한 장소는 뺀다. 같은 나라 공관 중 가장 가까운 곳, 그 나라에 공관이 없으면 전체에서 가장 가까운 곳.
const CONSUL = '+82-2-3210-0404';   // 영사콜센터(24시간)
const EMB_T = { e: '대한민국 대사관', g: '대한민국 총영사관', o: '대한민국 공관' };
let embP;
const embData = () => (embP ||= fetch(`data/embassy.json?v=${ver()}`).then(r => (r.ok ? r.json() : null)).catch(() => null));
const regionName = cc => { try { return new Intl.DisplayNames([window.__lang || 'ko'], { type: 'region' }).of(cc) || cc; } catch { return cc; } };
const telBtn = (label, n) => `<a class="tel2" href="tel:${esc(telHref(n))}">${icon('phone')}<span>${label}</span><b data-noi18n>${esc(String(n).split(/[;,]/)[0].trim())}</b></a>`;
async function embassyHtml(p, d) {
  if (passport() !== 'KR' || p.lat == null) return '';
  const [E, iso0] = await Promise.all([embData(), isoOfPlace(p)]);   // 12-26: 옛 나라 이름표에 없는 58개 나라(러시아·오스트리아·카자흐스탄 등)에 공관이 있는데 '없어'라고 나오던 것
  const iso = ['GU', 'MP', 'PR', 'VI', 'AS'].includes(iso0) ? 'US' : iso0;   // 미국령은 미국에 있는 공관이 관할(12-23: 괌에 출장소가 있는데 '이 나라에는 없어'라고 나오던 것)
  if (!E?.e?.length || iso === 'KR' || iso === 'KP' || p.region === '한국' || d?.country === '한국') return '';
  const rows = E.e.map(r => ({ r, km: kmBetween(p.lat, p.lon, r[0], r[1]) }));
  const same = iso ? rows.filter(x => x.r[6] === iso) : [];
  const best = (same.length ? same : rows).sort((x, y) => x.km - y.km)[0]; if (!best) return '';
  const [lat, lon, nm, t, tl, urg, cc, addr] = best.r, ko = !window.__lang || window.__lang === 'ko';
  return `<h3 class="sf-h">${icon('flag')}가까운 한국 공관<small>여권 분실, 사건·사고 때 도움을 받을 수 있습니다.</small></h3>
    <ol class="sf-fl"><li class="sf-f sf-ap sf-emb">
    <span class="sf-no sf-ico" style="--c:var(--fg-2)">${icon('flag')}</span>
    <div class="sf-m">
      <p class="sf-n"><b>${ko ? esc(nm) : EMB_T[t] || EMB_T.o}</b></p>
      <p class="sf-d"><span>직선 ${kmTxt(best.km)}</span>${cc ? ` · <span data-noi18n>${esc(regionName(cc))}</span>` : ''}</p>
      ${addr ? `<p class="sf-a" data-noi18n>${esc(addr)}</p>` : ''}
      <div class="sf-b2">${tl ? telBtn('대표 전화', tl) : ''}${urg ? telBtn('긴급 전화', urg) : ''}${telBtn('영사콜센터(24시간)', CONSUL)}</div>
      ${same.length || !iso ? '' : '<p class="sf-c">이 나라에는 한국 공관이 없어 가장 가까운 공관을 보여 드립니다. 관할 공관은 영사콜센터에 확인하십시오.</p>'}
      <p class="sf-s">${srcLink(E.src, '외교부 재외공관 정보')}${E.updated ? ` <span>확인 ${esc(E.updated.replace(/-/g, '.'))}</span>` : ''}</p>
    </div>
    <div class="sf-act">${navMenu({ name: nm, lat, lon, region: d?.country })}</div></li></ol>`;
}
function mountEmbassy(body, p, d) {
  const slot = body.querySelector('.sf-emb-slot'); if (!slot) return;
  const put = () => embassyHtml(p, d).then(h => { if (slot.isConnected) slot.innerHTML = h; });
  put();
  const on = () => { if (!slot.isConnected) return removeEventListener('gonogo:passport', on); put(); };
  addEventListener('gonogo:passport', on);
}

export async function wireSafety(sec, p, a, { dark } = {}) {
  if (!sec) return;
  const body = sec.querySelector('.sf-body'), hand = HAND[p.id];
  const d = await safetyOf(p.id);
  // 장소 페이지(/p/<id>/)의 미리 넣은 안전 묶음(그 언어로 번역된 글): 자료를 받았을 때만 앱 것(지도·길찾기)으로 바꾼다. 앱 글은 번역층이 옮기도록 '번역 안 함' 표시를 뗀다(12-15)
  if (sec.hasAttribute('data-pre')) { if (!d || !sec.isConnected) return; sec.removeAttribute('data-noi18n'); }
  const diveish = ['scuba', 'diving'].includes(a.id);
  const order = ORDER[a.id] || ['er', 'hos'];
  const rank = t => order.indexOf(t === 'hos' && order.includes('er') ? 'er' : t);   // 응급실·병원은 한 묶음(거리순)
  const fac = (d?.f || []).filter(f => order.includes(f.t)).sort((x, y) => rank(x.t) - rank(y.t) || x.km - y.km);
  fac.forEach((f, i) => (f.no = i + 1));
  const em0 = d?.em || [], uni = em0.find(e => e.k === '긴급(통합)');   // 통합 번호와 같은 번호가 또 있으면 한 칸만
  const em = [...em0.filter(e => !uni || e === uni || e.n !== uni.n), ...(diveish ? d?.hot || [] : [])];
  let html = '';
  if (em.length) html += `<h3 class="sf-h">${icon('phone-call')}긴급 번호<small>${esc(d.country || '')}</small></h3><ul class="sf-em">${em.map(e => `<li><span>${esc(e.k)}</span>${tel(e.n)}${e.note ? `<small>${esc(e.note)}</small>` : ''}${srcLink(e.src)}</li>`).join('')}</ul>`;
  html += '<div class="sf-emb-slot"></div>';   // 가까운 한국 공관(한국 여권일 때, 비동기로 채움)
  if (fac.length) {
    html += `<div class="sf-mapbox"><div class="sf-map" role="img" aria-label="이 장소와 가까운 안전 시설 지도"></div><div class="sf-leg">${order.filter(t => fac.some(f => f.t === t) || (order.includes('er') && (t === 'er' || t === 'hos'))).map(t => `<span><i style="--c:${SF_T[t].c}"></i>${SF_T[t].n}</span>`).join('')}${order.includes('er') ? '<span class="sf-leg-n">번호 없는 점: 근처 다른 응급실·병원 (테두리 굵은 점은 큰 병원)</span>' : ''}</div></div>`;
    for (const t of order) {
      if (t === 'hos' && order.includes('er')) continue;
      const g = fac.filter(f => f.t === t || (t === 'er' && f.t === 'hos')); if (!g.length) continue;
      const head = `<h3 class="sf-h"><i class="sf-dot" style="--c:${SF_T[t].c}"></i>${t === 'ch' ? '가까운 감압챔버' : t === 'er' ? '가까운 응급실·병원' : t === 'hos' ? '가까운 병원' : `가까운 ${SF_T[t].n}`}${t === 'er' ? '<small>가장 가까운 곳 · 응급실 · 큰 병원을 골랐습니다. 다른 병원은 지도를 넓혀 보십시오</small>' : ''}</h3>`;
      // 처음엔 3곳만, 나머지는 '더 보기'(응급실은 30km 안 최대 6곳까지 들어 있다)
      html += head + `<ol class="sf-fl">${g.slice(0, 3).map(f => facRow(f, f.no, d)).join('')}</ol>` + (g.length > 3 ? `<details class="sf-more"><summary>${g.length - 3}곳 더 보기</summary><ol class="sf-fl">${g.slice(3).map(f => facRow(f, f.no, d)).join('')}</ol></details>` : '');
    }
  }
  if (d?.ap?.length) html += `<h3 class="sf-h">${icon('airplane-takeoff')}가까운 공항<small>정기편이 있는 공항 · 운항 여부는 항공사에서 확인하십시오</small></h3><ol class="sf-fl">${d.ap.map(x => apRow(x, a)).join('')}</ol>`;
  if (hand?.travel?.length) html += `<h3 class="sf-h">${icon('clock')}가는 시간</h3><ul class="sf">${hand.travel.map(t => `<li><b>${esc(t.k)}</b><span>${esc(t.v)} ${srcLink(t.src)}</span></li>`).join('')}</ul>`;
  if (diveish) html += `<ul class="sf"><li><b>비행기 타기 전</b><span>무감압 다이빙 1회 뒤 최소 12시간, 여러 번·여러 날이면 최소 18시간 ${srcLink(NOFLY_SRC)}</span><small>감압 다이빙을 했다면 더 길게. 높은 산길(고도)도 같은 이유로 주의</small></li></ul>`;
  if (hand?.phrases) html += `<details class="sf-ph"><summary>${icon('translate')}현지어 문장 <small>${esc(hand.lang)} · 화면을 보여 주십시오</small></summary><ul>${hand.phrases.map(x => `<li><b lang="${esc(hand.langCode || '')}">${esc(x.t)}</b><small>${esc(x.ko)}</small></li>`).join('')}</ul><p class="sf-note">번역은 아직 현지인 확인 전입니다.</p></details>`;
  if (!em.length && !fac.length) html += '<p class="sf-wait">이 지역은 응급실·긴급 연락처 자료가 아직 없습니다. 떠나기 전에 숙소나 여행사에 가까운 병원을 물어 두십시오.</p>';
  else if (!fac.some(f => f.t === 'er' || f.t === 'hos') && order.includes('er')) html += '<p class="sf-wait">600km 안에서 확인된 응급실·병원 자료가 없습니다. 응급이면 현지 긴급번호로 연락하십시오.</p>';
  html += `<p class="sf-note">응급이면 먼저 현지 긴급번호. ${diveish ? '챔버는 가기 전에 전화로 받아 주는지 확인하십시오. ' : ''}거리는 직선 거리입니다. 시설 위치: © OpenStreetMap 기여자${diveish ? ', 감압챔버는 출처별 조사' : ''}${d?.ap?.length ? ', 공항은 OurAirports' : ''}.</p>`;
  body.innerHTML = html;
  passportLine(body);   // 여행경보 기준 여권 · 바꾸기(12-10)
  mountEmbassy(body, p, d);
  if (!fac.length) return;
  // 지도는 화면에 보일 때 만든다(준비 탭이 닫혀 있으면 크기 0)
  const mapEl = body.querySelector('.sf-map');
  let ctl = null;
  const build = async () => {
    if (ctl) return ctl;
    ctl = mountMini(mapEl, { center: p, dark }).then(map => {
      const ML = window.maplibregl;
      const me = document.createElement('div'); me.className = 'sf-pin me'; me.innerHTML = icon('map-pin-simple');
      new ML.Marker({ element: me }).setLngLat([p.lon, p.lat]).addTo(map);
      const b = new ML.LngLatBounds([p.lon, p.lat], [p.lon, p.lat]);
      for (const f of fac) {
        const el = document.createElement('button'); el.type = 'button'; el.className = 'sf-pin'; el.style.setProperty('--c', SF_T[f.t].c); el.textContent = f.no; el.title = fname(f);
        el.onclick = () => { const li = body.querySelector(`[data-fi="${f.no}"]`); li?.scrollIntoView({ block: 'center', behavior: 'smooth' }); li?.classList.add('hi'); setTimeout(() => li?.classList.remove('hi'), 1400); };
        new ML.Marker({ element: el }).setLngLat([f.lon, f.lat]).addTo(map);
        if (f.km <= 150) b.extend([f.lon, f.lat]);
      }
      map.fitBounds(b, { padding: 36, maxZoom: 12, duration: 0 });
      aroundLayer(map, p, fac).catch(() => {});
      return map;
    });
    return ctl;
  };
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); build(); } });
  io.observe(mapEl);
  body.querySelectorAll('[data-fgo]').forEach(bt => bt.onclick = async () => {
    const f = fac[+bt.dataset.fgo - 1]; const map = await build();
    mapEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
    map.flyTo({ center: [f.lon, f.lat], zoom: Math.max(map.getZoom(), 12), duration: 900 });
  });
}

// 작은 지도에 근처 응급실·병원 전부(12-10 사용자: 고른 곳만 보이고 넓혀도 다른 병원이 안 나오던 것).
// 자료: data/safety/t/<위도//2>_<경도//2>.json = [경도, 위도, 종류, 이름, 영어, 한국어, 전화, 큰 병원 근거]. 보이는 칸만 불러온다.
const tileCache = new Map();
const tileOf = k => { if (!tileCache.has(k)) tileCache.set(k, fetch(`data/safety/t/${k}.json?v=${ver()}`).then(r => (r.ok ? r.json() : [])).catch(() => [])); return tileCache.get(k); };
function kmBetween(a, b, c, d) { const R = 6371, r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); }
async function aroundLayer(map, p, picked) {
  const ML = window.maplibregl, have = new Set(picked.map(f => `${f.lon},${f.lat}`));
  map.addSource('sfa', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'sfa-c', type: 'circle', source: 'sfa', paint: {
    'circle-color': ['match', ['get', 't'], 'er', SF_T.er.c, SF_T.hos.c],
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, ['case', ['!=', ['get', 'b'], ''], 3.5, 2.5], 10, ['case', ['!=', ['get', 'b'], ''], 7, 5]],
    'circle-stroke-color': '#fff', 'circle-stroke-width': ['case', ['!=', ['get', 'b'], ''], 1.6, 0.8], 'circle-opacity': 0.9 } });
  const seen = new Set();
  const load = async () => {
    const b = map.getBounds(), s = Math.floor(b.getSouth() / 2), n = Math.floor(b.getNorth() / 2), w = Math.floor(b.getWest() / 2), e = Math.floor(b.getEast() / 2);
    if ((n - s + 1) * (e - w + 1) > 48) return;   // 너무 넓게 축소하면 더 안 불러온다(이미 불러온 것은 그대로)
    const keys = []; for (let la = s; la <= n; la++) for (let lo = w; lo <= e; lo++) { const L = ((lo + 90) % 180 + 180) % 180 - 90; const k = `${la}_${L}`; if (!seen.has(k)) { seen.add(k); keys.push(k); } }
    if (!keys.length) return;
    await Promise.all(keys.map(tileOf));
    const rows = (await Promise.all([...seen].map(tileOf))).flat();
    map.getSource('sfa')?.setData({ type: 'FeatureCollection', features: rows.filter(r => !have.has(`${r[0]},${r[1]}`)).map(r => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [r[0], r[1]] }, properties: { t: r[2], n: r[3], e: r[4], k: r[5], tel: r[6], b: r[7] || '' } })) });
  };
  await load(); map.on('moveend', load);
  const ko = () => !window.__lang || window.__lang === 'ko';
  map.on('click', 'sfa-c', ev => {
    const f = ev.features?.[0]; if (!f) return; const pr = f.properties, [lon, lat] = f.geometry.coordinates, T = SF_T[pr.t] || SF_T.hos;
    const nm = (ko() && (pr.k || (/[가-힣]/.test(pr.n || '') && pr.n))) || pr.e || noKo(pr.n) || T.n;
    const el = document.createElement('div'); el.className = 'sf-pop';
    el.innerHTML = `<small style="--c:${T.c}"><i></i>${T.n}${pr.t === 'hos' ? ' · 응급실 확인 필요' : ''}${pr.b ? ` · 큰 병원(${esc(pr.b)})` : ''}</small><b>${esc(nm)}</b>${noKo(pr.n) && noKo(pr.n) !== nm ? `<span lang="" data-noi18n>${esc(noKo(pr.n))}</span>` : ''}<span class="sf-pn">이 장소에서 직선 ${kmTxt(kmBetween(p.lat, p.lon, lat, lon))}</span><div class="sf-b">${pr.tel ? tel(pr.tel) : ''}${navMenu({ name: nm, lat, lon })}</div>`;
    new ML.Popup({ closeButton: true, maxWidth: '260px', className: 'h2-popup', offset: 8 }).setLngLat([lon, lat]).setDOMContent(el).addTo(map);
  });
  map.on('mouseenter', 'sfa-c', () => (map.getCanvas().style.cursor = 'pointer')); map.on('mouseleave', 'sfa-c', () => (map.getCanvas().style.cursor = ''));
}

// 지구본 '안전 시설' 단추(시안 B, 12-09): 종류마다 색 + 그림 핀. 종목 점은 그대로 두고 그 위에 얹는다.
// 체크한 종목에 맞는 종류만(응급실·병원은 늘). 확대 정도로 개수를 줄이지 않는다(크기만 바뀜).
const FOR_ACT = { scuba: ['ch', 'cg'], diving: ['ch', 'cg'], surf: ['lg', 'cg'], fishing: ['cg'], hike: ['sh'], camping: ['sh'], paraglide: ['lz'] };
export const safeTypes = actIds => new Set(['er', 'hos', 'ap', ...actIds.flatMap(a => FOR_ACT[a] || [])]);
function pinImage(t) {
  const S = 2, W = 44, c = document.createElement('canvas'); c.width = c.height = W * S;
  const g = c.getContext('2d'); g.scale(S, S); const m = W / 2;
  g.beginPath(); g.arc(m, m, m - 3, 0, 7); g.fillStyle = SF_T[t].c; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke();
  g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  if (t === 'er' || t === 'hos') { g.fillRect(m - 4, m - 12, 8, 24); g.fillRect(m - 12, m - 4, 24, 8); }   // 병원(응급실 미확인)은 같은 십자에 회색
  else if (t === 'ch') { const x = 10, y = m - 7, w = W - 20, h = 14; g.beginPath(); g.roundRect(x, y, w, h, 7); g.fill(); g.fillStyle = SF_T.ch.c; g.beginPath(); g.arc(x + 8, m, 3.5, 0, 7); g.fill(); g.fillRect(x + w - 4, y - 3, 3, h + 6); }
  else if (t === 'sh') { g.beginPath(); g.moveTo(m, m - 12); g.lineTo(m + 12, m); g.lineTo(m + 8, m); g.lineTo(m + 8, m + 10); g.lineTo(m - 8, m + 10); g.lineTo(m - 8, m); g.lineTo(m - 12, m); g.closePath(); g.fill(); }
  else if (t === 'lg') { g.lineWidth = 6; g.beginPath(); g.arc(m, m, 9, 0, 7); g.stroke(); g.strokeStyle = SF_T.lg.c; g.lineWidth = 3; for (const a of [0.8, 2.4, 3.9, 5.5]) { g.beginPath(); g.arc(m, m, 9, a - 0.25, a + 0.25); g.stroke(); } }
  else if (t === 'cg') { g.beginPath(); g.moveTo(m - 13, m + 2); g.lineTo(m + 13, m + 2); g.lineTo(m + 8, m + 10); g.lineTo(m - 8, m + 10); g.closePath(); g.fill(); g.fillRect(m - 6, m - 6, 10, 7); g.fillRect(m - 1, m - 12, 2.5, 7); }
  else if (t === 'ap') { g.save(); g.translate(m, m); g.rotate(-Math.PI / 4); g.beginPath(); g.moveTo(0, -13); g.quadraticCurveTo(2.6, -11, 2.6, -6); g.lineTo(2.6, -2); g.lineTo(12, 4); g.lineTo(12, 7); g.lineTo(2.6, 3.5); g.lineTo(2.2, 9); g.lineTo(5.5, 11.5); g.lineTo(5.5, 13.5); g.lineTo(0, 12); g.lineTo(-5.5, 13.5); g.lineTo(-5.5, 11.5); g.lineTo(-2.2, 9); g.lineTo(-2.6, 3.5); g.lineTo(-12, 7); g.lineTo(-12, 4); g.lineTo(-2.6, -2); g.lineTo(-2.6, -6); g.quadraticCurveTo(-2.6, -11, 0, -13); g.closePath(); g.fill(); g.restore(); }
  else if (t === 'lz') { g.fillRect(m - 9, m - 12, 3, 24); g.beginPath(); g.moveTo(m - 6, m - 12); g.lineTo(m + 11, m - 6); g.lineTo(m - 6, m); g.closePath(); g.fill(); }
  return g.getImageData(0, 0, W * S, W * S);
}
let globeData;
export async function safetyGlobe(map, on, actIds) {
  if (!on) { for (const id of ['sf-ic', 'sfg-c', 'sfg-cb', 'sf-apw', 'sf-apwb']) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', 'none'); return; }
  const types = [...safeTypes(actIds || Object.keys(FOR_ACT))];
  if (!map.getSource('sf')) {
    globeData ||= fetch(`data/safety/globe.json?v=${ver()}`).then(r => r.json()).catch(() => ({ f: [] }));
    const g = await globeData;
    if (map.getSource('sf')) return safetyGlobe(map, on, actIds);
    for (const t of Object.keys(SF_T)) if (!map.hasImage(`sf-${t}`)) map.addImage(`sf-${t}`, pinImage(t), { pixelRatio: 2 });
    map.addSource('sf', { type: 'geojson', data: { type: 'FeatureCollection', features: g.f.map(([lon, lat, k, n, t, s, c, km, pn]) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat] }, properties: { k, n, t, s, c, km, pn } })) } });
    map.addLayer({ id: 'sf-ic', type: 'symbol', source: 'sf', layout: {
      'icon-image': ['concat', 'sf-', ['get', 'k']], 'icon-size': ['interpolate', ['linear'], ['zoom'], 1, 0.26, 5, 0.38, 9, 0.56],
      'icon-allow-overlap': true, 'icon-ignore-placement': true, 'symbol-sort-key': ['match', ['get', 'k'], 'ch', 3, 'er', 2, 1] } });   // 켜면 안전 핀이 맨 위(12-10: 점에 가려 안 보이던 것)
    const pop = e => {
      const f = e.features?.[0]; if (!f) return; const pr = f.properties, [lon, lat] = f.geometry.coordinates, T = SF_T[pr.k];
      const el = document.createElement('div'); el.className = 'sf-pop';
      el.innerHTML = `<small style="--c:${T.c}"><i></i>${T.n}${pr.s ? ` · ${esc(ST[pr.s]?.[0] || pr.s)}` : ''}${pr.k === 'hos' ? ' · 응급실 확인 필요' : ''}${pr.k === 'ap' ? ' · 정기편' : ''}</small><b>${esc(noKo(pr.n) || pr.n)}</b>${pr.c ? `<span>${esc(pr.c)}</span>` : ''}${pr.pn ? `<span class="sf-pn">가까운 장소: ${esc(pr.pn)} · 직선 ${kmTxt(+pr.km)}</span>` : ''}<div class="sf-b">${pr.t ? tel(pr.t) : ''}${navMenu({ name: pr.n, lat, lon })}</div>`;
      // 말풍선은 늘 핀 위(확대·이동할 때 위아래좌우로 옮겨 다니지 않게). 떠 있는 동안 지도를 누르면 닫기만 한다(home.js)
      map.__sfPop?.remove();
      const pp = new window.maplibregl.Popup({ closeButton: true, maxWidth: '270px', className: 'h2-popup', offset: 14, anchor: 'bottom' }).setLngLat([lon, lat]).setDOMContent(el).addTo(map);
      map.__sfPop = pp; pp.on('close', () => setTimeout(() => { if (map.__sfPop === pp) map.__sfPop = null; }, 0));
    };
    map.__sfOpenIc = f => pop({ features: [f] });   // 누르기는 home.js 가 손가락 둘레로 가장 가까운 것을 골라 부른다(12-11: 핀을 정확히 못 누르면 둘레 땅이 찍히던 것)
    map.on('mouseenter', 'sf-ic', () => (map.getCanvas().style.cursor = 'pointer')); map.on('mouseleave', 'sf-ic', () => (map.getCanvas().style.cursor = ''));
  }
  map.setFilter('sf-ic', ['in', ['get', 'k'], ['literal', types.filter(t => t !== 'ap')]]);   // 공항은 아래 전 세계 층(sf-apw)으로
  airportsAll(map);
  map.setLayoutProperty('sf-ic', 'visibility', 'visible');
  globeAll(map);
}

// 지구본(12-10 사용자: 장가계 둘레에 점 하나뿐): 확대하면(6단계 이상) 보이는 범위의 응급실·병원을 전부 작은 점으로. 칸 파일(t/)은 작은 지도와 같다
function globeAll(map) {
  const G = map.__sfg ||= { seen: new Set(), all: [] };
  const fc = () => ({ type: 'FeatureCollection', features: G.all.map(r => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [r[0], r[1]] }, properties: { t: r[2], n: r[3], e: r[4], k: r[5], tel: r[6], b: r[7] || '' } })) });
  if (!map.getSource('sfg')) {   // 바탕 지도를 바꾸면 층이 사라지므로 다시 얹는다(불러온 점은 G 에 남아 있음)
    map.addSource('sfg', { type: 'geojson', data: fc() });
    for (const t of ['er', 'hos']) if (!map.hasImage(`sf-${t}`)) map.addImage(`sf-${t}`, pinImage(t), { pixelRatio: 2 });
    // 12-11: 근처 병원도 점 대신 같은 십자(작게). 우리 장소에 붙은 병원(sf-ic)은 크게, 나머지는 작게, 큰 병원은 그 사이
    // 12-11 사용자: 확대 6~9 에서는 응급실·큰 병원만(sfg-cb), 10 이상에서 전부(sfg-c)
    map.addLayer({ id: 'sfg-cb', type: 'symbol', source: 'sfg', minzoom: 6, maxzoom: 10, filter: ['any', ['==', ['get', 't'], 'er'], ['!=', ['get', 'b'], '']], layout: {
      'icon-image': ['match', ['get', 't'], 'er', 'sf-er', 'sf-hos'],
      'icon-size': ['interpolate', ['linear'], ['zoom'], 6, ['case', ['!=', ['get', 'b'], ''], 0.24, 0.18], 10, ['case', ['!=', ['get', 'b'], ''], 0.38, 0.3]],
      'icon-allow-overlap': true, 'icon-ignore-placement': true } }, map.getLayer('sf-ic') ? 'sf-ic' : undefined);
    map.addLayer({ id: 'sfg-c', type: 'symbol', source: 'sfg', minzoom: 10, layout: {
      'icon-image': ['match', ['get', 't'], 'er', 'sf-er', 'sf-hos'],
      'icon-size': ['interpolate', ['linear'], ['zoom'], 6, ['case', ['!=', ['get', 'b'], ''], 0.24, 0.18], 11, ['case', ['!=', ['get', 'b'], ''], 0.42, 0.32]],
      'icon-allow-overlap': true, 'icon-ignore-placement': true, 'symbol-sort-key': ['case', ['!=', ['get', 'b'], ''], 2, ['==', ['get', 't'], 'er'], 1, 0] } }, map.getLayer('sf-ic') ? 'sf-ic' : undefined);
  }
  map.setLayoutProperty('sfg-c', 'visibility', 'visible'); if (map.getLayer('sfg-cb')) map.setLayoutProperty('sfg-cb', 'visibility', 'visible');
  const load = async () => {
    if (!map.getLayer('sfg-c') || map.getLayoutProperty('sfg-c', 'visibility') === 'none' || map.getZoom() < 6) return;
    const b = map.getBounds(), s = Math.floor(b.getSouth() / 2), n = Math.floor(b.getNorth() / 2), w = Math.floor(b.getWest() / 2), e = Math.floor(b.getEast() / 2);
    if ((n - s + 1) * (e - w + 1) > 48) return;
    const keys = []; for (let la = s; la <= n; la++) for (let lo = w; lo <= e; lo++) { const k = `${la}_${((lo + 90) % 180 + 180) % 180 - 90}`; if (!G.seen.has(k)) { G.seen.add(k); keys.push(k); } }
    if (!keys.length) return;
    for (const rows of await Promise.all(keys.map(tileOf))) G.all.push(...rows);
    map.getSource('sfg')?.setData(fc());
  };
  load();
  if (G.wired) return; G.wired = true;   // 이벤트는 한 번만
  map.on('moveend', load);
  map.__sfOpenAll = f => {
    if (!f) return; const pr = f.properties, [lon, lat] = f.geometry.coordinates, T = SF_T[pr.t] || SF_T.hos;
    const nm = ((!window.__lang || window.__lang === 'ko') && (pr.k || (/[가-힣]/.test(pr.n || '') && pr.n))) || pr.e || noKo(pr.n) || T.n;
    const el = document.createElement('div'); el.className = 'sf-pop';
    el.innerHTML = `<small style="--c:${T.c}"><i></i>${T.n}${pr.t === 'hos' ? ' · 응급실 확인 필요' : ''}${pr.b ? ` · 큰 병원(${esc(pr.b)})` : ''}</small><b>${esc(nm)}</b>${noKo(pr.n) && noKo(pr.n) !== nm ? `<span lang="" data-noi18n>${esc(noKo(pr.n))}</span>` : ''}<div class="sf-b">${pr.tel ? tel(pr.tel) : ''}${navMenu({ name: nm, lat, lon })}</div>`;
    map.__sfPop?.remove();
    const pp = new window.maplibregl.Popup({ closeButton: true, maxWidth: '260px', className: 'h2-popup', offset: 8, anchor: 'bottom' }).setLngLat([lon, lat]).setDOMContent(el).addTo(map);
    map.__sfPop = pp; pp.on('close', () => setTimeout(() => { if (map.__sfPop === pp) map.__sfPop = null; }, 0));
  };
  map.on('mouseenter', 'sfg-c', () => (map.getCanvas().style.cursor = 'pointer')); map.on('mouseleave', 'sfg-c', () => (map.getCanvas().style.cursor = ''));
}

// 손가락 둘레(폰 22px, PC 14px) 안의 가장 가까운 안전 시설(큰 핀·작은 십자 모두). home.js 지도 누르기에서 장소 점과 거리를 비교해 쓴다
export function sfHit(map, pt, r) {
  const L = ['sf-ic', 'sfg-c', 'sfg-cb', 'sf-apw', 'sf-apwb'].filter(id => map.getLayer(id) && map.getLayoutProperty(id, 'visibility') !== 'none');
  if (!L.length) return null;
  let best = null;
  for (const f of map.queryRenderedFeatures([[pt.x - r, pt.y - r], [pt.x + r, pt.y + r]], { layers: L })) {
    const q = map.project(f.geometry.coordinates), d = Math.hypot(q.x - pt.x, q.y - pt.y) - (f.layer.id === 'sf-ic' ? 4 : 0);   // 큰 핀이 겹치면 큰 핀 먼저
    if (!best || d < best.d) best = { f, d, big: f.layer.id === 'sf-ic' };
  }
  return best;
}
export const sfOpen = (map, h) => (h.f.layer.id.startsWith('sf-apw') ? map.__sfOpenAp?.(h.f) : h.big ? map.__sfOpenIc?.(h.f) : map.__sfOpenAll?.(h.f));

// 전 세계 정기편 공항(12-11 사용자 승인): data/safety/airports.json = [경도, 위도, 이름, IATA, 도시, 대형]. 대형은 멀리서도(2.5~), 나머지는 확대 6 이상
let apData;
async function airportsAll(map) {
  if (!map.getSource('sfa')) {
    apData ||= fetch(`data/safety/airports.json?v=${ver()}`).then(r => r.json()).catch(() => ({ f: [] }));
    const d = await apData; if (map.getSource('sfa')) return airportsAll(map);
    map.addSource('sfa', { type: 'geojson', data: { type: 'FeatureCollection', features: d.f.map(([lon, lat, n, i, c, b]) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat] }, properties: { n, i, c, b } })) } });
    if (!map.hasImage('sf-ap')) map.addImage('sf-ap', pinImage('ap'), { pixelRatio: 2 });
    const apLayout = big => ({ 'icon-image': 'sf-ap', 'icon-size': ['interpolate', ['linear'], ['zoom'], 2.5, big ? 0.26 : 0.2, 9, big ? 0.5 : 0.38], 'icon-allow-overlap': true, 'icon-ignore-placement': true });
    map.addLayer({ id: 'sf-apw', type: 'symbol', source: 'sfa', minzoom: 6, filter: ['==', ['get', 'b'], 0], layout: apLayout(false) });
    map.addLayer({ id: 'sf-apwb', type: 'symbol', source: 'sfa', minzoom: 2.5, filter: ['==', ['get', 'b'], 1], layout: apLayout(true) });
    map.__sfOpenAp = f => {
      const pr = f.properties, [lon, lat] = f.geometry.coordinates;
      const el = document.createElement('div'); el.className = 'sf-pop';
      el.innerHTML = `<small style="--c:${SF_T.ap.c}"><i></i>${SF_T.ap.n} · 정기편${pr.b ? ' · 대형 국제공항' : ''}</small><b>${esc(pr.n)} (${esc(pr.i)})</b>${pr.c ? `<span data-noi18n>${esc(pr.c)}</span>` : ''}<div class="sf-b">${navMenu({ name: pr.n, lat, lon })}</div>`;
      map.__sfPop?.remove();
      const pp = new window.maplibregl.Popup({ closeButton: true, maxWidth: '260px', className: 'h2-popup', offset: 10, anchor: 'bottom' }).setLngLat([lon, lat]).setDOMContent(el).addTo(map);
      map.__sfPop = pp; pp.on('close', () => setTimeout(() => { if (map.__sfPop === pp) map.__sfPop = null; }, 0));
    };
  }
  for (const id of ['sf-apw', 'sf-apwb']) map.setLayoutProperty(id, 'visibility', 'visible');
}

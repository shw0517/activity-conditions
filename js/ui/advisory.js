// 여행경보 띠(12-10 사용자와 정함, 시안 v3): 띠마다 제목 한 줄만, 누르면 설명이 펼쳐진다.
// 자료: data/advisory.json (tools/advisory/fetch.py, 정부 공식 공개 자료만). 단계는 1~4로 맞춤, part = 나라 일부 지역만.
// 기준 = 보는 사람의 '여권 국가'(설정·기기에 저장). 공식 경보를 내는 정부는 그 경보를, 안 내는 나라는 '공개 경보 없음' + 다른 나라 참고.
// 여러 정부(3곳 이상)가 나라 전체를 최고 단계로 두면 판정 대신 정보만(noJudge 의 advStop).
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BUILD = '20261227020034';   // tools/stamp.py 가 바꾼다
const icon = n => `<i class="ph ph-${n}" aria-hidden="true"></i>`;

export const GOV = {
  KR: { n: '한국 외교부', lv: ['', '여행유의', '여행자제', '출국권고', '여행금지'], src: 'https://www.0404.go.kr/' },
  US: { n: '미국 국무부', lv: ['', '1단계', '2단계 주의 강화', '3단계 여행 재고', '4단계 여행 금지 권고'], src: 'https://travel.state.gov/' },
  GB: { n: '영국 외무부', lv: ['', '경보 없음', '주의', '필수 외 여행 자제', '모든 여행 자제'], src: 'https://www.gov.uk/foreign-travel-advice' },
  CA: { n: '캐나다 정부', lv: ['', '일반 주의', '높은 주의', '불필요한 여행 자제', '모든 여행 자제'], src: 'https://travel.gc.ca/' },
  DE: { n: '독일 외무부', lv: ['', '안내', '안내', '안전 경고', '여행 경고'], src: 'https://www.auswaertiges-amt.de/' },
  JP: { n: '일본 외무성', lv: ['', '위험 정보 없음', '레벨 1', '레벨 2', '레벨 3 이상'], src: 'https://www.anzen.mofa.go.jp/' },
};
// 자기 나라 법이 막는 곳(12-10, 사람이 넣는다. 경보 단계와 별개로 늘 빨간 띠)
const LAW = {
  KR: { KP: { t: '방북 승인 필요(남북교류협력법)', d: '한국 국민은 통일부의 방북 승인 없이 북한을 방문할 수 없습니다. 승인 없이 방문하면 처벌될 수 있습니다.', src: 'https://www.law.go.kr/법령/남북교류협력에관한법률' } },
  US: { KP: { t: '미국 여권 사용 제한', d: '미국 국무부의 특별 승인 없이는 미국 여권으로 북한에 갈 수 없습니다.', src: 'https://travel.state.gov/content/tsg_aem/us/en/home/international-travel/travel-advisories/destination.prk.html' },
        CU: { t: '관광 목적 여행 제한', d: '미국 법(제재)에 따라 정해진 목적 밖의 쿠바 여행은 제한됩니다.', src: 'https://travel.state.gov/content/tsg_aem/us/en/home/international-travel/travel-advisories/destination.cub.html' } },
};
// 여권은 따로 없는 지역 → 그 여권 국가로(퀴라소=네덜란드 등)
const PASS_ALIAS = { CW: 'NL', AW: 'NL', SX: 'NL', BQ: 'NL', HK: 'CN', MO: 'CN', GU: 'US', PR: 'US', MP: 'US', VI: 'US', AS: 'US', RE: 'FR', PF: 'FR', NC: 'FR', GP: 'FR', MQ: 'FR', GF: 'FR', YT: 'FR', GL: 'DK', FO: 'DK', KY: 'GB', BM: 'GB', GI: 'GB', VG: 'GB' };
const ALL = 'AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS XK YE ZA ZM ZW CW AW HK MO GU PR RE PF KY BM'.split(' ');

let dataP;
export const advisoryData = () => (dataP ||= fetch(`data/advisory.json?v=${BUILD}-${new Date().toISOString().slice(0, 10)}`).then(r => (r.ok ? r.json() : null)).catch(() => null));

const lang = () => window.__lang || 'ko';
const cname = cc => { try { return new Intl.DisplayNames([lang()], { type: 'region' }).of(cc) || cc; } catch { return cc; } };
export function passport() {
  let v = null; try { v = localStorage.getItem('ac:passport'); } catch { /* */ }
  if (v) return v === '-' ? null : v;
  return { ko: 'KR', ja: 'JP' }[lang()] || null;   // 영어·스페인어·중국어는 짐작하지 않는다(쓰는 나라가 여럿)
}
const chosen = () => { try { return !!localStorage.getItem('ac:passport'); } catch { return false; } };
export function setPassport(cc) { try { localStorage.setItem('ac:passport', cc || '-'); } catch { /* */ } dispatchEvent(new Event('gonogo:passport')); }

const isoOf = (d, p) => d?.r?.[p.region] || p.cc || (/^[A-Z]{2}-/.test(p.zid || '') ? p.zid.slice(0, 2) : null);   // 12-25: 새 장소는 지역 번호의 나라(옛 나라 이름표에 없는 126개 나라에 경보가 안 뜨던 것)
/* 한국 경보가 나라 일부에만 걸렸을 때 이 장소의 단계(12-25 점검 5번: 오키나와에 후쿠시마 경보가 뜨던 것). kz = 외교부 글과 우리 지역을 짝지은 표(.github/advisory/zones_kr.json)
   → { lv } 이 지역의 단계 · { some:1 } 어느 지역인지 모름(회색 한 줄) · null 표가 없고 '나머지 전 지역' 경보라 그대로 큰 띠 */
export function krAt(d, iso, p) {
  const z = d?.kz?.[iso], t = d?.kt?.[iso] || []; if (!z) return t.some(x => /제외|전 ?지역/.test(x[1])) || !t.length ? null : { some: 1 };
  const k = /^[A-Z]{2}-/.test(p.zid || p.id || '') ? String(p.zid || p.id).slice(3) : ''; let lv = k ? z[k] ?? z._ : z._;
  for (const c of z.c || []) { const r = Math.PI / 180, x = (c[1] - p.lon) * r * Math.cos(c[0] * r), y = (c[0] - p.lat) * r; if (p.lat != null && Math.hypot(x, y) * 6371 <= c[2]) lv = Math.max(lv, c[3]); }
  return !k && !z.c ? { some: 1 } : lv < 2.5 && z.u ? { some: 1 } : { lv };
}
// 여러 정부 공통 최고 단계(나라 전체): 3곳 이상
const got = (d, g) => !!(d?.gov && (Array.isArray(d.gov) ? d.gov.includes(g) : d.gov[g]));   // 그 정부 자료를 오늘 받았는지
export const stopCount = (d, iso) => Object.values(d?.c?.[iso] || {}).filter(v => v[0] === 4 && !v[1]).length;
export async function markStops(places) {
  const d = await advisoryData(); if (!d) return;
  for (const p of places) { const iso = isoOf(d, p); if (iso && stopCount(d, iso) >= 3) p.advStop = 1; }
}

const XTXT = { adv: '여행 만류', jsk: '도항 자제 요청', stop: '도항 중지 요청', sp: '특별여행주의보' };   // 단계표 밖 조치(독일 본문 '만류', 일본 '渡航を自粛', 한국 특별여행주의보 = 단계 2.5)
// 한국 특별여행주의보(12-15): 외교부 훈령 「여행경보제도 운영지침」 — 단기적으로 긴급한 위험, 행동요령은 2단계(여행자제) 이상 3단계(출국권고) 이하. fetch.py 가 단계 2.5 + x='sp' 로 넣는다
const SP_SRC = 'https://www.0404.go.kr/travelAlert/apntStatus/specialTravelCutn';
const SP_TXT = '<p>특별여행주의보는 단기적으로 긴급한 위험이 있을 때 외교부가 내리는 경보로, 2단계(여행자제)와 3단계(출국권고) 사이에 해당합니다. 긴요한 용무가 아니면 여행을 취소하거나 미루도록 권고합니다.</p>';
// 한국 외교부가 최근 30일 안에 단계를 바꾼 나라(fetch.py adj): 띠 제목 옆에 작게 'N월 N일 조정'
function adjTag(d, iso, g) {
  const dt = g === 'KR' && d?.adj?.[iso]; if (!dt) return '';
  const t = new Date(dt + 'T00:00:00'); if (isNaN(t) || Date.now() - t > 31 * 864e5) return '';
  return ` <small class="adv-adj">${t.getMonth() + 1}월 ${t.getDate()}일 조정</small>`;
}
const lvTxt = (g, v) => `${v[1] ? '일부 지역 ' : ''}${XTXT[v[3]] || GOV[g].lv[v[0]] || ''}`;
const others = (row, skip) => Object.entries(row).filter(([g, v]) => g !== skip && v[0] >= 3).sort((a, b) => b[1][0] - a[1][0]);
const refRows = list => list.map(([g, v]) => `<span class="adv-r"><span>${esc(GOV[g].n)}</span><span><a href="${esc(v[2] || GOV[g].src)}" target="_blank" rel="noopener">${esc(lvTxt(g, v))}</a></span></span>`).join('');
const band = (cls, ic, title, body) => `<details class="adv ${cls}"><summary>${icon(ic)}<span>${title}</span>${icon('caret-down')}</summary><div class="adv-b">${body}</div></details>`;

export const isoOfPlace = p => advisoryData().then(d => (d && isoOf(d, p)) || '');   // 예전 장소의 나라 코드(공휴일)
export async function advisoryHtml(p) {
  const d = await advisoryData(); if (!d || !p?.region) return '';
  const iso = isoOf(d, p), row = d.c?.[iso] || {};
  const pp = passport(), gov = pp && (GOV[pp] ? pp : GOV[PASS_ALIAS[pp]] ? PASS_ALIAS[pp] : null);
  const law = pp && LAW[PASS_ALIAS[pp] || pp]?.[iso];
  let mine = gov && gov !== iso ? row[gov] : null, some = 0, low = 0;
  if (gov === 'KR' && mine && mine[1] && mine[0] >= 2.5) { const a = krAt(d, iso, p); if (a?.lv) { low = a.lv < 2.5; mine = a.lv === mine[0] ? [mine[0], 0, mine[2], mine[3]] : [a.lv, 0, a.lv === 2.5 ? SP_SRC : GOV.KR.src, a.lv === 2.5 ? 'sp' : '']; } else if (a?.some) { some = mine; mine = null; } }
  // 참고 경보는 2개 정부 이상이 3단계 넘게 둔 곳만(독일 한 곳만 일본 일부 지역을 경고하는 것 같은 건 띠를 안 붙인다)
  // 12-26 Fable: 후쿠시마 때문에 일부 지역만 경고한 것이 영어 화면 히메지성에 '여러 나라 정부의 여행경보'로 뜨던 것 → 여권을 안 골랐고 우리 자료로 그 지역 밖이면 나라 전체 경보만 셈
  const kz = !pp && krAt(d, iso, p), far = kz && !kz.some && kz.lv < 2.5;
  const hi0 = others(row, null).filter(x => !(low || some || far) || !x[1][1]), hi = hi0.length >= 2 ? hi0 : [], stop = stopCount(d, iso) >= 3;
  if (!law && !stop && !some && !hi.length && !(mine && mine[0] >= 2.5)) return '';   // 높은 경보가 없으면 아무것도 붙이지 않는다(2.5 = 한국 특별여행주의보)
  const whose = `<p class="adv-who"><span>경보 기준: ${pp ? esc(cname(pp)) + ' 여권' : '여권 국가 고르지 않음'}</span> · <button type="button" class="linkish" data-pass>바꾸기</button></p>`;
  const where = gov === 'KR' && d.kt?.[iso] ? `<div class="adv-w"><p>외교부가 적은 지역</p>${d.kt[iso].map(([a, b]) => `<p class="adv-r"><span>${esc(XTXT[a === 2.5 ? 'sp' : ''] || GOV.KR.lv[a])}</span><span data-noi18n>${esc(b)}</span></p>`).join('')}</div>` : '';
  const out = [];
  if (some) out.push(band('gry', 'info', '이 나라의 일부 지역에 여행경보가 있습니다', `<p>한국 정부 기준입니다. 이 장소가 아래 지역에 드는지 공식 안내에서 확인하십시오.</p>${where}<p><a href="${esc(GOV.KR.src)}" target="_blank" rel="noopener">한국 외교부 안내 보기</a></p>${whose}`));
  if (law) out.push(band('red', 'prohibit', esc(law.t), `<p>${esc(law.d)}</p><p><a href="${esc(law.src)}" target="_blank" rel="noopener">근거 보기</a></p>${whose}`));
  if (stop) out.push(band('red', 'prohibit', '여러 나라 정부: 모든 여행 자제 권고',
    `<p>여러 나라 정부가 나라 전체에 최고 단계 경보를 낸 곳입니다. 이곳은 판정 대신 정보만 보여 드립니다.</p>${refRows(hi)}`));
  if (mine && mine[0] >= 2.5 && gov !== iso) {
    const red = mine[0] === 4 && !mine[1];
    const sp = mine[3] === 'sp' ? `${SP_TXT}` : gov === 'KR' && d.sp?.[iso] != null ? `<p><span>이 나라의 다른 일부 지역에는 특별여행주의보(2단계와 3단계 사이)도 발령되어 있습니다.</span> <a href="${SP_SRC}" target="_blank" rel="noopener">특별여행주의보 안내</a></p>` : '';
    const law = gov === 'KR' && mine[0] === 4 ? (mine[1] ? '<p>여행금지 지역에 허가 없이 들어가면 여권법에 따라 처벌될 수 있습니다.</p>' : '<p>허가 없이 방문하면 여권법에 따라 처벌될 수 있습니다.</p>') : mine[0] === 4 ? '<p>법적 금지가 아닌 정부 권고입니다. 현지에서 영사 도움을 받기 어려울 수 있습니다.</p>' : '';
    const part = mine[1] ? '<p>나라 일부 지역에만 해당하는 경보입니다. 이 포인트가 그 지역에 드는지 공식 안내에서 확인하십시오.</p>' : '';
    // 12-22 대표 결정(피클 28): 3·4단계면 판정 자리보다 먼저 큰 줄로. 날씨 판정은 그 아래 참고
    const lead = mine[0] >= 3 && `<details class="adv-lead ${red ? 'red' : 'amb'}"><summary>${icon(red ? 'prohibit' : 'warning')}<div><p class="adv-lead-t"><span>${esc(GOV[gov].n)}</span> ${mine[1] ? '<span>일부 지역</span> ' : ''}<span>${esc(XTXT[mine[3]] || GOV[gov].lv[mine[0]] || '')}</span>${adjTag(d, iso, gov)}</p><p class="adv-lead-s">${red ? '여행을 막는 단계의 경보입니다. 날씨 판정은 날씨만 본 참고입니다.' : '방문을 다시 생각해 보라는 단계의 경보입니다. 날씨 판정은 날씨만 본 참고입니다.'}</p></div>${icon('caret-down')}</summary>`, body = `${law}${sp}${part}${where}<p><a href="${esc(mine[2] || GOV[gov].src)}" target="_blank" rel="noopener">${esc(GOV[gov].n)} 안내 보기</a></p>${others(row, gov).length ? `<p class="adv-h">다른 나라 기준</p>${refRows(others(row, gov))}` : ''}${whose}`;
    out.push(lead ? `${lead}<div class="adv-b">${body}</div></details>` : band(red ? 'red' : 'amb', red ? 'prohibit' : 'warning', `${esc(GOV[gov].n)}: ${esc(lvTxt(gov, mine))}${adjTag(d, iso, gov)}`, body));
  } else if (mine && hi.length && gov !== iso) {   // 내 정부는 낮은 단계인데 다른 나라들은 경고(12-10: 띠가 사라져 여권을 못 바꾸던 것)
    out.push(band('gry', 'info', `${esc(GOV[gov].n)}: ${esc(lvTxt(gov, mine) || GOV[gov].lv[1])}${adjTag(d, iso, gov)}`,
      `<p>다른 나라 정부들은 더 높은 경보를 냈습니다. 참고하십시오.</p>${refRows(hi)}<p><a href="${esc(mine[2] || GOV[gov].src)}" target="_blank" rel="noopener">${esc(GOV[gov].n)} 안내 보기</a></p>${whose}`));
  } else if (gov && !row[gov] && !some && gov !== iso && hi.length) {   // 그 정부 목록에 이 나라가 없음(자료를 받았으면 '경보 없음', 못 받았으면 '아직 못 받음')
    out.push(band('gry', 'info', `${esc(GOV[gov].n)} 경보는 공식 사이트에서 확인`,
      `<p><span>${esc(GOV[gov].n)} ${got(d, gov) ? '공개 목록에는 이 나라 경보가 없습니다. 출발 전' : '경보는 아직 자동으로 받아 오지 못합니다.'}</span> <a href="${esc(GOV[gov].src)}" target="_blank" rel="noopener">공식 사이트</a><span>에서 확인하십시오. 아래는 참고용 다른 나라 기준입니다.</span></p>${refRows(hi)}${whose}`));
  } else if (pp && !gov && hi.length) {
    out.push(band('gry', 'info', `${esc(cname(pp))} 정부: 공개 여행경보 없음`,
      `<p>이 여권 국가 정부는 공개 여행경보를 내지 않습니다. 출발 전 자국 외교부·대사관에 확인하십시오. 아래는 참고용 다른 나라 기준입니다.</p>${refRows(hi)}${whose}`));
  } else if (!pp && hi.length && !stop) {
    out.push(band('amb', 'warning', '여러 나라 정부의 여행경보가 있는 곳',
      `${refRows(hi)}${whose}`));
  }
  if (!pp && !chosen()) out.push(`<p class="adv-ask">${icon('identification-card')}<span>여권 국가를 고르면 그 나라 정부 기준으로 보여 드립니다</span><button type="button" class="linkish" data-pass>고르기</button></p>`);
  return out.length ? `<div class="adv-wrap">${out.join('')}</div>` : '';
}

// 컨테이너 안 기준 요소 뒤에 띠를 붙인다. 여권을 바꾸면 다시 그린다
export function mountAdvisory(box, p, afterSel) {
  const put = () => advisoryHtml(p).then(h => {
    if (!box.isConnected) return;
    box.querySelector('.adv-wrap')?.remove();
    const at = box.querySelector(afterSel); if (!h || !at) return;
    at.insertAdjacentHTML('afterend', h);
    box.querySelectorAll('.adv-wrap [data-pass]').forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation(); openPassport(); });
  });
  put();
  const on = () => { if (!box.isConnected) return removeEventListener('gonogo:passport', on); put(); };
  addEventListener('gonogo:passport', on);
}

// 12-23: 새 화면(여행지·장소 요약)용. 칸 하나를 통째로 채우고 여권 단추까지 연결(띠만 붙여서 '바꾸기'가 안 눌리던 것)
export function fillAdvisory(el, p) {
  const put = async () => {
    const h = await advisoryHtml(p); if (!el?.isConnected) return; el.innerHTML = h;
    el.querySelectorAll('[data-pass]').forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation(); openPassport(); });
  };
  const on = () => { if (!el?.isConnected) return removeEventListener('gonogo:passport', on); put(); };
  addEventListener('gonogo:passport', on);
  return put();
}

// 여권 고르기(시안 11): 자주 쓰는 6곳 + 다른 나라·지역(그 언어로 나라 이름)
export function openPassport() {
  document.querySelector('.pass-pop')?.remove();
  const cur = passport();
  const top = ['KR', 'US', 'GB', 'JP', 'CA', 'DE'];
  const opts = ALL.map(cc => [cc, cname(cc)]).sort((a, b) => a[1].localeCompare(b[1], lang()));
  const el = document.createElement('div'); el.className = 'pass-pop'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '여권 국가 고르기');
  el.innerHTML = `<div class="pass-card"><button type="button" class="pass-x" aria-label="닫기">${icon('x')}</button>
    <h3>어느 나라 여권 기준으로 볼까요?</h3><p>그 나라 정부가 낸 여행경보를 보여 드립니다. 이 기기에 저장됩니다.</p>
    <div class="pass-chips">${top.map(cc => `<button type="button" data-cc="${cc}" class="${cur === cc ? 'on' : ''}">${esc(cname(cc))}</button>`).join('')}</div>
    <label class="pass-sel"><span>다른 나라·지역</span><select data-noi18n><option value="">${esc((window.__tr || (x => x))('고르기'))}</option>${opts.map(([cc, n]) => `<option value="${cc}" ${cur === cc && !top.includes(cc) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
    <small>공식 경보를 내는 정부(한국·미국·영국·일본·캐나다·독일)는 그 경보를, 그 밖의 나라는 '공개 경보 없음'과 다른 나라 기준을 보여 드립니다. 퀴라소·홍콩 같은 지역은 해당 여권 국가로 이어집니다.</small></div>`;
  const close = () => el.remove();
  el.onclick = e => { if (e.target === el) close(); };
  el.querySelector('.pass-x').onclick = close;
  el.querySelectorAll('[data-cc]').forEach(b => b.onclick = () => { setPassport(b.dataset.cc); close(); });
  el.querySelector('select').onchange = e => { if (e.target.value) { setPassport(e.target.value); close(); } };
  document.body.append(el);
}

// 안전 묶음 위 한 줄: 경보 기준 여권 · 바꾸기(띠가 없는 장소에서도 바꿀 수 있게)
export function passportLine(box) {
  if (!box?.isConnected) return;
  const put = () => {
    box.querySelector('.adv-pass')?.remove();
    const pp = passport();
    box.insertAdjacentHTML('afterbegin', `<p class="adv-pass">${icon('identification-card')}<span>여행경보 기준: ${pp ? esc(cname(pp)) + ' 여권' : '여권 국가 고르지 않음'}</span><button type="button" class="linkish" data-pass>${pp ? '바꾸기' : '고르기'}</button></p>`);
    box.querySelector('.adv-pass [data-pass]').onclick = e => { e.preventDefault(); openPassport(); };
  };
  put();
  const on = () => { if (!box.isConnected) return removeEventListener('gonogo:passport', on); put(); };
  addEventListener('gonogo:passport', on);
}

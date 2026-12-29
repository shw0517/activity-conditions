import { polite } from '../engine/polite.js?v=20261229111813';
import { swipePhotos } from './drag.js?v=20261229111813';
import { oldOf } from '../oldmap.js?v=20261229111813';
// 장소 사진·볼거리(data/placemedia.json). 그 장소에서 실제로 찍힌 사진만(위치·제목으로 확인), 출처·저작권 표기를 붙인다.
// 아무 데나 찍은 지점에는 사진을 띄우지 않는다(그곳 사진이 아니므로).
const V = new URL(import.meta.url).searchParams.get('v') || '';
let P;
// 운영자가 승인한 이용자 사진(/api/photos)을 섞는다: 대표로 승인한 것은 맨 앞, 아니면 첫 사진 바로 뒤
const userPhotos = () => fetch('/api/photos').then(r => (r.ok ? r.json() : { photos: [] })).then(j => j.photos || []).catch(() => []);
export const loadMedia = () => (P ||= Promise.all([fetch(`data/placemedia.json?v=${V}`).then(r => (r.ok ? r.json() : {})).catch(() => ({})), userPhotos()]).then(([pm, up]) => {
  const by = {}; for (const x of up) (by[x.place] ||= []).push(x);
  for (const [pid, L] of Object.entries(by)) {
    const e = (pm[pid] ||= {}), old = e.photos || [];
    const conv = L.map(x => ({ url: `/api/img/${x.key}`, page: `/api/img/${x.key}`, author: x.credit || '방문자', license: 'GONOGO 이용자 사진', caption: x.caption || '', user: 1, lead: !!x.lead }));
    const leads = conv.filter(x => x.lead), rest = conv.filter(x => !x.lead);
    e.photos = leads.length ? [...leads, ...old, ...rest] : [...old.slice(0, 1), ...rest, ...old.slice(1)];
  }
  return pm;
}));
// 사진 보내기 권유: 사진이 없으면 빈 칸 대신 '첫 사진을 보내 주세요', 있으면 작게 '더 좋은 사진 있으세요?'(같이 채워 가는 지도)
export const askHtml = m => (m?.photos?.length
  ? `<button type="button" class="pm-ask-link" data-ask><i class="ph ph-camera-plus" aria-hidden="true"></i>더 좋은 사진 있으세요?</button>`
  : `<div class="pm-ask"><i class="ph ph-camera-plus" aria-hidden="true"></i><p><b>아직 이 포인트 사진이 없습니다.</b><span>다녀오셨다면 첫 사진을 보내 주십시오.</span></p><button type="button" class="pm-ask-btn" data-ask>사진 보내기</button></div>`);
export function wireAsk(root, pid) { root.querySelectorAll('[data-ask]').forEach(b => { b.onclick = e => { e.stopPropagation(); window.__sendPhoto?.(pid); }; }); }
/* 12-23 대표 '들어가는데 한참 걸림': 세계 장소(w…)는 placemedia.json(2.6MB, 예전 장소 771곳)에 하나도 없는데도 다 받을 때까지 기다렸음 → 따로 들고 있음 */
const WM = {}, isW = id => /^w[0-9a-f]{8}$/.test(id);
let UP = null; const upOf = async id => { UP ||= userPhotos(); const L = (await Promise.race([UP, new Promise(r => setTimeout(() => r([]), 700))])).filter(x => x.place === id); return L.map(x => ({ url: `/api/img/${x.key}`, page: `/api/img/${x.key}`, author: x.credit || '방문자', license: 'GONOGO 이용자 사진', caption: x.caption || '', user: 1, lead: !!x.lead })); };
export const addMedia = async (id, photos, extra = {}) => { if (isW(id)) { if (photos?.length || extra.card) WM[id] = { photos: photos || [], ...extra }; return; } const pm = await loadMedia(); if ((photos?.length || extra.card) && !pm[id]) pm[id] = { photos: photos || [], ...extra }; };   /* extra: 새 지도 장소의 꼬리표(tags)·한 줄(card)·알아 둘 것(highlights) — 예전 장소처럼 카드에 나오게(12-20) */   /* 새 자료(world) 장소 사진을 기존 카드에 넣기(12-20) */
/* 큰 사진의 실제 주소(vd.js heroHtml 과 미리 받기가 같이 씀. 폭이 다르면 두 번 받게 됨, 12-28) */
export const heroUrl = u => { if (innerWidth < 760) return String(u).replace(/([?&]width=)(?:500|960)\b/, '$11280').replace(/\/(?:500|960)px-/, '/1280px-'); /* 12-27 폰은 1280 이면 화면(3배)에 꼭 맞음. 1920 은 0.8MB */ const x = String(u).replace(/([?&]width=)(?:500|960|1280)\b/, '$11920').replace(/\/(?:500|960|1280)px-/, '/1920px-'); return x; };
/* 지금 바로 아는 세계 장소 사진(기다리지 않음). 날씨를 기다리는 화면이 먼저 씀 */
export const knownMedia = id => { if (isW(id) && !WM[id]) { try { const ph = JSON.parse(sessionStorage.getItem(`ac:wpm:${id}`) || 'null'); if (ph) WM[id] = Array.isArray(ph) ? { photos: ph } : ph; } catch { /* */ } } return WM[id] || null; };
export const mediaOf = async id => {
  if (!id || String(id).startsWith('pt:')) return null;
  if (isW(id)) {
    knownMedia(id);
    const up = await upOf(id); if (!up.length) return WM[id] || null;
    const m = WM[id] || { photos: [] }, old = m.photos || [], lead = up.filter(x => x.lead), rest = up.filter(x => !x.lead);
    return { ...m, photos: lead.length ? [...lead, ...old, ...rest] : [...old.slice(0, 1), ...rest, ...old.slice(1)] };
  }
  const pm = await loadMedia();
  if (!pm[id] && /^w[0-9a-f]{8}/.test(id)) { try { const ph = JSON.parse(sessionStorage.getItem(`ac:wpm:${id}`) || 'null'); if (ph) pm[id] = Array.isArray(ph) ? { photos: ph } : ph; } catch { /* */ } }   // 새 지도 장소 사진: 새로고침해도 자세히 보기에 나오게(12-20)
  return pm[id] || null;
};
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// 출처 표기: Unsplash는 "작가 / Unsplash"(작가·사진 링크), 나머지는 작가 · 라이선스
// 출처 줄: 기관 이름·라이선스는 번역되게 따로 조각으로, 사람 이름은 그대로(관광공사 사진가 이름이 한글이라 통째로는 번역이 안 됐다, 12-10)
const who = a => { const m = String(a || '').match(/^(ⓒ?\s*한국관광공사 포토코리아)\s*-\s*(.+)$/); return m ? `<span>한국관광공사 포토코리아</span> - <span data-noi18n>${esc(m[2])}</span>` : esc(a || ''); };
const credit = ph => (/unsplash/i.test(ph.license || '') ? `${who(ph.author)} / Unsplash` : /pixabay/i.test(ph.license || '') ? `${who(ph.author)} / Pixabay` : `${who(ph.author)}${ph.license ? ` · <span>${esc(ph.license)}</span>` : ''}`);

// 가로 사진 줄(구글 지도처럼). 누르면 크게.
const fpos = x => (x?.focus ? ` style="object-position:${esc(x.focus)}"` : '');
export function photoStrip(m, { big = false } = {}) {
  const ph = m?.photos || []; if (!ph.length) return '';
  return `<div class="pm-strip ${big ? 'big' : ''}" data-pm>${ph.map((x, i) => `<button class="pm-th" data-pi="${i}" aria-label="${esc(cap(x) || '사진')} 크게 보기"><img src="${esc(x.url)}" alt="${esc(cap(x))}" loading="lazy"${fpos(x)}></button>`).join('')}</div>`;
}
// 상세 머리: 큰 사진 + 사진 설명·출처, 그 아래 볼거리·시기(작은 글씨 나열)
export function heroHtml(m, { lock = false } = {}) {
  const ph = m?.photos || [];
  const hl = m?.highlights || [], se = m?.season;
  if (!ph.length && !hl.length && !se && !m?.card) return '';
  return `<section class="pm-hero">
    ${ph.length ? `<figure class="pm-main" data-pm><button class="pm-th" data-pi="0" aria-label="사진 크게 보기"><img src="${esc(ph[0].url)}" alt="${esc(cap(ph[0]))}"${fpos(ph[0])}></button>
      <figcaption><span>${esc(cap(ph[0]))}</span><a href="${esc(ph[0].page)}" target="_blank" rel="noopener">${credit(ph[0])}</a></figcaption>
      ${ph.length > 1 ? `<div class="pm-more">${ph.slice(1, 5).map((x, i) => `<button class="pm-th" data-pi="${i + 1}"><img src="${esc(x.url)}" alt="${esc(cap(x))}"></button>`).join('')}</div>` : ''}</figure>` : ''}
    <div class="ps-slot" data-story></div>
    ${highlights(m, lock)}
  </section>`;
}
// 기대 단어 알약(카드와 같은 tags). 상세 맨 위에 짧게.
export function tagsHtml(m) {
  const T = window.__tr || (x => x), t = (m?.tags || []).filter(x => (window.__lang || 'ko') === 'ko' || !/[가-힣]/.test(T(x)));   // 12-23 다른 언어: 번역 없는 꼬리표는 숨김
  return t.length ? `<p class="d-tags">${t.slice(0, 5).map(x => `<span>${esc(x)}</span>`).join('')}</p>` : '';
}
// 특징 문장을 '볼거리'와 '가기 전 확인'(운영·요금·예약·규정)으로 나눈다. 둘 다 접은 채로 시작(글이 화면을 덮지 않게).
const BEFORE = /예약|요금|가격|비용|CHF|USD|\$|달러|유로|원\b|운영|오픈|휴무|영업|입장|허가|금지|규정|제한|신청|면허|자격|체중|나이|연령|운행|폐쇄|과태료|최소|필수/;
let HLN = 0;
if (typeof document !== 'undefined') document.addEventListener('click', e => {   // 볼거리·시기·가기 전 확인 탭
  const b = e.target.closest?.('[data-hlt]'); if (!b) return;
  const box = b.closest('[data-hl]'), on = b.getAttribute('aria-selected') !== 'true';
  box.querySelectorAll('[data-hlt]').forEach(x => x.setAttribute('aria-selected', String(on && x === b)));
  box.querySelectorAll('.pm-hl-p').forEach((pnl, i) => { pnl.hidden = !(on && String(i) === b.dataset.hlt); });
});
export function highlights(m, lock = false) {
  const said = NM(m?.card), hl = (m?.highlights || []).filter(h => (!said || !said.includes(NM(h.t))) && ((window.__lang || 'ko') === 'ko' || !/[가-힣]/.test(window.__tr?.(h.t) || h.t))), se = m?.season;   // 12-27 뮤즈 9차: 외국어 화면에서 번역이 없는 문장은 숨김
  if (!hl.length && !se) return '';
  const see = hl.filter(h => !BEFORE.test(h.t)), pre = hl.filter(h => BEFORE.test(h.t));
  // 12-15 P2: 판정 안 하는 곳은 판정 띠와 겹치는 문장을 '금지 내용은 위 판정 띠 · (여기에만 있는 조각)'으로(자료의 band), 출처는 그대로
  const li = h => `<li>${lock && h.band ? `<span class="rb">금지 내용은 위 판정 띠</span> · <span>${esc(h.band)}</span>` : esc(h.t)}${h.src ? ` <a href="${esc(h.src)}" target="_blank" rel="noopener">출처</a>` : ''}</li>`;
  const lines = se ? se.t.split(/\s*·\s*/).filter(Boolean) : [];
  // 탭 방식(12-11 사용자): 버튼 줄은 고정, 누른 것 하나만 버튼 아래에 펼친다(다시 누르면 접힘). 예전 접기는 연 칸이 한 줄을 차지해 나머지가 밀려 들썩였다.
  const T = [];
  if (see.length) T.push(['볼거리', see.length, `<ul>${see.map(li).join('')}</ul>`]);
  if (lines.length) T.push(['시기', lines.length, `<ul class="pm-season">${lines.map(l => `<li>${esc(l)}</li>`).join('')}${se.src ? `<li class="src"><a href="${esc(se.src)}" target="_blank" rel="noopener">출처</a></li>` : ''}</ul>`]);
  if (pre.length) T.push(['가기 전 확인', pre.length, `<ul>${pre.map(li).join('')}</ul>`]);
  const uid = 'hl' + (++HLN);
  return `<div class="pm-hl" data-hl>
    <div class="pm-hl-tabs" role="tablist">${T.map(([t, n], i) => `<button type="button" role="tab" id="${uid}t${i}" aria-controls="${uid}p${i}" aria-selected="false" data-hlt="${i}">${t}<small>${n}</small></button>`).join('')}</div>
    ${T.map(([, , body], i) => `<div class="pm-hl-p" role="tabpanel" id="${uid}p${i}" aria-labelledby="${uid}t${i}" hidden>${body}</div>`).join('')}
  </div>`;
}

// 장소 이야기(12-11): data/story/<id>.json = {card, why, see, story, zone:{t,text,src}, region:{t,text,src}, src:[…]}.
// 사진 밑에 '무엇으로 유명한가 → 왜 여기인가'까지 펼치고, 나머지는 '더 읽기'. 글 사이에는 갤러리 사진을 작게(누르면 크게).
const ST = {}, LS9 = {};
const longOf = s => { const d = new Date(), t = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, o = { ...s, long: 1 }; for (const [a, by] of s.x || []) if (t >= by) for (const k of ['why', 'see', 'story', 'tip']) if (o[k]) o[k] = o[k].replace(a, '').replace(/ {2,}/g, ' ').trim(); return o; };   // 기한이 지난 문장은 뺌
export const storyOf = id => {
  if (/^w[0-9a-f]{8}/.test(id || '')) { let w = null; try { w = JSON.parse(sessionStorage.getItem(`ac:wst:${id}`) || 'null'); } catch { /* 없음 */ } let o = oldOf(id); if (o === 'jeju-munseom') o = 'munseom'; const k = (parseInt(id.slice(1, 3), 16) >> 2).toString(16).padStart(2, '0'); return (LS9[k] ||= fetch(`/data/nh/ls/${k}.json?v=${V}`).then(r => (r.ok ? r.json() : {})).catch(() => ({}))).then(L => (L[id] && ((window.__lang || 'ko') === 'ko' || L[id].tr?.[window.__lang]) ? longOf(L[id]) : o ? storyOf(o).then(s => s || w) : w)); }   /* 12-27 긴 소개(tools/story_long.py)가 있으면 그것 먼저 */
    /* 12-27 대표 '소개가 왜 짧아졌어': 합친 161곳은 옛 장소의 긴 소개를 씀 */   // 새 지도 장소 이야기(map.js worldToOld 가 넣어 둠)
  return id && !String(id).startsWith('pt:') ? (ST[id] ||= fetch(`data/story/${encodeURIComponent(id)}.json?v=${V}`).then(r => (r.ok ? r.json() : null)).catch(() => null)) : Promise.resolve(null);
};
const para = t => String(t || '').split(/\n+/).filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('');
/* 12-26 Fable: 사진 설명은 사람이 읽을 말만. 작업 메모·파일 이름·긴 외국어 원문은 화면에서만 빼고 자료에는 남겨 둔다(틀린 사진을 찾을 단서라서) */
const capSay = w => { w = String(w || ''); if (/관련 Commons|위키데이터|풍경 ?대체|활동 ?장면 ?(?:우선|아님)|Commons 검색/.test(w)) return ''; const ko = x => (x.match(/[가-힣]/g) || []).length;
  w = w.replace(/^\(?(?:장소|대표|일대|폭포|수중|활동|자연|도시|거리|건물|행사|야경|해변|호수|현장|공원|시장|사원|전경|풍경|바다)[ 가-힣·/]{0,8}\)?\s*(?::|—|–)\s*/, '').replace(/\s*-?\s*panoramio(?: *\(\d+\))?/i, '').trim();
  if (/[—–]/.test(w)) { const k = w.split(/\s*[—–]\s*/), h = k.filter(x => ko(x) > 2); if (h.length && h.length < k.length) w = h.join(' · '); }
  if (ko(w) < 3 || ko(w) * 3 < (w.match(/\p{L}/gu) || []).length) return ''; w = w.replace(/\s*\([^()가-힣]*$/, '').trim(); return w.length > 70 ? (w.split(/(?<=[.다])\s|; /)[0].length > 90 ? '' : w.split(/(?<=[.다])\s|; /)[0]) : w; };
export const cap = x => { const s = capSay(x?.caption); if ((window.__lang || 'ko') === 'ko') return polite(s); const t = window.__tr?.(s) || s; return /[가-힣]/.test(t) ? '' : t; };   // 외국어 화면에 한국어 사진 설명이 남지 않게
const fig = (ph, i, big = false) => (ph?.[i] ? `<figure class="ps-fig${big ? ' big' : ''}" data-pm><button class="pm-th" data-pi="${i}" aria-label="${esc(cap(ph[i]) || '사진')} 크게 보기"><img src="${esc(ph[i].url)}" alt="${esc(cap(ph[i]))}" loading="lazy"${fpos(ph[i])}></button>${cap(ph[i]) ? `<figcaption>${esc(cap(ph[i]))}</figcaption>` : ''}</figure>` : '');
/* 같은 말 두 번 안 하기(12-24 대표 '이거 소개글 한 줄이야? 이럴 거면 뭐하러 접누'): 앞에서 한 말과 같거나 거의 같은 문장은 뺌 */
const NM = t => String(t || '').replace(/[^0-9A-Za-z가-힣\u3040-\u30ff\u4e00-\u9fff\u00c0-\u024f]/g, ''), SEN = t => String(t || '').split(/\n+|(?<=[.!?。！？])\s*/).map(x => x.trim()).filter(Boolean);
const same = (a, seen) => { const n = NM(a); if (!n) return true; if (seen.some(x => x.includes(n))) return true; const w = [...new Set(String(a).split(/[\s.,·]+/).filter(x => x.length > 1))]; return w.length > 3 && seen.some(x => w.filter(q => x.includes(NM(q))).length / w.length >= .85); };
const fresh = (t, seen) => String(t || '').split(/\n+/).map(l => SEN(l).filter(x => { if (same(x, seen)) return false; seen.push(NM(x)); return true; }).join(' ')).filter(Boolean).join('\n');
export function storyHtml(st, m) {
  if (!st || !(st.why || st.see || st.story)) return '';
  // 다른 언어 화면: 장소 파일 안의 번역(tr.<lang>)을 쓴다(전체 번역 파일이 4MB로 커지지 않게 이야기는 장소별로). 번역이 없으면 칸을 숨긴다
  const L = window.__lang && window.__lang !== 'ko' ? window.__lang : null;
  if (L) { const t = st.tr?.[L]; if (!t || !(t.why || t.see)) return '';
    st = { ...st, card: t.card || null, why: t.why || null, see: t.see || null, story: t.story || null, tip: t.tip || null,
      zone: st.zone && t.zone ? { ...st.zone, t: t.zone_t || st.zone.t, text: t.zone } : null, region: st.region && t.region ? { ...st.region, t: t.region_t || st.region.t, text: t.region } : null }; }
  const seen = m?.card ? [NM(m.card), L ? NM(window.__tr?.(m.card) || '') : ''].filter(Boolean) : [];   // 바로 위 소개 문단에 이미 있는 말은 뺌(12-25 피클: PC에서 같은 문장이 두 번 나오던 것)
  st = { ...st, card: fresh(st.card, seen), why: fresh(st.why, seen), see: fresh(st.see, seen), story: fresh(st.story, seen) };
  const ph = m?.photos || [];
  const bigI = ph.length > 3 ? 3 : ph.length === 3 ? null : null;   // 4장 이상이면 4번째를 크게(그 지역 사진, 12-11 사용자)
  const srcs = [...new Set([...(st.src || []), ...(st.zone?.src || []), ...(st.region?.src || [])])].slice(0, 8);
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return '출처'; } };
  const more = [
    st.see ? `${fig(ph, 1)}<h3>무엇을 보나</h3>${para(st.see)}` : '',
    st.story ? `<h3>이야기</h3>${para(st.story)}${fig(ph, 2)}` : '',
    bigI != null ? fig(ph, bigI, true) : '',
    st.tip ? `<h3>가기 전에</h3>${para(st.tip)}` : '',
    st.zone?.text ? `<h3>이 구역 · <span>${esc(st.zone.t || '')}</span></h3>${para(st.zone.text)}` : '',
    st.region?.text ? `<h3>이 지역 · <span>${esc(st.region.t || '')}</span></h3>${para(st.region.text)}` : '',
    srcs.length ? `<p class="ps-src">출처 ${srcs.map(u => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(host(u))}</a>`).join('')}</p>` : '',
  ].join('');
  const len = [st.see, st.story, st.zone?.text, st.region?.text].join('').length, src9 = srcs.length ? `<p class="ps-src">출처 ${srcs.map(u => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(host(u))}</a>`).join('')}</p>` : '';
  /* 남은 글이 짧으면 접지 않고 이어서 보여 줌 */
  const short = len < 280 && !st.zone?.text && !st.region?.text, tail = [st.why, st.see, st.story].filter(Boolean);
  const html = short ? `<section class="ps" id="story">${st.card ? `<p class="ps-lead">${esc(st.card)}</p>` : ''}${tail.map(para).join('')}${src9}</section>` : `<section class="ps" id="story">
    ${st.card ? `<p class="ps-lead">${esc(st.card)}</p>` : ''}
    ${st.why ? `<h3>왜 여기인가</h3>${para(st.why)}` : ''}
    ${more ? `<details class="ps-more"><summary><span>더 읽기</span><i class="ph ph-caret-down" aria-hidden="true"></i></summary>${more}</details>` : ''}
  </section>`;
  return L ? html.replace(/<p>/g, '<p data-noi18n>').replace('<p class="ps-lead">', '<p class="ps-lead" data-noi18n>').replace(/<h3>(이 구역|이 지역) · <span>/g, '<h3>$1 · <span data-noi18n>') : html;   // 번역된 본문은 화면 번역층이 다시 건드리지 않게(제목은 번역)
}
export async function wireStory(root, id, m) {
  const slot = root.querySelector('[data-story]'); if (!slot) return null;
  const st = await storyOf(id); if (!st || !slot.isConnected) return null;
  slot.innerHTML = storyHtml(st, st.long ? { ...m, card: '' } : m);
  if (st.long && slot.firstElementChild) slot.parentElement?.querySelector(':scope > .d-intro')?.remove();   /* 긴 소개가 있으면 위의 한 줄 소개는 겹치므로 뺌 */
  const ph = m?.photos || [];
  slot.querySelectorAll('[data-pi]').forEach(b => b.onclick = e => { e.stopPropagation(); openPhotos(ph, +b.dataset.pi); });
  return slot;
}
// 사진 누르면 크게(좌우 넘기기·ESC 닫기)
export function wirePhotos(root, m) {
  const ph = m?.photos || []; if (!ph.length) return;
  root.querySelectorAll('[data-pm] [data-pi]').forEach(b => b.onclick = e => { e.stopPropagation(); openPhotos(ph, +b.dataset.pi); });
}
export function openPhotos(ph, i = 0) {
  const n = ph.length, ov = document.createElement('div'); ov.className = 'pm-box'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', '사진');
  ov.innerHTML = `<div class="pm-rail">${ph.map(x => `<figure><img alt="${esc(cap(x))}" draggable="false"></figure>`).join('')}</div><button class="pm-x" aria-label="닫기"><i class="ph ph-x"></i></button><div class="pm-cap"></div>
    ${n > 1 ? '<button class="pm-nav prev" aria-label="이전"><i class="ph ph-caret-left"></i></button><button class="pm-nav next" aria-label="다음"><i class="ph ph-caret-right"></i></button>' : ''}`;
  const strip = ov.querySelector('.pm-rail'), im = [...strip.querySelectorAll('img')];
  const small = j => { const q = document.querySelector(`[data-pm] [data-pi="${j}"] img`); return q?.complete && q.naturalWidth ? q.currentSrc || q.src : /\/\d+px-/.test(ph[j].url) ? ph[j].url.replace(/\/\d+px-/, '/330px-') : ''; };
  const set = k => { i = k; const x = ph[i]; [i, i + 1, i - 1].forEach(j => { const e = im[j]; if (!e || e.src) return; const s = small(j); if (!s) { e.src = ph[j].url; return; } e.src = s; const b = new Image(); b.onload = () => { e.src = b.src; }; b.src = ph[j].url; });   // 이미 받은 작은 사진을 먼저 깔고, 선명한 것이 오면 바꿔 끼움
    ov.querySelector('.pm-cap').innerHTML = `<b>${esc(cap(x).replace(/( 장면)?\s*:?\s*[^:\s][^:]*\.(jpe?g|png|webp|tiff?|gif)$/i, ''))}</b>${x.authorUrl ? `<a href="${esc(x.authorUrl)}" target="_blank" rel="noopener">${esc(x.author || '')}</a>` : ''}<a href="${esc(x.page)}" target="_blank" rel="noopener">${credit(x)} · 원본</a>${n > 1 ? `<span>${i + 1} / ${n}</span>` : ''}`;
    ov.querySelector('.prev')?.toggleAttribute('hidden', i === 0); ov.querySelector('.next')?.toggleAttribute('hidden', i === n - 1); };
  let at = () => {}; const go = d => { const k = i + d; if (k < 0 || k >= n) return; set(k); at(0, 1); };
  const key = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
  ov.addEventListener('click', e => { if (e.target.closest('.pm-x')) close(); else if (e.target.closest('.prev')) go(-1); else if (e.target.closest('.next')) go(1); else if (!e.target.closest('img, a, .pm-cap')) close(); });
  function close() { removeEventListener('keydown', key); ov.classList.add('out'); setTimeout(() => ov.remove(), 200); }
  addEventListener('keydown', key); document.body.appendChild(ov); set(i); at = swipePhotos(ov, strip, n, () => i, set, close);
}

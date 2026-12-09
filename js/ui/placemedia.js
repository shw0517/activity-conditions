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
  : `<div class="pm-ask"><i class="ph ph-camera-plus" aria-hidden="true"></i><p><b>아직 이 포인트 사진이 없습니다.</b><span>다녀오셨다면 첫 사진을 보내 주세요.</span></p><button type="button" class="pm-ask-btn" data-ask>사진 보내기</button></div>`);
export function wireAsk(root, pid) { root.querySelectorAll('[data-ask]').forEach(b => { b.onclick = e => { e.stopPropagation(); window.__sendPhoto?.(pid); }; }); }
export const mediaOf = async id => (id && !String(id).startsWith('pt:') ? (await loadMedia())[id] || null : null);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// 출처 표기: Unsplash는 "작가 / Unsplash"(작가·사진 링크), 나머지는 작가 · 라이선스
// 출처 줄: 기관 이름·라이선스는 번역되게 따로 조각으로, 사람 이름은 그대로(관광공사 사진가 이름이 한글이라 통째로는 번역이 안 됐다, 12-10)
const who = a => { const m = String(a || '').match(/^(ⓒ?\s*한국관광공사 포토코리아)\s*-\s*(.+)$/); return m ? `<span>한국관광공사 포토코리아</span> - <span data-noi18n>${esc(m[2])}</span>` : esc(a || ''); };
const credit = ph => (/unsplash/i.test(ph.license || '') ? `${who(ph.author)} / Unsplash` : /pixabay/i.test(ph.license || '') ? `${who(ph.author)} / Pixabay` : `${who(ph.author)}${ph.license ? ` · <span>${esc(ph.license)}</span>` : ''}`);

// 가로 사진 줄(구글 지도처럼). 누르면 크게.
const fpos = x => (x?.focus ? ` style="object-position:${esc(x.focus)}"` : '');
export function photoStrip(m, { big = false } = {}) {
  const ph = m?.photos || []; if (!ph.length) return '';
  return `<div class="pm-strip ${big ? 'big' : ''}" data-pm>${ph.map((x, i) => `<button class="pm-th" data-pi="${i}" aria-label="${esc(x.caption || '사진')} 크게 보기"><img src="${esc(x.url)}" alt="${esc(x.caption || '')}" loading="lazy"${fpos(x)}></button>`).join('')}</div>`;
}
// 상세 머리: 큰 사진 + 사진 설명·출처, 그 아래 볼거리·시기(작은 글씨 나열)
export function heroHtml(m) {
  const ph = m?.photos || [];
  const hl = m?.highlights || [], se = m?.season;
  if (!ph.length && !hl.length && !se) return '';
  return `<section class="pm-hero">
    ${ph.length ? `<figure class="pm-main" data-pm><button class="pm-th" data-pi="0" aria-label="사진 크게 보기"><img src="${esc(ph[0].url)}" alt="${esc(ph[0].caption || '')}"${fpos(ph[0])}></button>
      <figcaption><span>${esc(ph[0].caption || '')}</span><a href="${esc(ph[0].page)}" target="_blank" rel="noopener">${credit(ph[0])}</a></figcaption>
      ${ph.length > 1 ? `<div class="pm-more">${ph.slice(1, 5).map((x, i) => `<button class="pm-th" data-pi="${i + 1}"><img src="${esc(x.url)}" alt="${esc(x.caption || '')}"></button>`).join('')}</div>` : ''}</figure>` : ''}
    ${highlights(m)}
  </section>`;
}
// 기대 단어 알약(카드와 같은 tags). 상세 맨 위에 짧게.
export function tagsHtml(m) {
  const t = m?.tags || [];
  return t.length ? `<p class="d-tags">${t.slice(0, 5).map(x => `<span>${esc(x)}</span>`).join('')}</p>` : '';
}
// 특징 문장을 '볼거리'와 '가기 전 확인'(운영·요금·예약·규정)으로 나눈다. 둘 다 접은 채로 시작(글이 화면을 덮지 않게).
const BEFORE = /예약|요금|가격|비용|CHF|USD|\$|달러|유로|원\b|운영|오픈|휴무|영업|입장|허가|금지|규정|제한|신청|면허|자격|체중|나이|연령|운행|폐쇄|과태료|최소|필수/;
export function highlights(m) {
  const hl = m?.highlights || [], se = m?.season;
  if (!hl.length && !se) return '';
  const see = hl.filter(h => !BEFORE.test(h.t)), pre = hl.filter(h => BEFORE.test(h.t));
  const li = h => `<li>${esc(h.t)}${h.src ? ` <a href="${esc(h.src)}" target="_blank" rel="noopener">출처</a>` : ''}</li>`;
  const lines = se ? se.t.split(/\s*·\s*/).filter(Boolean) : [];
  const sec = (title, n, body) => `<details class="pm-sec"><summary>${title}<small>${n}</small><i class="ph ph-caret-down"></i></summary>${body}</details>`;
  return `<div class="pm-hl">
    ${see.length ? sec('볼거리', see.length, `<ul>${see.map(li).join('')}</ul>`) : ''}
    ${lines.length ? sec('시기', lines.length, `<ul class="pm-season">${lines.map(l => `<li>${esc(l)}</li>`).join('')}${se.src ? `<li class="src"><a href="${esc(se.src)}" target="_blank" rel="noopener">출처</a></li>` : ''}</ul>`) : ''}
    ${pre.length ? sec('가기 전 확인', pre.length, `<ul>${pre.map(li).join('')}</ul>`) : ''}
  </div>`;
}
// 사진 누르면 크게(좌우 넘기기·ESC 닫기)
export function wirePhotos(root, m) {
  const ph = m?.photos || []; if (!ph.length) return;
  root.querySelectorAll('[data-pm] [data-pi]').forEach(b => b.onclick = e => { e.stopPropagation(); openPhotos(ph, +b.dataset.pi); });
}
export function openPhotos(ph, i = 0) {
  const ov = document.createElement('div'); ov.className = 'pm-box'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '사진');
  const draw = () => { const x = ph[i]; ov.innerHTML = `<button class="pm-x" aria-label="닫기"><i class="ph ph-x"></i></button>
    <figure><img src="${esc(x.url)}" alt="${esc(x.caption || '')}"><figcaption><b>${esc(x.caption || '')}</b>${x.authorUrl ? `<a href="${esc(x.authorUrl)}" target="_blank" rel="noopener">${esc(x.author || '')}</a>` : ''}<a href="${esc(x.page)}" target="_blank" rel="noopener">${credit(x)} · 원본</a><span>${i + 1} / ${ph.length}</span></figcaption></figure>
    ${ph.length > 1 ? '<button class="pm-nav prev" aria-label="이전"><i class="ph ph-caret-left"></i></button><button class="pm-nav next" aria-label="다음"><i class="ph ph-caret-right"></i></button>' : ''}`;
    ov.querySelector('.pm-x').onclick = close; ov.querySelector('.prev')?.addEventListener('click', e => { e.stopPropagation(); i = (i - 1 + ph.length) % ph.length; draw(); }); ov.querySelector('.next')?.addEventListener('click', e => { e.stopPropagation(); i = (i + 1) % ph.length; draw(); }); };
  const key = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight' && ph.length > 1) { i = (i + 1) % ph.length; draw(); } if (e.key === 'ArrowLeft' && ph.length > 1) { i = (i - 1 + ph.length) % ph.length; draw(); } };
  let sx = null; ov.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  ov.addEventListener('touchend', e => { if (sx == null || ph.length < 2) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) { i = (i + (dx < 0 ? 1 : -1) + ph.length) % ph.length; draw(); } sx = null; });
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  function close() { removeEventListener('keydown', key); ov.classList.add('out'); setTimeout(() => ov.remove(), 200); }
  addEventListener('keydown', key); draw(); document.body.appendChild(ov);
}

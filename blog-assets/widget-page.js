/* 업체용 위젯 견본 페이지(/widget/, 12-16): 종목·장소·크기·화면 모드 고르기 → /w/verdict 미리보기 → 붙이기 코드 복사 */
const D = document.body, lang = D.dataset.lang === 'en' ? 'en' : 'ko';
const W = {
  ko: { none: '맞는 장소가 없습니다.', copied: '붙이기 코드를 복사했습니다.', loading: '장소 목록을 불러오는 중입니다.', title: 'GONOGO 이번 주 판정' },
  en: { none: 'No matching places.', copied: 'Embed code copied.', loading: 'Loading places.', title: 'GONOGO this week’s verdict' },
}[lang];
const BASE = lang === 'en' ? 'https://getgonogo.com' : 'https://gonogo.kr';
const st = { act: 'astrophoto', place: 'tekapo', name: '', size: 'sm', theme: 'dark' };
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let spots = [], dict = {};
const nameOf = s => (lang === 'en' ? dict[s.name] || (s.aliases || []).find(a => /^[\x20-\x7e]+$/.test(a)) || s.name : s.name);
const regOf = s => [s.area, s.region].filter(Boolean).map(x => (lang === 'en' ? dict[x] || x : x)).join(lang === 'en' ? ', ' : ' · ');
const toast = m => { const z = document.querySelector('.toast-zone'); if (!z) return; const t = document.createElement('div'); t.className = 'b-toast'; t.textContent = m; z.appendChild(t); setTimeout(() => t.remove(), 2400); };
const src = (abs) => `${abs ? BASE : ''}/w/verdict?place=${encodeURIComponent(st.place)}&act=${st.act}${lang === 'en' ? '&lang=en' : ''}${st.size === 'wide' ? '&size=wide' : ''}&theme=${st.theme}`;
let H = 380;
function code() {
  const w = st.size === 'wide' ? 600 : 320;
  $('#wg-code').value = `<iframe src="${src(true)}" width="${w}" height="${H}" style="border:0;max-width:100%" loading="lazy" title="${W.title}"></iframe>`;
}
function preview() {
  const box = $('.wg-prev'), f = box.querySelector('iframe');
  box.classList.toggle('wide', st.size === 'wide'); box.classList.toggle('light', st.theme === 'light'); box.classList.toggle('dark', st.theme === 'dark');
  f.onload = () => { const fit = () => { try { const h = Math.ceil(f.contentDocument.body.getBoundingClientRect().height) + 16; if (h > 100) { H = h + 4; f.style.height = `${H}px`; code(); } } catch { /* */ } }; fit(); setTimeout(fit, 1500); setTimeout(fit, 5000); };
  f.style.colorScheme = st.theme;
  f.src = src(false);
  $('#wg-pick').innerHTML = `<b>${esc(st.name || st.place)}</b>`;
  code();
}
function list() {
  const q = $('#wg-q').value.trim().toLowerCase(), ul = $('#wg-res');
  if (!spots.length) { ul.innerHTML = `<li><button type="button" disabled>${W.loading}</button></li>`; return; }
  const L = spots.filter(s => (s.acts || []).includes(st.act) && (!q || [s.id, s.name, nameOf(s), ...(s.aliases || [])].join(' ').toLowerCase().includes(q))).slice(0, 40);
  ul.innerHTML = L.length ? L.map(s => `<li><button type="button" data-id="${esc(s.id)}" class="${s.id === st.place ? 'on' : ''}">${esc(nameOf(s))}<small>${esc(regOf(s))}</small></button></li>`).join('') : `<li><button type="button" disabled>${W.none}</button></li>`;
}
function seg(sel, key, after) {
  document.querySelectorAll(`${sel} [data-v]`).forEach(b => b.addEventListener('click', () => {
    st[key] = b.dataset.v; document.querySelectorAll(`${sel} [data-v]`).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
    after?.();
  }));
}
seg('#wg-act', 'act', () => { const s = spots.find(x => x.id === st.place); if (!s || !(s.acts || []).includes(st.act)) { const f = spots.find(x => (x.acts || []).includes(st.act)); if (f) { st.place = f.id; st.name = nameOf(f); } } list(); preview(); });
seg('#wg-size', 'size', preview);
seg('#wg-theme', 'theme', preview);
$('#wg-q').addEventListener('input', list);
$('#wg-res').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (!b) return; const s = spots.find(x => x.id === b.dataset.id); st.place = s.id; st.name = nameOf(s); list(); preview(); });
$('#wg-copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('#wg-code').value); toast(W.copied); } catch { $('#wg-code').select(); } });
preview(); list();
(async () => {
  const v = await fetch('/version.json').then(r => r.json()).then(j => j.v).catch(() => '');
  const [s, d] = await Promise.all([fetch(`/data/spots.json?v=${v}`).then(r => r.json()).catch(() => []), lang === 'en' ? fetch(`/data/i18n/en.json?v=${v}`).then(r => r.json()).then(j => j.x || {}).catch(() => ({})) : {}]);
  spots = s.filter(x => !x.hidden); dict = d;
  const cur = spots.find(x => x.id === st.place); if (cur) st.name = nameOf(cur);
  list(); $('#wg-pick').innerHTML = `<b>${esc(st.name)}</b>`;
})();

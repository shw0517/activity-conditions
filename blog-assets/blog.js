/* 블로그 화면 움직임(12-16): 화면 모드 · 보기 전환 기억 · 설정/로그인 탭 이름 · 좋아요 · 공유 · 새 글 알림 · 실시간 판정 카드.
   그림(HTML)은 서버(functions/_blog_view.js)가 다 그려 둔다. 여기서는 그 위에 움직임만 붙인다. */
const D = document.documentElement, B = document.body;
const lang = B.dataset.lang === 'en' ? 'en' : 'ko';
const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* */ } } };
const W = {
  ko: { copied: '링크를 복사했습니다.', light: '라이트', dark: '다크', auto: '자동', login: '로그인', settings: '설정', sub: '새 글 알림', subOn: '새 글 알림 받는 중', subDone: '블로그 새 글 알림을 켰습니다.', subOff: '블로그 새 글 알림을 껐습니다.', needLogin: '로그인한 뒤 알림을 받을 수 있습니다.', like: '좋아요', fail: '처리하지 못했습니다. 잠시 뒤 다시 시도해 주십시오.' },
  en: { copied: 'Link copied.', light: 'Light', dark: 'Dark', auto: 'Auto', login: 'Log in', settings: 'Settings', sub: 'New post alerts', subOn: 'Alerts on', subDone: 'New post alerts are on.', subOff: 'New post alerts are off.', needLogin: 'Log in to get alerts.', like: 'Like', fail: 'Something went wrong. Please try again.' },
}[lang];
function toast(msg) {
  const z = document.querySelector('.toast-zone'); if (!z) return;
  const t = document.createElement('div'); t.className = 'b-toast'; t.textContent = msg; z.appendChild(t);
  setTimeout(() => t.remove(), 2400);
}

/* 화면 모드: 자동 → 라이트 → 다크(사이트와 같은 저장 키 ac:theme) */
const resolve = t => (t === 'light' || t === 'dark' ? t : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
document.querySelectorAll('[data-theme-btn]').forEach(b => b.addEventListener('click', () => {
  const order = ['auto', 'light', 'dark'], cur = ls.get('ac:theme') || 'auto', next = order[(order.indexOf(cur) + 1) % 3];
  ls.set('ac:theme', next); D.setAttribute('data-theme', resolve(next)); toast(W[next]);
}));
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { if ((ls.get('ac:theme') || 'auto') === 'auto') D.setAttribute('data-theme', resolve('auto')); });

/* 설정 탭: 로그인 기능이 켜진 사이트에서 로그인 안 한 사람한테는 '로그인'(앱과 같은 저장 값 ac:authState) */
if (ls.get('ac:authState') === 'out') document.querySelectorAll('[data-tab-settings]').forEach(a => { a.innerHTML = `<i class="ph ph-sign-in" aria-hidden="true"></i><span>${W.login}</span>`; });

/* 가이드북 │ 목록: 고른 보기를 기억(다음에 /blog/ 로 오면 그 보기로) */
document.querySelectorAll('.a4-sw [data-v]').forEach(a => a.addEventListener('click', () => { try { localStorage.setItem('gb:view', a.dataset.v); } catch { /* */ } }));

/* 좋아요: 기존 /api/want(기기마다 한 번, 다시 누르면 취소), 자리 이름 blog:<slug> */
const devId = () => { try { let d = localStorage.getItem('ac:dev'); if (!d) { d = crypto.randomUUID(); localStorage.setItem('ac:dev', d); } return d; } catch { return ''; } };
document.querySelectorAll('[data-like]').forEach(async btn => {
  const id = btn.dataset.like;
  const paint = j => { btn.hidden = false; btn.classList.toggle('on', !!j.mine); btn.setAttribute('aria-pressed', !!j.mine); btn.querySelector('b').textContent = j.n ? j.n : W.like; };
  let cur = await fetch(`/api/want?place=${encodeURIComponent(id)}&dev=${encodeURIComponent(devId())}`).then(r => (r.ok ? r.json() : null)).catch(() => null);
  if (!cur) return;
  paint(cur);
  btn.addEventListener('click', async () => {
    const was = cur; cur = { n: Math.max(0, (was.n || 0) + (was.mine ? -1 : 1)), mine: !was.mine }; paint(cur);
    const r = await fetch('/api/want', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ place: id, dev: devId() }) }).catch(() => null);
    if (r?.ok) { cur = await r.json(); paint(cur); } else { cur = was; paint(was); }
  });
});

/* 공유: 폰은 기기 공유 창, 안 되면 주소 복사(바깥 공유 도구 없음) */
document.querySelectorAll('[data-share]').forEach(b => b.addEventListener('click', async () => {
  const url = location.origin + location.pathname, title = b.dataset.title || document.title;
  try { if (navigator.share) { await navigator.share({ title, url }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); toast(W.copied); } catch { prompt('URL', url); }
}));

/* 블로그 새 글 알림(주제 all): 로그인 기능이 켜진 사이트에서만 단추를 보인다 */
const subs = [...document.querySelectorAll('[data-blog-sub]')];
if (subs.length) (async () => {
  const st = await fetch('/api/blog/sub', { credentials: 'same-origin' }).then(r => (r.ok ? r.json() : null)).catch(() => null);
  if (!st || !st.enabled) return;
  let on = st.topics.includes('all');
  const paint = () => subs.forEach(b => { b.hidden = false; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.querySelector('span').textContent = on ? W.subOn : W.sub; b.querySelector('i').className = `ph ph-${on ? 'bell-ringing' : 'bell'}`; });
  paint();
  subs.forEach(b => b.addEventListener('click', async () => {
    if (!st.login) { toast(W.needLogin); setTimeout(() => { location.href = `${lang === 'en' ? '/en/' : '/'}#/settings`; }, 900); return; }
    try {
      if (!on) {
        const v = await fetch('/version.json').then(r => r.json()).then(j => j.v).catch(() => '');
        const acc = await import(`/js/ui/account.js${v ? `?v=${v}` : ''}`);
        if ((await acc.pushState()) !== 'on') { const r = await acc.enablePush(); if (!r.ok) { toast(r.why || W.fail); return; } }
      }
      const r = await fetch('/api/blog/sub', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ topic: 'all', on: !on }) });
      if (!r.ok) throw new Error();
      on = (await r.json()).topics.includes('all'); paint(); toast(on ? W.subDone : W.subOff);
    } catch { toast(W.fail); }
  }));
})();

/* 이번 주 판정 카드: 보이기 시작하면 실시간 값으로 바꿈 */
const cards = [...document.querySelectorAll('[data-live-place]')];
if (cards.length) {
  const go = c => import(`./live.js?v=${import.meta.url.split('?v=')[1] || ''}`).then(m => m.fill(c)).catch(() => {});
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); go(e.target); } }), { rootMargin: '400px' }); cards.forEach(c => io.observe(c)); }
  else cards.forEach(go);
}

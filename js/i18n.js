// 다국어: 화면에 뜨는 한국어를 그 자리에서 번역본으로 바꿔 끼운다(코드 속 한국어는 그대로 둔다).
// 언어: 주소 첫 칸(/en/ /ja/ /zh/ /es/) → 없으면 ?lang= (로컬 시험용) → 없으면 한국어(아무것도 안 함).
// 번역본: data/i18n/<lang>.json = { x: {한국어: 번역}, p: [[한국어 틀(자리표시 {0}…), 번역 틀], …] } (tools/i18n_build.py 가 만든다)
// 못 찾은 글은 window.__i18nMissing 에 모인다(번역 빠진 곳 찾기용).
(() => {
  const LANGS = ['en', 'ja', 'zh', 'es'];
  const fromPath = (location.pathname.match(/^\/(en|ja|zh|es)(?:\/|$)/) || [])[1];
  const fromQuery = new URLSearchParams(location.search).get('lang');
  let saved = null; try { saved = localStorage.getItem('ac:lang'); } catch { /* */ }
  // getgonogo.com(해외용 주소)으로 처음 온 사람은 영어로
  if (!fromPath && !fromQuery && !saved && /getgonogo\.com$/.test(location.hostname)) { location.replace('/en/' + location.hash); return; }
  const L = LANGS.includes(fromPath) ? fromPath : LANGS.includes(fromQuery) ? fromQuery : 'ko';
  window.__lang = L;
  window.__tr = s => s;
  window.__langHref = code => {   // 같은 화면을 다른 언어 주소로
    if (/^(localhost|127\.)/.test(location.hostname) || location.hostname.endsWith('.localhost')) { const u = new URL(location.href); code === 'ko' ? u.searchParams.delete('lang') : u.searchParams.set('lang', code); return u.toString(); }
    return (code === 'ko' ? '/' : `/${code}/`) + location.search.replace(/([?&])lang=[^&]*&?/, '$1').replace(/[?&]$/, '') + location.hash;   // ?nostat=1 등은 그대로(12-13)
  };
  if (L === 'ko') return;
  const root = document.documentElement;
  root.lang = L === 'zh' ? 'zh-Hans' : L;
  root.classList.add('i18n-wait');
  const HANG = /[가-힣]/, X = Object.create(null), P = [], cache = new Map(), missing = new Set();
  window.__i18nMissing = missing;
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const compile = ([ko, t]) => {
    const parts = ko.split(/\{(\d+)\}/), order = []; let re = '^';
    parts.forEach((s, k) => { if (k % 2) { re += '([\\s\\S]*?)'; order.push(+s); } else re += esc(s); });   // 빈 값도 허용({0}{1} 처럼 붙은 자리)
    return { re: new RegExp(re + '$'), order, t };
  };
  const WD = '일월화수목금토';
  // 요일은 번역 사전(X)에 두지 않는다: 사전에서 '월'이 '달(Month/mes)'로, '일'이 'Day'로 섞여 있었음
  const WDX = { en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], ja: ['日', '月', '火', '水', '木', '金', '土'], zh: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'], es: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'] }[L];
  const wd = w => (WDX && WD.includes(w)) ? WDX[WD.indexOf(w)] : (X[w] ?? w);
  // 숫자 1 뒤 복수형 고치기(12-13 평가 "1 places"): 번역 틀이 복수형 하나라서
  const ONE = { en: [[/(^|[^\d.,])1 (place|spot|day|post|review|like|alert|area)s\b/g, '$11 $2']], es: [[/(^|[^\d.,])1 lugares\b/g, '$11 lugar'], [/(^|[^\d.,])1 días\b/g, '$11 día']] }[L] || [];
  const one = t => ONE.reduce((a, [re, rep]) => a.replace(re, rep), t);
  function tr(s, top = true) {
    if (s == null || !HANG.test(s)) return s;
    if (top && cache.has(s)) return cache.get(s);
    const lead = s.match(/^\s*/)[0], tail = s.match(/\s*$/)[0], k = s.trim().replace(/\s+/g, ' ');
    let out = (k.length === 1 && WD.includes(k)) ? wd(k) : X[k];   // 요일 한 글자(날짜 탭)
    if (out == null) {   // 앞뒤 기호(· , : ( ) 등)를 떼고 다시
      const m = k.match(/^([\s·,:;/()\-–~]*)([\s\S]*?)([\s·,:;/()\-–~.]*)$/);
      if (m && (m[1] || m[3]) && m[2] && X[m[2]] != null) out = m[1] + X[m[2]] + m[3];
    }
    if (out == null && /\((?:[일월화수목금토])\)/.test(k)) {   // 날짜 옆 요일 12/8(화)
      const t = k.replace(/\(([일월화수목금토])\)/g, (_, w) => `(${wd(w)})`);
      out = HANG.test(t) ? tr(t, false) : t;
      if (HANG.test(out)) out = null;
    }
    if (out == null) for (const p of P) {
      const m = k.match(p.re); if (!m) continue;
      let t = p.t; p.order.forEach((n, i) => { t = t.split(`{${n}}`).join(tr(m[i + 1], false)); });
      if (HANG.test(t)) continue;   // 끼운 값이 번역 안 되면 반쪽 번역이 되므로 버린다
      out = t; break;
    }
    if (out == null && /\d/.test(k)) {   // 숫자만 다른 글(돌풍 10.2m/s): 숫자 자리 틀로
      const nums = []; const key = k.replace(/-?\d+(?:[.,:]\d+)*/g, d => `{${nums.push(d) - 1}}`);
      const t = X[key]; if (t != null) out = t.replace(/\{(\d+)\}/g, (_, i) => nums[+i] ?? '');
    }
    if (out == null && /[.!?] \S/.test(k)) {   // 여러 문장을 이어 붙인 설명: 문장마다
      const parts = k.split(/(?<=[.!?])\s+(?=\S)/).map(x => tr(x, false));
      if (parts.length > 1 && parts.every(x => !HANG.test(x))) out = parts.join(' ');
    }
    if (out == null) {   // 'Asahidake 2 타임랩스 보기'처럼 외국어 이름 + 한국어 꼬리(또는 반대)
      const m = k.match(/^(.*[^\s가-힣·,()])\s+([가-힣][\s\S]*)$/) || k.match(/^([가-힣][\s\S]*?)\s+([^\s가-힣][^가-힣]*)$/);
      if (m) { const a2 = tr(m[1], false), b2 = tr(m[2], false); if (!HANG.test(a2 + b2)) out = `${a2} ${b2}`; }
    }
    if (out == null && / · |, /.test(k)) {   // '구름 99% · 보통' 처럼 이어 붙인 글은 조각마다
      const sep = k.includes(' · ') ? ' · ' : ', ', parts = k.split(sep).map(x => tr(x, false));
      if (parts.every(x => !HANG.test(x))) out = parts.join(sep);
    }
    if (out == null) { if (top) missing.add(k.replace(/-?\d+(?:[.,:]\d+)*/g, d => `\u0001${d}\u0002`)); out = k; }
    if (out !== k) out = one(out);
    const r = lead + out + tail; if (top) cache.set(s, r); return r;
  }
  window.__tr = tr;
  const ATTRS = ['title', 'aria-label', 'placeholder', 'alt'];
  const skip = n => { const e = n.nodeType === 3 ? n.parentElement : n; return !e || !!e.closest('script,style,noscript,textarea,[data-noi18n]'); };
  const doText = n => { const v = n.nodeValue; if (v && HANG.test(v) && !skip(n)) { const t = tr(v); if (t !== v) n.nodeValue = t; } };
  const skipA = el => !!el.closest('script,style,noscript,[data-noi18n]');   // 글쓰기 칸(textarea)의 안내문(placeholder)은 번역(본문만 건너뜀)
  const doAttrs = el => { for (const a of ATTRS) { const v = el.getAttribute(a); if (v && HANG.test(v) && !skipA(el)) { const t = tr(v); if (t !== v) el.setAttribute(a, t); } } };
  function walk(node) {
    if (node.nodeType === 3) return doText(node);
    if (node.nodeType !== 1) return;
    const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) doText(n);
    doAttrs(node); node.querySelectorAll('[title],[aria-label],[placeholder],[alt]').forEach(doAttrs);
  }
  let ready = false;
  new MutationObserver(ms => {
    if (!ready) return;
    for (const m of ms) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') doAttrs(m.target);
      else m.addedNodes.forEach(walk);
    }
  }).observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  const V = (document.querySelector('script[src*="i18n.js"]')?.src.match(/v=(\d+)/) || [])[1] || '';
  const done = () => { root.classList.remove('i18n-wait'); };
  setTimeout(done, 5000);
  fetch(`/data/i18n/${L}.json?v=${V}`).then(r => r.json()).then(d => {
    Object.assign(X, d.x || {}); for (const p of d.p || []) P.push(compile(p));
    ready = true; walk(root);
    const meta = (sel, attr = 'content') => { const e = document.querySelector(sel); if (e) e.setAttribute(attr, tr(e.getAttribute(attr))); };
    ['meta[name="description"]', 'meta[property="og:title"]', 'meta[property="og:description"]', 'meta[name="twitter:title"]', 'meta[name="twitter:description"]'].forEach(s => meta(s));
    const can = document.querySelector('link[rel="canonical"]'); if (can) can.href = `https://gonogo.kr/${L}/`;
    const ou = document.querySelector('meta[property="og:url"]'); if (ou) ou.content = `https://gonogo.kr/${L}/`;
    done(); window.dispatchEvent(new Event('i18n-ready'));
  }).catch(done);
})();

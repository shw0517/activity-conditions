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
  // 장소 페이지(/p/<id>/)는 그 장소 그대로 영어 주소로(12-15: 전에는 첫 화면으로 가서 장소를 잃었다)
  if (!fromPath && !fromQuery && !saved && /getgonogo\.com$/.test(location.hostname)) { location.replace('/en' + (/^\/p\/[^/]+\/?$/.test(location.pathname) ? location.pathname : '/') + location.hash); return; }
  const L = LANGS.includes(fromPath) ? fromPath : LANGS.includes(fromQuery) ? fromQuery : 'ko';
  window.__lang = L;
  window.__tr = s => s;
  // 앱 안 주소(12-15): 장소 자세히 보기는 주소창에 /p/<id>/ 만 남기고 # 주소는 history.state.r 에 둔다. 화면 코드는 location.hash 대신 이걸 읽는다
  window.__hash = () => location.hash || (history.state && history.state.r) || '';
  // 장소 페이지 주소: /p/<id>/ 또는 /<언어>/p/<id>/ → id
  window.__placePath = () => (location.pathname.match(/^(?:\/(?:en|ja|zh|es))?\/p\/([^/]+)\/?$/) || [])[1] || null;
  let readyOk; window.__i18nReady = new Promise(r => { readyOk = r; });   // 번역 사전을 다 받았을 때(한국어는 바로)
  window.__langHref = code => {   // 같은 화면을 다른 언어 주소로
    const pid = window.__placePath();   // 장소 페이지는 그 언어의 같은 장소 페이지로(로컬도 진짜 파일이 있다)
    if (pid) return (code === 'ko' ? '' : `/${code}`) + `/p/${pid}/` + location.search.replace(/([?&])lang=[^&]*&?/, '$1').replace(/[?&]$/, '');
    if (/^(localhost|127\.)/.test(location.hostname) || location.hostname.endsWith('.localhost')) { const u = new URL(location.href); code === 'ko' ? u.searchParams.delete('lang') : u.searchParams.set('lang', code); return u.toString(); }
    return (code === 'ko' ? '/' : `/${code}/`) + location.search.replace(/([?&])lang=[^&]*&?/, '$1').replace(/[?&]$/, '') + location.hash;   // ?nostat=1 등은 그대로(12-13)
  };
  if (L === 'ko') { readyOk(); return; }
  const root = document.documentElement;
  root.lang = L === 'zh' ? 'zh-Hans' : L;
  root.classList.add('i18n-wait');
  const HANG = /[가-힣]/, X = Object.create(null), P = [], cache = new Map(), missing = new Set();
  window.__i18nMissing = missing;
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const compile = ([ko, t]) => {
    const parts = ko.split(/\{(\d+)\}/), order = []; let re = '^';
    parts.forEach((s, k) => { if (k % 2) { re += /^시(?![가-힣]*[장내청])/.test(parts[k + 1] || '') ? '([\\s\\S]*?\\d|)' : '([\\s\\S]*?)'; order.push(+s); }   /* 12-27 '{0}시'가 '호찌민시'에 맞아 'Ho Chi Minh City:00'이 되던 것 */ else re += esc(s); });   // 빈 값도 허용({0}{1} 처럼 붙은 자리)
    return { re: new RegExp(re + '$'), order, t, mon: new Set([...ko.matchAll(/\{(\d+)\}월/g)].map(m => +m[1])) };
  };
  // 12-22 뮤즈 검수 '22 de 12': 영어·스페인어는 'n월' 자리의 숫자를 달 이름으로
  const MN = { en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'] }[L];
  const mname = v => /^[\d~·]+$/.test(String(v).trim()) ? String(v).trim().split('·').map(q => q.split('~').map(mname1).join(MN ? '–' : '~')).join(MN ? ', ' : '·') : mname1(v);   // 12-24 '4~5·10월' → April–May, October
    // 12-23 '4~10월' → April–October
  const mname1 = v => (MN && /^\d{1,2}$/.test(String(v).trim()) && +v >= 1 && +v <= 12) ? MN[+v - 1] : v;
  /* 스페인어는 '12/25'를 25월로도 읽으므로 '25 dic'처럼 달 이름으로(12-25 점검 14번) */
  const esD = (m, d) => (+m >= 1 && +m <= 12 && +d >= 1 && +d <= 31 ? `${+d} ${MN[+m - 1].slice(0, 3)}` : `${m}/${d}`);
  if (L === 'es') window.__md = esD;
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
    if (out == null && /입니다\.?$/.test(k)) { const t = X[k.replace(/입니다\.?$/, '')]; if (t != null) out = t + (k.endsWith('.') && !/[.。]$/.test(t) ? '.' : ''); }   // 12-24 뮤즈: 판정 이유 뒤에 '입니다'를 붙인 문장이 외국어 화면에 한국어로 남던 것
    if (out == null && /\((?:[일월화수목금토])\)/.test(k)) {   // 날짜 옆 요일 12/8(화)
      const t = (L === 'es' ? k.replace(/(\d{1,2})\/(\d{1,2})(?=\s*\()/g, (_, m, d) => esD(m, d) + ' ') : k).replace(/\(([일월화수목금토])\)/g, (_, w) => `(${wd(w)})`);
      out = HANG.test(t) ? tr(t, false) : t;
      if (HANG.test(out)) out = null;
    }
    if (out == null) for (const p of P) {
      const m = k.match(p.re); if (!m) continue;
      let t = p.t; if (L === 'es' && !/alertas|aciertos|seguimiento/i.test(t)) t = t.replace(/\{(\d)\}\/\{(\d)\}/g, (w, a, b) => { const M = m[p.order.indexOf(+a) + 1], D = m[p.order.indexOf(+b) + 1]; return /^\d{1,2}$/.test(M) && /^\d{1,2}$/.test(D) ? esD(M, D) : w; }); p.order.forEach((n, i) => { t = t.split(`{${n}}`).join(p.mon.has(n) ? mname(m[i + 1]) : tr(m[i + 1], false)); });
      if (HANG.test(t)) continue;   // 끼운 값이 번역 안 되면 반쪽 번역이 되므로 버린다
      out = t; break;
    }
    if (out == null && /\d/.test(k)) {   // 숫자만 다른 글(돌풍 10.2m/s): 숫자 자리 틀로
      const nums = []; const key = k.replace(/-?\d+(?:[.,:]\d+)*/g, d => `{${nums.push(d) - 1}}`);
      const t = X[key]; if (t != null) out = t.replace(/\{(\d+)\}/g, (_, i) => (key.includes(`{${i}}월`) ? mname(nums[+i]) : nums[+i]) ?? '');
    }
    if (out == null) {   /* 6차: 앞뒤 기호를 뗀 가운데 글을 틀·숫자 규칙까지 다 써서 다시('· 돌풍 9.8m/s', '(약 1.5km)', '15일 ›') */
      const m = k.match(/^([\s·,:;/()\-–~›]*)([\s\S]*?)([\s·,:;/()\-–~.›]*)$/);
      if (m && (m[1] || m[3]) && m[2] && m[2] !== k) { const t = tr(m[2], false); if (!HANG.test(t)) out = m[1] + t + m[3]; }
    }
    if (out == null && /[.!?] \S/.test(k)) {   // 여러 문장을 이어 붙인 설명: 문장마다
      const parts = k.split(/(?<=[.!?])\s+(?=\S)/).map(x => tr(x, false));
      if (parts.length > 1 && parts.every(x => !HANG.test(x))) out = parts.join(' ');
    }
    if (out == null) {   // 'Asahidake 2 타임랩스 보기'처럼 외국어 이름 + 한국어 꼬리(또는 반대)
      const m = k.match(/^(.*[^\s가-힣·,(])\s+([가-힣][\s\S]*)$/) || k.match(/^([가-힣][\s\S]*?)\s+([^\s가-힣][^가-힣]*)$/);
      if (m) { const a2 = tr(m[1], false), b2 = tr(m[2], false); if (!HANG.test(a2 + b2)) out = `${a2} ${b2}`; }
    }
    if (out == null && /·|, /.test(k)) {   // '구름 99% · 보통' 처럼 이어 붙인 글은 조각마다(6차: 띄어 쓰지 않은 '낚시·스쿠버'도)
      for (const sep of [' · ', ', ', '·']) {
        if (!k.includes(sep)) continue;
        const raw = k.split(sep), parts = raw.map(x => tr(x, false));
        if (parts.every(x => !HANG.test(x))) { out = parts.join(sep); break; }
        if (raw.length > 2 && raw.length <= 8 && k.length <= 160) {   /* 6차: 이름 안에 구분점이 든 조각('지역 · 구역' 한 덩어리 + ' · 나라')은 이웃 조각을 묶어 긴 것부터 */
          const res = []; let i = 0;
          while (i < raw.length) {
            let j = raw.length;
            for (; j > i; j--) { if (j - i === raw.length) continue; const t = j - i === 1 ? parts[i] : tr(raw.slice(i, j).join(sep), false); if (!HANG.test(t)) { res.push(t); break; } }
            if (j === i) break; i = j;
          }
          if (i === raw.length) { out = res.join(sep); break; }
        }
      }
    }
    if (out == null) { if (top) missing.add(k.replace(/-?\d+(?:[.,:]\d+)*/g, d => `\u0001${d}\u0002`)); out = k; }
    if (out !== k) out = one(out);
    if (out !== k) out = out.replace(/^([^\s].{2,}?)\s+\(?\1\)?$/, '$1');
    if (out !== k) out = out.replace(/(^|\s)([^\s/·].{1,40}?)\s*[/·]\s*\2(?=$|\s*[·,/])/g, '$1$2');   // 12-22 뮤즈 재검: 'United Arab Emirates / United Arab Emirates', 'Abu Dhabi · Abu Dhabi' (한국어·현지어가 같은 말로 번역된 것)   // 12-22 피클 19: '둬이수 다랑논 (Duoyishu Terraces)' → 'Duoyishu Terraces Duoyishu Terraces' 처럼 겹친 이름은 하나만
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
  const done = () => { root.classList.remove('i18n-wait'); readyOk(); };
  setTimeout(done, 5000);
  // 12-22: 나라별 이름 묶음(장소·도시, names/<lang>/<나라>.json). 그 나라 자료(pt·cities·story)를 받을 때 같이 받아 사전에 더한 뒤 자료를 돌려줌 → 화면이 그릴 땐 이미 번역됨
  const NMC = new Map(); let agT = 0; const again = () => { clearTimeout(agT); agT = setTimeout(() => { if (!ready) return; walk(root); document.querySelectorAll('h2[data-nm]').forEach(e => { const t = X[e.dataset.nm]; if (t && /[가-힣]/.test(e.textContent) && !/[가-힣]/.test(t)) e.textContent = t; }); }, 80); };   // 12-29 큰 제목(번역 안 함 표시)도 장소 이름만은 바꿈
    // 이름 묶음이 늦게 와도 이미 그린 한국어 이름을 바꿈(12-25 점검 14번)
  const loadCC = cc => { if (!NMC.has(cc)) NMC.set(cc, fetch0(`/data/i18n/names/${L}/${cc}.json?v=${V}`).then(r => (r.ok ? r.json() : {})).then(j => { for (const [k, v] of Object.entries(j.x || {})) if (!(k in X)) X[k] = v; cache.clear(); again(); }).catch(() => {})); return NMC.get(cc); };
  window.__i18nCC = loadCC;
  const fetch0 = window.fetch.bind(window);
  window.fetch = (u, o) => { const s = typeof u === 'string' ? u : (u && u.url) || ''; const m = s.match(/\/data\/world\/(?:pt|cities|story)\/([A-Z]{2})\//); if (!m) return fetch0(u, o); return Promise.all([fetch0(u, o), loadCC(m[1])]).then(([r]) => r); };
  // 12-22: 장소·지역·나라 이름 사전(names_<lang>.json, tools/i18n/build_names.py)을 먼저 깔고 화면 문구 사전이 덮음
  // 12-26: 사전을 한 번 못 받으면 화면이 통째로 한국어로 남던 것 → 세 번까지 다시(0.6초·2초 뒤)
  const dict = (n = 0) => fetch(`/data/i18n/${L}.json?v=${V}`).then(r => { if (!r.ok) throw r.status; return r.json(); }).catch(e => { if (n >= 2) throw e; return new Promise(ok => setTimeout(ok, n ? 2000 : 600)).then(() => dict(n + 1)); });
  Promise.all([dict(), fetch(`/data/i18n/names_${L}.json?v=${V}`).then(r => (r.ok ? r.json() : {})).catch(() => ({}))]).then(([d, nm]) => {
    Object.assign(X, nm.x || {}, d.x || {}); for (const p of d.p || []) P.push(compile(p));
    ready = true; walk(root);
    const meta = (sel, attr = 'content') => { const e = document.querySelector(sel); if (e) e.setAttribute(attr, tr(e.getAttribute(attr))); };
    ['meta[name="description"]', 'meta[property="og:title"]', 'meta[property="og:description"]', 'meta[name="twitter:title"]', 'meta[name="twitter:description"]'].forEach(s => meta(s));
    // 정식 주소는 빌드가 언어마다 바르게 넣어 둔다. 한국어 첫 화면을 ?lang= 으로 볼 때(로컬)만 고친다. 장소 페이지(/p/<id>/)의 정식 주소는 절대 건드리지 않는다(12-15)
    const can = document.querySelector('link[rel="canonical"]'), canFix = can && !window.__placePath() && !/\/(en|ja|zh|es)\//.test(can.href);
    if (canFix) { can.href = `https://gonogo.kr/${L}/`; const ou = document.querySelector('meta[property="og:url"]'); if (ou) ou.content = `https://gonogo.kr/${L}/`; }
    done(); window.dispatchEvent(new Event('i18n-ready'));
  }).catch(done);
})();
/* 12-28 첫 방문이 느림: 장소 주소(#/w/…, #/detail/w…)로 바로 들어오면 화면 코드를 받는 동안 그 장소 자료부터 받아 둠(js/ui/nh.js 의 J 가 이어받음). 못 받으면 nh.js 가 새로 받음 */
(() => {
  const id = (/^#\/(?:w|detail)\/(w[0-9a-f]{8})(?:\/|$)/.exec(location.hash) || [])[1]; if (!id) return;
  const P = window.__preJ = Object.create(null), g = u => { const q = P[u] = fetch(u).then(r => { if (!r.ok) throw 0; return r.json(); }); q.catch(() => { delete P[u]; }); return q; };
  g(`/data/world/index/loc/${id.slice(1, 3)}.json?v=20261230191252`).then(m => { const L = m[id]; if (L) g(`/data/world/pt/${L[0]}/${L[1]}.json?v=20261230191252`).catch(() => {}); }).catch(() => {});
})();

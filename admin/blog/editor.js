/* GONOGO 블로그 편집기 (/admin/blog/) · 운영자 전용
   계약: reports/GONOGO 블로그/블로그 API 계약 (2026-12-16).md — 이 화면은 /api/admin/blog/* 만 부른다(같은 출처, Cloudflare Access 쿠키가 따라감).
   주소: #/ 목록 · #/new 새 글 · #/p/<id> 편집
   로컬(localhost·127.0.0.1)에서는 dev-mock.js 가 API 를 흉내 낸다(?mock=0 이면 끔). 올린 사이트에서는 그 파일을 싣지 않는다.
   글 모양(doc)은 계약 2·3절 그대로 다루고, 화면용 표시(_k 블록 열쇠, _local 사진 미리보기 등 밑줄로 시작하는 값)는 보낼 때 뺀다. */
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
const Q = new URLSearchParams(location.search);
if (LOCAL && Q.get('mock') !== '0') await import('./dev-mock.js');

/* ---------------- 작은 도구 ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ico = (n, c = '') => `<i class="ph ph-${n}${c ? ' ' + c : ''}" aria-hidden="true"></i>`;
const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const strip = o => JSON.parse(JSON.stringify(o, (k, v) => (k.startsWith('_') ? undefined : v)));
const isPC = () => matchMedia('(min-width: 900px)').matches;
let KSEQ = 0;
const nk = () => 'k' + (++KSEQ);
const pad = n => String(n).padStart(2, '0');
const hm = t => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const ymdhm = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${hm(t)}`; };
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.round(m / 60)}시간 전` : ymdhm(t).slice(5); };
const imgUrl = (key, local) => local || window.BLOG_MOCK?.img?.(key) || (String(key || '').startsWith('static:') ? `/blog-assets/sample/${String(key).slice(7)}.jpg` : `/blog/img/${key}.jpg`);   /* 예시 글 사진(static:) = 정적 파일 */

const API = '/api/admin/blog/';
async function api(path, { method = 'GET', body, form, keepalive } = {}) {
  const o = { method, headers: {}, keepalive };
  if (form) o.body = form;
  else if (body !== undefined) { o.headers['content-type'] = 'application/json'; o.body = JSON.stringify(body); }
  const r = await fetch(API + path, o);
  const ct = r.headers.get('content-type') || '';
  const data = ct.includes('json') ? await r.json().catch(() => ({})) : await r.text();
  if (!r.ok) {
    const e = new Error((data && data.error) || (r.status === 401 || r.status === 403 ? '관리자 로그인이 필요합니다.' : `서버 오류 ${r.status}`));
    e.status = r.status; e.data = data; throw e;
  }
  return data;
}

/* ---------------- 정해진 값 ---------------- */
const TYPES = [['GO', 'GO'], ['NOGO', 'NO-GO'], ['when', '언제 갈까'], ['safety', '안전·규정']];
const TYPE_T = Object.fromEntries(TYPES);
const ACTS = { diving: '프리다이빙', scuba: '스쿠버다이빙', astrophoto: '별·은하수 사진', camping: '캠핑', hike: '등산', surf: '서핑', fishing: '낚시', paraglide: '패러글라이딩', skydive: '스카이다이빙', aviation: '경비행기', drone: '드론' };
const ACT_COLOR = { paraglide: '#ef4444', camping: '#f97316', fishing: '#b45309', drone: '#facc15', surf: '#a3e635', hike: '#22c55e', scuba: '#22d3ee', diving: '#3b82f6', aviation: '#6366f1', astrophoto: '#a78bfa', skydive: '#e879f9', nogo: '#8a8f98' };
const COLORS = [['', '기본'], ['gray', '회색'], ['ok', '적합'], ['fair', '가능'], ['warn', '주의'], ['bad', '부적합']];
const STATE_T = { draft: '초안', scheduled: '예약', published: '발행', unpublished: '내림' };
const LANG_T = { ko: '한국어', en: '영어' };
const SLUG_RX = /^[a-z0-9](?:[a-z0-9-]{1,78})[a-z0-9]$/;
const NOTE_LINE = '직접 다녀온 곳이 아니라 공식 자료와 지난 5년 날씨 기록으로 정리했습니다.';
const MENU = [
  { t: 'paragraph', n: '문단', i: 'text-align-left', k: 'p 문단 본문 글', text: 1 },
  { t: 'h2', n: '소제목', d: '목차에 들어갑니다', i: 'text-h-two', k: 'h2 소제목 제목', text: 1 },
  { t: 'h3', n: '작은 소제목', i: 'text-h-three', k: 'h3 작은 소제목', text: 1 },
  { t: 'quote', n: '인용', i: 'quotes', k: '인용 quote', text: 1 },
  { t: 'bullet', n: '점 목록', i: 'list-bullets', k: '목록 점 ul', text: 1 },
  { t: 'number', n: '번호 목록', i: 'list-numbers', k: '목록 번호 ol', text: 1 },
  { t: 'divider', n: '구분선', i: 'minus', k: '구분선 선 hr' },
  { t: 'table', n: '표', i: 'table', k: '표 table' },
  { t: 'image', n: '사진', d: '갤러리·카메라·끌어 놓기', i: 'image', k: '사진 이미지 그림 image' },
  { t: 'graph', n: '우리 그래프', d: '장소·종목 월별 갈 만한 날', i: 'chart-bar', k: '그래프 차트 월별 graph' },
  { t: 'widget', n: '판정 위젯', d: '이번 주 판정 카드', i: 'gauge', k: '판정 위젯 카드 widget' },
  { t: 'checklist', n: '가기 전 확인', d: '긴급 번호·병원·공항·규정', i: 'first-aid-kit', k: '가기 전 확인 체크 안전' },
  { t: 'places', n: '관련 장소 카드', i: 'map-pin', k: '장소 카드 관련' },
  { t: 'note', n: '한마디', d: '운영자 말 · 없어도 됨', i: 'chat-circle-text', k: '한마디 운영자 note', text: 1 },
];
const BLOCK_NAME = { paragraph: '문단', heading: '소제목', quote: '인용', list: '목록', divider: '구분선', table: '표', image: '사진', graph: '우리 그래프', widget: '판정 위젯', checklist: '가기 전 확인', places: '관련 장소 카드', note: '한마디' };
const EXTRA_ICONS = [['info', '안내'], ['warning', '주의'], ['phone', '전화'], ['first-aid', '응급'], ['airplane', '공항'], ['calendar-blank', '날짜']];

/* ---------------- 상태 ---------------- */
const S = {
  view: 'list', id: null, doc: null, base: null, by: '', meta: {}, lang: 'ko', cur: null, lastSel: null,
  dirty: false, revDirty: false, saving: false, again: false, savedAt: 0, saveErr: '', lastRev: Date.now(), firstChange: 0,
  problems: { ko: [], en: [] }, showErr: false,
};
const panel = () => S.doc?.[S.lang];
const blocks = () => panel()?.blocks || [];
const findBlock = k => blocks().find(b => b._k === k);
const idxOf = k => blocks().findIndex(b => b._k === k);
const keyAll = d => { for (const l of ['ko', 'en']) for (const b of d?.[l]?.blocks || []) b._k = b._k || nk(); return d; };

/* ---------------- 장소 이름(공개 정적 파일) ---------------- */
let SPOTS = null;
const spots = () => SPOTS || (SPOTS = fetch(window.BLOG_MOCK?.spotsUrl || '/data/spots.json').then(r => r.json()).then(a => new Map((Array.isArray(a) ? a : a.spots || []).map(s => [s.id, s]))).catch(() => new Map()));
let CLIM = null;
const climate = () => CLIM || (CLIM = fetch(window.BLOG_MOCK?.climateUrl || '/data/climate.json').then(r => r.json()).catch(() => ({})));
const monthsOf = bins => Array.from({ length: 12 }, (_, m) => { const v = [bins[m * 2], bins[m * 2 + 1]].filter(x => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; });
const band = v => (v >= 70 ? 'ok' : v >= 45 ? 'fair' : 'bad');

/* ================= 글자 조각(runs) ================= */
const ATTRS = ['bold', 'italic', 'underline', 'color', 'link'];
const same = (a, b) => ATTRS.every(k => (a[k] || '') === (b[k] || ''));
const rtext = runs => (runs || []).map(r => r.text).join('');
const cleanRun = r => { const o = { text: r.text }; for (const k of ATTRS) if (r[k]) o[k] = r[k]; return o; };
function norm(runs) {
  const out = [];
  for (const r of runs || []) { if (!r.text) continue; const l = out[out.length - 1]; if (l && same(l, r)) l.text += r.text; else out.push(cleanRun(r)); }
  return out;
}
function splitRuns(runs, at) {
  const L = [], R = []; let p = 0;
  for (const r of runs || []) {
    const n = r.text.length;
    if (p + n <= at) L.push({ ...r }); else if (p >= at) R.push({ ...r });
    else { L.push({ ...r, text: r.text.slice(0, at - p) }); R.push({ ...r, text: r.text.slice(at - p) }); }
    p += n;
  }
  return [L, R];
}
function slice3(runs, s, e) { const [a, rest] = splitRuns(runs, s); const [m, b] = splitRuns(rest, e - s); return [a, m, b]; }
function attrsAt(runs, at) {
  const i = Math.max(0, at - 1); let p = 0;
  for (const r of runs || []) { if (i < p + r.text.length) { const o = cleanRun(r); delete o.text; delete o.link; return o; } p += r.text.length; }
  return {};
}
function runsHTML(runs) {
  let s = (runs || []).map(r => {
    let t = esc(r.text).replace(/\n/g, '<br>');
    if (r.underline) t = `<u>${t}</u>`;
    if (r.italic) t = `<i>${t}</i>`;
    if (r.bold) t = `<b>${t}</b>`;
    if (r.color) t = `<span class="c-${r.color}">${t}</span>`;
    if (r.link) t = `<a href="${esc(r.link)}">${t}</a>`;
    return t;
  }).join('');
  if (rtext(runs).endsWith('\n')) s += '<br>';
  return s;
}
function parseCE(root) {
  const out = [];
  const walk = (n, a) => {
    for (const c of n.childNodes) {
      if (c.nodeType === 3) { out.push({ ...a, text: c.nodeValue.replace(/ /g, ' ').replace(/​/g, '') }); continue; }
      if (c.nodeType !== 1) continue;
      const tg = c.tagName;
      if (tg === 'BR') { out.push({ ...a, text: '\n' }); continue; }
      const b = { ...a };
      if (tg === 'B' || tg === 'STRONG') b.bold = true;
      if (tg === 'I' || tg === 'EM') b.italic = true;
      if (tg === 'U') b.underline = true;
      if (tg === 'A' && c.getAttribute('href')) b.link = c.getAttribute('href');
      const m = String(c.className || '').match(/\bc-(gray|ok|fair|warn|bad)\b/); if (m) b.color = m[1];
      const st = c.style;
      if (st) { if (st.fontWeight === 'bold' || +st.fontWeight >= 600) b.bold = true; if (st.fontStyle === 'italic') b.italic = true; if (/underline/.test(st.textDecoration)) b.underline = true; }
      if (/^(DIV|P|LI)$/.test(tg) && out.length && !rtext(out).endsWith('\n')) out.push({ ...a, text: '\n' });
      walk(c, b);
    }
  };
  walk(root, {});
  const r = norm(out);
  let last = root.lastChild; while (last && last.lastChild) last = last.lastChild;
  if (last && last.nodeName === 'BR' && r.length && r[r.length - 1].text.endsWith('\n')) { r[r.length - 1].text = r[r.length - 1].text.slice(0, -1); return norm(r); }
  return r;
}
/* 글자 칸 안 위치 ↔ 글자 수 */
function fragLen(f) {
  let n = 0; const w = document.createTreeWalker(f, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  while (w.nextNode()) { const c = w.currentNode; if (c.nodeType === 3) n += c.nodeValue.length; else if (c.nodeName === 'BR') n++; }
  return n;
}
function caretOf(root) {
  const sel = getSelection(); if (!sel.rangeCount) return null;
  const r = sel.getRangeAt(0); if (!root.contains(r.startContainer) || !root.contains(r.endContainer)) return null;
  const pre = document.createRange(); pre.selectNodeContents(root);
  pre.setEnd(r.startContainer, r.startOffset); const s = fragLen(pre.cloneContents());
  pre.setEnd(r.endContainer, r.endOffset); const e = fragLen(pre.cloneContents());
  return { s, e };
}
function posAt(root, off) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT); let n = 0;
  while (w.nextNode()) {
    const c = w.currentNode;
    if (c.nodeType === 3) { const L = c.nodeValue.length; if (off <= n + L) return [c, off - n]; n += L; }
    else if (c.nodeName === 'BR') { if (off <= n) return [c.parentNode, [...c.parentNode.childNodes].indexOf(c)]; n++; }
  }
  return [root, root.childNodes.length];
}
function setCaret(root, s, e = s) {
  try {
    const r = document.createRange(); const [a, ao] = posAt(root, s), [b, bo] = posAt(root, e);
    r.setStart(a, ao); r.setEnd(b, bo); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
  } catch { /* 칸이 막 다시 그려진 순간 */ }
}
const ceLen = root => fragLen(root) - (root.lastChild?.nodeName === 'BR' && rtext(parseCE(root)).length < fragLen(root) ? 1 : 0);

/* 글자 칸 ↔ 블록 값 (data-f: runs | text | item | cell | lead) */
function ctx(ce) {
  const f = ce.dataset.f, blk = ce.closest('.blk'), B = blk ? findBlock(blk.dataset.k) : null;
  const i = +ce.dataset.i, r = +ce.dataset.r, c = +ce.dataset.c;
  const get = () => {
    if (f === 'runs') return B.runs || [];
    if (f === 'item') return B.items[i] || [];
    if (f === 'text') return B.text ? [{ text: B.text }] : [];
    if (f === 'cell') return cellRuns(r < 0 ? B.header[c] : B.rows[r][c]);
    if (f === 'lead') { const P = panel(); return P.lead_runs?.length ? P.lead_runs : P.lead ? [{ text: P.lead }] : []; }
    if (f === 'fact') { const F = panel().facts[i] || {}, ff = ce.dataset.ff; return F[ff + '_runs']?.length ? F[ff + '_runs'] : F[ff] ? [{ text: F[ff] }] : []; }
    return [];
  };
  const set = runs => {
    if (f === 'runs') B.runs = runs;
    else if (f === 'item') B.items[i] = runs;
    else if (f === 'text') B.text = rtext(runs).replace(/\n/g, ' ');
    else if (f === 'cell') { const v = packRuns(runs.map(x => ({ ...x, text: x.text.replace(/\n/g, ' ') }))); if (r < 0) B.header[c] = v; else B.rows[r][c] = v; }
    else if (f === 'lead') { const P = panel(); P.lead = rtext(runs); if (runs.some(hasAttr) || P.lead.includes('\n')) P.lead_runs = runs; else delete P.lead_runs; }
    else if (f === 'fact') {
      const P = panel(), ff = ce.dataset.ff; P.facts = [0, 1, 2].map(j => P.facts[j] || { label: '', value: '', sub: '' });
      const F = P.facts[i], one = runs.map(x => ({ ...x, text: x.text.replace(/\n/g, ' ') }));
      F[ff] = rtext(one); if (one.some(hasAttr)) F[ff + '_runs'] = one; else delete F[ff + '_runs'];
      if (P.facts.every(x => !x.label && !x.value && !x.sub)) P.facts = [];
    }
  };
  return { B, f, get, set, plain: f === 'text', single: ['text', 'cell', 'fact'].includes(f) };
}
function fillCE(ce, runs) { ce.innerHTML = ce.dataset.f === 'text' ? esc(rtext(runs)) : runsHTML(runs); }
const ceHTML = (f, runs, ph, extra = '') => `<div class="ce" contenteditable="true" spellcheck="true" data-f="${f}" data-ph="${esc(ph)}" ${extra}>${f === 'text' ? esc(rtext(runs)) : runsHTML(runs)}</div>`;
const hasAttr = x => ATTRS.some(k => x[k]);
/* 표 칸 = 글자(서식 없을 때) 또는 runs(서식 있을 때). 계약 3-2 표 */
const cellRuns = v => (Array.isArray(v) ? v : v ? [{ text: String(v) }] : []);
const packRuns = runs => { const r = norm(runs); return r.some(hasAttr) ? r : rtext(r); };
const cellText = v => (Array.isArray(v) ? rtext(v) : String(v ?? ''));

/* ================= 화면 뼈대 ================= */
const APP = $('#app');
function themeIcon() { const t = document.documentElement.dataset.theme; return t === 'dark' ? 'moon' : t === 'light' ? 'sun' : 'circle-half'; }
function cycleTheme() {
  const cur = document.documentElement.dataset.theme || 'auto', next = { auto: 'light', light: 'dark', dark: 'auto' }[cur];
  try { localStorage.setItem('ac:theme', JSON.stringify(next)); } catch { /* 저장 못 해도 이번 화면은 바뀜 */ }
  if (next === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = next;
  $$('[data-a="theme"] .ph').forEach(i => { i.className = 'ph ph-' + themeIcon(); });
  toast({ auto: '화면 모드: 기기 설정', light: '화면 모드: 라이트', dark: '화면 모드: 다크' }[next]);
}

let TOAST_T = 0;
function toast(msg, act, fn) {
  $('.toast')?.remove(); clearTimeout(TOAST_T);
  const t = el(`<div class="toast" role="status"><span>${esc(msg)}</span>${act ? ` <button type="button" style="margin-left:10px;border:0;background:none;color:inherit;font-weight:700;text-decoration:underline;min-height:32px">${esc(act)}</button>` : ''}</div>`);
  if (act) t.querySelector('button').onclick = () => { t.remove(); fn(); };
  document.body.append(t); TOAST_T = setTimeout(() => t.remove(), act ? 6000 : 2600);
}

function dialog(html, { sheet = true, onClose } = {}) {
  const sc = el(`<div class="scrim${sheet ? ' sheet' : ''}"><div class="pan dlg" role="dialog" aria-modal="true">${html}</div></div>`);
  const close = () => { sc.remove(); removeEventListener('keydown', key, true); onClose?.(); };
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  sc.addEventListener('click', e => { if (e.target === sc || e.target.closest('[data-x]')) close(); });
  addEventListener('keydown', key, true);
  document.body.append(sc);
  setTimeout(() => sc.querySelector('[autofocus]')?.focus(), 30);
  return { root: sc.firstElementChild, close };
}
function confirmDlg(title, body, okLabel, danger) {
  return new Promise(res => {
    const d = dialog(`<h2>${esc(title)}</h2><p style="margin:0;font-size:15px;color:var(--fg2)">${body}</p><div class="acts"><button class="btn" data-x>취소</button><button class="btn${danger ? ' danger' : ''}" data-ok>${esc(okLabel)}</button></div>`, { onClose: () => res(false) });
    d.root.querySelector('[data-ok]').onclick = () => { res(true); d.close(); };
  });
}

/* ================= 목록 ================= */
const LS = { q: '', st: 'all', by: 'all', posts: null };
const byClaude = by => by === 'draft' || /claude|token|bot/i.test(String(by || ''));
function postState(p) {
  const st = ['ko', 'en'].map(l => p[l]?.state).filter(Boolean);
  return st.includes('published') ? 'published' : st.includes('scheduled') ? 'scheduled' : st.includes('unpublished') ? 'unpublished' : 'draft';
}
async function showList() {
  S.view = 'list'; S.id = null; S.doc = null; document.title = 'GONOGO 블로그 편집기';
  APP.innerHTML = `
  <header class="bar">
    <div class="ttl"><b>블로그 편집기</b><small class="hide-ph">GONOGO 관리자</small></div>
    <div class="grp">
      <a class="btn" aria-label="GONOGO로" href="${esc(window.BLOG_MOCK?.links?.site || '/')}">${ico('house')}<span>GONOGO로</span></a>
      <a class="btn" aria-label="블로그 보기" href="${esc(window.BLOG_MOCK?.links?.blog || '/blog/')}">${ico('article')}<span>블로그 보기</span></a>
      <button class="ib flat" data-a="theme" aria-label="화면 모드">${ico(themeIcon())}</button>
      <a class="btn-ink" href="#/new">${ico('plus')}새 글</a>
    </div>
  </header>
  <main class="lst">
    <div class="lst-top"><label class="srch">${ico('magnifying-glass')}<span class="sr">글 찾기</span><input class="inp" type="search" placeholder="제목·주소로 찾기" value="${esc(LS.q)}" data-in="q"></label></div>
    <div class="lst-flt">
      <div class="seg" role="radiogroup" aria-label="상태">${[['all', '전체'], ['draft', '초안'], ['scheduled', '예약'], ['published', '발행']].map(([k, t]) => `<button type="button" data-st="${k}" class="${LS.st === k ? 'on' : ''}" aria-checked="${LS.st === k}" role="radio">${t}</button>`).join('')}</div>
      <div class="seg" role="radiogroup" aria-label="만든 사람">${[['all', '모두'], ['admin', '운영자'], ['claude', 'Claude 초안']].map(([k, t]) => `<button type="button" data-by="${k}" class="${LS.by === k ? 'on' : ''}" aria-checked="${LS.by === k}" role="radio">${t}</button>`).join('')}</div>
    </div>
    <div class="pan"><ul class="rows" id="rows">${'<li><div class="skel"></div></li>'.repeat(3)}</ul></div>
  </main>`;
  const q = $('[data-in="q"]');
  q.addEventListener('input', () => { LS.q = q.value; drawRows(); });
  APP.querySelector('.lst-flt').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.st) LS.st = b.dataset.st; if (b.dataset.by) LS.by = b.dataset.by;
    b.parentNode.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
    drawRows();
  });
  try { LS.posts = (await api('posts')).posts || []; drawRows(); }
  catch (e) { $('#rows').innerHTML = `<li class="empty">${ico('warning-circle')}<div>${esc(e.message)}</div><button class="btn" onclick="location.reload()">다시 불러오기</button></li>`; }
}
function drawRows() {
  const box = $('#rows'); if (!box || !LS.posts) return;
  const q = LS.q.trim().toLowerCase();
  const list = LS.posts.filter(p => {
    if (q && !`${p.title_ko || ''} ${p.title_en || ''} ${p.slug}`.toLowerCase().includes(q)) return false;
    const st = postState(p);
    if (LS.st !== 'all' && !(LS.st === 'draft' ? st === 'draft' || st === 'unpublished' : st === LS.st)) return false;
    if (LS.by === 'claude' && !byClaude(p.made_by || p.by)) return false;
    if (LS.by === 'admin' && byClaude(p.made_by || p.by)) return false;
    return true;
  });
  if (!list.length) {
    box.innerHTML = `<li class="empty">${ico('article')}<div>${LS.posts.length ? '조건에 맞는 글이 없습니다.' : '아직 글이 없습니다. 첫 글을 쓰십시오.'}</div>${LS.posts.length ? '' : '<a class="btn" href="#/new">새 글 쓰기</a>'}</li>`;
    return;
  }
  box.innerHTML = list.map(p => {
    const chips = ['ko', 'en'].filter(l => p[l]?.state && (l === 'ko' || p.title_en || p.en.state !== 'draft')).map(l => {
      const st = p[l].state, cls = st === 'unpublished' ? 'draft' : st;
      const when = st === 'scheduled' && p[l].pub ? ' ' + ymdhm(p[l].pub).slice(5) : '';
      return `<span class="chip st-${cls}">${l === 'en' ? 'EN ' : ''}${STATE_T[st]}${when}</span>`;
    }).join('');
    const type = p.type === 'NOGO' ? 'ban' : p.type === 'safety' ? 'limit' : '';
    return `<li><a class="prow" href="#/p/${encodeURIComponent(p.id)}">
      ${p.cover ? `<img class="th" src="${esc(imgUrl(p.cover))}" alt="" loading="lazy">` : `<span class="th" aria-hidden="true"><i style="width:10px;height:10px;border-radius:50%;background:${ACT_COLOR[p.act] || 'var(--fg3)'}"></i></span>`}
      <span class="tx"><b>${esc(p.title_ko || p.title_en || '(제목 없음)')}</b>
        <span class="mt"><span class="chip ${type}">${esc(TYPE_T[p.type] || p.type || 'GO')}</span>${chips}${byClaude(p.made_by || p.by) ? '<span class="chip by-claude">Claude 초안</span>' : '<span class="chip line">운영자</span>'}<span>${esc(ago(p.updated))} 고침</span></span></span>
      ${ico('caret-right')}</a></li>`;
  }).join('');
}

async function createPost() {
  const d = new Date(), slug = `draft-${String(d.getFullYear()).slice(2)}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${Math.random().toString(36).slice(2, 6)}`;
  const doc = { slug, type: 'GO', act: null, places: [], cover: null, stats: null, ko: blankPanel(), en: null };
  try { const r = await api('posts', { method: 'POST', body: { doc } }); location.replace('#/p/' + encodeURIComponent(r.id)); }
  catch (e) { toast(e.message); location.replace('#/'); }
}
const blankPanel = () => ({ title: '', summary: '', lead: '', facts: [], place_label: '', note_line: null, blocks: [{ type: 'paragraph', runs: [] }], sources: [] });

/* ================= 편집 ================= */
async function openPost(id) {
  S.view = 'edit'; S.id = id; S.cur = null; S.showErr = false; S.dirty = false; S.revDirty = false; S.saveErr = '';
  APP.innerHTML = `<header class="bar"><a class="ib flat" href="#/" aria-label="목록">${ico('arrow-left')}</a><div class="ttl"><b>불러오는 중</b></div></header><main class="lst"><div class="pan"><div class="skel"></div><div class="skel"></div></div></main>`;
  let p;
  try { p = (await api('posts/' + encodeURIComponent(id))).post; }
  catch (e) { APP.querySelector('main').innerHTML = `<div class="empty">${ico('warning-circle')}<div>${esc(e.message)}</div><a class="btn" href="#/">목록으로</a></div>`; return; }
  load(p);
  const first = blocks()[0];
  if (blocks().length === 1 && first?.type === 'paragraph' && !rtext(first.runs)) setTimeout(() => focusBlock(first._k, 0), 60);
  const bk = readBackup();
  if (bk && bk.at > (p.updated || 0) && JSON.stringify(bk.doc) !== JSON.stringify(strip(S.doc))) {
    toast('이 기기에 저장 안 된 고친 내용이 있습니다', '불러오기', () => { S.doc = keyAll(bk.doc); drawEditor(); changed(); });
  }
}
function load(p) {
  S.doc = keyAll(p.doc); S.base = p.updated; S.by = p.made_by || p.by; S.meta = { ko: p.ko || {}, en: p.en || {} }; S.savedAt = p.updated;
  if (S.lang === 'en' && !S.doc.en) S.lang = 'ko';
  drawEditor();
}

function drawEditor() {
  document.title = (panel()?.title || '새 글') + ' · 블로그 편집기';
  APP.innerHTML = `
  <header class="bar">
    <a class="btn back" href="#/" aria-label="글 목록으로 나가기">${ico('arrow-left')}<span>글 목록</span></a>
    <div class="ttl"><b class="hide-ph">글 편집</b><small class="sv" id="sv"></small></div>
    <div class="grp">
      <button class="ib flat hide-ph" data-a="history" aria-label="저장 기록">${ico('clock-counter-clockwise')}</button>
      <button class="ib flat hide-ph" data-a="theme" aria-label="화면 모드">${ico(themeIcon())}</button>
      <button class="btn" data-a="preview" aria-label="미리보기">${ico('eye')}<span class="hide-ph">미리보기</span></button>
      <button class="btn-ink" data-a="publish">${ico('paper-plane-tilt')}<span>발행</span></button>
    </div>
  </header>
  <div class="ed">
    <section class="canvas"><div class="canvas-in">
      <div class="fmt" role="toolbar" aria-label="글자·블록 도구">
        <button class="btn addb" data-a="add">${ico('plus')}블록 추가</button>
        <span class="sep"></span>
        <button class="ib" data-fmt="bold" aria-label="굵게" title="굵게 (⌘B)">${ico('text-b')}</button>
        <button class="ib" data-fmt="italic" aria-label="기울임" title="기울임 (⌘I)">${ico('text-italic')}</button>
        <button class="ib" data-fmt="underline" aria-label="밑줄" title="밑줄 (⌘U)">${ico('text-underline')}</button>
        <button class="ib" data-fmt="link" aria-label="링크" title="링크 (⌘K)">${ico('link')}</button>
        <span class="sep"></span>
        <span class="colors" role="group" aria-label="글자 색">${COLORS.map(([c, n]) => `<button type="button" data-color="${c}" aria-label="글자 색 ${n}" title="${n}"><i class="c-${c || 'def'}"></i></button>`).join('')}</span>
        <span class="sep"></span>
        <button class="ib" data-fmt="clear" aria-label="서식 지우기" title="서식 지우기">${ico('eraser')}</button>
        <button class="ib" data-a="photo" aria-label="사진 넣기" title="사진 넣기">${ico('image')}</button>
      </div>
      <div class="tabs langtabs" role="tablist" id="langtabs"></div>
      <div id="head"></div>
      <div class="bodylab"><b>본문</b><small>바로 쓰면 됩니다 · 엔터 = 새 문단 · 빈 문단에서 '/' = 블록 고르기</small></div>
      <div class="blocks" id="blocks"></div>
      <div class="tail" data-a="tail" aria-hidden="true"></div>
      <div class="addline"><button class="btn" data-a="add-end">${ico('plus')}블록 추가(사진·표·그래프·한마디…)</button></div>
    </div></section>
    <aside class="side" id="side" aria-label="글 정보"></aside>
  </div>
  <div class="dock-more" id="dockmore" hidden role="toolbar" aria-label="글자 도구">
    <button class="ib" data-fmt="bold" aria-label="굵게">${ico('text-b')}</button>
    <button class="ib" data-fmt="italic" aria-label="기울임">${ico('text-italic')}</button>
    <button class="ib" data-fmt="underline" aria-label="밑줄">${ico('text-underline')}</button>
    <button class="ib" data-fmt="link" aria-label="링크">${ico('link')}</button>
    <span class="sep"></span>
    <span class="colors" role="group" aria-label="글자 색">${COLORS.map(([c, n]) => `<button type="button" data-color="${c}" aria-label="글자 색 ${n}"><i class="c-${c || 'def'}"></i></button>`).join('')}</span>
    <span class="sep"></span>
    <button class="ib" data-fmt="clear" aria-label="서식 지우기">${ico('eraser')}</button>
  </div>
  <nav class="dock" aria-label="편집 도구">
    <button data-a="add">${ico('plus-square')}<span>블록</span></button>
    <button data-a="textbar">${ico('text-aa')}<span>글자</span></button>
    <button data-a="photo">${ico('image')}<span>사진</span></button>
    <button data-a="side">${ico('sliders-horizontal')}<span>글 정보</span></button>
    <button data-a="save">${ico('floppy-disk')}<span>저장</span></button>
  </nav>
  <input type="file" accept="image/*" multiple hidden id="pickG"><input type="file" accept="image/*" capture="environment" hidden id="pickC">`;
  drawTabs(); drawHead(); drawBlocks(); drawSide(); setSv(); runChecks();
  wireEditor();
}

function drawTabs() {
  const t = $('#langtabs'); if (!t) return;
  t.innerHTML = ['ko', 'en'].map(l => {
    const has = !!S.doc[l], st = S.meta[l]?.state, n = S.showErr ? (S.problems[l] || []).length : 0;
    if (!has) return `<button type="button" data-a="add-en">${ico('plus')} 영어 판 만들기</button>`;
    return `<button type="button" role="tab" data-lang="${l}" class="${S.lang === l ? 'on' : ''}" aria-selected="${S.lang === l}">${LANG_T[l]}${st && st !== 'draft' ? ` · ${STATE_T[st]}` : ''}${n ? `<em>${n}</em>` : ''}</button>`;
  }).join('');
}

/* 제목 + 짧은 답 상자(글 맨 위 그대로) */
function drawHead() {
  const P = panel(), H = $('#head'); if (!H) return;
  const facts = [0, 1, 2].map(i => P.facts[i] || { label: '', value: '', sub: '' });
  const fr = (F, ff) => (F[ff + '_runs']?.length ? F[ff + '_runs'] : F[ff] ? [{ text: F[ff] }] : []);
  const box = P.lead_off
    ? `<div class="ansoff"><span class="hint">짧은 답 상자를 뺐습니다. 글은 제목 다음 바로 본문으로 시작합니다.</span><button class="btn" data-a="lead-on">${ico('plus')}짧은 답 넣기</button></div>`
    : `<section class="pan wcard ansbox" style="margin:8px 0 20px">
      <div class="wh" style="font-size:13px;color:var(--fg3);justify-content:space-between"><span>짧은 답 <small style="font-weight:400;font-size:12px">글 맨 위 상자 · 선택</small></span><button class="btn" data-a="lead-off">${ico('minus')}짧은 답 빼기</button></div>
      ${ceHTML('lead', P.lead_runs?.length ? P.lead_runs : P.lead ? [{ text: P.lead }] : [], '몇 월에 가면 되는지, 가도 되는지 한두 문장으로 답합니다.', 'aria-label="짧은 답"')}
      ${P.facts_off ? `<div class="ansoff"><span class="hint">숫자 칸을 뺐습니다.</span><button class="btn" data-a="facts-on">${ico('plus')}숫자 칸 넣기</button></div>`
      : `<details class="facts"${P.facts.length ? ' open' : ''}><summary>숫자 칸 3개 <small>선택 · 비우면 서버가 채움</small></summary><div class="row2" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-top:8px">${facts.map((F, i) => `
        <div class="fld fact" style="gap:4px">${ceHTML('fact', fr(F, 'label'), '칸 이름', `data-i="${i}" data-ff="label" aria-label="숫자 칸 ${i + 1} 이름"`)}${ceHTML('fact', fr(F, 'value'), '값', `data-i="${i}" data-ff="value" aria-label="숫자 칸 ${i + 1} 값"`)}${ceHTML('fact', fr(F, 'sub'), '아래 글', `data-i="${i}" data-ff="sub" aria-label="숫자 칸 ${i + 1} 아래 글"`)}</div>`).join('')}</div>
      <p class="wnote">숫자 칸 3개를 비우면 서버가 월별 기록으로 채웁니다(가장 좋은 달·가장 어려운 달·1년 평균).</p></details>
      <button class="btn" data-a="facts-off" style="justify-self:start">${ico('minus')}숫자 칸 빼기</button>`}
    </section>`;
  H.innerHTML = `
    <textarea class="title-in" rows="1" data-pf="title" placeholder="${S.lang === 'en' ? 'Title' : '제목'}" aria-label="제목">${esc(P.title)}</textarea>
    ${box}`;
  grow($('.title-in'));
}
const grow = t => { if (!t) return; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };

/* ---------------- 블록 그리기 ---------------- */
function drawBlocks(focusK, caret) {
  const box = $('#blocks'); if (!box) return;
  box.innerHTML = '';
  blocks().forEach((b, i) => box.append(blockEl(b, i)));
  markErrors(); if (SEL.keys.size || SEL.mode) drawSel();
  if (focusK) focusBlock(focusK, caret);
}
function blockEl(B, i) {
  const n = blocks().length;
  const wrap = el(`<div class="blk b-${B.type === 'heading' ? 'h' + B.level : B.type}${B.type === 'image' ? ' sz-' + (B.size || 'body') : ''}${S.cur === B._k ? ' cur' : ''}" data-k="${B._k}">
    <button class="hdl" draggable="true" aria-label="끌어서 옮기기" title="끌어서 옮기기">${ico('dots-six-vertical')}</button>
    <div class="body"></div>
    <div class="ops pan" role="toolbar" aria-label="블록 도구">
      ${['paragraph', 'heading', 'quote', 'note', 'list'].includes(B.type) ? `<button class="ib" data-op="convert" aria-label="블록 바꾸기" title="블록 바꾸기">${ico('swap')}</button>` : ''}
      <button class="ib" data-op="up" aria-label="위로" ${i === 0 ? 'disabled' : ''}>${ico('arrow-up')}</button>
      <button class="ib" data-op="down" aria-label="아래로" ${i === n - 1 ? 'disabled' : ''}>${ico('arrow-down')}</button>
      <button class="ib" data-op="dup" aria-label="복제">${ico('copy')}</button>
      <button class="ib" data-op="select" aria-label="여러 개 선택" title="여러 개 선택">${ico('check-square')}</button>
      <button class="btn danger" data-op="del" aria-label="블록 지우기">${ico('trash')}<span>지우기</span></button>
    </div></div>`);
  const body = wrap.querySelector('.body');
  const t = B.type;
  if (t === 'paragraph') body.innerHTML = ceHTML('runs', B.runs, i === 0 ? "글을 쓰십시오. '/' 로 블록 고르기" : "글 또는 '/'");
  else if (t === 'heading') body.innerHTML = ceHTML('text', B.text ? [{ text: B.text }] : [], B.level === 2 ? '소제목' : '작은 소제목');
  else if (t === 'quote') body.innerHTML = ceHTML('runs', B.runs, '인용할 말') + `<input class="inp cite" data-bf="cite" value="${esc(B.cite || '')}" placeholder="누가 한 말·어디 글(선택)" aria-label="인용 출처">`;
  else if (t === 'list') {
    const tag = B.style === 'number' ? 'ol' : 'ul';
    body.innerHTML = `<div class="seg ltype" role="radiogroup" aria-label="목록 모양"><button type="button" data-bv="style:bullet" class="${B.style !== 'number' ? 'on' : ''}">${ico('list-bullets')}점</button><button type="button" data-bv="style:number" class="${B.style === 'number' ? 'on' : ''}">${ico('list-numbers')}번호</button></div>
      <${tag} class="items">${(B.items.length ? B.items : [[]]).map((it, j) => `<li>${ceHTML('item', it, '목록 항목', `data-i="${j}"`)}</li>`).join('')}</${tag}>`;
    if (!B.items.length) B.items = [[]];
  } else if (t === 'divider') body.innerHTML = '<hr aria-label="구분선">';
  else if (t === 'note') {
    body.innerHTML = `<section class="pan wcard"><div class="wh">${ico('chat-circle-text')}한마디 <small style="font-weight:400;font-size:12px;color:var(--fg3)">운영자 말 · 없어도 됨</small></div>${ceHTML('runs', B.runs, '예) 프리다이버라면 이 수온엔 5mm를 챙기십시오.')}<p class="wnote nh"></p></section>`;
  } else if (t === 'table') body.append(tableBody(B));
  else if (t === 'image') body.append(imageBody(B));
  else if (['graph', 'widget', 'checklist', 'places'].includes(t)) body.append(widgetBody(B));
  else body.innerHTML = `<div class="hint">알 수 없는 블록(${esc(t)}) · 서버가 건너뜁니다.</div>`;
  return wrap;
}

function tableBody(B) {
  const cols = Math.max(B.header.length, ...B.rows.map(r => r.length), 1);
  B.header = Array.from({ length: cols }, (_, c) => B.header[c] || '');
  B.rows = B.rows.map(r => Array.from({ length: cols }, (_, c) => r[c] || ''));
  const w = el(`<div class="pan wcard">
    <div class="wh">${ico('table')}표</div>
    <input class="inp" data-bf="caption" value="${esc(B.caption || '')}" placeholder="표 제목(위에 보임)" aria-label="표 제목">
    <div class="seg" role="radiogroup" aria-label="표 모양">${[['plain', '기본'], ['band', '판정 색'], ['bars', '막대']].map(([k, n]) => `<button type="button" data-bv="style:${k}" class="${(B.style || 'plain') === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div class="tw"><table><tbody>
      <tr>${B.header.map((v, c) => `<td>${ceHTML('cell', cellRuns(v), '머리칸', `data-r="-1" data-c="${c}"`)}</td>`).join('')}</tr>
      ${B.rows.map((row, r) => `<tr>${row.map((v, c) => `<td>${ceHTML('cell', cellRuns(v), '', `data-r="${r}" data-c="${c}"`)}</td>`).join('')}</tr>`).join('')}
    </tbody></table></div>
    <div class="tops"><button class="btn" data-tb="row+">${ico('plus')}줄</button><button class="btn" data-tb="row-" ${B.rows.length < 2 ? 'disabled' : ''}>${ico('minus')}줄</button><button class="btn" data-tb="col+" ${cols >= 12 ? 'disabled' : ''}>${ico('plus')}칸</button><button class="btn" data-tb="col-" ${cols < 2 ? 'disabled' : ''}>${ico('minus')}칸</button></div>
    <input class="inp" data-bf="note" value="${esc(B.note || '')}" placeholder="표 아래 설명(선택)" aria-label="표 아래 설명">
    <p class="wnote">판정 색 = 70 이상 적합색·45 이상 가능색 숫자 칸. 막대 = 첫 칸을 뺀 % 칸에 가는 막대.</p></div>`);
  return w;
}

function imageBody(B) {
  B.images = B.images || [];
  const sz = B.size || 'body', slots = sz === 'pair' ? 2 : 1;
  const w = el(`<div>
    <div class="seg szs" role="radiogroup" aria-label="사진 크기">${[['body', '본문 폭'], ['wide', '넓게'], ['pair', '두 장 나란히']].map(([k, n]) => `<button type="button" data-bv="size:${k}" class="${sz === k ? 'on' : ''}" aria-checked="${sz === k}" role="radio">${n}</button>`).join('')}</div>
    <div class="pics"></div>
    ${sz === 'pair' ? `<input class="inp" data-bf="caption" value="${esc(B.caption || '')}" placeholder="두 장 묶음 설명(선택)" aria-label="두 장 묶음 설명" style="margin-top:8px">` : ''}</div>`);
  const pics = w.querySelector('.pics');
  for (let i = 0; i < slots; i++) {
    const m = B.images[i];
    if (m && (m.key || m._local)) {
      const isCover = S.doc.cover?.key && S.doc.cover.key === m.key;
      pics.append(el(`<div class="pic" data-i="${i}">
        <div style="position:relative"><img src="${esc(imgUrl(m.key, m._local))}" alt="${esc(m.alt)}" style="object-position:${esc(m.focus || '50% 50%')}" draggable="false">
        ${m._up ? '<div class="up">올리는 중…</div>' : ''}${m._focusing ? `<div class="up" style="background:transparent;opacity:1;pointer-events:none">${ico('crosshair')}</div>` : ''}</div>
        <div class="prow2">
          <button class="btn" data-im="replace">${ico('arrows-clockwise')}사진 바꾸기</button>
          <button class="btn" data-im="cover" ${!m.key ? 'disabled' : ''}>${ico(isCover ? 'check-circle' : 'star')}${isCover ? '<span class="cover-on">대표 사진</span>' : '대표 사진으로'}</button>
          <button class="btn${m._focusing ? ' on' : ''}" data-im="focus" aria-pressed="${!!m._focusing}">${ico('crosshair')}${m._focusing ? '사진을 누르면 초점' : '초점'}</button>
        </div>
        <div class="meta">
          <input class="inp${m.alt ? '' : ' err'}" data-mf="alt" value="${esc(m.alt)}" placeholder="설명(필수) 예) 은하수 아래 선한 목자의 교회" aria-label="사진 설명(필수)">
          <input class="inp${m.credit ? '' : ' err'}" data-mf="credit" value="${esc(m.credit)}" placeholder="출처(필수) 예) Ken Cheung / Unsplash" aria-label="사진 출처(필수)">
          <span class="hint">글에는 "설명 · 사진 출처" 한 줄로 나갑니다.</span>
        </div></div>`));
    } else {
      pics.append(el(`<div class="pic" data-i="${i}"><div class="drop" data-drop="${i}">
        ${ico('image')}<div>사진을 여기로 끌어 놓거나 고르십시오${slots === 2 ? ` (${i + 1}번째)` : ''}<br><span class="hint">긴 변 2000px로 줄이고 위치 정보를 뺀 사본만 공개됩니다.</span></div>
        <div class="btns"><button class="btn" data-im="gallery">${ico('images')}갤러리</button><button class="btn" data-im="camera">${ico('camera')}카메라</button></div>
      </div></div>`));
    }
  }
  return w;
}

function placeName(id, map) { const s = map?.get(id); return s ? `${s.name}${s.area ? ' · ' + s.area : ''}` : id; }
function widgetBody(B) {
  const t = B.type;
  const head = { graph: [ico('chart-bar'), '우리 그래프', '월별 갈 만한 날 막대(지난 5년 기록). 서버가 data/climate.json 으로 그립니다.'],
    widget: [ico('gauge'), '판정 위젯', '이번 주 판정 카드. 글을 열 때마다 새로 계산합니다. PC 글 화면에서는 오른쪽 칸에 보입니다.'],
    checklist: [ico('first-aid-kit'), '가기 전 확인', '긴급 번호·가까운 응급실·큰 병원·공항·한국 공관(한국어만)·방문 규정을 서버가 장소 자료로 채웁니다.'],
    places: [ico('map-pin'), '관련 장소 카드', '비우면 글 정보의 관련 장소를 그대로 씁니다.'] }[t];
  const w = el(`<div class="pan wcard"><div class="wh">${head[0]}${head[1]}</div><div class="wbody"></div><p class="wnote">${head[2]}</p></div>`);
  const body = w.querySelector('.wbody');
  if (t === 'places') {
    body.append(placePicker({ multi: true, value: B.ids || [], onChange: ids => { B.ids = ids; changed(); } }));
    return w;
  }
  const pk = placePicker({ value: B.place ? [B.place] : [], onChange: ids => { B.place = ids[0] || ''; if (t !== 'checklist') fillActs(); changed(); if (t === 'graph') drawSpark(); } });
  body.append(pk);
  let actSel = null, spark = null;
  if (t !== 'checklist') {
    actSel = el(`<label class="fld"><span>종목</span><select class="inp" data-wf="act" aria-label="종목"></select></label>`);
    body.append(actSel);
    actSel.querySelector('select').addEventListener('change', e => { B.act = e.target.value; changed(); if (t === 'graph') drawSpark(); });
  }
  const fillActs = async () => {
    if (!actSel) return;
    const m = await spots(), acts = (m.get(B.place)?.acts || []).filter(a => ACTS[a]);
    if (B.act && !acts.includes(B.act)) acts.unshift(B.act);
    if (!B.act && acts.length) B.act = acts.includes(S.doc.act) ? S.doc.act : acts[0];
    actSel.querySelector('select').innerHTML = (acts.length ? '' : '<option value="">장소를 먼저 고르십시오</option>') + acts.map(a => `<option value="${a}" ${a === B.act ? 'selected' : ''}>${ACTS[a] || a}</option>`).join('');
  };
  fillActs();
  if (t === 'graph') {
    body.append(el(`<div class="row2"><label class="fld"><span>그래프 제목 <small>선택</small></span><input class="inp" data-bf="title" value="${esc(B.title || '')}" placeholder="비우면 서버 기본 제목"></label>
      <label class="fld"><span>칸 나누기</span><span class="seg"><button type="button" data-bv="half:" class="${B.half ? '' : 'on'}">달별 12칸</button><button type="button" data-bv="half:1" class="${B.half ? 'on' : ''}">보름별 24칸</button></span></label></div>`));
    spark = el('<div class="spk" aria-label="그래프 미리 보기"></div>'); body.append(spark);
  }
  const drawSpark = async () => {
    if (!spark) return;
    const c = await climate(), bins = c[B.place]?.a?.[B.act];
    if (!bins) { spark.innerHTML = `<p class="wnote">${B.place && B.act ? '이 장소·종목의 월별 기록이 없습니다. 서버도 그래프를 그리지 못합니다.' : ''}</p>`; return; }
    const v = B.half ? bins : monthsOf(bins), mx = Math.max(...v.filter(x => x != null)), best = v.indexOf(mx), top = Math.max(40, Math.ceil(mx / 10) * 10);
    spark.innerHTML = `<div style="display:grid;grid-template-columns:repeat(${v.length},1fr);gap:${B.half ? 2 : 4}px;align-items:end;height:56px">${v.map((x, i) => `<i style="display:block;height:${Math.max(3, (x || 0) / top * 100)}%;border-radius:3px 3px 0 0;background:var(--${band(x)});${i === best ? 'outline:2px solid var(--ink);outline-offset:1px' : 'opacity:.85'}"></i>`).join('')}</div>
      <p class="wnote" style="margin-top:6px">가장 좋은 시기 ${B.half ? `${Math.floor(best / 2) + 1}월 ${best % 2 ? '후반' : '전반'}` : `${best + 1}월`} ${mx}% · 편집기 미리 보기(색 = 70 이상 적합 · 45 이상 가능)</p>`;
  };
  drawSpark();
  if (t === 'checklist') {
    const ex = el(`<div class="fld"><span>더 넣을 줄 <small>선택 · 서버가 채운 줄 아래에 붙음</small></span><div class="exrows" style="display:grid;gap:8px"></div><button class="btn" data-ex="add" style="justify-self:start">${ico('plus')}줄 더하기</button></div>`);
    body.append(ex);
    const draw = () => {
      ex.querySelector('.exrows').innerHTML = (B.extra || []).map((x, i) => `<div class="pan" style="padding:8px;display:grid;gap:6px;box-shadow:none">
        <div style="display:flex;gap:6px"><select class="inp" data-ex="icon" data-i="${i}" aria-label="아이콘" style="width:auto">${EXTRA_ICONS.map(([k, n]) => `<option value="${k}" ${x.icon === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
        <input class="inp" data-ex="label" data-i="${i}" value="${esc(x.label)}" placeholder="이름(필수)" aria-label="이름"><button class="ib" data-ex="del" data-i="${i}" aria-label="줄 지우기">${ico('trash')}</button></div>
        <div class="row2"><input class="inp" data-ex="value" data-i="${i}" value="${esc(x.value)}" placeholder="값 예) 111" aria-label="값"><input class="inp" data-ex="desc" data-i="${i}" value="${esc(x.desc)}" placeholder="설명" aria-label="설명"></div></div>`).join('');
    };
    draw();
    ex.addEventListener('input', e => { const f = e.target.dataset.ex, i = +e.target.dataset.i; if (f && f !== 'add' && f !== 'del') { B.extra[i][f] = e.target.value; changed(); } });
    ex.addEventListener('change', e => { if (e.target.dataset.ex === 'icon') { B.extra[+e.target.dataset.i].icon = e.target.value; changed(); } });
    ex.addEventListener('click', e => {
      const b = e.target.closest('[data-ex]'); if (!b || b.tagName !== 'BUTTON') return;
      B.extra = B.extra || [];
      if (b.dataset.ex === 'add') B.extra.push({ icon: 'info', label: '', value: '', desc: '' });
      else if (b.dataset.ex === 'del') B.extra.splice(+b.dataset.i, 1);
      draw(); changed();
    });
  }
  return w;
}

/* 장소 고르기: 계약 GET places?q= 로 찾고, 이름은 data/spots.json 으로 보여 줌 */
function placePicker({ multi, value, onChange, main }) {
  let ids = [...value];
  const w = el(`<div class="fld pk"><span>${multi ? '장소' : '장소'}${main ? ' <small>첫째 = 주인공 장소(글 끝 GONOGO 링크)</small>' : ''}</span>
    <div class="tags"></div><input class="inp" type="search" placeholder="장소 이름으로 찾기" aria-label="장소 찾기" autocomplete="off"><div class="res pan" hidden></div></div>`);
  const tags = w.querySelector('.tags'), inp = w.querySelector('input'), res = w.querySelector('.res');
  const drawTags = async () => {
    const m = await spots();
    tags.innerHTML = ids.map((id, i) => `<span class="tag">${multi && main && i === 0 ? ico('star') + ' ' : ''}${esc(placeName(id, m))}${m.size && !m.has(id) ? ' <b style="color:var(--bad)">· 없는 id</b>' : ''}<button type="button" data-rm="${i}" aria-label="${esc(placeName(id, m))} 빼기">${ico('x')}</button></span>`).join('');
    inp.hidden = !multi && ids.length > 0;
  };
  drawTags();
  tags.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (!b) return; ids.splice(+b.dataset.rm, 1); drawTags(); onChange(ids); if (!multi) inp.focus(); });
  let T = 0, hi = -1, found = [];
  const search = async () => {
    const q = inp.value.trim(); if (!q) { res.hidden = true; return; }
    try { found = ((await api('places?q=' + encodeURIComponent(q))).places || []).filter(p => !ids.includes(p.id)); }
    catch (e) { found = []; }
    hi = found.length ? 0 : -1;
    res.innerHTML = found.length ? found.map((p, i) => `<button type="button" data-pick="${i}" class="${i === hi ? 'hi' : ''}"><b>${esc(p.name)}</b><small>${esc([p.region, (p.acts || []).map(a => ACTS[a] || a).join('·')].filter(Boolean).join(' · '))}</small></button>`).join('') : '<div class="none" style="padding:10px;font-size:13px;color:var(--fg3)">찾은 장소가 없습니다.</div>';
    res.hidden = false;
  };
  const pick = i => { const p = found[i]; if (!p) return; ids = multi ? [...ids, p.id] : [p.id]; inp.value = ''; res.hidden = true; SPOTS?.then(m => { if (!m.has(p.id)) m.set(p.id, { id: p.id, name: p.name, acts: p.acts }); }); drawTags(); onChange(ids); };
  inp.addEventListener('input', () => { clearTimeout(T); T = setTimeout(search, 200); });
  inp.addEventListener('keydown', e => {
    if (res.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); hi = (hi + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % Math.max(1, found.length); res.querySelectorAll('button').forEach((b, i) => b.classList.toggle('hi', i === hi)); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(hi); }
    else if (e.key === 'Escape') { res.hidden = true; }
  });
  res.addEventListener('mousedown', e => e.preventDefault());
  res.addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) pick(+b.dataset.pick); });
  inp.addEventListener('blur', () => setTimeout(() => { res.hidden = true; }, 150));
  return w;
}

/* ---------------- 오른쪽 글 정보 ---------------- */
function drawSide() {
  const D = S.doc, P = panel(), side = $('#side'); if (!side) return;
  const metaRow = l => {
    if (!D[l]) return '';
    const m = S.meta[l] || {}, st = m.state || 'draft', cls = st === 'unpublished' ? 'draft' : st;
    return `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:13px"><b style="min-width:44px">${LANG_T[l]}</b><span class="chip st-${cls}">${STATE_T[st]}${(st === 'published' || st === 'scheduled') && m.pub ? ' · ' + ymdhm(m.pub).slice(5) : ''}</span>${m.changed && ['published', 'scheduled'].includes(st) ? '<span class="chip line">발행본과 다름</span>' : ''}</div>`;
  };
  const cov = D.cover;
  side.innerHTML = `
    <div class="shd"><b>글 정보</b><button class="ib flat" data-a="side-close" aria-label="닫기">${ico('x')}</button></div>
    <div class="sec">
      <h3>상태</h3>${metaRow('ko')}${metaRow('en')}
      <div class="hint">만든 사람: ${byClaude(S.by) ? 'Claude 초안' : '운영자'}</div>
    </div>
    <div class="sec">
      <h3>점검 <span class="cnt" id="chkn"></span></h3><ul class="chk" id="chk"></ul>
    </div>
    <div class="sec">
      <h3>기본</h3>
      <label class="fld" data-field="slug"><span>주소(slug) <small>소문자·숫자·하이픈 3~80자 · 두 언어 같음</small></span><input class="inp" data-df="slug" value="${esc(D.slug)}" autocapitalize="off" spellcheck="false" inputmode="url"><span class="hint" id="slugh"></span></label>
      <button class="btn" data-a="slug-from" style="justify-self:start">${ico('magic-wand')}영어 제목으로 주소 만들기</button>
      <div class="fld"><span>종류</span><div class="seg" role="radiogroup" aria-label="종류" style="flex-wrap:wrap">${TYPES.map(([k, n]) => `<button type="button" data-dv="type:${k}" class="${D.type === k ? 'on' : ''}" aria-checked="${D.type === k}" role="radio">${n}</button>`).join('')}</div></div>
      <label class="fld"><span>종목 <small>칩 점 색·새 글 알림 주제</small></span><select class="inp" data-df="act"><option value="">고르지 않음</option>${Object.entries(ACTS).map(([k, n]) => `<option value="${k}" ${D.act === k ? 'selected' : ''}>${n}</option>`).join('')}<option value="nogo" ${D.act === 'nogo' ? 'selected' : ''}>갈 수 없는 곳(NO-GO)</option></select></label>
      <div id="pkmain"></div>
    </div>
    <div class="sec" data-field="cover">
      <h3>대표 사진</h3>
      ${cov ? `<img src="${esc(imgUrl(cov.key))}" alt="" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:8px;background:var(--cell);object-position:${esc(cov.focus || '50% 50%')}">
        <label class="fld"><span>설명 · 한국어 <small>필수</small></span><input class="inp${cov.alt?.ko ? '' : ' err'}" data-cv="alt.ko" value="${esc(cov.alt?.ko || '')}"></label>
        ${D.en ? `<label class="fld"><span>설명 · 영어 <small>필수</small></span><input class="inp${cov.alt?.en ? '' : ' err'}" data-cv="alt.en" value="${esc(cov.alt?.en || '')}"></label>` : ''}
        <label class="fld"><span>출처 <small>필수</small></span><input class="inp${cov.credit ? '' : ' err'}" data-cv="credit" value="${esc(cov.credit || '')}"></label>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-a="cover-pick">${ico('images')}다른 사진</button><button class="btn" data-a="cover-off">${ico('x')}대표 사진 빼기</button></div>`
      : `<p class="hint" style="margin:0">본문 사진의 '대표 사진으로' 를 누르거나 여기서 고릅니다. 비우면 목록·공유 그림이 그래프로 나갑니다.</p><button class="btn" data-a="cover-pick" style="justify-self:start">${ico('images')}대표 사진 고르기</button>`}
    </div>
    <div class="sec">
      <h3>${LANG_T[S.lang]} 판 정보</h3>
      <label class="fld" data-field="summary"><span>요약 <small>목록 요약·검색 설명 · 160자 안쪽 · 비우면 짧은 답이나 본문 첫 문단</small></span><textarea class="inp" data-pf="summary" rows="3">${esc(P.summary)}</textarea><span class="cnt" id="sumc"></span></label>
      <button class="btn" data-a="sum-from-lead" style="justify-self:start">${ico('arrow-down')}짧은 답에서 가져오기</button>
      <label class="fld"><span>장소 글 <small>목록 줄 아래 회색 · 비우면 첫 장소 이름</small></span><input class="inp" data-pf="place_label" value="${esc(P.place_label || '')}"></label>
      <label class="fld"><span>답 아래 줄 <small>비우면 기본 문구</small></span><textarea class="inp" data-pf="note_line" rows="2" placeholder="${esc(S.lang === 'en' ? 'Default line' : NOTE_LINE)}">${esc(P.note_line || '')}</textarea></label>
      <div class="fld"><span>출처 목록 <small>글 끝 번호 목록</small></span><div id="srcs" style="display:grid;gap:8px"></div><button class="btn" data-a="src-add" style="justify-self:start">${ico('plus')}출처 더하기</button></div>
    </div>
    <div class="sec">
      <h3>구글 검색 결과 미리보기</h3>
      <div class="pan serp" id="serp"></div><div class="serp-n" id="serpn"></div>
    </div>
    <div class="sec">
      <h3>기록</h3>
      <button class="btn" data-a="history" style="justify-self:start">${ico('clock-counter-clockwise')}저장 기록 보기 · 되돌리기</button>
      ${D.en ? `<button class="btn danger" data-a="en-del" style="justify-self:start">${ico('trash')}영어 판 지우기</button>` : ''}
      <button class="btn danger" data-a="post-del" style="justify-self:start">${ico('trash')}이 글 지우기</button>
    </div>`;
  $('#pkmain').append(placePicker({ multi: true, main: true, value: D.places, onChange: ids => { D.places = ids; changed(); } }));
  drawSources(); drawSerp(); slugHint();
}
function drawSources() {
  const box = $('#srcs'); if (!box) return; const P = panel();
  box.innerHTML = P.sources.map((s, i) => `<div style="display:grid;grid-template-columns:minmax(0,1fr) 40px;gap:6px;align-items:start">
    <div style="display:grid;gap:6px"><input class="inp" data-src="name" data-i="${i}" value="${esc(s.name)}" placeholder="자료 이름" aria-label="출처 ${i + 1} 이름"><input class="inp" data-src="url" data-i="${i}" value="${esc(s.url || '')}" placeholder="https://" inputmode="url" aria-label="출처 ${i + 1} 주소" style="font-size:13px"></div>
    <button class="ib" data-a="src-del" data-i="${i}" aria-label="출처 ${i + 1} 지우기">${ico('trash')}</button></div>`).join('') || '<span class="hint">출처가 없습니다(발행은 되지만 알림이 뜹니다).</span>';
}
/* 서버 sumOf() 와 같음: 요약 → (뺀 게 아니면) 짧은 답 → 본문 첫 문단, 160자 */
function sumOfP(P) {
  const cut = x => { x = String(x || '').replace(/\s+/g, ' ').trim(); return x.length > 160 ? x.slice(0, 158).replace(/\s+\S*$/, '') + '…' : x; };
  if (P.summary?.trim()) return P.summary;
  if (P.lead?.trim() && !P.lead_off) return cut(P.lead);
  const b = P.blocks.find(x => x.type === 'paragraph' && rtext(x.runs).trim());
  return b ? cut(rtext(b.runs)) : '';
}
let MEAS = null;
function textPx(s, font) { MEAS = MEAS || document.createElement('canvas').getContext('2d'); MEAS.font = font; return Math.round(MEAS.measureText(s).width); }
function drawSerp() {
  const box = $('#serp'); if (!box) return; const P = panel(), D = S.doc;
  const host = S.lang === 'en' ? 'getgonogo.com › en › blog' : 'gonogo.kr › blog';
  const t = P.title || '(제목 없음)', d = sumOfP(P);
  const tw = textPx(t, '20px Arial'), dw = textPx(d, '14px Arial');
  box.innerHTML = `<span class="u">${esc(host)} › ${esc(D.slug)}</span><span class="t">${esc(t)}</span><span class="d">${esc(d) || '<span style="color:var(--fg3)">요약도 본문도 없습니다.</span>'}</span>`;
  $('#serpn').innerHTML = `<span class="cnt${tw > 600 ? ' over' : ''}">제목 ${t.length}자 · ${tw}/600px${tw > 600 ? ' · 뒤가 잘림' : ''}</span><span class="cnt${dw > 920 ? ' over' : ''}">설명 ${d.length}자 · ${dw}/920px${dw > 920 ? ' · 뒤가 잘림' : ''}</span>`;
  const sc = $('#sumc'); if (sc) { const n = (P.summary || '').length; sc.textContent = `${n}/160자`; sc.classList.toggle('over', n > 160); }
}
function slugHint() {
  const h = $('#slugh'); if (!h) return; const ok = SLUG_RX.test(S.doc.slug);
  h.className = 'hint' + (ok ? '' : ' bad');
  h.textContent = ok ? `/blog/${S.doc.slug}/ · /en/blog/${S.doc.slug}/` : '소문자·숫자·하이픈만, 3~80자, 하이픈으로 시작·끝 안 됨';
  $('[data-df="slug"]')?.classList.toggle('err', !ok);
}

/* ---------------- 점검(발행 막는 것) ---------------- */
function localCheck(lang) {
  const D = S.doc, P = D[lang], probs = [];
  const add = (field, msg, block) => probs.push({ lang, field, msg, ...(block != null ? { block } : {}) });
  if (!SLUG_RX.test(D.slug)) add('slug', '주소(slug) 형식이 맞지 않습니다.');
  if (!P) return probs;
  if (!P.title.trim()) add('title', '제목이 비었습니다.');
  if (D.cover) { if (!D.cover.credit?.trim()) add('cover.credit', '대표 사진 출처가 비었습니다.'); if (!D.cover.alt?.[lang]?.trim()) add('cover.alt', '대표 사진 설명이 비었습니다.'); }
  P.blocks.forEach((b, i) => {
    if (HOLDN.test([b.runs, ...(b.items || [])].map(r => rtext(r || [])).join(' '))) add('hold', '임시로 적어 둔 글이 남아 있습니다. 지우거나 바꿔 주십시오.', i);
    if (b.type === 'image') {
      const n = (b.images || []).filter(m => m.key || m._local).length;
      if (b.size === 'pair' ? n !== 2 : n < 1) add('images', b.size === 'pair' ? '두 장 나란히는 사진 2장이 필요합니다.' : '사진이 없습니다.', i);
      (b.images || []).forEach((m, j) => { const w = b.size === 'pair' ? `${j + 1}번째 ` : ''; if (m._up) add('key', '사진을 올리는 중입니다.', i); if (!m.alt?.trim()) add('alt', `${w}사진 설명이 비었습니다.`, i); if (!m.credit?.trim()) add('credit', `${w}사진 출처가 비었습니다.`, i); });
    }
    if (['graph', 'widget', 'checklist'].includes(b.type) && !b.place) add('place', `${BLOCK_NAME[b.type]}의 장소가 비었습니다.`, i);
    if (['graph', 'widget'].includes(b.type) && b.place && !b.act) add('act', `${BLOCK_NAME[b.type]}의 종목이 비었습니다.`, i);
  });
  return probs;
}
const HOLDN = /발행 전에 운영자|운영자가 [^.]{0,20}채웁니다|한마디 자리|note goes here|to be (written|added) by the operator/i;   // 12-28 임시 글이 손님에게 나갈 뻔함
let CHK_T = 0;
function runChecks() {
  clearTimeout(CHK_T);
  CHK_T = setTimeout(() => {
    for (const l of ['ko', 'en']) S.problems[l] = S.doc?.[l] ? localCheck(l) : [];
    const list = $('#chk'); if (!list) return;
    const pr = S.problems[S.lang];
    $('#chkn').textContent = pr.length ? `막는 것 ${pr.length}` : '';
    $('#chkn').classList.toggle('over', !!pr.length);
    list.innerHTML = pr.length ? pr.map((p, i) => `<li class="no">${ico('warning-circle')}<button type="button" data-go="${i}">${esc(p.block != null ? `${p.block + 1}번째 블록 · ` : '')}${esc(p.msg)}</button></li>`).join('')
      : `<li class="ok">${ico('check-circle')}<span>${LANG_T[S.lang]} 판은 발행할 수 있습니다.</span></li>`;
    markErrors(); drawTabs();
  }, 250);
}
function markErrors() {
  const pr = S.problems[S.lang] || [];
  $$('#blocks .blk').forEach((b, i) => b.classList.toggle('err', pr.some(p => p.block === i && !['alt', 'credit'].includes(p.field)) && S.showErr));
  $$('#blocks .b-note').forEach(b => { const B = findBlock(b.dataset.k), empty = !rtext(B?.runs).trim(); b.querySelector('.wcard').style.borderColor = empty ? 'var(--bad)' : ''; const nh = b.querySelector('.nh'); if (nh) { nh.textContent = empty ? '비어 있으면 발행할 수 없습니다.' : ''; nh.className = 'wnote nh' + (empty ? ' hint bad' : ''); } });
}
function goProblem(p) {
  if (p.lang && p.lang !== S.lang && S.doc[p.lang]) { S.lang = p.lang; drawTabs(); drawHead(); drawBlocks(); drawSide(); runChecks(); }
  S.showErr = true; runChecks();
  closeSide();
  if (p.block != null) {
    const k = blocks()[p.block]?._k; const b = k && $(`.blk[data-k="${k}"]`);
    if (b) { b.scrollIntoView({ block: 'center', behavior: 'smooth' }); const f = b.querySelector(p.field === 'alt' ? '[data-mf="alt"]' : p.field === 'credit' ? '[data-mf="credit"]' : '.ce') || b.querySelector('.body input, .body select, .body button'); setTimeout(() => f?.focus({ preventScroll: true }), 300); setCur(k); }
    return;
  }
  if (p.field === 'note') {
    const nb = blocks().find(b => b.type === 'note');
    if (nb) return goProblem({ ...p, block: blocks().indexOf(nb), field: 'note-block' });
    insertBlock(newBlock('note'), blocks().length - 1, true); return;
  }
  const sel = { title: '.title-in', lead: '#head .ce[data-f="lead"]', summary: '[data-pf="summary"]', slug: '[data-df="slug"]', 'cover.credit': '[data-cv="credit"]', 'cover.alt': `[data-cv="alt.${p.lang || S.lang}"]` }[p.field];
  const f = sel && $(sel);
  if (f) { if (f.closest('.side')) openSide(); f.scrollIntoView({ block: 'center', behavior: 'smooth' }); setTimeout(() => f.focus({ preventScroll: true }), 300); }
}

/* ---------------- 블록 만들기·옮기기 ---------------- */
function newBlock(t) {
  const P0 = S.doc.places[0] || '', A0 = S.doc.act && S.doc.act !== 'nogo' ? S.doc.act : '';
  const b = {
    paragraph: { type: 'paragraph', runs: [] }, h2: { type: 'heading', level: 2, text: '' }, h3: { type: 'heading', level: 3, text: '' },
    quote: { type: 'quote', runs: [] }, bullet: { type: 'list', style: 'bullet', items: [[]] }, number: { type: 'list', style: 'number', items: [[]] },
    divider: { type: 'divider' }, table: { type: 'table', caption: '', header: ['', ''], rows: [['', ''], ['', '']], style: 'plain' },
    image: { type: 'image', size: 'body', images: [] }, graph: { type: 'graph', place: P0, act: A0 }, widget: { type: 'widget', place: P0, act: A0 },
    checklist: { type: 'checklist', place: P0, extra: [] }, places: { type: 'places', ids: [] }, note: { type: 'note', runs: [] },
  }[t];
  b._k = nk(); return b;
}
function insertBlock(b, afterIdx, focus = true) {
  const bl = blocks(); bl.splice(afterIdx + 1, 0, b); S.cur = b._k;
  drawBlocks(focus ? b._k : null, 0); changed();
  if (focus) $(`.blk[data-k="${b._k}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  return b;
}
function curIdx() { const i = idxOf(S.cur); return i < 0 ? blocks().length - 1 : i; }
function focusBlock(k, caret = 0) {
  const b = $(`.blk[data-k="${k}"]`); if (!b) return;
  setCur(k);
  const ce = b.querySelector('.ce');
  if (ce) { ce.focus({ preventScroll: true }); setCaret(ce, caret === 'end' ? rtext(parseCE(ce)).length : caret); keepCaret(); }
  else { const f = b.querySelector('input:not([type=file]), button.btn, select'); f?.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); }
}
function setCur(k) { if (S.cur === k && $(`.blk.cur[data-k="${k}"]`)) return; S.cur = k; $$('#blocks .blk').forEach(b => b.classList.toggle('cur', b.dataset.k === k)); }
function moveBlock(k, d) {
  const bl = blocks(), i = idxOf(k), j = i + d; if (i < 0 || j < 0 || j >= bl.length) return;
  [bl[i], bl[j]] = [bl[j], bl[i]]; drawBlocks(); setCur(k); changed();
  const e = $(`.blk[data-k="${k}"]`); e?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); e?.querySelector(`[data-op="${d < 0 ? 'up' : 'down'}"]`)?.focus({ preventScroll: true });
}
function delBlock(k) {
  const bl = blocks(), i = idxOf(k); if (i < 0) return;
  const [b] = bl.splice(i, 1);
  if (!bl.length) bl.push(newBlock('paragraph'));
  const nx = bl[Math.max(0, i - 1)]; drawBlocks(nx._k, 'end'); changed();
  toast(`${BLOCK_NAME[b.type] || '블록'}을 지웠습니다`, '되돌리기', () => { blocks().splice(i, 0, b); drawBlocks(b._k); changed(); });
}
function dupBlock(k) { const i = idxOf(k); const c = JSON.parse(JSON.stringify(blocks()[i])); c._k = nk(); insertBlock(c, i); }
function convertBlock(k, t) {
  const i = idxOf(k), B = blocks()[i];
  const runs = B.type === 'list' ? B.items.flatMap((it, j) => (j ? [{ text: '\n' }, ...it] : it)) : B.type === 'heading' ? (B.text ? [{ text: B.text }] : []) : B.runs || [];
  const n = newBlock(t);
  if (n.type === 'heading') n.text = rtext(runs).replace(/\n/g, ' ');
  else if (n.type === 'list') n.items = rtext(runs) ? rtext(runs).split('\n').map(x => (x ? [{ text: x }] : [])) : [[]];
  else n.runs = norm(runs);
  n._k = B._k; blocks()[i] = n; drawBlocks(n._k, 'end'); changed();
}

/* 블록 고르기 판(+ 단추·'/' 입력) */
let MENU_ST = null;
function openMenu({ anchor, after, replaceK, filter = '', convertK }) {
  closeMenu();
  const m = el(`<div class="menu pan" role="listbox" aria-label="블록 고르기"></div>`);
  document.body.append(m);
  MENU_ST = { m, after, replaceK, filter, convertK, hi: 0, items: [] };
  drawMenu();
  if (isPC() && anchor) {
    const r = anchor.getBoundingClientRect();
    const top = r.bottom + 6 + 300 > innerHeight ? Math.max(8, r.top - m.offsetHeight - 6) : r.bottom + 6;
    m.style.left = Math.min(innerWidth - 310, Math.max(8, r.left)) + 'px'; m.style.top = top + 'px';
  } else if (!replaceK) {
    m.insertAdjacentHTML('afterbegin', `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 8px"><b style="font-size:15px">블록 추가</b><button class="ib flat" data-mx aria-label="닫기">${ico('x')}</button></div>`);
  }
  m.addEventListener('mousedown', e => e.preventDefault());
  m.addEventListener('click', e => { if (e.target.closest('[data-mx]')) return closeMenu(); const b = e.target.closest('[data-mi]'); if (b) chooseMenu(+b.dataset.mi); });
  setTimeout(() => addEventListener('pointerdown', outMenu, true), 0);
}
function outMenu(e) { if (MENU_ST && !MENU_ST.m.contains(e.target)) closeMenu(); }
function closeMenu() { if (!MENU_ST) return; MENU_ST.m.remove(); MENU_ST = null; removeEventListener('pointerdown', outMenu, true); }
function drawMenu() {
  const M = MENU_ST, f = M.filter.trim().toLowerCase();
  M.items = MENU.filter(x => (!M.convertK || x.text) && (!f || (x.n + ' ' + x.k).toLowerCase().includes(f)));
  M.hi = Math.min(M.hi, Math.max(0, M.items.length - 1));
  const head = M.m.firstElementChild?.matches('div[style]') ? M.m.firstElementChild.outerHTML : '';
  M.m.innerHTML = head + (M.items.length ? M.items.map((x, i) => `<button type="button" class="mi${i === M.hi ? ' hi' : ''}" data-mi="${i}" role="option" aria-selected="${i === M.hi}">${ico(x.i)}<span><b>${x.n}</b>${x.d ? `<small>${x.d}</small>` : ''}</span></button>`).join('') : '<div class="none">맞는 블록이 없습니다.</div>');
}
function chooseMenu(i) {
  const M = MENU_ST, x = M?.items[i]; if (!x) return; closeMenu();
  if (M.convertK) return convertBlock(M.convertK, x.t);
  const b = newBlock(x.t);
  if (M.replaceK) { const j = idxOf(M.replaceK); blocks()[j] = b; drawBlocks(b._k); changed(); }
  else insertBlock(b, M.after ?? curIdx());
  if (x.t === 'image' && M.pickNow) setTimeout(() => pickFor(b._k, 0, 'gallery'), 50);
}

/* ---------------- 사진 ---------------- */
async function shrink(file, max = 2000) {
  let img;
  try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { img = await createImageBitmap(file); }
  const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  let q = 0.85, blob;
  do { blob = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); q -= 0.12; } while (blob && blob.size > 2.9e6 && q > 0.4);
  return { blob, w: c.width, h: c.height };
}
async function uploadInto(k, i, file) {
  const B = findBlock(k); if (!B) return;
  if (!/^image\//.test(file.type) && !/\.(heic|heif|jpe?g|png|webp)$/i.test(file.name || '')) return toast('사진 파일이 아닙니다');
  const old = B.images[i] || {};
  const m = { key: '', alt: old.alt || '', credit: old.credit || '', focus: old.focus, _local: URL.createObjectURL(file), _up: true };
  B.images[i] = m; redrawBlock(k);
  try {
    const { blob, w, h } = await shrink(file);
    const fd = new FormData(); fd.append('pub', blob, 'photo.jpg'); if (file.size < 30e6) fd.append('orig', file, file.name || 'original'); fd.append('w', w); fd.append('h', h);
    const r = await api('upload', { method: 'POST', form: fd });
    Object.assign(m, { key: r.key, w: r.w || w, h: r.h || h }); delete m._up;
    if (old.key && S.doc.cover?.key === old.key) Object.assign(S.doc.cover, { key: r.key, w: m.w, h: m.h });
    toast('사진을 올렸습니다');
  } catch (e) {
    delete m._up; m._failed = true; B.images[i] = old.key ? old : m; if (!old.key) B.images.splice(i, 1);
    toast('사진을 올리지 못했습니다 · ' + e.message);
  }
  redrawBlock(k); changed();
}
function redrawBlock(k) {
  const cur = $(`.blk[data-k="${k}"]`), B = findBlock(k); if (!cur || !B) return;
  const ae = document.activeElement, mf = ae?.dataset?.mf, pi = ae?.closest?.('.pic')?.dataset.i;
  const n = blockEl(B, idxOf(k)); cur.replaceWith(n); markErrors();
  if (mf && pi != null) n.querySelector(`.pic[data-i="${pi}"] [data-mf="${mf}"]`)?.focus({ preventScroll: true });
}
let PICK = null;
function pickFor(k, i, how) { PICK = { k, i }; const inp = $(how === 'camera' ? '#pickC' : '#pickG'); inp.value = ''; inp.click(); }
function filesInto(k, i, files) {
  const B = findBlock(k); if (!B || !files.length) return;
  files = files.filter(f => /^image\//.test(f.type) || /\.(heic|heif)$/i.test(f.name || ''));
  if (!files.length) return toast('사진 파일이 아닙니다');
  const slots = B.size === 'pair' ? 2 : 1;
  uploadInto(k, i, files[0]);
  let rest = files.slice(1);
  if (slots === 2 && rest.length && !(B.images[1 - i]?.key)) { uploadInto(k, 1 - i, rest[0]); rest = rest.slice(1); }
  let at = idxOf(k);
  for (const f of rest) { const nb = newBlock('image'); blocks().splice(++at, 0, nb); drawBlocks(); uploadInto(nb._k, 0, f); }
}
function imagesAt(afterIdx, files) {
  const b = newBlock('image'); blocks().splice(afterIdx + 1, 0, b); drawBlocks(); setCur(b._k); filesInto(b._k, 0, files);
}
function setCover(B, m) {
  const other = S.lang === 'ko' ? 'en' : 'ko', prev = S.doc.cover;
  S.doc.cover = { key: m.key, credit: m.credit || '', focus: m.focus, w: m.w, h: m.h, alt: { [S.lang]: m.alt || '', [other]: prev?.key === m.key ? prev.alt?.[other] || '' : '' } };
  drawSide(); drawBlocks(); runChecks(); changed(); toast('대표 사진으로 정했습니다');
}
function coverPicker() {
  const all = [];
  for (const l of ['ko', 'en']) for (const b of S.doc[l]?.blocks || []) if (b.type === 'image') for (const m of b.images || []) if (m.key && !all.some(x => x.key === m.key)) all.push(m);
  const d = dialog(`<h2>대표 사진 고르기<button class="ib flat" data-x aria-label="닫기">${ico('x')}</button></h2>
    ${all.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px">${all.map((m, i) => `<button type="button" data-ci="${i}" style="border:0;padding:0;background:none;border-radius:8px;overflow:hidden;min-height:40px${S.doc.cover?.key === m.key ? ';box-shadow:0 0 0 2px var(--ink)' : ''}"><img src="${esc(imgUrl(m.key))}" alt="${esc(m.alt)}" style="width:100%;aspect-ratio:4/3;object-fit:cover;display:block"></button>`).join('')}</div>` : '<p class="hint">본문에 올린 사진이 없습니다.</p>'}
    <div class="acts"><button class="btn" data-cu>${ico('upload-simple')}새 사진 올리기</button></div>`);
  d.root.addEventListener('click', e => { const b = e.target.closest('[data-ci]'); if (b) { setCover(null, all[+b.dataset.ci]); d.close(); } });
  d.root.querySelector('[data-cu]').onclick = () => {
    const inp = el('<input type="file" accept="image/*" hidden>'); document.body.append(inp);
    inp.onchange = async () => {
      const f = inp.files[0]; inp.remove(); if (!f) return; d.close(); toast('대표 사진을 올리는 중…');
      try { const { blob, w, h } = await shrink(f); const fd = new FormData(); fd.append('pub', blob, 'photo.jpg'); if (f.size < 30e6) fd.append('orig', f, f.name || 'original'); fd.append('w', w); fd.append('h', h); const r = await api('upload', { method: 'POST', form: fd }); setCover(null, { key: r.key, w: r.w || w, h: r.h || h, alt: '', credit: '' }); }
      catch (e) { toast('사진을 올리지 못했습니다 · ' + e.message); }
    };
    inp.click();
  };
}

/* ---------------- 글자 서식 ---------------- */
function fmt(kind, val) {
  const L = S.lastSel;
  if (!L || !L.el.isConnected) return toast('바꿀 글자를 먼저 고르십시오');
  const c = ctx(L.el);
  if (c.plain) return toast('소제목은 글자 서식을 쓰지 않습니다');
  let { s, e } = L;
  if (kind === 'link' && val === undefined) return linkDlg();
  if (s === e) return toast('바꿀 글자를 먼저 고르십시오');
  const [a, m, b] = slice3(c.get(), s, e);
  if (['bold', 'italic', 'underline'].includes(kind)) { const all = m.every(r => r[kind]); m.forEach(r => { if (all) delete r[kind]; else r[kind] = true; }); }
  else if (kind === 'color') m.forEach(r => { if (val) r.color = val; else delete r.color; });
  else if (kind === 'link') m.forEach(r => { if (val) r.link = val; else delete r.link; });
  else if (kind === 'clear') m.forEach(r => ATTRS.forEach(k => delete r[k]));
  const nr = norm([...a, ...m, ...b]); c.set(nr); fillCE(L.el, nr);
  L.el.focus({ preventScroll: true }); setCaret(L.el, s, e); S.lastSel = { el: L.el, s, e }; changed(); syncFmt();
}
function linkDlg() {
  const L = S.lastSel; if (!L || L.s === L.e) return toast('링크를 걸 글자를 먼저 고르십시오');
  const c = ctx(L.el), [, m] = slice3(c.get(), L.s, L.e), cur = m.find(r => r.link)?.link || '';
  const d = dialog(`<h2>링크</h2><label class="fld"><span>주소 <small>/p/tekapo/ 같은 사이트 안 주소 또는 https://</small></span><input class="inp" id="lk" value="${esc(cur)}" placeholder="/p/장소id/ 또는 https://" inputmode="url" autocapitalize="off" spellcheck="false" autofocus></label><span class="hint" id="lkh"></span>
    <div class="acts">${cur ? '<button class="btn danger" data-un>링크 빼기</button>' : ''}<button class="btn" data-x>취소</button><button class="btn" data-ok>넣기</button></div>`);
  const ok = () => {
    const v = $('#lk').value.trim();
    if (!/^\/(?!\/)/.test(v) && !/^https:\/\/[^\s"'<>]+$/.test(v)) { $('#lkh').textContent = '/ 로 시작하는 사이트 안 주소나 https:// 주소만 됩니다.'; $('#lkh').className = 'hint bad'; return; }
    d.close(); S.lastSel = L; fmt('link', v);
  };
  d.root.querySelector('[data-ok]').onclick = ok;
  $('#lk').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } });
  d.root.querySelector('[data-un]')?.addEventListener('click', () => { d.close(); S.lastSel = L; fmt('link', ''); });
}
function syncFmt() {
  const L = S.lastSel; let at = {};
  if (L && L.el.isConnected && !ctx(L.el).plain) {
    const runs = ctx(L.el).get();
    if (L.s === L.e) at = attrsAt(runs, L.s);
    else { const [, m] = slice3(runs, L.s, L.e); for (const k of ['bold', 'italic', 'underline']) at[k] = m.length && m.every(r => r[k]); const cs = [...new Set(m.map(r => r.color || ''))]; at.color = cs.length === 1 ? cs[0] : null; at.link = m.some(r => r.link); }
  }
  for (const k of ['bold', 'italic', 'underline', 'link']) $$(`[data-fmt="${k}"]`).forEach(b => { b.classList.toggle('on', !!at[k]); b.setAttribute('aria-pressed', !!at[k]); });
  $$('[data-color]').forEach(b => b.classList.toggle('on', L ? (at.color ?? null) === b.dataset.color || (!at.color && at.color !== null && b.dataset.color === '') : false));
}
function insertText(ce, text) {
  const c = ctx(ce); const sel = caretOf(ce) || { s: rtext(c.get()).length, e: rtext(c.get()).length };
  const runs = parseCE(ce); const [a, , b] = slice3(runs, sel.s, sel.e);
  const nr = norm([...a, { ...attrsAt(runs, sel.s), text }, ...b]); c.set(nr); fillCE(ce, nr); setCaret(ce, sel.s + text.length); changed();
}

/* ---------------- 저장 ---------------- */
function setSv() {
  const sv = $('#sv'); if (!sv) return;
  sv.classList.toggle('bad', !!S.saveErr);
  sv.textContent = S.saveErr ? S.saveErr : S.saving ? '저장 중…' : S.dirty ? '고치는 중' : S.savedAt ? `저장됨 · ${hm(S.savedAt)}` : '';
}
let SAVE_T = 0;
function changed() {
  if (!S.doc) return;
  S.dirty = true; S.revDirty = true; S.saveErr = '';
  for (const l of ['ko', 'en']) if (S.meta[l]?.state === 'published' || S.meta[l]?.state === 'scheduled') S.meta[l].changed = true;
  backup(); setSv(); runChecks(); drawSerp();
  clearTimeout(SAVE_T);
  if (!S.firstChange) S.firstChange = Date.now();
  SAVE_T = setTimeout(autosave, Date.now() - S.firstChange > 10000 ? 0 : 2500);
}
let BK_T = 0;
function backup() { clearTimeout(BK_T); BK_T = setTimeout(() => { try { localStorage.setItem('blogedit:bk:' + S.id, JSON.stringify({ at: Date.now(), doc: strip(S.doc) })); } catch { /* 저장 공간 없음 */ } }, 800); }
function readBackup() { try { return JSON.parse(localStorage.getItem('blogedit:bk:' + S.id)); } catch { return null; } }
function clearBackup() { try { localStorage.removeItem('blogedit:bk:' + S.id); } catch { /* 없음 */ } }
async function autosave() {
  if (!S.doc || !S.dirty) return;
  if (S.saving) { S.again = true; return; }
  S.saving = true; S.dirty = false; S.firstChange = 0; setSv();
  const id = S.id;
  try {
    const r = await api(`posts/${encodeURIComponent(id)}/autosave`, { method: 'POST', body: { doc: strip(S.doc), base: S.base } });
    if (S.id !== id) return;
    S.base = r.updated; S.savedAt = r.updated || Date.now(); if (!S.dirty) clearBackup(); pvReload();
  } catch (e) { S.dirty = true; onSaveErr(e); }
  finally { S.saving = false; setSv(); if (S.again) { S.again = false; autosave(); } }
}
async function flush() { clearTimeout(SAVE_T); if (S.saving) await new Promise(r => { const t = setInterval(() => { if (!S.saving) { clearInterval(t); r(); } }, 80); }); if (S.dirty) await autosave(); return !S.dirty && !S.saveErr; }
async function saveRev(note = '') {
  if (!S.doc) return false;
  clearTimeout(SAVE_T);
  if (S.saving) await flush();
  S.saving = true; S.dirty = false; setSv();
  try {
    const r = await api(`posts/${encodeURIComponent(S.id)}`, { method: 'PUT', body: { doc: strip(S.doc), base: S.base, note } });
    S.base = r.updated; S.savedAt = r.updated || Date.now(); S.revDirty = false; S.lastRev = Date.now(); clearBackup(); pvReload();
    return true;
  } catch (e) { S.dirty = true; onSaveErr(e); return false; }
  finally { S.saving = false; setSv(); }
}
function onSaveErr(e) {
  if (e.status === 409) { S.saveErr = '다른 곳에서 먼저 저장함'; setSv(); return conflictDlg(e.data?.current); }
  S.saveErr = e.status === 401 || e.status === 403 ? '저장 안 됨 · 로그인 필요' : e.status ? `저장 안 됨 · ${e.message}` : '저장 안 됨 · 연결 확인';
  setSv();
  if (!e.status || e.status >= 500) { clearTimeout(SAVE_T); SAVE_T = setTimeout(autosave, 10000); }
}
let CONFLICT = false;
function conflictDlg(cur) {
  if (CONFLICT) return; CONFLICT = true;
  const d = dialog(`<h2>다른 곳에서 먼저 저장했습니다</h2>
    <p style="margin:0;font-size:15px;color:var(--fg2)">${cur ? `${byClaude(cur.by) ? 'Claude 초안 도구' : '다른 기기'}가 ${esc(ymdhm(cur.updated))}에 이 글을 저장했습니다.` : '이 글이 다른 곳에서 바뀌었습니다.'} 이 화면의 고친 내용은 이 기기에 따로 남겨 둡니다.</p>
    <div class="acts"><button class="btn" data-theirs>${ico('download-simple')}그쪽 내용 불러오기</button><button class="btn" data-mine>${ico('floppy-disk')}이 화면 내용으로 덮어쓰기</button></div>`, { onClose: () => { CONFLICT = false; } });
  d.root.querySelector('[data-theirs]').onclick = async () => { try { localStorage.setItem('blogedit:mine:' + S.id, JSON.stringify({ at: Date.now(), doc: strip(S.doc) })); } catch { /* 없음 */ } d.close(); S.dirty = false; S.saveErr = ''; clearBackup(); const p = (await api('posts/' + encodeURIComponent(S.id))).post; load(p); toast('그쪽 내용을 불러왔습니다'); };
  d.root.querySelector('[data-mine]').onclick = async () => {
    d.close(); S.saving = true; setSv();
    try { const r = await api(`posts/${encodeURIComponent(S.id)}`, { method: 'PUT', body: { doc: strip(S.doc), base: S.base, note: '덮어쓰기', force: true } }); S.base = r.updated; S.savedAt = r.updated; S.dirty = false; S.saveErr = ''; S.revDirty = false; clearBackup(); toast('이 화면 내용으로 저장했습니다'); }
    catch (e) { S.saveErr = '저장 안 됨 · ' + e.message; }
    finally { S.saving = false; setSv(); }
  };
}
setInterval(() => { if (S.view === 'edit' && S.revDirty && !S.saving && Date.now() - S.lastRev > 10 * 60e3) saveRev('자동 판(10분)'); }, 60e3);
addEventListener('pagehide', () => { if (S.view === 'edit' && S.dirty) fetch(API + `posts/${encodeURIComponent(S.id)}/autosave`, { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ doc: strip(S.doc), base: S.base }) }).catch(() => {}); });
addEventListener('beforeunload', e => { if (S.view === 'edit' && (S.dirty || S.saving)) { e.preventDefault(); e.returnValue = ''; } });

/* ---------------- 저장 기록 ---------------- */
async function historyDlg() {
  const d = dialog(`<h2>저장 기록<button class="ib flat" data-x aria-label="닫기">${ico('x')}</button></h2><p class="hint" style="margin:0">'저장'을 누를 때·발행 전·10분마다 판이 하나씩 남습니다. 자동 임시저장은 판을 남기지 않습니다.</p><ul class="lst2" id="revs"><li><div class="skel"></div></li></ul>`);
  if (S.revDirty) await saveRev('기록 보기 전');
  let revs = [];
  try { revs = (await api(`posts/${encodeURIComponent(S.id)}/revisions`)).revisions || []; } catch (e) { $('#revs').innerHTML = `<li class="hint bad">${esc(e.message)}</li>`; return; }
  $('#revs').innerHTML = revs.length ? revs.map((r, i) => `<li><div class="r"><span><b>${esc(ymdhm(r.created))}${i === 0 ? ' · 지금 판' : ''}</b><small>${byClaude(r.by) ? 'Claude 초안' : '운영자'}${r.note ? ' · ' + esc(r.note) : ''}${r.size ? ` · ${Math.round(r.size / 100) / 10}KB` : ''}</small></span><button class="btn" data-rev="${r.rev}">보기</button></div></li>`).join('') : '<li class="hint">아직 남은 판이 없습니다.</li>';
  d.root.addEventListener('click', async e => {
    const b = e.target.closest('[data-rev]'); if (!b) return;
    const rev = b.dataset.rev; b.disabled = true;
    try {
      const r = await api(`posts/${encodeURIComponent(S.id)}/revisions/${rev}`); const doc = r.doc || {};
      const P = doc[S.lang] || doc.ko || {};
      const text = (P.blocks || []).filter(x => x.runs || x.text).slice(0, 4).map(x => esc(x.text || rtext(x.runs)).slice(0, 140)).join('<br>');
      const d2 = dialog(`<h2>${esc(ymdhm(r.created))} 판<button class="ib flat" data-x aria-label="닫기">${ico('x')}</button></h2>
        <div class="pan" style="padding:12px;display:grid;gap:6px;box-shadow:none"><b style="font-size:15px">${esc(P.title || '(제목 없음)')}</b><span class="hint">블록 ${(P.blocks || []).length}개 · 사진 ${(P.blocks || []).filter(x => x.type === 'image').length}개 · 영어 판 ${doc.en ? '있음' : '없음'}</span><p style="margin:0;font-size:13px;color:var(--fg2);line-height:1.6">${text || '글 없음'}</p></div>
        <p class="hint" style="margin:0">되돌리면 지금 초안이 이 판으로 바뀝니다. 지금 내용도 판으로 남아 있어 다시 돌아올 수 있습니다. 발행본은 그대로입니다.</p>
        <div class="acts"><button class="btn" data-x>닫기</button><button class="btn" data-restore>${ico('arrow-counter-clockwise')}이 판으로 되돌리기</button></div>`);
      d2.root.querySelector('[data-restore]').onclick = async () => {
        try {
          await flush();
          const x = await api(`posts/${encodeURIComponent(S.id)}/revisions/${rev}/restore`, { method: 'POST', body: { base: S.base } });
          d2.close(); d.close(); const p = (await api('posts/' + encodeURIComponent(S.id))).post; load(p); S.base = x.updated || p.updated; S.lastRev = Date.now(); toast(`${ymdhm(r.created)} 판으로 되돌렸습니다`);
        } catch (er) { if (er.status === 409) { d2.close(); d.close(); onSaveErr(er); } else toast(er.message); }
      };
    } catch (er) { toast(er.message); }
    finally { b.disabled = false; }
  });
}

/* ---------------- 미리보기 ----------------
   네이버 편집기처럼 [모바일 │ 태블릿 │ PC] 세 폭(390 · 820 · 1280, 칸보다 넓으면 비율 줄임) + 다크·라이트.
   PC 는 편집 화면 오른쪽에 붙어 열리고 자동 저장 때마다 다시 그림, 폰은 전체 화면. 고른 폭·모드는 기억(blogedit:pv). */
const PVW = { mobile: 390, tablet: 820, pc: 1280 };
const PV = { open: false, dev: 'mobile', theme: '', lang: 'ko', T: 0 };
try { const v = JSON.parse(localStorage.getItem('blogedit:pv')); if (v && PVW[v.dev]) PV.dev = v.dev; if (v && ['light', 'dark'].includes(v.theme)) PV.theme = v.theme; } catch { /* 기억 없음 */ }
const pvTheme = () => PV.theme || (document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
function pvSize() {
  const pv = $('.pv'); if (!pv) return;
  const stage = pv.querySelector('.stage'), fr = pv.querySelector('.frame'), ifr = pv.querySelector('iframe');
  const W = PVW[PV.dev], pad = PV.dev === 'mobile' ? 16 : 0, avail = stage.clientWidth - 32, k = Math.min(1, avail / (W + pad)), H = stage.clientHeight - 32;
  ifr.style.width = W + 'px'; ifr.style.height = Math.round(H / k - pad) + 'px';
  fr.className = 'frame f-' + PV.dev;
  fr.style.transform = k < 1 ? `scale(${k})` : ''; fr.style.marginBottom = k < 1 ? `${-Math.round(H / k * (1 - k))}px` : '';
  fr.style.marginLeft = fr.style.marginRight = k < 1 ? `${-Math.round((W + pad) * (1 - k) / 2)}px` : '';
  pv.querySelector('.pvk').textContent = k < 1 ? `${W}px · ${Math.round(k * 100)}%` : `${W}px`;
}
function pvTheme2Frame() { try { const d = $('.pv iframe')?.contentDocument; if (d?.documentElement) { d.documentElement.dataset.theme = pvTheme(); d.documentElement.style.colorScheme = pvTheme(); } } catch { /* 다른 출처 */ } }
async function pvLoad() {
  const ifr = $('.pv iframe'); if (!ifr || !S.id) return;
  pvSize();
  const y = (() => { try { return ifr.contentWindow.scrollY; } catch { return 0; } })();
  try {
    const html = await api(`preview/${encodeURIComponent(S.id)}?lang=${PV.lang}&view=post&dev=${PV.dev === 'pc' ? 'pc' : 'phone'}&theme=${pvTheme()}`);
    ifr.onload = () => { pvTheme2Frame(); try { ifr.contentWindow.scrollTo(0, y); } catch { /* 없음 */ } };
    ifr.srcdoc = String(html).replace(/<html([^>]*)>/i, (m, a) => /data-theme/.test(a) ? m : `<html${a} data-theme="${pvTheme()}">`);
  } catch (e) { ifr.srcdoc = `<p style="font:15px sans-serif;padding:24px">미리보기를 불러오지 못했습니다 · ${esc(e.message)}</p>`; }
}
function pvReload() { if (PV.open) { clearTimeout(PV.T); PV.T = setTimeout(pvLoad, 300); } }
function pvClose() { $('.pv')?.remove(); PV.open = false; document.body.classList.remove('pv-open'); removeEventListener('resize', pvSize); }
async function preview() {
  if (PV.open) return pvClose();
  await flush();
  const langs = ['ko', 'en'].filter(l => S.doc[l]);
  PV.lang = S.lang; PV.open = true;
  const save = () => { try { localStorage.setItem('blogedit:pv', JSON.stringify({ dev: PV.dev, theme: PV.theme })); } catch { /* 저장 못 함 */ } };
  const pv = el(`<div class="pv" role="dialog" aria-label="미리보기">
    <div class="pvbar"><button class="ib flat" data-x aria-label="미리보기 닫기">${ico('x')}</button><b>미리보기 <small class="pvk"></small></b>
      <div class="seg" data-g="dev" role="radiogroup" aria-label="화면 폭">${[['mobile', '모바일', 'device-mobile'], ['tablet', '태블릿', 'device-tablet'], ['pc', 'PC', 'desktop']].map(([k, n, i]) => `<button type="button" role="radio" data-v="${k}" class="${k === PV.dev ? 'on' : ''}" aria-checked="${k === PV.dev}">${ico(i)}<span>${n}</span></button>`).join('')}</div>
      ${langs.length > 1 ? `<div class="seg" data-g="lang">${langs.map(l => `<button type="button" data-v="${l}" class="${l === PV.lang ? 'on' : ''}">${l === 'ko' ? '한국어' : 'EN'}</button>`).join('')}</div>` : ''}
      <button class="ib flat" data-pt aria-label="미리보기 다크·라이트 바꾸기">${ico(pvTheme() === 'dark' ? 'moon' : 'sun')}</button></div>
    <div class="stage"><div class="frame"><iframe title="글 미리보기"></iframe></div></div></div>`);
  document.body.append(pv);
  if (isPC()) document.body.classList.add('pv-open');
  pv.addEventListener('click', e => {
    if (e.target.closest('[data-x]')) return pvClose();
    if (e.target.closest('[data-pt]')) { PV.theme = pvTheme() === 'dark' ? 'light' : 'dark'; save(); pv.querySelector('[data-pt] .ph').className = 'ph ph-' + (PV.theme === 'dark' ? 'moon' : 'sun'); pvTheme2Frame(); return; }
    const b = e.target.closest('.seg [data-v]'); if (!b) return;
    const g = b.parentNode.dataset.g; b.parentNode.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
    if (g === 'lang') PV.lang = b.dataset.v; else { PV.dev = b.dataset.v; save(); }
    pvLoad();
  });
  addEventListener('resize', pvSize);
  pvLoad();
}
addEventListener('keydown', e => { if (e.key === 'Escape' && PV.open && !$('.scrim')) pvClose(); });

/* ---------------- 발행 ---------------- */
async function publishDlg() {
  const langs = ['ko', 'en'].filter(l => S.doc[l]);
  S.showErr = true; runChecks();
  const ok = await saveRev('발행 전 저장');
  if (!ok && S.saveErr) return toast('저장이 안 돼 발행할 수 없습니다 · ' + S.saveErr);
  const res = {};
  await Promise.all(langs.map(async l => {
    const loc = localCheck(l);
    try { const r = await api(`check/${encodeURIComponent(S.id)}`, { method: 'POST', body: { lang: l } }); res[l] = { problems: mergeProbs(loc, r.problems || []), warnings: r.warnings || [] }; }
    catch { res[l] = { problems: loc, warnings: [] }; }
  }));
  const now = new Date(Date.now() + 3600e3), def = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:00`;
  const row = l => {
    const m = S.meta[l] || {}, st = m.state || 'draft', R = res[l], np = R.problems.length;
    return `<div class="pan" style="padding:12px;display:grid;gap:8px;box-shadow:none">
      <label style="display:flex;gap:10px;align-items:center;min-height:40px;font-size:15px;font-weight:700"><input type="checkbox" data-pl="${l}" ${np ? 'disabled' : l === S.lang || st === 'published' ? 'checked' : ''} style="width:22px;height:22px;accent-color:var(--ink)">${LANG_T[l]} 판
        <span class="chip st-${st === 'unpublished' ? 'draft' : st}">${STATE_T[st]}${m.pub && st !== 'draft' && st !== 'unpublished' ? ' · ' + ymdhm(m.pub).slice(5) : ''}</span>${m.changed && ['published', 'scheduled'].includes(st) ? '<span class="chip line">발행본과 다름</span>' : ''}</label>
      ${np ? `<ul class="probs">${R.problems.map((p, i) => `<li><button type="button" data-pg="${l}:${i}">${ico('warning-circle')}<span>${p.block != null ? `${p.block + 1}번째 블록 · ` : ''}${esc(p.msg)}</span></button></li>`).join('')}</ul>` : ''}
      ${R.warnings.length ? `<ul class="probs">${R.warnings.map(w => `<li><button type="button" class="warnrow" disabled style="opacity:1;cursor:default">${ico('info')}<span>${esc(w.msg)}</span></button></li>`).join('')}</ul>` : ''}
      ${st === 'published' || st === 'scheduled' ? `<button class="btn danger" data-unpub="${l}" style="justify-self:start">${ico('eye-slash')}${st === 'scheduled' ? '예약 취소' : '발행 취소(공개에서 내림)'}</button>` : ''}
    </div>`;
  };
  const d = dialog(`<h2>발행<button class="ib flat" data-x aria-label="닫기">${ico('x')}</button></h2>
    ${langs.map(row).join('')}
    <div class="fld"><span>언제</span><div class="seg" data-g="when"><button type="button" data-w="now" class="on">지금 발행</button><button type="button" data-w="at">예약</button></div>
      <input class="inp" type="datetime-local" id="pubat" value="${def}" hidden aria-label="예약 발행 시각"><span class="hint" id="pubath"></span></div>
    <div class="acts"><button class="btn" data-x>취소</button><button class="btn-ink" data-go>${ico('paper-plane-tilt')}발행하기</button></div>`);
  let when = 'now';
  const R = d.root, go = R.querySelector('[data-go]');
  const upd = () => {
    const sel = $$('[data-pl]:checked', R).map(x => x.dataset.pl);
    go.disabled = !sel.length; go.style.opacity = sel.length ? '' : '.45';
    go.lastChild.textContent = when === 'at' ? '예약하기' : '발행하기';
    if (when === 'at') { const t = new Date($('#pubat').value).getTime(); $('#pubath').textContent = t > Date.now() ? `${ymdhm(t)}부터 공개·사이트맵·알림` : '지금보다 뒤 시각을 고르십시오'; $('#pubath').className = 'hint' + (t > Date.now() ? '' : ' bad'); }
    else $('#pubath').textContent = '';
  };
  upd();
  R.addEventListener('change', upd); R.addEventListener('input', upd);
  R.addEventListener('click', async e => {
    const w = e.target.closest('[data-w]');
    if (w) { when = w.dataset.w; w.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === w)); $('#pubat').hidden = when !== 'at'; upd(); return; }
    const pg = e.target.closest('[data-pg]');
    if (pg) { const [l, i] = pg.dataset.pg.split(':'); d.close(); goProblem(res[l].problems[+i]); return; }
    const un = e.target.closest('[data-unpub]');
    if (un) {
      const l = un.dataset.unpub;
      if (!(await confirmDlg('발행 취소', `${LANG_T[l]} 판을 공개 화면·사이트맵에서 바로 뺍니다. 발행본은 남아 있어 다시 발행할 수 있습니다.`, '공개에서 내리기', true))) return;
      try { await api(`posts/${encodeURIComponent(S.id)}/unpublish`, { method: 'POST', body: { lang: l } }); d.close(); await refreshMeta(); toast(`${LANG_T[l]} 판을 내렸습니다`); }
      catch (er) { toast(er.message); }
      return;
    }
    if (e.target.closest('[data-go]') && !go.disabled) {
      const sel = $$('[data-pl]:checked', R).map(x => x.dataset.pl), at = when === 'at' ? new Date($('#pubat').value).getTime() : undefined;
      if (when === 'at' && !(at > Date.now())) return upd();
      go.disabled = true;
      const done = [], fail = [];
      for (const l of sel) {
        try { await api(`posts/${encodeURIComponent(S.id)}/publish`, { method: 'POST', body: at ? { lang: l, at } : { lang: l } }); done.push(l); }
        catch (er) { fail.push([l, er]); }
      }
      await refreshMeta();
      if (fail.length) {
        const [l, er] = fail[0];
        if (er.status === 422 && er.data?.problems?.length) { d.close(); S.problems[l] = er.data.problems; toast(`${LANG_T[l]} 판 발행이 막혔습니다 · ${er.data.problems[0].msg}`); goProblem(er.data.problems[0]); }
        else { go.disabled = false; toast(`${LANG_T[l]} 판 발행 실패 · ${er.message}`); }
        return;
      }
      d.close(); toast(done.map(l => LANG_T[l]).join('·') + (at ? ` 판을 ${ymdhm(at)}에 예약했습니다` : ' 판을 발행했습니다'));
      snapAfterPublish(done);
    }
  });
}
/* 발행 때만 판정 카드 값을 날짜 박아 저장(구글·첫 화면이 먼저 보는 값): 안 보이는 미리보기를 snap=1 로 잠깐 열면 서버 글 화면 스크립트가 계산해 보낸다.
   카드는 화면에 들어올 때만 계산하므로(IntersectionObserver) display:none 이 아니라 투명하게 화면 위에 둔다 */
function snapAfterPublish(langs) {
  if (window.BLOG_MOCK) return;
  for (const l of langs) {
    if (!(S.doc[l]?.blocks || []).some(b => b.type === 'widget')) continue;
    const f = el(`<iframe aria-hidden="true" tabindex="-1" title="판정 값 저장" style="position:fixed;left:0;top:0;width:1280px;height:900px;opacity:0;pointer-events:none;z-index:-1;border:0" src="${API}preview/${encodeURIComponent(S.id)}?lang=${l}&view=post&snap=1"></iframe>`);
    document.body.append(f); setTimeout(() => f.remove(), 30000);
  }
}
function mergeProbs(a, b) { const out = [...a]; for (const p of b) if (!out.some(x => x.field === p.field && x.block === p.block)) out.push(p); return out; }
async function refreshMeta() {
  try { const p = (await api('posts/' + encodeURIComponent(S.id))).post; S.meta = { ko: p.ko || {}, en: p.en || {} }; if (!S.dirty && !S.saving) S.base = p.updated; drawTabs(); drawSide(); runChecks(); } catch { /* 다음에 */ }
}

/* ---------------- 폰: 글 정보 시트 ---------------- */
function openSide() { if (isPC()) return; const s = $('#side'); s.classList.add('open'); if (!$('.side-scrim')) { const sc = el('<div class="side-scrim"></div>'); sc.onclick = closeSide; document.body.append(sc); } }
function closeSide() { $('#side')?.classList.remove('open'); $('.side-scrim')?.remove(); }

/* 키보드가 글을 가리지 않게(iOS 는 화면 위에 키보드가 덮임) */
function keepCaret() {
  if (isPC()) return;
  const vv = visualViewport; if (!vv) return;
  requestAnimationFrame(() => {
    const sel = getSelection(); let r = null;
    if (sel.rangeCount && document.activeElement?.classList?.contains('ce')) { r = sel.getRangeAt(0).getClientRects()[0] || document.activeElement.getBoundingClientRect(); }
    else if (document.activeElement?.matches?.('input, textarea')) r = document.activeElement.getBoundingClientRect();
    if (!r) return;
    const dock = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tool-h')) || 60) + ($('#dockmore') && !$('#dockmore').hidden ? $('#dockmore').offsetHeight : 0);
    const bottom = vv.height - dock - 16, top = 56 + 8;
    if (r.bottom > bottom) scrollBy({ top: r.bottom - bottom, behavior: 'smooth' });
    else if (r.top < top) scrollBy({ top: r.top - top, behavior: 'smooth' });
  });
}
if (window.visualViewport) {
  const f = () => { const kb = Math.max(0, innerHeight - visualViewport.height - visualViewport.offsetTop); document.documentElement.style.setProperty('--kb', (kb > 80 ? Math.round(kb) : 0) + 'px'); keepCaret(); };
  visualViewport.addEventListener('resize', f); visualViewport.addEventListener('scroll', f);
}

/* ================= 이벤트 ================= */
function wireEditor() {
  if (!APP.dataset.wired) { APP.dataset.wired = '1'; APP.addEventListener('click', e => S.view === 'edit' && onClick(e)); APP.addEventListener('input', e => S.view === 'edit' && onInput(e)); APP.addEventListener('change', e => S.view === 'edit' && onChange(e)); APP.addEventListener('keydown', e => { if (S.view === 'edit' && e.target.matches?.('.title-in') && e.key === 'Enter' && !e.isComposing) { e.preventDefault(); writeAt(0, true); } }); }
  const bx = $('#blocks');
  bx.addEventListener('keydown', onKey);
  const hd = $('#head'); hd.addEventListener('keydown', onKey); hd.addEventListener('beforeinput', onBeforeInput); hd.addEventListener('paste', onPaste);
  bx.addEventListener('beforeinput', onBeforeInput);
  bx.addEventListener('paste', onPaste);
  bx.addEventListener('focusin', e => { const b = e.target.closest('.blk'); if (b) setCur(b.dataset.k); keepCaret(); });
  bx.addEventListener('dragstart', onDragStart);
  bx.addEventListener('dragend', clearDrag);
  const cv = $('.canvas');
  cv.addEventListener('mousedown', onCanvasDown);
  cv.addEventListener('click', onCanvasClick);
  bx.addEventListener('touchstart', onTouchStart, { passive: true });
  bx.addEventListener('touchend', onTouchEnd); bx.addEventListener('touchmove', onTouchEnd, { passive: true });

  cv.addEventListener('dragover', onDragOver);
  cv.addEventListener('drop', onDrop);
  cv.addEventListener('dragleave', e => { if (!cv.contains(e.relatedTarget)) $$('.drop-before, .drop-after, .drop.over').forEach(x => x.classList.remove('drop-before', 'drop-after', 'over')); });
  $$('.fmt button, .dock-more button, .dock button').forEach(b => b.addEventListener('mousedown', e => e.preventDefault()));
  $('#pickG').addEventListener('change', e => { if (PICK) filesInto(PICK.k, PICK.i, [...e.target.files]); });
  $('#pickC').addEventListener('change', e => { if (PICK) filesInto(PICK.k, PICK.i, [...e.target.files]); });
}
document.addEventListener('selectionchange', () => {
  if (S.view !== 'edit') return;
  const a = getSelection().anchorNode, ce = a && (a.nodeType === 1 ? a : a.parentElement)?.closest?.('.ce');
  if (!ce || !$('.canvas')?.contains(ce)) return;
  const c = caretOf(ce); if (c) { S.lastSel = { el: ce, ...c }; syncFmt(); }
});
document.addEventListener('keydown', e => {
  if (S.view !== 'edit') return;
  const mod = e.metaKey || e.ctrlKey;
  if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); saveRev('저장').then(ok => ok && toast('저장했습니다 · 기록에 판이 남았습니다')); }
});

async function onClick(e) {
  const t = e.target;
  const a = t.closest('[data-a]')?.dataset.a;
  if (a) {
    if (a === 'theme') return cycleTheme();
    if (a === 'add' || a === 'add-end') { const btn = t.closest('[data-a]'); return MENU_ST ? closeMenu() : openMenu({ anchor: btn, after: a === 'add-end' ? blocks().length - 1 : curIdx() }); }
    if (a === 'photo') { const b = newBlock('image'); insertBlock(b, curIdx(), false); return pickFor(b._k, 0, 'gallery'); }
    if (a === 'textbar') { const m = $('#dockmore'); m.hidden = !m.hidden; t.closest('button').classList.toggle('on', !m.hidden); return keepCaret(); }
    if (a === 'side') return openSide();
    if (a === 'side-close') return closeSide();
    if (a === 'save') { const ok = await saveRev('저장'); return ok && toast('저장했습니다 · 기록에 판이 남았습니다'); }
    if (a === 'history') return historyDlg();
    if (a === 'preview') return preview();
    if (a === 'publish') return publishDlg();
    if (a === 'add-en') return addEn();
    if (a === 'en-del') { if (S.meta.en?.state === 'published' || S.meta.en?.state === 'scheduled') return toast('영어 판을 먼저 발행 취소하십시오'); if (await confirmDlg('영어 판 지우기', '영어 판 글을 초안에서 뺍니다. 저장 기록에는 남습니다.', '영어 판 지우기', true)) { S.doc.en = null; S.lang = 'ko'; drawTabs(); drawHead(); drawBlocks(); drawSide(); changed(); } return; }
    if (a === 'post-del') return delPost();
    if (a === 'slug-from') { const src = S.doc.en?.title || ''; const s = src.toLowerCase().normalize('NFKD').replace(/[^a-z0-9\s-]/g, '').trim().replace(/[\s-]+/g, '-').slice(0, 80).replace(/^-|-$/g, ''); if (!s) return toast('영어 제목이 있어야 만들 수 있습니다'); S.doc.slug = s; $('[data-df="slug"]').value = s; slugHint(); drawSerp(); return changed(); }
    if (a === 'sum-from-lead') { const P = panel(); let s = P.lead.trim(); if (s.length > 160) s = s.slice(0, 158).replace(/\s+\S*$/, '') + '…'; P.summary = s; $('[data-pf="summary"]').value = s; drawSerp(); return changed(); }
    if (a === 'src-add') { panel().sources.push({ name: '', url: '' }); drawSources(); $$('[data-src="name"]').pop()?.focus(); return changed(); }
    if (a === 'src-del') { panel().sources.splice(+t.closest('[data-a]').dataset.i, 1); drawSources(); return changed(); }
    if (a === 'cover-pick') return coverPicker();
    if (['lead-off', 'lead-on', 'facts-off', 'facts-on'].includes(a)) {
      const P = panel(), [w, v] = a.split('-');
      if (w === 'lead') { if (v === 'off') P.lead_off = true; else delete P.lead_off; } else if (v === 'off') P.facts_off = true; else delete P.facts_off;
      drawHead(); runChecks(); drawSerp(); changed();
      return toast({ 'lead-off': '짧은 답 상자를 뺐습니다', 'lead-on': '짧은 답 상자를 넣었습니다', 'facts-off': '숫자 칸을 뺐습니다', 'facts-on': '숫자 칸을 넣었습니다' }[a]);
    }
    if (a === 'cover-off') { S.doc.cover = null; drawSide(); drawBlocks(); return changed(); }
  }
  const lt = t.closest('[data-lang]');
  if (lt) { S.lang = lt.dataset.lang; S.cur = null; drawTabs(); drawHead(); drawBlocks(); drawSide(); runChecks(); return; }
  const go = t.closest('[data-go]');
  if (go && go.closest('#chk')) return goProblem(S.problems[S.lang][+go.dataset.go]);
  const fb = t.closest('[data-fmt]');
  if (fb) return fmt(fb.dataset.fmt);
  const cb = t.closest('[data-color]');
  if (cb) return fmt('color', cb.dataset.color);
  const dv = t.closest('[data-dv]');
  if (dv) { const [k, v] = dv.dataset.dv.split(':'); S.doc[k] = v; dv.parentNode.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === dv); x.setAttribute('aria-checked', x === dv); }); return changed(); }
  const blk = t.closest('.blk'); if (!blk) return;
  const k = blk.dataset.k, B = findBlock(k); if (!B) return;
  setCur(k);
  if (t.closest('.hdl')) return pickBlock(k, e.shiftKey || e.metaKey || e.ctrlKey);
  if (SEL.mode) { if (!t.closest('.ops')) { e.preventDefault(); return pickBlock(k, true, true); } }
  const op = t.closest('[data-op]')?.dataset.op;
  if (op === 'select') return startSelect(k);
  if (op === 'up') return moveBlock(k, -1);
  if (op === 'down') return moveBlock(k, 1);
  if (op === 'dup') return dupBlock(k);
  if (op === 'del') return delBlock(k);
  if (op === 'convert') return openMenu({ anchor: t.closest('[data-op]'), convertK: k });
  const bv = t.closest('[data-bv]');
  if (bv) {
    const [f, v] = bv.dataset.bv.split(':');
    if (f === 'size') {
      if (v !== 'pair' && B.size === 'pair' && B.images.filter(m => m.key || m._local).length === 2) { const extra = B.images.splice(1); const nb = newBlock('image'); nb.images = extra; blocks().splice(idxOf(k) + 1, 0, nb); toast('두 번째 사진은 아래 새 사진 블록으로 옮겼습니다'); }
      B.size = v; drawBlocks(); return changed();
    }
    if (f === 'half') { B.half = v ? true : undefined; redrawBlock(k); return changed(); }
    B[f] = v; redrawBlock(k); return changed();
  }
  const tb = t.closest('[data-tb]')?.dataset.tb;
  if (tb) {
    const cols = B.header.length;
    if (tb === 'row+') B.rows.push(Array(cols).fill(''));
    if (tb === 'row-' && B.rows.length > 1) B.rows.pop();
    if (tb === 'col+' && cols < 12) { B.header.push(''); B.rows.forEach(r => r.push('')); }
    if (tb === 'col-' && cols > 1) { B.header.pop(); B.rows.forEach(r => r.pop()); }
    redrawBlock(k); return changed();
  }
  const im = t.closest('[data-im]')?.dataset.im;
  if (im) {
    const i = +t.closest('.pic').dataset.i, m = B.images[i];
    if (im === 'gallery' || im === 'camera') return pickFor(k, i, im);
    if (im === 'replace') return pickFor(k, i, 'gallery');
    if (im === 'cover') return setCover(B, m);
    if (im === 'focus') { m._focusing = !m._focusing; return redrawBlock(k); }
  }
  const img = t.closest('.pic img');
  if (img) {
    const i = +img.closest('.pic').dataset.i, m = B.images[i];
    if (m?._focusing) { const r = img.getBoundingClientRect(); m.focus = `${Math.round((e.clientX - r.left) / r.width * 100)}% ${Math.round((e.clientY - r.top) / r.height * 100)}%`; delete m._focusing; if (S.doc.cover?.key === m.key) S.doc.cover.focus = m.focus; redrawBlock(k); toast('초점 ' + m.focus); return changed(); }
  }
}
function onInput(e) {
  const t = e.target;
  if (t.matches('.title-in')) { panel().title = t.value.replace(/\n/g, ' '); grow(t); document.title = (t.value || '새 글') + ' · 블로그 편집기'; return changed(); }
  if (t.dataset.pf) { const v = t.value; panel()[t.dataset.pf] = t.dataset.pf === 'note_line' ? (v.trim() ? v : null) : v; if (t.dataset.pf === 'summary') drawSerp(); return changed(); }
  if (t.classList.contains('ce') && (t.dataset.f === 'lead' || t.dataset.f === 'fact')) { ctx(t).set(parseCE(t)); if (t.dataset.f === 'lead') drawSerp(); return changed(); }
  if (t.dataset.df === 'slug') { S.doc.slug = t.value.trim().toLowerCase(); slugHint(); drawSerp(); return changed(); }
  if (t.dataset.cv) { const [a, b] = t.dataset.cv.split('.'); if (b) S.doc.cover.alt[b] = t.value; else S.doc.cover[a] = t.value; t.classList.toggle('err', !t.value.trim()); return changed(); }
  if (t.dataset.src) { panel().sources[+t.dataset.i][t.dataset.src] = t.value; return changed(); }
  const blk = t.closest('.blk'); if (!blk) return;
  const B = findBlock(blk.dataset.k); if (!B) return;
  if (t.classList.contains('ce')) {
    const c = ctx(t); c.set(c.plain ? [{ text: t.textContent }] : parseCE(t));
    if (B.type === 'paragraph') {
      const tx = rtext(B.runs);
      const md = { '- ': 'bullet', '* ': 'bullet', '1. ': 'number', '1) ': 'number', '## ': 'h2', '### ': 'h3', '> ': 'quote' }[tx.replace(/ /g, ' ')];
      if (md) { B.runs = []; return convertBlock(B._k, md); }
      if (/^\/[^\s/]{0,12}$/.test(tx)) { if (!MENU_ST || MENU_ST.replaceK !== B._k) openMenu({ anchor: t, replaceK: B._k, filter: tx.slice(1) }); else { MENU_ST.filter = tx.slice(1); drawMenu(); } }
      else if (MENU_ST?.replaceK === B._k) closeMenu();
    }
    return changed();
  }
  if (t.dataset.bf) { B[t.dataset.bf] = t.value || undefined; if (t.dataset.bf === 'caption' && B.type === 'table') B.caption = t.value; return changed(); }
  if (t.dataset.mf) { const i = +t.closest('.pic').dataset.i; B.images[i][t.dataset.mf] = t.value; t.classList.toggle('err', !t.value.trim()); if (S.doc.cover?.key && S.doc.cover.key === B.images[i].key) { if (t.dataset.mf === 'credit') S.doc.cover.credit = t.value; } return changed(); }
}
function onChange(e) { if (e.target.dataset.df === 'act') { S.doc.act = e.target.value || null; changed(); } }

function onKey(e) {
  const ce = e.target.closest?.('.ce');
  if (MENU_ST && MENU_ST.replaceK) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); MENU_ST.hi = (MENU_ST.hi + (e.key === 'ArrowDown' ? 1 : -1) + MENU_ST.items.length) % Math.max(1, MENU_ST.items.length); drawMenu(); return; }
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); return chooseMenu(MENU_ST.hi); }
    if (e.key === 'Escape') { e.preventDefault(); return closeMenu(); }
  }
  if (!ce) return;
  const mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
  if (mod && ['b', 'i', 'u', 'k'].includes(k)) { e.preventDefault(); const c = caretOf(ce); if (c) S.lastSel = { el: ce, ...c }; return fmt({ b: 'bold', i: 'italic', u: 'underline', k: 'link' }[k]); }
  if (e.isComposing || e.keyCode === 229) return;
  if (!ce.closest('#blocks')) return;
  const c = caretOf(ce); if (!c) return;
  const len = rtext(ctx(ce).get()).length;
  if (e.key === 'Backspace' && c.s === 0 && c.e === 0) { if (backspaceAtStart(ce)) e.preventDefault(); return; }
  if (e.key === 'ArrowUp' && c.s === 0 && c.e === 0) { const p = neighborCE(ce, -1); if (p) { e.preventDefault(); p.focus(); setCaret(p, rtext(ctx(p).get()).length); } return; }
  if (e.key === 'ArrowDown' && c.s === len && c.e === len) { const n = neighborCE(ce, 1); if (n) { e.preventDefault(); n.focus(); setCaret(n, 0); } }
}
function onBeforeInput(e) {
  const ce = e.target.closest?.('.ce'); if (!ce) return;
  if (e.inputType === 'insertParagraph') { e.preventDefault(); if (!e.isComposing) doEnter(ce); return; }
  if (e.inputType === 'insertLineBreak') { e.preventDefault(); if (ctx(ce).single) return doEnter(ce); return insertText(ce, '\n'); }
  if (/^format/.test(e.inputType)) { e.preventDefault(); const c = caretOf(ce); if (c) S.lastSel = { el: ce, ...c }; const m = { formatBold: 'bold', formatItalic: 'italic', formatUnderline: 'underline' }[e.inputType]; if (m) fmt(m); }
  if (e.inputType === 'insertFromDrop') e.preventDefault();
}
function neighborCE(ce, d) { const all = $$('#blocks .ce'); return all[all.indexOf(ce) + d] || null; }
function doEnter(ce) {
  if (MENU_ST?.replaceK) return chooseMenu(MENU_ST.hi);
  const c = ctx(ce), B = c.B, sel = caretOf(ce) || { s: 0, e: 0 };
  if (c.f === 'lead') return insertText(ce, '\n');
  if (c.f === 'fact') { const all = $$('#head .ce[data-f="fact"]'), n = all[all.indexOf(ce) + 1]; if (n) { n.focus(); setCaret(n, 0); } else ce.blur(); return; }
  if (c.f === 'cell') { const r = +ce.dataset.r, col = +ce.dataset.c; const nx = $(`.blk[data-k="${B._k}"] .ce[data-r="${r + 1}"][data-c="${col}"]`); if (nx) { nx.focus(); setCaret(nx, 0); } else { B.rows.push(Array(B.header.length).fill('')); redrawBlock(B._k); const n2 = $(`.blk[data-k="${B._k}"] .ce[data-r="${r + 1}"][data-c="${col}"]`); n2?.focus(); changed(); } return; }
  const runs = c.plain ? (B.text ? [{ text: B.text }] : []) : parseCE(ce);
  const [a, , b] = slice3(runs, sel.s, sel.e);
  if (c.f === 'item') {
    const i = +ce.dataset.i;
    if (!rtext(runs).trim()) {
      B.items.splice(i, 1); const at = idxOf(B._k); const p = newBlock('paragraph');
      if (!B.items.length) { blocks()[at] = p; } else blocks().splice(at + 1, 0, p);
      drawBlocks(p._k, 0); return changed();
    }
    B.items[i] = norm(a); B.items.splice(i + 1, 0, norm(b)); redrawBlock(B._k);
    const n = $(`.blk[data-k="${B._k}"] .ce[data-i="${i + 1}"]`); n?.focus(); n && setCaret(n, 0); keepCaret(); return changed();
  }
  if (B.type === 'heading') B.text = rtext(a); else B.runs = norm(a);
  const p = newBlock('paragraph'); p.runs = norm(b);
  blocks().splice(idxOf(B._k) + 1, 0, p); drawBlocks(p._k, 0); changed();
}
function backspaceAtStart(ce) {
  const c = ctx(ce), B = c.B, i = idxOf(B._k), prev = blocks()[i - 1];
  if (c.f === 'cell') return false;
  if (c.f === 'item') {
    const j = +ce.dataset.i;
    if (j > 0) { const L = rtext(B.items[j - 1]).length; B.items[j - 1] = norm([...B.items[j - 1], ...B.items[j]]); B.items.splice(j, 1); redrawBlock(B._k); const p = $(`.blk[data-k="${B._k}"] .ce[data-i="${j - 1}"]`); p.focus(); setCaret(p, L); changed(); return true; }
    convertBlock(B._k, 'paragraph'); return true;
  }
  const textLike = x => x && ['paragraph', 'heading', 'quote', 'note'].includes(x.type);
  const empty = !rtext(c.get()).length;
  if (empty && blocks().length > 1 && B.type !== 'note') { blocks().splice(i, 1); const tgt = prev || blocks()[0]; drawBlocks(tgt._k, 'end'); changed(); return true; }
  if (B.type !== 'paragraph' && B.type !== 'note' && !empty) { if (B.type === 'heading' || B.type === 'quote') { convertBlock(B._k, 'paragraph'); return true; } return false; }
  if (textLike(prev) && B.type === 'paragraph') {
    if (prev.type === 'heading') { const L = prev.text.length; prev.text += rtext(B.runs); blocks().splice(i, 1); drawBlocks(prev._k, L); }
    else { const L = rtext(prev.runs).length; prev.runs = norm([...prev.runs, ...B.runs]); blocks().splice(i, 1); drawBlocks(prev._k, L); }
    changed(); return true;
  }
  return false;
}
function onPaste(e) {
  const ce = e.target.closest?.('.ce'); if (!ce) return;
  const files = [...(e.clipboardData?.files || [])].filter(f => /^image\//.test(f.type));
  e.preventDefault();
  if (files.length) { if (!ctx(ce).B) return toast('사진은 본문에 붙여 넣으십시오'); return imagesAt(idxOf(ctx(ce).B._k), files); }
  const t = (e.clipboardData?.getData('text/plain') || '').replace(/\r\n?/g, '\n').replace(/ /g, ' ').replace(/\t/g, ' ');
  if (!t) return;
  const c = ctx(ce);
  if (c.single) return insertText(ce, t.replace(/\s*\n\s*/g, ' ').trim());
  if (c.f === 'lead') return insertText(ce, t.replace(/\n{2,}/g, '\n').trim());
  const parts = t.split(/\n+/).map(x => x.replace(/\s+$/, '')).filter(x => x.trim());
  if (parts.length <= 1 || c.B.type === 'quote' || c.B.type === 'note') return insertText(ce, c.B.type === 'quote' || c.B.type === 'note' ? t.replace(/\n{2,}/g, '\n').trim() : t.trim());
  const sel = caretOf(ce) || { s: 0, e: 0 }, runs = parseCE(ce), [a, , b] = slice3(runs, sel.s, sel.e), B = c.B;
  if (c.f === 'item') {
    const i = +ce.dataset.i; const items = parts.map(x => [{ text: x.replace(/^\s*([-*•·]|\d+[.)])\s+/, '') }]);
    items[0] = norm([...a, ...items[0]]); const last = items.length - 1, L = rtext(items[last]).length; items[last] = norm([...items[last], ...b]);
    B.items.splice(i, 1, ...items); redrawBlock(B._k); const n = $(`.blk[data-k="${B._k}"] .ce[data-i="${i + last}"]`); n?.focus(); n && setCaret(n, L); return changed();
  }
  B.runs = norm([...a, { text: parts[0].trim() }]);
  let at = idxOf(B._k), lastK = B._k, L = 0;
  parts.slice(1).forEach((x, j, arr) => { const p = newBlock('paragraph'); const tx = x.trim(); p.runs = j === arr.length - 1 ? norm([{ text: tx }, ...b]) : [{ text: tx }]; L = tx.length; blocks().splice(++at, 0, p); lastK = p._k; });
  drawBlocks(lastK, L); changed();
}

/* 끌어서 옮기기(PC) + 사진 끌어 놓기 */
let DRAG = null;
function onDragStart(e) {
  const hd = e.target.closest?.('.hdl'); if (!hd) return;
  const blk = hd.closest('.blk'); DRAG = blk.dataset.k;
  e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', BLOCK_NAME[findBlock(DRAG)?.type] || '');
  try { e.dataTransfer.setDragImage(blk, 20, 20); } catch { /* 일부 브라우저 */ }
  setTimeout(() => blk.classList.add('drag-src'), 0);
}
function clearDrag() { DRAG = null; $$('.drag-src, .drop-before, .drop-after, .drop.over').forEach(x => x.classList.remove('drag-src', 'drop-before', 'drop-after', 'over')); }
function dropTarget(e) {
  const list = $$('#blocks .blk'); if (!list.length) return null;
  let best = null;
  for (const b of list) { const r = b.getBoundingClientRect(); if (e.clientY < r.top + r.height / 2) { best = { b, before: true }; break; } best = { b, before: false }; }
  return best;
}
const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');
function onDragOver(e) {
  if (!DRAG && !hasFiles(e)) return;
  e.preventDefault(); e.dataTransfer.dropEffect = DRAG ? 'move' : 'copy';
  $$('.drop-before, .drop-after, .drop.over').forEach(x => x.classList.remove('drop-before', 'drop-after', 'over'));
  const dz = !DRAG && e.target.closest?.('.drop'); if (dz) { dz.classList.add('over'); return; }
  const t = dropTarget(e); if (t) t.b.classList.add(t.before ? 'drop-before' : 'drop-after');
}
function onDrop(e) {
  if (!DRAG && !hasFiles(e)) return;
  e.preventDefault();
  const files = [...(e.dataTransfer?.files || [])];
  const dz = !DRAG && e.target.closest?.('.drop');
  if (dz) { const k = dz.closest('.blk').dataset.k; clearDrag(); return filesInto(k, +dz.dataset.drop, files); }
  const t = dropTarget(e);
  if (DRAG) {
    const k = DRAG, bl = blocks(), from = idxOf(k); clearDrag(); if (!t || from < 0) return;
    const [b] = bl.splice(from, 1); let to = idxOf(t.b.dataset.k); if (to < 0) to = from; else if (!t.before) to++;
    bl.splice(to, 0, b); drawBlocks(); setCur(k); changed(); toast('블록을 옮겼습니다');
    return;
  }
  clearDrag();
  if (files.length) { const at = t ? idxOf(t.b.dataset.k) - (t.before ? 1 : 0) : blocks().length - 1; imagesAt(at, files); }
}

/* ---------- 바로 쓰기: 빈 곳을 누르면 그 자리에 문단 ---------- */
const textLikeB = b => b && ['paragraph', 'heading', 'quote', 'note'].includes(b.type);
function writeAt(idx) {
  const bl = blocks(), target = bl[idx];
  if (target && target.type === 'paragraph' && !rtext(target.runs)) return focusBlock(target._k, 0);
  const p = newBlock('paragraph'); bl.splice(idx, 0, p); drawBlocks(p._k, 0); changed();
}
function onCanvasClick(e) {
  if (SEL.justDragged) { SEL.justDragged = false; return; }
  const t = e.target;
  if (t.closest('.tail')) { const bl = blocks(), last = bl[bl.length - 1]; if (last && last.type === 'paragraph' && !rtext(last.runs)) return focusBlock(last._k, 0); return writeAt(bl.length); }
  if (t.id === 'blocks') {
    const list = $$('#blocks .blk'); let i = list.findIndex(b => e.clientY < b.getBoundingClientRect().top + 2);
    if (i < 0) i = list.length;
    const prev = blocks()[i - 1];
    if (textLikeB(prev) && e.clientY - list[i - 1].getBoundingClientRect().bottom < 6) return focusBlock(prev._k, 'end');
    return writeAt(i);
  }
}

/* ---------- 여러 블록 선택 → 한 번에 지우기 ----------
   PC: 블록 경계를 넘게 끌면 블록 단위 선택, 손잡이 누르기 = 하나, Shift+손잡이 = 이어서. Delete·Backspace = 지우기(되돌리기 토스트)
   폰: 블록 길게 누르기 또는 블록 도구의 '여러 개 선택' → 선택 모드(누를 때마다 넣고 빼기) → 아래 줄의 지우기 */
const SEL = { keys: new Set(), anchor: null, mode: false, drag: null, justDragged: false, lp: 0 };
const dropTextSel = () => { try { getSelection().removeAllRanges(); } catch { /* 없음 */ } };
function drawSel() {
  $$('#blocks .blk').forEach(b => { const on = SEL.keys.has(b.dataset.k); b.classList.toggle('sel', on); b.setAttribute('aria-selected', on); });
  document.body.classList.toggle('selmode', SEL.mode || SEL.keys.size > 0);
  let bar = $('#selbar');
  if (!SEL.keys.size && !SEL.mode) { bar?.remove(); return; }
  if (!bar) {
    bar = el(`<div class="selbar pan" id="selbar" role="toolbar" aria-label="선택한 블록"><button class="btn" data-s="cancel">${ico('x')}<span>선택 끝</span></button><b></b><button class="btn" data-s="all">모두</button><button class="btn danger" data-s="del">${ico('trash')}<span>지우기</span></button></div>`);
    document.body.append(bar);
    bar.addEventListener('mousedown', e => e.preventDefault());
    bar.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; if (b.dataset.s === 'cancel') clearSel(); else if (b.dataset.s === 'all') { blocks().forEach(x => SEL.keys.add(x._k)); drawSel(); } else delSelected(); });
  }
  bar.querySelector('b').textContent = `${SEL.keys.size}개 선택`;
  bar.querySelector('[data-s="del"]').disabled = !SEL.keys.size;
}
function clearSel() { SEL.keys.clear(); SEL.mode = false; SEL.anchor = null; drawSel(); }
function pickBlock(k, add, toggle) {
  if (!add) { SEL.keys.clear(); SEL.keys.add(k); SEL.anchor = k; }
  else if (toggle) { if (SEL.keys.has(k)) SEL.keys.delete(k); else SEL.keys.add(k); SEL.anchor = k; }
  else { const a = idxOf(SEL.anchor ?? k), b = idxOf(k); SEL.keys.clear(); blocks().slice(Math.min(a, b), Math.max(a, b) + 1).forEach(x => SEL.keys.add(x._k)); }
  document.activeElement?.blur?.(); dropTextSel(); drawSel();
}
function startSelect(k) { SEL.mode = true; SEL.keys.clear(); if (k) SEL.keys.add(k); SEL.anchor = k; document.activeElement?.blur?.(); dropTextSel(); drawSel(); toast('누르는 블록마다 선택합니다'); }
function delSelected() {
  const bl = blocks(), gone = bl.map((b, i) => [b, i]).filter(([b]) => SEL.keys.has(b._k));
  if (!gone.length) return;
  for (let j = gone.length - 1; j >= 0; j--) bl.splice(gone[j][1], 1);
  let added = null; if (!bl.length) { added = newBlock('paragraph'); bl.push(added); }
  clearSel(); drawBlocks(); changed();
  toast(`블록 ${gone.length}개를 지웠습니다`, '되돌리기', () => {
    const B2 = blocks();
    if (added) { const ai = B2.indexOf(added); if (ai >= 0 && !rtext(added.runs)) B2.splice(ai, 1); }
    for (const [b, i] of gone) B2.splice(Math.min(i, B2.length), 0, b);
    drawBlocks(); changed();
  });
}
function blkAt(x, y) { const e = document.elementFromPoint(x, y)?.closest?.('#blocks .blk'); return e ? e.dataset.k : null; }
function onCanvasDown(e) {
  if (e.button !== 0 || SEL.mode || e.sourceCapabilities?.firesTouchEvents) return;
  const t = e.target;
  if (!t.closest('.canvas') || t.closest('.hdl, .ops, input, select, textarea, button, a, .fmt, .addline, .menu, .langtabs, #head, .tail, .bodylab, .pk')) return;
  const body = t.closest('#blocks .blk .body');
  if (!e.shiftKey && SEL.keys.size) clearSel();
  const mode = body ? 'text' : 'rect';
  if (mode === 'rect') { e.preventDefault(); document.activeElement?.blur?.(); }
  SEL.drag = { mode, start: body ? body.closest('.blk').dataset.k : null, x: e.clientX, y: e.clientY, on: false, base: e.shiftKey ? new Set(SEL.keys) : new Set() };
  const pick = list => { SEL.keys = new Set(SEL.drag.base); list.forEach(k => SEL.keys.add(k)); drawSel(); };
  const move = ev => {
    const D = SEL.drag; if (!D) return;
    if (D.mode === 'text') {
      const k = blkAt(ev.clientX, ev.clientY);
      if (!D.on && k && k !== D.start) { D.on = true; document.body.classList.add('blockdrag'); document.activeElement?.blur?.(); }
      if (!D.on) return;
      ev.preventDefault(); dropTextSel();
      const a = idxOf(D.start), b = k ? idxOf(k) : (D.last ?? a); if (a < 0 || b < 0) return; D.last = b;
      pick(blocks().slice(Math.min(a, b), Math.max(a, b) + 1).map(x => x._k));
      return;
    }
    if (!D.on && Math.hypot(ev.clientX - D.x, ev.clientY - D.y) < 6) return;
    if (!D.on) { D.on = true; document.body.classList.add('blockdrag'); D.box = el('<div class="rubber" aria-hidden="true"></div>'); document.body.append(D.box); }
    ev.preventDefault(); dropTextSel();
    const x1 = Math.min(D.x, ev.clientX), x2 = Math.max(D.x, ev.clientX), y1 = Math.min(D.y, ev.clientY), y2 = Math.max(D.y, ev.clientY);
    Object.assign(D.box.style, { left: x1 + 'px', top: y1 + 'px', width: x2 - x1 + 'px', height: y2 - y1 + 'px' });
    pick($$('#blocks .blk').filter(b => { const r = b.getBoundingClientRect(); return r.top < y2 && r.bottom > y1 && r.left < x2 && r.right > x1 - 400; }).map(b => b.dataset.k));
  };
  const up = () => {
    removeEventListener('mousemove', move); removeEventListener('mouseup', up);
    const D = SEL.drag; SEL.drag = null; document.body.classList.remove('blockdrag'); D?.box?.remove();
    if (D?.on) { SEL.justDragged = true; document.activeElement?.blur?.(); dropTextSel(); setTimeout(() => { SEL.justDragged = false; }, 50); }
  };
  addEventListener('mousemove', move); addEventListener('mouseup', up);
}
document.addEventListener('selectstart', e => { if (SEL.drag?.on) e.preventDefault(); });
/* ⌘A·Ctrl+A: 글자 칸 안에서 한 번 = 그 칸 글자 전부, 두 번(또는 이미 전부 골랐을 때) = 모든 블록 */
document.addEventListener('keydown', e => {
  if (S.view !== 'edit' || !(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'a') return;
  const ae = document.activeElement, inBlk = ae?.classList?.contains('ce') && $('#blocks')?.contains(ae);
  if (ae && ae !== document.body && !inBlk) return;
  const c = inBlk ? caretOf(ae) : null, all = inBlk && c && c.s === 0 && c.e === rtext(parseCE(ae)).length;
  if (!inBlk || all || Date.now() - (SEL.lastA || 0) < 1200) {
    e.preventDefault(); SEL.lastA = 0; SEL.keys = new Set(blocks().map(b => b._k)); ae?.blur?.(); dropTextSel(); drawSel(); return;
  }
  SEL.lastA = Date.now();
}, true);
function onTouchStart(e) {
  const b = e.target.closest('.blk'); if (!b || SEL.mode || e.target.closest('.ops')) return;
  clearTimeout(SEL.lp);
  const inText = e.target.closest('.ce, input, textarea, select');
  SEL.lp = setTimeout(() => { if (inText && String(getSelection())) return; try { navigator.vibrate?.(15); } catch { /* 없음 */ } startSelect(b.dataset.k); }, inText ? 900 : 550);
}
function onTouchEnd() { clearTimeout(SEL.lp); }
document.addEventListener('keydown', e => {
  if (S.view !== 'edit' || !SEL.keys.size) return;
  if (e.key === 'Escape') { e.preventDefault(); clearSel(); return; }
  const typing = document.activeElement?.matches?.('.ce, input, textarea, select');
  if ((e.key === 'Delete' || e.key === 'Backspace') && !typing) { e.preventDefault(); delSelected(); }
}, true);

/* 영어 판 만들기·글 지우기 */
async function addEn() {
  const d = dialog(`<h2>영어 판 만들기<button class="ib flat" data-x aria-label="닫기">${ico('x')}</button></h2>
    <p style="margin:0;font-size:15px;color:var(--fg2)">영어 판은 한국어 판과 따로 쓰는 본문입니다(주소는 같음, /en/blog/${esc(S.doc.slug)}/).</p>
    <div class="acts"><button class="btn" data-e="blank">빈 판으로</button><button class="btn" data-e="copy">${ico('copy')}한국어 판 복사해서 시작</button></div>`);
  d.root.addEventListener('click', e => {
    const b = e.target.closest('[data-e]'); if (!b) return;
    S.doc.en = b.dataset.e === 'copy' ? keyAll({ en: JSON.parse(JSON.stringify(strip(S.doc.ko))) }).en : blankPanel();
    keyAll(S.doc);
    if (S.doc.cover && !S.doc.cover.alt) S.doc.cover.alt = { ko: '', en: '' };
    S.lang = 'en'; d.close(); drawTabs(); drawHead(); drawBlocks(); drawSide(); changed();
    toast(b.dataset.e === 'copy' ? '한국어 판을 복사했습니다. 영어로 고치십시오' : '영어 판을 만들었습니다');
  });
}
async function delPost() {
  const live = ['ko', 'en'].some(l => ['published', 'scheduled'].includes(S.meta[l]?.state));
  if (live) return toast('발행·예약 중인 판을 먼저 발행 취소하십시오');
  if (!(await confirmDlg('이 글 지우기', '글과 저장 기록을 모두 지웁니다. 되돌릴 수 없습니다. 올린 사진 파일은 남습니다.', '영구히 지우기', true))) return;
  try { clearTimeout(SAVE_T); S.dirty = false; await api('posts/' + encodeURIComponent(S.id), { method: 'DELETE' }); clearBackup(); toast('글을 지웠습니다'); location.hash = '#/'; }
  catch (e) { toast(e.message); }
}

/* ================= 길 ================= */
document.addEventListener('click', e => { if (e.target.closest('[data-a="theme"]') && S.view === 'list') cycleTheme(); });
async function route() {
  closeMenu(); pvClose(); clearSel();
  if (S.view === 'edit' && (S.dirty || S.saving)) { toast('저장하고 나갑니다'); await flush(); }
  const h = location.hash;
  if (h === '#/new') return createPost();
  const m = h.match(/^#\/p\/([^/?]+)/);
  if (m) return openPost(decodeURIComponent(m[1]));
  return showList();
}
addEventListener('hashchange', route);
route();

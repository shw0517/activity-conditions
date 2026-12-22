// 세계 지도 종목 고르기 — 12-21 대표 확정 시안(reports/GONOGO 분류·처음 필터 시안 (2026-12-21)) 그대로:
// 대분류 활동·명소·풍경 › 중분류 › 소분류(장소마다 붙은 세부 종목 a 49개) 체크박스. 따로 뜨는 창(폰 아래 90%, PC 왼쪽 420px),
// 이름 줄을 누르면 펼치기·접기(기본은 하나만 펼치기, '여러 개 펼치기' 켜면 여럿), 체크는 네모 칸만, 고른 것은 목록 위 칩(×로 풀기).
// 활동 안 '체험만 보기' = 업체가 처음인 사람을 받는 프로그램이 있거나(45차) 누구나 하는 곳만.
// 숫자: 지역 안에서는 그 지역 장소 수(setScope), 나라·세계 화면에서는 전체 수(acts.json).
// 고른 것은 이 브라우저에 저장('w:acts' 빈 목록 = 전부, ['__none'] = 하나도 안 고름 / 'w:easy'), 바뀌면 'wacts' 이벤트(지도 점·목록이 걸러짐).

const TREE = [
  ['활동', [
    ['바다·호수', ['scuba', 'freedive', 'snorkel', 'surf', 'paddle', 'raft', 'boat', 'whale', 'fish', 'swim']],
    ['하늘', ['paraglide', 'skydive', 'balloon', 'flight', 'sky_etc']],
    ['산·땅', ['hike', 'climb', 'cave', 'bike', 'zip', 'horse', 'camp', 'land_etc']],
    ['겨울', ['ski', 'glacier']],
    ['자연·동물', ['safari']],
    ['문화·쉼', ['culture', 'spring']],
  ]],
  ['명소', [
    ['역사·문화', ['ruin', 'castle', 'religion', 'museum', 'oldtown', 'landmark']],
    ['즐길 거리', ['park', 'zoo', 'theme']],
    ['그 밖의 명소', ['sight_etc']],
  ]],
  ['풍경', [
    ['해·하늘', ['sunset', 'stars', 'aurora']],
    ['자연', ['mountain', 'coast', 'waterfall', 'flower']],
    ['마을·전망', ['view', 'city', 'event']],
    ['그 밖의 풍경', ['scene_etc']],
  ]],
];
const ACT_IDS = new Set(TREE[0][1].flatMap(m => m[1]));
const ALL_IDS = TREE.flatMap(b => b[1].flatMap(m => m[1]));

let ACTS = null;
const NAME = {}, CNT = {};
const load = async () => {
  ACTS ||= fetch('/data/world/index/acts.json').then(r => r.json()).catch(() => []);
  const A = await ACTS; for (const a of A) { NAME[a.id] = a.n; CNT[a.id] = a.c; } return A;
};
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- 처음인 사람(체험만 보기) ----------
// 45차 결과(ex: y 업체 체험 있음 · f 업체 없이 가능 · n 자격 필요 · u 못 찾음)가 먼저, 없으면 '처음이어도되나' 낱말로(시안 level() 규칙과 같음)
const EXPERT = /불가|아니오|숙련|어드밴스드|인증|자격|딥|경험자|로컬/, TRIAL = /체험|탠덤|레슨|입문|DSD|헬멧|씨워커|잠수함|글라스|크루즈|패러세일|제트스키|업체 동반|수족관|해중|열기구/;
const SKILL = /다이빙|스쿠버|서핑|카약|SUP|카누|래프팅|클라이밍|캐녀닝/;
export function easyOf(p) {
  if (p.ex === 'y' || p.ex === 'f') return 1;
  if (p.ex === 'n') return 0;
  const v = String(p.ft || '').trim(), d = `${p.d || ''} ${p.n || ''}`;
  if (EXPERT.test(v)) return 0;
  if (TRIAL.test(v)) return 1;
  if (/^(가능|예)/.test(v) && (p.a === 'paraglide' || p.a === 'skydive')) return 1;
  if (/^어려움/.test(v) || !v || /^모름/.test(v)) return 0;
  if (SKILL.test(d) || ['scuba', 'freedive', 'surf', 'paddle', 'raft', 'climb'].includes(p.a)) return 0;
  return 1;
}

// ---------- 저장 ----------
function rawPicked() { try { return JSON.parse(localStorage.getItem('w:acts') || '[]'); } catch { return []; } }
export const easyOn = () => { try { return localStorage.getItem('w:easy') === '1'; } catch { return false; } };
const multiOn = () => { try { return localStorage.getItem('w:multi') === '1'; } catch { return false; } };
const onSet = () => { const r = rawPicked(); return r.includes('__none') ? new Set() : r.length ? new Set(r.filter(x => ALL_IDS.includes(x))) : new Set(ALL_IDS); };
// 예전 이름(다른 파일이 부름): 고른 세부 종목, 전부면 빈 모음
export function picked() { const s = onSet(); return s.size === ALL_IDS.length ? new Set() : s; }
function save(s, easy = easyOn()) {
  const arr = s.size === ALL_IDS.length ? [] : s.size ? [...s] : ['__none'];
  try { localStorage.setItem('w:acts', JSON.stringify(arr)); localStorage.setItem('w:easy', easy ? '1' : '0'); } catch { /* */ }
  dispatchEvent(new CustomEvent('wacts', { detail: arr }));
}
// 지도 점 거르기 식(MapLibre). 점 속성: a = 세부 종목, e = 처음인 사람 가능(1)
export function mapFilter() {
  const s = onSet(), easy = easyOn();
  if (s.size === ALL_IDS.length && !easy) return null;
  const ids = [...s], act = ids.filter(i => ACT_IDS.has(i)), rest = ids.filter(i => !ACT_IDS.has(i));
  if (!easy) return ['in', ['get', 'a'], ['literal', ids.length ? ids : ['__none']]];
  return ['any', ['in', ['get', 'a'], ['literal', rest.length ? rest : ['__none']]], ['all', ['in', ['get', 'a'], ['literal', act.length ? act : ['__none']]], ['==', ['get', 'e'], 1]]];
}
// 12-21 대표 '하나도 안 골랐는데 왜 점이 다 살아있음': 나라·지역 점도 고른 것에 맞춰 거름. 지역 점은 그 지역에 있는 종목(as = ',a,b,')으로
export function zoneFilter() {
  const s = onSet();
  if (s.size === ALL_IDS.length) return null;
  if (!s.size) return ['==', 1, 0];
  return ['any', ...[...s].map(i => ['in', `,${i},`, ['coalesce', ['get', 'as'], '']])];
}
export const noneOn = () => onSet().size === 0;
// 목록 한 줄이 보이는지(li 의 data-a · data-e)
export function rowOk(a, e) { const s = onSet(); if (!s.has(a)) return false; return !(easyOn() && ACT_IDS.has(a) && String(e) !== '1'); }
export const filtering = () => onSet().size !== ALL_IDS.length || easyOn();

// ---------- 지역 숫자 ----------
let SCOPE = null;   // { list:[{a,e}], name }
export function setScope(list, name) { SCOPE = list ? { list: list.map(p => ({ a: p.a, e: easyOf(p) })), name } : null; if (pnl?.classList.contains('open')) draw(); }
const cnt = i => (SCOPE ? SCOPE.list.filter(p => p.a === i).length : CNT[i] || 0);
const sum = ids => ids.reduce((a, i) => a + cnt(i), 0);

// ---------- 단추 · 칩 ----------
const activeN = () => (filtering() ? chipList().length : 0);
// 단추 글자 = 지금 고른 것 요약(12-21 대표: 제목·단추에 '필터' 두 번 → 단추는 고른 것). 안 고름 '전체 49종', 고름 '스쿠버 외 4종'(고른 것만 셈)
const btnLabel = () => {
  const s = onSet(), e = easyOn() ? ' · 체험만' : '';
  if (s.size === ALL_IDS.length) return `전체 ${ALL_IDS.length}종${e}`;
  if (!s.size) return '고른 종목 없음';
  const first = ALL_IDS.find(i => s.has(i));
  return `${SHORT(first)}${s.size > 1 ? ` 외 ${s.size - 1}종` : ''}${e}`;
};
export const actsButton = () => `<button type="button" class="wact-b${filtering() ? ' on' : ''}" aria-haspopup="dialog" aria-expanded="false">${esc(btnLabel())}</button>`;
// 칩은 큰 묶음(활동·명소·풍경)당 하나(12-21 대표): 하나 → 그 이름, 여럿 → '스쿠버 외 4종'(고른 것만 셈, '빼고'는 안 씀), 묶음 전부 → '활동 전체'. 4개 넘으면 '+n'(누르면 창)
const MAXC = 4;
const SHORT = i => { const full = String(NAME[i] || i), b = full.split('(')[0].trim() || full, t = b.length > 7 ? b.split('·')[0] : b, u = t.replace(/다이빙$/, ''); return u.length >= 3 ? u : t; };   // 칩용 짧은 이름: 길 때만 첫 낱말('동물원·수족관·테마파크·체험관'→'동물원'), '일출·일몰'은 그대로
function chipList() {
  const s = onSet(), out = [], keep = t => save(t.size ? t : new Set(ALL_IDS));
  if (easyOn()) out.push(['체험만', () => save(onSet(), false)]);
  if (s.size === ALL_IDS.length) return out;
  if (!s.size) { out.push(['고른 종목 없음', () => save(new Set(ALL_IDS))]); return out; }
  for (const [B, mids] of TREE) {
    const all = mids.flatMap(m => m[1]), on = all.filter(i => s.has(i));
    if (!on.length) continue;
    const offB = () => { const t = onSet(); all.forEach(i => t.delete(i)); keep(t); };
    out.push([on.length === all.length ? `${B} 전체` : on.length === 1 ? SHORT(on[0]) : `${SHORT(on[0])} 외 ${on.length - 1}종`, offB]);
  }
  return out;
}

function drawChips() {
  const ch = chipList(), n = filtering() ? ch.length : 0;
  document.querySelectorAll('.wf-chips').forEach(box => {
    box.hidden = !n;
    const vis = ch.length > MAXC ? ch.slice(0, MAXC - 1) : ch, more = ch.length - vis.length;
    box.innerHTML = n ? vis.map((c, i) => `<button type="button" class="wf-chip" data-i="${i}">${esc(c[0])}<i aria-hidden="true">✕</i></button>`).join('') + (more ? `<button type="button" class="wf-chip wf-more" aria-label="고른 것 ${more}개 더, 필터 창 열기">+${more}</button>` : '') : '';
    box.querySelector('.wf-more')?.addEventListener('click', e => { e.stopPropagation(); open(); });
    box.querySelectorAll('[data-i]').forEach(b => b.onclick = e => { e.stopPropagation(); ch[+b.dataset.i][1](); });
  });
  document.querySelectorAll('.wact-b').forEach(b => { b.classList.toggle('on', !!n); b.textContent = btnLabel(); });
}

// ---------- 창 ----------
const css = `.wact-b{all:unset;cursor:pointer;flex:none;font-size:14px;font-weight:600;padding:8px 12px;border-radius:10px;border:1px solid var(--line,#3a3b3e);background:var(--card,var(--surface,#232426));color:var(--fg,inherit);white-space:nowrap}
.wf-anchor{padding:2px 0 4px}.wf-anchor .wact-b{display:block;box-sizing:border-box;width:100%;text-align:left;padding:11px 14px}.wf-anchor .wact-b::after{content:'›';float:right;font-size:18px;line-height:18px;opacity:.6}
.s5-fsec .wf-chips{padding:0}
.wact-b.on{background:#4d8dff;color:#fff;border-color:#4d8dff}
.wl .wcity{flex:none}
.wf-chips{flex:none;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:8px 12px 2px}.wf-chips::-webkit-scrollbar{display:none}.wf-chips[hidden]{display:none}
.wf-chip{all:unset;cursor:pointer;flex:none;display:inline-flex;align-items:center;gap:4px;font-size:13px;white-space:nowrap;padding:5px 6px 5px 11px;border-radius:999px;border:1px solid rgba(127,127,127,.45)}
.wf-chip.wf-more{padding:5px 11px;font-weight:600}
.wf-chip i{font-style:normal;display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:rgba(127,127,127,.18);font-size:12px;opacity:.8}
.wf-scrim{position:fixed;inset:0;z-index:999;background:rgba(0,0,0,.4);opacity:0;pointer-events:none;transition:opacity .2s}.wf-scrim.open{opacity:1;pointer-events:auto}
.wf-p{--s:#1f1f1f;--s2:#2a2a2a;--t:#e8e8e8;--t3:#949494;--ln:#2e2e2e;--pick:#4d8dff;--pl:#8a8a8a;--okbg:#1d2b1c;
position:fixed;z-index:1000;left:0;right:0;bottom:0;height:90dvh;display:flex;flex-direction:column;background:var(--s);color:var(--t);border-radius:16px 16px 0 0;box-shadow:0 -4px 24px rgba(0,0,0,.3);font:15px/1.45 Pretendard,system-ui,sans-serif;transform:translateY(105%);visibility:hidden;transition:transform .28s cubic-bezier(.22,1,.36,1),visibility 0s .28s}
.wf-p.open{transform:none;visibility:visible;transition:transform .28s cubic-bezier(.22,1,.36,1)}
@media (min-width:760px){.wf-p{right:auto;top:0;width:420px;height:auto;border-radius:0 16px 16px 0;transform:translateX(-105%)}.wf-p .grab{display:none}}
.wf-p .grab{width:40px;height:4px;border-radius:2px;background:var(--pl);opacity:.5;margin:8px auto 0}
.wf-p .ph{display:flex;align-items:center;justify-content:space-between;padding:12px 8px 10px 16px;border-bottom:1px solid var(--ln)}.wf-p .ph b{font-size:17px}.wf-p .ph small{font-size:13px;color:var(--t3);font-weight:400;margin-left:6px}
.wf-p .ph button{all:unset;cursor:pointer;width:44px;height:44px;display:grid;place-items:center;font-size:16px;color:var(--t3)}
.wf-p .pb{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:10px 12px}
.wf-p .tools{display:flex;gap:6px;margin:0 0 6px}.wf-p .tools button{all:unset;cursor:pointer;font-size:13px;padding:7px 11px;border-radius:8px;background:var(--s2)}
.wf-p .row{display:flex;align-items:center;border-radius:8px}.wf-p .row.fold{cursor:pointer}.wf-p .row.fold:active{background:var(--s2)}
@media (hover:hover){.wf-p .row.fold:hover{background:var(--s2)}}
.wf-p .tog{flex:none;width:28px;text-align:center;color:var(--t3);font-size:22px;line-height:1;transition:transform .2s;transform:rotate(90deg)}.wf-p .tog.closed{transform:none}.wf-p .tog.leaf{visibility:hidden}
.wf-p .cb{flex:none;display:grid;place-items:center;width:40px;height:44px;cursor:pointer}
.wf-p .cb input{appearance:none;-webkit-appearance:none;width:22px;height:22px;margin:0;border:2px solid var(--pl);border-radius:5px;background:var(--s);display:grid;place-items:center;cursor:pointer}
.wf-p .cb input:checked,.wf-p .cb input:indeterminate{background:var(--pick);border-color:var(--pick)}
.wf-p .cb input:checked::after{content:"";width:6px;height:11px;border:solid #fff;border-width:0 2.5px 2.5px 0;transform:translateY(-1px) rotate(45deg)}
.wf-p .cb input::before{content:none!important;display:none!important}
.wf-p .cb input:indeterminate::after{content:"";width:10px;height:2.5px;border-radius:2px;background:#fff}
.wf-p .nm{flex:1;display:flex;align-items:center;min-height:44px;gap:8px}.wf-p .nm .n{margin-left:auto;font-size:12px;color:var(--t3);font-variant-numeric:tabular-nums;padding-right:6px}
.wf-p .nm.zero{opacity:.45}.wf-p .big>.row .nm{font-weight:700}
.wf-p .kids{margin-left:14px;padding-left:12px;border-left:1px solid var(--ln)}.wf-p .kids.closed{display:none}
.wf-p .easy{display:flex;align-items:center;margin:2px 0 4px;padding-right:10px;border-radius:8px;background:var(--okbg);font-size:14px;cursor:pointer}
.wf-p .multi{display:flex;align-items:center;margin-top:10px;padding-top:6px;border-top:1px solid var(--ln);font-size:13px;color:var(--t3);cursor:pointer}
.wf-p .pf{display:flex;gap:8px;padding:12px 16px calc(12px + env(safe-area-inset-bottom));border-top:1px solid var(--ln)}
.wf-p .pf button{all:unset;cursor:pointer;text-align:center;font-size:15px;padding:12px 14px;border-radius:10px}.wf-p .pf .rs{border:1px solid var(--pl)}.wf-p .pf .go{flex:1;background:var(--t);color:var(--s);font-weight:700}
:root[data-theme=light] .wf-p{--s:#f7f9f8;--s2:#eef2f0;--t:#101c22;--t3:#5d6d73;--ln:#d3dbd8;--pick:#1d5fd6;--pl:#7d8b90;--okbg:#dcefe5}
:root[data-theme=light] .wact-b.on{background:#1d5fd6;border-color:#1d5fd6}
@media (prefers-color-scheme: light){:root:not([data-theme=dark]) .wf-p{--s:#f7f9f8;--s2:#eef2f0;--t:#101c22;--t3:#5d6d73;--ln:#d3dbd8;--pick:#1d5fd6;--pl:#7d8b90;--okbg:#dcefe5}:root:not([data-theme=dark]) .wact-b.on{background:#1d5fd6;border-color:#1d5fd6}}`;

let pnl = null, scrim = null;
const openK = new Set();
const node = (key, name, n, depth, leaf, extra = '') => `<div class="node${depth === 0 ? ' big' : ''}" data-key="${key}"><div class="row${leaf ? '' : ' fold'}"><span class="tog ${leaf ? 'leaf' : openK.has(key) ? '' : 'closed'}" aria-hidden="true">›</span><label class="cb" aria-label="${esc(name)} 고르기"><input type="checkbox"></label><div class="nm${n ? '' : ' zero'}"><span>${esc(name)}</span><span class="n">${n.toLocaleString()}</span></div></div>${leaf ? '</div>' : `<div class="kids ${openK.has(key) ? '' : 'closed'}">${extra}`}`;

async function draw() {
  await load();
  if (!pnl) return;
  let h = '';
  TREE.forEach(([B, mids], bi) => {
    h += node(`b${bi}`, B, sum(mids.flatMap(m => m[1])), 0, false, bi === 0 ? '<label class="easy"><span class="cb"><input type="checkbox" class="ez"></span>체험만 보기 · 처음 해 봐도 되는 곳</label>' : '');
    mids.forEach(([M, ids], mi) => {
      if (ids.length === 1 && NAME[ids[0]] === M) { h += node(`l:${ids[0]}`, M, sum(ids), 1, true); return; }
      h += node(`b${bi}m${mi}`, M, sum(ids), 1, false) + ids.map(i => node(`l:${i}`, NAME[i] || i, cnt(i), 2, true)).join('') + '</div></div>';
    });
    h += '</div></div>';
  });
  pnl.querySelector('.tree').innerHTML = h;
  pnl.querySelector('.ph small').textContent = SCOPE ? `${SCOPE.name} 장소 수` : '전체 장소 수';
  pnl.querySelector('.multi input').checked = multiOn();
  pnl.querySelectorAll('.tree .node').forEach(d => {
    const key = d.dataset.key, ids = leavesOf(key);
    d.querySelector(':scope>.row .cb input').onchange = e => { const s = onSet(); ids.forEach(i => (e.target.checked ? s.add(i) : s.delete(i))); save(s); };
    const row = d.querySelector(':scope>.row');
    if (row.classList.contains('fold')) row.onclick = e => {
      if (e.target.closest('.cb')) return;
      const was = openK.has(key);
      if (!multiOn()) d.parentElement.querySelectorAll(':scope>.node').forEach(o => { if (o === d || !o.querySelector(':scope>.kids')) return; openK.delete(o.dataset.key); o.querySelector(':scope>.row .tog').classList.add('closed'); o.querySelector(':scope>.kids').classList.add('closed'); });
      if (was) openK.delete(key); else openK.add(key);
      row.querySelector('.tog').classList.toggle('closed', was); d.querySelector(':scope>.kids').classList.toggle('closed', was);
      if (!was) setTimeout(() => d.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 30);
    };
  });
  pnl.querySelector('.ez').onchange = e => save(onSet(), e.target.checked);
  sync();
}
function leavesOf(key) {
  if (key.startsWith('l:')) return [key.slice(2)];
  const m = key.match(/^b(\d+)(?:m(\d+))?$/), B = TREE[+m[1]][1];
  return m[2] != null ? B[+m[2]][1] : B.flatMap(x => x[1]);
}
function sync() {
  if (!pnl?.querySelector('.tree .node')) return;
  const s = onSet();
  pnl.querySelectorAll('.tree .node').forEach(d => {
    const ids = leavesOf(d.dataset.key), k = ids.filter(i => s.has(i)).length, inp = d.querySelector(':scope>.row .cb input');
    inp.checked = k === ids.length; inp.indeterminate = k > 0 && k < ids.length;
  });
  pnl.querySelector('.ez').checked = easyOn();
  const n = SCOPE ? SCOPE.list.filter(p => rowOk(p.a, p.e)).length : easyOn() ? null : [...s].reduce((a, i) => a + cnt(i), 0);
  pnl.querySelector('.go').textContent = n == null ? '결과 보기' : `결과 ${n.toLocaleString()}곳 보기`;
}
function build() {
  if (!document.getElementById('wact-css')) { const st = document.createElement('style'); st.id = 'wact-css'; st.textContent = css; document.head.appendChild(st); }
  if (pnl) return;
  scrim = document.createElement('div'); scrim.className = 'wf-scrim';
  pnl = document.createElement('div'); pnl.className = 'wf-p'; pnl.setAttribute('role', 'dialog'); pnl.setAttribute('aria-label', '활동 · 명소 · 풍경 고르기');
  pnl.innerHTML = `<div class="grab"></div><div class="ph"><b>활동 · 명소 · 풍경<small></small></b><button type="button" class="x" aria-label="닫기">✕</button></div>
<div class="pb"><div class="tools"><button type="button" class="all">전체 선택</button><button type="button" class="none">전체 해제</button></div><div class="tree"></div>
<label class="multi"><span class="cb"><input type="checkbox"></span>여러 개 펼치기 (끄면 하나를 펼칠 때 나머지는 접힙니다)</label></div>
<div class="pf"><button type="button" class="rs">처음으로</button><button type="button" class="go">결과 보기</button></div>`;
  document.body.append(scrim, pnl);
  scrim.onclick = () => close(); pnl.querySelector('.x').onclick = () => close(); pnl.querySelector('.go').onclick = () => close();
  pnl.querySelector('.all').onclick = () => save(new Set(ALL_IDS));
  pnl.querySelector('.none').onclick = () => save(new Set());
  pnl.querySelector('.rs').onclick = () => { openK.clear(); save(new Set(ALL_IDS), false); draw(); };
  pnl.querySelector('.multi input').onchange = e => { try { localStorage.setItem('w:multi', e.target.checked ? '1' : '0'); } catch { /* */ } };
}
function open() { build(); draw(); setTimeout(() => { pnl.classList.add('open'); scrim.classList.add('open'); }, 16); document.querySelectorAll('.wact-b').forEach(b => b.setAttribute('aria-expanded', 'true')); }
function close() { pnl?.classList.remove('open'); scrim?.classList.remove('open'); document.querySelectorAll('.wact-b').forEach(b => b.setAttribute('aria-expanded', 'false')); }

// 판 안의 단추 연결(판을 그린 뒤 부름). 검색줄(.srch) 밑에 고른 것 칩 줄을 붙임
export function wireActs(root) {
  build(); load().then(drawChips);
  const sr = root.querySelector('.srch, .wf-anchor');
  if (sr && !root.querySelector('.wf-chips')) sr.insertAdjacentHTML('afterend', '<div class="wf-chips" aria-label="고른 것" hidden></div>');
  root.querySelectorAll('.wact-b').forEach(b => b.onclick = e => { e.stopPropagation(); open(); });
  drawChips();
}
addEventListener('keydown', e => { if (e.key === 'Escape' && pnl?.classList.contains('open')) close(); });
addEventListener('wacts', () => { sync(); drawChips(); });

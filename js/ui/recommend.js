/* 추천 페이지 #/picks (3판 폰 2번, 12-22). 탭: 이번 달 · 이번 주말.
   - 이번 달: data/world/index/picks/<MM>.json(첫 화면 '12월에 가기 좋은 여행지' 줄과 같은 자료) → '아는 이름 · 나라' 사진 카드, '12월 좋은 곳 n'
   - 이번 주말: 첫 화면 '날씨 좋은 지역' 줄과 같은 계산(index/popular.json 인기 지역 40곳의 대표 지점을 world_judge.judgePlace 로) → 토·일 두 날 가운데 낮은 판정, 좋은 순
   - 이름은 data/known_names.json({지역 id: 아는 이름})으로 바꿈. 카드를 누르면 지도 판(window.__world.openZone), 카드 아래 작은 링크는 /w/z/<zid> 페이지
   - 판정은 낱말만 색(적기·가능·주의·불가). CSS 는 이 파일에서 넣음(styles.css 안 건드림) */
import { thumb } from './map.js?v=20261223130301';
import * as W from './world_judge.js?v=20261223130301';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const getJ = async u => { try { const r = await fetch(u); return r.ok ? await r.json() : null; } catch { return null; } };
const RANK = { 적기: 0, 가능: 1, 주의: 2, 불가: 3 };
const LVS = ['적기', '가능', '주의', '불가'];

let css = false;
function ensureCss() {
  if (css) return; css = true;
  const s = document.createElement('style');
  s.textContent = `
.rc{display:grid;gap:12px;color:var(--fg);font:400 15px/1.5 var(--font)}
.rc h2{margin:0;font:800 22px/1.25 var(--font);letter-spacing:-.02em}
.rc-tabs{display:flex;gap:18px;border-bottom:1px solid var(--line)}
.rc-tabs button{appearance:none;background:none;border:0;border-bottom:2px solid transparent;margin-bottom:-1px;padding:8px 0;color:var(--fg-3);font:500 15px/1.3 var(--font);cursor:pointer}
.rc-tabs button.on{color:var(--fg);font-weight:700;border-bottom-color:var(--fg)}
.rc-body{display:grid;gap:12px}
.rc-sub{margin:0;color:var(--fg-2);font-size:13px}
.rc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 12px}
@media (min-width:700px){.rc-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:20px 16px}}
@media (min-width:1100px){.rc-grid{grid-template-columns:repeat(4,minmax(0,1fr))}}
.rc-card{min-width:0;display:grid;gap:4px;align-content:start}
.rc-card button{appearance:none;display:grid;gap:6px;width:100%;padding:0;border:0;background:none;color:inherit;text-align:left;cursor:pointer;font:inherit}
.rc-ph{display:block;aspect-ratio:4/3;border-radius:8px;overflow:hidden;background:var(--surface-2)}
.rc-ph img{display:block;width:100%;height:100%;object-fit:cover}
.rc-card button:hover .rc-ph,.rc-row button:hover .rc-th{outline:1px solid var(--line-strong)}
.rc-nm{display:block;min-width:0;line-height:1.25}
.rc-nm b{display:block;font-size:17px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rc-nm em{display:block;font-style:normal;font-size:13px;color:var(--fg-2)}
.rc-mt{display:block;font-size:13px;color:var(--fg-2)}
.rc-pg{justify-self:start;font-size:12px;color:var(--fg-3);text-decoration:underline;text-underline-offset:3px}
.rc-list{display:grid;grid-template-columns:minmax(0,1fr);gap:0 24px}
@media (min-width:900px){.rc-list{grid-template-columns:repeat(2,minmax(0,1fr))}}
.rc-row{min-width:0;padding:10px 0;border-bottom:1px solid var(--line);display:grid;gap:2px}
.rc-row button{appearance:none;display:grid;grid-template-columns:72px minmax(0,1fr) auto;gap:12px;align-items:center;width:100%;padding:0;border:0;background:none;color:inherit;text-align:left;cursor:pointer;font:inherit}
.rc-th{display:block;width:72px;height:56px;border-radius:6px;overflow:hidden;background:var(--surface-2)}
.rc-th img{display:block;width:100%;height:100%;object-fit:cover}
.rc-row .rc-nm b{font-size:16px}
.rc-row .rc-pg{margin-left:84px}
.rc-v{font:700 15px/1.2 var(--font);white-space:nowrap}
.rc-v.k0{color:#d4af37}.rc-v.k1{color:#5fb36a}.rc-v.k2{color:#e3a33b}.rc-v.k3{color:#e5484d}
:root[data-theme="light"] .rc-v.k0{color:#806300}:root[data-theme="light"] .rc-v.k1{color:#2a7a37}:root[data-theme="light"] .rc-v.k2{color:#a85f00}:root[data-theme="light"] .rc-v.k3{color:#c0262d}
@media (prefers-color-scheme:light){:root:not([data-theme="dark"]) .rc-v.k0{color:#806300}:root:not([data-theme="dark"]) .rc-v.k1{color:#2a7a37}:root:not([data-theme="dark"]) .rc-v.k2{color:#a85f00}:root:not([data-theme="dark"]) .rc-v.k3{color:#c0262d}}
.rc-wait{margin:0;padding:24px 0;color:var(--fg-2);font-size:14px}
`;
  document.head.appendChild(s);
}

/* 이번 주말: 오늘이 토요일이면 오늘·내일, 일요일이면 오늘 하루, 그 밖엔 다가오는 토·일 */
function weekendDays() {
  const d = new Date(), w = d.getDay();
  if (w === 0) return [ymd(d)];
  const sat = new Date(d); sat.setDate(d.getDate() + (6 - w));
  const sun = new Date(sat); sun.setDate(sat.getDate() + 1);
  return [ymd(sat), ymd(sun)];
}

/* 지도 판으로: 지도 화면으로 돌아가 지구본이 준비되면 그 지역을 엶 */
async function openZone(zid) {
  location.hash = '#/map';
  for (let i = 0; i < 150; i++) { await new Promise(r => setTimeout(r, 100)); if (window.__world && document.querySelector('.we')) break; }
  await new Promise(r => setTimeout(r, 250));
  if (/^#\/map/.test(location.hash)) window.__world?.openZone(zid);
}

const fp = u => { const m = /^https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^/?#]+)/.exec(u || ''); return m ? `https://commons.wikimedia.org/wiki/Special:FilePath/${m[1]}?width=500` : u; };
const imgTag = (u, w) => (u ? `<img loading="lazy" decoding="async" src="${esc(thumb(u, w))}" data-o="${esc(u)}" alt="">` : '');
function wire(box) {
  box.querySelectorAll('img[data-o]').forEach(im => { im.onerror = () => { const n = +(im.dataset.t || 0) + 1, alt = [null, fp(im.dataset.o), im.dataset.o][n]; im.dataset.t = n; if (alt && alt !== im.src) im.src = alt; else if (n < 2) im.onerror(); else im.remove(); }; });   // 썸네일 → 위키미디어가 줄여 주는 주소 → 원본 순서(첫 화면 줄과 같음)
  box.querySelectorAll('[data-z]').forEach(b => { b.onclick = () => openZone(b.dataset.z); });
}
const nameOf = (KN, z) => `<span class="rc-nm"><b>${esc(KN[z.id] || z.n)}</b><em>${esc(z.c)}</em></span>`;
const pageLink = z => `<a class="rc-pg" href="/w/z/${encodeURIComponent(z.id)}">소개 페이지 보기</a>`;

let run = 0;
export async function renderPicks(root, tab0) {
  if (!root) return;
  ensureCss();
  document.getElementById('app')?.classList.add('app-wide');
  const mon = new Date().getMonth() + 1;
  let tab = tab0 === 'weekend' ? 'weekend' : 'month';
  const KN = (await getJ('/data/known_names.json')) || {};
  if (!document.body.contains(root)) return;

  const month = async box => {
    const my = ++run;
    box.innerHTML = '<p class="rc-wait">추천을 불러오는 중입니다.</p>';
    const picks = (await getJ(`/data/world/index/picks/${pad(mon)}.json`)) || [];
    if (my !== run || !document.body.contains(box)) return;
    // 같은 아는 이름(두바이가 두 지역)은 좋은 곳이 많은 쪽 하나만
    const seen = new Set(), list = [];
    for (const p of [...picks].sort((a, b) => (b.good || 0) - (a.good || 0))) { const k = (KN[p.id] || p.n) + '|' + p.c; if (seen.has(k)) continue; seen.add(k); list.push(p); }
    box.innerHTML = list.length ? `<p class="rc-sub">${mon}월이 시즌인 장소가 많은 순입니다.</p><div class="rc-grid">${list.map(p => `<div class="rc-card"><button type="button" data-z="${esc(p.id)}"><span class="rc-ph">${imgTag(p.hero, 500)}</span>${nameOf(KN, p)}<span class="rc-mt">${mon}월 좋은 곳 ${Number(p.good) || 0}</span></button>${pageLink(p)}</div>`).join('')}</div>`
      : '<p class="rc-wait">이번 달 추천 자료를 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.</p>';
    wire(box);
  };

  const weekend = async box => {
    const my = ++run, days = weekendDays();
    const lab = days.map(W.dateLabel).join(' ~ ');
    box.innerHTML = `<p class="rc-sub">${esc(lab)} · 판정 좋은 순입니다.${days.length > 1 ? ' 두 날 가운데 낮은 판정을 적었습니다.' : ''}</p><p class="rc-wait">날씨를 보는 중입니다.</p>`;
    const pop = (await getJ('/data/world/index/popular.json')) || [];
    const got = [];
    const fact = j => (j.clim ? (j.facts || '').replace('지난 5년 이맘때 ', '') : (j.facts || '').split(' · ').filter(x => /체감|비 /.test(x)).reverse().join(' · ').replace('체감 ', ''));
    const paint = done => {
      if (my !== run || !document.body.contains(box)) return;
      const best = [...got].sort((a, b) => a.r - b.r).slice(0, 24);
      box.querySelector('.rc-list')?.remove(); box.querySelector('.rc-wait')?.remove();
      box.insertAdjacentHTML('beforeend', best.length ? `<div class="rc-list">${best.map(({ z, j, r }) => `<div class="rc-row"><button type="button" data-z="${esc(z.id)}"><span class="rc-th">${imgTag(z.hero, 250)}</span><span>${nameOf(KN, z)}<span class="rc-mt">${esc(fact(j))}</span></span><b class="rc-v k${r}">${['GO', 'GO', '주의', 'NO-GO'][r]}</b></button>${pageLink(z)}</div>`).join('')}</div>${done ? '' : '<p class="rc-wait">나머지 지역을 보는 중입니다.</p>'}`
        : (done ? '<p class="rc-wait">이번 주말 판정을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.</p>' : '<p class="rc-wait">날씨를 보는 중입니다.</p>'));
      wire(box);
    };
    for (let i = 0; i < pop.length; i += 8) {   // 한 번에 8곳씩(첫 화면 줄과 같음)
      const js = await Promise.all(pop.slice(i, i + 8).map(async z => {
        try {
          const p = { id: z.id, a: 'sightsee', lat: z.lat, lon: z.lon, m: [] };
          const jj = await Promise.all(days.map(d => W.judgePlace(p, d, z.id)));
          if (jj.some(j => !(j?.level in RANK))) return null;
          const r = Math.max(...jj.map(j => RANK[j.level]));
          return { z, j: jj.find(j => RANK[j.level] === r), r };
        } catch { return null; }
      }));
      if (my !== run || !document.body.contains(box)) return;
      got.push(...js.filter(Boolean));
      paint(i + 8 >= pop.length);
    }
    if (!pop.length) paint(true);
  };

  const draw = () => {
    root.innerHTML = `<div class="rc"><h2>${tab === 'month' ? `${mon}월에 가기 좋은 곳` : '이번 주말 가기 좋은 곳'}</h2>
      <div class="rc-tabs" role="tablist"><button type="button" role="tab" data-tab="month" aria-selected="${tab === 'month'}" class="${tab === 'month' ? 'on' : ''}">이번 달</button><button type="button" role="tab" data-tab="weekend" aria-selected="${tab === 'weekend'}" class="${tab === 'weekend' ? 'on' : ''}">이번 주말</button></div>
      <div class="rc-body"></div></div>`;
    root.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { if (tab === b.dataset.tab) return; tab = b.dataset.tab; try { history.replaceState(history.state, '', tab === 'weekend' ? '#/picks/weekend' : '#/picks'); } catch { /* */ } draw(); }; });
    (tab === 'month' ? month : weekend)(root.querySelector('.rc-body'));
  };
  draw();
}

// 세계 자료(world) 서버 페이지 — 구글이 읽는 화면. 그때그때 그리기 + 캐시 (공사 4단계 12-20, 3판 겉모양 12-22)
// 정적 파일을 장소마다 만들지 않는다(파일 수 한도, 설계 문서 1절). 자료는 /data/world/ 아래 조각을 읽는다.
//   /w/<장소id>      장소 한 곳: 이름 · 종류 · 한 줄 · 좋은 시기 · 처음이어도 되나 · 날씨 대안 · 사진 · 이야기 재료 · 출처
//   /w/c/<나라코드>  나라(3판 PC 2 · 폰 3): 열두 달 막대 → 도시·지역 목록(아는 이름) → 대표 포인트
//   /w/z/<지역id>    도시·지역(3판 폰 4): 번호 점 지도 → 종류 탭 → 번호 목록(사진 · 좋은 시기)
//   /w/m/<1~12>      월별: 그 달이 좋은 시기에 드는 장소가 많은 도시·지역(장소 수 순 · 비율 순)
// 12-22 대표 결정: 검색에 여는 기준은 그 페이지 글만 본다(사진·지역 크기 무관).
//   장소 = 소개 한 줄 + 출처 + 이야기 있음 / 지역 = 장소 2곳 이상(1곳이면 장소 페이지와 같은 내용) / 나라 = 장소 있음 / 월별 = 12쪽 모두. 나머지는 noindex.
//   사이트맵은 tools/sitemap_w.py 가 같은 기준으로 만듦(stamp 때). 달 막대·월별 순위 자료는 tools/months_w.py → data/world/index/months.json
// 겉모양(3판): 사이트 다크 색 한 벌, 칩 모서리 6 · 단추 8, 글자 12 이상, 금색(--sig)은 로고와 켜진 메뉴 밑줄에만.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KIND = { exp: '체험', scene: '장면', sight: '명소' };
const KORDER = ['exp', 'scene', 'sight'];
const BASE = 'https://gonogo.kr';
const num = n => Number(n || 0).toLocaleString('ko-KR');
const nowMonth = () => new Date(Date.now() + 9 * 3600e3).getUTCMonth() + 1;   // 한국 시간 기준 이번 달
// 로고 L3 — js/app.js 의 LOGO_WM 그대로(12-22). 바꾸면 여기도 같이.
const LOGO = `<svg viewBox="-16 -16 315 72" class="logo-wm" aria-hidden="true" focusable="false"><path d="M33.4 8.8 A17.5 17.5 0 1 0 37.5 20 L21.0 20" fill="none" stroke="var(--fg)" stroke-width="5" stroke-linecap="butt" stroke-linejoin="miter"/><circle cx="67" cy="20" r="17.5" fill="none" stroke="var(--fg)" stroke-width="5"/><path d="M96.5 40 L96.5 2.5 L121.5 37.5 L121.5 0" fill="none" stroke="var(--fg)" stroke-width="5" stroke-linejoin="miter"/><circle cx="151" cy="20" r="17.5" fill="none" stroke="var(--fg)" stroke-width="5"/><path d="M211.4 8.8 A17.5 17.5 0 1 0 215.5 20 L199.0 20" fill="none" stroke="var(--fg)" stroke-width="5" stroke-linecap="butt" stroke-linejoin="miter"/><circle cx="254" cy="20" r="20" fill="var(--sig)" stroke="var(--sig)" stroke-width="0"/><line class="ray" x1="254.0" y1="-4.0" x2="254.0" y2="-12.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="266.0" y1="-0.8" x2="270.0" y2="-7.7" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="274.8" y1="8.0" x2="281.7" y2="4.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="278.0" y1="20.0" x2="286.0" y2="20.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="274.8" y1="32.0" x2="281.7" y2="36.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="266.0" y1="40.8" x2="270.0" y2="47.7" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="254.0" y1="44.0" x2="254.0" y2="52.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="242.0" y1="40.8" x2="238.0" y2="47.7" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="233.2" y1="32.0" x2="226.3" y2="36.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="230.0" y1="20.0" x2="222.0" y2="20.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="233.2" y1="8.0" x2="226.3" y2="4.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="242.0" y1="-0.8" x2="238.0" y2="-7.7" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/></svg>`;

// 좋은 달 배열 → '6~8월', '11~2월', '4~5월, 9~10월'
function ranges(ms) {
  const a = [...new Set((ms || []).filter(x => x >= 1 && x <= 12))].sort((x, y) => x - y);
  if (!a.length) return '';
  const g = [];
  for (const x of a) { const l = g[g.length - 1]; if (l && l[1] === x - 1) l[1] = x; else g.push([x, x]); }
  if (g.length > 1 && g[0][0] === 1 && g[g.length - 1][1] === 12) { const l = g.pop(); g[0][0] = l[0]; g.push(g.shift()); }   // 12월과 1월을 잇기
  return g.map(([s, e]) => (s === e ? `${s}` : `${s}~${e}`)).join(', ') + '월';
}
const season = p => ((p.m || []).length === 12 ? '연중' : (p.m || []).length ? `시즌 ${ranges(p.m)}` : '');
const MON = m => (m || []).length === 12 ? '연중' : ranges(m);

// 원본(수천 px) 대신 작은 사진 — js/ui/map.js thumb 과 같은 규칙(위키미디어는 정해진 너비만 줌)
const WS = [120, 250, 330, 500, 960, 1280];
function thumb(u, w = 330) {
  try {
    u = String(u || ''); const tw = WS.find(x => x >= w) || 1280;
    if (/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/[0-9a-f]\//.test(u)) u = u.split('?')[0];
    const t = /^https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\/thumb\/([0-9a-f])\/([0-9a-f]{2})\/([^/?#]+)\/\d+px-([^/?#]+)/.exec(u);
    if (t) return `https://upload.wikimedia.org/wikipedia/commons/thumb/${t[1]}/${t[2]}/${t[3]}/${tw}px-${t[4]}`;
    const m = /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/([0-9a-f])\/([0-9a-f]{2})\/([^/?#]+)$/.exec(u);
    if (m) return `https://upload.wikimedia.org/wikipedia/commons/thumb/${m[1]}/${m[2]}/${m[3]}/${tw}px-${m[3]}${/\.(tiff?|svg)$/i.test(m[3]) ? '.jpg' : ''}`;
    if (/^https:\/\/commons\.wikimedia\.org\/wiki\/Special:FilePath\//.test(u)) return u.split('?')[0] + `?width=${tw}`;
    if (/images\.pexels\.com/.test(u)) return u.split('?')[0] + `?auto=compress&w=${w}`;
    if (/images\.unsplash\.com/.test(u)) return u.split('?')[0] + `?w=${w}&q=70&auto=format`;
    return u;
  } catch { return u; }
}
// 사진 설명 페이지(출처 링크): 자료에 없으면 Special:FilePath 주소에서 만든다
const photoPage = (u, pg) => pg || (/Special:FilePath\/([^?#]+)/.exec(u || '') ? `https://commons.wikimedia.org/wiki/File:${/Special:FilePath\/([^?#]+)/.exec(u)[1]}` : (u || ''));
const img = (u, alt, w, cls = 'th') => u
  ? `<img class="${cls}" loading="lazy" decoding="async" src="${esc(thumb(u, w))}" alt="${esc(alt || '')}" onerror="this.style.visibility='hidden'">`
  : `<span class="${cls} none">사진 없음</span>`;

async function getJSON(env, req, path) {
  const r = await env.ASSETS.fetch(new URL(path, req.url));
  if (!r.ok) return null;
  try { return await r.json(); } catch { return null; }
}
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const crumbLd = items => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url })) });
const listLd = (name, items) => ({ '@context': 'https://schema.org', '@type': 'ItemList', name, numberOfItems: items.length, itemListElement: items.map(([n, url], i) => ({ '@type': 'ListItem', position: i + 1, name: n, url })) });
const credits = list => { const seen = new Set(); const li = list.filter(x => x && x.pg && !seen.has(x.pg) && seen.add(x.pg)); return li.length ? `<details class="cred"><summary>사진 출처 ${li.length}장</summary><ul>${li.map(x => `<li>${esc(x.n)}${x.by ? ` · ${esc(x.by)}` : ''}${x.lic ? ` · ${esc(x.lic)}` : ''} · <a href="${esc(x.pg)}" rel="nofollow noopener">원본</a></li>`).join('')}</ul></details>` : ''; };
const monthLinks = cur => `<nav class="mn" aria-label="월별 가기 좋은 여행지">${Array.from({ length: 12 }, (_, i) => `<a href="/w/m/${i + 1}"${cur === i + 1 ? ' class="on" aria-current="page"' : ''}>${i + 1}월</a>`).join('')}</nav>`;

const CSS = `:root{color-scheme:dark;--bg:#131313;--card:#1f1f1f;--cell:#2a2a2a;--line:#2e2e2e;--line2:#4a4a4a;--fg:#e8e8e8;--fg2:#b0b0b0;--fg3:#949494;--sig:#E9B949}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.6 "Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;font-variant-numeric:tabular-nums;word-break:keep-all;overflow-wrap:anywhere}
a{color:inherit}img{max-width:100%}
.bar{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:12px;height:56px;padding:0 16px;background:var(--bg);border-bottom:1px solid var(--line)}
.bar .logo{display:flex;align-items:center;flex:none;height:40px}.logo-wm{height:20px;width:auto;display:block}
.bar nav{margin-left:auto;display:flex;gap:14px;overflow-x:auto;scrollbar-width:none;white-space:nowrap}.bar nav::-webkit-scrollbar{display:none}
.bar nav a{display:flex;align-items:center;height:40px;font-size:13px;color:var(--fg2);text-decoration:none;border-bottom:2px solid transparent}.bar nav a.on{color:var(--fg);font-weight:700;border-bottom-color:var(--sig)}
main{max-width:1120px;margin:0 auto;padding:16px 16px 56px}
.crumb{font-size:13px;color:var(--fg3);margin:0 0 4px}.crumb a{text-decoration:none}.crumb a:hover{text-decoration:underline}
h1{font-size:22px;line-height:1.3;font-weight:800;margin:0 0 2px}h2{font-size:15px;font-weight:700;margin:28px 0 8px}
.sub{font-size:13px;color:var(--fg2);margin:0 0 12px}.lead{font-size:15px;color:var(--fg2);margin:8px 0 16px;max-width:720px}
.hd{display:flex;align-items:center;gap:12px;margin:28px 0 8px}.hd h2{margin:0}.hd .btn{margin-left:auto}
.btn{display:inline-flex;align-items:center;justify-content:center;height:40px;padding:0 14px;border:1px solid var(--line2);border-radius:8px;font-size:13px;font-weight:700;text-decoration:none;white-space:nowrap;background:transparent}.btn:hover{background:var(--cell)}
.th{display:block;width:56px;height:44px;border-radius:8px;object-fit:cover;background:var(--cell);flex:none}
.none{display:flex;align-items:center;justify-content:center;font-size:12px;color:var(--fg3);line-height:1.2;text-align:center}
.nm{font-size:15px;font-weight:700;line-height:1.35}.mt{font-size:13px;color:var(--fg3);line-height:1.45}.ssn{color:var(--fg3);font-weight:700}
.mb{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:4px;align-items:end;max-width:560px;margin:4px 0}
.mb a{display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:96px;padding:2px 2px 0;border:1px solid transparent;border-radius:6px;text-decoration:none}
.mb i{display:block;width:100%;background:var(--line2);border-radius:3px 3px 0 0}.mb small{font-size:12px;color:var(--fg3);line-height:1.7}
.mb .se i{background:var(--fg)}.mb .se small{color:var(--fg);font-weight:700}.mb .cur{border-color:var(--fg3)}.mb a:hover{background:var(--card)}
.cap{font-size:13px;color:var(--fg3);margin:6px 0 0;max-width:560px}
.zl,.rk,.pl{list-style:none;margin:0;padding:0}
.zl{display:grid;grid-template-columns:minmax(0,1fr);column-gap:24px}
.zl a,.rk a{display:grid;grid-template-columns:56px minmax(0,1fr) auto;gap:12px;align-items:center;min-height:64px;padding:10px 0;border-top:1px solid var(--line);text-decoration:none}
.zl a:hover .nm,.rk a:hover .nm,.pl a:hover .nm,.rc a:hover .nm{text-decoration:underline}
.chev{color:var(--fg3);font-size:15px}
.rc{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 12px}
.rc a{display:block;text-decoration:none}.rc .ph{display:block;width:100%;height:auto;aspect-ratio:4/3;border-radius:8px;object-fit:cover;background:var(--cell);margin-bottom:6px}
.rc em{font-style:normal;font-size:13px;color:var(--fg2);margin-left:6px;font-weight:400}
.wait{font-size:13px;color:var(--fg3);margin:12px 0 0}
.zw{display:grid;grid-template-columns:minmax(0,1fr);gap:16px}
.dm{position:relative;width:100%;max-height:320px;background:var(--card);border:1px solid var(--line2);border-radius:12px;overflow:hidden}
.dm .in{position:absolute;inset:20px 20px 44px}.dm .in a{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:#f1f1f1;color:#111;font-size:12px;font-weight:800;text-decoration:none;box-shadow:0 0 0 2px var(--card)}
.dm .in a[hidden]{display:none}.dm .in a.s{width:8px;height:8px;background:var(--fg3);box-shadow:none}.dm .in a:hover{background:#fff;z-index:99!important}
.dm .cp{position:absolute;left:12px;bottom:10px;font-size:12px;color:var(--fg3)}.dm .btn{position:absolute;right:8px;bottom:8px;height:32px;background:var(--card);font-size:12px}
.tabs{display:flex;gap:18px;border-bottom:1px solid var(--line);margin:0 0 4px;overflow-x:auto;scrollbar-width:none;white-space:nowrap}
.tabs button{appearance:none;background:none;border:0;border-bottom:2px solid transparent;margin-bottom:-1px;padding:10px 0;min-height:40px;font:inherit;font-size:13px;color:var(--fg3);cursor:pointer}.tabs button.on{color:var(--fg);font-weight:700;border-bottom-color:var(--fg)}
.pl li{border-top:1px solid var(--line)}.pl li:first-child{border-top:0}.pl li[hidden]{display:none}
.pl a{display:grid;grid-template-columns:22px 64px minmax(0,1fr);gap:10px;align-items:center;padding:10px 0;text-decoration:none;scroll-margin-top:72px}.pl .th{width:64px;height:48px}
.pl li:target{background:var(--card);box-shadow:-8px 0 0 var(--card),8px 0 0 var(--card)}
.n{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:#f1f1f1;color:#111;font-size:12px;font-weight:800}.n.x{background:none}
.ln{font-size:13px;color:var(--fg2);line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.mn{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;margin:12px 0 0}
.mn a{display:flex;align-items:center;justify-content:center;height:40px;border:1px solid var(--line);border-radius:8px;font-size:13px;color:var(--fg2);text-decoration:none}.mn a:hover{background:var(--card)}.mn a.on{background:var(--cell);color:var(--fg);font-weight:700;box-shadow:inset 0 -2px 0 var(--fg)}
.rk .r{font-size:13px;color:var(--fg2);white-space:nowrap;text-align:right}.rk .r small{display:block;font-size:12px;color:var(--fg3)}
.rk a{grid-template-columns:22px 56px minmax(0,1fr) auto;gap:10px}.rk .k{font-size:13px;color:var(--fg3);text-align:center}
.two{display:grid;grid-template-columns:minmax(0,1fr);gap:0 40px}
.cred{margin-top:32px;font-size:13px;color:var(--fg3)}.cred summary{cursor:pointer;min-height:32px}.cred ul{margin:8px 0 0;padding-left:18px}.cred li{margin:2px 0}
.foot{margin-top:32px;padding-top:16px;border-top:1px solid var(--line);font-size:13px;color:var(--fg3)}.foot p{margin:0 0 4px}
.tags{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 12px}.tag{font-size:13px;border:1px solid var(--line2);border-radius:6px;padding:2px 8px;color:var(--fg2)}
.place{max-width:760px}.place .lead{color:var(--fg);font-size:17px}
dl{display:grid;grid-template-columns:auto 1fr;gap:6px 16px;margin:0}dt{color:var(--fg3);font-size:13px;padding-top:2px}dd{margin:0}
.phg{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}.phg figure{margin:0}.phg img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:8px;background:var(--cell);display:block}
.phg figcaption{font-size:12px;color:var(--fg3);margin-top:2px}
ul.f{padding-left:18px;margin:0}ul.f li{margin:4px 0}.src{font-size:13px;color:var(--fg3)}
@media (min-width:600px){.rc{grid-template-columns:repeat(3,minmax(0,1fr))}.mc{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (min-width:760px){.bar{padding:0 24px}.bar nav{gap:22px}.bar nav a{font-size:15px}.logo-wm{height:24px}main{padding:24px 24px 72px}h1{font-size:28px}.zl{grid-template-columns:repeat(2,minmax(0,1fr))}.mn{grid-template-columns:repeat(12,minmax(0,1fr))}}
@media (min-width:960px){.zl{grid-template-columns:repeat(3,minmax(0,1fr))}.rc{grid-template-columns:repeat(6,minmax(0,1fr))}.rc.mc{grid-template-columns:repeat(4,minmax(0,1fr))}.two{grid-template-columns:repeat(2,minmax(0,1fr))}
.zw{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:32px;align-items:start}.zw .dmw{order:2;position:sticky;top:72px}.dm{max-height:none}}`;

function page({ title, body, canon, index = false, desc = '', image = '', extra = '' }) {
  const d = desc.replace(/\s+/g, ' ').trim().slice(0, 160);
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#131313">
<meta name="robots" content="${index ? 'index,follow,max-image-preview:large' : 'noindex'}"><title>${esc(title)} · GONOGO</title><link rel="canonical" href="${esc(canon)}">${d ? `<meta name="description" content="${esc(d)}">` : ''}
<meta property="og:type" content="website"><meta property="og:site_name" content="GONOGO"><meta property="og:title" content="${esc(title)}"><meta property="og:url" content="${esc(canon)}">${d ? `<meta property="og:description" content="${esc(d)}">` : ''}${image ? `<meta property="og:image" content="${esc(image)}"><meta name="twitter:card" content="summary_large_image">` : ''}
<link rel="icon" href="/img/brand/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<style>${CSS}</style>${extra}</head><body>
<header class="bar"><a class="logo" href="/" aria-label="GONOGO 처음으로">${LOGO}</a><nav aria-label="메뉴"><a class="on" href="/#/m">지도</a><a href="/#/activities">활동</a><a href="/#/together">소식</a><a href="/#/mine">찜 목록</a><a href="/#/settings">내 정보</a></nav></header>
<main>${body}
<footer class="foot"><p>좋은 시기는 장소마다 모은 자료 기준이며, 그해 날씨에 따라 달라질 수 있습니다.</p><p>운영 시간과 가격은 자주 바뀌어 싣지 않습니다. 가기 전에 공식 사이트나 지도 앱에서 확인해 주세요.</p></footer></main></body></html>`;
}

async function placePage(env, req, id) {
  const loc = await getJSON(env, req, `/data/world/index/loc/${id.slice(1, 3)}.json`);
  const at = loc?.[id];
  if (!at) return null;
  const [cc, zid] = at;
  const [list, zones, storyCC, countries, KN] = await Promise.all([
    getJSON(env, req, `/data/world/pt/${cc}/${zid}.json`),
    getJSON(env, req, `/data/world/zones/${cc}.json`),
    getJSON(env, req, `/data/world/story/${cc}.json`),   // 나라 묶음(tools/pack_world.py, 12-21 파일 수 한도)
    getJSON(env, req, `/data/world/countries.json`),
    getJSON(env, req, `/data/known_names.json`),
  ]);
  const p = (list || []).find(x => x.id === id);
  if (!p) return null;
  const story = (storyCC || {})[zid] || null;
  const z = (zones || []).find(x => x.id === zid) || { n: '' };
  const zn = (KN || {})[zid] || z.n;
  const c = (countries || []).find(x => x.code === cc) || { n: cc };
  const facts = story?.[id] || [];
  const closed = p.ac?.st === 'closed';
  const rows = [
    ['좋은 시기', p.s || MON(p.m)],
    ['처음이어도', p.ft],
    ['비 오는 날', p.wa],
    ['자세히', p.d],
    ['확인일', p.ck],
  ].filter(r => r[1]);
  const body = `<div class="place"><div class="crumb"><a href="/w/c/${esc(cc)}">${esc(c.n)}</a> › <a href="/w/z/${esc(zid)}">${esc(zn)}</a></div>
<h1>${esc(p.n)}</h1>
<div class="tags">${p.k.map(k => `<span class="tag">${KIND[k] || k}</span>`).join('')}${closed ? '<span class="tag">지금 갈 수 없음</span>' : ''}</div>
${p.l ? `<p class="lead">${esc(p.l)}</p>` : ''}
${closed ? `<p><b>지금 갈 수 없습니다.</b> ${esc(p.ac.why || '')}</p>` : ''}
<dl>${rows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>
${p.ph?.length ? `<h2>사진</h2><div class="phg">${p.ph.map(x => `<figure><img loading="lazy" decoding="async" src="${esc(thumb(x.u, 500))}" alt="${esc(x.w || p.n)}"><figcaption>${esc(x.by || '')} · ${esc(x.lic || '')} · <a href="${esc(x.pg || x.u)}" rel="nofollow noopener">원본</a></figcaption></figure>`).join('')}</div>` : ''}
${facts.length ? `<h2>알아 두면 좋은 것</h2><ul class="f">${facts.map(f => `<li>${esc(f.f)} ${f.u ? `<a class="src" href="${esc(f.u)}" rel="nofollow noopener">근거</a>` : ''}</li>`).join('')}</ul>` : ''}
<h2>출처</h2><p class="src">${p.src ? `<a href="${esc(p.src)}" rel="nofollow noopener">${esc(p.src.slice(0, 80))}</a>` : ''}${p.of ? ` · <a href="${esc(p.of)}" rel="nofollow noopener">공식 사이트</a>` : ''}${p.lat != null ? ` · 좌표 ${p.lat}, ${p.lon}` : ' · 좌표는 지역 대표점'}</p></div>`;
  return page({ title: p.n, body, canon: `${BASE}/w/${id}`, index: !!(p.l && p.src && facts.length), desc: p.l || '', image: p.ph?.[0] ? `${BASE}/og/w/ko/${id}.jpg` : '' });
}

// 공유 링크 /w/<id>?l=<언어> (12-23): 메신저에는 가로 티켓 미리보기, 사람이 누르면 바로 앱의 그 장소(판정 화면)로
const SL = {
  ko: ['', 'gonogo.kr', '오늘 가도 되는지 GO, 주의, NO-GO로 바로 확인하세요.'],
  en: ['/en', 'getgonogo.com', 'See today’s call: GO, Caution or NO-GO.'],
  ja: ['/ja', 'getgonogo.com', '今日行けるか、GO・注意・NO-GOですぐに確認できます。'],
  zh: ['/zh', 'getgonogo.com', '今天能不能去？GO、注意、NO-GO一目了然。'],
  es: ['/es', 'getgonogo.com', 'Mira si hoy se puede ir: GO, Precaución o NO-GO.'],
};
async function sharePage(env, req, id, l) {
  const at = (await getJSON(env, req, `/data/world/index/loc/${id.slice(1, 3)}.json`))?.[id];
  if (!at) return null;
  const [list, nm] = await Promise.all([getJSON(env, req, `/data/world/pt/${at[0]}/${at[1]}.json`), l === 'ko' ? null : getJSON(env, req, `/data/i18n/names/${l}/${at[0]}.json`)]);
  const p = (list || []).find(x => x.id === id); if (!p) return null;
  const cut = s => { let o; s = String(s || ''); while (o !== s) { o = s; s = s.replace(/\s*[(\uFF08][^()\uFF08\uFF09]*[)\uFF09]/g, ''); } return s.trim(); }, name = cut(nm?.x?.[p.n] || nm?.x?.[cut(p.n)] || p.n) || p.n;
  const [pre, host, desc] = SL[l], to = `${pre}/#/w/${id}`, im = p.ph?.[0] ? `/og/w/${l === 'ko' ? 'ko' : 'en'}/${id}.jpg` : `/og/home-${l === 'ko' ? 'ko' : 'en'}.jpg`, B = `https://${host}`;
  return `<!doctype html><html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(name)} · GONOGO</title><link rel="canonical" href="${BASE}/w/${id}">
<meta name="description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:site_name" content="GONOGO"><meta property="og:title" content="${esc(name)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${B}/w/${id}?l=${l}"><meta property="og:image" content="${B}${im}"><meta property="og:image:width" content="${p.ph?.[0] ? 1000 : 1200}"><meta property="og:image:height" content="${p.ph?.[0] ? 525 : 630}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${B}${im}">
<style>html{background:#131314;color:#fff;font:16px system-ui}a{color:#fff}body{margin:24px}</style><script>location.replace(${JSON.stringify(to)})</script></head><body><a href="${to}">${esc(name)}</a></body></html>`;
}

// 번호 점 지도: 장소 좌표를 지역 범위에 맞춰 찍는다(바탕 지도 없음). 앞 40곳은 번호 점, 그 뒤는 작은 점.
function dotMap(pts, zid) {
  if (!pts.length) return '';
  let lons = pts.map(p => p.lon);
  if (Math.max(...lons) - Math.min(...lons) > 180) lons = lons.map(x => (x < 0 ? x + 360 : x));   // 날짜 변경선에 걸친 지역
  const lats = pts.map(p => p.lat), k = Math.cos(((Math.min(...lats) + Math.max(...lats)) / 2) * Math.PI / 180) || 1;
  const xs = lons.map(x => x * k), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...lats), y1 = Math.max(...lats);
  const sx = Math.max(x1 - x0, 1e-4), sy = Math.max(y1 - y0, 1e-4);
  const ar = Math.min(2.2, Math.max(1.3, sx / sy));   // 칸 가로:세로
  // 칸 안에 비율을 지켜 가운데 맞춤
  const fw = sx / sy >= ar ? 1 : (sx / sy) / ar, fh = sx / sy >= ar ? ar / (sx / sy) : 1;
  const dots = pts.map((p, i) => {
    const x = 50 + ((xs[i] - x0) / sx - 0.5) * fw * 100, y = 50 - ((lats[i] - y0) / sy - 0.5) * fh * 100;
    return `<a${i >= 40 ? ' class="s"' : ''} href="#p-${esc(p.id)}" data-k="${p.k.join(' ')}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;z-index:${pts.length - i}" aria-label="${i + 1}번 ${esc(p.n)}">${i < 40 ? i + 1 : ''}</a>`;
  }).reverse().join('');
  return `<div class="dmw"><div class="dm" style="aspect-ratio:${ar.toFixed(2)}" role="group" aria-label="장소 위치 점 지도"><div class="in">${dots}</div><span class="cp">번호는 목록과 같습니다</span><a class="btn" href="/#/m/${esc(zid)}">지도로 보기</a></div></div>`;
}

async function zonePage(env, req, zid) {
  const cc = zid.split('-')[0];
  const [list, zones, countries, KN] = await Promise.all([
    getJSON(env, req, `/data/world/pt/${cc}/${zid}.json`),
    getJSON(env, req, `/data/world/zones/${cc}.json`),
    getJSON(env, req, `/data/world/countries.json`),
    getJSON(env, req, `/data/known_names.json`),
  ]);
  const z = (zones || []).find(x => x.id === zid);
  if (!z || !list) return null;
  const c = (countries || []).find(x => x.code === cc) || { n: cc };
  const name = (KN || {})[zid] || z.n, orig = name !== z.n ? z.n : '';
  const mo = nowMonth();
  // 지도에 찍을 수 있는 곳(좌표 있음)이 먼저 = 번호, 좌표 없는 곳은 번호 없이 끝에
  // 순서: 지역 대표 장소(top) → 사진 있는 곳(알려진 순) → 나머지
  const topAt = new Map((z.top || []).map((id, i) => [id, i]));
  const rank = p => (topAt.has(p.id) ? topAt.get(p.id) : 1e3 + (p.ph?.[0] ? 0 : 1e3) - Math.min(p.pop || 0, 999));
  const sorted = list.map((p, i) => [rank(p), i, p]).sort((x, y) => x[0] - y[0] || x[1] - y[1]).map(x => x[2]);
  const withPt = sorted.filter(p => p.lat != null && p.lon != null), noPt = sorted.filter(p => p.lat == null || p.lon == null);
  const kn = k => list.filter(p => (p.k || []).includes(k)).length;
  const good = list.filter(p => (p.m || []).includes(mo)).length;
  const row = (p, i) => {
    const s = season(p), closed = p.ac?.st === 'closed';
    const meta = [(p.k || []).map(k => KIND[k] || k).join(' · '), s ? `<b class="ssn">${esc(s)}</b>` : '', closed ? '지금 갈 수 없음' : '', i == null ? '지도 위치 없음' : ''].filter(Boolean).join(' · ');
    return `<li id="p-${esc(p.id)}" data-k="${(p.k || []).join(' ')}"><a href="/w/${esc(p.id)}"><b class="n${i == null ? ' x' : ''}">${i == null ? '' : i + 1}</b>${img(p.ph?.[0]?.u, p.ph?.[0]?.w || p.n, 250)}<span><span class="nm">${esc(p.n)}</span><span class="mt" style="display:block">${meta}</span>${p.l ? `<span class="ln">${esc(p.l)}</span>` : ''}</span></a></li>`;
  };
  const tabs = `<div class="tabs" role="tablist" aria-label="종류"><button type="button" class="on" data-t="">전체 ${num(list.length)}</button>${KORDER.filter(kn).map(k => `<button type="button" data-t="${k}">${KIND[k]} ${num(kn(k))}</button>`).join('')}</div>`;
  const body = `<div class="crumb"><a href="/">세계</a> › <a href="/w/c/${esc(cc)}">${esc(c.n)}</a> › ${esc(name)}</div>
<h1>${esc(name)}</h1><p class="sub">${esc(c.n)}${orig ? ` ${esc(orig)}` : ''} · 장소 ${num(list.length)}곳${good ? ` · <a href="/w/m/${mo}">${mo}월</a>이 좋은 시기인 곳 ${num(good)}곳` : ''}</p>
<div class="zw">${dotMap(withPt, zid)}<div>${tabs}<ol class="pl">${withPt.map((p, i) => row(p, i)).join('')}${noPt.map(p => row(p, null)).join('')}</ol></div></div>
${credits(list.filter(p => p.ph?.[0]).map(p => ({ n: p.n, ...p.ph[0] })))}
<script>(function(){var t=document.querySelectorAll('.tabs button'),r=document.querySelectorAll('.pl li,.dm .in a');t.forEach(function(b){b.onclick=function(){t.forEach(function(x){x.classList.toggle('on',x===b)});var k=b.dataset.t;r.forEach(function(e){e.hidden=!!k&&(' '+e.dataset.k+' ').indexOf(' '+k+' ')<0})}})})()</script>`;
  const kinds = KORDER.filter(kn).map(k => `${KIND[k]} ${kn(k)}곳`).join(', ');
  const hero = z.hero?.u || z.cover || list.find(p => p.ph?.[0])?.ph[0].u || '';
  const extra = ld(crumbLd([['GONOGO', BASE + '/'], [c.n, `${BASE}/w/c/${cc}`], [name, `${BASE}/w/z/${zid}`]])) + ld(listLd(`${name} 가볼 만한 곳`, [...withPt, ...noPt].slice(0, 100).map(p => [p.n, `${BASE}/w/${p.id}`])));
  return page({ title: `${name} 가볼 만한 곳 ${list.length}곳 · ${c.n}`, body, canon: `${BASE}/w/z/${zid}`, index: list.length >= 2, desc: `${c.n} ${name}에서 가볼 만한 장소 ${list.length}곳을 모았습니다. ${kinds}. 장소마다 좋은 시기와 사진을 함께 볼 수 있습니다.`, image: hero ? thumb(hero, 960) : '', extra });
}

async function countryPage(env, req, cc) {
  const [zones, countries, KN, MJ] = await Promise.all([
    getJSON(env, req, `/data/world/zones/${cc}.json`), getJSON(env, req, `/data/world/countries.json`),
    getJSON(env, req, `/data/known_names.json`), getJSON(env, req, `/data/world/index/months.json`),
  ]);
  const c = (countries || []).find(x => x.code === cc);
  if (!c || !zones) return null;
  const kname = z => (KN || {})[z.id] || z.n;
  const live = zones.filter(z => z.c > 0).sort((a, b) => b.c - a.c), wait = zones.filter(z => !(z.c > 0));
  const mo = nowMonth();
  // ① 언제 가면 좋은지: 달마다 좋은 시기인 장소 수
  const mc = MJ?.c?.[cc], max = mc ? Math.max(...mc) : 0;
  let bars = '';
  if (max > 0) {
    const best = mc.map((v, i) => (v >= max * 0.9 ? i + 1 : 0)).filter(Boolean);
    const flat = Math.min(...mc) >= max * 0.9;
    bars = `<h2>언제 가면 좋은지</h2><div class="mb">${mc.map((v, i) => `<a class="${!flat && best.includes(i + 1) ? 'se' : ''}${mo === i + 1 ? ' cur' : ''}" href="/w/m/${i + 1}" aria-label="${i + 1}월 좋은 시기인 장소 ${num(v)}곳"><i style="height:${Math.round(4 + 64 * v / max)}px"></i><small>${i + 1}</small></a>`).join('')}</div>
<p class="cap">달마다 좋은 시기인 장소 수입니다. ${flat ? '달마다 큰 차이가 없습니다.' : `가장 많은 달은 ${ranges(best)}입니다.`} ${mo}월은 ${num(mc[mo - 1])}곳입니다.</p>`;
  }
  // ③ 대표 포인트: 장소 많은 지역 6곳에서 사진 있는 대표 장소 하나씩
  const reps = (await Promise.all(live.slice(0, 6).map(async z => {
    const P = await getJSON(env, req, `/data/world/pt/${cc}/${z.id}.json`);
    if (!P) return null;
    const by = new Map(P.map(p => [p.id, p]));
    const p = (z.top || []).map(id => by.get(id)).find(p => p?.ph?.[0]) || P.find(p => p.ph?.[0]);
    return p ? { p, z } : null;
  }))).filter(Boolean);
  const zph = z => z.hero?.u || z.cover || '';
  const body = `<div class="crumb"><a href="/">세계</a> › ${esc(c.n)}</div>
<h1>${esc(c.n)}</h1><p class="sub">장소 ${num(c.c)}곳 · 도시·지역 ${num(live.length)}곳</p>
${bars}
<div class="hd"><h2>도시·지역</h2><a class="btn" href="/#/m/${esc(cc)}">지도로 보기</a></div>
<ul class="zl">${live.map(z => { const k = kname(z); return `<li><a href="/w/z/${esc(z.id)}">${img(zph(z), '', 120)}<span><span class="nm" style="display:block">${esc(k)}</span><span class="mt">${k !== z.n ? `${esc(z.n)} · ` : ''}장소 ${num(z.c)}곳</span></span><span class="chev" aria-hidden="true">›</span></a></li>`; }).join('')}</ul>
${wait.length ? `<p class="wait">장소를 준비하고 있는 지역 ${wait.length}곳: ${wait.map(z => esc(kname(z))).join(', ')}</p>` : ''}
${reps.length ? `<h2>대표 포인트</h2><ul class="rc">${reps.map(({ p, z }) => `<li><a href="/w/${esc(p.id)}">${img(p.ph[0].u, p.ph[0].w || p.n, 330, 'ph')}<span class="nm">${esc(p.n)}</span><span class="mt" style="display:block">${esc(kname(z))}</span></a></li>`).join('')}</ul>` : ''}
${credits([...reps.map(({ p }) => ({ n: p.n, ...p.ph[0] })), ...live.filter(zph).map(z => ({ n: kname(z), by: z.hero?.by, lic: z.hero?.lic, pg: photoPage(zph(z), z.hero?.pg) }))])}`;
  const tops = live.slice(0, 5).map(kname).join(', ');
  const best = max > 0 ? ranges(mc.map((v, i) => (v >= max * 0.9 ? i + 1 : 0)).filter(Boolean)) : '';
  const extra = ld(crumbLd([['GONOGO', BASE + '/'], [c.n, `${BASE}/w/c/${cc}`]])) + ld(listLd(`${c.n} 도시·지역`, live.slice(0, 100).map(z => [kname(z), `${BASE}/w/z/${z.id}`])));
  const hero = live.map(zph).find(Boolean);
  return page({ title: `${c.n} 여행 · 언제 가면 좋은지와 도시·지역 ${live.length}곳`, body, canon: `${BASE}/w/c/${cc}`, index: c.c > 0, desc: `${c.n} 여행 장소 ${num(c.c)}곳을 도시·지역 ${live.length}곳으로 나눠 보여 드립니다.${best ? ` 좋은 시기인 장소가 가장 많은 달은 ${best}입니다.` : ''}${tops ? ` ${tops}.` : ''}`, image: hero ? thumb(hero, 960) : '', extra });
}

async function monthPage(env, req, mo) {
  const [MJ, countries, KN] = await Promise.all([getJSON(env, req, `/data/world/index/months.json`), getJSON(env, req, `/data/world/countries.json`), getJSON(env, req, `/data/known_names.json`)]);
  const T = MJ?.top?.[String(mo)];
  if (!T) return null;
  const cn = new Map((countries || []).map(c => [c.code, c.n]));
  const it = r => ({ id: r[0], good: r[1], all: r[2], name: (KN || {})[r[0]] || r[3], cc: r[0].split('-')[0], c: cn.get(r[0].split('-')[0]) || '', ph: r[4], pg: photoPage(r[4], r[5]) });
  const N = T.n.map(it), R = T.r.map(it);
  const frac = x => `${num(x.good)}/${num(x.all)}곳`;
  const card = x => `<li><a href="/w/z/${esc(x.id)}">${img(x.ph, '', 500, 'ph')}<span class="nm">${esc(x.name)}<em>${esc(x.c)}</em></span><span class="mt" style="display:block">${frac(x)}</span></a></li>`;
  const line = (x, i, right) => `<li><a href="/w/z/${esc(x.id)}"><span class="k">${i}</span>${img(x.ph, '', 120)}<span><span class="nm" style="display:block">${esc(x.name)}</span><span class="mt">${esc(x.c)}</span></span><span class="r">${right}</span></a></li>`;
  const prev = mo === 1 ? 12 : mo - 1, next = mo === 12 ? 1 : mo + 1;
  const body = `<div class="crumb"><a href="/">세계</a> › 월별 여행지</div>
<h1>${mo}월에 가기 좋은 여행지</h1>
<p class="lead">${mo}월이 좋은 시기에 드는 장소가 많은 도시·지역을 모았습니다. 전 세계 장소 ${num(MJ.all)}곳에 적어 둔 좋은 달로 셌고, 숫자는 ${mo}월이 좋은 시기인 장소 수와 그 지역 전체 장소 수입니다.</p>
${monthLinks(mo)}
<div class="hd"><h2>${mo}월이 좋은 시기인 장소가 많은 곳</h2><a class="btn" href="/#/m">지도로 보기</a></div>
<ul class="rc mc">${N.slice(0, 12).map(card).join('')}</ul>
<div class="two"><section><h2>장소 수 순 13~${N.length}위</h2><ol class="rk">${N.slice(12).map((x, i) => line(x, i + 13, frac(x))).join('')}</ol></section>
<section><h2>비율 순 · 장소 15곳 이상인 지역</h2><ol class="rk">${R.map((x, i) => line(x, i + 1, `${Math.round(100 * x.good / x.all)}%<small>${frac(x)}</small>`)).join('')}</ol></section></div>
<p class="wait"><a href="/w/m/${prev}">${prev}월에 가기 좋은 여행지</a> · <a href="/w/m/${next}">${next}월에 가기 좋은 여행지</a></p>
${credits([...N, ...R].map(x => ({ n: x.name, pg: x.pg })))}`;
  const tops = N.slice(0, 6).map(x => x.name).join(', ');
  const extra = ld(crumbLd([['GONOGO', BASE + '/'], [`${mo}월에 가기 좋은 여행지`, `${BASE}/w/m/${mo}`]])) + ld(listLd(`${mo}월에 가기 좋은 여행지`, N.map(x => [`${x.name} · ${x.c}`, `${BASE}/w/z/${x.id}`])));
  return page({ title: `${mo}월에 가기 좋은 여행지`, body, canon: `${BASE}/w/m/${mo}`, index: true, desc: `${mo}월이 좋은 시기인 장소가 많은 도시와 지역 순위입니다. ${tops} 등 전 세계 장소 ${num(MJ.all)}곳의 좋은 달 자료로 셌습니다.`, image: N[0]?.ph ? thumb(N[0].ph, 960) : '', extra });
}

export async function onRequestGet({ request, env, params }) {
  const parts = [].concat(params.path || []);
  const cache = caches.default;
  // 12-22 피클 09: 자료를 고쳐 올려도 하루 동안 옛 페이지(내부 메모)가 나오던 것 → 캐시 열쇠에 사이트 버전
  const ver = (await getJSON(env, request, '/version.json'))?.v || '';
  // 나라·지역 페이지는 '이번 달' 칸이 있어 달이 바뀌면 새로 그린다
  const key = new Request(request.url.split('#')[0] + (request.url.includes('?') ? '&' : '?') + '__v=' + ver + '.' + nowMonth(), { method: 'GET' });
  const hit = await cache.match(key);
  if (hit) return hit;
  let html = null;
  if (parts[0] === 'z' && /^[A-Z]{2}-[0-9a-f]{6}$/.test(parts[1] || '')) html = await zonePage(env, request, parts[1]);
  else if (parts[0] === 'c' && /^[A-Z]{2}$/.test(parts[1] || '')) html = await countryPage(env, request, parts[1]);
  else if (parts[0] === 'm' && /^([1-9]|1[0-2])$/.test(parts[1] || '') && parts.length === 2) html = await monthPage(env, request, +parts[1]);
  else if (/^w[0-9a-f]{8}\d*$/.test(parts[0] || '')) { const l = new URL(request.url).searchParams.get('l'); html = l && Object.hasOwn(SL, l) ? await sharePage(env, request, parts[0], l) : await placePage(env, request, parts[0]); }
  if (!html) return new Response('찾는 장소가 없습니다.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const res = new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600, s-maxage=86400' } });
  await cache.put(key, res.clone());
  return res;
}

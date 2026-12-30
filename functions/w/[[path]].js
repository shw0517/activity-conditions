// 세계 자료(world) 서버 페이지 — 구글이 읽는 화면. 그때그때 그리기 + 캐시 (공사 4단계 12-20, 3판 겉모양 12-22)
// 정적 파일을 장소마다 만들지 않는다(파일 수 한도, 설계 문서 1절). 자료는 /data/world/ 아래 조각을 읽는다.
//   /w/<장소id>      장소 한 곳: 이름 · 종류 · 한 줄 · 좋은 시기 · 처음이어도 되나 · 날씨 대안 · 사진 · 이야기 재료 · 출처
//   /w/c/<나라코드>  나라(3판 PC 2 · 폰 3): 열두 달 막대 → 도시·지역 목록(아는 이름) → 대표 포인트
//   /w/z/<지역id>    도시·지역(3판 폰 4): 번호 점 지도 → 종류 탭 → 번호 목록(사진 · 좋은 시기)
//   /w/m/<1~12>      월별: 그 달이 좋은 시기에 드는 장소가 많은 도시·지역(장소 수 순 · 비율 순)
// 12-22 대표 결정: 검색에 여는 기준은 그 페이지 글만 본다(사진·지역 크기 무관).
//   장소 = 소개 한 줄 + 출처 + 이야기 있음 / 지역 = 장소 2곳 이상(1곳이면 장소 페이지와 같은 내용) / 나라 = 장소 있음 / 월별 = 12쪽 모두. 나머지는 noindex.
//   사이트맵은 tools/sitemap_w.py 가 같은 기준으로 만듦(stamp 때). 달 막대·월별 순위 자료는 tools/months_w.py → data/world/index/months.json
// 겉모양(12-24 대표 승인): 앱 장소 화면(js/ui/vd.js heroHtml, css/nh.css .vhero)과 같은 모양 — 큰 사진 위 이름·오늘은·큰 판정. 밝게·어둡게는 기기 설정대로. 칩 모서리 6 · 단추 8, 글자 12 이상, 금색은 로고에만.
// 판정 = R2 pre/h/all-<시각%48>.json(앱 목록과 같은 값). 장소 순번은 index/loc 의 셋째 값(tools/loc_idx.py), 목록 지문(_h)이 다르면 판정 없이 앱으로 안내
import { polite } from '../../js/engine/polite.js';
import { shutOn, shutWord, seasonHard, inSeason, setSS, ssOf, ssAt } from '../../js/engine/shut.js';
import { tzAt, offAt } from '../_tz.js';
import { offsetFor } from '../_wxlib.js';
import { koName } from '../../js/ui/pname.js';
import { langIdx, altLinks } from '../_wl.js';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KIND = { exp: '체험', scene: '장면', sight: '명소' };
const KORDER = ['exp', 'scene', 'sight'];
const BASE = 'https://gonogo.kr';
const num = n => Number(n || 0).toLocaleString('ko-KR');
const nowMonth = () => new Date(Date.now() + 9 * 3600e3).getUTCMonth() + 1;   // 한국 시간 기준 이번 달
// 로고 L3 — js/app.js 의 LOGO_WM 그대로(12-22). 바꾸면 여기도 같이.
export const LOGO = `<svg viewBox="-16 -16 315 72" class="logo-wm" aria-hidden="true" focusable="false"><path d="M33.4 8.8 A17.5 17.5 0 1 0 37.5 20 L21.0 20" fill="none" stroke="var(--fg)" stroke-width="5" stroke-linecap="butt" stroke-linejoin="miter"/><circle cx="67" cy="20" r="17.5" fill="none" stroke="var(--fg)" stroke-width="5"/><path d="M96.5 40 L96.5 2.5 L121.5 37.5 L121.5 0" fill="none" stroke="var(--fg)" stroke-width="5" stroke-linejoin="miter"/><circle cx="151" cy="20" r="17.5" fill="none" stroke="var(--fg)" stroke-width="5"/><path d="M211.4 8.8 A17.5 17.5 0 1 0 215.5 20 L199.0 20" fill="none" stroke="var(--fg)" stroke-width="5" stroke-linecap="butt" stroke-linejoin="miter"/><circle cx="254" cy="20" r="20" fill="var(--sig)" stroke="var(--sig)" stroke-width="0"/><line class="ray" x1="254.0" y1="-4.0" x2="254.0" y2="-12.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="266.0" y1="-0.8" x2="270.0" y2="-7.7" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="274.8" y1="8.0" x2="281.7" y2="4.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="278.0" y1="20.0" x2="286.0" y2="20.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="274.8" y1="32.0" x2="281.7" y2="36.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="266.0" y1="40.8" x2="270.0" y2="47.7" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="254.0" y1="44.0" x2="254.0" y2="52.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="242.0" y1="40.8" x2="238.0" y2="47.7" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="233.2" y1="32.0" x2="226.3" y2="36.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="230.0" y1="20.0" x2="222.0" y2="20.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="233.2" y1="8.0" x2="226.3" y2="4.0" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/><line class="ray" x1="242.0" y1="-0.8" x2="238.0" y2="-7.7" stroke="var(--sig)" stroke-width="3.2" stroke-linecap="round"/></svg>`;

// 좋은 달 배열 → '6~8월', '11~2월', '4~5월, 9~10월'
export function ranges(ms) {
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
export function thumb(u, w = 330) {
  try {
    u = String(u || ''); if (/^img\//.test(u)) return '/' + u; const tw = WS.find(x => x >= w) || 1280;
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

export async function getJSON(env, req, path) {
  const r = await env.ASSETS.fetch(new URL(path, req.url));
  if (!r.ok) return null;
  try { return await r.json(); } catch { return null; }
}
export const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
export const eventLd = (N, o) => (!N?.v ? '' : ld({ '@context': 'https://schema.org', '@type': 'Event', name: o.name, startDate: N.s, endDate: N.f, eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', location: { '@type': 'Place', name: o.name, address: { '@type': 'PostalAddress', streetAddress: N.a || undefined, addressRegion: o.zn || undefined, addressCountry: o.cc }, geo: { '@type': 'GeoCoordinates', latitude: o.p.lat, longitude: o.p.lon } }, description: o.desc || undefined, url: o.url, image: o.image ? [o.image] : undefined, ...(N.free ? { isAccessibleForFree: true } : {}) }));
const crumbLd = items => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url })) });
const listLd = (name, items) => ({ '@context': 'https://schema.org', '@type': 'ItemList', name, numberOfItems: items.length, itemListElement: items.map(([n, url], i) => ({ '@type': 'ListItem', position: i + 1, name: n, url })) });
const credits = list => { const seen = new Set(); const li = list.filter(x => x && x.pg && !seen.has(x.pg) && seen.add(x.pg)); return li.length ? `<details class="cred"><summary>사진 출처 ${li.length}장</summary><ul>${li.map(x => `<li>${esc(x.n)}${x.by ? ` · ${esc(x.by)}` : ''}${x.lic ? ` · ${esc(x.lic)}` : ''} · <a href="${esc(x.pg)}" rel="nofollow noopener">원본</a></li>`).join('')}</ul></details>` : ''; };
const monthLinks = cur => `<nav class="mn" aria-label="월별 가기 좋은 여행지">${Array.from({ length: 12 }, (_, i) => `<a href="/w/m/${i + 1}"${cur === i + 1 ? ' class="on" aria-current="page"' : ''}>${i + 1}월</a>`).join('')}</nav>`;

export const CSS = `@font-face{font-family:SUITv;src:url(/fonts/suit.woff2) format("woff2");font-weight:100 900;font-display:swap}
:root{color-scheme:light dark;--bg:#fff;--card:#f6f7f8;--cell:#eceef0;--line:#e3e5e7;--line2:#c4c8cc;--fg:#17181a;--fg2:#4a4d52;--fg3:#63676c;--sig:#E9B949;--go:#2B9A57;--cau:#F2A51A;--nog:#D8453C}
@media (prefers-color-scheme:dark){:root{--bg:#131314;--card:#1e1f21;--cell:#2a2b2e;--line:#2d2e30;--line2:#4b4e52;--fg:#f2f2f2;--fg2:#c2c5c9;--fg3:#a3a6aa;--go:#45B872;--cau:#F2B038;--nog:#E5645B}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.6 SUITv,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;letter-spacing:-.015em;font-variant-numeric:tabular-nums;word-break:keep-all;overflow-wrap:anywhere;padding-bottom:calc(64px + env(safe-area-inset-bottom))}
a{color:inherit;text-decoration:none}img{max-width:100%}p{margin:0}:focus-visible{outline:2px solid var(--sig);outline-offset:2px}
.bar{position:sticky;top:0;z-index:5;display:flex;align-items:center;height:56px;padding:0 16px;background:var(--bg);border-bottom:1px solid var(--line)}
.bar .logo{display:flex;align-items:center;flex:none;height:40px}.logo-wm{height:20px;width:auto;display:block}
.nav{position:fixed;z-index:6;left:0;right:0;bottom:0;display:grid;grid-template-columns:repeat(5,1fr);padding:6px 4px calc(6px + env(safe-area-inset-bottom));background:var(--bg);border-top:1px solid var(--line)}
.nav a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:48px;font-size:12px;color:var(--fg2)}.nav i{font-size:22px;line-height:1}@media (max-width:759px){.nav{grid-template-columns:repeat(4,1fr)!important}.nav a:last-child{display:none}}
main{max-width:1000px;margin:0 auto;padding:0 16px 40px}
.crumb{font-size:14px;color:var(--fg3);margin:18px 0 4px}
h1{font-size:27px;line-height:1.3;font-weight:720;letter-spacing:-.035em;margin:0 0 2px}h2{font-size:21px;font-weight:700;letter-spacing:-.035em;line-height:1.35;margin:0}section{margin-top:38px}
.sub{font-size:15px;color:var(--fg2);margin:2px 0 0}.lead{font-size:16px;color:var(--fg2);margin:8px 0 16px;max-width:720px}
.hd{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:38px 0 6px}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 20px;border-radius:8px;font-weight:650;background:var(--fg);color:var(--bg);white-space:nowrap}.btn.l{background:none;color:var(--fg);box-shadow:inset 0 0 0 1px var(--line2)}.bts{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}
.vhero{position:relative;height:468px;margin:0 -16px;color:#fff;overflow:hidden;background:#24282d}.vhero>img{display:block;width:100%;height:100%;object-fit:cover}
.vhero::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(8,10,14,.28),rgba(8,10,14,.04) 24%,rgba(8,10,14,.2) 44%,rgba(8,10,14,.6) 68%,rgba(8,10,14,.86))}
.vt{position:absolute;z-index:2;left:20px;right:20px;bottom:34px;letter-spacing:-.025em;text-shadow:0 1px 10px rgba(8,10,14,.35)}.vt h1{font-size:24px;font-weight:700;margin:0;line-height:1.25}
.vt h1 small{display:block;font-size:15px;font-weight:500;opacity:.86}.vat{margin:6px 0 0;font-size:19px;font-weight:600;line-height:1.35}.vgo{margin:2px 0 12px;font-size:92px;font-weight:760;line-height:1;letter-spacing:-.055em}.vgo>span{display:inline-block;padding-bottom:3px;border-bottom:7px solid var(--vc,#b9bdc2)}
.vgo.s2{font-size:80px}.vgo.off{font-size:52px;font-weight:640;margin:6px 0 14px}.vgo.off>span{border-bottom-width:5px;padding-bottom:6px}.vgo.go{--vc:#45B872}.vgo.cau{--vc:#F2B038}.vgo.nog{--vc:#E5645B}
.vsay p{font-size:17px;font-weight:600;line-height:25px}.cr{position:absolute;z-index:3;right:12px;bottom:7px;max-width:88%;font-size:12px;line-height:1.4;color:rgba(255,255,255,.72);text-align:right}
.vhero.nop{height:auto;background:var(--card);color:var(--fg)}.vhero.nop::after{display:none}.vhero.nop .vt{position:static;padding:34px 20px 26px;text-shadow:none}
.meta{margin-top:14px;font-size:15px;color:var(--fg2)}.stop{margin-top:14px;padding:14px 16px;border-radius:8px;background:var(--card);font-weight:650}
.vds{display:flex;gap:4px;margin:14px -16px 0;padding:0 16px;overflow-x:auto;scrollbar-width:none}.vds::-webkit-scrollbar{display:none}.vds div{flex:1 0 84px;padding:8px 0;text-align:center}.vds small{display:block;font-size:14px;color:var(--fg2);line-height:1.5}
.vw{display:inline-block;margin-top:3px;font-size:18px;font-weight:720;line-height:1.3;white-space:nowrap;border-bottom:3px solid var(--fg3)}.vw.go{border-color:var(--go)}.vw.cau{border-color:var(--cau)}.vw.nog{border-color:var(--nog)}.vw.off{font-size:15px;font-weight:600;color:var(--fg2)}
.intro{margin-top:10px;max-width:720px}.intro p{margin:0 0 10px;font-size:17px;line-height:1.65}.intro p a{font-size:14px;color:var(--fg3);margin-left:6px;white-space:nowrap}
.sm{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:3px;margin-top:14px;max-width:560px}.sm span{text-align:center;font-size:14px;color:var(--fg3)}.sm i{display:block;height:10px;background:var(--cell);margin-bottom:5px}.sm .in i{background:var(--fg)}.sm .in{color:var(--fg);font-weight:700}
dl{display:grid;grid-template-columns:84px minmax(0,1fr);margin:12px 0 0;max-width:760px}dt,dd{padding:12px 0;border-top:1px solid var(--line);margin:0}dt{color:var(--fg2);font-size:15px}dd{font-size:16px}
.wn{padding:16px 18px;border:1px solid var(--cau,#F2A51A);border-radius:8px}.wn h2{margin-top:0}.note{margin-top:12px;font-size:14px;color:var(--fg3)}.note a,.foot a{color:var(--fg2)}
.phg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:14px}.phg figure{margin:0}.phg img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:8px;background:var(--cell);display:block}.phg figcaption{font-size:12px;color:var(--fg3);margin-top:4px;line-height:1.4}
.th{display:block;width:72px;height:56px;border-radius:8px;object-fit:cover;background:var(--cell);flex:none}
.none{display:flex;align-items:center;justify-content:center;font-size:12px;color:var(--fg3);line-height:1.2;text-align:center}
.nm{font-size:16px;font-weight:650;line-height:1.35}.mt{font-size:14px;color:var(--fg3);line-height:1.45}
.mb{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:4px;align-items:end;max-width:560px;margin:10px 0 4px}
.mb a{display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100px;padding:2px 0 0}
.mb i{display:block;width:100%;background:var(--line2)}.mb small{font-size:14px;color:var(--fg3);line-height:1.8}
.mb .se i{background:var(--fg)}.mb .se small{color:var(--fg);font-weight:700}.mb .cur small{box-shadow:inset 0 -2px var(--fg)}
.cap{font-size:14px;color:var(--fg3);margin:6px 0 0;max-width:620px}
.zl,.rk{list-style:none;margin:8px 0 0;padding:0}
.zl{display:grid;grid-template-columns:minmax(0,1fr);column-gap:28px}
.zl a,.rk a{display:grid;grid-template-columns:72px minmax(0,1fr) auto;gap:12px;align-items:center;min-height:72px;padding:10px 0;border-top:1px solid var(--line)}
.chev{color:var(--fg3)}
.rc{list-style:none;margin:14px 0 0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px 12px}.rc li[hidden]{display:none}
.rc a{display:block}.rc .ph{display:block;width:100%;height:auto;aspect-ratio:4/3;border-radius:8px;object-fit:cover;background:var(--cell);margin-bottom:8px}.rc .ph.none{display:flex}
.rc em{font-style:normal;font-size:14px;color:var(--fg2);margin-left:6px;font-weight:400}.ln{display:block;font-size:14px;color:var(--fg2);line-height:1.5;margin-top:2px}
.wait{font-size:14px;color:var(--fg3);margin:16px 0 0}
.tabs{display:flex;gap:20px;border-bottom:1px solid var(--line);margin:20px 0 0;overflow-x:auto;scrollbar-width:none;white-space:nowrap}
.tabs button{appearance:none;background:none;border:0;padding:10px 0;min-height:44px;font:inherit;color:var(--fg2);cursor:pointer}.tabs button.on{color:var(--fg);font-weight:700;box-shadow:inset 0 -3px 0 var(--sig)}
.mn{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;margin:14px 0 0}
.mn a{display:flex;align-items:center;justify-content:center;height:44px;border-radius:8px;font-size:15px;color:var(--fg2);background:var(--card)}.mn a.on{background:var(--fg);color:var(--bg);font-weight:700}
.rk .r{font-size:14px;color:var(--fg2);white-space:nowrap;text-align:right}.rk .r small{display:block;font-size:13px;color:var(--fg3)}
.rk a{grid-template-columns:24px 72px minmax(0,1fr) auto;gap:10px}.rk .k{font-size:14px;color:var(--fg3)}
.two{display:grid;grid-template-columns:minmax(0,1fr);gap:0 40px}
.cred{margin-top:32px;font-size:14px;color:var(--fg3)}.cred summary{cursor:pointer;min-height:44px;line-height:44px}.cred ul{margin:4px 0 0;padding-left:18px}.cred li{margin:2px 0}
.foot{margin-top:44px;padding-top:16px;border-top:1px solid var(--line);font-size:14px;color:var(--fg3)}.foot p{margin:0 0 4px}
@media (max-width:380px){.vgo{font-size:84px}.vgo.s2{font-size:70px}}
@media (min-width:600px){.rc{grid-template-columns:repeat(3,minmax(0,1fr))}.phg{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (min-width:760px){body{padding-bottom:0}.bar{padding:0 32px}.logo-wm{height:24px}.bar .nav{position:static;display:flex;gap:26px;margin-left:auto;padding:0;border:0;background:none}.nav a{flex-direction:row;gap:7px;font-size:14px}.nav i{font-size:17px}main{padding:0 32px 72px}h1{font-size:34px}.zl{grid-template-columns:repeat(2,minmax(0,1fr))}.mn{grid-template-columns:repeat(12,minmax(0,1fr))}.crumb{margin-top:28px}
.vhero{height:520px;margin:24px 0 0;border-radius:12px}.vhero::after{background:linear-gradient(90deg,rgba(8,10,14,.72),rgba(8,10,14,.42) 42%,rgba(8,10,14,.04) 72%),linear-gradient(transparent 55%,rgba(8,10,14,.5))}.vt{left:40px;right:40px;bottom:38px}.vt h1{font-size:34px}.vat{font-size:22px;margin-top:4px}.vgo{font-size:136px;margin:4px 0 18px}.vgo.s2{font-size:124px}.vgo.off{font-size:76px;margin-bottom:20px}.vgo>span{border-bottom-width:9px}.vsay p{font-size:20px;line-height:30px}.cr{right:20px;bottom:14px}.vhero.nop .vt{padding:36px 40px 34px}
.vds{margin:14px 0 0;padding:0}}
@media (min-width:960px){.rc{grid-template-columns:repeat(4,minmax(0,1fr))}.two{grid-template-columns:repeat(2,minmax(0,1fr))}}`;
const MENU = [['/#/', 'magnifying-glass', '찾기'], ['/#/acts', 'squares-four', '둘러보기'], ['/#/m', 'map-trifold', '지도'], ['/#/trips', 'suitcase-rolling', '내 여행'], ['/#/settings', 'user-circle', '내 정보']];

function page({ title, body, canon, index = false, desc = '', image = '', extra = '', alt = '' }) {
  const d = desc.replace(/\s+/g, ' ').trim().slice(0, 160);
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#ffffff" media="(prefers-color-scheme:light)"><meta name="theme-color" content="#131314" media="(prefers-color-scheme:dark)">
<meta name="robots" content="${index ? 'index,follow,max-image-preview:large' : 'noindex'}"><title>${esc(title)} · GONOGO</title><link rel="canonical" href="${esc(canon)}">${alt}${d ? `<meta name="description" content="${esc(d)}">` : ''}
<meta property="og:type" content="website"><meta property="og:site_name" content="GONOGO"><meta property="og:title" content="${esc(title)}"><meta property="og:url" content="${esc(canon)}">${d ? `<meta property="og:description" content="${esc(d)}">` : ''}${image ? `<meta property="og:image" content="${esc(image)}"><meta name="twitter:card" content="summary_large_image">` : ''}
<link rel="icon" href="/img/brand/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/vendor/phosphor/style.css">
<style>${CSS}</style>${extra}</head><body>
<header class="bar"><a class="logo" href="/" aria-label="GONOGO 처음으로">${LOGO}</a><nav class="nav" aria-label="메뉴">${MENU.map(([h, i, t]) => `<a href="${h}"><i class="ph ph-${i}" aria-hidden="true"></i><span>${t}</span></a>`).join('')}</nav></header>
<main>${body}
<footer class="foot"><p>판정은 예보로 계산한 참고용 정보입니다. 안전은 현장 안내를 따르십시오.</p><p>날씨 예보: ECMWF(CC BY 4.0), 한국은 기상청</p></footer></main></body></html>`;
}

const SUB = { freedive: '프리다이빙', scuba: '스쿠버다이빙', snorkel: '스노클링', surf: '서핑', paddle: '카약·패들보드', raft: '래프팅', whale: '고래·돌고래', fish: '낚시', boat: '보트·유람선', swim: '해변·물놀이', aurora: '오로라', stars: '별 보기', paraglide: '패러글라이딩', skydive: '스카이다이빙', balloon: '열기구', flight: '경비행기·헬기', climb: '등반', ski: '스키·눈', glacier: '빙하', cave: '동굴', bike: '자전거', zip: '케이블카·짚라인', safari: '사파리', horse: '승마', camp: '캠핑', spring: '온천', hike: '하이킹', culture: '문화 체험', sunset: '일출·일몰', waterfall: '폭포', flower: '꽃·단풍', view: '전망·풍경', coast: '해안', mountain: '산', city: '도시 풍경', event: '축제·행사', museum: '박물관·미술관', religion: '사원·성당', castle: '성·궁전', ruin: '유적', oldtown: '옛 거리', landmark: '상징 건축', park: '공원·정원', zoo: '동물원·수족관', theme: '테마파크' };
const V = { g: ['go', 'GO', '가도 좋습니다.'], i: ['go', 'GO', '실내라 날씨와 상관없이 갈 수 있습니다.'], h: ['cau', '주의', '조심해서 갈 날씨입니다.'], x: ['nog', 'NO-GO', '미루는 편이 좋습니다.'], s: ['off', '시즌 밖', ''], c: ['off', '휴무', ''] };
const WD = '일월화수목금토', kst = (n = 0) => new Date(Date.now() + 9 * 36e5 + n * 864e5).toISOString().slice(0, 10), dow = d => WD[new Date(d + 'T12:00:00Z').getUTCDay()], dk = d => `${+d.slice(5, 7)}월 ${+d.slice(8)}일`;
// 4만 곳 판정 글자(지금 시각 것). 한 시간 동안 메모리에 둠
let _pre = null;
export async function preAll(env, req) {
  const H = Math.floor(Date.now() / 36e5); if (_pre?.H === H) return _pre.o; if (!env.GRID) return null;
  let o = null;
  for (const k of [`pre/h/all-${H % 48}.json`, 'pre/all.json']) { try { const r = await env.GRID.get(k); if (r && Date.now() - new Date(r.uploaded).getTime() < (k[4] === 'h' ? 16 : 30) * 36e5) { o = await r.json(); break; } } catch { /* 다음 */ } }
  /* 12-26 Fable: 곳을 합치거나 빼고 올린 뒤 다음 전체 계산까지(최대 6시간) 가게 카드가 '예보를 준비하고 있습니다'로 비어 있었음. 화면(nh.js PRE)처럼 옛 번호를 새 번호로 맞춰 씀 */
  const M = o && req ? await getJSON(env, req, '/data/nh/prev.json').catch(() => null) : null;
  if (M && o.h !== M.h && M.pv && o.h === M.pv[1] && o.n === M.pv[0]) {
    const no = new Set(M.dl || []), d = {}; for (const k in o.d) { let s = no.size ? [...o.d[k]].filter((_, i) => !no.has(i)).join('') : o.d[k]; if (o.nw?.h === M.h && o.nw.d?.[k]) s += o.nw.d[k]; s = s.padEnd(M.n, '-').slice(0, M.n); if (M.ch && o.ch !== `${M.h}/${M.ch.length}` && !o.kr?.endsWith(`/${M.h}/${M.ch.length}`)) {   /* 고친 곳·새 곳을 이미 다시 판정했으면(pre_kr.mjs) 그 값을 씀 */ const a = [...s]; for (const i of M.ch) a[i] = '-'; s = a.join(''); } d[k] = s; }
    o = { ...o, h: M.h, n: M.n, d };
  }
  if (o) _pre = { H, o }; return o;
}
const kname = n => { const m = /^[^A-Za-z(（]*[가-힣][^A-Za-z(（]*/.exec(n); if (m && m[0].trim().length > 1) return m[0].trim(); const k = koName(n); return /[가-힣]{2}/.test(k) ? k : n; };   // 우리말 이름만(괄호 안에만 있어도 찾음)
export const km = (a, b) => { const r = Math.PI / 180, x = (b.lon - a.lon) * r * Math.cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r; return Math.hypot(x, y) * 6371; };
async function placePage(env, req, id) {
  const loc = await getJSON(env, req, `/data/world/index/loc/${id.slice(1, 3)}.json`);
  const at = loc?.[id];
  if (!at) return null;
  if (at[3]) return placePage(env, req, at[3]);   // 합쳐서 없어진 옛 주소(12-25) → 남은 곳. canonical 도 남은 곳
  const [cc, zid, no] = at;
  const [list, zones, storyCC, countries, KN, prCC, pre, ix, , WN] = await Promise.all([
    getJSON(env, req, `/data/world/pt/${cc}/${zid}.json`),
    getJSON(env, req, `/data/world/zones/${cc}.json`),
    getJSON(env, req, `/data/world/story/${cc}.json`),   // 나라 묶음(tools/pack_world.py, 12-21 파일 수 한도)
    getJSON(env, req, `/data/world/countries.json`),
    getJSON(env, req, `/data/known_names.json`),
    getJSON(env, req, `/data/world/prac/${cc}.json`),
    preAll(env, req).catch(() => null),
    langIdx(u => getJSON(env, req, u)),   // 언어 짝(hreflang, 12-26)
    getJSON(env, req, `/data/nh/ss.json`).then(setSS).catch(() => 0),
    getJSON(env, req, `/data/nh/warn.json`).catch(() => null),   // 막힘·취소 안내(12-30: 취소된 간절곶 해맞이가 검색용 쪽에 그대로 열리는 것처럼 나오던 것)
  ]);
  const lg = (await getJSON(env, req, `/data/nh/ls/${(parseInt(id.slice(1, 3), 16) >> 2).toString(16).padStart(2, '0')}.json`))?.[id];   // 긴 소개(12-27)
  const p = (list || []).find(x => x.id === id);
  if (!p) return null;
  const z = (zones || []).find(x => x.id === zid) || { n: '' };
  const zn = z.n || (KN || {})[zid] || '';   // 12-26 Fable: 히메지성이 '고베', 가타세가 '가마쿠라'로 나오던 것 — 장소 화면은 별칭 말고 그 지역의 진짜 이름
  const c = (countries || []).find(x => x.code === cc) || { n: cc };
  const facts = storyCC?.[zid]?.[id] || [], pr = prCC?.[id] || null;
  const NY = kst() > '2027-01-02' ? null : (await getJSON(env, req, '/data/nh/ny27e.json').catch(() => null))?.[id] || null;   // 2027 새해 행사(12-29): 이야기가 없어도 검색에 열고 Event 자료를 붙임
  const closed = p.ac?.st === 'closed', ssn = MON(p.m);
  // 판정: 앱 목록과 같은 글자
  // 12-28: 판정표가 새로 계산되기 전에도 12월 벚꽃이 GO 로 안 나오게, 철은 여기서 바로 봄(앱의 seasonGate 와 같은 규칙)
  const s9 = ssOf(p), offS = d => !!s9 && 'NEO'.includes(s9[0]) && !s9[2] && ssAt(p, d) === 2;
  const days = Array.from({ length: 7 }, (_, i) => kst(i)), L0 = pre && no != null && (pre.h === loc._h || (loc._p && pre.h === loc._p[1] && no < loc._p[0])) && !closed ? days.map(d => (shutOn(p.cx, d) ? 'c' : pre.d[d]?.[no] || '-')) : days.map(d => (!closed && shutOn(p.cx, d) ? 'c' : '-')), L = L0.map((c, i) => (!closed && c !== 'c' && offS(days[i]) ? 's' : c)), vw = i => (L[i] === 'c' ? shutWord(shutOn(p.cx, days[i]) || '') : V[L[i]][1]);   // 12-26 휴무·행사 기간을 날짜마다 덮음(히메지성 12/29 가 GO 로 보이던 것)
  // 낮에 가는 곳인데 그곳이 이미 저녁(18시 뒤)이면 '오늘은' 대신 내일 판정부터(12-24)
  const lt = p.lon == null ? null : new Date(Date.now() + (offAt(tzAt(p.lat, p.lon)) ?? offsetFor(null, p.lon)) * 1e3), T0 = !!lt && lt.toISOString().slice(0, 10) === days[0] && lt.getUTCHours() >= 18 && !/stars|aurora|camp|night|firefly/.test([].concat(p.a || []).join()) && /[ghx]/.test(L[0]) && /[ghx]/.test(L[1]) ? 1 : 0;
  const t = closed ? ['off', '갈 수 없음', p.ac.why ? `${String(p.ac.why).replace(/[.\s]+$/, '')}.` : '지금은 닫혀 있습니다.'] : V[L[T0]] && [V[L[T0]][0], vw(T0), V[L[T0]][2]], nx = L.findIndex((x, i) => i > T0 && (x === 'g' || x === 'i')), nGo = L.filter(x => x === 'g' || x === 'i').length;
  const say = []; if (t) { if (T0) say.push(t[2]); else if (L[0] === 's') say.push(`시즌은 ${ranges(p.m)}입니다.`); else if (L[0] === 'c') say.push(`${shutOn(p.cx, days[0]) || '오늘은 휴무입니다'}.`); else say.push(t[2]); }
  if (t && !closed && L[0] !== 's') say.push(L[T0] === 'g' ? `이번 주는 7일 가운데 ${nGo}일이 GO입니다.` : L[0] === 'i' ? '' : nx > 0 ? `다음 GO는 ${dk(days[nx])} ${dow(days[nx])}요일입니다.` : L.every(x => x === 'c') ? '' : '7일 안에는 GO인 날이 없습니다.');
  const kn = koName(p.n), nm = /[가-힣]{2}/.test(kn) && p.n.includes(kn) ? kn : p.n, sub = nm === p.n ? '' : p.n.replace(nm, ' ').replace(/[（]/g, '(').replace(/[）]/g, ')').replace(/\(\s*\)/g, ' ').trim().replace(/^\(/, '').replace(/\)+$/, '').replace(/\s*\(/g, ' · ').replace(/\)/g, '').replace(/\s+/g, ' ').replace(/^[·,\-\s]+|[·,\-\s]+$/g, '');   // 12-26 한국어 이름만 있는 곳('정방폭포')을 '정방폭 (포)'로 쪼개던 것
  const app = `/#/w/${id}`, ph = p.ph || [], h0 = ph[0];
  const hero = `<div class="vhero${h0 ? '' : ' nop'}">${h0 ? `<img src="${esc(thumb(h0.u, 960))}" alt="${esc(p.n)}" fetchpriority="high" onerror="this.remove()">` : ''}<div class="vt"><h1>${esc(nm)}${sub ? ` <small>${esc(sub)}</small>` : ''}</h1>${t ? `<p class="vat">${closed ? '지금은' : T0 ? '내일은' : '오늘은'}</p><p class="vgo ${t[0]}${t[1] === 'NO-GO' ? ' s2' : ''}"><span>${t[1]}</span></p><div class="vsay">${say.filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('')}</div>` : `<div class="vsay" style="margin-top:8px"><p>${esc(p.l || '')}</p></div>`}</div>${h0 ? `<span class="cr">${esc([h0.by, h0.lic].filter(Boolean).join(' · '))}</span>` : ''}</div>`;
  const wk = L.some(x => x !== '-') ? `<section><h2>날짜별 판정</h2><p class="sub">${dk(days[0])} ${new Date(Date.now() + 9 * 36e5).getUTCHours()}시 기준입니다</p><div class="vds">${days.map((d, i) => `<div><small>${i ? (i === 1 ? '내일' : `${+d.slice(5, 7)}/${+d.slice(8)}`) : '오늘'} ${dow(d)}</small>${V[L[i]] ? `<span class="vw ${V[L[i]][0]}">${vw(i)}</span>` : '<span class="vw off">예보 전</span>'}</div>`).join('')}</div><div class="bts"><a class="btn" href="${app}">시간별 날씨와 판정 이유 보기</a></div></section>` : `<div class="bts"><a class="btn" href="${app}">날씨와 판정 보기</a></div>`;
  // 같은 말 되풀이 빼기(js/ui/map.js worldExtra 와 같은 방법: 두 글자 묶음이 절반 넘게 겹치면)
  const bg = x => { const k = String(x).replace(/[^가-힣a-z0-9]/gi, ''), o = new Set(); for (let i = 0; i < k.length - 1; i++) o.add(k.slice(i, i + 2)); return o; }, used = p.l ? [bg(p.l)] : [];
  const fresh = x => { const A = bg(x); if (used.some(B => { let n = 0; for (const y of A) if (B.has(y)) n++; return n / Math.min(A.size, B.size) > .5; })) return false; used.push(A); return true; };
  const warn = x => /주의|시기/.test(x.t || ''), F = facts.filter(x => x.f && fresh(x.f));
  const dot = x0 => { const x = polite(x0); return /[.!?]$/.test(x) ? x : x + (/[다요]$/.test(x) ? '.' : ''); }, fact = f => `<p>${esc(dot(f.f))}${f.u ? `<a href="${esc(f.u)}" rel="nofollow noopener">출처</a>` : ''}</p>`;
  const main = F.filter(x => !warn(x)), wr = F.filter(warn);
  const cutX = t => (lg.x || []).reduce((a, [q, d]) => (days[0] >= d ? a.replace(q, '') : a), String(t || '')).trim(), longS = lg ? [['why', '왜 여기인가요'], ['see', '무엇을 보나요'], ['story', '이곳의 이야기'], ['tip', '가기 전에']].filter(([k]) => lg[k]).map(([k, h]) => `<section><h2>${h}</h2><div class="intro">${cutX(lg[k]).split(/\n+/).filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('')}</div></section>`).join('') : '';   // 앱의 긴 소개와 같은 글
  const intro = lg ? `${lg.card ? `<section><h2>어떤 곳인가요</h2><div class="intro"><p>${esc(cutX(lg.card))}</p></div></section>` : ''}${longS}` : p.l || main.length ? `<section><h2>${/[가-힣]/.test(p.n) ? '어떤 곳인가요' : '소개'}</h2><div class="intro">${p.l ? `<p>${esc(dot(p.l))}</p>` : ''}${main.slice(0, 6).map(fact).join('')}</div></section>` : '';
  const seasonS = (p.m || []).length && p.m.length < 12 ? `<section><h2>시즌은 ${ranges(p.m)}입니다</h2><div class="sm">${Array.from({ length: 12 }, (_, i) => `<span${p.m.includes(i + 1) ? ' class="in"' : ''}><i></i>${i + 1}</span>`).join('')}</div>${seasonHard(p.a, p.n) && inSeason(p.m, nowMonth()) === 2 ? `<p class="note">${nowMonth()}월은 시즌 밖이라 날씨가 좋아도 GO로 보지 않습니다.</p>` : ''}</section>` : '';
  const RS = { 필요: '예약해야 합니다', 권장: '예약하는 편이 좋습니다', 불필요: '예약 없이 갑니다', '필요 없음': '예약 없이 갑니다' };
  const rows = pr ? [['운영 시간', pr.h], ['휴무', pr.off], ['요금', pr.fee], ['예약', pr.rsv && (RS[pr.rsv] || pr.rsv)], ['알아둘 것', pr.nt], ['가는 법', pr.go], ['주소', pr.ad]].filter(r => r[1]) : [];
  const of = pr?.ou || p.of, bt = [pr?.ru && [pr.ru, '예약 페이지'], of && [of, '공식 사이트']].filter(Boolean).filter(x => /^https?:/.test(x[0]));
  const prac = rows.length || bt.length ? `<section><h2>${rows.some(r => /시간|요금/.test(r[0])) ? '운영 시간과 요금' : '가기 전에'}</h2>${rows.length ? `<dl>${rows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>` : ''}${bt.length ? `<div class="bts">${bt.map(([u, x]) => `<a class="btn l" href="${esc(u)}" rel="nofollow noopener">${x}</a>`).join('')}</div>` : ''}${rows.length ? `<p class="note">${pr.ck ? `${+pr.ck.slice(0, 4)}년 ${dk(pr.ck)}에 확인했습니다. ` : ''}바뀔 수 있으니 가기 전에 공식 안내를 확인하십시오.</p>` : ''}</section>` : '';
  const more = ph.slice(1, 7), pics = more.length ? `<section><h2>사진</h2><div class="phg">${more.map(x => `<figure><img loading="lazy" decoding="async" src="${esc(thumb(x.u, 500))}" alt="${esc(p.n)}" onerror="this.parentNode.remove()"><figcaption>${esc([x.by, x.lic].filter(Boolean).join(' · '))}</figcaption></figure>`).join('')}</div></section>` : '';
  const N = p.lat == null ? [] : (list || []).filter(x => x.id !== id && x.lat != null && x.ph?.[0] && x.ac?.st !== 'closed').map(x => [km(p, x), x]).sort((a, b) => a[0] - b[0]).filter(x => x[0] < 150).slice(0, 8);
  const nearS = N.length >= 2 ? `<section><h2>가까운 곳</h2><ul class="rc">${N.map(([d, x]) => `<li><a href="/w/${esc(x.id)}">${img(x.ph[0].u, x.n, 330, 'ph')}<span class="nm">${esc(kname(x.n))}</span><span class="mt" style="display:block">${d < 1 ? '1km 안' : `${Math.round(d)}km`}${SUB[x.a] ? ` · ${SUB[x.a]}` : ''}</span></a></li>`).join('')}</ul><div class="bts"><a class="btn l" href="/w/z/${esc(zid)}">${esc(zn)} 장소 모두 보기</a></div></section>` : '';
  const w1 = WN?.[id], wnS = w1 && (!w1.until || w1.until >= kst(0)) ? `<section class="wn"><h2>${esc(w1.t || (w1.full ? '지금은 갈 수 없습니다' : '일부 막힌 곳이 있습니다'))}</h2><div class="intro"><p>${esc(w1.say)}</p>${w1.src ? `<p class="note"><a href="${esc(w1.src)}" rel="nofollow noopener">출처</a></p>` : ''}</div></section>` : '';
  const body = `${hero}<p class="meta">${[SUB[p.a], `<a href="/w/z/${esc(zid)}">${esc(zn)}</a>`, `<a href="/w/c/${esc(cc)}">${esc(c.n)}</a>`].filter(Boolean).join(' · ')}</p>
${wnS}${wk}${intro}${wr.length ? `<section><h2>알아 둘 점</h2><div class="intro">${wr.slice(0, 4).map(fact).join('')}</div></section>` : ''}${seasonS}${prac}${pics}${nearS}
<p class="note" style="margin-top:36px">${[p.src && `<a href="${esc(p.src)}" rel="nofollow noopener">장소 자료 출처</a>`, ...ph.slice(0, 7).map((x, i) => `<a href="${esc(x.pg || x.u)}" rel="nofollow noopener">사진 ${i + 1} 원본</a>`), p.ck && `정보 확인 ${p.ck.replace(/-/g, '.')}`].filter(Boolean).join(' · ')}</p>`;
  const url = `${BASE}/w/${id}`, og = h0 ? `${BASE}/og/w/ko/${id}.jpg` : '';
  const extra = ld(crumbLd([['GONOGO', BASE + '/'], [c.n, `${BASE}/w/c/${cc}`], [zn, `${BASE}/w/z/${zid}`], [p.n, url]])) + ld({ '@context': 'https://schema.org', '@type': 'TouristAttraction', name: p.n, description: p.l || undefined, url, image: h0 ? thumb(h0.u, 960) : undefined, geo: p.lat != null ? { '@type': 'GeoCoordinates', latitude: p.lat, longitude: p.lon } : undefined, address: { '@type': 'PostalAddress', addressCountry: cc, addressRegion: zn } }) + eventLd(NY, { name: nm, desc: p.l, url, image: h0 ? thumb(h0.u, 960) : '', p, cc, zn });
  const op = !!(p.l && p.src && (facts.length || NY));
  return page({ title: NY ? (NY.k === 'r' ? `${nm}, 2027년 1월 1일 해돋이 시각과 날씨` : NY.s === '2027-01-01' ? `${nm}, 2027년 1월 1일` : `${nm}, 2026년 12월 31일~2027년 1월 1일`) : `${nm}${sub && sub.length < 40 ? ` (${sub})` : ''} 날씨 판정과 시즌`, body, canon: url, index: op, alt: op ? altLinks(ix, id) : '', desc: [NY && (NY.k === 'r' ? `2027년 1월 1일 새해 해돋이${NY.sr ? `, 해 뜨는 시각 ${NY.sr}` : ''}.` : NY.s === '2027-01-01' ? '2027년 1월 1일 새해 첫날 행사.' : '2026년 12월 31일 밤부터 2027년 1월 1일까지.'), p.l && dot(p.l).replace(/([^.!?])$/, '$1.'), !NY && ssn && ssn !== '연중' ? `시즌은 ${ssn}입니다.` : '', `${zn}, ${c.n}. 오늘부터 7일 동안 가도 좋은 날씨인지 GO, 주의, NO-GO로 보여 드립니다.`].filter(Boolean).join(' '), image: og, extra });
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
  const row = p => {
    const s = season(p), closed = p.ac?.st === 'closed';
    return `<li data-k="${(p.k || []).join(' ')}"><a href="/w/${esc(p.id)}">${img(p.ph?.[0]?.u, p.n, 330, 'ph')}<span class="nm">${esc(kname(p.n))}</span><span class="mt" style="display:block">${[SUB[p.a], closed ? '갈 수 없음' : s].filter(Boolean).map(esc).join(' · ')}</span>${p.l ? `<span class="ln">${esc(polite(p.l))}</span>` : ''}</a></li>`;
  };
  const tabs = `<div class="tabs" role="tablist" aria-label="종류"><button type="button" class="on" data-t="">전체 ${num(list.length)}</button>${KORDER.filter(kn).map(k => `<button type="button" data-t="${k}">${KIND[k]} ${num(kn(k))}</button>`).join('')}</div>`;
  const body = `<div class="crumb"><a href="/w/c/${esc(cc)}">${esc(c.n)}</a></div>
<h1>${esc(name)}</h1><p class="sub">${orig ? `${esc(orig)} · ` : ''}장소 ${num(list.length)}곳${good ? ` · <a href="/w/m/${mo}">${mo}월</a>이 시즌인 곳 ${num(good)}곳` : ''}</p>
<div class="bts"><a class="btn" href="/#/go/${esc(zid)}">오늘 GO인 곳 보기</a><a class="btn l" href="/#/m/${esc(zid)}">지도로 보기</a></div>
${tabs}<ul class="rc">${[...withPt, ...noPt].map(row).join('')}</ul>
${credits(list.filter(p => p.ph?.[0]).map(p => ({ n: p.n, ...p.ph[0] })))}
<script>(function(){var t=document.querySelectorAll('.tabs button'),r=document.querySelectorAll('.rc li');t.forEach(function(b){b.onclick=function(){t.forEach(function(x){x.classList.toggle('on',x===b)});var k=b.dataset.t;r.forEach(function(e){e.hidden=!!k&&(' '+e.dataset.k+' ').indexOf(' '+k+' ')<0})}})})()</script>`;
  const kinds = KORDER.filter(kn).map(k => `${KIND[k]} ${kn(k)}곳`).join(', ');
  const hero = z.hero?.u || z.cover || list.find(p => p.ph?.[0])?.ph[0].u || '';
  const extra = ld(crumbLd([['GONOGO', BASE + '/'], [c.n, `${BASE}/w/c/${cc}`], [name, `${BASE}/w/z/${zid}`]])) + ld(listLd(`${name} 가볼 만한 곳`, [...withPt, ...noPt].slice(0, 100).map(p => [p.n, `${BASE}/w/${p.id}`])));
  return page({ title: `${name} 가볼 만한 곳 ${list.length}곳 · ${c.n}`, body, canon: `${BASE}/w/z/${zid}`, index: list.length >= 2, desc: `${c.n} ${name}에서 가볼 만한 장소 ${list.length}곳을 모았습니다. ${kinds}. 장소마다 오늘 판정과 시즌, 사진을 함께 볼 수 있습니다.`, image: hero ? thumb(hero, 960) : '', extra });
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
    bars = `<div class="hd"><h2>언제 가면 좋은가요</h2></div><div class="mb">${mc.map((v, i) => `<a class="${!flat && best.includes(i + 1) ? 'se' : ''}${mo === i + 1 ? ' cur' : ''}" href="/w/m/${i + 1}" aria-label="${i + 1}월 시즌인 장소 ${num(v)}곳"><i style="height:${Math.round(4 + 64 * v / max)}px"></i><small>${i + 1}</small></a>`).join('')}</div>
<p class="cap">달마다 시즌인 장소 수입니다. ${flat ? '달마다 큰 차이가 없습니다.' : `가장 많은 달은 ${ranges(best)}입니다.`} ${mo}월은 ${num(mc[mo - 1])}곳입니다.</p>`;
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
  const body = `<div class="crumb"></div>
<h1>${esc(c.n)}</h1><p class="sub">장소 ${num(c.c)}곳 · 도시·지역 ${num(live.length)}곳</p>
<div class="bts"><a class="btn" href="/#/m/${esc(cc)}">지도에서 오늘 판정 보기</a></div>
${bars}
<div class="hd"><h2>도시와 지역</h2></div>
<ul class="zl">${live.map(z => { const k = kname(z); return `<li><a href="/w/z/${esc(z.id)}">${img(zph(z), '', 120)}<span><span class="nm" style="display:block">${esc(k)}</span><span class="mt">${k !== z.n ? `${esc(z.n)} · ` : ''}장소 ${num(z.c)}곳</span></span><span class="chev" aria-hidden="true">›</span></a></li>`; }).join('')}</ul>
${wait.length ? `<p class="wait">장소를 준비하고 있는 지역 ${wait.length}곳: ${wait.map(z => esc(kname(z))).join(', ')}</p>` : ''}
${reps.length ? `<div class="hd"><h2>먼저 볼 만한 곳</h2></div><ul class="rc">${reps.map(({ p, z }) => `<li><a href="/w/${esc(p.id)}">${img(p.ph[0].u, p.ph[0].w || p.n, 330, 'ph')}<span class="nm">${esc(p.n)}</span><span class="mt" style="display:block">${esc(kname(z))}</span></a></li>`).join('')}</ul>` : ''}
${credits([...reps.map(({ p }) => ({ n: p.n, ...p.ph[0] })), ...live.filter(zph).map(z => ({ n: kname(z), by: z.hero?.by, lic: z.hero?.lic, pg: photoPage(zph(z), z.hero?.pg) }))])}`;
  const tops = live.slice(0, 5).map(kname).join(', ');
  const best = max > 0 ? ranges(mc.map((v, i) => (v >= max * 0.9 ? i + 1 : 0)).filter(Boolean)) : '';
  const extra = ld(crumbLd([['GONOGO', BASE + '/'], [c.n, `${BASE}/w/c/${cc}`]])) + ld(listLd(`${c.n} 도시·지역`, live.slice(0, 100).map(z => [kname(z), `${BASE}/w/z/${z.id}`])));
  const hero = live.map(zph).find(Boolean);
  return page({ title: `${c.n} 여행 · 언제 가면 좋은지와 도시·지역 ${live.length}곳`, body, canon: `${BASE}/w/c/${cc}`, index: c.c > 0, desc: `${c.n} 여행 장소 ${num(c.c)}곳을 도시·지역 ${live.length}곳으로 나눠 보여 드립니다.${best ? ` 시즌인 장소가 가장 많은 달은 ${best}입니다.` : ''}${tops ? ` ${tops}.` : ''}`, image: hero ? thumb(hero, 960) : '', extra });
}

/* 둘러보기 묶음(12-27): /w/t 는 모든 묶음, /w/t/<묶음> 은 그 묶음의 장소 전부. 앱의 #/acts/<묶음> 은 구글이 못 읽음 */
async function groupsOf(env, req) {
  const [A, B] = await Promise.all([getJSON(env, req, '/data/nh/ex.json'), getJSON(env, req, '/data/nh/ex2.json')]);
  const o = new Map(); for (const [k, g] of Object.entries(A?.g || {})) if (g.L?.length >= 5) o.set(k, { ...g, c: g.c || '하고 싶은 것' }); for (const [k, g] of Object.entries(B?.g || {})) if (g.I?.length >= 5) o.set(k, g); return { G: o, u: A?.u || {} };
}
const gN = g => (g.L || g.I).length, gCv = (g, u) => (/^w[0-9a-f]{8}$/.test(g.cv || '') ? u[g.cv] : g.cv) || '';
const gCard = (k, g, u) => `<li><a href="/w/t/${esc(k)}">${img(gCv(g, u), g.n, 330, 'ph')}<span class="nm">${esc(g.n)}</span><span class="mt" style="display:block">${num(gN(g))}곳</span></a></li>`;
async function groupPage(env, req, key) {
  const { G, u } = await groupsOf(env, req); if (!G.size) return null;
  if (!key) {
    const by = new Map(); for (const [k, g] of G) by.has(g.c) ? by.get(g.c).push([k, g]) : by.set(g.c, [[k, g]]);
    const body = `<div class="crumb"></div><h1>재미로 고르는 여행지 묶음 ${G.size}가지</h1><p class="lead">장소를 이름이 아니라 끌리는 이유로 모았습니다. 묶음을 누르면 장소마다 어떤 곳인지 한 줄로 볼 수 있습니다.</p>${[...by].map(([c, L]) => `<div class="hd"><h2>${esc(c)}</h2></div><ul class="rc">${L.map(([k, g]) => gCard(k, g, u)).join('')}</ul>`).join('')}`;
    return page({ title: `재미로 고르는 여행지 묶음 ${G.size}가지`, body, canon: `${BASE}/w/t`, index: true, desc: `${[...G.values()].slice(0, 6).map(g => g.n).join(', ')} 등 끌리는 이유로 모은 여행지 묶음 ${G.size}가지입니다.`, image: '', extra: ld(crumbLd([['GONOGO', BASE + '/'], ['여행지 묶음', `${BASE}/w/t`]])) });
  }
  const g = G.get(key); if (!g) return null; const L = g.L || (await getJSON(env, req, `/data/nh/ex2/${g.k}.json`))?.[key]; if (!L?.length) return null;
  const pu = r => r[4] || u[r[0]] || '', lead = g.p || `${g.n}으로 고른 곳`, same = [...G].filter(([k, x]) => k !== key && x.c === g.c).slice(0, 8), url = `${BASE}/w/t/${key}`;
  const body = `<div class="crumb"><a href="/w/t">여행지 묶음</a></div><h1>${esc(g.n)}</h1><p class="lead">${esc(g.p || '')}${g.p ? '. ' : ''}모두 ${num(L.length)}곳입니다.</p><div class="bts"><a class="btn" href="/#/acts/${esc(key)}">오늘 GO인 곳부터 보기</a></div>
<ul class="zl gl2">${L.map(r => `<li><a href="/w/${esc(r[0])}">${img(pu(r), r[1], 250)}<span><span class="nm" style="display:block">${esc(r[1])}</span><span class="mt">${esc(r[2] || '')}</span>${r[3] ? `<span class="mt" style="display:block;color:var(--fg)">${esc(r[3])}</span>` : ''}</span><span class="chev" aria-hidden="true">›</span></a></li>`).join('')}</ul>
${same.length ? `<div class="hd"><h2>비슷한 묶음</h2></div><ul class="rc">${same.map(([k, x]) => gCard(k, x, u)).join('')}</ul>` : ''}`;
  return page({ title: `${g.n}${g.p ? `, ${g.p}` : ''} ${L.length}곳`, body, canon: url, index: true, desc: `${g.p ? `${g.p} ${L.length}곳입니다. ` : ''}${L.slice(0, 6).map(r => r[1]).join(', ')} 등이 있습니다. 오늘 날씨로 가도 되는지도 GO, 주의, NO-GO로 볼 수 있습니다.`, image: gCv(g, u) ? thumb(gCv(g, u), 960) : '', extra: ld(crumbLd([['GONOGO', BASE + '/'], ['여행지 묶음', `${BASE}/w/t`], [g.n, url]])) + ld(listLd(g.n, L.map(r => [r[1], `${BASE}/w/${r[0]}`]))) });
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
  const body = `<div class="crumb"></div>
<h1>${mo}월에 가기 좋은 여행지</h1>
<p class="lead">${mo}월이 시즌인 장소가 많은 도시와 지역을 모았습니다. 숫자는 ${mo}월이 시즌인 장소 수와 그 지역 전체 장소 수입니다.</p>
${monthLinks(mo)}
<div class="hd"><h2>${mo}월이 시즌인 장소가 많은 곳</h2></div>
<ul class="rc mc">${N.slice(0, 12).map(card).join('')}</ul>
<div class="two"><section><h2>장소 수 순 13~${N.length}위</h2><ol class="rk">${N.slice(12).map((x, i) => line(x, i + 13, frac(x))).join('')}</ol></section>
<section><h2>비율 순 · 장소 15곳 이상인 지역</h2><ol class="rk">${R.map((x, i) => line(x, i + 1, `${Math.round(100 * x.good / x.all)}%<small>${frac(x)}</small>`)).join('')}</ol></section></div>
<p class="wait"><a href="/w/m/${prev}">${prev}월에 가기 좋은 여행지</a> · <a href="/w/m/${next}">${next}월에 가기 좋은 여행지</a> · <a href="/w/t">재미로 고르는 여행지 묶음</a></p>
${credits([...N, ...R].map(x => ({ n: x.name, pg: x.pg })))}`;
  const tops = N.slice(0, 6).map(x => x.name).join(', ');
  const extra = ld(crumbLd([['GONOGO', BASE + '/'], [`${mo}월에 가기 좋은 여행지`, `${BASE}/w/m/${mo}`]])) + ld(listLd(`${mo}월에 가기 좋은 여행지`, N.map(x => [`${x.name} · ${x.c}`, `${BASE}/w/z/${x.id}`])));
  return page({ title: `${mo}월에 가기 좋은 여행지`, body, canon: `${BASE}/w/m/${mo}`, index: true, desc: `${mo}월이 시즌인 장소가 많은 도시와 지역 순위입니다. ${tops} 등 전 세계 장소 ${num(MJ.all)}곳의 시즌 자료로 셌습니다.`, image: N[0]?.ph ? thumb(N[0].ph, 960) : '', extra });
}

export async function onRequestGet({ request, env, params }) {
  const parts = [].concat(params.path || []);
  const cache = caches.default;
  // 12-22 피클 09: 자료를 고쳐 올려도 하루 동안 옛 페이지(내부 메모)가 나오던 것 → 캐시 열쇠에 사이트 버전
  const ver = (await getJSON(env, request, '/version.json'))?.v || '';
  // 오늘 판정이 시각마다 바뀌므로 한 시간마다 새로 그린다(12-24)
  const key = new Request(request.url.split('#')[0] + (request.url.includes('?') ? '&' : '?') + '__v=' + ver + '.' + Math.floor(Date.now() / 36e5), { method: 'GET' });
  const hit = await cache.match(key);
  if (hit) return hit;
  let html = null;
  if (parts[0] === 'z' && /^[A-Z]{2}-[0-9a-f]{6}$/.test(parts[1] || '')) html = await zonePage(env, request, parts[1]);
  else if (parts[0] === 'c' && /^[A-Z]{2}$/.test(parts[1] || '')) html = await countryPage(env, request, parts[1]);
  else if (parts[0] === 't' && parts.length < 3 && /^[\w-]{0,40}$/.test(parts[1] || '')) html = await groupPage(env, request, parts[1] || '');
  else if (parts[0] === 'm' && /^([1-9]|1[0-2])$/.test(parts[1] || '') && parts.length === 2) html = await monthPage(env, request, +parts[1]);
  else if (/^w[0-9a-f]{8}\d*$/.test(parts[0] || '')) { const l = new URL(request.url).searchParams.get('l'); html = l && Object.hasOwn(SL, l) ? await sharePage(env, request, parts[0], l) : await placePage(env, request, parts[0]); }
  if (!html) return new Response('찾는 장소가 없습니다.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const res = new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': `public, max-age=${Math.max(30, Math.min(900, Math.floor((36e5 - Date.now() % 36e5) / 1000)))}` } });
  await cache.put(key, res.clone());
  return res;
}

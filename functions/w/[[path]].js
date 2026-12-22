// 새 자료(world, 3만 8천 곳) 장소·지역 화면 — 그때그때 그리기 + 캐시 (공사 4단계, 2026-12-20)
// 정적 파일을 장소마다 만들지 않는다(파일 수 한도, 설계 문서 1절). 자료는 /data/world/ 아래 조각을 읽는다.
//   /w/<장소id>      장소 한 곳: 이름 · 종류 · 한 줄 · 좋은 시기 · 처음이어도 되나 · 날씨 대안 · 사진 · 이야기 재료 · 출처
//   /w/z/<지역id>    지역 한 곳: 장소 목록(사진 있는 곳 먼저)
// 12-22 대표 결정: 검색에 여는 기준은 그 페이지 글만 본다(사진·지역 크기 무관).
//   장소 = 소개 한 줄 + 출처 + 이야기 있음 / 지역 = 장소 2곳 이상(1곳이면 장소 페이지와 같은 내용) / 나라 = 장소 있음. 나머지는 noindex.
//   사이트맵은 tools/sitemap_w.py 가 같은 기준으로 만듦(stamp 때).
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KIND = { exp: '체험', scene: '장면', sight: '명소' };
const MON = m => (m || []).length === 12 ? '연중' : (m || []).map(x => x + '월').join(' · ');

async function getJSON(env, req, path) {
  const r = await env.ASSETS.fetch(new URL(path, req.url));
  if (!r.ok) return null;
  try { return await r.json(); } catch { return null; }
}

function page(title, body, canon, index = false, desc = '') {
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="${index ? 'index,follow' : 'noindex'}"><title>${esc(title)} · GONOGO</title><link rel="canonical" href="${esc(canon)}">${desc ? `<meta name="description" content="${esc(desc.slice(0, 160))}">` : ''}
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css">
<style>
:root{--bg:#fff;--ink:#1f1f1f;--sub:#5f6368;--line:#e3e3e3;--card:#f6f6f6}
@media (prefers-color-scheme:dark){:root{--bg:#141414;--ink:#ececec;--sub:#a3a3a3;--line:#2e2e2e;--card:#1e1e1e}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.6 Pretendard,system-ui,sans-serif}
main{max-width:720px;margin:0 auto;padding:16px 16px 48px}a{color:inherit}
.crumb{font-size:13px;color:var(--sub);margin:4px 0 12px}.crumb a{text-decoration:none}
h1{font-size:24px;line-height:1.3;margin:0 0 6px}h2{font-size:17px;margin:28px 0 8px}
.tags{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}.tag{font-size:13px;border:1px solid var(--line);border-radius:999px;padding:2px 10px}
.lead{font-size:17px;margin:0 0 16px}
dl{display:grid;grid-template-columns:auto 1fr;gap:6px 16px;margin:0}dt{color:var(--sub);font-size:13px;padding-top:2px}dd{margin:0}
.ph{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}.ph figure{margin:0}.ph img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:8px;background:var(--card)}
.ph figcaption{font-size:12px;color:var(--sub);margin-top:2px}
ul.f{padding-left:18px;margin:0}ul.f li{margin:4px 0}.src{font-size:13px;color:var(--sub)}
ol.list{list-style:none;padding:0;margin:0}ol.list li{border-top:1px solid var(--line);padding:10px 0}ol.list a{text-decoration:none;font-weight:600}
.note{font-size:13px;color:var(--sub);border-top:1px solid var(--line);margin-top:32px;padding-top:12px}
</style></head><body><main>${body}</main></body></html>`;
}

async function placePage(env, req, id) {
  const loc = await getJSON(env, req, `/data/world/index/loc/${id.slice(1, 3)}.json`);
  const at = loc?.[id];
  if (!at) return null;
  const [cc, zid] = at;
  const [list, zones, storyCC, countries] = await Promise.all([
    getJSON(env, req, `/data/world/pt/${cc}/${zid}.json`),
    getJSON(env, req, `/data/world/zones/${cc}.json`),
    getJSON(env, req, `/data/world/story/${cc}.json`),   // 나라 묶음(tools/pack_world.py, 12-21 파일 수 한도)
    getJSON(env, req, `/data/world/countries.json`),
  ]);
  const p = (list || []).find(x => x.id === id);
  if (!p) return null;
  const story = (storyCC || {})[zid] || null;
  const z = (zones || []).find(x => x.id === zid) || { n: '' };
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
  const body = `<div class="crumb"><a href="/w/c/${esc(cc)}">${esc(c.n)}</a> › <a href="/w/z/${esc(zid)}">${esc(z.n)}</a></div>
<h1>${esc(p.n)}</h1>
<div class="tags">${p.k.map(k => `<span class="tag">${KIND[k] || k}</span>`).join('')}${closed ? '<span class="tag">지금 갈 수 없음</span>' : ''}</div>
${p.l ? `<p class="lead">${esc(p.l)}</p>` : ''}
${closed ? `<p><b>지금 갈 수 없습니다.</b> ${esc(p.ac.why || '')}</p>` : ''}
<dl>${rows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>
${p.ph?.length ? `<h2>사진</h2><div class="ph">${p.ph.map(x => `<figure><img loading="lazy" src="${esc(x.u)}" alt="${esc(x.w || p.n)}"><figcaption>${esc(x.by || '')} · ${esc(x.lic || '')} · <a href="${esc(x.pg || x.u)}" rel="nofollow noopener">원본</a></figcaption></figure>`).join('')}</div>` : ''}
${facts.length ? `<h2>알아 두면 좋은 것</h2><ul class="f">${facts.map(f => `<li>${esc(f.f)} ${f.u ? `<a class="src" href="${esc(f.u)}" rel="nofollow noopener">근거</a>` : ''}</li>`).join('')}</ul>` : ''}
<h2>출처</h2><p class="src">${p.src ? `<a href="${esc(p.src)}" rel="nofollow noopener">${esc(p.src.slice(0, 80))}</a>` : ''}${p.of ? ` · <a href="${esc(p.of)}" rel="nofollow noopener">공식 사이트</a>` : ''}${p.lat != null ? ` · 좌표 ${p.lat}, ${p.lon}` : ' · 좌표는 지역 대표점'}</p>
<p class="note">운영 시간·가격은 자주 바뀌어 싣지 않습니다. 가기 전에 공식 사이트나 지도 앱에서 확인해 주세요.</p>`;
  return page(p.n, body, `https://gonogo.kr/w/${id}`, !!(p.l && p.src && facts.length), p.l || '');
}

async function zonePage(env, req, zid) {
  const cc = zid.split('-')[0];
  const [list, zones, countries] = await Promise.all([
    getJSON(env, req, `/data/world/pt/${cc}/${zid}.json`),
    getJSON(env, req, `/data/world/zones/${cc}.json`),
    getJSON(env, req, `/data/world/countries.json`),
  ]);
  const z = (zones || []).find(x => x.id === zid);
  if (!z || !list) return null;
  const c = (countries || []).find(x => x.code === cc) || { n: cc };
  const body = `<div class="crumb"><a href="/w/c/${esc(cc)}">${esc(c.n)}</a></div>
<h1>${esc(z.n)}</h1><p class="lead">장소 ${z.c}곳 · ${Object.entries(z.k).map(([k, n]) => `${KIND[k] || k} ${n}`).join(' · ')}</p>
<ol class="list">${list.map(p => `<li><a href="/w/${esc(p.id)}">${esc(p.n)}</a><div class="src">${p.k.map(k => KIND[k]).join(' · ')}${p.l ? ' — ' + esc(p.l.slice(0, 70)) : ''}</div></li>`).join('')}</ol>`;
  return page(z.n, body, `https://gonogo.kr/w/z/${zid}`, list.length >= 2, `${c.n} ${z.n} — 장소 ${z.c}곳`);
}

async function countryPage(env, req, cc) {
  const [zones, countries] = await Promise.all([getJSON(env, req, `/data/world/zones/${cc}.json`), getJSON(env, req, `/data/world/countries.json`)]);
  const c = (countries || []).find(x => x.code === cc);
  if (!c || !zones) return null;
  const body = `<h1>${esc(c.n)}</h1><p class="lead">여행지역 ${c.z}곳 · 장소 ${c.c}곳</p>
<ol class="list">${zones.map(z => `<li><a href="/w/z/${esc(z.id)}">${esc(z.n)}</a><div class="src">장소 ${z.c}곳</div></li>`).join('')}</ol>`;
  return page(c.n, body, `https://gonogo.kr/w/c/${cc}`, c.c > 0, `${c.n} 여행지역 ${c.z}곳 · 장소 ${c.c}곳`);
}

export async function onRequestGet({ request, env, params }) {
  const parts = [].concat(params.path || []);
  const cache = caches.default;
  // 12-22 피클 09: 자료를 고쳐 올려도 하루 동안 옛 페이지(내부 메모)가 나오던 것 → 캐시 열쇠에 사이트 버전
  const ver = (await getJSON(env, request, '/version.json'))?.v || '';
  const key = new Request(request.url.split('#')[0] + (request.url.includes('?') ? '&' : '?') + '__v=' + ver, { method: 'GET' });
  const hit = await cache.match(key);
  if (hit) return hit;
  let html = null;
  if (parts[0] === 'z' && /^[A-Z]{2}-[0-9a-f]{6}$/.test(parts[1] || '')) html = await zonePage(env, request, parts[1]);
  else if (parts[0] === 'c' && /^[A-Z]{2}$/.test(parts[1] || '')) html = await countryPage(env, request, parts[1]);
  else if (/^w[0-9a-f]{8}\d*$/.test(parts[0] || '')) html = await placePage(env, request, parts[0]);
  if (!html) return new Response('찾는 장소가 없습니다.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const res = new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600, s-maxage=86400' } });
  await cache.put(key, res.clone());
  return res;
}

// 판정 카드 위젯(12-16): /w/verdict?place=<id>&act=<종목>&lang=ko|en[&theme=light|dark][&size=wide(600, 7일)|기본 320·5일]
// 다른 사이트 iframe 허용: 이 응답에만 content-security-policy: frame-ancestors * (함수 응답이라 _headers 는 안 붙음)
// 다른 사이트에도 iframe 으로 붙일 수 있는 가벼운 HTML. 바깥 주소 없음(글꼴은 기기 글꼴), 자료 출처·GONOGO 링크 표시.
// 서버가 날짜 박은 값(blog_snaps)으로 먼저 그리고, 브라우저가 사이트 엔진(/blog-assets/live.js)으로 실시간 값으로 바꾼다.
// 네이버 등 이미지로 넣을 때: 위젯을 연 뒤 '이미지로 저장'(?save=1)으로 날짜 박은 PNG 를 받는다.
import { spots, dictEn, ensureBlog, BASE } from '../_blog.js';
import { verdictCard, esc, ACTS, BLOG_V } from '../_blog_view.js';

const CSS = `:root{color-scheme:dark;--bg:#131313;--card:#1f1f1f;--cell:#2a2a2a;--line:#2e2e2e;--line2:#4a4a4a;--fg:#e8e8e8;--fg2:#b0b0b0;--fg3:#949494;--ink:#e8e8e8;--on-ink:#131313;--ok:#52cf96;--fair:#dcc35a;--warn:#f0964b;--bad:#f26a6a;--logo-go:#35d0c4;--logo-no:#eef4f6;--shadow:none}
:root[data-theme=light]{color-scheme:light;--bg:#f1f3f4;--card:#fff;--cell:#f1f3f4;--line:#e3e3e3;--line2:#c4c4c4;--fg:#1f1f1f;--fg2:#474747;--fg3:#6b6b6b;--ink:#1b1d1f;--on-ink:#fff;--ok:#1f7a50;--fair:#8a6400;--warn:#c2501a;--bad:#c0262d;--logo-go:#12a597;--logo-no:#101c22}
*{box-sizing:border-box}body{max-width:var(--mw,320px)}html,body{margin:0;padding:0;background:transparent;color:var(--fg);font:15px/1.5 "Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;font-variant-numeric:tabular-nums;word-break:keep-all}
.pan{background:var(--card);border:1px solid var(--line2);border-radius:12px}:root[data-theme=light] .pan{border-color:var(--line)}
.vcard{padding:16px;margin:0}.vh{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.vh b{font-size:15px;font-weight:700}.mark{margin-left:auto;display:inline-flex;align-items:center;height:24px;padding:0 8px;border-radius:6px;background:var(--cell);font-size:12px;font-weight:700;color:var(--fg2);white-space:nowrap}
.vp{margin:2px 0 12px;font-size:13px;color:var(--fg3)}.vdays{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(var(--nd,5),minmax(0,1fr));border:1px solid var(--line2);border-radius:8px;overflow:hidden}:root[data-theme=light] .vdays{border-color:var(--line)}
.vdays li{display:grid;justify-items:center;gap:2px;padding:10px 2px;text-align:center;min-width:0}.vdays li+li{border-left:1px solid var(--line)}.vdays li.now{background:var(--cell);box-shadow:inset 0 2px 0 var(--ink)}
.vdays small{font-size:12px;color:var(--fg3);white-space:nowrap}.vdays li.now small{color:var(--fg);font-weight:700}.vdays b{font-size:13px;font-weight:700;line-height:1.25}.vdays span{font-size:12px;color:var(--fg2);white-space:nowrap}
.v-ok{color:var(--ok)}.v-fair{color:var(--fair)}.v-warn{color:var(--warn)}.v-bad{color:var(--bad)}.v-na{color:var(--fg3)}
.vwhy{margin:12px 0;font-size:13px;color:var(--fg2);line-height:1.6}.btn-ink{height:40px;padding:0 16px;border-radius:8px;background:var(--ink);color:var(--on-ink);font-size:15px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:6px;text-decoration:none;width:100%}
.btn-ink .ph{display:none}.vnote{margin:10px 0 0;font-size:12px;color:var(--fg3);line-height:1.55}
.wfoot{display:flex;align-items:center;gap:8px;margin-top:10px;padding-top:10px;border-top:1px solid var(--line);font-size:12px;color:var(--fg3)}.wfoot a{color:var(--fg2);text-decoration:none;display:inline-flex;align-items:center;gap:6px;font-weight:700}.wfoot svg{width:28px;height:14px}
.wsave{margin-left:auto;height:28px;padding:0 10px;border-radius:6px;border:1px solid var(--line2);background:transparent;color:var(--fg);font:inherit;font-size:12px;font-weight:600;cursor:pointer}`;

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url), q = url.searchParams;
  const lang = q.get('lang') === 'en' ? 'en' : 'ko', place = String(q.get('place') || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 80);
  const S = await spots(env, url.origin), s = S.get(place);
  const act = s && (s.acts || []).includes(q.get('act')) ? q.get('act') : s?.acts?.[0];
  if (!s || !act || !ACTS[act]) return new Response('not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const name = lang === 'en' ? ((await dictEn(env, url.origin))[s.name] || s.name) : s.name;
  let snap = null;
  try { await ensureBlog(env); const r = await env.DB.prepare('SELECT at, data FROM blog_snaps WHERE place=? AND act=?').bind(place, act).first(); if (r) snap = { at: r.at, data: JSON.parse(r.data) }; } catch { /* DB 없음 */ }
  const live = `${BASE[lang]}${lang === 'en' ? '/en' : ''}/p/${place}/`;
  const th = q.get('theme') === 'light' || q.get('theme') === 'dark' ? q.get('theme') : '';
  const wide = q.get('size') === 'wide', nd = wide ? 7 : 5;
  const card = verdictCard(lang, { place, act, name, snap, liveHref: live, spot: s, standalone: true, ndays: nd });
  const foot = `<div class="wfoot"><a href="${esc(live)}" target="_blank" rel="noopener"><svg viewBox="0 0 96 48" aria-hidden="true"><circle cx="24" cy="24" r="17" fill="var(--logo-go)"/><circle cx="70" cy="24" r="13.5" fill="none" stroke="var(--logo-no)" stroke-width="5"/></svg>GONOGO</a><span>${lang === 'en' ? 'Weather: ECMWF open data (CC BY 4.0)' : '날씨: ECMWF open data(CC BY 4.0)'}</span>${q.get('save') === '1' ? `<button type="button" class="wsave" data-save>${lang === 'en' ? 'Save image' : '이미지로 저장'}</button>` : ''}</div>`;
  const html = `<!doctype html><html lang="${lang}"${th ? ` data-theme="${th}"` : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(name)} · ${lang === 'en' ? 'This week’s verdict' : '이번 주 판정'} | GONOGO</title>
${th ? '' : `<script>document.documentElement.setAttribute('data-theme',matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')</script>`}
<style>${CSS}body{--mw:${wide ? 600 : 320}px}</style></head><body>${card.replace('class="pan vcard"', 'class="pan vcard" data-w')}${foot}
<script type="module">import { fill } from '/blog-assets/live.js?v=${BLOG_V}'; const c = document.querySelector('[data-live-place]'); fill(c);
const s = document.querySelector('[data-save]'); if (s) s.onclick = async () => { const m = await import('/blog-assets/snapimg.js?v=${BLOG_V}'); m.save(c, ${JSON.stringify(`gonogo-${place}-${act}`)}); };</script></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300', 'content-security-policy': 'frame-ancestors *', 'referrer-policy': 'strict-origin-when-cross-origin' } });
}

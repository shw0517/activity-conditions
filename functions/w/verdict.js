// 판정 카드 위젯(12-16): /w/verdict?place=<id>&act=<종목>&lang=ko|en[&theme=light|dark][&size=wide(600, 7일)|기본 320·5일]
// 다른 사이트 iframe 허용: 이 응답에만 content-security-policy: frame-ancestors * (함수 응답이라 _headers 는 안 붙음)
// 다른 사이트에도 iframe 으로 붙일 수 있는 가벼운 HTML. 바깥 주소 없음(글꼴은 기기 글꼴), 자료 출처·GONOGO 링크 표시.
// 서버가 날짜 박은 값(blog_snaps)으로 먼저 그리고, 브라우저가 사이트 엔진(/blog-assets/live.js)으로 실시간 값으로 바꾼다.
// 네이버 등 이미지로 넣을 때: 위젯을 연 뒤 '이미지로 저장'(?save=1)으로 날짜 박은 PNG 를 받는다.
import { spots, dictEn, ensureBlog, BASE } from '../_blog.js';
import { verdictCard, esc, ACTS, BLOG_V } from '../_blog_view.js';
import { preAll, getJSON, thumb, ranges } from './[[path]].js';
import { shutOn, shutWord } from '../../js/engine/shut.js';
import { koName } from '../../js/ui/pname.js';
import { tzAt, offAt } from '../_tz.js';
import { offsetFor } from '../_wxlib.js';

/* 가게 홈페이지용 사진 카드(12-25 대표 확정): /w/verdict?w=<장소 id>[&lang=ko|en|ja|zh|es][&size=wide]. 세계 4만 곳 모두.
   판정은 앱 목록과 같은 값(R2 pre/h/all), 글자 쪽은 짙은 바탕이고 사진은 위쪽(넓은 것은 오른쪽)에서 드러남. 사진 출처는 늘 보이게 */
const T = {
  ko: { host: 'https://gonogo.kr', t: ['오늘은', '내일은', '지금은'], v: { g: 'GO', h: '주의', x: 'NO-GO', i: 'GO', s: '시즌 밖', c: '휴무', z: '갈 수 없음' }, say: { g: '가도 좋은 날씨입니다', h: '조심해서 갈 날씨입니다', x: '다른 날로 미루는 편이 좋습니다', i: '실내라 날씨와 상관없이 갈 수 있습니다' }, wk: (n, d) => `앞으로 ${d}일 가운데 ${n}일이 GO입니다`, none: '7일 안에는 GO인 날이 없습니다', wait: '예보를 준비하고 있습니다', more: 'GONOGO에서 자세히 보기', loc: 'ko' },
  en: { host: 'https://getgonogo.com/en', t: ['Today', 'Tomorrow', 'Now'], v: { g: 'GO', h: 'Caution', x: 'NO-GO', i: 'GO', s: 'Off season', c: 'Closed', z: 'Not accessible' }, say: { g: 'Good weather to go', h: 'Go with care', x: 'Better to pick another day', i: 'Indoors, so you can go in any weather' }, wk: (n, d) => `GO on ${n} of the next ${d} days`, none: 'No GO days in the next 7 days', wait: 'The forecast is on its way', more: 'See details on GONOGO', loc: 'en' },
  ja: { host: 'https://getgonogo.com/ja', t: ['今日は', '明日は', '現在'], v: { g: 'GO', h: '注意', x: 'NO-GO', i: 'GO', s: 'シーズン外', c: '休業', z: '立入不可' }, say: { g: 'お出かけによい天気です', h: '注意が必要な天気です', x: '別の日にするのがおすすめです', i: '屋内なので天気に関係なく行けます' }, wk: (n, d) => `これから${d}日間のうち${n}日がGOです`, none: '7日以内にGOの日はありません', wait: '予報を準備しています', more: 'GONOGOで詳しく見る', loc: 'ja' },
  zh: { host: 'https://getgonogo.com/zh', t: ['今天', '明天', '目前'], v: { g: 'GO', h: '注意', x: 'NO-GO', i: 'GO', s: '非当季', c: '休息', z: '无法前往' }, say: { g: '天气适合前往', h: '前往时请多加注意', x: '建议改天再去', i: '在室内，不受天气影响' }, wk: (n, d) => `未来${d}天中有${n}天为GO`, none: '7天内没有GO的日子', wait: '正在准备天气预报', more: '在GONOGO查看详情', loc: 'zh' },
  es: { host: 'https://getgonogo.com/es', t: ['Hoy', 'Mañana', 'Ahora'], v: { g: 'GO', h: 'Precaución', x: 'NO-GO', i: 'GO', s: 'Fuera de temporada', c: 'Cerrado', z: 'Sin acceso' }, say: { g: 'Buen tiempo para ir', h: 'Conviene ir con cuidado', x: 'Mejor elegir otro día', i: 'Es bajo techo, puede ir con cualquier tiempo' }, wk: (n, d) => `GO en ${n} de los próximos ${d} días`, none: 'Ningún día GO en los próximos 7 días', wait: 'Estamos preparando el pronóstico', more: 'Ver detalles en GONOGO', loc: 'es' },
};
const COL = { g: 'go', i: 'go', h: 'cau', x: 'nog' };
const CARD = `@font-face{font-family:SUITv;src:url(/fonts/suit.woff2) format("woff2");font-weight:100 900;font-display:swap}
*{box-sizing:border-box}html,body{margin:0;background:transparent}html{overflow:hidden}body{font:15px/1.5 SUITv,"Apple SD Gothic Neo","Noto Sans KR","Hiragino Sans","PingFang SC",system-ui,sans-serif;letter-spacing:-.015em;font-variant-numeric:tabular-nums;word-break:keep-all;overflow-wrap:anywhere;color:#fff}
.c{position:relative;display:block;overflow:hidden;border-radius:12px;background:#14181d;color:#fff;text-decoration:none;max-width:var(--mw)}.c:focus-visible{outline:3px solid #E9B949;outline-offset:-3px}
.p{position:absolute;inset:0 0 auto;height:190px}.p img{display:block;width:100%;height:100%;object-fit:cover}.p::after{content:"";position:absolute;inset:-1px;background:linear-gradient(rgba(20,24,29,0) 34%,#14181d)}
.b{position:relative;padding:150px 20px 16px}.np .b{padding-top:22px}.n{margin:0;font-size:17px;font-weight:700;line-height:1.35}.a{margin:2px 0 0;font-size:15px;color:#d5d8dc}
.g{margin:0;font-size:60px;font-weight:760;line-height:1.05;letter-spacing:-.05em}.g span{display:inline-block;border-bottom:6px solid var(--k,#9aa0a7);padding-bottom:2px}.g.l{font-size:38px;letter-spacing:-.035em}.s{margin:12px 0 0;font-size:15px}.s+.s{margin-top:0;color:#d5d8dc}
.go{--k:#45B872}.cau{--k:#F2B038}.nog{--k:#E5645B}
ul{list-style:none;display:grid;grid-template-columns:repeat(var(--nd),minmax(0,1fr));gap:4px;margin:16px 0 0;padding:14px 0 0;border-top:1px solid rgba(255,255,255,.18)}li{text-align:center;min-width:0}li small,li b{display:block;line-height:1.4}li small{font-size:12px;color:#d5d8dc}li b{font-size:15px;font-weight:650}li i{display:inline-block;margin-top:3px;font-style:normal;font-size:var(--vf,13px);font-weight:700;letter-spacing:-.03em;border-bottom:3px solid var(--k,transparent);white-space:nowrap}
.f{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:4px 12px;margin:16px 0 0;font-size:13px}.f span{font-size:12px;color:#b3b8be;min-width:0}.f b{font-weight:650;white-space:nowrap;margin-left:auto}
.w .p{inset:0 0 0 auto;width:56%;height:100%}.w .p::after{background:linear-gradient(90deg,#14181d,rgba(20,24,29,.25) 60%),linear-gradient(rgba(20,24,29,0) 42%,#14181d 78%)}.w .b{padding:24px 24px 18px}.w .t{max-width:54%;min-height:176px}`;
async function photoCard(request, env, id, q) {
  const l = Object.hasOwn(T, q.get('lang')) ? q.get('lang') : 'ko', L = T[l], wide = q.get('size') === 'wide', nd = wide ? 7 : 5;
  let loc = await getJSON(env, request, `/data/world/index/loc/${id.slice(1, 3)}.json`), at = loc?.[id];
  if (at?.[3]) { id = at[3]; loc = await getJSON(env, request, `/data/world/index/loc/${id.slice(1, 3)}.json`); at = loc?.[id]; } if (!at) return null;
  const [list, nm, pre] = await Promise.all([getJSON(env, request, `/data/world/pt/${at[0]}/${at[1]}.json`), l === 'ko' ? null : getJSON(env, request, `/data/i18n/names/${l}/${at[0]}.json`), preAll(env, request).catch(() => null)]);
  const p = (list || []).find(x => x.id === id); if (!p) return null;
  const cut = s => { let o; s = String(s || ''); while (o !== s) { o = s; s = s.replace(/\s*[(\uFF08][^()\uFF08\uFF09]*[)\uFF09]/g, ''); } return s.trim(); }, name = l === 'ko' && /[가-힣]{2}/.test(koName(p.n)) ? koName(p.n) : cut(nm?.x?.[p.n] || nm?.x?.[cut(p.n)] || p.n) || p.n;
  // 날짜는 그 장소의 오늘부터(가게 손님은 현지에서 봄)
  const day = n => new Date(Date.now() + (p.lon == null ? 9 : (offAt(tzAt(p.lat, p.lon)) ?? offsetFor(null, p.lon)) / 3600) * 36e5 + n * 864e5).toISOString().slice(0, 10), days = Array.from({ length: 7 }, (_, i) => day(i));
  const closed = p.ac?.st === 'closed', ok = pre && at[2] != null && (pre.h === loc._h || (loc._p && pre.h === loc._p[1] && at[2] < loc._p[0])) && !closed, V = days.map(d => (!closed && shutOn(p.cx, d) ? 'c' : (ok && pre.d[d]?.[at[2]]) || '-'));   // 12-26 휴무·행사 기간을 날짜마다 덮음
  const k = closed ? 'z' : V[0], n = V.slice(0, nd).filter(x => x === 'g' || x === 'i').length, wd = d => new Intl.DateTimeFormat(L.loc, { weekday: 'short', timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z')), h0 = (p.ph || [])[0];
  const word = k === 'c' && shutWord(shutOn(p.cx, days[0]) || '') === '기간 아님' ? { ko: '기간 아님', en: 'Not on now', ja: '期間外', zh: '不在期间', es: 'Fuera de fechas' }[l] : L.v[k], big = word ? `<p class="a">${L.t[closed ? 2 : 0]}</p><p class="g ${COL[k] || ''}${word.length > 5 ? ' l' : ''}"><span>${word}</span></p>` : '';
  const say = [word ? L.say[k] || (k === 's' && l === 'ko' ? `시즌은 ${ranges(p.m)}입니다` : '') : L.wait, ok && !'sci'.includes(k) && word ? (n ? L.wk(n, nd) : L.none.replace('7', nd)) : ''].filter(Boolean);
  const wk = V.some(x => x !== '-') ? `<ul style="--nd:${nd}${l === 'es' && !wide ? ';--vf:12px' : ''}">${days.slice(0, nd).map((d, i) => { const w = V[i] === 's' || (V[i] === 'c' && /^(en|es)$/.test(l) && !wide) || !L.v[V[i]] ? '-' : l === 'es' && V[i] === 'h' && !wide ? 'Precauc.' : L.v[V[i]]; return `<li><small>${wd(d)}</small><b>${+d.slice(8)}</b><i class="${COL[V[i]] || ''}">${w}</i></li>`; }).join('')}</ul>` : '';
  return `<!doctype html><html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(name)} · GONOGO</title><style>${CARD}</style></head><body style="--mw:${wide ? 600 : 320}px"><a class="c${wide ? ' w' : ''}${h0 ? '' : ' np'}" href="${L.host}/#/w/${id}" target="_blank" rel="noopener">${h0 ? `<span class="p"><img src="${esc(thumb(h0.u, wide ? 960 : 500))}" alt=""></span>` : ''}<div class="b"><div class="t"><p class="n">${esc(name)}</p>${big}${say.map(x => `<p class="s">${esc(x)}</p>`).join('')}</div>${wk}<p class="f"><span>${h0 ? esc([h0.by, h0.lic].filter(Boolean).join(' · ')) : ''}</span><b>${L.more}</b></p></div></a></body></html>`;
}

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
  if (/^w[0-9a-f]{8}\d*$/.test(q.get('w') || '')) {
    const html = await photoCard(request, env, q.get('w'), q); if (!html) return new Response('not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=900', 'content-security-policy': 'frame-ancestors *', 'referrer-policy': 'strict-origin-when-cross-origin' } });
  }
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

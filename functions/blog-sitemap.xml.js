// 블로그 사이트맵(12-16): 발행 글만. 한국어 = gonogo.kr, 영어 = getgonogo.com, 두 언어가 다 있으면 hreflang 짝.
// robots.txt 에 'Sitemap: https://gonogo.kr/blog-sitemap.xml' 한 줄(두 도메인이 같은 robots.txt 를 쓰므로 영어 주소도 인정됨).
import { published, urlOf } from './_blog.js';
const day = ms => new Date(ms).toISOString().slice(0, 10);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export async function onRequestGet({ env }) {
  let ko = [], en = [];
  try { [ko, en] = await Promise.all([published(env, 'ko', { limit: 5000 }), published(env, 'en', { limit: 5000 })]); } catch { /* 표 없음 = 빈 사이트맵 */ }
  /* 예시 글(seed)은 운영자가 다시 발행하기 전까지 검색에서 뺀다 */
  ko = ko.filter(x => !x.seed); en = en.filter(x => !x.seed);
  const has = { ko: new Set(ko.map(x => x.slug)), en: new Set(en.map(x => x.slug)) };
  const alt = slug => (has.ko.has(slug) && has.en.has(slug) ? ['ko', 'en'].map(l => `<xhtml:link rel="alternate" hreflang="${l}" href="${esc(urlOf(l, slug))}"/>`).join('') + `<xhtml:link rel="alternate" hreflang="x-default" href="${esc(urlOf('en', slug))}"/>` : '');
  const urls = [];
  const homeMod = l => { const L = l === 'ko' ? ko : en; return L.length ? `<lastmod>${day(Math.max(...L.map(x => x.mod || x.first)))}</lastmod>` : ''; };
  for (const l of ['ko', 'en']) urls.push(`<url><loc>${esc(urlOf(l))}</loc>${homeMod(l)}<xhtml:link rel="alternate" hreflang="ko" href="${esc(urlOf('ko'))}"/><xhtml:link rel="alternate" hreflang="en" href="${esc(urlOf('en'))}"/><xhtml:link rel="alternate" hreflang="x-default" href="${esc(urlOf('en'))}"/></url>`);
  /* 업체용 위젯 견본(정적 /widget/ · /en/widget/) */
  const wk = 'https://gonogo.kr/widget/', we = 'https://getgonogo.com/en/widget/', wl = `<xhtml:link rel="alternate" hreflang="ko" href="${wk}"/><xhtml:link rel="alternate" hreflang="en" href="${we}"/><xhtml:link rel="alternate" hreflang="x-default" href="${we}"/>`;
  urls.push(`<url><loc>${wk}</loc>${wl}</url>`, `<url><loc>${we}</loc>${wl}</url>`);
  /* 운영 정보(정적 /about/ · /en/about/) */
  const ak = 'https://gonogo.kr/about/', ae = 'https://getgonogo.com/en/about/', al = `<xhtml:link rel="alternate" hreflang="ko" href="${ak}"/><xhtml:link rel="alternate" hreflang="en" href="${ae}"/><xhtml:link rel="alternate" hreflang="x-default" href="${ae}"/>`;
  urls.push(`<url><loc>${ak}</loc>${al}</url>`, `<url><loc>${ae}</loc>${al}</url>`);
  for (const [l, L] of [['ko', ko], ['en', en]]) for (const x of L) urls.push(`<url><loc>${esc(urlOf(l, x.slug))}</loc><lastmod>${day(x.mod || x.first)}</lastmod>${alt(x.slug)}</url>`);
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join('')}</urlset>`;
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=600' } });
}

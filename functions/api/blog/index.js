// 장소 화면 '이 장소 블로그 글'(12-16): GET /api/blog?place=<id>&lang=ko|en → 그 장소가 관련 장소에 든 발행 글. ?latest=1 = 최신 5편
import { json } from '../../_lib.js';
import { published, pathOf } from '../../_blog.js';
export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams, lang = q.get('lang') === 'en' ? 'en' : 'ko';
  const place = String(q.get('place') || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 80);
  let list = [];
  try { list = await published(env, lang); } catch { return json({ posts: [] }); }
  if (place) list = list.filter(x => x.doc.places.includes(place));
  else if (q.get('latest') !== '1') return json({ posts: [] });
  const posts = list.slice(0, place ? 10 : 5).map(x => ({ slug: x.slug, title: x.doc[lang].title, type: x.doc.type, url: pathOf(lang, x.slug), pub: x.first }));
  return new Response(JSON.stringify({ posts }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=120' } });
}

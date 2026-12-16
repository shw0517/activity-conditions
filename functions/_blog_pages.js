// 블로그 공개 주소 처리(12-16): /blog/ · /blog/<slug>/ · /blog/img/<key>.jpg, 영어 /en/blog/…
import { published, KEY_RX, SLUG_RX } from './_blog.js';
import { renderHome, renderPost, notFound } from './_blog_view.js';

const html = (body, status = 200, cache = 'public, max-age=60') => new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': cache } });
const list = async (env, lang) => { try { return await published(env, lang); } catch { return []; } };

export async function blogPage(lang, { request, env, params }) {
  const url = new URL(request.url), parts = [].concat(params.path || []).filter(Boolean);
  const ctx = { env, lang, origin: url.origin };
  if (parts[0] === 'img' && parts.length === 2) {
    const key = parts[1].replace(/\.jpg$/, '');
    if (!KEY_RX.test(key) || !env.IMG) return new Response('not found', { status: 404 });
    const o = await env.IMG.get(`blog/${key}.jpg`);
    if (!o) return new Response('not found', { status: 404 });
    return new Response(o.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable' } });
  }
  if (!url.pathname.endsWith('/')) return Response.redirect(`${url.origin}${url.pathname}/${url.search}`, 301);
  if (!parts.length) {
    const view = url.searchParams.get('view') === 'list' ? 'list' : 'guide';
    return html(await renderHome(ctx, { view, filter: url.searchParams.get('f') }));
  }
  if (parts.length === 1 && SLUG_RX.test(parts[0])) {
    const all = await list(env, lang), it = all.find(x => x.slug === parts[0]);
    if (it) return html(await renderPost(ctx, it, { siblings: all }));
  }
  return html(notFound(lang), 404);
}

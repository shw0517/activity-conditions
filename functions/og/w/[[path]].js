// 링크 미리보기 가로 티켓 /og/w/<ko|en>/<장소id>.jpg — .github/og/ticket.py 가 그려 R2(og/<언어>/<id>.jpg)에 쌓아 둔 그림.
// 아직 안 그려진 장소는 그 장소 사진, 사진도 없으면 처음 화면 티켓으로 넘긴다.
export async function onRequestGet({ request, env, params }) {
  const [l, f] = [].concat(params.path || []), id = (/^(w[0-9a-f]{8}\d*)\.jpg$/.exec(f || '') || [])[1], L = l === 'en' ? 'en' : 'ko';
  if (!id) return new Response('', { status: 404 });
  for (const k of L === 'en' ? ['en', 'ko'] : ['ko']) {
    const o = await env.GRID?.get(`og/${k}/${id}.jpg`).catch(() => null);
    if (o) return new Response(o.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400', etag: o.httpEtag } });
  }
  return new Response(null, { status: 302, headers: { location: new URL(`/og/home-${L}.jpg`, request.url).href, 'cache-control': 'public, max-age=600' } });
}

// 미리 판정한 것 돌려주기(R2, 예보 실행 6시간마다): 기본 pre/latest.json(예전 지도 화면 좋은 곳), ?all=1 4만 곳 판정 글자(pre_all.mjs), ?win=1 첫 화면 창문. 없으면 404 → 화면이 그 자리에서 판정.
export async function onRequestGet({ env, request }) {
  const q = new URL(request.url).searchParams, f = q.get('all') ? 'all' : q.get('win') ? 'win' : 'latest', o = env.GRID ? await env.GRID.get(`pre/${f}.json`) : null;
  if (!o) return new Response('{"error":"없음"}', { status: 404, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  return new Response(o.body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=600' } });
}

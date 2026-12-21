// 첫 화면 '좋은 곳' 미리 판정 돌려주기: R2 pre/latest.json(.github/wx/pre.mjs, 예보 실행마다). 없으면 404 → 화면이 그 자리에서 판정.
export async function onRequestGet({ env }) {
  const o = env.GRID ? await env.GRID.get('pre/latest.json') : null;
  if (!o) return new Response('{"error":"없음"}', { status: 404, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  return new Response(await o.text(), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300' } });
}

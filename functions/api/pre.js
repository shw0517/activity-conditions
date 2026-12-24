// 미리 판정한 것 돌려주기(R2, 예보 실행 6시간마다): 기본 pre/latest.json(예전 지도 화면 좋은 곳), ?all=1 4만 곳 판정 글자(pre_all.mjs), ?win=1 첫 화면 창문. 없으면 404 → 화면이 그 자리에서 판정.
// all·win 은 지금 시각 것(pre/h/<이름>-<시각%48>.json)이 있으면 그것: '오늘'은 남은 시간만 보고 판정하므로 시각마다 다르다(12-24). 16시간 넘게 묵었으면 마지막 전체 계산으로.
export async function onRequestGet({ env, request }) {
  const q = new URL(request.url).searchParams, f = q.get('all') ? 'all' : q.get('win') ? 'win' : 'latest', t = Date.now(), H = Math.floor(t / 36e5);
  let o = env.GRID && f !== 'latest' ? await env.GRID.get(`pre/h/${f}-${H % 48}.json`) : null;
  if (o && t - new Date(o.uploaded).getTime() > 16 * 36e5) o = null;
  o ||= env.GRID ? await env.GRID.get(`pre/${f}.json`) : null;
  if (!o) return new Response('{"error":"없음"}', { status: 404, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  return new Response(o.body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': `public, max-age=${Math.max(5, Math.min(600, Math.floor(((H + 1) * 36e5 - t) / 1000)))}` } });
}

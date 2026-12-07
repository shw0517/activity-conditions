// /api/ 아래 없는 주소: 홈 HTML(200) 대신 404 JSON. 있는 함수(config.js, posts/ 등)가 더 구체적이라 먼저 잡힌다.
export const onRequest = () => new Response(JSON.stringify({ ok: false, error: 'not found' }), { status: 404, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

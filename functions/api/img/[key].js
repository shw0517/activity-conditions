// 공개 사진(위치 정보 없는 사본)만 보여 준다. 원본은 운영자 주소(/api/admin/orig/…)로만
export async function onRequestGet({ env, params }) {
  if (!env.IMG) return new Response('not ready', { status: 503 });
  const key = String(params.key || '').replace(/[^a-f0-9-]/gi, '');
  const o = await env.IMG.get(`pub/${key}.jpg`);
  if (!o) return new Response('not found', { status: 404 });
  return new Response(o.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable' } });
}

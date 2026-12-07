import { json, bad, isAdmin } from '../../_lib.js';
// 운영자 전용(Cloudflare Access 로 /admin·/api/admin 을 잠그고, ADMIN_EMAIL 과 같은 메일만 통과)
//  GET  tips            제보 목록        POST tips/:id/done   제보 처리 표시
//  GET  posts           숨김 포함 글     POST posts/:id/hide|show|delete
//  GET  orig/:key       원본 사진(위치 정보 포함)
export async function onRequest({ request, env, params }) {
  if (!isAdmin(request, env)) return bad('forbidden', 403);
  if (!env.DB) return bad('not ready', 503);
  const [a, b, c] = params.path || [], m = request.method;
  if (m === 'GET' && a === 'tips') { const { results } = await env.DB.prepare('SELECT * FROM tips ORDER BY done, created DESC LIMIT 200').all(); return json({ tips: results }); }
  if (m === 'POST' && a === 'tips' && c === 'done') { await env.DB.prepare('UPDATE tips SET done=1 WHERE id=?').bind(+b).run(); return json({ ok: true }); }
  if (m === 'GET' && a === 'posts') { const { results } = await env.DB.prepare('SELECT id, board, nick, tag, body, place, img, created, hidden, reports FROM posts ORDER BY created DESC LIMIT 300').all(); return json({ posts: results }); }
  if (m === 'POST' && a === 'posts' && ['hide', 'show', 'delete'].includes(c)) {
    if (c === 'delete') await env.DB.prepare('DELETE FROM posts WHERE id=?').bind(+b).run();
    else await env.DB.prepare('UPDATE posts SET hidden=? WHERE id=?').bind(c === 'hide' ? 1 : 0, +b).run();
    return json({ ok: true });
  }
  if (m === 'POST' && a === 'notice') {   // 공지·업데이트 쓰기
    const { body, place } = await request.json().catch(() => ({}));
    if (!body?.trim()) return bad('내용');
    await env.DB.prepare('INSERT INTO posts (board, nick, tag, verified, body, lang, place, created) VALUES (?,?,?,?,?,?,?,?)').bind('notice', 'GONOGO', 'admin', 1, body.trim().slice(0, 8000), 'ko', place || null, Date.now()).run();
    return json({ ok: true });
  }
  if (m === 'GET' && a === 'orig' && env.IMG) {
    const o = await env.IMG.get(`orig/${String(b).replace(/[^a-f0-9-]/gi, '')}`);
    if (!o) return bad('not found', 404);
    return new Response(o.body, { headers: { 'content-type': o.httpMetadata?.contentType || 'application/octet-stream', 'content-disposition': `inline; filename="${o.customMetadata?.name || b}"` } });
  }
  return bad('unknown', 404);
}

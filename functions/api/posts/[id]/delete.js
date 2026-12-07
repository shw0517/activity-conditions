import { json, bad, pwHash } from '../../../_lib.js';
// 글쓴이가 정한 비밀번호로 지우기
export async function onRequestPost({ request, env, params }) {
  if (!env.DB) return bad('not ready', 503);
  const { pw } = await request.json().catch(() => ({}));
  const row = await env.DB.prepare('SELECT pw FROM posts WHERE id=?').bind(+params.id).first();
  if (!row || !row.pw || !pw || row.pw !== await pwHash(env, `post:${pw}`)) return bad('비밀번호가 맞지 않아요', 403);
  await env.DB.prepare('DELETE FROM posts WHERE id=?').bind(+params.id).run();
  return json({ ok: true });
}

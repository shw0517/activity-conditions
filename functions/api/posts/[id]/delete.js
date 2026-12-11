import { json, bad, pwHash } from '../../../_lib.js';
import { userOf } from '../../../_auth.js';
// 지우기: 로그인한 글쓴이는 바로, 아니면 글쓴이가 정한 비밀번호로
export async function onRequestPost({ request, env, params }) {
  if (!env.DB) return bad('not ready', 503);
  const { pw } = await request.json().catch(() => ({}));
  const me = await userOf(request, env);
  let row;
  try { row = await env.DB.prepare('SELECT pw, uid FROM posts WHERE id=?').bind(+params.id).first(); }
  catch { row = await env.DB.prepare('SELECT pw FROM posts WHERE id=?').bind(+params.id).first(); }
  const ownerOk = !!(row && me && row.uid && row.uid === me.id);
  if (!row || (!ownerOk && (!row.pw || !pw || row.pw !== await pwHash(env, `post:${pw}`)))) return bad('비밀번호가 맞지 않아요', 403);
  await env.DB.prepare('DELETE FROM posts WHERE id=?').bind(+params.id).run();
  return json({ ok: true });
}

import { json, bad, now, iphOf } from '../../../_lib.js';
// 신고: 서로 다른 두 사람이 신고하면 일단 숨기고 운영자가 다시 본다
export async function onRequestPost({ request, env, params }) {
  if (!env.DB) return bad('not ready', 503);
  const id = +params.id, iph = await iphOf(request, env);
  await env.DB.prepare('INSERT OR IGNORE INTO reports (post, iph, created) VALUES (?,?,?)').bind(id, iph, now()).run();
  const { c } = await env.DB.prepare('SELECT COUNT(*) c FROM reports WHERE post=?').bind(id).first();
  await env.DB.prepare('UPDATE posts SET reports=?, hidden=CASE WHEN ?>=2 AND hidden=0 THEN 1 ELSE hidden END WHERE id=?').bind(c, c, id).run();
  return json({ ok: true });
}

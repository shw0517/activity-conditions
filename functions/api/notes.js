import { json, bad } from '../_lib.js';
import { userOf } from '../_auth.js';
import { ensureAlertDb } from '../_alertdb.js';
// 받은 알림함(12-13): 보낸 알림을 30일 동안 모아 둔다(폰 알림을 놓쳐도 알림 창에서 다시 보게)
export async function onRequestGet({ request, env }) {
  const u = await userOf(request, env); if (!u) return bad('로그인이 필요합니다', 401);
  await ensureAlertDb(env);
  const { results } = await env.DB.prepare('SELECT id, created, kind, title, body, url, seen FROM notes WHERE uid=? AND created>? ORDER BY created DESC LIMIT 200').bind(u.id, Date.now() - 30 * 864e5).all();
  return json({ notes: results });
}
// 다 읽음으로
export async function onRequestPost({ request, env }) {
  const u = await userOf(request, env); if (!u) return bad('로그인이 필요합니다', 401);
  await ensureAlertDb(env);
  await env.DB.prepare('UPDATE notes SET seen=1 WHERE uid=? AND seen=0').bind(u.id).run();
  return json({ ok: true });
}

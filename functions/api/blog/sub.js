// 블로그 새 글 알림 주제(12-16): GET → {login, topics}, POST {topic:'all'|종목 id, on} (로그인한 사람만). 기기 등록은 기존 /api/push/sub
import { json, bad, now } from '../../_lib.js';
import { userOf, loginOn } from '../../_auth.js';
import { ensureBlog } from '../../_blog.js';
const TOPICS = ['all', 'diving', 'scuba', 'astrophoto', 'surf', 'drone', 'camping', 'hike', 'fishing', 'paraglide', 'skydive', 'aviation', 'nogo'];
export async function onRequestGet({ request, env }) {
  const u = await userOf(request, env);
  if (!u) return json({ login: false, enabled: loginOn(env), topics: [] });
  await ensureBlog(env);
  const { results } = await env.DB.prepare('SELECT topic FROM blog_subs WHERE uid=?').bind(u.id).all();
  return json({ login: true, enabled: true, topics: results.map(r => r.topic) });
}
export async function onRequestPost({ request, env }) {
  const u = await userOf(request, env); if (!u) return bad('로그인이 필요합니다', 401);
  await ensureBlog(env);
  const b = await request.json().catch(() => ({}));
  if (!TOPICS.includes(b.topic)) return bad('알림 주제가 올바르지 않습니다');
  if (b.on) await env.DB.prepare('INSERT INTO blog_subs (uid, topic, created) VALUES (?,?,?) ON CONFLICT(uid, topic) DO NOTHING').bind(u.id, b.topic, now()).run();
  else await env.DB.prepare('DELETE FROM blog_subs WHERE uid=? AND topic=?').bind(u.id, b.topic).run();
  const { results } = await env.DB.prepare('SELECT topic FROM blog_subs WHERE uid=?').bind(u.id).all();
  return json({ ok: true, topics: results.map(r => r.topic) });
}

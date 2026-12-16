// 블로그 새 글 알림 발송 작업용(12-16, GitHub Actions 만, x-cron 비밀 머리글). 코드: .github/alerts/blog.mjs
//  GET  → 공개 시각이 지났고 아직 안 알린 글 + 그 글을 받을 기기(주제 all 또는 글 종목)
//  POST {done:[{id, lang}], notes:[{uid, title, body, url}], gone:[endpoint]} → 알림 표시·알림함 글·사라진 기기 정리
import { json, bad, clean, now } from '../../_lib.js';
import { cronOk } from '../../_auth.js';
import { ensureAlertDb } from '../../_alertdb.js';
import { ensureBlog, parse, pathOf, sumOf } from '../../_blog.js';
const STALE = 3 * 864e5;   /* 사흘 넘게 지난 발행(예약 작업이 오래 멈췄던 때)은 알리지 않고 표시만 */
export async function onRequestGet({ request, env }) {
  if (!cronOk(request, env)) return bad('no', 403);
  await ensureBlog(env); await ensureAlertDb(env);
  const t = now(), posts = [], stale = [];
  for (const L of ['ko', 'en']) {
    const { results } = await env.DB.prepare(`SELECT id, slug, ${L}_live AS live, ${L}_pub AS pub, act FROM blog_posts WHERE ${L}_pub IS NOT NULL AND ${L}_pub <= ? AND ${L}_sent IS NULL`).bind(t).all();
    for (const r of results) {
      if (t - r.pub > STALE) { stale.push({ id: r.id, lang: L }); continue; }
      const d = parse(r.live); if (!d?.[L]) continue;
      posts.push({ id: r.id, lang: L, slug: r.slug, act: d.act || null, title: d[L].title, summary: sumOf(d[L]), url: pathOf(L, r.slug) });
    }
  }
  for (const s of stale) await env.DB.prepare(`UPDATE blog_posts SET ${s.lang}_sent=? WHERE id=?`).bind(t, s.id).run();
  if (!posts.length) return json({ posts: [], subs: [] });
  const { results: subs } = await env.DB.prepare('SELECT b.uid, b.topic, s.endpoint, s.p256dh, s.auth FROM blog_subs b JOIN push_subs s ON s.uid = b.uid').all().catch(() => ({ results: [] }));
  return json({ posts, subs });
}
export async function onRequestPost({ request, env }) {
  if (!cronOk(request, env)) return bad('no', 403);
  await ensureBlog(env); await ensureAlertDb(env);
  const b = await request.json().catch(() => ({})), t = now(), db = env.DB;
  for (const x of (b.done || []).slice(0, 500)) await db.prepare(`UPDATE blog_posts SET ${x.lang === 'en' ? 'en' : 'ko'}_sent=? WHERE id=?`).bind(t, +x.id).run();
  for (const n of (b.notes || []).slice(0, 5000)) await db.prepare('INSERT INTO notes (uid, created, kind, title, body, url) VALUES (?,?,?,?,?,?)').bind(+n.uid, t, 'blog', clean(n.title, 200), clean(n.body, 2000), clean(n.url, 500)).run();
  for (const ep of (b.gone || []).slice(0, 5000)) await db.prepare('DELETE FROM push_subs WHERE endpoint=?').bind(clean(ep, 1000)).run();
  return json({ ok: true });
}

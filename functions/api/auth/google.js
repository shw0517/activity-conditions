import { json, bad, now, clean } from '../../_lib.js';
import { loginOn, verifyGoogle, newSession } from '../../_auth.js';
// 구글 로그인: 화면이 받은 ID 토큰(credential)을 확인하고, 처음이면 계정을 만든 뒤 세션 쿠키를 준다
export async function onRequestPost({ request, env }) {
  if (!loginOn(env)) return bad('로그인을 준비하고 있습니다', 503);
  const b = await request.json().catch(() => ({}));
  const g = await verifyGoogle(env, clean(b.credential, 4096));
  if (!g) return bad('구글 로그인을 확인하지 못했습니다. 다시 시도해 주세요', 401);
  let u = await env.DB.prepare('SELECT id, nick FROM users WHERE gsub=?').bind(g.sub).first();
  let fresh = false;
  if (!u) {
    const r = await env.DB.prepare('INSERT INTO users (gsub, email, created, seen) VALUES (?,?,?,?)').bind(g.sub, g.email || null, now(), now()).run();
    u = { id: r.meta?.last_row_id, nick: null }; fresh = true;
  } else await env.DB.prepare('UPDATE users SET seen=?, email=? WHERE id=?').bind(now(), g.email || null, u.id).run();
  const cookie = await newSession(env, u.id);
  return new Response(JSON.stringify({ ok: true, fresh, nick: u.nick }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'set-cookie': cookie } });
}

import { json, bad, now, clean } from '../../_lib.js';
import { userOf } from '../../_auth.js';
// 웹 푸시 받을 기기 등록·해제(로그인한 사람만). 브라우저의 PushSubscription.toJSON() 을 그대로 받는다
export async function onRequestPost({ request, env }) {
  const u = await userOf(request, env); if (!u) return bad('로그인이 필요합니다', 401);
  const b = await request.json().catch(() => ({}));
  const ep = clean(b.endpoint, 1000), p = clean(b.keys?.p256dh, 200), a = clean(b.keys?.auth, 100);
  if (!/^https:\/\//.test(ep) || !p || !a) return bad('알림 기기 정보가 올바르지 않습니다');
  await env.DB.prepare('INSERT INTO push_subs (uid, endpoint, p256dh, auth, created) VALUES (?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET uid=excluded.uid, p256dh=excluded.p256dh, auth=excluded.auth').bind(u.id, ep, p, a, now()).run();
  return json({ ok: true });
}
export async function onRequestDelete({ request, env }) {
  const u = await userOf(request, env); if (!u) return bad('로그인이 필요합니다', 401);
  const ep = clean(new URL(request.url).searchParams.get('endpoint'), 1000);
  await env.DB.prepare('DELETE FROM push_subs WHERE uid=? AND endpoint=?').bind(u.id, ep).run();
  return json({ ok: true });
}

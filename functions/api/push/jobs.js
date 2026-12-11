import { json, bad, clean } from '../../_lib.js';
import { cronOk } from '../../_auth.js';
// 알림 발송 작업용(GitHub Actions 만, x-cron 비밀 머리글). 걸린 알림과 받을 기기를 넘기고, 보낸 결과를 받는다.
export async function onRequestGet({ request, env }) {
  if (!cronOk(request, env)) return bad('no', 403);
  const { results: alerts } = await env.DB.prepare('SELECT a.id, a.uid, a.place, a.act, a.lvl, a.skill, a.days, a.lang, a.last_sent FROM alerts a WHERE EXISTS (SELECT 1 FROM push_subs s WHERE s.uid=a.uid)').all();
  const { results: subs } = await env.DB.prepare('SELECT uid, endpoint, p256dh, auth FROM push_subs WHERE uid IN (SELECT DISTINCT uid FROM alerts)').all();
  return json({ alerts, subs });
}
// 보낸 알림은 그 날짜를 적어 같은 날 다시 보내지 않게, 사라진 기기(410·404)는 지운다
export async function onRequestPost({ request, env }) {
  if (!cronOk(request, env)) return bad('no', 403);
  const b = await request.json().catch(() => ({}));
  const db = env.DB, st = [];
  for (const s of (b.sent || []).slice(0, 5000)) st.push(db.prepare('UPDATE alerts SET last_sent=? WHERE id=?').bind(clean(s.date, 10), +s.id));
  for (const ep of (b.gone || []).slice(0, 5000)) st.push(db.prepare('DELETE FROM push_subs WHERE endpoint=?').bind(clean(ep, 1000)));
  if (st.length) await db.batch(st);
  return json({ ok: true, n: st.length });
}

import { json, bad, clean, now } from '../../_lib.js';
import { cronOk } from '../../_auth.js';
import { ensureAlertDb } from '../../_alertdb.js';
// 알림 발송 작업용(GitHub Actions 만, x-cron 비밀 머리글). 걸린 알림·사람별 받는 시간·기기를 넘기고, 보낸 결과를 받는다.
export async function onRequestGet({ request, env }) {
  if (!cronOk(request, env)) return bad('no', 403);
  await ensureAlertDb(env);
  const { results: alerts } = await env.DB.prepare('SELECT id, uid, place, act, lvl, lv, skill, days, mode, ahead, d_from, d_to, dates, after_end, state, lang FROM alerts WHERE COALESCE(paused,0)=0').all();
  const { results: prefs } = await env.DB.prepare('SELECT uid, hour, tz, brief, brief_dow, brief_hour, last_run, brief_last FROM alert_prefs').all();
  const { results: subs } = await env.DB.prepare('SELECT uid, endpoint, p256dh, auth FROM push_subs WHERE uid IN (SELECT DISTINCT uid FROM alerts)').all();
  return json({ alerts, prefs, subs });
}
// 결과: 알림마다 '이미 알린 날' 기록·여행 끝 처리, 사람마다 오늘 돌린 날짜, 받은 알림함 글, 사라진 기기(410·404)
export async function onRequestPost({ request, env }) {
  if (!cronOk(request, env)) return bad('no', 403);
  await ensureAlertDb(env);
  const b = await request.json().catch(() => ({}));
  const db = env.DB, st = [];
  for (const s of (b.upd || []).slice(0, 5000)) {
    if (s.stop) st.push(db.prepare('UPDATE alerts SET paused=1, state=NULL WHERE id=?').bind(+s.id));
    else if (s.keep) st.push(db.prepare('UPDATE alerts SET ahead=7, d_from=NULL, d_to=NULL, dates=NULL, state=NULL WHERE id=?').bind(+s.id));
    else st.push(db.prepare('UPDATE alerts SET state=?, last_sent=COALESCE(?, last_sent) WHERE id=?').bind(clean(JSON.stringify(s.state || {}), 4000), s.sent ? clean(s.sent, 10) : null, +s.id));
  }
  for (const r of (b.runs || []).slice(0, 5000)) {
    const col = r.brief ? 'brief_last' : 'last_run';
    st.push(db.prepare(`INSERT INTO alert_prefs (uid, ${col}) VALUES (?,?) ON CONFLICT(uid) DO UPDATE SET ${col}=excluded.${col}`).bind(+r.uid, clean(r.date, 10)));
  }
  const t = now();
  for (const n of (b.notes || []).slice(0, 5000)) st.push(db.prepare('INSERT INTO notes (uid, created, kind, title, body, url) VALUES (?,?,?,?,?,?)').bind(+n.uid, t, clean(n.kind, 10), clean(n.title, 200), clean(n.body, 2000), clean(n.url, 500)));
  for (const ep of (b.gone || []).slice(0, 5000)) st.push(db.prepare('DELETE FROM push_subs WHERE endpoint=?').bind(clean(ep, 1000)));
  if (Math.random() < 0.1) st.push(db.prepare('DELETE FROM notes WHERE created<?').bind(t - 30 * 864e5));
  for (let i = 0; i < st.length; i += 90) await db.batch(st.slice(i, i + 90));
  return json({ ok: true, n: st.length });
}

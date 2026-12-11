import { json, bad, now, clean } from '../_lib.js';
import { userOf } from '../_auth.js';
// 갈 만해지면 알림: 내 알림 목록 · 걸기 · 풀기. 로그인한 사람만. 베타 동안 한 사람 최대 ALERT_MAX(기본 20)곳
const ACTS = ['diving', 'scuba', 'astrophoto', 'drone', 'skydive', 'aviation', 'surf', 'paraglide', 'hike', 'fishing', 'camping'];
const SKILLS = ['novice', 'normal', 'expert'];
const max = env => +(env.ALERT_MAX || 20);

export async function onRequestGet({ request, env }) {
  const u = await userOf(request, env); if (!u) return bad('로그인이 필요합니다', 401);
  const { results } = await env.DB.prepare('SELECT id, place, act, lvl, skill, days, created, last_sent FROM alerts WHERE uid=? ORDER BY created DESC').bind(u.id).all();
  return json({ alerts: results, max: max(env) });
}

export async function onRequestPost({ request, env }) {
  const u = await userOf(request, env); if (!u) return bad('로그인이 필요합니다', 401);
  const b = await request.json().catch(() => ({}));
  const place = clean(b.place, 80), act = ACTS.includes(b.act) ? b.act : null;
  if (!place || place.startsWith('pt:') || !act) return bad('장소와 종목을 확인해 주세요');
  const lvl = [0, 1].includes(+b.lvl) ? +b.lvl : 1;
  const skill = SKILLS.includes(b.skill) ? b.skill : 'normal';
  const days = b.days === 'weekend' ? 'weekend' : 'all';
  const lang = clean(b.lang, 5) || 'ko';
  const have = await env.DB.prepare('SELECT COUNT(*) c FROM alerts WHERE uid=?').bind(u.id).first();
  const exists = await env.DB.prepare('SELECT id FROM alerts WHERE uid=? AND place=? AND act=?').bind(u.id, place, act).first();
  if (!exists && have.c >= max(env)) return bad(`알림은 ${max(env)}곳까지 걸 수 있습니다`, 409);
  await env.DB.prepare('INSERT INTO alerts (uid, place, act, lvl, skill, days, lang, created) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(uid, place, act) DO UPDATE SET lvl=excluded.lvl, skill=excluded.skill, days=excluded.days, lang=excluded.lang')
    .bind(u.id, place, act, lvl, skill, days, lang, now()).run();
  return json({ ok: true });
}

export async function onRequestDelete({ request, env }) {
  const u = await userOf(request, env); if (!u) return bad('로그인이 필요합니다', 401);
  const q = new URL(request.url).searchParams;
  const id = +q.get('id');
  if (id) await env.DB.prepare('DELETE FROM alerts WHERE id=? AND uid=?').bind(id, u.id).run();
  else await env.DB.prepare('DELETE FROM alerts WHERE uid=? AND place=? AND act=?').bind(u.id, clean(q.get('place'), 80), clean(q.get('act'), 20)).run();
  return json({ ok: true });
}

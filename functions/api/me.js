import { json, bad, clean } from '../_lib.js';
import { userOf, endSession, loginOn } from '../_auth.js';
import { ensureAlertDb } from '../_alertdb.js';
// 내 계정: 보기 · 설정 저장(내 장소·여권 국가·실력 기준 등) · 닉네임 · 계정 삭제
const prefsOf = s => { try { const o = JSON.parse(s || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };

export async function onRequestGet({ request, env }) {
  if (!loginOn(env)) return json({ login: false });
  const u = await userOf(request, env);
  if (!u) return json({ login: true, user: null });
  const n = await env.DB.prepare('SELECT COUNT(*) c FROM alerts WHERE uid=?').bind(u.id).first().catch(() => ({ c: 0 }));
  return json({ login: true, user: { nick: u.nick, email: u.email, prefs: prefsOf(u.prefs), alerts: n?.c || 0 } });
}

// 설정 저장: prefs 는 화면이 보내는 작은 JSON(최대 100KB, 여행 계획이 들어가서). nick 은 따로(겹치면 거절)
export async function onRequestPut({ request, env }) {
  const u = await userOf(request, env); if (!u) return bad('로그인이 필요합니다', 401);
  const b = await request.json().catch(() => ({}));
  if (b.prefs !== undefined) {
    const s = JSON.stringify(b.prefs || {});
    if (s.length > 100000) return bad('설정이 너무 큽니다');
    await env.DB.prepare('UPDATE users SET prefs=? WHERE id=?').bind(s, u.id).run();
  }
  if (b.nick !== undefined) {
    const nick = clean(b.nick, 20).replace(/\s+/g, ' ');
    if (nick.length < 2) return bad('닉네임은 두 글자 이상으로 정해 주세요');
    if (/gonogo|운영자|관리자|admin/i.test(nick)) return bad('쓸 수 없는 닉네임입니다');
    const taken = await env.DB.prepare('SELECT 1 FROM users WHERE nick=? AND id<>?').bind(nick, u.id).first()
      || await env.DB.prepare('SELECT 1 FROM nicks WHERE nick=?').bind(nick).first();
    if (taken) return bad('이미 쓰는 닉네임입니다');
    await env.DB.prepare('UPDATE users SET nick=? WHERE id=?').bind(nick, u.id).run();
  }
  return json({ ok: true });
}

// 계정 삭제: 계정·세션·알림·푸시 기기를 지우고, 쓴 글은 작성자 표시만 떼어 '손님' 글로 남긴다(글까지 지우려면 글마다 지우기)
export async function onRequestDelete({ request, env }) {
  const u = await userOf(request, env); if (!u) return bad('로그인이 필요합니다', 401);
  const db = env.DB;
  await ensureAlertDb(env).catch(() => {});
  await db.batch([
    db.prepare('DELETE FROM alerts WHERE uid=?').bind(u.id),
    db.prepare('DELETE FROM alert_prefs WHERE uid=?').bind(u.id),
    db.prepare('DELETE FROM notes WHERE uid=?').bind(u.id),
    db.prepare('DELETE FROM push_subs WHERE uid=?').bind(u.id),
    db.prepare('DELETE FROM sessions WHERE uid=?').bind(u.id),
    db.prepare('UPDATE posts SET uid=NULL, nick=NULL, verified=0 WHERE uid=?').bind(u.id),
    db.prepare('DELETE FROM users WHERE id=?').bind(u.id),
  ]);
  const cookie = await endSession(request, env);
  return new Response('{"ok":true}', { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'set-cookie': cookie } });
}

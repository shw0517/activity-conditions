import { json, bad, now, clean } from '../_lib.js';
import { userOf } from '../_auth.js';
import { ensureAlertDb, prefsOf } from '../_alertdb.js';
// 갈 만해지면 알림: 내 알림 목록 · 걸기(기준 포함) · 풀기 · 받는 시간/주말 브리핑. 로그인한 사람만. 베타 동안 한 사람 최대 ALERT_MAX(기본 20)곳
// 기준(12-13): lv 고른 단계들(0 적합·1 가능·2 주의·3 비권장, 여러 개) · ahead 앞으로 며칠(1~7, 판정이 있는 날까지) 또는 d_from~d_to 날짜 지정
// · dates 고른 날짜들(떨어진 날 가능, 12-13) · days 매일/주말만 · mode 바뀔 때만(run)/매일 아침(daily)/매일 그날 판정(all, 판정 단계와 상관없이) · after_end 날짜가 끝나면 멈춤(stop)/평소처럼 계속(keep)
const ACTS = ['diving', 'scuba', 'astrophoto', 'drone', 'skydive', 'aviation', 'surf', 'paraglide', 'hike', 'fishing', 'camping'];
const SKILLS = ['novice', 'normal', 'expert'];
const max = env => +(env.ALERT_MAX || 20);
const ymd = s => (/^\d{4}-\d{2}-\d{2}$/.test(s || '') ? s : null);
const COLS = 'id, place, act, lvl, lv, skill, days, mode, ahead, d_from, d_to, dates, after_end, paused, created, last_sent';

export async function onRequestGet({ request, env }) {
  const u = await userOf(request, env); if (!u) return bad('로그인이 필요합니다', 401);
  await ensureAlertDb(env);
  const { results } = await env.DB.prepare(`SELECT ${COLS} FROM alerts WHERE uid=? ORDER BY created DESC`).bind(u.id).all();
  const unread = await env.DB.prepare('SELECT COUNT(*) c FROM notes WHERE uid=? AND seen=0').bind(u.id).first();
  return json({ alerts: results, max: max(env), prefs: await prefsOf(env, u.id), unread: unread?.c || 0 });
}

export async function onRequestPost({ request, env }) {
  const u = await userOf(request, env); if (!u) return bad('로그인이 필요합니다', 401);
  await ensureAlertDb(env);
  const b = await request.json().catch(() => ({}));
  const place = clean(b.place, 80), act = ACTS.includes(b.act) || (/^w[0-9a-f]{8}$/.test(place) && /^[a-z]{2,20}$/.test(b.act || '')) ? b.act : null;   // 새 장소는 구경·스노클링 등 종목이 더 많음(12-23)
  if (!place || place.startsWith('pt:') || !act) return bad('장소와 종목을 확인해 주세요');
  let lv = [...new Set((Array.isArray(b.lv) ? b.lv : [0, 1]).map(Number).filter(x => [0, 1, 2, 3].includes(x)))].sort();
  if (!lv.length) return bad('알림 받을 단계를 하나 이상 골라 주세요');
  const skill = SKILLS.includes(b.skill) ? b.skill : 'normal';
  const days = b.days === 'weekend' ? 'weekend' : 'all';
  const mode = ['daily', 'all', 'chg'].includes(b.mode) ? b.mode : 'run';
  const dates = [...new Set((Array.isArray(b.dates) ? b.dates : []).map(ymd).filter(Boolean))].sort().slice(0, 60);
  let dFrom = dates[0] || ymd(b.d_from), dTo = dates[dates.length - 1] || ymd(b.d_to);
  if (dFrom && dTo && dTo < dFrom) [dFrom, dTo] = [dTo, dFrom];
  if (!dFrom || !dTo) dFrom = dTo = null;
  const ahead = dFrom ? null : Math.min(7, Math.max(1, +b.ahead || 7));
  const after = b.after_end === 'keep' ? 'keep' : 'stop';
  const lang = clean(b.lang, 5) || 'ko';
  const have = await env.DB.prepare('SELECT COUNT(*) c FROM alerts WHERE uid=?').bind(u.id).first();
  const exists = await env.DB.prepare('SELECT id FROM alerts WHERE uid=? AND place=? AND act=?').bind(u.id, place, act).first();
  if (!exists && have.c >= max(env)) return bad(`알림은 ${max(env)}곳까지 걸 수 있습니다`, 409);
  // 기준을 바꾸면 '이미 알린 날' 기록(state)을 비워 새 기준으로 처음부터 알린다
  await env.DB.prepare(`INSERT INTO alerts (uid, place, act, lvl, lv, skill, days, mode, ahead, d_from, d_to, dates, after_end, state, paused, lang, created) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,NULL,0,?,?)
    ON CONFLICT(uid, place, act) DO UPDATE SET lvl=excluded.lvl, lv=excluded.lv, skill=excluded.skill, days=excluded.days, mode=excluded.mode, ahead=excluded.ahead, d_from=excluded.d_from, d_to=excluded.d_to, dates=excluded.dates, after_end=excluded.after_end, state=NULL, paused=0, lang=excluded.lang`)
    .bind(u.id, place, act, Math.max(...lv), lv.join(','), skill, days, mode, ahead, dFrom, dTo, dates.length ? dates.join(',') : null, after, lang, now()).run();
  if (b.tz) await savePrefs(env, u.id, { tz: b.tz }, true);
  return json({ ok: true });
}

// 받는 시간·주말 브리핑(한 사람에 하나)
async function savePrefs(env, uid, p, onlyTz = false) {
  const cur = await prefsOf(env, uid);
  const tz = clean(p.tz, 60) || cur.tz;
  const n = (v, lo, hi, d) => (Number.isInteger(+v) && +v >= lo && +v <= hi ? +v : d);
  const nx = onlyTz ? cur : { hour: n(p.hour, 0, 23, cur.hour), brief: p.brief === undefined ? cur.brief : (p.brief ? 1 : 0), brief_dow: n(p.brief_dow, 0, 6, cur.brief_dow), brief_hour: n(p.brief_hour, 0, 23, cur.brief_hour) };
  await env.DB.prepare('INSERT INTO alert_prefs (uid, hour, tz, brief, brief_dow, brief_hour) VALUES (?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET hour=excluded.hour, tz=excluded.tz, brief=excluded.brief, brief_dow=excluded.brief_dow, brief_hour=excluded.brief_hour')
    .bind(uid, nx.hour, tz, nx.brief, nx.brief_dow, nx.brief_hour).run();
}
export async function onRequestPut({ request, env }) {
  const u = await userOf(request, env); if (!u) return bad('로그인이 필요합니다', 401);
  await ensureAlertDb(env);
  const b = await request.json().catch(() => ({}));
  await savePrefs(env, u.id, b);
  return json({ ok: true, prefs: await prefsOf(env, u.id) });
}

export async function onRequestDelete({ request, env }) {
  const u = await userOf(request, env); if (!u) return bad('로그인이 필요합니다', 401);
  const q = new URL(request.url).searchParams;
  const id = +q.get('id');
  if (id) await env.DB.prepare('DELETE FROM alerts WHERE id=? AND uid=?').bind(id, u.id).run();
  else await env.DB.prepare('DELETE FROM alerts WHERE uid=? AND place=? AND act=?').bind(u.id, clean(q.get('place'), 80), clean(q.get('act'), 20)).run();
  return json({ ok: true });
}

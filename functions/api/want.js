import { json, bad, now, clean, iphOf, sha } from '../_lib.js';
// 제한구역 '가고 싶어요': 장소마다 숫자 하나. 같은 기기(또는 접속 값)는 한 번만, 다시 누르면 취소
const who = async (request, env, dev) => sha(`${env.SALT || 'gonogo'}|want|${clean(dev, 64) || await iphOf(request, env)}`);
let ix = false;
export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ n: 0, mine: false });
  const q = new URL(request.url).searchParams, place = clean(q.get('place'), 80);
  if (q.get('mine') === '1') {   // 내 활동(12-11): 이 기기가 좋아요 누른 장소 목록
    try { if (!ix) { await env.DB.prepare('CREATE INDEX IF NOT EXISTS wants_who ON wants (who, created)').run(); ix = true; }   /* 12-26: 없으면 부를 때마다 표를 통째로 읽음 */
      const { results } = await env.DB.prepare('SELECT place, created FROM wants WHERE who=? ORDER BY created DESC LIMIT 500').bind(await who(request, env, q.get('dev'))).all(); return json({ likes: results }); }
    catch { return json({ likes: [] }); }
  }
  if (!place) return bad('place');
  try {
    const n = await env.DB.prepare('SELECT COUNT(*) c FROM wants WHERE place=?').bind(place).first();
    const mine = await env.DB.prepare('SELECT 1 FROM wants WHERE place=? AND who=?').bind(place, await who(request, env, q.get('dev'))).first();
    return json({ n: n?.c || 0, mine: !!mine });
  } catch { return json({ n: 0, mine: false }); }
}
export async function onRequestPost({ request, env }) {
  if (!env.DB) return bad('not ready', 503);
  const b = await request.json().catch(() => ({}));
  const place = clean(b.place, 80); if (!place) return bad('place');
  const w = await who(request, env, b.dev);
  const had = await env.DB.prepare('SELECT 1 FROM wants WHERE place=? AND who=?').bind(place, w).first();
  if (had) await env.DB.prepare('DELETE FROM wants WHERE place=? AND who=?').bind(place, w).run();
  else await env.DB.prepare('INSERT INTO wants (place, who, created) VALUES (?,?,?)').bind(place, w, now()).run();
  const n = await env.DB.prepare('SELECT COUNT(*) c FROM wants WHERE place=?').bind(place).first();
  return json({ n: n?.c || 0, mine: !had });
}

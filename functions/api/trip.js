import { json, bad, now, sha, iphOf, rateOk } from '../_lib.js';
// 여행 계획 짧은 주소(12-27 대표 '공유도 해줘야하고'): 주소에 통째로 담던 계획(z = 압축한 글)을 맡아 두고 번호만 줌. 로그인 없이. 번호는 소금과 섞은 값이라 짐작할 수 없고, 180일 뒤 지움
let ready = null; const KEEP = 180 * 864e5;
const table = env => (ready ||= env.DB.prepare('CREATE TABLE IF NOT EXISTS trip_links (id TEXT PRIMARY KEY, z TEXT NOT NULL, created INTEGER NOT NULL)').run().catch(e => { ready = null; throw e; }));
export async function onRequestPost({ request, env }) {
  if (!env.DB) return bad('not ready', 503); const b = await request.json().catch(() => ({})), z = String(b.z || '');
  if (!/^[A-Za-z0-9_-]{20,60000}$/.test(z)) return bad('여행 계획을 확인해 주십시오');
  if (!(await rateOk(env, await iphOf(request, env), 'trip', [[60e3, 12], [3600e3, 80]]))) return bad('조금 뒤에 다시 해 주십시오', 429);
  await table(env); const id = (await sha(`${env.SALT || 'gonogo'}|trip|${z}`)).slice(0, 14);
  await env.DB.prepare('INSERT INTO trip_links (id, z, created) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET created=excluded.created').bind(id, z, now()).run();
  if (Math.random() < .02) await env.DB.prepare('DELETE FROM trip_links WHERE created<?').bind(now() - KEEP).run();
  return json({ id });
}
export async function onRequestGet({ request, env }) {
  if (!env.DB) return bad('not ready', 503); const id = new URL(request.url).searchParams.get('id') || ''; if (!/^[0-9a-f]{14}$/.test(id)) return bad('주소를 확인해 주십시오');
  await table(env); const r = await env.DB.prepare('SELECT z FROM trip_links WHERE id=? AND created>?').bind(id, now() - KEEP).first(); return r ? json({ z: r.z }) : bad('없는 계획입니다', 404);
}

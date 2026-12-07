// 임시(한 번 읽고 지움): 통계 합계를 읽는다. 열쇠는 해시만 여기 있다.
import { json, bad } from '../_lib.js';
const H = 'b9cd30fdb2917601efcbdbaba9d84a1291f211caeb284bf1db376d2c037ef417';
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
export async function onRequestPost({ request, env }) {
  if ((await sha(request.headers.get('x-read') || '')) !== H) return bad('no', 403);
  const rows = (await env.DB.prepare('SELECT day, k, n FROM stats ORDER BY day, k').all()).results;
  const posts = (await env.DB.prepare('SELECT board, COUNT(*) AS n FROM posts GROUP BY board').all()).results;
  const tips = await env.DB.prepare('SELECT COUNT(*) AS n FROM tips').first();
  return json({ rows, posts, tips });
}

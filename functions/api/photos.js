import { json } from '../_lib.js';
import { ensurePhotos } from '../_photos.js';
// 승인된 이용자 사진 목록(공개). 화면이 장소 갤러리에 섞어 보여 준다. 5분 캐시.
export async function onRequestGet({ env }) {
  if (!env.DB) return json({ photos: [] });
  await ensurePhotos(env);
  const { results } = await env.DB.prepare("SELECT id, place, key, credit, caption, lead, created FROM photos WHERE status='ok' ORDER BY lead DESC, created DESC LIMIT 2000").all();
  return new Response(JSON.stringify({ photos: results }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300' } });
}

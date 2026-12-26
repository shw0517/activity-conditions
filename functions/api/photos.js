import { json } from '../_lib.js';
import { ensurePhotos } from '../_photos.js';
// 승인된 이용자 사진 목록(공개). 화면이 장소 갤러리에 섞어 보여 준다. 5분 캐시.
// 12-26: 화면마다 표를 다시 읽지 않게 Cloudflare 캐시에 5분 두고, 데이터베이스가 막혀도(하루 읽기 한도) 오류 대신 빈 목록
let ready = false;
export async function onRequestGet({ env, request, waitUntil }) {
  if (!env.DB) return json({ photos: [] });
  const C = typeof caches !== 'undefined' ? caches.default : null, key = new URL('/__cache/photos', request.url).href, hit = C && await C.match(key).catch(() => null); if (hit) return hit;
  let results; try {
  if (!ready) { await ensurePhotos(env); ready = true; }
  ({ results } = await env.DB.prepare("SELECT id, place, key, credit, caption, lead, created FROM photos WHERE status='ok' ORDER BY lead DESC, created DESC LIMIT 2000").all()); } catch { return json({ photos: [], off: true }); }
  const out = new Response(JSON.stringify({ photos: results }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300' } });
  if (C) waitUntil(C.put(key, out.clone()).catch(() => {}));
  return out;
}

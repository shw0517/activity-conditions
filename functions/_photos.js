// 이용자 사진(장소 갤러리용). 제보하기로 '사진 보내기'가 오면 여기 쌓이고, 운영자가 승인하면 그 장소 갤러리에 이름과 함께 뜬다.
// 표: photos(id, place, key, credit, caption, status 'pending'|'ok'|'no', lead 대표 여부, tip 제보 번호, created, iph)
export async function ensurePhotos(env) {
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS photos (id INTEGER PRIMARY KEY AUTOINCREMENT, place TEXT NOT NULL, key TEXT NOT NULL, credit TEXT, caption TEXT,
    status TEXT NOT NULL DEFAULT 'pending', lead INTEGER NOT NULL DEFAULT 0, tip INTEGER, created INTEGER, iph TEXT)`).run();
}

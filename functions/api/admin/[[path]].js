import { json, bad, isAdmin } from '../../_lib.js';
import { ensurePhotos } from '../../_photos.js';
// 운영자 전용(Cloudflare Access 로 /admin·/api/admin 을 잠그고, ADMIN_EMAIL 과 같은 메일만 통과)
//  GET  tips            제보 목록        POST tips/:id/done   제보 처리 표시
//  GET  posts           숨김 포함 글     POST posts/:id/hide|show|delete
//  GET  orig/:key       원본 사진(위치 정보 포함)
//  GET  photos?status=pending|ok|no   이용자 사진   POST photos/:id/ok|lead|no|back (승인·대표로 승인·거절·되돌리기, body {caption})
//  GET  stats?days=28    방문 통계(하루 합계) + 같이 만들기 숫자
//  GET  visits?from=YYYY-MM-DD&to=YYYY-MM-DD   방문 한 줄 기록(최근 것부터 300줄)
export async function onRequest({ request, env, params }) {
  // 임시: 잠금 설정 전까지 통계만 보는 열쇠(주소 # 뒤에 붙여 씀, 해시만 여기). 잠금 설정 후 지운다
  const VIEW = '82e0500e7ff94d827113edd4429f502474732dcf2b8e31cac1096b6234615929', view = request.headers.get('x-view') || '';
  const viewOk = view && ['stats', 'visits'].includes((params.path || [])[0]) && request.method === 'GET' && [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(view)))].map(b => b.toString(16).padStart(2, '0')).join('') === VIEW;
  if (!viewOk && !(await isAdmin(request, env))) return bad('forbidden', 403);
  if (!env.DB) return bad('not ready', 503);
  const [a, b, c] = params.path || [], m = request.method;
  if (m === 'GET' && a === 'tips') { const { results } = await env.DB.prepare('SELECT * FROM tips ORDER BY done, created DESC LIMIT 200').all(); return json({ tips: results }); }
  if (m === 'POST' && a === 'tips' && c === 'done') { await env.DB.prepare('UPDATE tips SET done=1 WHERE id=?').bind(+b).run(); return json({ ok: true }); }
  if (m === 'GET' && a === 'posts') { const { results } = await env.DB.prepare('SELECT id, board, nick, tag, body, place, img, created, hidden, reports FROM posts ORDER BY created DESC LIMIT 300').all(); return json({ posts: results }); }
  if (m === 'POST' && a === 'posts' && ['hide', 'show', 'delete'].includes(c)) {
    if (c === 'delete') await env.DB.prepare('DELETE FROM posts WHERE id=?').bind(+b).run();
    else await env.DB.prepare('UPDATE posts SET hidden=? WHERE id=?').bind(c === 'hide' ? 1 : 0, +b).run();
    return json({ ok: true });
  }
  if (m === 'POST' && a === 'notice') {   // 공지·업데이트 쓰기
    const { body, place } = await request.json().catch(() => ({}));
    if (!body?.trim()) return bad('내용');
    await env.DB.prepare('INSERT INTO posts (board, nick, tag, verified, body, lang, place, created) VALUES (?,?,?,?,?,?,?,?)').bind('notice', 'GONOGO', 'admin', 1, body.trim().slice(0, 8000), 'ko', place || null, Date.now()).run();
    return json({ ok: true });
  }
  if (m === 'GET' && a === 'visits') {
    const q = new URL(request.url).searchParams, ok = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '');
    const to = ok(q.get('to')) ? q.get('to') : '9999-12-31', from = ok(q.get('from')) ? q.get('from') : '0000-01-01';
    let rows = [];
    try { rows = (await env.DB.prepare('SELECT * FROM visits WHERE day >= ? AND day <= ? ORDER BY t0 DESC LIMIT 300').bind(from, to).all()).results; } catch { /* 아직 표 없음 */ }
    return json({ visits: rows });
  }
  if (m === 'GET' && a === 'stats') {   // 통계: 기간의 2배(지난 기간 비교용) 하루 합계 + 같이 만들기 숫자
    const q = new URL(request.url).searchParams, days = Math.min(4000, Math.max(1, +q.get('days') || 28));
    const from = /^\d{4}-\d{2}-\d{2}$/.test(q.get('from') || '') ? q.get('from') : new Date(Date.now() + 9 * 3600e3 - (days * 2 - 1) * 864e5).toISOString().slice(0, 10);
    let rows = [];
    try { rows = (await env.DB.prepare('SELECT day, k, n FROM stats WHERE day >= ? ORDER BY day').bind(from).all()).results; } catch { /* 아직 통계 표 없음 */ }
    const one = async q => (await env.DB.prepare(q).first()) || {};
    const boards = (await env.DB.prepare('SELECT board, COUNT(*) AS n FROM posts WHERE hidden = 0 GROUP BY board').all()).results;
    const cnt = {
      boards, tips: await one('SELECT COUNT(*) AS n, SUM(done = 0) AS open FROM tips'),
      hidden: await one('SELECT COUNT(*) AS n FROM posts WHERE hidden > 0'), reported: await one('SELECT COUNT(*) AS n FROM posts WHERE reports > 0'),
      recent: await one(`SELECT COUNT(*) AS n FROM posts WHERE created >= ${Date.now() - days * 864e5}`),
      tipsRecent: await one(`SELECT COUNT(*) AS n FROM tips WHERE created >= ${Date.now() - days * 864e5}`),
    };
    return json({ days, rows, cnt });
  }
  if (a === 'photos') {   // 이용자 사진 승인: ok = 갤러리에 추가, lead = 대표(첫 사진)로, no = 거절, back = 대기로 되돌림
    await ensurePhotos(env);
    if (m === 'GET') { const st = new URL(request.url).searchParams.get('status') || 'pending'; const { results } = await env.DB.prepare('SELECT * FROM photos WHERE status=? ORDER BY created DESC LIMIT 300').bind(st).all(); return json({ photos: results }); }
    if (m === 'POST' && ['ok', 'lead', 'no', 'back'].includes(c)) {
      const { caption } = await request.json().catch(() => ({}));
      const st = c === 'no' ? 'no' : c === 'back' ? 'pending' : 'ok';
      if (c === 'lead') { const row = await env.DB.prepare('SELECT place FROM photos WHERE id=?').bind(+b).first(); if (row) await env.DB.prepare('UPDATE photos SET lead=0 WHERE place=?').bind(row.place).run(); }
      await env.DB.prepare('UPDATE photos SET status=?, lead=?, caption=COALESCE(?, caption) WHERE id=?').bind(st, c === 'lead' ? 1 : 0, caption?.trim() ? caption.trim().slice(0, 80) : null, +b).run();
      return json({ ok: true });
    }
  }
  if (m === 'GET' && a === 'orig' && env.IMG) {
    const o = await env.IMG.get(`orig/${String(b).replace(/[^a-f0-9-]/gi, '')}`);
    if (!o) return bad('not found', 404);
    return new Response(o.body, { headers: { 'content-type': o.httpMetadata?.contentType || 'application/octet-stream', 'content-disposition': `inline; filename="${o.customMetadata?.name || b}"` } });
  }
  return bad('unknown', 404);
}

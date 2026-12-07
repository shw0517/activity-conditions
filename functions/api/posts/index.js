import { json, bad, now, iphOf, tagOf, pwHash, turnstileOk, rateOk, isAdmin, clean } from '../../_lib.js';
const BOARDS = ['notice', 'free', 'trip', 'feedback'];   // 공지·자유·다녀왔어요·오류피드백

// 글 목록: 숨김 아닌 것 최신 50개
export async function onRequestGet({ request, env }) {
  if (!env.DB) return bad('not ready', 503);
  const board = new URL(request.url).searchParams.get('board');
  if (!BOARDS.includes(board)) return bad('board');
  // 보는 사람 언어로 이미 번역해 둔 게 있으면 같이(tr)
  const lang = (new URL(request.url).searchParams.get('lang') || '').slice(0, 5);
  const { results } = await env.DB.prepare('SELECT p.id, p.nick, p.tag, p.verified, p.body, p.lang, p.place, p.img, p.created, p.pw IS NOT NULL AS hasPw, t.text AS tr FROM posts p LEFT JOIN tr t ON t.post = p.id AND t.lang = ? WHERE p.board=? AND p.hidden=0 ORDER BY p.created DESC LIMIT 50').bind(lang, board).all();
  return json({ posts: results.map(p => ({ ...p, verified: !!p.verified, hasPw: !!p.hasPw })) });
}

// 글쓰기: 본문만 필수. 공지는 운영자만
export async function onRequestPost({ request, env }) {
  if (!env.DB) return bad('not ready', 503);
  const b = await request.json().catch(() => ({}));
  const board = BOARDS.includes(b.board) ? b.board : 'free';
  const admin = isAdmin(request, env);
  if (board === 'notice' && !admin) return bad('공지는 운영자만 쓸 수 있어요', 403);
  const body = clean(b.body, 4000); if (!body) return bad('내용을 적어 주세요');
  const iph = await iphOf(request, env);
  if (!admin && !(await turnstileOk(env, b.token, request))) return bad('사람 확인에 실패했어요. 다시 시도해 주세요', 403);
  if (!admin && !(await rateOk(env, iph, 'post', [[30e3, 1], [3600e3, 10]]))) return bad('조금 뒤에 다시 올려 주세요', 429);
  let nick = clean(b.nick, 20) || null, verified = 0;
  const pw = clean(b.pw, 40);
  if (nick) {   // 비밀번호가 걸린 닉네임은 그 비밀번호로만
    const row = await env.DB.prepare('SELECT pw FROM nicks WHERE nick=?').bind(nick).first();
    if (row) { if (!pw || row.pw !== await pwHash(env, `nick:${nick}:${pw}`)) return bad('이 닉네임은 비밀번호가 걸려 있어요'); verified = 1; }
    else if (pw) { await env.DB.prepare('INSERT INTO nicks (nick, pw, created) VALUES (?,?,?)').bind(nick, await pwHash(env, `nick:${nick}:${pw}`), now()).run(); verified = 1; }
  }
  if (admin) { nick = 'GONOGO'; verified = 1; }
  const tag = admin ? 'admin' : await tagOf(env, clean(b.dev, 64), iph);
  // 처음 쓰는 사람이 링크를 여러 개 넣으면 운영자가 볼 때까지 숨김(hidden=2)
  const links = (body.match(/https?:\/\//g) || []).length;
  const first = !(await env.DB.prepare('SELECT 1 FROM posts WHERE iph=? LIMIT 1').bind(iph).first());
  const hidden = !admin && first && links > 2 ? 2 : 0;
  const img = Array.isArray(b.imgs) && b.imgs[0] ? clean(b.imgs[0], 80) : null;
  const r = await env.DB.prepare('INSERT INTO posts (board, nick, tag, verified, body, lang, place, img, created, hidden, pw, iph) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
    .bind(board, nick, tag, verified, body, clean(b.lang, 5) || 'ko', clean(b.place, 80) || null, img, now(), hidden, pw ? await pwHash(env, `post:${pw}`) : null, iph).run();
  return json({ ok: true, id: r.meta?.last_row_id, pending: hidden === 2 });
}

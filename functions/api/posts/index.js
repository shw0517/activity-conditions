import { json, bad, now, iphOf, tagOf, pwHash, turnstileOk, rateOk, isAdmin, clean } from '../../_lib.js';
import { userOf, loginOn } from '../../_auth.js';
const BOARDS = ['notice', 'free', 'trip', 'feedback'];   // 공지·자유·다녀왔어요(장소 후기)·오류피드백
const ACTS = ['diving', 'scuba', 'astrophoto', 'drone', 'skydive', 'aviation', 'surf', 'paraglide', 'hike', 'fishing', 'camping'];
const COLS = 'p.id, p.nick, p.tag, p.verified, p.body, p.lang, p.place, p.img, p.created, p.pw IS NOT NULL AS hasPw, t.text AS tr';

// 글 목록: 숨김 아닌 것 최신 50개.
// ?board=… (&act=종목) — 게시판(종목 탭) / ?places=a,b,c — 장소 후기(그 장소들에 붙은 글, 게시판 상관없이 공지 빼고)
// 종목 칸(act)이 아직 없는 DB(2단계 표 추가 전)에서도 예전처럼 동작한다
export async function onRequestGet({ request, env }) {
  if (!env.DB) return bad('not ready', 503);
  const q = new URL(request.url).searchParams;
  const board = q.get('board'), act = ACTS.includes(q.get('act')) || q.get('act') === 'etc' ? q.get('act') : null;   // etc = 잡담(종목 없는 글)
  const places = (q.get('places') || '').split(',').map(s => clean(s, 80)).filter(Boolean).slice(0, 60);
  const ids = (q.get('ids') || '').split(',').map(Number).filter(n => n > 0).slice(0, 200);
  const mineOnly = q.get('mine') === '1';
  if (!places.length && !ids.length && !mineOnly && !BOARDS.includes(board)) return bad('board');
  const lang = (q.get('lang') || '').slice(0, 5);
  let me = null; try { me = await userOf(request, env); } catch { /* 데이터베이스가 막힘: 아래에서 알림 */ }
  if (mineOnly && !me && !ids.length) return json({ posts: [], acts: null });
  const run = async v2 => {
    const cols = v2 ? `${COLS}, p.act, p.uid, p.board` : `${COLS}, p.board`;
    let where, args;
    if (mineOnly || ids.length) {   // 내 활동(12-11): 로그인한 사람은 계정 글, 아니면 이 기기에서 쓴 글 번호들(공지 빼고)
      const c = []; args = [];
      if (mineOnly && me && v2) { c.push('p.uid=?'); args.push(me.id); }
      if (ids.length) { c.push(`p.id IN (${ids.map(() => '?').join(',')})`); args.push(...ids); }
      if (!c.length) return { posts: [], acts: null };
      where = `(${c.join(' OR ')}) AND p.board<>'notice'`;
    }
    else if (places.length) { where = `p.place IN (${places.map(() => '?').join(',')}) AND p.board<>'notice'`; args = places; }
    else if (act === 'etc' && v2) { where = 'p.board=? AND p.act IS NULL'; args = [board]; }
    else if (act && v2) { where = 'p.board=? AND p.act=?'; args = [board, act]; }
    else { where = 'p.board=?'; args = [board]; }
    const { results } = await env.DB.prepare(`SELECT ${cols} FROM posts p LEFT JOIN tr t ON t.post = p.id AND t.lang = ? WHERE ${where} AND p.hidden=0 ORDER BY p.created DESC LIMIT 50`).bind(lang, ...args).all();
    let acts = null;
    if (v2 && !places.length && !ids.length && !mineOnly) { const r = await env.DB.prepare('SELECT act, COUNT(*) c FROM posts WHERE board=? AND hidden=0 GROUP BY act').bind(board).all(); acts = Object.fromEntries(r.results.map(x => [x.act || 'etc', x.c])); }
    return { posts: results.map(({ uid, ...p }) => ({ ...p, verified: !!p.verified, hasPw: !!p.hasPw, mine: !!(me && uid && uid === me.id) })), acts };
  };
  try { return json(await run(true)); }
  catch { try { return json(await run(false)); } catch { return json({ posts: [], acts: null, off: true }); } }   // off: 데이터베이스가 잠시 막힘(12-26 하루 읽기 한도) → 화면이 '지금 불러오지 못했습니다'로
}

// 글쓰기: 본문만 필수. 공지는 운영자만. 로그인했으면 계정 닉네임으로(비밀번호 없이 지우기 가능).
// 로그인 기능이 켜진 뒤에는 장소 후기(다녀왔어요)는 로그인한 사람만(가짜 후기 막기)
export async function onRequestPost({ request, env }) {
  if (!env.DB) return bad('not ready', 503);
  const b = await request.json().catch(() => ({}));
  const board = BOARDS.includes(b.board) ? b.board : 'free';
  const admin = await isAdmin(request, env);
  if (board === 'notice' && !admin) return bad('공지는 운영자만 쓸 수 있어요', 403);
  const me = await userOf(request, env);
  if (board === 'trip' && loginOn(env) && !me && !admin) return bad('후기는 로그인한 뒤에 쓸 수 있어요', 401);
  const body = clean(b.body, 4000); if (!body) return bad('내용을 적어 주세요');
  const iph = await iphOf(request, env);
  if (!admin && !me && !(await turnstileOk(env, b.token, request))) return bad('사람 확인에 실패했어요. 다시 시도해 주세요', 403);
  if (!admin && !(await rateOk(env, iph, 'post', [[30e3, 1], [3600e3, 10]]))) return bad('조금 뒤에 다시 올려 주세요', 429);
  let nick = clean(b.nick, 20) || null, verified = 0;
  const pw = me ? '' : clean(b.pw, 40);
  if (me) { nick = me.nick || null; verified = me.nick ? 1 : 0; }
  else if (nick) {   // 비밀번호가 걸린 닉네임은 그 비밀번호로만. 계정 닉네임은 계정 주인만
    if (await env.DB.prepare('SELECT 1 FROM users WHERE nick=?').bind(nick).first().catch(() => null)) return bad('로그인한 회원의 닉네임입니다');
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
  const act = ACTS.includes(b.act) ? b.act : null;
  const vals = [board, nick, tag, verified, body, clean(b.lang, 5) || 'ko', clean(b.place, 80) || null, img, now(), hidden, pw ? await pwHash(env, `post:${pw}`) : null, iph];
  let r;
  try { r = await env.DB.prepare('INSERT INTO posts (board, nick, tag, verified, body, lang, place, img, created, hidden, pw, iph, act, uid) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(...vals, act, me?.id || null).run(); }
  catch { r = await env.DB.prepare('INSERT INTO posts (board, nick, tag, verified, body, lang, place, img, created, hidden, pw, iph) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').bind(...vals).run(); }
  return json({ ok: true, id: r.meta?.last_row_id, pending: hidden === 2 });
}

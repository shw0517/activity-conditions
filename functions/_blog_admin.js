// 블로그 쓰기 API(12-16) — 관리자(/api/admin/blog/*)와 초안 열쇠(/api/blog/draft/*)가 같이 쓴다. 계약서: reports/GONOGO 블로그/블로그 API 계약 (2026-12-16).md
//  관리자: Cloudflare Access 경로 잠금 + isAdmin()(서명 확인). 초안 열쇠: Authorization: Bearer <BLOG_DRAFT_TOKEN>, 초안 만들기·고치기·사진만.
import { json, bad, now, sha, iphOf, rateOk } from './_lib.js';
import { ensureBlog, normDoc, checkDoc, parse, published, spots, placeOf, dictEn, SLUG_RX, LANGS } from './_blog.js';
import { renderPost } from './_blog_view.js';

const err = (msg, status, code, extra) => json({ error: msg, code, ...(extra || {}) }, status);
const REV_KEEP = 200;

export async function tokenOk(request, env) {
  const want = env.BLOG_DRAFT_TOKEN; if (!want || String(want).length < 16) return false;
  const m = (request.headers.get('authorization') || '').match(/^Bearer\s+(\S+)$/); if (!m) return false;
  const [a, b] = await Promise.all([sha(`blogtok|${m[1]}`), sha(`blogtok|${want}`)]);
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

const state = (r, L) => { const p = r[`${L}_pub`], t = now(); return p == null ? (r[`${L}_first`] ? 'unpublished' : 'draft') : p > t ? 'scheduled' : 'published'; };
const pageKey = (doc, L) => (doc && doc[L] ? JSON.stringify({ s: doc.slug, t: doc.type, a: doc.act, p: doc.places, c: doc.cover, st: doc.stats, x: doc[L] }) : null);
const langInfo = (r, doc) => Object.fromEntries(LANGS.map(L => [L, { state: state(r, L), pub: r[`${L}_pub`], first: r[`${L}_first`], changed: pageKey(doc, L) !== pageKey(parse(r[`${L}_live`]), L) }]));
const getRow = (env, id) => env.DB.prepare('SELECT * FROM blog_posts WHERE id=?').bind(id).first();
async function addRev(env, id, by, doc, note) {
  const r = await env.DB.prepare('SELECT COALESCE(MAX(rev),0)+1 AS n FROM blog_revisions WHERE post_id=?').bind(id).first();
  await env.DB.prepare('INSERT INTO blog_revisions (post_id, rev, created, by, note, doc) VALUES (?,?,?,?,?,?)').bind(id, r.n, now(), by, note || null, JSON.stringify(doc)).run();
  if (r.n > REV_KEEP) await env.DB.prepare('DELETE FROM blog_revisions WHERE post_id=? AND rev<=?').bind(id, r.n - REV_KEEP).run();
  return r.n;
}
const everPublished = r => !!(r.ko_first || r.en_first);
const kstDay = ms => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10);

export async function blogApi(role, { request, env, params }) {
  if (!env.DB) return err('DB 설정 전입니다.', 503, 'not_ready');
  await ensureBlog(env);
  const by = role === 'admin' ? 'admin' : 'token';
  const adminOnly = () => (role !== 'admin' ? err('초안 열쇠로는 할 수 없는 일입니다.', 403, 'admin_only') : null);
  const url = new URL(request.url), origin = url.origin;
  const [a, b, c, d, e] = [].concat(params.path || []), m = request.method;
  const body = async () => (m === 'GET' ? {} : request.json().catch(() => ({})));
  if (role === 'token' && m !== 'GET') {
    try { if (!(await rateOk(env, await iphOf(request, env), 'blogtok', [[60e3, 60], [3600e3, 600]]))) return err('너무 자주 부르고 있습니다.', 429, 'rate'); } catch { /* hits 표 없음 */ }
  }

  if (a === 'posts' && !b && m === 'GET') {
    const { results } = await env.DB.prepare('SELECT id, slug, doc, ko_live, en_live, ko_pub, en_pub, ko_first, en_first, updated, by, (SELECT r.by FROM blog_revisions r WHERE r.post_id=blog_posts.id ORDER BY r.rev LIMIT 1) AS made_by FROM blog_posts ORDER BY updated DESC LIMIT 500').all();
    return json({ posts: results.map(r => { const doc = parse(r.doc) || {}; return { id: r.id, slug: r.slug, type: doc.type, act: doc.act, places: doc.places || [], title_ko: doc.ko?.title || '', title_en: doc.en?.title || '', cover: doc.cover?.key || null, ...langInfo(r, doc), updated: r.updated, by: r.by, made_by: r.made_by || r.by }; }) });
  }
  if (a === 'posts' && !b && m === 'POST') {
    const doc = normDoc((await body()).doc);
    if (!SLUG_RX.test(doc.slug)) return err('주소(slug)는 소문자·숫자·하이픈 3~80자입니다.', 400, 'slug');
    if (await env.DB.prepare('SELECT 1 FROM blog_posts WHERE slug=?').bind(doc.slug).first()) return err('이미 있는 주소입니다.', 409, 'slug_taken');
    const t = now();
    const r = await env.DB.prepare('INSERT INTO blog_posts (slug, doc, type, act, places, created, updated, by) VALUES (?,?,?,?,?,?,?,?)').bind(doc.slug, JSON.stringify(doc), doc.type, doc.act, `,${doc.places.join(',')},`, t, t, by).run();
    const id = r.meta?.last_row_id;
    await addRev(env, id, by, doc, '처음 만듦');
    return json({ id, updated: t });
  }
  if (a === 'posts' && b) {
    const id = +b; if (!(id > 0)) return err('글 번호', 400, 'id');
    const row = await getRow(env, id); if (!row) return err('없는 글입니다.', 404, 'not_found');
    if (!c && m === 'GET') { const doc = parse(row.doc), first = await env.DB.prepare('SELECT by FROM blog_revisions WHERE post_id=? ORDER BY rev LIMIT 1').bind(id).first(); return json({ post: { id, doc, updated: row.updated, by: row.by, made_by: first?.by || row.by, ...langInfo(row, doc) } }); }
    if ((!c && m === 'PUT') || (c === 'autosave' && m === 'POST')) {
      const q = await body(), doc = normDoc(q.doc);
      if (!SLUG_RX.test(doc.slug)) return err('주소(slug)는 소문자·숫자·하이픈 3~80자입니다.', 400, 'slug');
      if (doc.slug !== row.slug) {
        if (everPublished(row)) return err('발행한 적 있는 글은 주소를 바꿀 수 없습니다.', 409, 'slug_locked');
        if (await env.DB.prepare('SELECT 1 FROM blog_posts WHERE slug=? AND id<>?').bind(doc.slug, id).first()) return err('이미 있는 주소입니다.', 409, 'slug_taken');
      }
      if (!q.force && +q.base !== row.updated) return err('다른 곳에서 먼저 저장했습니다.', 409, 'conflict', { current: { doc: parse(row.doc), updated: row.updated, by: row.by } });
      const t = Math.max(now(), row.updated + 1);
      await env.DB.prepare('UPDATE blog_posts SET slug=?, doc=?, updated=?, by=? WHERE id=?').bind(doc.slug, JSON.stringify(doc), t, by, id).run();
      if (c === 'autosave') return json({ ok: true, updated: t });
      return json({ ok: true, updated: t, rev: await addRev(env, id, by, doc, String(q.note || '').slice(0, 200) || null) });
    }
    if (c === 'revisions' && m === 'GET' && !d) {
      const { results } = await env.DB.prepare('SELECT rev, created, by, note, LENGTH(doc) AS size FROM blog_revisions WHERE post_id=? ORDER BY rev DESC LIMIT ?').bind(id, REV_KEEP).all();
      return json({ revisions: results });
    }
    if (c === 'revisions' && d && m === 'GET' && !e) {
      const r = await env.DB.prepare('SELECT rev, created, by, doc FROM blog_revisions WHERE post_id=? AND rev=?').bind(id, +d).first();
      return r ? json({ rev: r.rev, created: r.created, by: r.by, doc: parse(r.doc) }) : err('없는 판입니다.', 404, 'not_found');
    }
    if (c === 'revisions' && d && e === 'restore' && m === 'POST') {
      const no = adminOnly(); if (no) return no;
      const q = await body();
      if (!q.force && +q.base !== row.updated) return err('다른 곳에서 먼저 저장했습니다.', 409, 'conflict', { current: { doc: parse(row.doc), updated: row.updated, by: row.by } });
      const r = await env.DB.prepare('SELECT doc FROM blog_revisions WHERE post_id=? AND rev=?').bind(id, +d).first(); if (!r) return err('없는 판입니다.', 404, 'not_found');
      const doc = normDoc(parse(r.doc)); if (everPublished(row)) doc.slug = row.slug;
      const t = Math.max(now(), row.updated + 1);
      await env.DB.prepare('UPDATE blog_posts SET slug=?, doc=?, updated=?, by=? WHERE id=?').bind(doc.slug, JSON.stringify(doc), t, by, id).run();
      return json({ ok: true, updated: t, rev: await addRev(env, id, by, doc, `${+d}판으로 되돌림`) });
    }
    if (c === 'publish' && m === 'POST') {
      const no = adminOnly(); if (no) return no;
      const q = await body(), L = q.lang === 'en' ? 'en' : q.lang === 'ko' ? 'ko' : null; if (!L) return err('언어(lang)는 ko 또는 en 입니다.', 400, 'lang');
      const doc = normDoc(parse(row.doc));
      const chk = await checkDoc(env, origin, doc, L);
      if (chk.problems.length) return json({ error: '발행 검사에서 막혔습니다.', code: 'check', problems: chk.problems, warnings: chk.warnings }, 422);
      const t = now(), at = +q.at > t + 60e3 ? Math.round(+q.at) : t;
      const first = row[`${L}_first`] || at;
      const same = await env.DB.prepare(`SELECT ${L}_first AS f FROM blog_posts WHERE id<>? AND ${L}_pub IS NOT NULL`).bind(id).all();
      if (same.results.some(x => x.f && kstDay(x.f) === kstDay(at))) chk.warnings.push({ lang: L, msg: '같은 날 발행한 다른 글이 있습니다.' });
      await env.DB.prepare(`UPDATE blog_posts SET ${L}_live=?, ${L}_pub=?, ${L}_first=?, ${L}_mod=?, type=?, act=?, places=?, seed=0 WHERE id=?`).bind(JSON.stringify(doc), at, first, at, doc.type, doc.act, `,${doc.places.join(',')},`, id).run();
      return json({ ok: true, pub: at, scheduled: at > t, warnings: chk.warnings });
    }
    if (c === 'unpublish' && m === 'POST') {
      const no = adminOnly(); if (no) return no;
      const q = await body(), L = q.lang === 'en' ? 'en' : q.lang === 'ko' ? 'ko' : null; if (!L) return err('언어(lang)는 ko 또는 en 입니다.', 400, 'lang');
      await env.DB.prepare(`UPDATE blog_posts SET ${L}_pub=NULL WHERE id=?`).bind(id).run();
      return json({ ok: true });
    }
    if (!c && m === 'DELETE') {
      const no = adminOnly(); if (no) return no;
      if (row.ko_pub != null || row.en_pub != null) return err('발행 중인 글은 먼저 발행 취소해야 지울 수 있습니다.', 409, 'published');
      await env.DB.prepare('DELETE FROM blog_revisions WHERE post_id=?').bind(id).run();
      await env.DB.prepare('DELETE FROM blog_posts WHERE id=?').bind(id).run();
      return json({ ok: true });
    }
    return err('모르는 요청입니다.', 404, 'unknown');
  }
  if (a === 'check' && b && m === 'POST') {
    const row = await getRow(env, +b); if (!row) return err('없는 글입니다.', 404, 'not_found');
    const q = await body(), L = q.lang === 'en' ? 'en' : 'ko';
    return json(await checkDoc(env, origin, normDoc(parse(row.doc)), L));
  }
  if (a === 'preview' && b && m === 'GET') {
    const row = await getRow(env, +b); if (!row) return err('없는 글입니다.', 404, 'not_found');
    const L = url.searchParams.get('lang') === 'en' ? 'en' : 'ko', doc = normDoc(parse(row.doc));
    if (!doc[L]) return err('그 언어 판이 없습니다.', 404, 'no_lang');
    let sib = []; try { sib = await published(env, L); } catch { /* */ }
    const it = { slug: doc.slug, doc, first: row[`${L}_first`] || now(), mod: now(), other: false };
    const h = await renderPost({ env, lang: L, origin }, it, { preview: true, snap: url.searchParams.get('snap') === '1', siblings: sib.some(x => x.slug === doc.slug) ? sib.map(x => (x.slug === doc.slug ? it : x)) : [it, ...sib] });
    return new Response(h, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
  }
  if (a === 'upload' && m === 'POST') {
    if (!env.IMG) return err('사진 창고(R2) 설정 전입니다.', 503, 'not_ready');
    const fd = await request.formData().catch(() => null); if (!fd) return err('사진 폼이 아닙니다.', 400, 'form');
    const pub = fd.get('pub'), orig = fd.get('orig');
    if (!(pub instanceof File) || !/^image\/jpeg$/.test(pub.type) || pub.size > 3e6) return err('pub 는 3MB 이하 JPEG 이어야 합니다.', 400, 'pub');
    const key = crypto.randomUUID().replace(/-/g, '');
    await env.IMG.put(`blog/${key}.jpg`, pub.stream(), { httpMetadata: { contentType: 'image/jpeg' } });
    if (orig instanceof File && orig.size < 30e6) await env.IMG.put(`blog/orig/${key}`, orig.stream(), { httpMetadata: { contentType: orig.type || 'application/octet-stream' }, customMetadata: { name: (orig.name || '').slice(0, 200), by } });
    const w = +fd.get('w') || undefined, h = +fd.get('h') || undefined;
    return json({ key, url: `/blog/img/${key}.jpg`, w, h });
  }
  if (a === 'places' && m === 'GET') {
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase().slice(0, 60);
    const S = await spots(env, origin), D = await dictEn(env, origin), out = [];
    if (/^w[0-9a-f]{8}$/.test(q)) { const s = await placeOf(env, origin, q); return json({ places: s ? [{ id: q, name: s.name, en: '', region: '', acts: s.acts }] : [] }); }   // 새 장소는 번호로
    for (const s of S.values()) {
      const en = D[s.name] || '';
      const hay = [s.id, s.name, en, ...(s.aliases || [])].join(' ').toLowerCase();
      if (!q || hay.includes(q)) out.push({ id: s.id, name: s.name, en, region: [s.area, s.region].filter(Boolean).join(' · '), acts: s.acts || [] });
      if (out.length >= 30) break;
    }
    return json({ places: out });
  }
  if (a === 'snap' && m === 'POST') {
    const no = adminOnly(); if (no) return no;
    const q = await body(), place = String(q.place || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 80), act = String(q.act || '').replace(/[^a-z]/g, '').slice(0, 20);
    const V = ['ok', 'fair', 'warn', 'bad'];
    const days = (Array.isArray(q.days) ? q.days : []).slice(0, 7).map(x => ({ lab: String(x?.lab || '').slice(0, 20), labEn: String(x?.labEn || '').slice(0, 20), dlab: String(x?.dlab || '').slice(0, 20), dlabEn: String(x?.dlabEn || '').slice(0, 20), v: V.includes(x?.v) ? x.v : 'bad', hi: Number.isFinite(+x?.hi) ? Math.round(+x.hi) : null, lo: Number.isFinite(+x?.lo) ? Math.round(+x.lo) : null }));
    if (!place || !act || !days.length) return err('판정 값이 비었습니다.', 400, 'snap');
    const data = { days, why: String(q.why || '').slice(0, 300), whyEn: String(q.whyEn || '').slice(0, 300) };
    await env.DB.prepare('INSERT INTO blog_snaps (place, act, at, data) VALUES (?,?,?,?) ON CONFLICT(place, act) DO UPDATE SET at=excluded.at, data=excluded.data').bind(place, act, now(), JSON.stringify(data)).run();
    return json({ ok: true });
  }
  return err('모르는 요청입니다.', 404, 'unknown');
}

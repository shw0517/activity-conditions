// 블로그 서버 공용(12-16): 표 준비 · 글 문서 다듬기 · 발행 검사 · 장소 자료(spots·climate·safety) 읽기.
// 화면 그림은 _blog_view.js, 관리자·초안 열쇠 API 는 _blog_admin.js. 계약서: reports/GONOGO 블로그/블로그 API 계약 (2026-12-16).md
// 밑줄로 시작하는 파일이라 주소가 되지 않는다.
import { clean } from './_lib.js';
import SEED from './_blog_seed.js';
import { OLD } from '../js/oldmap.js';

export const LANGS = ['ko', 'en'];
export const TYPES = ['GO', 'NOGO', 'when', 'safety'];
export const BASE = { ko: 'https://gonogo.kr', en: 'https://getgonogo.com' };
export const pathOf = (lang, slug) => (lang === 'en' ? '/en/blog/' : '/blog/') + (slug ? `${slug}/` : '');
export const urlOf = (lang, slug) => BASE[lang] + pathOf(lang, slug);
export const SLUG_RX = /^[a-z0-9](?:[a-z0-9-]{1,78})[a-z0-9]$/;
export const KEY_RX = /^[a-f0-9]{32}$/;
/* 사진 키: R2 키(32자 16진수) 또는 사이트 정적 예시 사진 'static:<이름>' → /blog-assets/sample/<이름>.jpg */
export const IMGKEY_RX = /^(?:[a-f0-9]{32}|static:[a-z0-9-]{1,60})$/;

// ---------------- 표 ----------------
let ready = null;
export function ensureBlog(env) {
  if (!env.DB) return Promise.reject(Object.assign(new Error('DB 설정 전'), { status: 503 }));
  return (ready ||= (async () => {
    const db = env.DB;
    await db.prepare(`CREATE TABLE IF NOT EXISTS blog_posts (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE, doc TEXT NOT NULL,
      ko_live TEXT, en_live TEXT, ko_pub INTEGER, en_pub INTEGER, ko_first INTEGER, en_first INTEGER, ko_mod INTEGER, en_mod INTEGER, ko_sent INTEGER, en_sent INTEGER,
      type TEXT, act TEXT, places TEXT, created INTEGER NOT NULL, updated INTEGER NOT NULL, by TEXT)`).run();
    await db.prepare('CREATE INDEX IF NOT EXISTS blog_posts_ko ON blog_posts (ko_pub)').run();
    await db.prepare('CREATE INDEX IF NOT EXISTS blog_posts_en ON blog_posts (en_pub)').run();
    await db.prepare('CREATE TABLE IF NOT EXISTS blog_revisions (id INTEGER PRIMARY KEY AUTOINCREMENT, post_id INTEGER NOT NULL, rev INTEGER NOT NULL, created INTEGER NOT NULL, by TEXT, note TEXT, doc TEXT NOT NULL)').run();
    await db.prepare('CREATE INDEX IF NOT EXISTS blog_rev_post ON blog_revisions (post_id, rev)').run();
    await db.prepare('CREATE TABLE IF NOT EXISTS blog_snaps (place TEXT NOT NULL, act TEXT NOT NULL, at INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (place, act))').run();
    await db.prepare('CREATE TABLE IF NOT EXISTS blog_subs (uid INTEGER NOT NULL, topic TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (uid, topic))').run();
    await db.prepare('ALTER TABLE blog_posts ADD COLUMN seed INTEGER DEFAULT 0').run().catch(() => {});
    await db.prepare('CREATE TABLE IF NOT EXISTS blog_meta (k TEXT PRIMARY KEY, v TEXT)').run();
    await seedOnce(db);
  })().catch(e => { ready = null; throw e; }));
}

/* 예시 글(12-16 사용자 지시): 표가 비어 있고 아직 한 번도 안 넣었으면 _blog_seed.js 의 6편을 한 번만 넣는다.
   넣은 뒤(또는 이미 글이 있으면) blog_meta 'seeded' 표시 → 지워도 다시 안 생김. 예시 글은 seed=1(검색 제외·'시안 예시' 표시), 운영자가 다시 발행하면 0 */
async function seedOnce(db) {
  if (await db.prepare("SELECT 1 FROM blog_meta WHERE k='seeded'").first()) return;
  const n = await db.prepare('SELECT COUNT(*) AS n FROM blog_posts').first();
  if (!n?.n) {
    for (const it of SEED) {
      const d = normDoc(it.doc), t = it.ko_first, e = it.en_first || null, live = JSON.stringify(d);
      await db.prepare('INSERT OR IGNORE INTO blog_posts (slug, doc, ko_live, en_live, ko_pub, en_pub, ko_first, en_first, ko_mod, en_mod, ko_sent, en_sent, type, act, places, created, updated, by, seed) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)')
        .bind(d.slug, live, live, e ? live : null, t, e, t, e, t, e, t, e, d.type, d.act, `,${d.places.join(',')},`, t, t, 'seed').run();
    }
  }
  await db.prepare("INSERT OR IGNORE INTO blog_meta (k, v) VALUES ('seeded', ?)").bind(String(Date.now())).run();
}

// ---------------- 글 문서 다듬기(저장 전) ----------------
const str = (s, n) => clean(s, n);
const bool = v => (v ? true : undefined);
const COLORS = ['gray', 'ok', 'fair', 'warn', 'bad'];
const okLink = s => { const u = String(s || '').trim(); return /^\/(?!\/)/.test(u) || /^https:\/\/[^\s"'<>]+$/.test(u) ? u.slice(0, 500) : undefined; };
const runs = a => (Array.isArray(a) ? a : []).slice(0, 200).map(r => ({
  text: String(r?.text ?? '').replace(/\r/g, '').slice(0, 4000), bold: bool(r?.bold), italic: bool(r?.italic), underline: bool(r?.underline),
  color: COLORS.includes(r?.color) ? r.color : undefined, link: okLink(r?.link),
})).filter(r => r.text);
/* 12-16 편집기: 표 칸·짧은 답·숫자 칸도 글자 서식(runs). 표 칸은 글자 또는 runs, 판 글자는 *_runs 를 같이 둠(글자는 검색·요약·검사용) */
const cellOf = (x, n) => { if (Array.isArray(x)) { const r = runs(x).map(y => ({ ...y, text: y.text.slice(0, n) })); return r.length ? r : ''; } return str(x, n); };
const runsOpt = (a, n) => { const r = runs(a); return r.length ? r.map(y => ({ ...y, text: y.text.slice(0, n) })) : undefined; };
const placeId = s => str(s, 80).replace(/[^a-z0-9_-]/gi, '');
const actId = s => str(s, 20).replace(/[^a-z]/g, '');
function block(b) {
  const t = b?.type;
  switch (t) {
    case 'paragraph': return { type: t, runs: runs(b.runs) };
    case 'heading': return { type: t, level: b.level === 3 ? 3 : 2, text: str(b.text, 200), id: b.id ? str(b.id, 40).replace(/[^a-z0-9-]/gi, '') || undefined : undefined };
    case 'quote': return { type: t, runs: runs(b.runs), cite: str(b.cite, 200) || undefined };
    case 'list': return { type: t, style: b.style === 'number' ? 'number' : 'bullet', items: (Array.isArray(b.items) ? b.items : []).slice(0, 100).map(runs).filter(x => x.length) };
    case 'divider': return { type: t };
    case 'table': return { type: t, caption: str(b.caption, 200), header: (Array.isArray(b.header) ? b.header : []).slice(0, 12).map(x => cellOf(x, 200)),
      rows: (Array.isArray(b.rows) ? b.rows : []).slice(0, 100).map(r => (Array.isArray(r) ? r : []).slice(0, 12).map(x => cellOf(x, 500))),
      style: ['band', 'bars'].includes(b.style) ? b.style : 'plain', note: str(b.note, 500) || undefined };
    case 'image': return { type: t, size: ['wide', 'pair'].includes(b.size) ? b.size : 'body', caption: str(b.caption, 300) || undefined,
      images: (Array.isArray(b.images) ? b.images : []).slice(0, 2).map(m => ({ key: IMGKEY_RX.test(m?.key) ? m.key : '', alt: str(m?.alt, 300), credit: str(m?.credit, 200),
        focus: /^\d{1,3}% \d{1,3}%$/.test(m?.focus || '') ? m.focus : undefined, w: +m?.w > 0 ? Math.round(+m.w) : undefined, h: +m?.h > 0 ? Math.round(+m.h) : undefined })) };
    /* 12-17 그래프 섞기: style bars(A 막대, half=보름) · ribbon(C 달력 띠) · line(B 선). values 를 주면 그 숫자(원본에서 온 원인 자료: 구름·바람·수온 등), 없으면 장소 기후 자료 */
    case 'graph': return { type: t, place: placeId(b.place), act: actId(b.act), title: str(b.title, 200) || undefined, half: bool(b.half),
      style: ['ribbon', 'line'].includes(b.style) ? b.style : 'bars',
      values: Array.isArray(b.values) && [12, 24].includes(b.values.length) && b.values.every(v => v == null || Number.isFinite(+v)) ? b.values.map(v => (v == null ? null : Math.round(+v * 10) / 10)) : undefined,
      unit: str(b.unit, 8) || undefined, low: bool(b.low), alt: str(b.alt, 300) || undefined, note: str(b.note, 300) || undefined };
    case 'widget': return { type: t, place: placeId(b.place), act: actId(b.act) };
    case 'checklist': return { type: t, place: placeId(b.place), extra: (Array.isArray(b.extra) ? b.extra : []).slice(0, 10).map(x => ({ icon: str(x?.icon, 40).replace(/[^a-z0-9-]/g, ''), label: str(x?.label, 100), value: str(x?.value, 60), desc: str(x?.desc, 300) })).filter(x => x.label) };
    case 'places': return { type: t, ids: (Array.isArray(b.ids) ? b.ids : []).slice(0, 12).map(placeId).filter(Boolean) };
    case 'note': return { type: t, runs: runs(b.runs) };
    default: return null;
  }
}
function page(p) {
  if (!p || typeof p !== 'object') return null;
  return {
    title: str(p.title, 200), summary: str(p.summary, 400), lead: str(p.lead, 1500), lead_runs: runsOpt(p.lead_runs, 1500),
    facts: (Array.isArray(p.facts) ? p.facts : []).slice(0, 3).map(f => ({ label: str(f?.label, 40), value: str(f?.value, 20), sub: str(f?.sub, 40),
      label_runs: runsOpt(f?.label_runs, 40), value_runs: runsOpt(f?.value_runs, 20), sub_runs: runsOpt(f?.sub_runs, 40) })).filter(f => f.label || f.value),
    facts_off: p.facts_off ? true : undefined, lead_off: p.lead_off ? true : undefined,
    place_label: str(p.place_label, 100), note_line: p.note_line == null ? null : str(p.note_line, 300),
    blocks: (Array.isArray(p.blocks) ? p.blocks : []).slice(0, 400).map(block).filter(Boolean),
    sources: (Array.isArray(p.sources) ? p.sources : []).slice(0, 40).map(s => ({ name: str(s?.name, 300), url: okLink(s?.url) || str(s?.url, 300) })).filter(s => s.name),
  };
}
export function normDoc(d) {
  d = d && typeof d === 'object' ? d : {};
  const months = Array.isArray(d.stats?.months) && d.stats.months.length === 12 && d.stats.months.every(v => v == null || Number.isFinite(+v)) ? d.stats.months.map(v => (v == null ? null : Math.round(+v))) : null;
  const cov = d.cover && IMGKEY_RX.test(d.cover.key) ? { key: d.cover.key, credit: str(d.cover.credit, 200), focus: /^\d{1,3}% \d{1,3}%$/.test(d.cover.focus || '') ? d.cover.focus : undefined,
    alt: { ko: str(d.cover.alt?.ko, 300), en: str(d.cover.alt?.en, 300) }, w: +d.cover.w > 0 ? Math.round(+d.cover.w) : undefined, h: +d.cover.h > 0 ? Math.round(+d.cover.h) : undefined } : null;
  return {
    slug: str(d.slug, 80).toLowerCase(), type: TYPES.includes(d.type) ? d.type : 'GO', act: actId(d.act) || null,
    places: [...new Set((Array.isArray(d.places) ? d.places : []).slice(0, 20).map(placeId).filter(Boolean))],
    cover: cov, stats: { months, unit: d.stats?.unit === '곳' ? '곳' : '%', max: +d.stats?.max > 0 ? Math.round(+d.stats.max) : null },
    ko: page(d.ko) || page({}), en: page(d.en),
  };
}

// ---------------- 장소 자료(정적 파일, 작업자 메모리에 보관) ----------------
const mem = new Map();
async function asset(env, origin, path) {
  if (mem.has(path)) return mem.get(path);
  const p = (async () => {
    try { const r = await env.ASSETS.fetch(new Request(new URL(path, origin))); return r.ok ? await r.json() : null; } catch { return null; }
  })();
  mem.set(path, p);
  const v = await p; if (v == null) mem.delete(path);
  return v;
}
export async function spots(env, origin) {
  const k = '__spots';
  if (mem.has(k)) return mem.get(k);
  const list = (await asset(env, origin, '/data/spots.json')) || [];
  const m = new Map(list.filter(x => !x.hidden).map(x => [x.id, x]));
  if (list.length) mem.set(k, m);
  return m;
}
/* 12-26 새 장소(w로 시작하는 번호)도 글에서 바로 부름. 옛 이름은 새 번호로 이어서 글과 장소 화면이 같은 곳을 가리키게 함 */
const KIND = { stars: 'astrophoto', scuba: 'scuba', freedive: 'diving', snorkel: 'diving', surf: 'surf', hike: 'hike', camp: 'camping', paraglide: 'paraglide', skydive: 'skydive', fish: 'fishing', flight: 'aviation' };
export async function placeOf(env, origin, id) {
  const k = `__pl:${id}`; if (mem.has(k)) return mem.get(k);
  const old = (await spots(env, origin)).get(id), wid = /^w[0-9a-f]{8}$/.test(id) ? id : OLD[id]; let at = wid ? (await asset(env, origin, `/data/world/index/loc/${wid.slice(1, 3)}.json`))?.[wid] : null, w = wid;
  if (at?.[3]) { w = at[3]; at = (await asset(env, origin, `/data/world/index/loc/${w.slice(1, 3)}.json`))?.[w]; }
  const p = at ? ((await asset(env, origin, `/data/world/pt/${at[0]}/${at[1]}.json`)) || []).find(x => x.id === w) : null;
  const o = p ? { ...(old || {}), id, wid: w, cc: at[0], zid: at[1], full: p, name: old?.name || p.n.split(/ ?\(/)[0].trim(), lat: p.lat, lon: p.lon, acts: old?.acts || [KIND[p.a] || 'sightsee'], cover: old?.cover, ph: p.ph?.[0] } : old || null;
  if (o) mem.set(k, o); return o;
}
export const climate = (env, origin) => asset(env, origin, '/data/climate.json').then(x => x || {});
export const safetyOf = (env, origin, id) => asset(env, origin, `/data/safety/p/${encodeURIComponent(id)}.json`);
export const embassies = (env, origin) => asset(env, origin, '/data/embassy.json');
let enDict = null;
export async function dictEn(env, origin) { if (enDict) return enDict; const d = await asset(env, origin, '/data/i18n/en.json'); if (d?.x) { enDict = d.x; mem.delete('/data/i18n/en.json'); } return enDict || {}; }
export const monthsOf = bins => Array.from({ length: 12 }, (_, m) => { const v = [bins[m * 2], bins[m * 2 + 1]].filter(x => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; });
export async function climOf(env, origin, place, act) {
  const c = await climate(env, origin), e = c[place]; let own = null;
  if (/^w/.test(place) || OLD[place]) own = (await asset(env, origin, '/data/nh/ob.json'))?.[/^w/.test(place) ? place : OLD[place]];   // 장소 화면과 같은 5년 기록
  if (own && (!act || own[1] === act)) return { half: own[3], months: monthsOf(own[3]) };
  if (!e?.a && /^w/.test(place)) { const s = await placeOf(env, origin, place), z = s && (await asset(env, origin, `/data/clim/z/${s.cc}.json`))?.[s.zid], b = z?.a?.[act || s.acts[0]]?.b || z?.a?.sightsee?.b; return b ? { half: b, months: monthsOf(b) } : null; }
  if (!e?.a) return null;
  const bins = e.a[act] || (act ? null : Object.values(e.a)[0]); if (!bins) return null;
  return { half: bins, months: monthsOf(bins) };
}

// ---------------- 발행 검사 ----------------
const txt = r => (r || []).map(x => x.text).join('').trim();
export async function checkDoc(env, origin, doc, lang) {
  const problems = [], warnings = [], P = doc[lang];
  const add = (field, msg, block) => problems.push({ lang, field, msg, ...(block != null ? { block } : {}) });
  if (!SLUG_RX.test(doc.slug)) add('slug', '주소(slug)는 소문자·숫자·하이픈 3~80자입니다.');
  if (!P) { add('lang', lang === 'en' ? '영어 판이 없습니다.' : '한국어 판이 없습니다.'); return { problems, warnings }; }
  if (!P.title) add('title', '제목이 비었습니다.');
  /* 12-16 사용자: 짧은 답·요약은 필수 아님(짧은 답 상자를 통째로 뺄 수 있음). 요약이 비면 sumOf() 가 본문 첫 문단으로 */
  if (!sumOf(P)) warnings.push({ lang, msg: '요약도 본문 문단도 없어 검색 설명이 비었습니다.' });
  if (doc.cover) {
    if (!doc.cover.credit) add('cover.credit', '대표 사진 출처가 비었습니다.');
    if (!doc.cover.alt?.[lang]) add('cover.alt', '대표 사진 설명이 비었습니다.');
  }
  const S = new Map(await spots(env, origin)); for (const b of P.blocks || []) if (b.place && !S.has(b.place)) { const o = await placeOf(env, origin, b.place); if (o) S.set(b.place, o); }
  let notes = 0, figs = 0;
  P.blocks.forEach((b, i) => {
    if (b.type === 'note' && txt(b.runs)) notes++;
    if (HOLDN.test([b.runs, ...(b.items || [])].map(r => txt(r || [])).join(' '))) add('hold', '임시로 적어 둔 글이 남아 있습니다. 지우거나 바꿔 주십시오.', i);
    if (['graph', 'widget', 'checklist', 'table'].includes(b.type)) figs++;
    if (b.type === 'image') {
      if (b.size === 'pair' ? b.images.length !== 2 : b.images.length < 1) add('images', b.size === 'pair' ? '두 장 나란히는 사진 2장이 필요합니다.' : '사진이 없습니다.', i);
      b.images.forEach(m => { if (!m.key) add('key', '사진이 올라가지 않았습니다.', i); if (!m.alt) add('alt', '사진 설명이 비었습니다.', i); if (!m.credit) add('credit', '사진 출처가 비었습니다.', i); });
    }
    if (['graph', 'widget', 'checklist'].includes(b.type) && !(b.type === 'graph' && b.values) && S.size && !S.has(b.place)) add('place', `장소 id '${b.place}'를 찾을 수 없습니다.`, i);
    if (b.type === 'graph' && !b.act && !b.values) add('act', '그래프 종목이 비었습니다.', i);
    if (b.type === 'graph' && !b.alt) warnings.push({ lang, msg: `그래프 ${i + 1}번 블록에 설명(alt)이 없습니다. '월별 비율 그래프'처럼 무슨 그래프인지 적어 주세요.`, block: i });
    if (b.type === 'widget' && !b.act) add('act', '판정 카드 종목이 비었습니다.', i);
  });
  if (!notes) warnings.push({ lang, msg: '한마디 블록이 비어 있습니다. 없어도 발행할 수 있습니다.' });   // 12-26 대표: 한마디는 선택
  if (!figs) warnings.push({ lang, msg: '우리 그림(그래프·판정 카드·가기 전 확인·표)이 없습니다.' });
  const gk = P.blocks.filter(b => b.type === 'graph' && !b.values).map(b => `${b.place}:${b.act}:${b.style === 'bars' && b.half ? 'half' : 'month'}`);   /* 12-17: 같은 글에 같은 숫자 두 번 금지(단위가 다르면 됨) */
  if (new Set(gk).size < gk.length) warnings.push({ lang, msg: '같은 숫자를 그래프 두 개로 그렸습니다. 하나는 보름 단위(A 막대)나 원인 자료(B 선)로 바꾸세요.' });
  const tbls = P.blocks.filter(b => b.type === 'table').length;   /* 12-17 덜어내기: 표는 글 하나에 1개까지 */
  if (tbls > 1) warnings.push({ lang, msg: `표가 ${tbls}개입니다. 1개까지만 두고, 그래프·문장과 숫자가 겹치는 표는 문장으로 바꾸세요.` });
  if (!P.sources.length) warnings.push({ lang, msg: '출처가 없습니다.' });
  if (lang === 'en' && /[가-힣]/.test(JSON.stringify(P))) warnings.push({ lang, msg: '영어 판에 한국어 글자가 섞여 있습니다.' });
  return { problems, warnings };
}

// ---------------- 발행 글 읽기 ----------------
/* 목록 요약·검색 설명: 요약 칸 → (짧은 답을 뺀 게 아니면) 짧은 답 → 본문 첫 문단, 160자 */
export function sumOf(P) {
  if (!P) return '';
  const cut = s => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > 160 ? s.slice(0, 158).replace(/\s+\S*$/, '') + '…' : s; };
  if (P.summary) return P.summary;
  if (P.lead && !P.lead_off) return cut(P.lead);
  const b = (P.blocks || []).find(x => x.type === 'paragraph' && x.runs?.some(r => r.text.trim()));
  return b ? cut(b.runs.map(r => r.text).join('')) : '';
}
export const HOLDN = /발행 전에 운영자|운영자가 [^.]{0,20}채웁니다|한마디 자리|note goes here|to be (written|added) by the operator/i;   // 12-28 임시 글이 남은 채로는 발행하지 않음
export const parse = s => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
// 12-22 Fable 검수: 본문이 '본문 준비 중'인 예시 글은 손님 화면(목록·글·사이트맵)에서 뺌. 관리 화면엔 그대로
const stub = P => (P.blocks || []).some(b => b.type === 'paragraph' && (b.runs || []).map(r => r.text || '').join('').trim() === '본문 준비 중');
export async function published(env, lang, { limit = 200 } = {}) {
  await ensureBlog(env);
  const L = lang === 'en' ? 'en' : 'ko';
  const { results } = await env.DB.prepare(`SELECT id, slug, ${L}_live AS live, ${L}_pub AS pub, ${L}_first AS first, ${L}_mod AS mod, ko_pub, en_pub, seed FROM blog_posts WHERE ${L}_pub IS NOT NULL AND ${L}_pub <= ? ORDER BY ${L}_first DESC, id DESC LIMIT ?`).bind(Date.now(), limit).all();
  const t = Date.now();
  return results.map(r => ({ id: r.id, slug: r.slug, doc: parse(r.live), pub: r.pub, first: r.first || r.pub, mod: r.mod || r.pub, seed: !!r.seed,
    other: L === 'ko' ? (r.en_pub != null && r.en_pub <= t) : (r.ko_pub != null && r.ko_pub <= t) })).filter(r => r.doc?.[L] && !stub(r.doc[L]));
}
export const onlyLang = (doc, lang) => doc && doc[lang];

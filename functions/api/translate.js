import { json, bad } from '../_lib.js';
// 글 번역 보기(12-10): Cloudflare Workers AI(무료 한도 안, m2m100 번역 모델). 한 번 번역한 건 tr 표에 저장해 두고 다시 쓴다.
// 무료 한도(하루 1만 뉴런)를 넘지 않게 하루 새 번역 수를 막는다(tr_use 표). 넘으면 그날은 '내일 다시'.
// 화면에는 '기계 번역'으로 표시(together.js). Claude 키(ANTHROPIC_API_KEY)가 있으면 그쪽을 먼저 쓴다(품질이 더 좋음, 유료).
const NAMES = { ko: 'Korean', en: 'English', ja: 'Japanese', zh: 'Simplified Chinese', es: 'Spanish' };
const DAY_MAX = 200;   // 하루 새 번역 수(글 하나 = 1)
const kday = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);   // 한국 날짜

// 글이 실제로 쓰인 언어(글쓴이 화면 언어와 다를 수 있다)
function detect(t, fallback) {
  if (/[가-힣]/.test(t)) return 'ko';
  if (/[぀-ヿ]/.test(t)) return 'ja';
  if (/[一-鿿]/.test(t)) return 'zh';
  if (/[a-z]/i.test(t)) return fallback === 'es' || /[ñ¿¡]/i.test(t) ? 'es' : 'en';
  return NAMES[fallback] ? fallback : 'en';
}

// 줄 단위로 번역(긴 줄은 문장으로 나눠 400자 안쪽 묶음). 빈 줄·이미 그 언어인 줄은 그대로 둔다
async function viaWorkersAI(env, body, src, lang) {
  const out = [];
  for (const ln of body.split('\n')) {
    if (!ln.trim() || !/[\p{L}]/u.test(ln) || detect(ln, src) === lang) { out.push(ln); continue; }
    const parts = ln.match(/[^.!?。！？]+[.!?。！？]*\s*/g) || [ln];
    let buf = '', res = '';
    const flush = async () => {
      if (!buf.trim()) return;
      const r = await env.AI.run('@cf/meta/m2m100-1.2b', { text: buf.trim(), source_lang: detect(buf, src), target_lang: lang });
      res += (r?.translated_text || buf).trim() + ' '; buf = '';
    };
    for (const p of parts) { if ((buf + p).length > 400) await flush(); buf += p; }
    await flush();
    out.push(res.trim());
  }
  return out.join('\n').trim();
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) return bad('not ready', 503);
  const u = new URL(request.url), id = +u.searchParams.get('id'), lang = u.searchParams.get('lang');
  if (!id || !NAMES[lang]) return bad('params');
  const hit = await env.DB.prepare('SELECT text FROM tr WHERE post=? AND lang=?').bind(id, lang).first();
  if (hit) return json({ text: hit.text });
  const p = await env.DB.prepare('SELECT body, lang FROM posts WHERE id=? AND hidden=0').bind(id).first();
  if (!p) return bad('not found', 404);
  const src = detect(p.body, p.lang);
  if (src === lang) return json({ text: p.body, same: 1 });
  let text = '';
  if (env.ANTHROPIC_API_KEY) {
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: env.TR_MODEL || 'claude-haiku-5-5', max_tokens: 2000, system: `Translate the user's community post into natural ${NAMES[lang]}. Output only the translation.`, messages: [{ role: 'user', content: p.body }] }) }).catch(() => null);
    if (r?.ok) { const j = await r.json(); text = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('').trim(); }
  }
  if (!text) {
    if (!env.AI) return bad('번역 준비 중', 503);
    const day = kday();
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS tr_use (day TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)').run();
    const used = (await env.DB.prepare('SELECT n FROM tr_use WHERE day=?').bind(day).first())?.n || 0;
    if (used >= DAY_MAX) return bad('오늘 번역 한도를 다 썼습니다. 내일 다시 눌러 주세요', 429);
    try { text = await viaWorkersAI(env, p.body, src, lang); } catch { return bad('번역 실패', 502); }
    await env.DB.prepare('INSERT INTO tr_use (day, n) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET n = n + 1').bind(day).run();
  }
  if (!text) return bad('번역 실패', 502);
  await env.DB.prepare('INSERT OR REPLACE INTO tr (post, lang, text) VALUES (?,?,?)').bind(id, lang, text).run();
  return json({ text });
}

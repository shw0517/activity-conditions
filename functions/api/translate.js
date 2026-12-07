import { json, bad } from '../_lib.js';
// 글 번역 보기: 한 번 번역한 건 저장해 두고 다시 쓴다. Claude(Haiku)로 번역(ANTHROPIC_API_KEY 필요)
const NAMES = { ko: 'Korean', en: 'English', ja: 'Japanese', zh: 'Simplified Chinese', es: 'Spanish' };
export async function onRequestGet({ request, env }) {
  if (!env.DB) return bad('not ready', 503);
  const u = new URL(request.url), id = +u.searchParams.get('id'), lang = u.searchParams.get('lang');
  if (!id || !NAMES[lang]) return bad('params');
  const hit = await env.DB.prepare('SELECT text FROM tr WHERE post=? AND lang=?').bind(id, lang).first();
  if (hit) return json({ text: hit.text });
  const p = await env.DB.prepare('SELECT body FROM posts WHERE id=? AND hidden=0').bind(id).first();
  if (!p) return bad('not found', 404);
  if (!env.ANTHROPIC_API_KEY) return bad('번역 준비 중', 503);
  const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: env.TR_MODEL || 'claude-haiku-5-5', max_tokens: 2000, system: `Translate the user's community post into natural ${NAMES[lang]}. Output only the translation.`, messages: [{ role: 'user', content: p.body }] }) });
  if (!r.ok) return bad('번역 실패', 502);
  const j = await r.json(); const text = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('').trim();
  await env.DB.prepare('INSERT OR REPLACE INTO tr (post, lang, text) VALUES (?,?,?)').bind(id, lang, text).run();
  return json({ text });
}

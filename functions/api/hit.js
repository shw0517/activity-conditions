import { json, bad } from '../_lib.js';
// 방문 통계: 하루 합계 숫자만 센다. IP·쿠키·위치·기기 정보는 저장하지 않는다. 검색 로봇은 세지 않는다.
// 받는 값: { k: ['pv', 'uv', 'lang:en', 'ref:google.com', 'place:<id>', 'spv', 'sp:<id>', 'go:<id>'] }
const OK = /^(pv|uv|spv|lang:[a-z]{2}|ref:[a-z0-9.-]{1,60}|(place|sp|go):[a-z0-9._-]{1,80})$/;
const BOT = /bot|crawl|spider|slurp|bing|yandex|baidu|duckduck|facebookexternal|preview|headless|lighthouse|curl|wget|python|axios/i;
let ready = false;
export async function onRequestPost({ request, env }) {
  if (!env.DB) return bad('not ready', 503);
  if (BOT.test(request.headers.get('user-agent') || '')) return json({ ok: true, skip: 'bot' });
  const b = await request.json().catch(() => null);
  const keys = [...new Set((Array.isArray(b?.k) ? b.k : []).map(x => String(x).toLowerCase()).filter(x => OK.test(x)))].slice(0, 6);
  if (!keys.length) return bad('k');
  if (!ready) { await env.DB.prepare('CREATE TABLE IF NOT EXISTS stats (day TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, k))').run(); ready = true; }
  const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);   // 한국 날짜
  await env.DB.batch(keys.map(k => env.DB.prepare('INSERT INTO stats (day, k, n) VALUES (?, ?, 1) ON CONFLICT(day, k) DO UPDATE SET n = n + 1').bind(day, k)));
  return json({ ok: true });
}

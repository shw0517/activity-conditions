import { json, bad, now, iphOf, turnstileOk, rateOk, clean } from '../_lib.js';
import { ensurePhotos } from '../_photos.js';
// 제보하기: 공개되지 않고 운영자 제보함(/admin)에만 쌓인다. (선택) 메일 알림은 RESEND_API_KEY·TIP_TO 가 있으면 보낸다
export async function onRequestPost({ request, env }) {
  if (!env.DB) return bad('not ready', 503);
  const b = await request.json().catch(() => ({}));
  const body = clean(b.body, 6000); if (!body && !(b.imgs || []).length) return bad('내용이나 사진을 넣어 주세요');
  const iph = await iphOf(request, env);
  if (!(await turnstileOk(env, b.token, request))) return bad('사람 확인에 실패했어요. 다시 시도해 주세요', 403);
  if (!(await rateOk(env, iph, 'tip', [[60e3, 2], [3600e3, 10]]))) return bad('조금 뒤에 다시 보내 주세요', 429);
  const imgs = (Array.isArray(b.imgs) ? b.imgs : []).slice(0, 6).map(x => clean(x, 80));
  const place = clean(b.place, 80) || null, credit = clean(b.credit, 30) || null;
  const r = await env.DB.prepare('INSERT INTO tips (body, contact, imgs, place, lang, created, iph) VALUES (?,?,?,?,?,?,?)')
    .bind(body || (credit ? `[사진] ${credit}` : '[사진]'), clean(b.contact, 120) || null, JSON.stringify(imgs), place, clean(b.lang, 5) || 'ko', now(), iph).run();
  // 장소에 붙인 사진 + 게시 동의 → 장소 갤러리 승인 대기열에도 넣는다(운영자가 승인해야 공개)
  if (place && imgs.length && b.consent) {
    await ensurePhotos(env);
    for (const k of imgs) await env.DB.prepare('INSERT INTO photos (place, key, credit, caption, tip, created, iph) VALUES (?,?,?,?,?,?,?)')
      .bind(place, k, credit, clean(b.caption, 80) || null, r.meta?.last_row_id || null, now(), iph).run();
  }
  if (env.RESEND_API_KEY && env.TIP_TO) {
    const origin = new URL(request.url).origin;
    await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.TIP_FROM || 'GONOGO <onboarding@resend.dev>', to: [env.TIP_TO], subject: `[GONOGO 제보] ${body.slice(0, 40)}`,
        text: `${body}\n\n연락처: ${b.contact || '-'}\n장소: ${b.place || '-'}\n언어: ${b.lang || '-'}\n사진(원본): ${imgs.map(k => `${origin}/api/admin/orig/${k}`).join('\n') || '-'}\n\n제보함: ${origin}/admin/` }) }).catch(() => {});
  }
  return json({ ok: true });
}

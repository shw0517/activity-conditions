import { json, bad, iphOf, rateOk } from '../_lib.js';
// 사진 올리기: 화면이 보낸 두 장. pub(줄이고 위치 정보 없는 사본)은 공개, orig(원본·위치 포함)는 운영자만 본다
export async function onRequestPost({ request, env }) {
  if (!env.IMG || !env.DB) return bad('not ready', 503);
  const iph = await iphOf(request, env);
  if (!(await rateOk(env, iph, 'upload', [[3600e3, 20]]))) return bad('사진을 너무 많이 올렸어요. 조금 뒤에 다시', 429);
  const fd = await request.formData().catch(() => null); if (!fd) return bad('form');
  const orig = fd.get('orig'), pub = fd.get('pub');
  if (!(pub instanceof File) || !/^image\//.test(pub.type) || pub.size > 3e6) return bad('사진 파일이 아니거나 너무 커요');
  const key = crypto.randomUUID();
  await env.IMG.put(`pub/${key}.jpg`, pub.stream(), { httpMetadata: { contentType: 'image/jpeg' } });
  if (orig instanceof File && orig.size < 30e6) await env.IMG.put(`orig/${key}`, orig.stream(), { httpMetadata: { contentType: orig.type || 'application/octet-stream' }, customMetadata: { name: orig.name || '', iph } });
  return json({ key });
}

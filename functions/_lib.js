// 같이 만들기 서버 공용 도구(Cloudflare Pages Functions). 밑줄로 시작하는 파일은 주소가 되지 않는다.
// 필요한 설정(Cloudflare Pages 설정 화면에서): DB(D1) · IMG(R2) · TURNSTILE_SECRET · TURNSTILE_SITEKEY · SALT · ADMIN_EMAIL · (선택) ANTHROPIC_API_KEY
export const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
export const bad = (msg, status = 400) => json({ error: msg }, status);
export const now = () => Date.now();

export async function sha(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
// 접속 주소는 그대로 남기지 않는다: 소금(SALT)과 섞은 값만
export const iphOf = async (req, env) => sha(`${env.SALT || 'gonogo'}|ip|${req.headers.get('CF-Connecting-IP') || ''}`);
export const tagOf = async (env, dev, iph) => (await sha(`${env.SALT || 'gonogo'}|dev|${dev || iph}`)).slice(0, 4);
export const pwHash = async (env, pw) => sha(`${env.SALT || 'gonogo'}|pw|${pw}`);

export async function turnstileOk(env, token, req) {
  if (!env.TURNSTILE_SECRET) return true;   // 설정 전에는 건너뜀(도배 막기는 횟수 제한이 대신)
  if (!token) return false;
  const fd = new FormData(); fd.append('secret', env.TURNSTILE_SECRET); fd.append('response', token); fd.append('remoteip', req.headers.get('CF-Connecting-IP') || '');
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: fd }).then(x => x.json()).catch(() => ({}));
  return !!r.success;
}
// 도배 막기: 같은 사람(접속 주소 값)이 kind 를 짧은 시간에 너무 많이 하면 막는다. 30일 지난 기록은 지운다
export async function rateOk(env, iph, kind, rules) {
  const t = now();
  for (const [ms, max] of rules) {
    const { c } = await env.DB.prepare('SELECT COUNT(*) c FROM hits WHERE iph=? AND kind=? AND ts>?').bind(iph, kind, t - ms).first();
    if (c >= max) return false;
  }
  await env.DB.prepare('INSERT INTO hits (iph, kind, ts) VALUES (?,?,?)').bind(iph, kind, t).run();
  if (Math.random() < 0.02) await env.DB.prepare('DELETE FROM hits WHERE ts<?').bind(t - 30 * 864e5).run();
  return true;
}
export const isAdmin = (req, env) => !!env.ADMIN_EMAIL && (req.headers.get('cf-access-authenticated-user-email') || '').toLowerCase() === env.ADMIN_EMAIL.toLowerCase();
export const clean = (s, n) => String(s ?? '').replace(/\r/g, '').trim().slice(0, n);

// 로그인 공용 도구(12-11). 구글 로그인 → 우리 쪽 세션 쿠키(gs). 쿠키 값은 DB에 해시로만 둔다.
// 필요한 설정(Cloudflare Pages 환경 변수): GOOGLE_CLIENT_ID. 없으면 로그인 기능은 꺼진 채로 둔다(화면은 '준비 중').
import { sha, now } from './_lib.js';

const COOKIE = 'gs';
const DAYS = 180;
export const loginOn = env => !!(env.DB && env.GOOGLE_CLIENT_ID);

const cookieOf = req => {
  const c = req.headers.get('cookie') || '';
  const m = c.match(/(?:^|;\s*)gs=([a-f0-9]{64})/);
  return m ? m[1] : null;
};
const tokh = (env, t) => sha(`${env.SALT || 'gonogo'}|sess|${t}`);

// 지금 로그인한 사람(없으면 null). 표가 아직 없으면(설정 전) null
export async function userOf(request, env) {
  if (!env.DB) return null;
  const t = cookieOf(request); if (!t) return null;
  try {
    const row = await env.DB.prepare('SELECT u.id, u.nick, u.email, u.prefs FROM sessions s JOIN users u ON u.id = s.uid WHERE s.tokh=? AND s.exp>?').bind(await tokh(env, t), now()).first();
    return row || null;
  } catch { return null; }
}

export async function newSession(env, uid) {
  const b = crypto.getRandomValues(new Uint8Array(32));
  const t = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
  await env.DB.prepare('INSERT INTO sessions (tokh, uid, created, exp) VALUES (?,?,?,?)').bind(await tokh(env, t), uid, now(), now() + DAYS * 864e5).run();
  if (Math.random() < 0.05) await env.DB.prepare('DELETE FROM sessions WHERE exp<?').bind(now()).run();
  return `${COOKIE}=${t}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax`;
}
export async function endSession(request, env) {
  const t = cookieOf(request);
  if (t && env.DB) await env.DB.prepare('DELETE FROM sessions WHERE tokh=?').bind(await tokh(env, t)).run().catch(() => {});
  return `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
}

// 구글이 준 ID 토큰 확인(구글 공개 확인 주소 사용). 우리 앱용 토큰인지(aud), 만료·발급처·이메일 확인 여부까지 본다
export async function verifyGoogle(env, idToken) {
  if (!idToken || idToken.length > 4096) return null;
  const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`).catch(() => null);
  if (!r || !r.ok) return null;
  const j = await r.json().catch(() => null);
  if (!j || j.aud !== env.GOOGLE_CLIENT_ID) return null;
  if (!['accounts.google.com', 'https://accounts.google.com'].includes(j.iss)) return null;
  if (+j.exp * 1000 < now()) return null;
  if (String(j.email_verified) !== 'true') return null;
  return { sub: j.sub, email: j.email };
}

// 운영 작업(알림 발송)용 비밀 머리글
export const cronOk = (request, env) => !!env.CRON_SECRET && request.headers.get('x-cron') === env.CRON_SECRET;

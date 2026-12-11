import { endSession } from '../../_auth.js';
// 로그아웃: 이 기기의 세션만 끝낸다
export async function onRequestPost({ request, env }) {
  const cookie = await endSession(request, env);
  return new Response('{"ok":true}', { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'set-cookie': cookie } });
}

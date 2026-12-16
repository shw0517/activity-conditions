// 6차(12-16): www 주소를 맨 주소로 301(경로·쿼리 그대로, # 뒤는 브라우저가 그대로 붙인다).
// www.gonogo.kr → gonogo.kr, www.getgonogo.com → getgonogo.com. 그 밖의 요청은 손대지 않고 다음(정적 파일·/api 함수·관리자 잠금)으로 넘긴다.
const WWW = new Set(['www.gonogo.kr', 'www.getgonogo.com']);
export async function onRequest(ctx) {
  try {
    const u = new URL(ctx.request.url);
    if (WWW.has(u.hostname)) {
      u.hostname = u.hostname.slice(4);
      return new Response(null, { status: 301, headers: { Location: u.toString(), 'Cache-Control': 'public, max-age=86400' } });
    }
  } catch { /* 주소를 못 읽으면 그냥 다음으로 */ }
  return ctx.next();
}

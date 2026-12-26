// 옛 판이 장소마다 남긴 날씨(ac:data6:…)가 폰 저장 공간을 다 채워 긴 여행이 저장되지 않던 것 → 먼저 치움(12-27)
// 짧은 여행 주소 gonogo.kr/t/<번호> → 받은 계획 화면(12-27). 계획은 화면 코드가 주소 뒤쪽(#)에서 읽음
const H = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' };
export async function onRequestGet({ env, params }) {
  const id = String(params.id || ''), r = env.DB && /^[0-9a-f]{14}$/.test(id) ? await env.DB.prepare('SELECT z FROM trip_links WHERE id=? AND created>?').bind(id, Date.now() - 180 * 864e5).first().catch(() => null) : null, z = r && /^[A-Za-z0-9_-]+$/.test(r.z) ? r.z : '';
  const to = z ? `/#/trips/in/${z}` : '/#/trips/in/x';
  return new Response(`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><meta property="og:title" content="여행 계획 · GONOGO"><meta property="og:description" content="받은 여행 계획을 그날 날씨 판정과 함께 봅니다"><meta property="og:image" content="https://gonogo.kr/img/brand/icon-512.png"><title>여행 계획 · GONOGO</title><body style="background:#111"><script>try{Object.keys(localStorage).forEach(function(k){if(/^ac:data\\d*:/.test(k))localStorage.removeItem(k)})}catch(e){}location.replace(${JSON.stringify(to)})</script>`, { status: z ? 200 : 404, headers: H });
}

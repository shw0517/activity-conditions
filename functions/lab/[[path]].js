// 시험·카드 제작용 페이지는 실제 사이트에서 열지 않는다(Open-Meteo 무료 API를 부르는 내부 도구라서, 12-09). 로컬(serve.py)에서는 그대로 열린다.
export const onRequest = () => new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'x-robots-tag': 'noindex' } });

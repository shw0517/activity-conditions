// 장소 화면(/w/<id>)의 언어 짝 — 어느 언어에 검색용 화면이 있는지, 이름을 어떻게 다듬는지 한곳(12-26).
// 한국어 화면(w/[[path]].js)·외국어 화면(_wlang.js)·만드는 도구(tools/lang_w.mjs)가 같이 씀. 그래서 hreflang·색인 여부·사이트맵이 늘 같은 답을 냄.
// 자료 /data/world/index/lang.json = { open: [연 언어], no: { ko|en|ja|zh|es: '색인하지 않는 장소 id …' } } — 도구가 만듦. 없으면 짝 표시도 색인도 하지 않음
export const LG = ['ko', 'en', 'ja', 'zh', 'es'];
export const HL = { ko: 'ko', en: 'en', ja: 'ja', zh: 'zh-Hans', es: 'es' };   // tools/build_static.py 의 HL 과 같아야 함
export const urlOf = (l, id) => (l === 'ko' ? `https://gonogo.kr/w/${id}` : `https://getgonogo.com/${l}/w/${id}`);

let _m = null;
export async function langIdx(get) {   // get = 주소 → 자료(getJSON). 배포마다 새로 시작하므로 메모리에 둬도 옛것이 남지 않음
  if (_m) return _m;
  const j = await get('/data/world/index/lang.json');
  if (!j) return { has: () => false };
  const no = Object.fromEntries(LG.map(l => [l, new Set((j.no?.[l] || '').split(' '))])), open = new Set(['ko', ...(j.open || [])]);
  return (_m = { has: (l, id) => open.has(l) && !no[l].has(id) });
}
// <link rel="alternate" hreflang> 묶음: 색인하는 언어끼리만. 혼자면 넣지 않음. x-default 는 영어(없으면 한국어)
export function altLinks(ix, id) {
  const L = LG.filter(l => ix.has(l, id)); if (L.length < 2) return '';
  const d = L.includes('en') ? 'en' : L[0];
  return L.map(l => [HL[l], l]).concat([['x-default', d]]).map(([h, l]) => `<link rel="alternate" hreflang="${h}" href="${urlOf(l, id)}">`).join('');
}

export const HAN = /[ㄱ-ㅎㅏ-ㅣ가-힣]/;
export const cut = s => { let o; s = String(s || ''); while (o !== s) { o = s; s = s.replace(/\s*[(（][^()（）]*[)）]/g, ''); } return s.trim(); };
// 현지 글자 이름: 일본 장소의 일본어 화면, 중화권 장소의 중국어 화면은 자료에 든 원래 이름을 씀('Ohori Park' → '大濠公園')
const HOME = { ja: ['JP'], zh: ['CN', 'TW', 'HK', 'MO'] };
export const isHome = (l, cc) => !!HOME[l]?.includes(cc);
export const CJK = /[\u3040-\u30ff\u3400-\u9fff]/;
export function native(n, l, cc) {
  if (!isHome(l, cc)) return '';
  const m = (String(n).match(/[\u3005\u3040-\u30ff\u3400-\u9fff](?:[\u3005-\u3007\u3040-\u30ff\u3400-\u9fffー・·（）0-9 ]*[\u3005\u3040-\u30ff\u3400-\u9fff）])?/g) || []).filter(x => x.length > 1).sort((a, b) => b.length - a.length)[0] || '';
  return (m.match(/（/g) || []).length === (m.match(/）/g) || []).length ? m : m.replace(/[（）].*$/, '');
}
const up = s => s.replace(/^\p{Ll}/u, c => c.toUpperCase());
// 이름 다듬기: 영어·스페인어는 붙은 가운뎃점을 띄움(카탈루냐어 l·l 은 그대로), 앞뒤 기호 정리
export const tidyName = (s, l) => { s = String(s || '').replace(/\s+/g, ' ').replace(/^[\s·,\-/]+|[\s·,\-/]+$/g, ''); return l === 'en' || l === 'es' ? up(s.replace(/(?<=[^\s])\s*·\s*(?=[^\s])/g, (m, i) => (/l/i.test(s[i - 1]) && /l/i.test(s[i + m.length]) && m === '·' ? m : ' · '))) : s; };
// 한 줄 소개 다듬기: 첫 글자 크게, 끝에 마침표
export const tidyLine = (s, l) => { s = String(s || '').replace(/\s+/g, ' ').trim(); if (!s) return ''; if (l === 'en' || l === 'es') s = up(s); return /[.!?。！？…]$/.test(s) ? s : s + (l === 'ja' || l === 'zh' ? '。' : '.'); };
// 장소 이름·소개: S = 보충 사전(data/i18n/w_<언어>.json), X = 나라 사전(data/i18n/names/<언어>/<나라>.json 의 x). 한국어가 남으면 빈 글
const clean = s => (s && !HAN.test(s) ? s : '');
export const nameOf = (p, l, cc, S, X) => tidyName(clean(S.o?.[p.id]?.[0]) || native(p.n, l, cc) || clean(X[p.n]) || clean(X[cut(p.n)]) || clean(cut(p.n)), l);
export const lineOf = (p, l, S, X) => tidyLine(clean(S.o?.[p.id]?.[1]) || clean(X[p.l]) || clean(p.l), l);

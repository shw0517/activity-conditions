// 장소 찾기 비교 열쇠(12-13): 띄어쓰기·기호·악센트·대소문자, 그리고 한글에서 자주 헷갈리는 표기(ㅐ/ㅔ, ㅙ/ㅚ/ㅞ, ㄹㄹ/ㄹ)를 같게 본다.
// "빅벤드"(등록: 빅 벤드) · "빅밴"(ㅐ/ㅔ) · "우룰루"(등록: 울루루·울룰루)가 안 걸리던 것
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', JONG = ['', 'ㄱ', 'ㄲ', 'ㄱㅅ', 'ㄴ', 'ㄴㅈ', 'ㄴㅎ', 'ㄷ', 'ㄹ', 'ㄹㄱ', 'ㄹㅁ', 'ㄹㅂ', 'ㄹㅅ', 'ㄹㅌ', 'ㄹㅍ', 'ㄹㅎ', 'ㅁ', 'ㅂ', 'ㅂㅅ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const jamo = s => s.replace(/[가-힣]/g, ch => { const c = ch.charCodeAt(0) - 0xAC00; return CHO[Math.floor(c / 588)] + JUNG[Math.floor((c % 588) / 28)] + JONG[c % 28]; });
export function skey(s) {
  return jamo(String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').normalize('NFC'))
    .replace(/[\s·・.,'’"()\-_/&]+/g, '')
    .replace(/ㅐ/g, 'ㅔ').replace(/ㅒ/g, 'ㅖ').replace(/[ㅙㅚ]/g, 'ㅞ')
    .replace(/ㄹㄹ/g, 'ㄹ');
}
const cache = new WeakMap();
/* 12-17(피드백: 영어판에서 'Hallasan' 검색 시 등록 장소가 안 나옴): 한국어가 아니면 그 언어로 번역된 이름·지역도 함께 찾는다.
   번역 사전은 늦게 올라올 수 있어, 번역 함수(window.__tr)가 바뀌면 다시 만든다 */
const hayKey = p => { const tr = window.__lang && window.__lang !== 'ko' ? window.__tr : null; let c = cache.get(p);
  if (!c || c.tr !== tr) { const base = [p.name, p.area, p.region, ...(p.aliases || [])].filter(Boolean);
    c = { tr, k: skey([...base, ...(tr ? base.map(x => { try { return tr(x); } catch { return ''; } }) : [])].filter(Boolean).join('|')) }; cache.set(p, c); }
  return c.k; };
// 이 장소가 검색어에 걸리나
export const placeMatch = (p, q) => { const k = skey(q); return !!k && hayKey(p).includes(k); };
export const regionMatch = (p, q) => { const k = skey(q); return !!k && skey(p.region || '').includes(k); };

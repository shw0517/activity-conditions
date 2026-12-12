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
const hayKey = p => { let k = cache.get(p); if (k == null) { k = skey([p.name, p.area, p.region, ...(p.aliases || [])].filter(Boolean).join('|')); cache.set(p, k); } return k; };
// 이 장소가 검색어에 걸리나
export const placeMatch = (p, q) => { const k = skey(q); return !!k && hayKey(p).includes(k); };
export const regionMatch = (p, q) => { const k = skey(q); return !!k && skey(p.region || '').includes(k); };

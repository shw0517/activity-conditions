// 소개 글 말투 맞추기(12-24): 조사 자료의 '본다·세워졌다·명소다'를 화면에 낼 때만 합니다체로. 자료는 그대로 두어 번역 열쇠가 안 바뀜. 앱(map.js)과 /w/ 서버 페이지가 같이 씀
const ADJ = /(아니|[^빙지]하|^하|^크|다르|빠르|푸르|가파르|느리|비싸|^싸|흐리|거세|드세|^세|^주|^짜|^차|이|드물|나누|이루|보여주|끝나|되|지나|만나|떠나|나오|들어오|올라가|내려가|이어지|펼쳐지|알려지|떨어지|달라지|느껴지|바뀌|걸리|열리|불리|즐기)$/;   // 받침 없는 말 뒤의 '다' 가운데 이름씨가 아닌 것(나머지는 이름씨 + 다 → 입니다)
export function polite(t) {
  return String(t || '').replace(/([A-Za-z0-9²³%°℃)])다(?=[.!)]|\s*$)/g, '$1입니다').replace(/([가-힣]+)다(?=[.!)]|\s*$)/g, (m, w) => {
    const c = w.charCodeAt(w.length - 1) - 0xac00, f = c % 28, h = w.slice(0, -1), bup = x => String.fromCharCode(0xac00 + x - (x % 28) + 17);
    if (/(바|캐나|차도)$/.test(w)) return m;   // 바다·캐나다
    if (/니$/.test(w) && (w.length < 2 || (w.charCodeAt(w.length - 2) - 0xac00) % 28 === 17)) return m;   // 이미 합니다
    if (/는$/.test(w) && h && (h.charCodeAt(h.length - 1) - 0xac00) % 28) return h + '습니다';   // 먹는다 → 먹습니다
    if (f === 4) return h + bup(c) + '니다';   // 본다 → 봅니다
    if (f === 8) return h + bup(c) + '니다';
    if (f) return w + '습니다';   // 있다·세워졌다·높다
    return ADJ.test(w) ? h + bup(c) + '니다' : w + '입니다';   // 크다 → 큽니다, 명소다 → 명소입니다
  });
}

/* 한국어 화면에 보이는 장소 이름(12-25 점검 14번): 원래 글자(한자·가나·키릴·아랍·태국 글자 등)와 영어 꼬리를 떼고 한국어 이름만.
   '세라사 色拉寺 Sera Monastery' → '세라사'. 한국어 이름이 없으면 로마자 이름('Видовиште (Vidovište)' → 'Vidovište'). */
const F = '\\u0370-\\u03FF\\u0400-\\u052F\\u0530-\\u058F\\u0590-\\u06FF\\u0900-\\u0EFF\\u1000-\\u109F\\u10A0-\\u10FF\\u1780-\\u17FF\\u3040-\\u30FF\\u3400-\\u9FFF';
const TAIL = new RegExp(`[\\s·,/]+[^\\s가-힣]*[${F}][^가-힣]*$`), HAS = new RegExp(`[${F}]`), LAT = /[A-Za-z\u00C0-\u024F\u1E00-\u1EFF][A-Za-z\u00C0-\u024F\u1E00-\u1EFF0-9'’.,&\- ]{2,}/g;
const GEN = /^(스키\s?레슨|스키|등산|산행|하이킹|야경|트레킹|산책|서핑|다이빙|벚꽃|단풍|온천|일출|일몰|풍경|체험|관람|캠핑|카약|축제|천등축제|전망|탐방|방문|세계자연유산.*|유빙풍경)$/;
/* 규칙으로 못 푸는 이름 */
const ONE = {"ニセコ Niseko United 스키레슨":"니세코 유나이티드 스키장","乗鞍 Norikura autumn colours 단풍":"노리쿠라 단풍","函館山 야경":"하코다테산 야경","西表島 (Iriomote Island) 세계자연유산 구성요소":"이리오모테섬 세계자연유산","象山步道 하이킹":"샹산 트레일 하이킹","北投溫泉 온천":"베이터우 온천","외滩 The Bund":"와이탄","利尻山 등산":"리시리산 등산","ルスツ Rusutsu 스키레슨":"루스쓰 스키장","大雪山旭岳 트레킹":"다이세쓰산 아사히다케 트레킹","オホーツク海流氷 유빙풍경":"오호츠크해 유빙","大雪山旭岳紅葉 단풍":"다이세쓰산 아사히다케 단풍","乗鞍岳 Norikura-dake 산행":"노리쿠라다케 산행","七星山 등산":"치싱산 등산","十分瀑布 트레킹":"스펀 폭포 트레킹","九份 야경":"지우펀 야경","福隆海水浴場 서핑":"푸룽 해수욕장 서핑","平溪天燈 천등축제":"핑시 천등축제","淡水 일몰":"단수이 일몰","국상묘원·滇西 항전 기념관 Tengchong War Memorial":"국상묘원·전서 항전 기념관","파라מב쿨람 호랑이 보호구역 정글 사파리 (Parambikulam Tiger Reserve)":"파람비쿨람 호랑이 보호구역 정글 사파리","토르нга트산맥 국립공원 (Torngat Mountains National Park)":"토른가트산맥 국립공원","비야 데 레イバ 플라사 마요르":"비야 데 레이바 플라사 마요르","비야 데 레イバ Villa de Leyva":"비야 데 레이바","ヘブンスそのはら Heavens Sonohara 전망":"헤븐스 소노하라 전망","都蘭海灘 Dulan Beach 서핑":"두란 해변 서핑","竹子湖 해芋·수국":"주쯔후 칼라·수국","라테ンガ로 전통마을 Ratenggaro":"라텡가로 전통마을","고르гона 해변 풍경":"고르고나 해변 풍경","바리아н틱 구시가지 (Barri Antic)":"바리 안틱 구시가지"};
export function koName(s) { const r = koName0(s); return /[가-힣]\s+SUP\b/.test(s) && !/SUP/.test(r) ? `${r} SUP` : r; }   // 활동 이름 SUP 는 영어 꼬리가 아님(12-26 '와나카호'가 둘로 보이던 것)
function koName0(s) {
  s = String(s || ''); if (ONE[s]) return ONE[s]; const p = s.match(/^[^가-힣]*[(（]([^()（）]*[가-힣]{2}[^()（）]*)[)）]\s*$/); if (p) return p[1].trim();   // '恐山 Osorezan (오소레잔)' → '오소레잔'
 let r = s.replace(/\s*[(（][^가-힣]*[)）]+\s*$/, '').replace(/^(.*[가-힣][^A-Za-z]*?)\s+[A-Z\u00C0-\u024F][^가-힣]*$/, '$1').trim() || s;
  if (/[가-힣]/.test(r)) { const t = r.replace(TAIL, '').trim(), k = /[가-힣]{2}/.test(t) ? t : r, h = k.match(new RegExp(`^[^가-힣]*[${F}][^가-힣]*?([가-힣].*)$`))?.[1]; return h && !GEN.test(h) && /[가-힣]{2}/.test(h) ? h : k; }
  if (!HAS.test(r)) return r; const m = (s.match(LAT) || []).sort((a, b) => b.length - a.length)[0]; return m ? m.trim().replace(/[·,\-]\s*$/, '').trim() : r;
}

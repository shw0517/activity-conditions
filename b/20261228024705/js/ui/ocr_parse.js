/* 예약 캡처에서 읽은 글 → 칸(2026-12-23). 화면·글자 읽기와 떨어진 순수 계산이라 node 로 시험함
   parse(글, { base:'YYYY-MM-DD' }) → [{ c:종류, f:{ 칸 } }]  못 읽은 칸은 넣지 않음(지어내지 않음)
   칸: no 예약번호 · who 이름 · amt 금액 · cur 통화 · d,h 시작 · d2,h2 끝 · fn 편명 · al 항공사 · from,to · seat · n 이름(숙소·식당) · a 주소 · ppl 인원 */
const AL = {};
'KE 대한항공,OZ 아시아나항공,7C 제주항공,LJ 진에어,TW 티웨이항공,BX 에어부산,RS 에어서울,ZE 이스타항공,YP 에어프레미아,RF 에어로케이,MU 중국동방항공,SC 산둥항공,CA 중국국제항공,CZ 중국남방항공,HU 하이난항공,ZH 선전항공,3U 쓰촨항공,MF 샤먼항공,HO 지샹항공,9C 춘추항공,QW 칭다오항공,TV 티베트항공,FM 상하이항공,JL 일본항공,NH 전일본공수,MM 피치항공,GK 젯스타재팬,ZG 집에어,BC 스카이마크,CI 중화항공,BR 에바항공,IT 타이거에어타이완,JX 스타럭스항공,CX 캐세이퍼시픽항공,UO 홍콩익스프레스,HX 홍콩항공,HB 그레이터베이항공,NX 에어마카오,TG 타이항공,FD 타이에어아시아,XJ 타이에어아시아엑스,VZ 타이비엣젯항공,SL 타이라이온에어,PG 방콕에어웨이즈,VN 베트남항공,VJ 비엣젯항공,QH 뱀부항공,SQ 싱가포르항공,TR 스쿠트항공,MH 말레이시아항공,AK 에어아시아,D7 에어아시아엑스,OD 바틱에어,GA 가루다인도네시아,QZ 인도네시아에어아시아,JT 라이온에어,PR 필리핀항공,5J 세부퍼시픽항공,Z2 필리핀에어아시아,K6 캄보디아앙코르항공,QV 라오항공,8M 미얀마항공,UL 스리랑카항공,AI 에어인디아,6E 인디고항공,RA 네팔항공,OM 미아트몽골항공,DL 델타항공,UA 유나이티드항공,AA 아메리칸항공,AS 알래스카항공,B6 제트블루항공,WN 사우스웨스트항공,HA 하와이안항공,AC 에어캐나다,WS 웨스트젯,AM 아에로멕시코,LA 라탐항공,AV 아비앙카항공,CM 코파항공,BA 영국항공,VS 버진애틀랜틱,U2 이지젯,FR 라이언에어,W6 위즈에어,LH 루프트한자,LX 스위스항공,OS 오스트리아항공,SN 브뤼셀항공,AF 에어프랑스,KL KLM네덜란드항공,AZ ITA항공,IB 이베리아항공,VY 부엘링항공,UX 에어유로파,TP 탑포르투갈항공,AY 핀에어,SK 스칸디나비아항공,DY 노르웨이항공,FI 아이슬란드항공,LO LOT폴란드항공,OK 체코항공,A3 에게안항공,TK 튀르키예항공,PC 페가수스항공,EK 에미레이트항공,EY 에티하드항공,QR 카타르항공,FZ 플라이두바이,G9 에어아라비아,SV 사우디아항공,MS 이집트항공,ET 에티오피아항공,KQ 케냐항공,SA 남아프리카항공,QF 콴타스항공,JQ 젯스타항공,VA 버진오스트레일리아,NZ 에어뉴질랜드,FJ 피지항공,KC 에어아스타나,HY 우즈베키스탄항공'.split(',').forEach(x => { AL[x.slice(0, 2)] = x.slice(3); });
export const AIRLINES = AL;
const AP = {};
'ICN 인천,GMP 김포,CJU 제주,PUS 김해,TAE 대구,CJJ 청주,KWJ 광주,MWX 무안,YNY 양양,USN 울산,RSU 여수,KPO 포항경주,HIN 사천,WJU 원주,KUV 군산,TAO 칭다오,PEK 베이징,PKX 베이징다싱,PVG 상하이푸둥,SHA 상하이훙차오,CAN 광저우,SZX 선전,XMN 샤먼,HGH 항저우,NKG 난징,TSN 톈진,DLC 다롄,SHE 선양,HRB 하얼빈,YNJ 옌지,WEH 웨이하이,YNT 옌타이,TNA 지난,XIY 시안,CTU 청두솽류,TFU 청두톈푸,CKG 충칭,KMG 쿤밍,LJG 리장,KWL 구이린,DYG 장자제,HAK 하이커우,SYX 싼야,WUH 우한,CSX 창사,URC 우루무치,LXA 라싸,HKG 홍콩,MFM 마카오,TPE 타오위안,TSA 쑹산,KHH 가오슝,RMQ 타이중,HUN 화롄,TTT 타이둥,NRT 나리타,HND 하네다,KIX 간사이,ITM 이타미,UKB 고베,NGO 나고야,FUK 후쿠오카,CTS 신치토세,OKA 나하,ISG 이시가키,MMY 미야코지마,SHI 시모지시마,KOJ 가고시마,KMI 미야자키,OIT 오이타,KMJ 구마모토,NGS 나가사키,HSG 사가,KKJ 기타큐슈,HIJ 히로시마,OKJ 오카야마,TAK 다카마쓰,MYJ 마쓰야마,TKS 도쿠시마,YGJ 요나고,FSZ 시즈오카,KMQ 고마쓰,TOY 도야마,KIJ 니가타,SDJ 센다이,AOJ 아오모리,HKD 하코다테,AKJ 아사히카와,OBO 오비히로,KUH 구시로,IBR 이바라키,BKK 방콕수완나품,DMK 방콕돈므앙,CNX 치앙마이,CEI 치앙라이,HKT 푸껫,KBV 끄라비,USM 꼬사무이,HDY 핫야이,SGN 호찌민,HAN 하노이,DAD 다낭,CXR 나트랑,PQC 푸꾸옥,DLI 달랏,HPH 하이퐁,HUI 후에,VDO 번돈,SIN 싱가포르,KUL 쿠알라룸푸르,BKI 코타키나발루,PEN 페낭,LGK 랑카위,KCH 쿠칭,CGK 자카르타,DPS 발리,YIA 욕야카르타,SUB 수라바야,LOP 롬복,LBJ 라부안바조,MNL 마닐라,CEB 세부,CRK 클라크,KLO 칼리보,MPH 보라카이,TAG 보홀,PPS 푸에르토프린세사,USU 부수앙가,DVO 다바오,PNH 프놈펜,SAI 시엠레아프,KTI 프놈펜떼쪼,VTE 비엔티안,LPQ 루앙프라방,RGN 양곤,UBN 울란바토르,DEL 델리,BOM 뭄바이,BLR 벵갈루루,GOI 고아,COK 코치,CMB 콜롬보,KTM 카트만두,PKR 포카라,MLE 말레,DAC 다카,GUM 괌,SPN 사이판,ROR 팔라우,HNL 호놀룰루,OGG 마우이,KOA 코나,LIH 카우아이,ITO 힐로,LAX 로스앤젤레스,SFO 샌프란시스코,SEA 시애틀,LAS 라스베이거스,JFK 뉴욕JFK,EWR 뉴어크,LGA 뉴욕라과디아,ORD 시카고,DFW 댈러스,IAH 휴스턴,ATL 애틀랜타,BOS 보스턴,IAD 워싱턴,MIA 마이애미,MCO 올랜도,DEN 덴버,PHX 피닉스,SAN 샌디에이고,PDX 포틀랜드,SLC 솔트레이크시티,MSP 미니애폴리스,DTW 디트로이트,ANC 앵커리지,FAI 페어뱅크스,YVR 밴쿠버,YYZ 토론토,YYC 캘거리,YUL 몬트리올,YZF 옐로나이프,YXY 화이트호스,CUN 칸쿤,MEX 멕시코시티,HAV 아바나,LIM 리마,CUZ 쿠스코,BOG 보고타,SCL 산티아고,EZE 부에노스아이레스,GRU 상파울루,GIG 리우데자네이루,LPB 라파스,UIO 키토,LHR 런던히스로,LGW 런던개트윅,STN 런던스탠스테드,LTN 런던루턴,EDI 에든버러,DUB 더블린,CDG 파리샤를드골,ORY 파리오를리,NCE 니스,LYS 리옹,FRA 프랑크푸르트,MUC 뮌헨,BER 베를린,DUS 뒤셀도르프,HAM 함부르크,AMS 암스테르담,BRU 브뤼셀,ZRH 취리히,GVA 제네바,VIE 빈,PRG 프라하,BUD 부다페스트,WAW 바르샤바,KRK 크라쿠프,FCO 로마,MXP 밀라노말펜사,LIN 밀라노리나테,BGY 베르가모,VCE 베네치아,NAP 나폴리,CTA 카타니아,PMO 팔레르모,BCN 바르셀로나,MAD 마드리드,AGP 말라가,SVQ 세비야,PMI 마요르카,TFS 테네리페,LPA 그란카나리아,LIS 리스본,OPO 포르투,FNC 마데이라,ATH 아테네,JTR 산토리니,JMK 미코노스,HER 크레타,ZAG 자그레브,SPU 스플리트,DBV 두브로브니크,LJU 류블랴나,CPH 코펜하겐,OSL 오슬로,BGO 베르겐,TOS 트롬쇠,ARN 스톡홀름,HEL 헬싱키,RVN 로바니에미,KEF 레이캬비크,TLL 탈린,RIX 리가,VNO 빌뉴스,IST 이스탄불,SAW 이스탄불사비하,NAV 네브셰히르,ASR 카이세리,AYT 안탈리아,ADB 이즈미르,DLM 달라만,TBS 트빌리시,EVN 예레반,ALA 알마티,TAS 타슈켄트,DXB 두바이,DWC 두바이월드센트럴,AUH 아부다비,DOH 도하,AMM 암만,TLV 텔아비브,CAI 카이로,HRG 후르가다,LXR 룩소르,SSH 샤름엘셰이크,CMN 카사블랑카,RAK 마라케시,ADD 아디스아바바,NBO 나이로비,JRO 킬리만자로,ZNZ 잔지바르,JNB 요하네스버그,CPT 케이프타운,MRU 모리셔스,SEZ 세이셸,SYD 시드니,MEL 멜버른,BNE 브리즈번,OOL 골드코스트,CNS 케언스,PER 퍼스,ADL 애들레이드,AKL 오클랜드,CHC 크라이스트처치,ZQN 퀸스타운,NAN 난디,PPT 타히티,NOU 누메아'.split(',').forEach(x => { AP[x.slice(0, 3)] = x.slice(4); });
export const AIRPORTS = AP;

const sq = s => s.replace(/[\s:：·.*|_-]/g, '').toLowerCase();
const p2 = n => String(n).padStart(2, '0');
const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const okDate = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return m >= 1 && m <= 12 && t.getUTCMonth() === m - 1 && t.getUTCDate() === d && y > 2015 && y < 2060 ? `${y}-${p2(m)}-${p2(d)}` : ''; };

/* 한 줄에 있는 날짜들. 해가 없으면 base 뒤로 가장 가까운 해 */
export function dates(s, base) {
  const O = [], put = (i, y, m, d) => { if (y == null || y === '') { const b = base || new Date().toISOString().slice(0, 10); y = +b.slice(0, 4); const v = okDate(y, m, d); if (v && (new Date(b) - new Date(v)) / 864e5 > 60) y++; } y = +y; if (y < 100) y += 2000; const v = okDate(y, m, d); if (v && !O.some(o => Math.abs(o.i - i) < 4)) O.push({ i, v }); };
  let m, R;
  R = /(20\d\d)\s*[.\-/年년]\s*(\d{1,2})\s*[.\-/月월]\s*(\d{1,2})(?!\d)/g; while ((m = R.exec(s))) put(m.index, m[1], +m[2], +m[3]);
  R = /(?<![\d.])(\d\d)[.\-/](\d\d)[.\-/](\d\d)(?![\d:])/g; while ((m = R.exec(s))) if (+m[1] > 20 && +m[1] < 60) put(m.index, m[1], +m[2], +m[3]);
  R = /(\d{1,2})\s*[月월]\s*(\d{1,2})\s*[日일]?/g; while ((m = R.exec(s))) put(m.index, '', +m[1], +m[2]);
  R = /(?<![A-Za-z\d])(\d{1,2})(?:st|nd|rd|th)?[\s-]?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,?[\s-]?(20\d\d|\d\d(?!\s*:|\d))?/gi; while ((m = R.exec(s))) put(m.index, m[3] || '', MON[m[2].toLowerCase()], +m[1]);
  R = /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s?(\d{1,2})(?:st|nd|rd|th)?(?!\d|:)(?:,?\s*(20\d\d))?/gi; while ((m = R.exec(s))) put(m.index, m[3] || '', MON[m[1].toLowerCase()], +m[2]);
  R = /(?<![\d.\-/:])(\d{1,2})[./](\d{1,2})\s*[(（]\s*[월화수목금토일月火水木金土日]/g; while ((m = R.exec(s))) put(m.index, '', +m[1], +m[2]);
  return O.sort((a, b) => a.i - b.i);
}
export function times(s) {
  s = s.replace(/\d+\s*시\s*간|\d+\s*時\s*間/g, x => ' '.repeat(x.length)).replace(/(\d\d?)[.,](\d\d)(?=\s*(?:부터|까지|이후|이전))/g, '$1:$2'); const O = []; let m; const R = /(오전|오후|午前|午後|上午|下午|am|pm)?\s*(?<!\d)([01]?\d|2[0-3])\s*(?:[:：]\s*([0-5]\d)|시\s*(?:([0-5]?\d)\s*분)?|時\s*(?:([0-5]?\d)\s*分)?)(?!\d)\s*(am|pm|a\.m\.|p\.m\.)?/gi;
  while ((m = R.exec(s))) { let h = +m[2]; const mi = +(m[3] ?? m[4] ?? m[5] ?? 0), k = ((m[1] || '') + (m[6] || '')).toLowerCase(); if (/시간|時間/.test(s.slice(m.index, m.index + m[0].length + 1))) continue; if (/오후|午後|下午|p/.test(k) && h < 12) h += 12; if (/오전|午前|上午|^a/.test(k) && h === 12) h = 0; O.push({ i: m.index, v: `${p2(h)}:${p2(mi)}` }); }
  return O;
}

/* 이름표(예약번호 등) 옆이나 아래의 값. 이름표가 위, 값이 아래인 화면이 많아 두 줄 아래까지 봄 */
const LAB = {
  no: /^(항공사)?(예약|예매|확인|접수|주문|승인|발권)(번호?|코드|no)|^예약확인번호|^pnr|^(booking|reservation|confirmation|order|record|airline)?(booking|reservation|confirmation|reference|ref|locator|confirm)(number|no|code|id|ref|reference|#)?(?=[^a-z]|$)|^(予約|確認)(番号|コード)|^(订单|预订|确认|訂單|預訂)(号|编号|號|編號)/i,
  who: /^(탑승객?|승객|승차자|예약자|예약한분|투숙객?|투숙자|방문자|이용자|예매자|대표|주문자|고객)(성명|이름|명|자명|정보)?|^(성명|이름)|^(passenger|guest|traveler|traveller|lead|primary)(name|s|guest)?|^name|^(搭乗者|乗客|宿泊者|お客様)(名|氏名)?|^氏名|^(乘机人|入住人|旅客|乘客)(姓名)?/i,
  ci: /^(체크인|입실|숙박시작)(일시?|날짜|시간)?|^checkin(date|time)?|^arrival(date)?|^チェックイン|^(入住)(日期|时间)?/i,
  co: /^(체크아웃|퇴실|숙박종료)(일시?|날짜|시간)?|^checkout(date|time)?|^チェックアウト|^(退房|离店)(日期|时间)?/i,
  dep: /^(출발|승차(?!권)|가는날|탑승일|출항)(일시?|날짜|시간|시각|지)?|^(departure|departs?|depart|leaves?|from)(date|time|s)?|^出発|^(出发|起飞)/i,
  arr: /^(도착|하차)(일시?|날짜|시간|시각|지)?|^(arrival|arrives?|arrive|to)(date|time|s)?(?=[^a-z]|$)|^到着|^(到达|抵达)/i,
  seat: /^(좌석|좌석번호|자리)|^seat(s|no|number)?|^座席|^座位/i,
  addr: /^(숙소|호텔|매장|식당)?(주소|위치|소재지)|^(hotel|property)?address|^location|^(住所|所在地)|^(酒店)?地址/i,
  name: /^(숙소|호텔|숙박|상품|업체|매장|식당|가게|시설)(명|이름)?|^(hotel|property|restaurant|accommodation|venue)(name)?|^(宿泊施設|施設名|ホテル名|店名)|^(酒店|商品)(名称)?/i,
  amt: /^(총|최종|실)?(결제|합계|요금|금액|가격|지불|운임)(금액|요금|예정금액|액|가격)?|^총(액|금액|요금|합계)|^(grand|order)?total(price|amount|cost|paid|fare)?|^(amount|price|paid|fare)|^(合計|お支払い?)(金額)?|^(总价|总额|实付|合计)/i,
  ppl: /^(예약|이용|방문|숙박|투숙)?(인원|인원수)|^(guests?|party|covers|adults)(size)?|^人数/i,
  dt: /^(예약|이용|방문|관람|입장|사용)(일시|일자|날짜|시간|일)|^(date|when|visitdate|datetime|reservationtime)|^(予約|来店)日時?|^(日期|时间)/i,
};
const ANY = new RegExp(Object.values(LAB).map(r => r.source).join('|'), 'i');
const isLab = s => ANY.test(sq(s)) && sq(s).length < 16;
/* 이름표를 떼고 남은 글. 낱말 단위로 딱 맞는 것(Booking reference QX..)을 먼저, 없으면 붙어 있는 것(예약번호QX..) */
const cutLab = (l, re) => {
  const W = [...l.matchAll(/[^\s:：|]+/g)].slice(0, 4);
  for (let n = W.length; n > 0; n--) { const e = W[n - 1].index + W[n - 1][0].length, q = sq(l.slice(0, e)), a = q.match(re); if (a && a[0].length === q.length) return l.slice(e).replace(/^[\s:：·.|#-]+/, ''); }
  const a = sq(l).match(re); if (!a) return null; let k = 0, n = a[0].length; while (k < l.length && n > 0) { if (sq(l[k])) n--; k++; } return l.slice(k).replace(/^[\s:：·.|#-]+/, '');
};
const colsOf = l => l.split(/\s{2,}|\t|\s\|\s/).filter(Boolean);
function near(L, re, pick, from = 0, down = 3) {
  for (let i = from; i < L.length; i++) {
    const cols = colsOf(L[i]), c = cols.length > 1 ? cols.findIndex(x => cutLab(x, re) != null) : -1, rest = cutLab(L[i], re); if (rest == null && c < 0) continue;
    const side = c >= 0 && cols.some((x, k) => k !== c && isLab(x)) ? cutLab(cols[c], re) : rest, a = side && pick(side); if (a) return { v: a, i };   // '출발   도착' 처럼 이름표가 가로로 늘어선 줄은 아래 줄의 같은 순서
    for (let j = i + 1; j <= i + down && j < L.length; j++) { const q = colsOf(L[j]); if (cols.length > 1 && q.length === cols.length && c >= 0) { const b = pick(q[c]); if (b) return { v: b, i }; } if (isLab(L[j]) && !pick(L[j])) break; if (c > 0) continue; const b = pick(L[j]); if (b) return { v: b, i }; }
  }
  return null;
}

const FN = /(?<![A-Z0-9])([A-Z][A-Z0-9]|[0-9][A-Z])\s?-?\s?(\d{2,4})(?![A-Z0-9:]|[.,]\d|\s?(?:원|KRW|USD|년|月|월|km|kg))/g, FIX = { 0: 'O', 1: 'I', 2: 'Z', 5: 'S', 8: 'B', O: '0', Q: '0' };
/* 편명: 항공사 목록에 있는 것만. 'OZ317' 이 '02317' 로 읽히는 것은 비슷하게 생긴 글자를 바꿔 보고 목록에 있으면 고침 */
export function flights(s, label) {
  const O = []; let m; FN.lastIndex = 0; while ((m = FN.exec(s))) if (AL[m[1]]) O.push({ i: m.index, v: m[1] + +m[2], c: m[1] });
  if (!O.length && label) { const k = s.toUpperCase().replace(/[\s-]/g, '').match(/^[^A-Z0-9]*([A-Z0-9]{2})([0-9OQ]{2,4})(?![A-Z0-9])/); if (k) { const T = k[1].split('').map(c => [c, FIX[c]].filter(Boolean)); const H = T[0].flatMap(a => T[1].map(b => a + b)).filter(c => AL[c]); if (H.length) { const c = H.find(x => x === k[1]) || H[0]; O.push({ i: 0, v: c + +k[2].replace(/[OQ]/g, '0'), c }); } } }
  return O;
}
const FL = /^(편명|항공편(명|번호)?|운항편)|^(flight)(no|number)?(?=[^a-z]|$)|^便名|^航班(号)?/i;

const APN = [['PUS', '부산'], ...Object.entries(AP)].sort((a, b) => b[1].length - a[1].length);
function airports(s) {
  const O = []; let m; const R = /([A-Z]{3})(?=\))|(?<![A-Za-z])([A-Z]{3})(?![A-Za-z])/g; while ((m = R.exec(s))) if (AP[m[1] || m[2]]) O.push({ i: m.index, v: m[1] || m[2] });
  if (O.length < 2) for (const [c, n] of APN) { const q = n.replace(/(샤를드골|수완나품|돈므앙|히스로|개트윅|푸둥|훙차오)$/, ''), i = s.indexOf(q); if (q.length > 1 && i >= 0 && !O.some(o => (o.w && Math.abs(o.i - i) < (o.l || 3)) || AP[o.v].startsWith(q)) && !O.some(o => o.v === c)) O.push({ i, v: c, w: 1, l: q.length }); }
  return O.sort((a, b) => a.i - b.i);
}
const money = s => { s = s.replace(/(?<![A-Za-z])W(?=\s?\d{1,3},\d{3})/, '₩'); let m = s.match(/(₩|￦|\\|KRW|US\$|USD|\$|JPY|CNY|RMB|EUR|€|THB|฿|HKD?\$?|TWD|NT\$|VND|SGD|GBP|£|¥|￥)\s*([\d,]+(?:\.\d{1,2})?)/i) || null, c = '', n = ''; if (m) { c = m[1]; n = m[2]; } else if ((m = s.match(/([\d,]{3,}(?:\.\d{1,2})?)\s*(원|KRW|USD|JPY|CNY|RMB|EUR|THB|HKD|TWD|VND|SGD|GBP|円|元|달러|엔|위안|바트|동)/i))) { n = m[1]; c = m[2]; } if (!n) return null; const K = { '₩': 'KRW', '￦': 'KRW', '\\': 'KRW', 원: 'KRW', US$: 'USD', $: 'USD', 달러: 'USD', RMB: 'CNY', 元: 'CNY', 위안: 'CNY', '€': 'EUR', '฿': 'THB', 바트: 'THB', HK$: 'HKD', NT$: 'TWD', '£': 'GBP', 円: 'JPY', 엔: 'JPY', 동: 'VND' }; const v = n.replace(/,/g, ''); if (!+v) return null; c = c.toUpperCase(); return { a: v, c: K[c] || (/^[¥￥]$/.test(c) ? '¥' : c) }; };
const code = s => { const T = s.replace(/^[가-힣]\s*(?=[A-Za-z0-9])/, '').toUpperCase().split(/[\s()[\]/|,:：]+/); for (const t of T) { const q = t.replace(/^[#.\-]+|[.\-]+$/g, ''); if (/^[A-Z0-9][A-Z0-9-]{4,21}$/.test(q) && !/^20\d\d-\d/.test(q) && !/^01\d-?\d{3,4}-?\d{4}$/.test(q) && (/\d/.test(q) || /^[A-Z]{6}$/.test(q)) && !(q.length < 7 && /^\d+$/.test(q) && q.length < 5) && !/^(NUMBER|DETAIL|STATUS|CHANGE|CANCEL|ONLINE|TICKET|FLIGHT|PLEASE|MANAGE)$/.test(q)) return q; } return ''; };
const BADN = /^(정보|번호|확인|변경|취소|안내|상세|완료|선택|전체|예약|명단|성인|소아|님|여권|국적|한국|대한민국|결제|이름|성명|외\d*명?)$/;
const person = s => { const e = s.match(/(?<![A-Za-z])([A-Z][A-Z'-]{1,20})\s*[/,]\s*([A-Z][A-Z' -]{1,24})(?![a-z])/); if (e) return `${e[1]}/${e[2].trim().replace(/\s?(MR|MRS|MS|MSTR|MISS)$/, '')}`; const k = s.replace(/\([^)]*\)|님|씨/g, ' ').trim().match(/^([가-힣]{2,4}|[가-힣]\s[가-힣]{1,3}|[가-힣](?:\s[가-힣]){1,3})(?=\s|$|[,/·*])/); if (k && !BADN.test(k[1].replace(/\s/g, ''))) return k[1].replace(/\s/g, ''); const w = s.trim().match(/^(?:mr|mrs|ms|miss)?\.?\s*([A-Z][a-zA-Z'-]+(?:\s[A-Z][a-zA-Z'-]+){1,3})(?=\s*$|\s*[(,]|\s{2})/i); return w && !/\d|check|guest|name|room|night/i.test(w[1]) ? w[1] : ''; };
const HOT = /(호텔|리조트|게스트하우스|펜션|호스텔|모텔|민박|한옥|스테이|료칸|풀빌라|콘도|레지던스)|\b(hotel|resort|hostel|inn|suites?|villas?|guest ?house|lodge|residence|ryokan|riad|apartments?|homestay|marriott|hilton|hyatt|sheraton|novotel|ibis|airbnb)\b|(ホテル|旅館|宿)|(酒店|宾馆|民宿|客栈)/i;
const NOTH = /예약|확인|결제|취소|문의|안내|주소|정보|상품|호텔스닷컴|hotels\.com|booking\.com|agoda|expedia|trip\.com|http|www|이용|규정|정책|요금|체크|check|policy|address|cancel|confirm|reservation|your |thank/i;

const K = {
  비행기: [/항공|편명|탑승|탑승구|공항|수하물|기내|e-?ticket|flight|boarding|airline|airport|baggage|航空|航班|搭乗|登机/gi, 1],
  숙소: [/체크\s?아웃|퇴실|객실|숙박|투숙|\d\s?박|check-?\s?out|nights?|\broom|チェックアウト|泊|退房|离店|房型/gi, 1],
  기차: [/KTX|SRT|ITX|무궁화|새마을|누리로|열차|기차|코레일|호차|승차권|\btrain|\brail|eurostar|新幹線|列車|高铁|动车|车次/gi, 1.4],
  버스: [/고속버스|시외버스|버스|터미널|\bbus\b|coach|バス|巴士/gi, 1.1],
  배: [/여객선|페리|승선|선착장|출항|\bferry|フェリー|轮渡|船票/gi, 1.4],
  식당: [/식당|레스토랑|테이블|캐치테이블|테이블링|코스|런치|디너|오마카세|restaurant|table for|dinner|lunch|party of|来店|餐厅/gi, 1.2],
};
export function kindOf(T) { const S = Object.entries(K).map(([k, [r, w]]) => [k, new Set((T.match(r) || []).map(x => x.toLowerCase().replace(/\s/g, ''))).size * w]); if (flights(T.replace(/\n/g, '  ')).length) S[0][1] += 1.6; if (HOT.test(T)) S[1][1] += .8; if (new Set(T.split('\n').flatMap(l => airports(l).map(x => x.v))).size > 1) S[0][1] += 1.1; S.sort((a, b) => b[1] - a[1]); return S[0][1] >= 1 ? S[0][0] : '예약'; }

function span(L, f, base, a, b) {   // 시작·끝: 이름표가 있으면 그것, 없으면 나온 순서
  const get = re => { const D = near(L, re, s => dates(s, base)[0]?.v), T = near(L, re, s => times(s)[0]?.v); return [D?.v, T?.v]; }, [d, h] = get(a), [d2, h2] = get(b), D = L.flatMap(l => dates(l, base).map(x => x.v)), T = L.filter(l => !/탑승\s?(시간|시각|마감)|boarding\s?(time|closes)|gate clos|소요|총\s?\d+시간|duration|발권|예약일|결제일|booked on|issued/i.test(l)).flatMap(l => times(l).map(x => x.v));
  f.d = d || D[0]; f.h = h || T[0]; const q = D.find(x => x > (f.d || '')); f.d2 = d2 && d2 !== f.d ? d2 : d2 || q; f.h2 = h2 && h2 !== f.h ? h2 : T.find((x, i) => i > T.indexOf(f.h) && x !== f.h);
}
const place2 = s => { const m = s.match(/([가-힣A-Za-z()]{2,14}?)\s*(?:→|➔|⟶|➝|>|▶|~|-+>|—|–|⇒|\+|=|»|에서)\s*([가-힣A-Za-z()]{2,14})/); return m && !/\d/.test(m[0]) && !isLab(m[1]) ? [m[1], m[2]] : null; };

function flight(L, base, extra) {
  const f = {}; for (const l of L) { const r = cutLab(l, FL), a = flights(r ?? l, r != null)[0]; if (a) { f.fn = a.v; f.al = AL[a.c]; break; } }
  if (!f.fn) { const a = near(L, FL, s => flights(s, 1)[0]); if (a) { f.fn = a.v.v; f.al = AL[a.v.c]; } }
  if (!f.fn) for (const l of L) { const m = colsOf(l).map(x => x.trim().toUpperCase().match(/^([A-Z0-9]{2})[\s-]?([0-9OQ]{3,4})$/)).find(m => m && flights(m[0], 1)[0]); if (m) { const a = flights(m[0], 1)[0]; f.fn = a.v; f.al = AL[a.c]; break; } }   // 이름표 없이 '02317' 만 있는 칸
  const da = near(L, LAB.dep, s => airports(s)[0]?.v), aa = near(L, LAB.arr, s => airports(s)[0]?.v), A = L.flatMap(l => airports(l)), S = A.filter(x => !x.w), P = S.length > 1 ? S : A;
  f.from = da?.v; f.to = aa?.v; if (!f.from || !f.to || f.from === f.to) { f.from = P[0]?.v; f.to = P.find(x => x.v !== f.from)?.v; }
  span(L, f, base, LAB.dep, LAB.arr); if (f.d2 && f.d && (new Date(f.d2) - new Date(f.d)) / 864e5 > 1) delete f.d2; if (f.d2 === f.d) delete f.d2;
  const s = near(L, LAB.seat, x => x.toUpperCase().match(/(?<![A-Z0-9])(\d{1,2}\s?[A-K])(?![A-Z0-9])/)?.[1]?.replace(/\s/, '')); if (s) f.seat = s.v; return Object.assign(f, extra);
}
export function parse(text, o = {}) {
  const base = o.base, L = String(text || '').normalize('NFKC').replace(/(\d)\^/g, '$1A').replace(/[|ㅣ]{2,}/g, ' ').split(/\n+/).map(s => s.replace(/[ \t]{3,}/g, '   ').trim()).filter(s => s && /[\p{L}\p{N}]/u.test(s)), T = L.join('\n'); if (!L.length) return [];
  const c = o.kind || kindOf(T), C = {}, no = near(L, LAB.no, code), who = near(L, LAB.who, person); if (no) C.no = no.v; if (who) C.who = who.v;
  const M = near(L, LAB.amt, money); let mo = M?.v; if (mo) { C.amt = mo.a; C.cur = mo.c === '¥' ? (/[\u3040-\u30ff]|JPY/.test(T) ? 'JPY' : 'CNY') : mo.c; }
  if (c === '비행기') {
    const at = [], seen = new Set(); L.forEach((l, i) => { const r = cutLab(l, FL); flights(r ?? l, r != null).forEach(x => { if (!seen.has(x.v)) { seen.add(x.v); at.push(i); } }); });
    if (at.length < 2) return [{ c, f: clean(flight(L, base, C)) }];
    const H = L.map((l, i) => (/^(가는\s?(편|날|여정)|오는\s?(편|날|여정)|출국|귀국|여정\s?\d|구간\s?\d|outbound|return|inbound|往路|復路|去程|回程)/i.test(l) ? i : -1)).filter(i => i >= 0), cut = H.length >= at.length ? H.slice(0, at.length) : at.map((x, i) => (i ? Math.max(at[i - 1] + 1, headUp(L, x)) : 0));
    return cut.map((x, i) => ({ c, f: clean(flight(L.slice(x, cut[i + 1] ?? L.length), base, i ? { no: C.no, who: C.who } : C)) }));
  }
  const f = { ...C };
  if (c === '숙소') {
    const n = near(L, LAB.name, s => (HOT.test(s) || (s.length > 2 && s.length < 40 && !NOTH.test(s) && !/^\d/.test(s)) ? s.trim() : '')), k = L.filter(l => HOT.test(l) && !NOTH.test(l) && l.length < 60 && !(LAB.addr.test(sq(l)))); f.n = n && HOT.test(n.v) ? n.v : k[0] || n?.v;
    const ai = L.findIndex(l => LAB.addr.test(sq(l))); if (ai >= 0) { let r = cutLab(L[ai], LAB.addr), j = ai; if (!r) r = L[++j] || ''; const nx = L[j + 1]; if (nx && !ANY.test(sq(nx)) && !dates(nx, base).length && !NOTH.test(nx) && !/^[+\d()\s-]{7,}$/.test(nx) && r.length > 14 && nx.length < 50 && !/[)\]]$|\d{5,6}$/.test(r)) r += ' ' + nx; if (r.length > 5) f.a = r; }
    span(L, f, base, LAB.ci, LAB.co); if (f.h2 && !near(L, LAB.co, s => times(s)[0]?.v)) delete f.h2;
    const nt = T.match(/(\d{1,2})\s*박|(\d{1,2})\s*nights?/i), q = +(nt?.[1] || nt?.[2] || 0); if (q && f.d && !f.d2) f.d2 = new Date(+new Date(f.d + 'T00:00Z') + q * 864e5).toISOString().slice(0, 10);
  } else if (c === '기차' || c === '버스' || c === '배') {
    const m = T.match(/\b(KTX-?[가-힣]*|SRT|ITX-?[가-힣]*|TGV|ICE|EUROSTAR|[GDCZTK](?=\d{1,4}\b))\s*-?\s*(\d{1,4})?/i) || T.match(/(무궁화|새마을|누리로)호?\s*(\d{1,4})?/); if (m && c === '기차') f.fn = (m[1] + (m[2] ? (/^[GDCZTK]$/i.test(m[1]) ? '' : ' ') + m[2] : '')).trim();
    const pl = s => { const v = s.replace(/\d{1,2}\s*[:시].*$|20\d\d.*$/, '').trim().match(/^([가-힣A-Za-z][가-힣A-Za-z() ]{1,24})/); return v && !isLab(v[1]) && !dates(v[1], base).length ? v[1].trim() : ''; }, a = near(L, LAB.dep, pl), b = near(L, LAB.arr, pl), r = L.map(place2).find(Boolean); f.from = r?.[0] || a?.v; f.to = r?.[1] || b?.v;
    span(L, f, base, LAB.dep, LAB.arr); if (f.d2 === f.d || (f.d && f.d2 && new Date(f.d2) - new Date(f.d) > 2 * 864e5)) delete f.d2;
    const s = T.match(/(\d{1,2})\s*호차\s*(\d{1,2}\s?[A-D]|\d{1,3}\s?번?)?/), t = near(L, LAB.seat, x => x.match(/\d{1,3}\s?[A-Z]?/)?.[0]); f.seat = s ? `${s[1]}호차${s[2] ? ' ' + s[2].trim() : ''}` : t?.v;
  } else {
    const D = near(L, LAB.dt, s => dates(s, base)[0]?.v), H = near(L, LAB.dt, s => times(s)[0]?.v); f.d = D?.v || dates(T.replace(/\n/g, '  '), base)[0]?.v; f.h = H?.v || L.flatMap(l => times(l).map(x => x.v))[0];
    const n = near(L, LAB.name, s => (s.length > 1 && s.length < 40 && !dates(s, base).length ? s.trim() : '')); f.n = n?.v || L.find(l => l.length > 1 && l.length < 30 && !NOTH.test(l) && !isLab(l) && !dates(l, base).length && !times(l).length && /[가-힣A-Za-z\u3040-\u9fff]{2}/.test(l));
    const ai = L.findIndex(l => LAB.addr.test(sq(l))); if (ai >= 0) f.a = cutLab(L[ai], LAB.addr) || L[ai + 1];
  }
  if (c !== '비행기') { const p = near(L, LAB.ppl, s => s.match(/^\s*(?:성인|총|adults?:?)?\s*(\d{1,2})(?!\d)\s*(?=명|人|名|位|people|guests?|adults?|,|$)/i)?.[1], 0, 1) || (m => m && { v: m[1] })(T.match(/(?<!\d)(\d{1,2})[ \t]*(?:명|people|guests?(?! ?name)|adults?|名様|位)/i)); if (p) f.ppl = p.v; }
  return [{ c, f: clean(f) }];
}
/* 왕복표에서 두 번째 편의 머리(날짜·공항 줄)가 편명보다 위에 있으면 거기부터 */
function headUp(L, x) { let i = x; while (i > 0 && x - i < 4 && (dates(L[i - 1]).length || airports(L[i - 1]).length > 1 || /항공/.test(L[i - 1]))) i--; return i; }
const clean = f => { const o = {}; for (const [k, v] of Object.entries(f)) if (v != null && v !== '') o[k] = String(v).replace(/\s+/g, ' ').trim().slice(0, 160); return o; };

/* 탑승권 바코드(IATA BCBP): 이름·예약번호·구간·편명·날짜(그해 며칠째)·좌석. 시간은 바코드에 없음 */
export function bcbp(s, base) {
  if (!/^M[1-4]/.test(s) || s.length < 60) return null; const n = +s[1], O = []; let p = 23; const nm = s.slice(2, 22).trim(), [a, b] = nm.split('/'), who = b ? `${a}/${b.replace(/\s?(MR|MRS|MS|MSTR|MISS)$/, '')}` : nm;
  for (let i = 0; i < n && p + 37 <= s.length; i++) { const q = (x, l) => s.slice(p + x, p + x + l).trim(), al = q(13, 3), no = q(16, 5), j = +q(21, 3), z = parseInt(s.slice(p + 35, p + 37), 16) || 0; if (!/^[A-Z]{3}$/.test(q(7, 3)) || !j) break; const y0 = +(base || new Date().toISOString()).slice(0, 4), D = y => new Date(Date.UTC(y, 0, j)).toISOString().slice(0, 10), t = base ? new Date(base) : new Date(); let d = D(y0); if ((t - new Date(d)) / 864e5 > 60) d = D(y0 + 1); O.push({ c: '비행기', f: clean({ no: q(0, 7), who, from: q(7, 3), to: q(10, 3), fn: al + (parseInt(no, 10) || no), al: AL[al], d, seat: q(25, 4).replace(/^0+/, '') }) }); p += 37 + z; }
  return O.length ? O : null;
}

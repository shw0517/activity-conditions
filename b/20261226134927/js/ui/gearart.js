// 장비 그림. 직접 그린 설명용 그림(사진을 흉내 내지 않는다). 그 장비를 그 활동용으로 알아보게 하는 특징에 짧은 설명을 단다.
// 크기 320×200. 색은 styles.css 의 .ga-* 와 CSS 변수.
const W = 320, H = 200;
const svg = (body, label) => `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${body}</svg>`;
// 설명 선: 점(x1,y1)에서 글자 쪽(x2,y2)으로, 글자는 그 끝에
const call = (x1, y1, x2, y2, text, anchor = 'start') => `<circle cx="${x1}" cy="${y1}" r="2.2" class="ga-dot"/><path d="M${x1} ${y1} L${x2} ${y2}" class="ga-call"/>
  ${String(text).split('\n').map((s, k) => `<text x="${x2 + (anchor === 'start' ? 4 : anchor === 'end' ? -4 : 0)}" y="${y2 + 4 + k * 13}" class="ga-t" text-anchor="${anchor}">${s}</text>`).join('')}`;

const ART = {
  diving: {
    '마스크(저용적)': () => svg(`
      <path d="M40 92 Q160 70 280 92 L280 104 Q160 84 40 104 Z" class="ga-rub2"/>
      <rect x="66" y="88" width="16" height="18" rx="3" class="ga-metal"/><rect x="238" y="88" width="16" height="18" rx="3" class="ga-metal"/>
      <path d="M92 66 Q160 50 228 66 Q248 76 244 102 Q238 132 208 138 Q188 141 177 128 Q168 118 160 118 Q152 118 143 128 Q132 141 112 138 Q82 132 76 102 Q72 76 92 66 Z" class="ga-rub"/>
      <path d="M100 78 Q128 70 150 78 Q155 97 147 111 Q133 125 113 121 Q95 113 97 95 Z" class="ga-glass"/>
      <path d="M220 78 Q192 70 170 78 Q165 97 173 111 Q187 125 207 121 Q225 113 223 95 Z" class="ga-glass"/>
      <path d="M150 114 Q160 106 170 114 L174 144 Q160 154 146 144 Z" class="ga-rub2"/>
      ${call(118, 90, 80, 26, '렌즈가 눈에 가깝다', 'middle')}
      ${call(232, 72, 248, 26, '검은 실리콘', 'middle')}
      ${call(160, 150, 160, 178, '코 주머니: 코 잡고 이퀄라이징', 'middle')}`, '프리다이빙용 저용적 마스크'),
    '스노클': () => svg(`
      <path d="M100 24 L100 118" stroke="#2b2e33" stroke-width="14" stroke-linecap="round" fill="none"/>
      <path d="M100 118 Q100 164 134 164 L158 164" stroke="#4a4f57" stroke-width="14" stroke-linecap="round" fill="none"/>
      <rect x="154" y="152" width="22" height="24" rx="8" class="ga-rub"/>
      <rect x="90" y="70" width="20" height="10" rx="3" class="ga-metal"/>
      <ellipse cx="100" cy="22" rx="8" ry="3" class="ga-hole"/>
      ${call(108, 26, 150, 30, '밸브 없는 단순한 관', 'start')}
      ${call(112, 75, 150, 78, '마스크 끈 고리', 'start')}
      ${call(112, 146, 150, 122, '부드러운 아래쪽', 'start')}
      ${call(176, 164, 196, 182, '마우스피스', 'start')}`, '프리다이빙용 스노클'),
    '롱핀': () => svg([78, 150].map(x => `
      <path d="M${x - 20} 20 Q${x} 8 ${x + 20} 20 L${x + 22} 70 Q${x} 78 ${x - 22} 70 Z" class="ga-rub"/>
      <path d="M${x - 22} 70 L${x + 22} 70 L${x + 30} 186 Q${x} 196 ${x - 30} 186 Z" class="ga-blade"/>
      <path d="M${x - 22} 74 L${x - 30} 184 M${x + 22} 74 L${x + 30} 184" class="ga-rail"/>`).join('') + `
      ${call(168, 40, 204, 40, '풋포켓', 'start')}
      ${call(160, 120, 204, 110, '긴 블레이드', 'start')}
      ${call(179, 170, 204, 172, '옆 레일', 'start')}`, '프리다이빙용 롱핀 한 켤레'),
    '웻슈트': () => svg(`<g transform="translate(16 0) scale(0.92)">
      <path d="M94 12 Q118 12 120 38 Q120 52 112 56 L76 56 Q68 52 68 38 Q70 12 94 12 Z" class="ga-rub"/>
      <ellipse cx="94" cy="36" rx="13" ry="15" class="ga-hole"/>
      <path d="M68 56 L120 56 L148 70 L156 136 L140 138 L134 92 L128 92 L128 160 L60 160 L60 92 L54 92 L48 138 L32 136 L40 70 Z" class="ga-rub"/>
      <path d="M182 40 L262 40 L268 176 L234 176 L222 98 L210 176 L176 176 Z" class="ga-rub"/></g>
      <text x="103" y="190" class="ga-t" text-anchor="middle">후드 일체형 상의</text>
      <text x="221" y="190" class="ga-t" text-anchor="middle">하이웨이스트 하의</text>`, '프리다이빙용 투피스 웻슈트'),
    '웨이트 벨트(교육 후 조정)': () => svg(`
      <path d="M22 104 Q160 66 298 104 L298 128 Q160 90 22 128 Z" class="ga-rub"/>
      <rect x="84" y="80" width="30" height="36" rx="4" class="ga-lead" transform="rotate(-11 99 98)"/>
      <rect x="208" y="80" width="30" height="36" rx="4" class="ga-lead" transform="rotate(11 223 98)"/>
      <rect x="146" y="70" width="34" height="34" rx="4" class="ga-metal"/><rect x="156" y="78" width="14" height="18" rx="2" class="ga-hole"/>
      ${call(163, 72, 163, 30, '마르세유 버클: 당기면 풀림', 'middle')}
      ${call(56, 120, 64, 168, '고무 벨트', 'middle')}
      ${call(224, 114, 240, 168, '납 웨이트', 'middle')}`, '프리다이빙용 고무 웨이트 벨트'),
    '부이·다운라인': () => svg(`
      <rect x="0" y="56" width="${W}" height="${H - 56}" class="ga-water"/><line x1="0" y1="56" x2="${W}" y2="56" class="ga-surf"/>
      <ellipse cx="140" cy="54" rx="58" ry="14" class="ga-orange"/><ellipse cx="140" cy="50" rx="30" ry="6" style="fill:#fbbc75"/>
      <path d="M140 66 L140 176" class="ga-rope"/><rect x="130" y="176" width="20" height="14" rx="3" class="ga-lead"/>
      <g transform="translate(166 122)"><circle cx="0" cy="-22" r="6" class="ga-rub2"/><rect x="-6" y="-16" width="12" height="28" rx="6" class="ga-rub"/><path d="M-6 12 L6 12 L2 40 L-2 40 Z" class="ga-blade"/></g>
      <path d="M160 112 Q150 110 140 114" class="ga-coil"/>
      ${call(196, 48, 214, 26, '부이', 'start')}
      ${call(140, 140, 96, 140, '다운라인', 'end')}
      ${call(150, 184, 180, 186, '바닥 추', 'start')}
      ${call(172, 104, 214, 96, '랜야드', 'start')}`, '부이와 다운라인'),
    '랜야드': () => svg(`
      <path d="M220 8 L220 192" class="ga-rope"/>
      <rect x="206" y="78" width="28" height="44" rx="13" fill="none" stroke="#9aa0a6" stroke-width="5"/>
      <path d="M210 112 C 190 120, 196 132, 182 132 S 170 120, 160 132 S 148 144, 138 140 S 124 130, 116 144 S 104 156, 96 150" class="ga-coil"/>
      <rect x="62" y="140" width="40" height="22" rx="10" class="ga-rub"/>
      ${call(234, 92, 252, 60, '카라비너', 'start')}
      ${call(150, 136, 140, 70, '늘었다 줄었다 하는 줄', 'middle')}
      ${call(82, 162, 82, 186, '손목 고리', 'middle')}`, '다운라인에 연결하는 랜야드'),
    '다이브 컴퓨터(프리 모드)': () => svg(`
      <rect x="132" y="6" width="56" height="54" rx="10" class="ga-rub"/><rect x="132" y="140" width="56" height="54" rx="10" class="ga-rub"/>
      <circle cx="160" cy="100" r="56" class="ga-rub2"/><circle cx="160" cy="100" r="44" class="ga-screen"/>
      <text x="160" y="96" class="ga-lcd" text-anchor="middle">24.6m</text>
      <text x="160" y="114" class="ga-lcd2" text-anchor="middle">1:12 · 21°C</text>
      <text x="160" y="76" class="ga-lcd2" text-anchor="middle">FREE</text>
      ${call(186, 74, 232, 40, '프리 모드', 'start')}
      ${call(194, 112, 232, 150, '수심·시간', 'start')}
      ${call(126, 100, 92, 100, '수온', 'end')}`, '프리다이빙 모드가 있는 다이브 컴퓨터'),
    '라인 커터': () => svg(`
      <path d="M110 70 Q160 40 210 70 Q232 100 210 130 Q160 160 110 130 Q88 100 110 70 Z" class="ga-yellow"/>
      <path d="M160 70 L150 100 L170 100 Z" class="ga-hole"/>
      <path d="M152 96 L168 96" stroke="#9aa0a6" stroke-width="3"/>
      <circle cx="104" cy="100" r="9" class="ga-hole"/>
      ${call(160, 78, 160, 26, '홈에 줄을 걸고 당겨 자름', 'middle')}
      ${call(166, 98, 236, 172, '칼날은 안쪽', 'middle')}
      ${call(100, 106, 70, 172, '다는 구멍', 'middle')}`, '프리다이빙용 라인 커터'),
  },
};
export function gearArt(act, name) {
  const f = ART[act]?.[name];
  return f ? `<div class="gg-art">${f()}</div>` : '';
}
export const ART_SETS = ART;

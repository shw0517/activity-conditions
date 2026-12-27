// 배우기 도식. 직접 그린 설명 그림(도형·화살표·글자)이며 사진을 흉내 내지 않는다. 색은 CSS 변수.
// 수치가 들어간 그림은 원리(보일 법칙 등)만 보여 주고, 훈련 목표를 제시하지 않는다.
const W = 340, H = 210;
const svg = (body, label, h = H) => `<svg class="dg" viewBox="0 0 ${W} ${h}" role="img" aria-label="${label}">
  <defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="dg-ah"/></marker>
  <marker id="arA" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="dg-aha"/></marker></defs>${body}</svg>`;
const t = (x, y, s, cls = 'dg-t', a = 'middle') => `<text x="${x}" y="${y}" class="${cls}" text-anchor="${a}">${s}</text>`;
const water = (y = 40) => `<rect x="0" y="${y}" width="${W}" height="${H - y}" class="dg-water"/><line x1="0" y1="${y}" x2="${W}" y2="${y}" class="dg-surface"/>`;
// 다이버(도식): 몸통 캡슐 + 머리 원 + 핀 삼각형. 각도 deg 로 돌린다.
const diver = (x, y, deg = 90, s = 1) => `<g transform="translate(${x} ${y}) rotate(${deg}) scale(${s})" class="dg-diver">
  <circle cx="0" cy="-20" r="6"/><rect x="-6" y="-14" width="12" height="26" rx="6"/><path d="M-6 12 L6 12 L0 34 Z" class="dg-fin"/></g>`;

export const DIAGRAMS = {
  'equalize-ear': () => svg(`
    <rect x="18" y="70" width="80" height="28" rx="6" class="dg-box"/>${t(58, 89, '외이도')}
    <line x1="100" y1="58" x2="100" y2="112" class="dg-strong"/>${t(100, 128, '고막')}
    <rect x="104" y="58" width="74" height="54" rx="10" class="dg-box2"/>${t(141, 89, '중이(공기)')}
    <path d="M160 112 Q170 150 230 160" class="dg-tube"/>${t(160, 186, '유스타키오관', 'dg-s')}
    <rect x="232" y="146" width="90" height="34" rx="8" class="dg-box"/>${t(277, 168, '코·목 안쪽')}
    <line x1="40" y1="34" x2="94" y2="66" class="dg-press" marker-end="url(#arA)"/>${t(14, 26, '수압이 고막을 밈', 'dg-s', 'start')}
    <path d="M250 146 Q205 150 168 118" class="dg-air" marker-end="url(#ar)"/>${t(262, 112, '공기를 보내 압력 맞춤', 'dg-s')}
    ${t(170, 200, '중이 압력을 바깥 수압에 맞추면 고막이 제자리로 돌아옵니다', 'dg-cap')}`, '이퀄라이징: 유스타키오관으로 공기를 보내 중이 압력을 맞춤', 210),

  'boyle-lungs': () => svg(`${water(34)}
    ${[[0, 1, 1], [10, 2, 1 / 2], [20, 3, 1 / 3], [30, 4, 1 / 4]].map(([d, atm, v], k) => {
      const x = 48 + k * 82, w = 54 * Math.sqrt(v), h = 90 * Math.sqrt(v);
      return `<rect x="${x - w / 2}" y="${150 - h}" width="${w}" height="${h}" rx="${Math.min(w, h) / 3}" class="dg-lung"/>
        ${t(x, 172, `${d}m`)}${t(x, 188, `${atm}기압`, 'dg-s')}${t(x, 204, `부피 ${Math.round(v * 100)}%`, 'dg-s')}`; }).join('')}
    ${t(170, 22, '같은 공기라도 깊이 갈수록 압력이 커져 부피가 줄어듭니다(보일 법칙)', 'dg-cap')}`, '수심별 폐 부피: 0m 100%, 10m 50%, 20m 33%, 30m 25%', 214),

  'valsalva-frenzel': () => svg(`
    <line x1="170" y1="14" x2="170" y2="196" class="dg-div"/>
    ${t(85, 22, '발살바', 'dg-h')}${t(255, 22, '프렌젤', 'dg-h')}
    <rect x="45" y="120" width="80" height="60" rx="14" class="dg-box2"/>${t(85, 154, '가슴(폐)')}
    <rect x="62" y="44" width="46" height="30" rx="8" class="dg-box"/>${t(85, 63, '코 막음')}
    <line x1="85" y1="118" x2="85" y2="80" class="dg-air" marker-end="url(#ar)"/>${t(85, 104, '가슴으로 밀기', 'dg-s')}
    <rect x="215" y="120" width="80" height="60" rx="14" class="dg-box"/>${t(255, 148, '가슴은 쉼')}${t(255, 164, '(성문 닫힘)', 'dg-s')}
    <rect x="215" y="74" width="80" height="34" rx="10" class="dg-box2"/>${t(255, 95, '입·목 안 공기')}
    <path d="M222 112 Q255 98 288 112" class="dg-strong"/>${t(255, 122, '혀 뒤쪽을 피스톤처럼', 'dg-s')}
    <line x1="255" y1="72" x2="255" y2="44" class="dg-air" marker-end="url(#ar)"/>${t(255, 38, '코 막음 → 귀로', 'dg-s')}
    ${t(170, 204, '방법은 강사에게 직접 배우십시오', 'dg-cap')}`, '발살바와 프렌젤의 차이', 210),

  'duck-dive': () => svg(`${water(70)}
    ${diver(70, 62, 90)}${t(70, 40, '① 수면에 엎드림')}
    <line x1="112" y1="62" x2="140" y2="62" class="dg-air" marker-end="url(#ar)"/>
    ${diver(180, 88, 180, 0.95)}${t(180, 40, '② 상체를 아래로 꺾음')}
    <line x1="222" y1="62" x2="250" y2="62" class="dg-air" marker-end="url(#ar)"/>
    ${diver(290, 110, 180)}${t(290, 40, '③ 다리를 세워 들어감')}
    <line x1="290" y1="150" x2="290" y2="196" class="dg-air" marker-end="url(#ar)"/>
    ${t(170, 206, '다리 무게로 힘 안 들이고 수직으로 내려갑니다', 'dg-cap')}`, '덕다이브 순서', 212),

  'freefall': () => svg(`${water(24)}
    <line x1="60" y1="30" x2="60" y2="196" class="dg-rope"/>
    <rect x="80" y="30" width="250" height="50" class="dg-zone1"/>${t(205, 60, '핀킥으로 내려감(뜨는 힘이 큼)', 'dg-s')}
    <rect x="80" y="80" width="250" height="40" class="dg-zone2"/>${t(205, 104, '중성 부력 구간', 'dg-s')}
    <rect x="80" y="120" width="250" height="76" class="dg-zone3"/>${t(205, 160, '프리폴: 멈추고 가라앉음(가라앉는 힘이 큼)', 'dg-s')}
    ${diver(60, 150, 180, 0.8)}
    ${t(170, 16, '깊어질수록 폐·슈트가 눌려 부력이 줄어듭니다. 구간 깊이는 사람마다 다릅니다', 'dg-cap')}`, '프리폴: 수심에 따라 부력이 바뀌는 구간', 204),

  'recovery-breath': () => svg(`
    ${['수면 도착', '회복 호흡', '회복 호흡', '회복 호흡', 'OK 신호', '버디가 지켜봄'].map((s, k) => {
      const x = 30 + k * 56, y = 90;
      return `<circle cx="${x}" cy="${y}" r="20" class="${k >= 1 && k <= 3 ? 'dg-box2' : 'dg-box'}"/>${t(x, y + 5, k >= 1 && k <= 3 ? `${k}` : k === 0 ? '↑' : k === 4 ? 'OK' : '30초', 'dg-h')}
        ${t(x, y + 42, s, 'dg-s')}${k < 5 ? `<line x1="${x + 22}" y1="${y}" x2="${x + 34}" y2="${y}" class="dg-air" marker-end="url(#ar)"/>` : ''}`; }).join('')}
    ${t(170, 40, '짧게 내쉬고 빠르게 크게 들이쉰 뒤 잠깐 머금는 호흡', 'dg-cap')}
    ${t(170, 176, '수면에 올라와서도 블랙아웃이 올 수 있어 버디가 계속 지켜봅니다', 'dg-cap')}`, '회복 호흡과 수면 프로토콜 순서', 190),

  'one-up-one-down': () => svg(`${water(56)}
    <ellipse cx="170" cy="56" rx="26" ry="10" class="dg-buoy"/>${t(170, 40, '부이')}
    <line x1="170" y1="66" x2="170" y2="200" class="dg-rope"/>
    ${diver(130, 70, 90, 0.9)}${t(92, 98, '수면에서 지켜봄', 'dg-s')}
    ${diver(204, 160, 180, 0.9)}${t(262, 168, '한 명만 들어감', 'dg-s')}
    <path d="M140 84 Q170 120 196 140" class="dg-eye" marker-end="url(#ar)"/>
    ${t(170, 18, '원업원다운: 한 사람이 잠수하면 다른 한 사람은 반드시 수면에 있습니다', 'dg-cap')}`, '원업원다운', 206),

  'buddy-watch': () => svg(`${water(40)}
    <line x1="120" y1="40" x2="120" y2="200" class="dg-rope"/>
    ${diver(120, 170, 0, 0.8)}<line x1="140" y1="170" x2="140" y2="130" class="dg-air" marker-end="url(#ar)"/>${t(168, 150, '올라오는 중', 'dg-s', 'start')}
    ${diver(70, 56, 90, 0.8)}${t(70, 30, '버디')}
    <path d="M86 66 Q105 110 116 150" class="dg-eye" marker-end="url(#ar)"/>
    <rect x="200" y="70" width="130" height="92" rx="10" class="dg-box"/>
    ${t(265, 92, '보는 것', 'dg-h')}${t(265, 112, '얼굴·눈·손 움직임', 'dg-s')}${t(265, 130, '올라오는 속도', 'dg-s')}${t(265, 148, '수면 후 30초 이상', 'dg-s')}
    ${t(170, 18, '버디는 올라오는 동안과 수면에 닿은 뒤까지 눈을 떼지 않습니다', 'dg-cap')}`, '버디가 지켜보는 것', 206),

  'lanyard-buoy': () => svg(`${water(46)}
    <ellipse cx="150" cy="46" rx="30" ry="11" class="dg-buoy"/>${t(150, 30, '부이')}
    <line x1="150" y1="57" x2="150" y2="186" class="dg-rope"/>${t(160, 120, '다운라인', 'dg-s', 'start')}
    <rect x="132" y="186" width="36" height="12" class="dg-weight"/>${t(190, 196, '바닥 추', 'dg-s', 'start')}
    ${diver(110, 140, 180, 0.8)}
    <path d="M110 160 Q130 166 150 150" class="dg-lanyard"/>${t(70, 178, '랜야드(손목·발목 ↔ 줄)', 'dg-s')}
    ${t(170, 18, '줄에 몸을 묶어 깊은 곳에서 떠내려가지 않고 끌어 올릴 수 있게 합니다', 'dg-cap')}`, '부이, 다운라인, 랜야드', 204),

  'breath-cycle': () => svg(`
    <rect x="30" y="70" width="90" height="34" rx="6" class="dg-box2"/>${t(75, 92, '들숨')}
    <rect x="124" y="70" width="180" height="34" rx="6" class="dg-box"/>${t(214, 92, '내쉼(더 길고 느리게)')}
    ${t(170, 50, '편안한 호흡: 내쉬는 시간을 들이쉬는 시간보다 길게', 'dg-cap')}
    <rect x="30" y="130" width="274" height="40" rx="8" class="dg-warn"/>${t(167, 155, '과호흡(빠르고 깊게 몰아쉬기)은 블랙아웃 위험을 키웁니다')}`, '호흡 준비 리듬과 과호흡 경고', 186),
};
export const diagram = id => (DIAGRAMS[id] ? `<figure class="diagram">${DIAGRAMS[id]()}</figure>` : '');

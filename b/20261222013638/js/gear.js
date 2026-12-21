// 내 장비: 종류별 사양 칸. 계산기 기본값, 판정 기준, 기록에 불려 쓰인다. 이 기기(브라우저)에만 저장.
// presets: 공개 목록이 없는 장비(슈트·핀 등)는 자주 쓰는 값을 눌러 고른다.
const SUITS = [1.5, 3, 5, 7].map(t => ({ label: `${t}mm`, name: `슈트 ${t}mm`, specs: { thick_mm: t } }));
export const GEAR_TYPES = {
  astrophoto: [
    // 별 사진은 바디만큼 렌즈가 중요하다. 카메라를 넣을 때 렌즈를 같은 칸에서 함께 넣는다(pair).
    { id: 'camera', name: '카메라 바디 + 렌즈', specs: [['pitch_um', '화소 크기', '㎛'], ['crop', '크롭 배율', '']], pair: 'lens' },
    { id: 'lens', name: '렌즈만 추가', specs: [['focal', '초점 거리', 'mm'], ['aperture', '최대 조리개', 'F']] },
    { id: 'tracker', name: '적도의(별 추적기)', specs: [['payload_kg', '적재 무게', 'kg']] },
    { id: 'other', name: '기타(삼각대·열선 등)', specs: [] },
  ],
  drone: [
    { id: 'drone', name: '기체', specs: [['wind_ms', '최대 풍속 저항', 'm/s'], ['flight_min', '비행 시간', '분'], ['speed_ms', '순항 속도', 'm/s'], ['mass_g', '무게', 'g']] },
    { id: 'other', name: '기타', specs: [] },
  ],
  diving: [
    { id: 'suit', name: '슈트', specs: [['thick_mm', '두께', 'mm']], presets: SUITS },
    { id: 'fins', name: '핀', specs: [], presets: ['롱핀(카본)', '롱핀(파이버·플라스틱)', '모노핀', '숏핀'].map(n => ({ label: n, name: n })) },
    { id: 'computer', name: '다이브 컴퓨터', specs: [] },
    { id: 'other', name: '기타(마스크·웨이트·부이)', specs: [] },
  ],
  scuba: [
    { id: 'suit', name: '슈트', specs: [['thick_mm', '두께', 'mm']], presets: [...SUITS, { label: '드라이슈트', name: '드라이슈트', specs: {} }] },
    { id: 'tank', name: '탱크', specs: [['size_L', '용량', 'L']], presets: [10, 12, 15].map(l => ({ label: `${l}L`, name: `탱크 ${l}L`, specs: { size_L: l } })) },
    { id: 'regulator', name: '호흡기', specs: [] },
    { id: 'computer', name: '다이브 컴퓨터', specs: [] },
    { id: 'other', name: '기타', specs: [] },
  ],
  aviation: [
    { id: 'aircraft', name: '항공기', specs: [['xwind_kt', '최대 시연 측풍', 'kt'], ['cruise_kt', '순항 속도', 'kt']] },
  ],
  skydive: [
    { id: 'canopy', name: '캐노피', specs: [['size_sqft', '크기', 'sq ft'], ['exit_lb', '이탈 무게(장비 포함)', 'lb']] },
    { id: 'other', name: '기타(리그·고도계)', specs: [] },
  ],
  paraglide: [
    { id: 'wing', name: '글라이더', specs: [['glide', '활공비', '']], presets: ['EN-A', 'EN-B', 'EN-C', 'EN-D'].map(n => ({ label: n, name: `글라이더 ${n}` })) },
    { id: 'other', name: '기타(하네스·예비 낙하산)', specs: [] },
  ],
  surf: [
    { id: 'board', name: '보드', specs: [['length_ft', '길이', 'ft'], ['volume_L', '부피', 'L']], presets: [['롱보드', 9], ['펀보드', 7.5], ['숏보드', 6]].map(([n, l]) => ({ label: n, name: n, specs: { length_ft: l } })) },
    { id: 'suit', name: '웻슈트', specs: [['thick_mm', '두께', 'mm']], presets: SUITS },
  ],
  camping: [
    { id: 'bag', name: '침낭', specs: [['comfort_c', '컴포트 온도', '°C']] },
    { id: 'mat', name: '매트', specs: [['r_value', 'R값', '']] },
    { id: 'other', name: '기타(텐트·난방)', specs: [] },
  ],
  _: [{ id: 'other', name: '장비', specs: [] }],
};
export const typesOf = act => GEAR_TYPES[act] || GEAR_TYPES._;

const KEY = act => `ac:gear2:${act}`;
export function myGear(act) { try { return JSON.parse(localStorage.getItem(KEY(act))) || []; } catch { return []; } }
export function saveGear(act, list) { try { localStorage.setItem(KEY(act), JSON.stringify(list)); } catch { /* 저장 실패 */ } }
// 종류별 대표 장비(맨 먼저 등록한 것). 사양 숫자만 돌려준다.
export function spec(act, type, key) {
  const g = myGear(act).find(x => x.type === type && x.specs?.[key] != null && x.specs[key] !== '');
  return g ? { value: +g.specs[key], name: g.name } : null;
}
export const overdue = g => g.checked && (Date.now() - new Date(g.checked).getTime()) > 365 * 864e5;

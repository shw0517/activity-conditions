// 내 장비: 종류별 사양 칸. 계산기 기본값, 판정 기준, 기록에 불려 쓰인다. 이 기기(브라우저)에만 저장.
export const GEAR_TYPES = {
  astrophoto: [
    { id: 'camera', name: '카메라', specs: [['pitch_um', '화소 크기', '㎛'], ['crop', '크롭 배율', '']] },
    { id: 'lens', name: '렌즈', specs: [['focal', '초점 거리', 'mm'], ['aperture', '최대 조리개', 'F']] },
    { id: 'other', name: '기타(삼각대·열선 등)', specs: [] },
  ],
  drone: [
    { id: 'drone', name: '기체', specs: [['wind_ms', '최대 풍속 저항', 'm/s'], ['flight_min', '비행 시간', '분'], ['speed_ms', '순항 속도', 'm/s'], ['mass_g', '무게', 'g']] },
    { id: 'other', name: '기타', specs: [] },
  ],
  diving: [
    { id: 'suit', name: '슈트', specs: [['thick_mm', '두께', 'mm']] },
    { id: 'computer', name: '다이브 컴퓨터', specs: [] },
    { id: 'fins', name: '핀', specs: [] },
    { id: 'other', name: '기타(마스크·웨이트·부이)', specs: [] },
  ],
  scuba: [
    { id: 'suit', name: '슈트', specs: [['thick_mm', '두께', 'mm']] },
    { id: 'tank', name: '탱크', specs: [['size_L', '용량', 'L']] },
    { id: 'regulator', name: '호흡기', specs: [] },
    { id: 'computer', name: '다이브 컴퓨터', specs: [] },
    { id: 'other', name: '기타', specs: [] },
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

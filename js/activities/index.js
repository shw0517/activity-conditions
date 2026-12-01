// 활동 목록. 종목은 빼지 않는다. 아직 기준을 안 만든 종목은 "준비 중"으로 보인다.
// 새 종목은 diving.js 처럼 파일 하나를 만들어 여기 넣으면 엔진과 화면이 그대로 받는다.
// icon 은 Phosphor 아이콘 이름이다(vendor/phosphor, MIT).
import diving from './diving.js?v=20261201162904';
import astrophoto from './astrophoto.js?v=20261201162904';

const planned = (id, name, icon, note) => ({ id, name, short: name, icon, ready: false, note });

export const ACTIVITIES = [
  diving,
  astrophoto,
  planned('drone', '드론', 'drone', '고도별 바람·돌풍·비행 제한 구역'),
  planned('skydive', '스카이다이빙', 'parachute', '고층 바람·구름 높이·낙하 지점'),
  planned('aviation', '경비행기', 'airplane-tilt', '항공 기상(METAR·TAF)·측풍·구름 높이'),
  planned('surf', '서핑', 'waves', '너울 방향·주기·조석·바람 방향'),
  planned('paraglide', '패러글라이딩', 'wind', '바람 방향·열기류·구름 높이'),
  planned('hike', '등산', 'mountains', '산 위 기온·바람·뇌우'),
  planned('fishing', '낚시', 'fish', '조석·물때·바람·수온'),
  planned('camping', '캠핑', 'tent', '밤 기온·비·바람'),
];

export const activityById = id => ACTIVITIES.find(a => a.id === id) || null;

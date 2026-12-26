// 활동 목록. 종목은 빼지 않는다. 아직 기준을 안 만든 종목은 "준비 중"으로 보인다.
// 새 종목은 diving.js 처럼 파일 하나를 만들어 여기 넣으면 엔진과 화면이 그대로 받는다.
// icon 은 Phosphor 아이콘 이름이다(vendor/phosphor, MIT).
import diving from './diving.js?v=20261227001111';
import scuba from './scuba.js?v=20261227001111';
import astrophoto from './astrophoto.js?v=20261227001111';

import { drone, skydive, aviation, surf, paraglide, hike, fishing, camping } from './more.js?v=20261227001111';
import { SCENIC } from './scenic.js?v=20261227001111';   // 구경 판정(새 지도 장소용, 12-20) — 목록엔 안 넣고 id 로만 찾음

// 10종목 모두 조건 판정이 돈다. note 는 무엇을 보는지 한 줄.
const withNote = (a, note) => ({ ...a, note });
export const ACTIVITIES = [
  diving,
  withNote(scuba, '프리다이빙과 같은 관문, 스쿠버 기준은 조정 예정'),
  astrophoto,
  withNote(drone, '고도별 바람·돌풍·시정, 일광'),
  withNote(skydive, '낮은 구름, 상층 바람, 지상풍'),
  withNote(aviation, '시정·낮은 구름·바람(공식 기상 확인 필수)'),
  withNote(surf, '너울 높이·주기·방향, 바람'),
  withNote(paraglide, '이륙장 바람, 상층 바람, 열기류'),
  withNote(hike, '비·눈·뇌우, 돌풍, 체감온도'),
  withNote(fishing, '파도·바람, 조위, 수온'),
  withNote(camping, '밤 기온·결로, 돌풍, 비'),
];

export const activityById = id => ACTIVITIES.find(a => a.id === id) || SCENIC.find(a => a.id === id) || null;

// 활동 허브: 활동마다 대분류(칸)와 그 안에 들어갈 내용. 지금은 뼈대이며 사용자 점검용이다.
// ready: 이미 돌아가는 칸. items: 들어갈 내용(계획). name/desc 는 활동마다 바꿀 수 있다.
export const SECTIONS = [
  { id: 'conditions', name: '조건', icon: 'cloud-sun', desc: '지금과 7일 예보, 장소별 판정' },
  { id: 'spots', name: '장소', icon: 'map-pin', desc: '추천 장소와 내 장소' },
  { id: 'gear', name: '장비', icon: 'backpack', desc: '장비 정보와 내 장비' },
  { id: 'sim', name: '계산·시뮬레이션', icon: 'calculator', desc: '조건을 넣어 미리 보기' },
  { id: 'log', name: '내 기록', icon: 'notebook', desc: '내 활동 기록과 그날 조건' },
  { id: 'reports', name: '현장 제보', icon: 'chat-circle-text', desc: '지금 현장 상황 공유' },
  { id: 'safety', name: '안전·규정', icon: 'first-aid-kit', desc: '안전 수칙과 지켜야 할 규정' },
  { id: 'learn', name: '배우기', icon: 'book-open', desc: '기초 지식, 용어, 자격' },
];

const REPORTS = ['현장에서 버튼 3번으로 지금 상태 남기기(장소 단위로만 공개)', '사진 한 장 첨부', '최근 제보를 추정과 나란히 보기'];

export const HUB = {
  diving: {
    conditions: { ready: true },
    spots: { name: '다이빙 포인트', items: ['포인트별 수심, 바닥 재질(모래·암반·산호), 열린 방향', '입수 방법(비치·보트), 주변 다이빙 숍', '내가 간 포인트 모아 보기'] },
    gear: { items: ['수온별 슈트 두께 참고(처방 아님, 다른 사람 기록 기준)', '핀·마스크·웨이트·다이브 컴퓨터 종류', '내 장비 목록과 마지막 점검일'] },
    sim: { items: ['수심별 수온·압력 미리 보기', '유속과 핀킥 속도로 밀리는 거리 계산', '조석 정조 시간 찾기'] },
    log: { name: '다이브 로그', items: ['날짜·포인트·최대 수심·잠수 시간·수온·시야', '그날 조건(파도·바람·조석) 자동 첨부', '다이브 컴퓨터 기록 가져오기'] },
    reports: { items: ['지금 시야·파도·조류 제보', ...REPORTS.slice(1)] },
    safety: { items: ['버디 수칙과 블랙아웃·삼바 대처', '감압 기초(스쿠버)', '비상 연락처와 가까운 고압 챔버'] },
    learn: { items: ['자격 단체와 레벨', '이퀄라이징 기초', '용어 사전'] },
  },
  scuba: {
    spots: { name: '다이빙 포인트', items: ['포인트별 수심, 바닥, 입수 방법', '내 포인트'] },
    gear: { items: ['BCD·호흡기·탱크·다이브 컴퓨터', '내 장비와 점검일(호흡기 오버홀 등)'] },
    sim: { items: ['공기 소모량(SAC)', '나이트록스 최대 운용 수심'] },
    log: { name: '다이브 로그', items: ['수심·시간·공기 사용량', '그날 조건 자동 첨부'] },
    reports: { items: REPORTS },
    safety: { items: ['감압과 안전 정지', '버디 점검 순서'] },
    learn: { items: ['자격 단계(오픈워터·어드밴스드 등)', '용어'] },
  },
  astrophoto: {
    conditions: { ready: true },
    spots: { name: '촬영지', items: ['어두운 곳(불빛 지도), 고도, 지평선 트인 방향', '접근로·주차·출입 가능 여부', '내 촬영지'] },
    gear: { items: ['카메라·렌즈별 별이 점으로 찍히는 최대 노출 시간', '삼각대·적도의·렌즈 열선', '내 장비(카메라·렌즈) 등록'] },
    sim: { items: ['3D 하늘·카메라 보기(상세 화면에 있음)', '노출 계산(조리개·ISO·셔터)', '은하수 구도 미리 보기, 타임랩스 시간 계산'] },
    log: { name: '촬영 기록', items: ['날짜·장소·설정·결과 사진', '그날 하늘 조건(구름·달·습도) 자동 첨부'] },
    reports: { items: ['지금 구름이 걷혔는지, 하늘 밝기 제보', ...REPORTS.slice(1)] },
    safety: { items: ['야간 산길·추위·야생동물', '사유지·국립공원 출입 규정'] },
    learn: { items: ['은하수 시즌과 시간대', '박명·달·광해 읽는 법', '기초 촬영 설정'] },
  },
  drone: {
    conditions: { items: ['고도별 바람·돌풍, 비, 시정', '기체가 견디는 풍속과 비교한 판정'] },
    spots: { name: '비행 장소', items: ['비행 가능한 곳과 경치 좋은 곳', '내 비행 장소'] },
    gear: { name: '기체', items: ['모델별 무게·최대 풍속 저항·비행 시간', '내 기체 등록(판정에 반영)', '배터리 관리'] },
    sim: { items: ['그날 바람 속 3D 비행 시뮬레이션', '바람에 따른 배터리 소모 추정'] },
    log: { name: '비행 기록', items: ['날짜·장소·비행 시간·고도', '그날 바람 자동 첨부'] },
    reports: { items: REPORTS },
    safety: { name: '비행 규정', items: ['비행 금지·제한 구역 지도', '고도 제한·신고·자격(나라별)', '사람·건물 거리 규정'] },
    learn: { items: ['조종 자격과 교육', '촬영 기초'] },
  },
  skydive: {
    conditions: { items: ['고층 바람, 구름 높이', '착륙장 지상풍'] },
    spots: { name: '드롭존', items: ['드롭존 목록과 운영 정보'] },
    gear: { items: ['캐노피·리그·고도계', '내 장비와 리팩 날짜'] },
    sim: { items: ['낙하 궤적과 캐노피 표류 계산', '이탈 지점 추정'] },
    log: { name: '점프 기록', items: ['점프 번호·고도·드롭존', '그날 바람 자동 첨부'] },
    reports: { items: REPORTS },
    safety: { items: ['장비 점검 순서', '비상 절차'] },
    learn: { items: ['라이선스 단계', '용어'] },
  },
  aviation: {
    conditions: { name: '항공 기상', items: ['METAR·TAF 읽기 쉽게', '측풍·구름 높이·시정 판정'] },
    spots: { name: '비행장', items: ['비행장·활주로 방향과 길이'] },
    gear: { name: '항공기', items: ['기종별 성능(측풍 한계 등)', '내 기종 등록'] },
    sim: { items: ['측풍 성분 계산', '이착륙 거리 추정'] },
    log: { name: '비행 기록', items: ['비행 시간·구간', '그날 기상 자동 첨부'] },
    reports: { items: REPORTS },
    safety: { name: '공역·규정', items: ['공역과 NOTAM', '비행 계획 절차'] },
    learn: { items: ['자격(PPL 등) 단계', '항공 기상 기초'] },
  },
  surf: {
    conditions: { items: ['너울 방향·주기·높이, 바람 방향', '조석'] },
    spots: { name: '서핑 스팟', items: ['스팟별 열린 방향과 바닥(모래·리프)', '내 스팟'] },
    gear: { items: ['보드 종류·길이', '수온별 웻슈트'] },
    sim: { items: ['너울이 해변에 닿는 시간 계산', '스팟별 파도 크기 추정'] },
    log: { name: '서핑 기록', items: ['날짜·스팟·파도·만족도', '그날 조건 자동 첨부'] },
    reports: { items: REPORTS },
    safety: { items: ['이안류 알아보기', '서핑 에티켓'] },
    learn: { items: ['파도 읽는 법', '용어'] },
  },
  paraglide: {
    conditions: { items: ['바람 방향·세기, 열기류 지수', '구름 높이'] },
    spots: { name: '이륙장', items: ['이륙장 방향과 고도', '착륙장'] },
    gear: { name: '글라이더', items: ['등급별 글라이더', '내 장비'] },
    sim: { items: ['활공 거리 계산', '열기류 시간대'] },
    log: { name: '비행 기록', items: ['비행 시간·거리·최고 고도'] },
    reports: { items: REPORTS },
    safety: { items: ['기상 급변 신호', '비상 착륙'] },
    learn: { items: ['자격 단계', '기상 기초'] },
  },
  hike: {
    conditions: { items: ['산 위 기온·바람·뇌우', '일출·일몰'] },
    spots: { name: '산·코스', items: ['코스별 거리·고도', '내 코스'] },
    gear: { items: ['계절별 준비물', '내 장비'] },
    sim: { items: ['일몰 전 하산 시간 계산', '고도에 따른 기온 추정'] },
    log: { name: '산행 기록', items: ['날짜·코스·시간'] },
    reports: { items: REPORTS },
    safety: { items: ['뇌우·저체온·탈수', '입산 통제 정보'] },
    learn: { items: ['지도·나침반 기초'] },
  },
  fishing: {
    conditions: { items: ['물때·조석, 바람·파도, 수온'] },
    spots: { name: '낚시 포인트', items: ['갯바위·방파제·선상 포인트', '내 포인트'] },
    gear: { name: '채비', items: ['어종별 채비', '내 장비'] },
    sim: { items: ['물때 계산', '수온 변화 추세'] },
    log: { name: '조과 기록', items: ['날짜·포인트·어종·크기', '그날 조건 자동 첨부'] },
    reports: { items: REPORTS },
    safety: { items: ['갯바위 안전, 구명조끼', '금어기·금지 구역'] },
    learn: { items: ['어종 도감', '물때 읽는 법'] },
  },
  camping: {
    conditions: { items: ['밤 기온·비·바람', '이슬·결로'] },
    spots: { name: '캠핑장', items: ['캠핑장·노지 정보', '내 캠핑장'] },
    gear: { items: ['계절별 준비물', '내 장비'] },
    sim: { items: ['밤 최저 기온과 침낭 보온 비교', '결로 가능성'] },
    log: { name: '캠핑 기록', items: ['날짜·장소·날씨'] },
    reports: { items: REPORTS },
    safety: { items: ['일산화탄소·화재', '강풍 대비'] },
    learn: { items: ['캠핑 기초'] },
  },
};

// 조건(판정), 내 기록, 장비(내 장비), 계산, 현장 제보는 모든 종목에서 쓸 수 있다. 배우기·안전은 글이 들어오면 쓸 수 있다.
const READY = new Set(['conditions', 'log', 'gear', 'sim', 'reports', 'spots', 'learn', 'safety']);
export function sectionsOf(actId) {
  const h = HUB[actId] || {};
  return SECTIONS.map(s => ({ ...s, ...(h[s.id] || {}), id: s.id, icon: s.icon, ready: READY.has(s.id) }));
}

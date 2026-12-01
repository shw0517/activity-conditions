// 미리 넣은 장소. 좌표는 대략이다(지도에서 어림한 값). 나중에 사용자가 직접 고친다.
// kinds: 이 장소에서 의미 있는 활동. 바다 자료가 필요한 활동은 sea:true 인 곳에서만 계산한다.
export const PLACES = [
  { id: 'jeju-munseom', name: '제주 서귀포 문섬', region: '한국', lat: 33.227, lon: 126.568, sea: true },
  { id: 'jeju-hwasun', name: '제주 화순 금모래', region: '한국', lat: 33.236, lon: 126.334, sea: true },
  { id: 'anbandegi', name: '강릉 안반데기', region: '한국', lat: 37.627, lon: 128.742, sea: false },
  { id: 'moalboal', name: '세부 모알보알', region: '필리핀', lat: 9.948, lon: 123.366, sea: true },
  { id: 'balicasag', name: '보홀 발리카삭', region: '필리핀', lat: 9.517, lon: 123.683, sea: true },
  { id: 'tulamben', name: '발리 툴람벤', region: '인도네시아', lat: -8.275, lon: 115.593, sea: true },
  { id: 'kohtao', name: '꼬따오', region: '태국', lat: 10.095, lon: 99.825, sea: true },
];

export function placeById(id) {
  return PLACES.find(p => p.id === id) || null;
}

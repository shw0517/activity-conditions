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

// 지도에서 찍은 지점은 "pt:위도,경도" 로 주소에 담는다. 바다인지는 자료를 받아 봐야 안다(sea: undefined).
export const pointId = (lat, lon) => `pt:${lat.toFixed(4)},${lon.toFixed(4)}`;

export function placeById(id) {
  if (id?.startsWith('pt:')) {
    const [lat, lon] = id.slice(3).split(',').map(Number);
    if (!isFinite(lat) || !isFinite(lon)) return null;
    const ns = lat >= 0 ? `북위 ${lat.toFixed(3)}` : `남위 ${(-lat).toFixed(3)}`;
    const ew = lon >= 0 ? `동경 ${lon.toFixed(3)}` : `서경 ${(-lon).toFixed(3)}`;
    return { id, name: '지도에서 고른 지점', region: `${ns}, ${ew}`, lat, lon, sea: undefined, custom: true };
  }
  return PLACES.find(p => p.id === id) || null;
}

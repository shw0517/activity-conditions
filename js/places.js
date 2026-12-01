// 미리 넣은 장소. 좌표는 대략이다(지도에서 어림한 값). 나중에 사용자가 직접 고친다.
// kinds: 이 장소에서 의미 있는 활동. 바다 자료가 필요한 활동은 sea:true 인 곳에서만 계산한다.
export const PLACES = [
  { id: 'jeju-munseom', name: '제주 서귀포 문섬', region: '한국', area: '제주 서귀포', lat: 33.227, lon: 126.568, sea: true, acts: ['diving', 'fishing'] },
  { id: 'jeju-hwasun', name: '제주 화순 금모래', region: '한국', area: '제주 서귀포', lat: 33.236, lon: 126.334, sea: true, acts: ['diving', 'astrophoto', 'surf'] },
  { id: 'anbandegi', name: '강릉 안반데기', region: '한국', area: '강원 강릉', lat: 37.627, lon: 128.742, sea: false, acts: ['astrophoto', 'camping', 'drone'] },
  { id: 'moalboal', name: '세부 모알보알', region: '필리핀', area: '세부', lat: 9.948, lon: 123.366, sea: true, acts: ['diving'] },
  { id: 'balicasag', name: '보홀 발리카삭', region: '필리핀', area: '보홀', lat: 9.517, lon: 123.683, sea: true, acts: ['diving'] },
  { id: 'tulamben', name: '발리 툴람벤', region: '인도네시아', area: '발리', lat: -8.275, lon: 115.593, sea: true, acts: ['diving'] },
  { id: 'kohtao', name: '꼬따오', region: '태국', area: '수랏타니', lat: 10.095, lon: 99.825, sea: true, acts: ['diving'] },
];

// 지도에서 찍은 지점은 "pt:위도,경도" 로 주소에 담는다. 바다인지는 자료를 받아 봐야 안다(sea: undefined).
export const pointId = (lat, lon) => `pt:${lat.toFixed(4)},${lon.toFixed(4)}`;

// 추천 장소(data/spots.json)를 합친다. acts 가 있으면 목록에서는 그 종목에만 보인다.
// 주의: 좌표 일부는 OpenStreetMap(ODbL, 동일조건) 출처다. 상업 전환 전에 다른 출처로 바꾼다.
export async function loadSpots(ver) {
  try {
    const r = await fetch(`data/spots.json?v=${ver}`); if (!r.ok) return;
    const list = await r.json(), have = new Set(PLACES.map(p => p.id));
    // 기본 장소와 1km 안에 겹치면 건너뛴다(같은 곳 중복 방지)
    const near = x => PLACES.some(p => Math.abs(p.lat - x.lat) < 0.01 && Math.abs(p.lon - x.lon) < 0.012);
    for (const x of list) if (!have.has(x.id) && !near(x)) PLACES.push({ id: x.id, name: x.name, region: x.region, area: x.area, lat: x.lat, lon: x.lon, sea: !!x.sea, acts: x.acts, note: x.note, src: x.src, rules: x.rules, actsSrc: x.acts_src });
  } catch { /* 없으면 기본 장소만 */ }
}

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

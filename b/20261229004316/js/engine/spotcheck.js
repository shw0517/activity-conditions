// 지도에서 아무 데나 찍은 지점(등록 장소가 아닌 곳)을 어떻게 판정할지.
// 날씨가 좋다고 "적합"을 띄우면, 그곳에서 해도 되는지·할 만한 곳인지까지 좋다는 뜻으로 읽힌다. 그래서:
// 1) 땅에서만 하는 종목을 바다 위에서 고르면 판정하지 않는다.
// 2) 정해진 장소에서만 하는 종목(강하장·비행장·활공장)은 등록 장소가 아니면 판정 대신 가까운 등록 장소를 보인다
//    (그래도 날씨만 보고 싶으면 볼 수 있게 한다).
// 3) 나머지는 판정하되 "날씨만 본 것, 해도 되는 곳인지·볼거리는 모름"을 맨 위에 붙인다.
const LAND_ONLY = new Set(['hike', 'camping', 'paraglide', 'skydive', 'aviation']);
export const SITE = { skydive: '강하장', aviation: '비행장', paraglide: '활공장' };
const NOTE = {
  camping: '여기서 야영해도 되는지는 모릅니다. 한국은 국립공원·해수욕장·하천·도시공원 상당수가 야영·취사 금지입니다. 등록 캠핑장이나 허가된 곳인지 먼저 확인하십시오.',
  diving: '다이빙 포인트인지, 입수가 허용되는지(어촌계·해상 통제)와 물속 볼거리·시야는 모릅니다.',
  scuba: '다이빙 포인트인지, 입수가 허용되는지(어촌계·해상 통제)와 물속 볼거리·시야는 모릅니다.',
  fishing: '낚시 금지·통제 구역인지(항만·보호수면 등)는 모릅니다.',
  surf: '서핑 스팟이 아니면 지형 때문에 파도가 서지 않을 수 있습니다.',
  hike: '등산로가 있는지, 입산 통제·탐방로 폐쇄 여부는 모릅니다.',
  drone: '비행 금지·제한 구역(공항 주변, 군사시설, 국립공원 등)인지는 모릅니다. 드론 안내에서 확인하십시오.',
  astrophoto: '주변 도시 불빛(광해)과 지평선을 가리는 산은 반영하지 않았습니다. 첫 화면에서 별 사진 종목을 고르면 밤 위성 불빛 지도로 볼 수 있습니다.',
};
// p: 장소, data: 받은 예보(elevation·sea 포함)
export const forcedNote = act => `등록된 ${SITE[act.id] || '장소'}이 아니라 <b>날씨만</b> 본 값입니다. 실제로는 ${SITE[act.id] || '현장'} 운영 판단을 따르십시오.`;
export function pointCheck(act, p, data) {
  if (!p?.custom) return { block: null, note: null };
  const isSea = data?.sea && data?.elevation != null && data.elevation <= 0.5;   // 예보 지형 높이가 0이면 바다(해안 저지대는 1m 이상으로 나온다)
  if (LAND_ONLY.has(act.id) && isSea) return { block: 'sea', note: `바다 위 지점이라 ${act.short} 판정을 하지 않습니다. 땅을 눌러 주십시오.` };
  if (SITE[act.id]) return { block: 'site', note: `${act.short}는 정해진 ${SITE[act.id]}에서만 합니다. 이 지점은 등록된 ${SITE[act.id]}이 아니라 판정하지 않습니다.` };
  return { block: null, note: `등록 장소가 아니라 <b>날씨만</b> 본 판정입니다. ${NOTE[act.id] || '해도 되는 곳인지와 볼거리는 모릅니다.'}` };
}

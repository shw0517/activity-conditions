// 포인트의 "근거 등급·상태·범위"를 화면에 붙이는 작은 도구들.
//  - 근거 등급(tier): 1 공식(표시 없음) · 2 업체 정보 · 3 커뮤니티 정보 · 4 제보. 글 흐름을 해치지 않게 작은 색 표식만.
//  - 상태(status): banned 금지 · closed 폐업 · suspended 일시 중단 · restricted 제한. 금지·폐업·중단은 판정 대신 사유 안내.
//  - 범위(kind:'area', radius_km): "○○ 일대". 지도에선 흐린 원, 판정은 대표 지점으로.
//  - 대략 위치(approx): 바다 쪽으로 자동 보정한 좌표.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const TIER = { 2: '업체 정보', 3: '커뮤니티 정보', 4: '제보' };
export const STATUS = { banned: '금지', closed: '폐업', suspended: '일시 중단', restricted: '제한' };
export const noJudge = p => ['banned', 'closed', 'suspended'].includes(p?.status?.type);

// 이름 옆 작은 표식들(등급·일대·대략 위치). 아무것도 없으면 빈 문자열.
export function metaPills(p) {
  if (!p) return '';
  const out = [];
  if (p.status?.type) out.push(`<span class="mp st-${esc(p.status.type)}">${STATUS[p.status.type] || '확인 필요'}</span>`);
  if (TIER[p.tier]) out.push(`<span class="mp t${p.tier}" title="근거: ${TIER[p.tier]}">${TIER[p.tier]}</span>`);
  if (p.checked) { const [y, m, d] = String(p.checked).split('-'); out.push(`<span class="mp chk" title="웹 검색으로 운영·규정 정보를 다시 확인한 날짜입니다. 사람이 현장에서 확인한 것은 아닙니다.">AI 확인 ${y}.${+m}.${+d}</span>`); }
  if (p.kind === 'area') out.push(`<span class="mp area" title="정확한 지점이 아니라 이 일대(반경 약 ${p.radius_km || 3}km)">일대</span>`);
  else if (p.approx) out.push('<span class="mp approx" title="좌표를 바다 쪽으로 자동 보정한 대략 위치">대략 위치</span>');
  return out.length ? `<span class="mps">${out.join('')}</span>` : '';
}

const since = s => { if (!s) return ''; const [y, m] = String(s).split('-'); return m ? `${y}년 ${+m}월부터` : `${y}년부터`; };
// 금지·폐업 같은 상태 안내(판정 자리 위에 따로 띄운다)
export function statusBanner(st) {
  if (!st?.type) return '';
  const t = STATUS[st.type] || '확인 필요', s = since(st.since);
  const msg = st.type === 'restricted' ? '허가·예약이 필요한 곳이에요. 판정은 날씨만 본 값이에요.' : '지금은 할 수 없는 곳이라 판정하지 않아요. 정보만 볼 수 있어요.';
  return `<div class="st-banner" data-type="${esc(st.type)}" role="note"><i class="ph ph-${st.type === 'restricted' ? 'warning' : 'prohibit'}" aria-hidden="true"></i><div><b>${t}${s ? ` · ${s}` : ''}</b><span>${esc(st.reason || '')}</span><small>${msg}${st.src ? ` <a href="${esc(st.src)}" target="_blank" rel="noopener">출처</a>` : ''}</small></div></div>`;
}

// 일대 포인트의 원(지도용 GeoJSON 다각형)
export function areaPolygon(p, props = {}) {
  const r = (p.radius_km || 3) / 111.32, n = 48, k = Math.cos(p.lat * Math.PI / 180), ring = [];
  for (let i = 0; i <= n; i++) { const a = (i / n) * 2 * Math.PI; ring.push([p.lon + (r * Math.sin(a)) / k, p.lat + r * Math.cos(a)]); }
  return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] }, properties: { id: p.id, ...props } };
}

// 길찾기: 폰 지도 앱으로 넘긴다(키·비용 없음, 각 회사 공식 링크). 한국은 카카오·네이버·구글, 해외는 구글.
export const navMenu = p => {
  if (!p || p.lat == null) return '';
  const n = encodeURIComponent(String(p.name || '목적지').replace(/\s*\(.*?\)/g, '')), ll = `${p.lat},${p.lon}`;
  const g = `<a href="https://www.google.com/maps/dir/?api=1&destination=${ll}" target="_blank" rel="noopener">구글 지도</a>`;
  const kr = p.region === '한국' || (p.lat > 33 && p.lat < 38.7 && p.lon > 124.5 && p.lon < 131.9);
  const list = kr ? `<a href="https://map.kakao.com/link/to/${n},${ll}" target="_blank" rel="noopener">카카오맵</a><a href="https://map.naver.com/p/directions/-/${p.lon},${p.lat},${n},,/-/car" target="_blank" rel="noopener">네이버 지도</a>${g}` : g;
  return `<details class="hs-nav pa-nav"><summary class="pa" aria-label="길찾기" title="길찾기"><i class="ph ph-navigation-arrow" aria-hidden="true"></i></summary><div>${list}</div></details>`;
};
export const navLinks = p => navMenu(p) + shareBtn(p);
// 장소 단추 묶음: 어디서나 같은 순서(즐겨찾기 → 알림 → 길찾기 → 공유). 내 것으로 만들기 둘, 가기, 남에게 주기 순.
export const placeActs = (p, { fav = '', bell = '' } = {}) => (p && p.lat != null ? `<div class="pacts" role="group" aria-label="이 장소">${fav}${bell}${navMenu(p)}${shareBtn(p)}</div>` : '');
// 공유: 등록 장소는 검색용 장소 페이지 주소(카톡 미리보기에 이름·사진이 뜸), 찍은 지점은 지금 앱 주소. 누르면 app.js 가 처리
export const shareBtn = p => (p && p.lat != null ? `<button type="button" class="hs-share pa" data-share="${p.id && !String(p.id).startsWith('pt:') && p.acts?.length ? esc(p.id) : ''}" data-name="${esc(String(p.name || '').replace(/\s*\(.*?\)/g, ''))}" aria-label="공유" title="공유"><i class="ph ph-share-network" aria-hidden="true"></i></button>` : '');

// 좌표 작은 카드: 장소 이름·종목 글씨를 누르면(폰) / 마우스를 올리거나 누르면(PC) 뜬다. 평소엔 자리를 차지하지 않는다
const deg = (v, pos, neg) => `${v >= 0 ? pos : neg} ${Math.abs(v).toFixed(4)}°`;
export const coordText = p => (p && p.lat != null ? `${deg(+p.lat, '북위', '남위')} · ${deg(+p.lon, '동경', '서경')}` : '');
export const coordCopy = p => `${(+p.lat).toFixed(5)}, ${(+p.lon).toFixed(5)}`;
export const coordPop = p => (p && p.lat != null ? `<span class="cpop" role="note"><span class="cp-v" data-copyco="${(+p.lat).toFixed(5)}, ${(+p.lon).toFixed(5)}" title="눌러서 복사">${deg(+p.lat, '북위', '남위')} · ${deg(+p.lon, '동경', '서경')}</span><button type="button" data-copyco="${(+p.lat).toFixed(5)}, ${(+p.lon).toFixed(5)}">복사</button></span>` : '');

// 포인트의 "근거 등급·상태·범위"를 화면에 붙이는 작은 도구들.
//  - 근거 등급(tier): 1 공식(표시 없음) · 2 업체 정보 · 3 커뮤니티 정보 · 4 제보. 글 흐름을 해치지 않게 작은 색 표식만.
//  - 상태(status): banned 금지 · closed 폐업 · suspended 일시 중단 · restricted 제한. 금지·폐업·중단은 판정 대신 사유 안내.
//  - 범위(kind:'area', radius_km): "○○ 일대". 지도에선 흐린 원, 판정은 대표 지점으로.
//  - 대략 위치(approx): 바다 쪽으로 자동 보정한 좌표.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const TIER = { 2: '업체 정보', 3: '커뮤니티 정보', 4: '제보' };   // 옛 등급(쓰지 않음, srcKind 로 바뀜)
// 근거 출처 종류: 이 장소에서 정말 그 활동을 한다는 근거가 어디서 왔나(믿을 만한 정도를 잰 값이 아니다)
export const SRC = {
  official: ['공식', '관리·운영 주체(정부, 관광청, 국립공원, 시설 운영사)가 직접 안내한 장소입니다.'],
  guide: ['안내 자료', '협회 목록, 가이드북, 위키백과, 예약·투어 업체, 언론처럼 제3자가 정리한 자료에 나온 장소입니다.'],
  community: ['커뮤니티', '블로그·여행기·포럼 같은 개인 글에 나온 장소입니다. 출발 전 다시 확인해 주십시오.'],   // 12-21: 새 장소는 출처 1곳이라 '2곳 이상' 뺌
  report: ['제보', 'GONOGO 사용자가 알려 준 장소입니다. 다른 출처로는 아직 확인하지 못했습니다.'],
  pending: ['근거 확인 중', '출처 종류를 아직 나누지 못한 장소입니다.'],
};
// 칩 아이콘(12-15 색 역할): 공식 = 인증 표시, 안내 자료 = 문서. 나머지(커뮤니티·제보 등)는 아이콘 없이 회색
const SRC_IC = { official: 'seal-check', guide: 'file-text' };
const pIc = n => (n ? `<i class="ph ph-${n}" aria-hidden="true"></i>` : '');
const srcPill = (p, kind) => { const s = SRC[kind]; if (!s) return '';
  return `<span class="mp-src has-co"><button type="button" class="mp src-${esc(kind)}" data-co aria-label="출처 ${s[0]}, 설명 보기">${pIc(SRC_IC[kind])}${s[0]}</button><span class="cpop src-pop" role="note"><span><b>출처: ${s[0]}</b><small>${s[1]}</small></span><a href="#/sources/${encodeURIComponent(p.id)}">출처 모두 보기 ›</a></span></span>`; };
// 새 장소(world) 출처 종류(12-21): 출처 링크 사이트 → 공식·안내 자료·커뮤니티(tools/src_kind.py 가 만든 data/world/index/srckind.json). 공식 사이트(of)가 있으면 '공식'
let _sk;
const SK = { o: 'official', g: 'guide', c: 'community' };
const host = u => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; } };
export async function worldSrcKinds(p) {   // 큰 카드(옛 카드 틀)에 넘길 srcKinds
  const m = await (_sk ||= fetch('/data/world/index/srckind.json').then(r => (r.ok ? r.json() : {})).catch(() => ({})));
  const ks = [];
  if (p?.of) ks.push('official');
  const k = SK[m[host(p?.src)]];
  if (k && !ks.includes(k)) ks.push(k);
  return ks;
}
export async function worldSrcPills(p) {
  const m = await (_sk ||= fetch('/data/world/index/srckind.json').then(r => (r.ok ? r.json() : {})).catch(() => ({})));
  const ks = [];
  if (p?.of) ks.push('official');
  const k = SK[m[host(p?.src)]];
  if (k && !ks.includes(k)) ks.push(k);
  const city = p?.cs === 'city' ? infoPill('loc', '대략 위치', '위치: 대략', '정확한 지점을 아직 못 찾아 가까운 도시 위치에 표시했습니다. 날씨 판정도 그 도시 기준이라 실제 장소와 조금 다를 수 있습니다.') : '';   // 12-21 도시 단위 좌표
  return ks.length || city ? `<span class="mps">${ks.map(x => srcPill(p, x)).join('')}${city}</span>` : '';
}
export const STATUS = { banned: '금지', closed: '폐업', suspended: '일시 중단', restricted: '제한' };
export const noJudge = p => ['banned', 'closed', 'suspended'].includes(p?.status?.type) || !!p?.advStop || p?.nogo === true;   // nogo:true = 허가 등으로 사실상 제한구역을 '제한구역' 모음에 넣음(12-11)   // advStop: 여러 나라 정부가 나라 전체 최고 단계(advisory.js)
// '제한구역' 모음에 넣을지(12-11): 판정 안 하는 곳 중 장소 자료에 nogo:false 가 없는 곳(문 닫은 착륙장처럼 '명소'가 아닌 곳은 뺌)
export const inNogo = p => noJudge(p) && p?.nogo !== false;
// 판정 대신 맨 위에 고정해 보일 말(12-11 사용자와 정함): 아래 항목 값·색은 그대로 보여 준다
export const lockOf = p => (!noJudge(p) ? '' : p?.status?.lock || (p?.nogoKind === '미답' ? '미답 · 아무도 오르지 못한 곳' : p?.nogoKind === '위험' ? '위험 · 갈 수 없는 곳' : p?.status?.type === 'restricted' ? '제한 · 허가 없이 갈 수 없음' : p?.status?.type === 'banned' ? '금지 · 들어갈 수 없음' : p?.status?.type === 'closed' ? '폐쇄 · 들어갈 수 없음' : p?.status?.type === 'suspended' ? '중단 · 지금은 갈 수 없음' : '여행 금지 권고 지역'));

// 이름 옆 작은 표식들(등급·일대·대략 위치). 아무것도 없으면 빈 문자열.
// 누르면 설명 카드가 뜨는 작은 표시(출처·위치·상태 공통 모양)
const infoPill = (cls, label, title, desc, link = '', ic = '') => `<span class="mp-src has-co"><button type="button" class="mp ${cls}" data-co aria-label="${esc(label)}, 설명 보기">${pIc(ic)}${esc(label)}</button><span class="cpop src-pop" role="note"><span><b>${esc(title)}</b><small>${desc}</small></span>${link}</span></span>`;
export function metaPills(p) {
  if (!p) return '';
  const out = [];
  if (p.status?.type && p.status.type !== 'partial') { const t = p.status.lock?.split(' · ')[0] || STATUS[p.status.type] || '확인 필요'; out.push(infoPill(`st st-${esc(p.status.type)}`, t, `상태: ${t}`, esc(p.status.reason || (p.status.type === 'restricted' ? '허가나 예약이 필요한 곳입니다.' : '지금은 할 수 없는 곳입니다.')), `<a href="#/sources/${encodeURIComponent(p.id)}">근거 보기 ›</a>`, p.status.type === 'restricted' ? 'warning' : 'prohibit')); }
  for (const k of p.srcKinds || []) out.push(srcPill(p, k));
  if (p.checked) { const [y, m, d] = String(p.checked).split('-'); out.push(infoPill('loc', `정보 확인 ${y}.${+m}.${+d}`, '정보 확인 날짜', '웹에 공개된 자료로 운영·규정 정보를 다시 확인한 날입니다. 사람이 현장에서 확인한 것은 아닙니다.')   /* 12-21 대표: 'AI 확인'은 믿음이 떨어져 보여 겉 표식은 '정보 확인', 설명은 그대로 솔직하게 */); }
  if (p.kind === 'area') out.push(infoPill('loc', '일대', '위치: 일대', `정확한 한 점이 아니라 이 주변(반경 약 ${p.radius_km || 3}km)을 함께 부르는 곳입니다. 판정은 가운데 지점 날씨로 합니다.`));
  else if (p.approxCity) out.push(infoPill('loc', '대략 위치', '위치: 대략', '정확한 지점을 아직 못 찾아 가까운 도시 위치에 표시했습니다. 날씨 판정도 그 도시 기준이라 실제 장소와 조금 다를 수 있습니다.'));   // 12-21 도시 단위 좌표
  else if (p.approx) out.push(infoPill('loc', '대략 위치', '위치: 대략', '좌표가 해안이나 섬 가운데로 잡혀 있어, 바다 쪽으로 자동으로 옮긴 위치입니다. 실제 입수 지점과 조금 다를 수 있습니다.'));
  return out.length ? `<span class="mps">${out.join('')}</span>` : '';
}

const since = s => { if (!/^\d{4}/.test(s || '')) return ''; const [y, m] = String(s).split('-'); return m ? `${y}년 ${+m}월부터` : `${y}년부터`; };
// 금지·폐업 같은 상태 안내(판정 자리 위에 따로 띄운다)
// 상태 안내 글 조각: 상태 띠(statusBanner)와 상세 판정 띠(12-15 P2, app.js topBlock)가 같은 글을 쓴다
export const LOCK_MSG = '지금은 할 수 없는 곳이라 판정하지 않습니다. 아래 날씨 값은 참고로만 보십시오.';
export function statusParts(st) {
  if (!st?.type) return null;
  return { type: st.type, title: st.ttl || st.lock || (st.type === 'restricted' ? '이용 제한' : st.type === 'partial' ? '일부 막힌 곳이 있습니다' : STATUS[st.type]) || '확인 필요', since: since(st.since), reason: st.reason || '', src: st.src || '',   // lock: 장소마다 고정 문구(하니파루 '스쿠버 금지 · 스노클링만')
    msg: st.type === 'partial' ? '판정은 날씨만 본 값입니다. 떠나기 전에 최신 공지를 확인하십시오.' : st.type === 'restricted' ? '허가·예약이 필요한 곳입니다. 판정은 날씨만 본 값입니다.' : LOCK_MSG };
}
export function statusBanner(st) {
  const x = statusParts(st); if (!x) return '';
  return `<div class="st-banner" data-type="${esc(x.type)}" role="note"><i class="ph ph-${x.type === 'restricted' || x.type === 'partial' ? 'warning' : 'prohibit'}" aria-hidden="true"></i><div><b><bdi>${x.title}</bdi>${x.since ? ` · <bdi>${x.since}</bdi>` : ''}</b><span>${esc(x.reason)}</span><small><bdi>${x.msg}</bdi>${x.src ? ` <a href="${esc(x.src)}" target="_blank" rel="noopener">출처</a>` : ''}</small></div></div>`;
}

// 일대 포인트의 원(지도용 GeoJSON 다각형)
export function areaPolygon(p, props = {}) {
  const r = (p.radius_km || 3) / 111.32, n = 48, k = Math.cos(p.lat * Math.PI / 180), ring = [];
  for (let i = 0; i <= n; i++) { const a = (i / n) * 2 * Math.PI; ring.push([p.lon + (r * Math.sin(a)) / k, p.lat + r * Math.cos(a)]); }
  return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] }, properties: { id: p.id, ...props } };
}

// 길찾기: 폰 지도 앱으로 넘긴다(키·비용 없음, 각 회사 공식 링크). 한국은 카카오·네이버·구글, 해외는 구글. 12-22 대표: 애플 지도(아이폰·맥) + 고덕 지도(중국 사람용, 어느 나라든) 추가,
// 폰에선 앱이 있으면 앱으로 바로(구글·애플·고덕은 링크가 알아서, 카카오·네이버는 앱 주소로 먼저 열고 1.5초 안에 안 넘어가면 웹 지도로)
const NAV_L = { gd: { ko: '고덕 지도', en: 'Amap (Gaode)', es: 'Amap (Gaode)', ja: '高徳地図', zh: '高德地图' }, ap: { ko: '애플 지도', en: 'Apple Maps', es: 'Apple Maps', ja: 'Apple マップ', zh: '苹果地图' } };
const navLang = () => (document.documentElement.lang || 'ko').slice(0, 2);
export const navMenu = p => {
  if (!p || p.lat == null) return '';
  const nm = String(p.name || '목적지').replace(/\s*\(.*?\)/g, ''), n = encodeURIComponent(nm), ll = `${p.lat},${p.lon}`, L = navLang();
  const a = (href, label, app) => `<a href="${href}" target="_blank" rel="noopener"${app ? ` data-app="${app}"` : ''}>${label}</a>`;
  const g = a(`https://www.google.com/maps/dir/?api=1&destination=${ll}`, '구글 지도');
  const ap = /iPhone|iPad|Macintosh/.test(navigator.userAgent) ? a(`https://maps.apple.com/?daddr=${ll}&q=${n}`, NAV_L.ap[L] || NAV_L.ap.en) : '';
  const gd = a(`https://uri.amap.com/navigation?to=${p.lon},${p.lat},${n}&mode=car&coordinate=wgs84&callnative=1&src=getgonogo`, NAV_L.gd[L] || NAV_L.gd.en);
  const kr = p.region === '한국' || (p.lat > 33 && p.lat < 38.7 && p.lon > 124.5 && p.lon < 131.9);
  const head = kr ? a(`https://map.kakao.com/link/to/${n},${ll}`, '카카오맵', `kakaomap://route?ep=${ll}&by=CAR`) + a(`https://map.naver.com/p/directions/-/${p.lon},${p.lat},${n},,/-/car`, '네이버 지도', `nmap://route/car?dlat=${p.lat}&dlng=${p.lon}&dname=${n}&appname=getgonogo.com`) : '';
  const list = L === 'zh' ? gd + head + g + ap : head + g + ap + gd;   // 중국어로 보면 고덕이 맨 위
  return `<details class="hs-nav pa-nav"><summary class="pa" aria-label="길찾기" title="길찾기"><i class="ph ph-navigation-arrow" aria-hidden="true"></i></summary><div>${list}</div></details>`;
};
// 카카오·네이버: 폰이면 앱 주소로 먼저, 앱이 없어 화면이 그대로면 웹 지도로
if (typeof document !== 'undefined' && !window.__navApp) {
  window.__navApp = true;
  document.addEventListener('click', e => {
    const el = e.target.closest?.('a[data-app]'); if (!el || !/Android|iPhone|iPad/.test(navigator.userAgent)) return;
    e.preventDefault(); const web = el.href; let left = false;
    const onHide = () => { if (document.hidden) left = true; };
    document.addEventListener('visibilitychange', onHide);
    location.href = el.dataset.app;
    setTimeout(() => { document.removeEventListener('visibilitychange', onHide); if (!left && !document.hidden) location.href = web; }, 1500);
  });
}
export const navLinks = p => navMenu(p) + shareBtn(p);
// 장소 단추 묶음: 어디서나 같은 순서(즐겨찾기 → 알림 → 길찾기 → 공유). 내 것으로 만들기 둘, 가기, 남에게 주기 순.
export const placeActs = (p, { fav = '', bell = '' } = {}) => (p && p.lat != null ? `<div class="pacts" role="group" aria-label="이 장소">${fav}${bell}${navMenu(p)}${shareBtn(p)}</div>` : '');
// 공유: 등록 장소는 검색용 장소 페이지 주소(카톡 미리보기에 이름·사진이 뜸), 찍은 지점은 지금 앱 주소. 누르면 app.js 가 처리
export const shareBtn = p => (p && p.lat != null ? `<button type="button" class="hs-share pa" data-share="${p.id && !String(p.id).startsWith('pt:') && p.acts?.length ? esc(p.id) : ''}" data-name="${esc(String(p.name || '').replace(/\s*\(.*?\)/g, ''))}" aria-label="공유" title="공유"><i class="ph ph-share-network" aria-hidden="true"></i></button>` : '');

// 좌표 작은 카드: 장소 이름·종목 글씨를 누르면(폰) / 마우스를 올리거나 누르면(PC) 뜬다. 평소엔 자리를 차지하지 않는다
const deg = (v, pos, neg) => `${v >= 0 ? pos : neg} ${Math.abs(v).toFixed(4)}°`;
/* 6차: 위도·경도를 따로 감싼다(번역이 한 덩어리로 바꾸다 '44.0045° · E 170.4777°°S' 처럼 깨지던 것) */
export const coordText = p => (p && p.lat != null ? `<span>${deg(+p.lat, '북위', '남위')}</span> · <span>${deg(+p.lon, '동경', '서경')}</span>` : '');
export const coordCopy = p => `${(+p.lat).toFixed(5)}, ${(+p.lon).toFixed(5)}`;
export const coordPop = p => (p && p.lat != null ? `<span class="cpop" role="note"><span class="cp-v" data-copyco="${(+p.lat).toFixed(5)}, ${(+p.lon).toFixed(5)}" title="눌러서 복사">${coordText(p)}</span><button type="button" data-copyco="${(+p.lat).toFixed(5)}, ${(+p.lon).toFixed(5)}">복사</button></span>` : '');

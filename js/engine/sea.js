// 바다 종목이 같이 쓰는 해석: 수온 → 체감·슈트, 동해 냉수대, 바람이 바다에서 부는지(온쇼어) 육지에서 부는지(오프쇼어), 물때 행동 문장.
// 슈트 두께는 일반 안내다(체질·활동량·수심에 따라 다르다). 출처를 따로 단정하지 않고 "일반 안내"로만 적는다.
import { local } from './engine.js?v=20261203151154';

const angleDiff = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

// 다이빙(오래 물속에 머물고 수심이 깊다)과 서핑(계속 움직인다)은 같은 수온에서 두께가 다르다
const SUIT = {
  dive: [[28, '1.5~3mm 또는 래시가드'], [24, '3mm'], [20, '5mm(프리다이빙은 3mm 오픈셀)'], [16, '7mm 또는 5mm에 후드'], [12, '드라이슈트 또는 7mm에 후드·장갑'], [-9, '드라이슈트']],
  surf: [[24, '래시가드 또는 2mm 이하'], [20, '3/2mm 스프링·풀슈트'], [16, '3/2mm 풀슈트'], [13, '4/3mm 풀슈트'], [10, '5/4mm에 부츠'], [-9, '5/4mm 이상에 부츠·장갑·후드']],
};
export function suitAdvice(sst, kind = 'dive') {
  if (sst == null) return null;
  const row = SUIT[kind].find(([t]) => sst >= t);
  return row ? row[1] : null;
}
// 숫자를 몸이 아는 말로
export function waterFeel(sst) {
  if (sst == null) return '';
  if (sst >= 27) return '실내 수영장(보통 26~28°C) 정도입니다.';
  if (sst >= 24) return '수영장보다 조금 차갑습니다. 오래 있으면 몸이 식습니다.';
  if (sst >= 20) return '들어가면 차갑다고 느끼는 물입니다. 슈트 없이 오래 있기 어렵습니다.';
  if (sst >= 15) return '꽤 찹니다. 슈트 없이는 몇 분 안에 몸이 떨립니다.';
  return '매우 찹니다. 맨몸으로는 위험한 수온입니다.';
}

// 동해 연안은 여름에 바닥 찬물이 올라오는 냉수대가 생긴다(수면이 따뜻해도 몇 m 아래가 크게 차가울 수 있다)
export function coldUpwelling(place, ms, offset) {
  const m = local(ms, offset).m;
  const east = place.lat > 35.1 && place.lat < 38.7 && place.lon > 128.6 && place.lon < 130.5;
  return east && m >= 6 && m <= 9;
}

// 해안에서 바다 쪽 방향(seaward, 도)이 있는 장소만 계산한다. windDir 은 바람이 불어오는 방향.
export function shoreWind(place, windDir, wind) {
  if (place?.seaward == null || windDir == null || wind == null || wind < 2) return null;
  const d = angleDiff(windDir, place.seaward);
  if (d <= 60) return 'on';     // 바다에서 육지로
  if (d >= 120) return 'off';   // 육지에서 바다로
  return 'side';
}

// 지금 시각 뒤로 가장 가까운 간조·만조(시간 자료라 ±30분 오차)
export function nextTides(data, i) {
  const t = data.v.tide; if (!t) return [];
  const out = [];
  for (let k = Math.max(1, i); k < Math.min(t.length - 1, i + 26); k++) {
    if (t[k] == null || t[k - 1] == null || t[k + 1] == null) continue;
    if (t[k] >= t[k - 1] && t[k] > t[k + 1]) out.push({ hi: true, k });
    else if (t[k] <= t[k - 1] && t[k] < t[k + 1]) out.push({ hi: false, k });
  }
  return out.slice(0, 2).map(e => ({ ...e, h: local(data.times[e.k], data.offset).h, lv: t[e.k] }));
}
export function tideTalk(data, i) {
  const n = nextTides(data, i); if (!n.length) return null;
  const when = n.map(e => `${e.hi ? '만조' : '간조'} ${e.h}시경`).join(', ');
  const low = n.find(e => !e.hi), rising = n[0].hi;
  const act = rising
    ? `지금은 물이 차오르는 중입니다(만조 ${n[0].h}시경). 갯벌·바닷길·갯바위 안쪽에 새로 들어가지 마십시오.${low ? ` 다음 간조는 ${low.h}시경입니다.` : ''}`
    : `물은 ${low.h}시경 가장 많이 빠지고 그 뒤로 다시 들어옵니다. 갯벌·바닷길·갯바위 안쪽은 물이 들기 시작하면 빠르게 잠기니 간조 시각이 지나면 바로 나오는 계획을 세우십시오. 바닷길은 현지에서 안내하는 통행 시간을 꼭 확인하십시오.`;
  return { when, act, rising };
}

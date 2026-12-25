// 쉽게 보기(초보·체험자용). 판정 근거는 빼지 않고 접어 두고,
// 맨 위에 "그래서 뭘 하면 되나" 한 줄, 판정을 가른 까닭, 숫자를 몸이 아는 말로 바꾼 것, 챙길 것, 처음이라면, 낱말 풀이.
// 11종목 모두. 체험 종목(스카이다이빙·패러글라이딩·경비행기)은 업체가 진행 여부를 정한다는 관점으로 쓴다.
// 기준 숫자는 js/activities/*.js 판정 기준과 맞춘 보수적인 어림이다. 법적 판단은 하지 않는다.
import { suitAdvice, waterFeel } from '../engine/sea.js?v=20261226004729';
import { moonPos, moonIllum } from '../engine/astro.js?v=20261226004729';
export const EASY_PILOT = new Set(['bunaken']);   // 예전 시범(호환용)
export const EASY_ALL = true;                     // 이제 모든 장소·종목에 쉽게 보기
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ico = n => `<i class="ph ph-${n}" aria-hidden="true"></i>`;
const f1 = x => (Math.round(x * 10) / 10).toString();
const num = x => x != null && isFinite(x);

// ---------- 숫자 → 느낌 ----------
const waveFeel = h => (h < 0.3 ? ['잔잔한 물결', '발목 높이'] : h < 0.6 ? ['작은 물결', '무릎 높이'] : h < 1.0 ? ['출렁이는 파도', '허리 높이 · 입수·출수 때 휘청'] : h < 1.5 ? ['높은 파도', '가슴 높이 · 초보에겐 위험'] : ['매우 높은 파도', '사람 키 넘게']);
const surfFeel = h => (h < 0.3 ? ['파도 거의 없음', '발목 높이 · 타기 어려움'] : h < 0.6 ? ['작은 파도', '무릎 높이 · 입문 연습에 좋음'] : h < 1.0 ? ['허리 높이 파도', '초보는 강습과 함께'] : h < 2.0 ? ['어깨~머리 높이 파도', '경험자 파도'] : ['머리 넘는 큰 파도', '초보는 들어가지 않기']);
const periodFeel = s => (s < 6 ? ['짧은 주기', '바람 파도 · 힘 약하고 흐트러짐'] : s < 10 ? ['보통 주기', '파도가 정돈됨'] : ['긴 주기', '먼 너울 · 힘 세고 조류도 셈']);
const curFeel = c => (c < 0.2 ? ['흐름 거의 없음', '가만히 있어도 제자리'] : c < 0.4 ? ['약한 흐름', '천천히 떠밀림 · 줄 근처에서'] : c < 0.7 ? ['꽤 센 흐름', '거슬러 헤엄치기 힘듦'] : ['매우 센 조류', '초보는 들어가지 않기']);
const seaWindFeel = w => (w < 4 ? ['산들바람', '물 위가 잔잔'] : w < 8 ? ['물결 이는 바람', '보트 이동이 조금 흔들림'] : w < 12 ? ['강한 바람', '보트 멀미 주의'] : ['매우 강한 바람', '배가 안 뜰 수 있음']);
const rainFeel = (pop, rain) => (pop < 20 && !(rain > 0.1) ? ['비 걱정 없음', '맑거나 흐림'] : pop < 50 && !(rain > 1) ? ['비 올 수도', '비옷·방수 가방 챙기기'] : ['비 올 가능성 큼', '젖을 준비, 미끄럼 주의']);
const tempFeel = t => (t >= 28 ? ['더움', '그늘·물 자주'] : t >= 20 ? ['따뜻함', '반팔 정도'] : t >= 12 ? ['선선함', '긴팔·얇은 겉옷'] : t >= 4 ? ['쌀쌀함', '두꺼운 겉옷'] : t >= -5 ? ['추움', '패딩·장갑'] : ['매우 추움', '방한 장비 단단히']);
const visFeel = m => (m >= 10000 ? ['멀리까지 잘 보임', '10km 넘게'] : m >= 5000 ? ['조금 뿌염', '5~10km'] : m >= 3000 ? ['뿌염', '3~5km · 멀리 흐림'] : ['안개처럼 흐림', '3km 안쪽']);

// ---------- 판정을 가른 항목 ----------
function reasonOf(h) {
  if (h.level === 0) return '';
  const all = h.blockedAt >= 0 ? h.gates[h.blockedAt].items : h.gates.flatMap(g => g.items);
  const top = all.filter(x => x.level >= Math.max(1, h.level)).sort((x, y) => y.level - x.level)[0] || [...all].sort((x, y) => y.level - x.level)[0];
  return top ? [top.label, top.value] : '';   // 이름·값을 따로 두어야 각각 번역된다(12-10: '눈 시간당 0.0cm'가 통째로 한국어로 남던 것)
}

// ---------- 종목 묶음 ----------
const KIND = { diving: 'sea', scuba: 'sea', surf: 'surf', fishing: 'fish', astrophoto: 'astro', drone: 'drone', skydive: 'tandem', paraglide: 'tandem', aviation: 'tandem', hike: 'hike', camping: 'camp' };
const TANDEM_NAME = { skydive: '스카이다이빙', paraglide: '패러글라이딩', aviation: '경비행기' };

// 행동 문장: level 0~3, t = 이 날 최적 시간(문자) 또는 null
function actionLine(a, lv, t) {
  const k = KIND[a.id];
  const T = s => (t ? s : '');
  if (k === 'sea') return [
    `들어가기 좋은 바다입니다.${T(` ${t} 사이가 가장 좋습니다.`)}`,
    `들어갈 수 있습니다. 다만 처음이라면${T(` ${t} 사이에,`)} 가이드·버디와 함께 부이 줄 근처에서만.`,
    `처음이라면 오늘은 쉬는 게 좋습니다. 경험자도 가이드 판단을 따르십시오.${T(` 그나마 ${t}가 낫습니다.`)}`,
    '오늘은 들어가지 마십시오. 바다가 안전하지 않습니다.'][lv];
  if (k === 'surf') return [
    `타기 좋은 날입니다.${T(` ${t} 사이를 노려 보십시오.`)} 처음이라면 강습과 함께.`,
    `탈 수는 있습니다. 처음이라면 강습을 받고, 발이 닿는 곳에서만.${T(` ${t}가 낫습니다.`)}`,
    `처음이라면 오늘은 물에 들어가지 말고 구경만 하십시오. 경험자도 조심.${T(` 그나마 ${t}.`)}`,
    '오늘은 서핑하지 마십시오. 파도·바람이 위험합니다.'][lv];
  if (k === 'fish') return [
    `낚시하기 좋은 날입니다.${T(` ${t} 사이가 가장 좋습니다.`)}`,
    `낚시할 수 있습니다. 갯바위·방파제 끝은 피하고 구명조끼를 입으십시오.${T(` ${t}가 낫습니다.`)}`,
    `갯바위·방파제는 오늘 피하십시오. 파도·바람이 셀 수 있습니다.${T(` 그나마 ${t}.`)}`,
    '오늘은 바닷가 낚시를 하지 마십시오. 너울·바람이 위험합니다.'][lv];
  if (k === 'astro') return [
    `별 보기 좋은 밤입니다.${T(` ${t} 사이에 하늘이 가장 좋습니다.`)}`,
    `별은 보입니다. 다만 구름·달·연무 때문에 조금 희미할 수 있습니다.${T(` ${t}를 노려 보십시오.`)}`,
    `오늘은 별이 잘 안 보일 것입니다. 사진은 기대를 낮추십시오.${T(` 그나마 ${t}.`)}`,
    '오늘 밤은 별 보기 어렵습니다. 다른 날을 고르십시오.'][lv];
  if (k === 'drone') return [
    `날리기 좋은 날씨입니다.${T(` ${t} 사이가 가장 좋습니다.`)} 비행 금지 구역은 드론 안내에서 확인하십시오.`,
    `날릴 수 있습니다. 다만 높이 올라가면 바람이 세집니다. 낮게, 가까이에서만.${T(` ${t}가 낫습니다.`)} 비행 금지 구역은 드론 안내에서 확인하십시오.`,
    `처음이라면 오늘은 날리지 마십시오. 기체가 바람에 밀릴 수 있습니다.${T(` 그나마 ${t}.`)}`,
    '오늘은 날리지 마십시오. 바람·비·시야 때문에 기체를 잃을 수 있습니다.'][lv];
  if (k === 'tandem') { const n = TANDEM_NAME[a.id]; return [
    `${n} 체험이 진행될 가능성이 높은 날입니다.${T(` ${t} 사이가 가장 좋습니다.`)} 최종 결정은 업체가 합니다.`,
    '체험은 진행될 수 있지만 기다리거나 시간이 바뀔 수 있습니다. 출발 전 업체에 꼭 확인하십시오.',
    '체험이 미뤄지거나 취소될 가능성이 큽니다. 예약했다면 업체에 미리 물어보십시오.',
    '오늘은 체험이 어려울 가능성이 높습니다. 다른 날을 알아보십시오.'][lv]; }
  if (k === 'hike') return [
    `걷기 좋은 날입니다.${T(` ${t} 사이가 가장 좋습니다.`)}`,
    `오를 수 있습니다. 능선은 바람이 세니 겉옷을 챙기고 일찍 내려오십시오.${T(` ${t}가 낫습니다.`)}`,
    `처음이라면 높은 산·능선은 오늘 피하십시오. 낮은 둘레길 정도가 좋습니다.${T(` 그나마 ${t}.`)}`,
    '오늘은 산행을 미루십시오. 비·바람·추위가 위험합니다.'][lv];
  if (k === 'camp') return [
    `캠핑하기 좋은 날입니다.${T(` ${t}가 가장 편합니다.`)}`,
    '캠핑할 수 있습니다. 다만 팩·스트링을 단단히 박고, 밤 추위를 대비하십시오.',
    '처음이라면 오늘은 미루는 게 좋습니다. 바람·비·추위 중 하나가 셀 수 있습니다.',
    '오늘은 텐트 치지 마십시오. 날씨가 위험합니다.'][lv];
  return ['좋은 날입니다.', '할 수 있습니다. 조금 조심하십시오.', '처음이라면 오늘은 쉬는 게 좋습니다.', '오늘은 하지 마십시오.'][lv];
}

// 느낌 칸(최대 5개)
function feelsOf(a, p, data, top) {
  const v = data.v, i = top.h.i, k = KIND[a.id], out = [];
  const add = (ok, ic, key, n, f) => { if (ok) out.push({ ic, k: key, n, f }); };
  const pop = v.pop?.[i], rain = v.rain?.[i];
  const rainChip = () => add(num(pop), 'cloud-rain', '비', `${Math.round(pop)}%${rain > 0 ? ` · ${f1(rain)}mm` : ''}`, rainFeel(pop, rain));
  if (k === 'sea') {
    add(num(v.wave?.[i]), 'waves', '파도', `${f1(v.wave?.[i])}m`, waveFeel(v.wave?.[i]));
    add(num(v.current?.[i]), 'arrows-left-right', '물 흐름', `${v.current?.[i]?.toFixed(2)}m/s`, curFeel(v.current?.[i]));
    const sst = v.sst?.[i]; add(num(sst), 'thermometer-simple', '물 온도', `${Math.round(sst)}°C`, [sst >= 27 ? '따뜻함' : sst >= 24 ? '살짝 시원함' : sst >= 20 ? '차가움' : '많이 차가움', waterFeel(sst).replace(/입니다\.?$/, '').replace(/\.$/, '')]);
    add(num(v.wind?.[i]), 'wind', '바람', `${f1(v.wind?.[i])}m/s`, seaWindFeel(v.wind?.[i]));
    rainChip();
  } else if (k === 'surf') {
    const h = v.swell?.[i] ?? v.wave?.[i], per = v.swellPeriod?.[i] ?? v.wavePeriod?.[i], w = v.wind?.[i];
    add(num(h), 'waves', '파도', `${f1(h)}m`, surfFeel(h));
    add(num(per), 'timer', '주기', `${Math.round(per)}초`, periodFeel(per));
    add(num(w), 'wind', '바람', `${f1(w)}m/s`, w < 4 ? ['약한 바람', '파도 면이 깨끗'] : w < 7 ? ['보통 바람', '면이 조금 흐트러짐'] : ['센 바람', '파도가 부서지고 지저분']);
    const sst = v.sst?.[i], su = suitAdvice(sst, 'surf'); add(num(sst), 'thermometer-simple', '물 온도', `${Math.round(sst)}°C`, [sst >= 24 ? '따뜻함' : sst >= 18 ? '시원함' : '차가움', su ? `슈트 ${su}` : '']);
  } else if (k === 'fish') {
    add(num(v.wave?.[i]), 'waves', '파도', `${f1(v.wave?.[i])}m`, waveFeel(v.wave?.[i]));
    add(num(v.wind?.[i]), 'wind', '바람', `${f1(v.wind?.[i])}m/s`, seaWindFeel(v.wind?.[i]));
    const td = v.tide, up = td && num(td[i]) ? (td[i + 1] ?? td[i]) - (td[i - 1] ?? td[i]) : null;
    add(num(up), up > 0 ? 'arrow-up' : 'arrow-down', '물때', up > 0 ? '들물' : '날물', up > 0 ? ['물 들어오는 중', '갯벌·바닷길에 남아 있지 않기'] : ['물 빠지는 중', '다시 차오르는 시각 확인']);
    rainChip();
  } else if (k === 'astro') {
    const c = v.cloud?.[i];
    add(num(c), 'cloud', '구름', `${Math.round(c)}%`, c < 20 ? ['별 잘 보임', '구름이 거의 없음'] : c < 50 ? ['군데군데 가림', '구름 사이로 찍기'] : ['별 대부분 가림', '구름이 많음']);
    let m = null; try { const mp = moonPos(top.h.ms, p.lat, p.lon); m = { up: mp.altitude > 0, il: Math.round(moonIllum(top.h.ms) * 100) }; } catch { /* 계산 못 하면 생략 */ }
    if (m) add(true, 'moon', '달', m.up ? `떠 있음 · ${m.il}%` : '지평선 아래', !m.up || m.il < 25 ? ['하늘이 어두움', '은하수 찍기 좋음'] : m.il < 60 ? ['달빛 조금', '희미한 별은 묻힘'] : ['밝은 달', '은하수가 잘 안 보임']);
    const aod = v.aod?.[i], pm = v.pm25?.[i];
    if (num(aod) || num(pm)) { const ok = num(aod) ? aod < 0.1 : pm < 15, mid = num(aod) ? aod < 0.2 : pm < 35;
      add(true, 'drop', '미세먼지·연무', num(aod) ? `AOD ${aod.toFixed(2)}` : `${Math.round(pm)}㎍/㎥`, ok ? ['공기가 맑음', '별이 또렷'] : mid ? ['조금 뿌염', '은하수 대비가 약간 낮음'] : ['뿌연 하늘', '별이 흐리고 불빛이 번짐']); }
    const w = v.wind?.[i]; add(num(w), 'wind', '바람', `${f1(w)}m/s`, w < 4 ? ['바람 약함', '삼각대 흔들림 없음'] : w < 7 ? ['바람 조금', '삼각대를 낮게'] : ['바람 셈', '장노출 사진이 흔들림']);
  } else if (k === 'drone') {
    const w = v.wind120?.[i] ?? v.wind?.[i];
    add(num(w), 'wind', '120m 바람', `${f1(w)}m/s`, w < 5 ? ['기체가 잘 버팀', '흔들림 거의 없음'] : w < 7.5 ? ['조금 흔들림', '돌아올 때 맞바람 주의'] : w < 10 ? ['많이 흔들림', '작은 기체는 밀림'] : ['기체가 못 버틸 수 있음', '날리지 않기']);
    const g = v.gust?.[i]; add(num(g), 'wind', '돌풍(지상)', `${f1(g)}m/s`, g < 12 ? ['이착륙 무난', '갑자기 센 바람 적음'] : ['이착륙 때 밀림', '사람 없는 곳에서']);
    add(num(v.vis?.[i]), 'eye', '시정', `${f1(v.vis?.[i] / 1000)}km`, visFeel(v.vis?.[i]));
    const t = v.temp?.[i]; add(num(t), 'thermometer-simple', '기온', `${Math.round(t)}°C`, t < 0 ? ['배터리 빨리 닳음', '비행 시간이 짧아짐'] : t < 10 ? ['배터리 조금 약해짐', '예비 배터리 챙기기'] : ['배터리 무난', '']);
    rainChip();
  } else if (k === 'tandem') {
    if (a.id === 'aviation') add(num(v.vis?.[i]), 'eye', '시정', `${f1(v.vis?.[i] / 1000)}km`, visFeel(v.vis?.[i]));
    const lo = v.cloudLow?.[i]; add(num(lo), 'cloud', '낮은 구름', `${Math.round(lo)}%`, lo < 25 ? ['낮은 구름 적음', '시야 트임'] : lo < 50 ? ['낮은 구름 조금', '기다릴 수 있음'] : ['낮은 구름 많음', '이륙이 미뤄질 수 있음']);
    const w = v.wind?.[i]; add(num(w), 'wind', '지상 바람', `${f1(w)}m/s`, w < 5 ? ['바람 약함', '이착륙 무난'] : w < 8 ? ['바람 조금 셈', '대기할 수 있음'] : ['바람 셈', '취소될 수 있음']);
    // 높은 하늘 바람: 판정과 같은 기준으로(스카이 = 약 3km와 1.5km 중 더 나쁜 쪽, 패러 = 약 1.5km)
    if (a.id === 'skydive') {
      const w15 = v.wind850?.[i], w3 = v.wind700?.[i];
      const r15 = w15 == null ? 0 : w15 < 10 ? 0 : w15 < 15 ? 1 : 2, r3 = w3 == null ? 0 : w3 < 15 ? 0 : w3 < 22 ? 1 : 2, r = Math.max(r15, r3), useHi = r3 >= r15 && w3 != null;
      const val = useHi ? w3 : w15, lab = useHi ? '약 3km 바람' : '약 1.5km 바람';
      add(num(val), 'wind', lab, `${f1(val)}m/s`, r === 0 ? ['높은 곳도 무난', '자유낙하 중 흘러가는 정도 보통'] : r === 1 ? ['높은 곳 바람 셈', '이탈 지점 조정 · 업체가 판단'] : ['높은 곳 바람 매우 셈', '진행 어려울 수 있음']);
    } else if (a.id !== 'aviation') {
      const hi = v.wind850?.[i];
      add(num(hi), 'wind', '높은 하늘 바람(약 1.5km)', `${f1(hi)}m/s`, hi < 8 ? ['높은 곳도 무난', ''] : hi < 12 ? ['높은 곳 바람 셈', '업체가 판단'] : ['높은 곳 바람 매우 셈', '진행 어려울 수 있음']);
    }
    rainChip();
  } else if (k === 'hike') {
    const t = v.feels?.[i] ?? v.temp?.[i];
    add(num(t), 'thermometer-simple', '체감온도', `${Math.round(t)}°C`, tempFeel(t));
    const g = v.gust?.[i]; add(num(g), 'wind', '돌풍', `${f1(g)}m/s`, g < 10 ? ['능선도 무난', ''] : g < 15 ? ['능선에서 휘청', '겉옷·모자끈'] : ['능선 위험', '바람 피하는 길로']);
    rainChip();
    const T0 = v.temp?.[i], Td = v.dew?.[i];
    if (num(T0) && num(Td)) { const base = Math.round(125 * Math.max(0, T0 - Td)); add(true, 'cloud', '구름 바닥', `약 ${base}m(지면 위)`, base < 300 ? ['낮은 구름', '산 위는 구름 속 · 길 헷갈림 주의'] : base < 1000 ? ['중간 구름', '높은 봉우리는 구름 속일 수 있음'] : ['구름이 높음', '시야 트임']); }
  } else if (k === 'camp') {
    const hrs = top.day?.hours || [], temps = hrs.map(x => v.temp?.[x.i]).filter(num), lo = temps.length ? Math.min(...temps) : v.temp?.[i];
    add(num(lo), 'thermometer-simple', '밤 최저 기온', `${Math.round(lo)}°C`, tempFeel(lo));
    const g = v.gust?.[i]; add(num(g), 'wind', '돌풍', `${f1(g)}m/s`, g < 8 ? ['텐트 무난', ''] : g < 13 ? ['텐트가 흔들림', '팩·스트링 단단히'] : ['텐트가 버티기 힘듦', '타프는 접기']);
    rainChip();
    const T0 = v.temp?.[i], Td = v.dew?.[i];
    if (num(T0) && num(Td)) add(true, 'drop', '이슬', `기온−이슬점 ${f1(T0 - Td)}°C`, T0 - Td < 2 ? ['이슬·결로 많음', '환기 구멍 열기'] : ['결로 적음', '']);
  }
  return out.slice(0, 5);
}

// 챙길 것 · 처음이라면 · 낱말 풀이
function guideOf(a, data, top) {
  const k = KIND[a.id], v = data.v, i = top.h.i, sst = v.sst?.[i];
  if (k === 'sea') return {
    bring: ['마스크·스노클·핀', suitAdvice(sst, 'dive') ? `슈트 ${suitAdvice(sst, 'dive')}` : '슈트', '물·자외선 차단', a.id === 'scuba' ? '자격증·로그북' : '부이(가이드가 준비하는지 확인)'],
    first: ['혼자 들어가지 말고 버디·가이드와', '보트·부이에서 멀어지지 않기', '흐름이 있으면 줄을 잡고 이동'],
    words: [['너울', '먼 바다에서 밀려오는 큰 물결. 바람이 없어도 들어옵니다.'], ['해류·조류', '바닷물이 한쪽으로 흐르는 것. 세면 몸이 떠밀립니다.'], ['시야', '물속에서 앞이 보이는 거리.'], ['드롭오프(월)', '바닥이 절벽처럼 깊게 떨어지는 지형.']] };
  if (k === 'surf') return {
    bring: [suitAdvice(sst, 'surf') ? `슈트 ${suitAdvice(sst, 'surf')}` : '웻슈트', '보드(처음이면 큰 소프트보드 빌리기)', '리쉬(발목 줄)', '자외선 차단·물'],
    first: ['강습부터 받기', '발이 닿는 곳에서만, 안전요원 깃발 안에서', '다른 사람이 타는 파도에 끼어들지 않기'],
    words: [['너울(스웰)', '먼 바다에서 온 파도. 서핑의 진짜 재료입니다.'], ['주기', '파도와 파도 사이 시간. 길수록 힘이 셉니다.'], ['온쇼어·오프쇼어', '바다→육지 바람(면이 지저분) / 육지→바다 바람(면이 깨끗).'], ['세트', '큰 파도가 몇 개씩 무리로 들어오는 것.']] };
  if (k === 'fish') return {
    bring: ['구명조끼', '미끄럼 방지 신발', '물때표', '손전등(새벽·밤)'],
    first: ['갯바위·방파제 끝은 피하기', '큰 너울이 오면 바로 물러나기', '간조 때 들어간 곳은 물이 차기 전에 나오기'],
    words: [['물때', '바닷물이 들고 나는 시간표.'], ['사리·조금', '사리는 물높이 차이가 큰 때(물살 셈), 조금은 작은 때.'], ['들물·날물', '물이 들어오는 때 / 빠지는 때.'], ['너울', '바람이 없어도 먼 바다에서 밀려오는 큰 물결.']] };
  if (k === 'astro') return {
    bring: ['삼각대', '여분 배터리(추우면 빨리 닳음)', '붉은 불빛 손전등', '두꺼운 겉옷·담요'],
    first: ['도시 불빛에서 먼 곳으로', '달이 없거나 진 시간 고르기', '눈이 어둠에 익게 20분 기다리기'],
    words: [['광해', '도시 불빛 때문에 밤하늘이 밝아지는 것.'], ['NPF', '별이 점으로 찍히는 최대 노출 시간을 어림하는 공식.'], ['은하수 중심', '은하수에서 가장 밝은 부분. 한국에선 대략 봄~가을에 보입니다.'], ['박명', '해가 진 뒤에도 하늘이 밝은 시간. 완전한 밤은 해가 지평선 18° 아래일 때.']] };
  if (k === 'drone') return {
    bring: ['예비 배터리', '프로펠러 여분', '휴대폰 충전기', '비행 승인·보험 확인'],
    first: ['비행 금지 구역은 드론 안내에서 확인', '눈으로 보이는 거리 안에서만', '배터리가 넉넉할 때 일찍 돌아오기'],
    words: [['돌풍', '잠깐씩 세게 부는 바람. 평균 바람보다 위험합니다.'], ['시정', '눈으로 멀리 보이는 거리.'], ['자동 귀환(RTH)', '신호가 끊기면 이륙 지점으로 돌아오는 기능. 맞바람이면 오래 걸립니다.'], ['풍속 저항', '기체가 버틸 수 있는 바람 세기(기체 설명서 기준).']] };
  if (k === 'tandem') return {
    bring: ['예약 확인·신분증', '끈 있는 운동화', '바람막이·장갑(높은 곳은 추움)', '시간 여유(대기할 수 있음)'],
    first: ['진행 여부는 업체가 정합니다', '출발 전 업체에 전화로 확인', '날씨로 미뤄질 수 있으니 일정 여유 두기'],
    words: a.id === 'aviation' ? [['시정', '눈으로 멀리 보이는 거리.'], ['측풍', '활주로를 가로질러 부는 바람. 세면 착륙이 어렵습니다.'], ['운고', '구름 바닥의 높이.']]
      : a.id === 'paraglide' ? [['열기류', '데워진 땅에서 올라가는 공기. 오래 떠 있게 해 주지만 한낮엔 출렁입니다.'], ['이륙장', '산 위에서 뛰어오르는 곳. 바람이 앞에서 불어야 합니다.'], ['텐덤', '조종사와 둘이 함께 타는 체험 비행.']]
        : [['텐덤', '강사와 몸을 묶고 함께 뛰는 체험 낙하.'], ['캐노피', '펼쳐진 낙하산.'], ['운고', '구름 바닥의 높이. 낮으면 이륙이 미뤄집니다.']] };
  if (k === 'hike') return {
    bring: ['바람막이·보온 겉옷', '물·간식', '헤드랜턴', '등산화·스틱'],
    first: ['일찍 출발해 해 지기 전에 내려오기', '능선은 아래보다 바람·추위가 훨씬 셈', '입산 통제는 국립공원 안내 확인'],
    words: [['체감온도', '바람 때문에 실제보다 더 춥게 느끼는 온도.'], ['돌풍', '잠깐씩 세게 부는 바람.'], ['운해', '구름이 발아래 바다처럼 깔린 모습.'], ['상고대', '나뭇가지에 하얗게 얼어붙은 서리.']] };
  if (k === 'camp') return {
    bring: ['침낭(밤 최저 기온보다 컴포트 온도가 낮은 것)', '단열 매트', '여분 팩·스트링', '방수 덮개·랜턴'],
    first: ['허가된 캠핑장에서', '바람 막힌 자리로, 물가·큰 나무 밑은 피하기', '난로·화로는 텐트 밖에서, 환기 필수'],
    words: [['돌풍', '잠깐씩 세게 부는 바람. 텐트가 무너지는 건 대개 돌풍 때문입니다.'], ['이슬점', '공기가 이 온도까지 식으면 물이 맺힙니다.'], ['결로', '텐트 안쪽에 물방울이 맺히는 것.'], ['컴포트 온도', '침낭 안에서 편하게 잘 수 있는 기온(제조사 표기).']] };
  return { bring: [], first: [], words: [] };
}

export function easyCard(a, p, data, top, hhmm) {
  const lv = Math.max(0, Math.min(3, top.h.level));
  const t = top.best && top.best.level < 3 ? `${hhmm(top.best.from, data.offset)}~${hhmm(top.best.to, data.offset)}` : null;
  const why = reasonOf(top.h);
  const feels = feelsOf(a, p, data, top);
  const g = guideOf(a, data, top);
  return `<section class="panel easy">
    <p class="ez-act">${ico('hand-pointing')}<span>${actionLine(a, lv, t).split(/(?<=\.)\s+/).map(s => `<span>${esc(s)}</span>`).join(' ')}${why ? `<small class="ez-why"><span>왜?</span> <span>${esc(why[0])}</span> <span>${esc(why[1])}</span></small>` : ''}</span></p>
    ${feels.length ? `<ul class="ez-feel">${feels.map(x => `<li><span class="ez-ic">${ico(x.ic)}</span><span class="ez-t"><b>${esc(x.f[0])}</b>${x.f[1] ? `<small>${esc(x.f[1])}</small>` : ''}</span><em>${esc(x.k)} ${esc(x.n)}</em></li>`).join('')}</ul>` : ''}
    <div class="ez-two">
      <div><p class="ez-h">${ico('backpack')}챙길 것</p><ul class="ez-list">${g.bring.map(b => `<li>${esc(b)}</li>`).join('')}</ul></div>
      <div><p class="ez-h">${ico('lifebuoy')}처음이라면</p><ul class="ez-list">${g.first.map(b => `<li>${esc(b)}</li>`).join('')}</ul></div>
    </div>
    ${g.words.length ? `<details class="ez-words"><summary>${ico('book-open')}낱말 풀이<i class="ph ph-caret-down"></i></summary>
      <dl>${g.words.map(([w, d]) => `<dt>${esc(w)}</dt><dd>${esc(d)}</dd>`).join('')}</dl></details>` : ''}
    <button class="ez-more" data-ez-more>${ico('list-magnifying-glass')}자세히 보기</button>
  </section>`;
}

/* 7안(12-16): 판정 근거 두 줄·한눈에 칸·시간별 판이 같은 낱말을 쓰도록 꺼내 쓰는 길 */
export const easyFeels = (a, p, data, h, day) => feelsOf(a, p, data, { h, day });
export const easyGuide = (a, data, h) => guideOf(a, data, { h });
export const easyAction = (a, lv, t) => actionLine(a, lv, t);

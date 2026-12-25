// 판정 해설 한 곳(12-25 대표 확정): 장소 화면 두 문장과 목록 한 줄을 여기서만 만든다. 화면마다 이유가 다르던 것(Fable 1번)의 뿌리를 없앰.
//  첫 문장 LEAD = 어떤 곳이고 무엇이 있어야 하는지, 둘째 문장 = 그날 날씨와 대비할 것, list = 목록·첫 화면·내 여행에 쓰는 짧은 말(숫자 없이)
//  '~해서 GO입니다' 라고 쓰지 않는다. 문장을 바꾸면 tools/i18n/say_text.py 도 같이(5개 언어).
export const LEAD = {
  outdoor_etc: '바깥을 걸으며 둘러보는 곳입니다.', city: '거리와 건물을 걸으며 구경하는 곳입니다.', oldtown: '오래된 골목을 걸어서 둘러보는 곳입니다.', castle: '성과 궁전을 걸어서 둘러보는 곳입니다.',
  ruin: '옛 유적을 걸어서 둘러보는 곳입니다.', landmark: '건물과 주변 풍경을 보는 명소입니다.', park: '나무와 풀밭 사이를 걷는 공원입니다.', zoo: '동물을 보며 바깥을 걷는 곳입니다.',
  theme: '바람이 세면 놀이기구가 멈출 수 있는 곳입니다.', event: '바깥에서 열리는 행사입니다.', culture: '그곳의 생활과 문화를 만나는 곳입니다.', religion: '건물 안팎을 함께 둘러보는 곳입니다.',
  spring: '바깥이 서늘할 때 더 좋은 온천입니다.', cave: '비가 많이 오면 물이 찰 수 있는 동굴입니다.', zip: '바람이 세면 멈추는 탈거리입니다.', bike: '길이 말라 있어야 달리기 좋은 곳입니다.',
  horse: '말을 타고 바깥을 도는 곳입니다.', climb: '바위가 말라 있어야 오를 수 있는 곳입니다.', ski: '춥고 눈이 쌓여 있어야 좋은 스키장입니다.', glacier: '춥고 맑아야 보기 좋은 빙하입니다.',
  safari: '아침과 저녁에 동물이 잘 보이는 곳입니다.', balloon: '바람이 아주 약해야 뜰 수 있는 열기구입니다.', paddle: '노를 저어 타는 배라 바람이 약해야 좋습니다.', raft: '비 온 뒤 강물이 넉넉해야 좋은 래프팅입니다.',
  whale: '바다가 잔잔해야 고래를 찾기 쉬운 곳입니다.', boat: '물결이 낮아야 편하게 타는 배입니다.', swim: '물이 따뜻하고 파도가 낮아야 좋은 물놀이 장소입니다.', coast: '바다를 보며 걷는 해안입니다.',
  view: '멀리까지 보여야 제맛인 전망 명소입니다.', mountain: '구름이 걷혀야 잘 보이는 풍경입니다.', waterfall: '비가 온 뒤 물이 불면 더 시원한 폭포입니다.', flower: '꽃과 나무를 보며 걷는 곳입니다.',
  aurora: '하늘이 어둡고 맑아야 보이는 오로라입니다.', sunset: '낮은 구름이 적어야 지는 해가 보이는 곳입니다.', sunrise: '낮은 구름이 적어야 뜨는 해가 보이는 곳입니다.',
  freedive: '파도가 잔잔해야 들어갈 수 있는 바다입니다.', snorkel: '파도가 잔잔해야 들어갈 수 있는 바다입니다.', scuba: '파도가 잔잔해야 들어갈 수 있는 바다입니다.', fresh: '맑은 물속을 보러 가는 곳입니다.',
  surf: '파도가 있어야 탈 수 있는 스포츠입니다.', fish: '물결과 바람이 잔잔해야 좋은 낚시터입니다.', stars: '어둡고 맑아야 별이 보이는 곳입니다.', paraglide: '바람이 알맞아야 날 수 있는 스포츠입니다.',
  skydive: '구름이 적고 바람이 약해야 뛸 수 있는 스포츠입니다.', flight: '구름이 높고 시야가 트여야 하는 비행입니다.', hike: '산길을 오래 걷는 코스입니다.', camp: '바깥에서 하룻밤을 보내는 곳입니다.',
  // 조건 꼬리표로 나눈 것(data/nh/mode.json)
  icefest: '추워야 얼음과 눈이 녹지 않는 곳입니다.', snowview: '눈과 얼음이 있어야 볼 수 있는 겨울 풍경입니다.', snowact: '눈과 얼음 위에서 즐기는 겨울 활동입니다.', kite: '바람이 불어야 탈 수 있는 스포츠입니다.',
  wave: '높은 파도가 볼거리인 해안입니다.', cloudsea: '산 아래로 깔리는 구름을 보는 곳입니다.', night: '해가 진 뒤에 보러 가는 곳입니다.',
};
export const INDOOR = '실내라 날씨와 상관없이 갈 수 있습니다.';
const WATER = new Set(['freedive', 'snorkel', 'scuba', 'surf', 'swim', 'paddle', 'raft', 'kite', 'fish', 'boat', 'whale']);
const SEA = new Set(['freedive', 'snorkel', 'scuba', 'swim', 'paddle', 'boat', 'whale', 'fish']);
const SKY = new Set(['stars', 'aurora', 'sunset', 'sunrise']), AIR = new Set(['skydive', 'flight', 'paraglide', 'balloon']);
export const COLD = new Set(['icefest', 'snowview', 'snowact', 'ski', 'glacier']);
const n1 = v => String(Math.round(v * 10) / 10), n0 = v => String(Math.round(v));
const deg = v => (Math.round(v) < 0 ? `영하 ${Math.abs(Math.round(v))}도` : `${Math.round(v)}도`);

// 걸린 항목 하나 → [둘째 문장, 짧은 말]. r = {lv, k, c, t}, x = 그 시간 값
function bad(sub, r, x) {
  const no = r.lv >= 3, k = r.k, c = r.c, W = WATER.has(sub);
  if (c === 'storm') return ['천둥과 번개가 예보되어 실내에 머무르시기 바랍니다.', '천둥과 번개가 예보됐습니다'];
  if (c === 'ice') return ['길이 얼어 미끄러울 수 있으니 조심하시기 바랍니다.', '길이 얼 수 있습니다'];
  if (c === 'dark') return arguments[1]?.dusk ? ['아직 하늘이 밝은 시간입니다.', '아직 하늘이 밝은 시간입니다'] : ['해가 지지 않아 어두운 시간이 없습니다.', '어두운 시간이 없습니다'];
  if (c === 'season') return ['시즌이 지났거나 아직 이른 때입니다.', '시즌이 아닌 때입니다'];
  if (c === 'time') return ['한낮에는 동물이 쉬어 잘 안 보일 수 있습니다.', '한낮에는 동물이 쉽니다'];
  if (c === 'moon') return sub === 'aurora' ? ['달이 밝아 오로라가 흐리게 보일 수 있습니다.', '달이 밝습니다'] : ['달이 밝아 희미한 별은 잘 안 보일 수 있습니다.', '달이 밝습니다'];
  if (c === 'melt') return [`기온이 ${deg(x.t)}로 올라 눈과 얼음이 녹을 수 있습니다.`, '눈과 얼음이 녹을 수 있습니다'];
  if (c === 'nowave') return ['파도 자료가 없어 현지 확인이 필요합니다.', '파도 자료가 없습니다'];
  if (k === 'sn') return [no ? '눈이 많이 내려 길이 막힐 수 있습니다.' : '눈이 많이 내려 운영이 바뀔 수 있습니다.', '눈이 많이 옵니다'];
  if (c === 'flood') return x.r12 >= 10 || x.r72 >= 20 ? ['최근 비가 많이 와 물이 불어 있을 수 있습니다.', '물이 불어 있을 수 있습니다'] : [`비 올 확률이 ${n0(x.pp)}%라 물이 불어날 수 있습니다.`, '비가 올 수 있습니다'];
  if (c === 'cur') return ['해류가 빨라 떠밀리지 않게 조심하시기 바랍니다.', '해류가 빠릅니다'];
  if (c === 'haze') return ['먼지와 연무로 하늘이 뿌옇게 보일 수 있습니다.', '하늘이 뿌옇습니다'];
  if (c === 'dew') return ['밤이슬이 맺힐 수 있으니 장비를 덮어 두시기 바랍니다.', '밤이슬이 맺힐 수 있습니다'];
  if (c === 'period') return ['파도 간격이 짧아 타기 어려울 수 있습니다.', '파도 간격이 짧습니다'];
  if (c === 'unst') return ['공기 흐름이 불안정해 많이 흔들릴 수 있습니다.', '공기 흐름이 불안정합니다'];
  if (c === 'dry') return ['최근 비가 적어 물이 적을 수 있습니다.', '물이 적을 수 있습니다'];
  if (/^r\d+$/.test(k) || c === 'wet') return ['최근 내린 비로 바닥이 젖어 있을 수 있습니다.', '바닥이 젖어 있을 수 있습니다'];
  if (c === 'rain' || c === 'snow') {
    if (SKY.has(sub)) return ['눈이나 비로 하늘이 보이지 않을 수 있습니다.', '하늘이 가려질 수 있습니다'];
    if (W && x.wn === '눈') return no ? ['눈이 내려 다른 날로 미루시기 바랍니다.', '눈이 옵니다'] : ['눈이 올 수 있어 물 밖이 추울 수 있습니다.', '눈이 올 수 있습니다'];
    if (x.wn === '눈') return x.mm >= .1 ? no ? ['눈이 많이 내려 길이 미끄럽고 앞이 잘 안 보일 수 있습니다.', '눈이 많이 옵니다'] : ['눈이 내리니 미끄러지지 않게 조심하시기 바랍니다.', '눈이 옵니다'] : ['눈이 올 수 있으니 미끄러지지 않게 조심하시기 바랍니다.', '눈이 올 수 있습니다'];
    if (x.wn === '눈이나 비' && x.mm < .1) return ['눈이나 비가 올 수 있으니 대비하시기 바랍니다.', '눈이나 비가 올 수 있습니다'];
    if (x.mm >= .1) return no ? [`비가 시간당 ${n1(x.mm)}mm 내려 다른 날로 미루시기 바랍니다.`, '비가 옵니다'] : W ? ['비가 조금 내려 물 밖이 추울 수 있습니다.', '비가 조금 옵니다'] : ['비가 조금 내리니 우산을 준비하시기 바랍니다.', '비가 조금 옵니다'];
    return W ? [`비 올 확률이 ${n0(x.pp)}%이니 출발 전에 다시 확인하시기 바랍니다.`, '비가 올 수 있습니다'] : [`비 올 확률이 ${n0(x.pp)}%이니 우산을 준비하시기 바랍니다.`, '비가 올 수 있습니다'];
  }
  if (c === 'weak') return [`바람이 초속 ${n1(x.ws)}m로 약하여 즐기기 아쉬울 수 있습니다.`, '바람이 약합니다'];
  if (c === 'lowwave') return [`파도가 ${n1(x.wave)}m로 낮아 타기 아쉬울 수 있습니다.`, '파도가 낮습니다'];
  if (c === 'wind') {
    if (k === 'w120' || /상층|km 바람|120m/.test(k)) return ['높은 곳의 바람이 강하니 조심하시기 바랍니다.', '높은 곳의 바람이 셉니다'];
    if ((k === 'g' || /돌풍/.test(k)) && x.g != null) return no ? [`돌풍이 초속 ${n0(x.g)}m까지 불어 다른 날로 미루시기 바랍니다.`, '돌풍이 붑니다'] : [`돌풍이 초속 ${n0(x.g)}m까지 부니 조심하시기 바랍니다.`, '돌풍이 붑니다'];
    return no ? [`바람이 초속 ${n0(x.ws)}m로 강하여 다른 날로 미루시기 바랍니다.`, '바람이 강합니다'] : [`바람이 초속 ${n0(x.ws)}m로 부니 조심하시기 바랍니다.`, '바람이 셉니다'];
  }
  if (c === 'wave') {
    if (x.wave == null) return ['파도 자료가 없어 현지 확인이 필요합니다.', '파도 자료가 없습니다'];
    return [no ? SEA.has(sub) || sub === 'surf' ? `파도가 ${n1(x.wave)}m로 높아 물에 들어가지 않으시기 바랍니다.` : `파도가 ${n1(x.wave)}m로 높으니 물가에 가까이 가지 않으시기 바랍니다.` : `파도가 ${n1(x.wave)}m까지 일 수 있으니 조심하시기 바랍니다.`, '파도가 높습니다'];
  }
  if (c === 'water') return x.sst != null ? [`수온이 ${n0(x.sst)}도로 차가워 보온 장비가 필요합니다.`, '물이 차갑습니다'] : ['공기가 서늘해 물놀이하기에는 추울 수 있습니다.', '물놀이하기에는 서늘합니다'];
  if (k === 'vis' || c === 'vis') return [45, 48].includes(x.wc) ? ['안개로 앞이 거의 보이지 않을 수 있습니다.', '안개가 낍니다'] : x.vis != null && x.vis >= 1000 ? [`시야가 ${n0(x.vis / 1000)}km로 짧아 멀리 보이지 않을 수 있습니다.`, '시야가 흐립니다'] : ['시야가 1km도 되지 않아 앞이 잘 보이지 않을 수 있습니다.', '앞이 잘 보이지 않습니다'];
  if ((k === 'cl' || c === 'low' || c === 'cloud') && AIR.has(sub)) return no ? [`구름이 ${n0(Math.max(x.cl, x.c))}%라 하늘에 오르기 어렵습니다.`, '구름이 많습니다'] : [`구름이 ${n0(Math.max(x.cl, x.c))}%라 기다리는 시간이 길어질 수 있습니다.`, '구름이 많습니다'];
  if (k === 'cl' || c === 'low') return no ? [`낮은 구름이 ${n0(x.cl)}%라 풍경이 가려질 수 있습니다.`, '구름에 가려 잘 안 보입니다'] : [`낮은 구름이 ${n0(x.cl)}%라 일부가 가려질 수 있습니다.`, '구름에 가릴 수 있습니다'];
  if (c === 'cloud' || c === 'view') return no ? [`구름이 하늘을 ${n0(Math.max(x.c, x.cl))}% 덮어 보기 어렵습니다.`, '구름에 가려 잘 안 보입니다'] : [`구름이 하늘을 ${n0(Math.max(x.c, x.cl))}% 덮어 가려질 수 있습니다.`, '구름에 가릴 수 있습니다'];
  if (c === 'heat') return no ? [`체감 온도가 ${deg(x.at)}까지 올라 한낮은 피하시기 바랍니다.`, '많이 덥습니다'] : [`체감 온도가 ${deg(x.at)}까지 오르니 물을 넉넉히 준비하시기 바랍니다.`, '많이 덥습니다'];
  if (c === 'cold') { const v = x.at ?? x.t; return v > 5 ? [`체감 온도가 ${deg(v)}로 서늘하니 겉옷을 준비하시기 바랍니다.`, '서늘합니다'] : no ? [`체감 온도가 ${deg(v)}까지 내려가 오래 머물기 어렵습니다.`, '많이 춥습니다'] : [`체감 온도가 ${deg(v)}까지 내려가니 방한에 대비하시기 바랍니다.`, '많이 춥습니다']; }
  return no ? ['날씨가 기준을 넘어 다른 날로 미루시기 바랍니다.', '날씨가 기준을 넘습니다'] : ['걸리는 조건이 있으니 아래를 확인하시기 바랍니다.', '걸리는 조건이 있습니다'];
}
// 걸린 것이 없을 때: 그 활동에서 가장 궁금한 값부터
function good(sub, x, o) {
  const at = x.at ?? x.t, late = o.late, wetW = late?.wn;
  if (sub === 'wave' && x.wave != null) return x.wave >= 3 ? [`파도가 ${n1(x.wave)}m까지 높으니 물가에서 떨어져 관람하시기 바랍니다.`, '파도가 높습니다'] : [`파도가 ${n1(x.wave)}m로 예보됐으니 물가에서 떨어져 관람하시기 바랍니다.`, `파도가 ${n1(x.wave)}m입니다`];
  if (sub === 'kite') return [`바람이 초속 ${n1(x.ws)}m로 타기 알맞습니다.`, '바람이 타기 알맞습니다'];
  if (sub === 'surf' && x.wave != null) return [`파도가 ${n1(x.wave)}m로 타기 알맞습니다.`, '파도가 타기 알맞습니다'];
  if (sub === 'cloudsea') return ['운해가 끼는지는 예보로 알 수 없어 현지 확인이 필요합니다.', '운해는 현지 확인이 필요합니다'];
  if ((sub === 'stars' || sub === 'aurora') && x.c <= 35) return [`구름이 ${n0(x.c)}%로 적어 하늘이 잘 보입니다.`, '하늘이 맑습니다'];
  if ((sub === 'sunset' || sub === 'sunrise') && x.cl <= 40) return [`낮은 구름이 ${n0(x.cl)}%로 적어 해가 잘 보입니다.`, '해가 잘 보입니다'];
  if (COLD.has(sub) && at <= 5) return [`체감 온도가 ${deg(at)}이니 방한에 대비하시기 바랍니다.`, at <= -15 ? '춥지만 즐기기 좋은 날씨입니다' : '즐기기 좋은 날씨입니다'];
  if (late) return wetW === '눈' ? [`${late.hr}시부터 눈이 올 수 있으니 그 전에 다녀오시기 바랍니다.`, `${late.hr}시부터 눈이 옵니다`] : [`${late.hr}시부터 비가 올 수 있으니 그 전에 다녀오시기 바랍니다.`, `${late.hr}시부터 비가 옵니다`];
  if (SEA.has(sub) && x.wave != null) return x.wave <= .5 ? [`파도가 ${n1(x.wave)}m로 잔잔합니다.`, '바다가 잔잔합니다'] : [`파도가 ${n1(x.wave)}m로 세지 않습니다.`, '파도가 세지 않습니다'];
  if (o.part) return [`${o.part[0]}시부터 ${o.part[1]}시까지가 가장 좋습니다.`, `${o.part[0]}시부터 ${o.part[1]}시까지 좋습니다`];
  if (!WATER.has(sub) && at != null && at <= 0) return [`비 걱정은 없지만 체감 온도가 ${deg(at)}이니 따뜻하게 입으시기 바랍니다.`, '비 걱정은 없지만 춥습니다'];
  if (at != null && at >= 30) return [`체감 온도가 ${deg(at)}까지 오르니 물을 넉넉히 준비하시기 바랍니다.`, '비 걱정은 없지만 덥습니다'];
  if (x.pp >= 30) return x.wn === '비' ? [`비 올 확률이 ${n0(x.pp)}%이니 작은 우산을 준비하시기 바랍니다.`, '비가 조금 올 수 있습니다'] : ['눈이나 비가 조금 올 수 있습니다.', '눈이나 비가 조금 올 수 있습니다'];
  if ((sub === 'view' || sub === 'mountain') && x.cl <= 20 && (x.vis ?? 0) >= 15000) return ['낮은 구름이 적어 멀리까지 잘 보입니다.', '멀리까지 잘 보입니다'];
  return x.ws < 4.5 ? ['비 걱정이 없고 바람도 약합니다.', '비 걱정 없고 바람도 약합니다'] : ['비 걱정이 없는 날씨입니다.', '비 걱정 없습니다'];
}
const PRI = ['storm', 'nowave', 'dark', 'season', 'ice', 'wave', 'lowwave', 'weak', 'flood', 'snow', 'rain', 'cur', 'view', 'vis', 'low', 'cloud', 'wind', 'haze', 'unst', 'period', 'heat', 'cold', 'water', 'melt', 'dry', 'moon', 'time', 'dew'];
/* sub 종류 · lv 단계 · x 대표 시간의 값 · rs 그 시간의 항목들 · today 오늘인지 · part [시작, 끝] · late 나중에 비나 눈이 시작하는 시간 */
export function tell({ sub, lv, x, rs, today, part, late, fresh, rise, dusk }) {
  const key = fresh && /^(freedive|snorkel|scuba)$/.test(sub) ? 'fresh' : sub === 'sunset' && rise ? 'sunrise' : sub, lead = LEAD[key] || LEAD.outdoor_etc;
  const L = lv >= 2 ? rs.filter(r => r && r.lv >= 2).sort((a, b) => Math.min(b.lv, 3) - Math.min(a.lv, 3) || PRI.indexOf(a.c) - PRI.indexOf(b.c)) : [];
  const [say, list] = lv >= 2 ? bad(sub, L[0] ? { ...L[0], lv, dusk } : { lv, k: '', c: '' }, x) : good(key, x, { part, late });
  return { lead, say: today && !/^\d|^(비 걱정|최근|시즌|운해|파도 자료|해가 지지|아직|한낮)/.test(say) ? `오늘은 ${say}` : say, list };
}

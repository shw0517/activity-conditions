// 드론 "내 상황 고르기": 고른 상황에 따라 비행승인·특별비행승인·촬영·자격·신고를 알려준다.
// 근거: research/drone_rules_kr.md (항공안전법·시행령·시행규칙, 국방부 항공촬영 지침서 2026.1.1., 국토부·지방항공청 안내). 기준일 2026-12-02.
// 법적 판단이 아니라 안내다. 확인 못 한 것은 "확인 필요"로만 적는다.
const BASIS = '2026-12-02';
const Q = [
  { id: 'w', q: '기체 무게(최대이륙중량)', opts: [['s', '250g 이하'], ['m', '250g 초과~2kg'], ['l', '2kg 초과~25kg'], ['x', '25kg 초과']] },
  { id: 'use', q: '목적', opts: [['hobby', '취미'], ['biz', '돈을 받는 일(사업용)']] },
  { id: 't', q: '시간', opts: [['day', '낮'], ['night', '해 진 뒤~해 뜨기 전']] },
  { id: 'h', q: '높이(땅 기준)', opts: [['lo', '150m 미만'], ['hi', '150m 이상']] },
  { id: 'v', q: '기체를 눈으로 보면서', opts: [['y', '예'], ['n', '아니오(멀리·고글만)']] },
];
const PLACES = [
  ['ctr', '공항·비행장 근처(대개 반경 9.3km 안)'], ['p', '비행금지구역(서울 강북 P-73, 휴전선 일대, 원전 주변 등)'],
  ['park', '국립공원 안'], ['crowd', '사람 많은 곳 위(행사장·주거지 상공)'], ['mil', '군부대·보안시설이 화면에 들어옴'],
  ['owner', '해수욕장·공원·사유지(관리자 있는 곳)'], ['indoor', '사방과 천장이 막힌 실내'], ['unk', '잘 모르겠음'],
];
const state = { w: 's', use: 'hobby', t: 'day', h: 'lo', v: 'y', shoot: true, at: new Set() };

function result() {
  const s = state, at = s.at, out = [];
  const add = (lv, title, body) => out.push({ lv, title, body });
  if (at.has('indoor')) {
    add(0, '실내: 비행승인 필요 없음', '사방과 천장이 막힌 곳은 비행승인 대상이 아니고 조명이 있으면 밤에도 됩니다(국토부 안내). 사람과 물건에 위험하지 않게만 날리십시오.');
    return out;
  }
  const need = [];
  if (at.has('ctr')) need.push('관제권(공항 주변)');
  if (at.has('p')) need.push('비행금지구역');
  if (s.h === 'hi') need.push('높이 150m 이상');
  if (s.w === 'x') need.push('25kg 초과 기체');
  if (need.length) add(3, '비행승인 필요', `${need.join(', ')} 때문에 무게와 상관없이(250g 이하도) 비행승인을 받아야 합니다. 드론원스톱에서 신청하며 구역에 따라 국방부·지방항공청이 맡습니다(항공안전법 제127조, 시행규칙 제308조).`
    + (at.has('p') ? ' 비행금지구역을 승인 없이 날리면 2026년 9월 17일부터 1년 이하 징역 또는 1천만원 이하 벌금입니다(제161조 제2항).' : ''));
  else if (at.has('unk')) add(2, '비행승인 여부 확인 필요', '공항 주변·비행금지구역·제한구역인지 드론원스톱 지도에서 먼저 확인하십시오. 해당하면 무게와 상관없이 비행승인이 필요합니다.');
  else add(s.t === 'night' || s.v === 'n' ? 1 : 0, '공역 비행승인: 필요 없음', '25kg 이하 기체로 150m 미만, 공항 주변·금지구역 밖이면 공역 비행승인은 필요 없습니다(서울지방항공청 안내). 조종자 준수사항은 그대로 지켜야 합니다.' + (s.t === 'night' || s.v === 'n' ? ' 다만 밤이나 눈으로 못 보는 비행은 아래 특별비행승인이 따로 필요합니다.' : ''));
  if (s.t === 'night' || s.v === 'n') add(3, '특별비행승인 필요', `${[s.t === 'night' ? '해 진 뒤~해 뜨기 전 비행' : '', s.v === 'n' ? '눈으로 볼 수 없는 거리의 비행' : ''].filter(Boolean).join('과 ')}은 원칙적으로 금지이고, 특별비행승인을 받아야 합니다. 신청 뒤 안전기준 검사가 있어 시간이 걸립니다(시행규칙 제310조·제312조의2). 일몰 시각이 기준이라 노을 촬영도 일몰 전에 끝내야 합니다.`);
  if (s.shoot) {
    if (at.has('mil')) add(3, '촬영: 촬영금지시설', '군사·국가보안시설 등 촬영금지시설은 찍으면 안 됩니다. 책임은 촬영한 사람에게 있습니다(국방부 항공촬영 지침서 2026.1.1.).');
    else if (at.has('unk')) add(1, '촬영: 금지시설이 있는지 확인', '일반 지역은 촬영 허가가 필요 없습니다. 금지시설이 있는지 모르면 촬영 4일 전(근무일 기준)까지 드론원스톱에서 확인을 요청할 수 있습니다.');
    else add(0, '촬영: 허가 필요 없음', '촬영금지시설이 없는 일반 지역은 국방부 촬영 허가가 필요 없습니다(항공촬영 지침서 2026.1.1. 제5조). 비행승인과 촬영은 서로 별개입니다.');
  }
  if (at.has('park')) add(3, '국립공원: 별도 제한', '국립공원은 항공안전법이 아니라 자연공원법과 국립공원공단 공고로 드론 운용이 제한된다고 안내되어 있습니다. 비행승인을 받아도 풀리지 않습니다. 공고 원문은 아직 확인하지 못했으니 해당 공원 사무소에 확인하십시오.');
  if (at.has('crowd')) add(2, '사람 많은 곳 위', '주거·상업지역이나 사람이 모인 곳 위를 위험하게 나는 것은 금지된 행위입니다(시행규칙 제310조). 허가로 푸는 제도가 아니니 사람 위로 지나가지 않게 경로를 잡으십시오.');
  if (at.has('owner')) add(1, '관리자와 협의', '해수욕장·공원·사유지·문화재·항만은 비행승인과 별개로 소유자·관리자와 먼저 협의하라고 안내되어 있습니다(드론원스톱).');
  if (s.w !== 's') add(1, '조종자 증명(자격) 필요', `250g을 넘는 기체는 조종자 증명이 필요합니다(${s.w === 'm' ? '4종: 250g 초과~2kg' : s.w === 'l' ? '3종 이상: 2kg 초과는 무게에 따라 3·2종' : '1종: 25kg 초과'}). 없으면 400만원 이하 과태료입니다(항공안전법 제125조).`);
  if (s.use === 'biz' || s.w === 'l' || s.w === 'x') add(1, '기체 신고 필요', `${s.use === 'biz' ? '사업용은 무게와 상관없이' : '2kg을 넘는 기체는'} 한국교통안전공단에 신고하고 신고번호를 기체에 붙여야 합니다(시행령 제24조). 2kg 이하 취미용까지 신고 대상에 넣는 개정안이 입법예고된 상태입니다(확정 여부 확인 필요).`);
  add(1, '그날 임시 비행금지 확인', '행사·요인 방문으로 그날만 비행이 금지되는 곳이 생깁니다(NOTAM). 드론원스톱 지도의 임시비행금지구역 층이나 항공정보관리(AIM)에서 확인하고, 문자 알림도 받을 수 있습니다.');
  return out;
}

export function droneGuideHtml() {
  return `<details class="panel dguide" id="dguide" data-pane="why"><summary><b>내 상황이면 신청이 필요할까?</b><small>고르면 바로 바뀝니다 · 기준일 ${BASIS}</small><i class="ph ph-caret-down caret"></i></summary>
    <div class="dg-q">${Q.map(q => `<div class="dg-row"><span>${q.q}</span><div class="seg sm">${q.opts.map(([v, t]) => `<button data-dg="${q.id}" data-v="${v}" class="${state[q.id] === v ? 'on' : ''}">${t}</button>`).join('')}</div></div>`).join('')}
      <div class="dg-row"><span>사진·영상 촬영</span><div class="seg sm"><button data-dgs="1" class="${state.shoot ? 'on' : ''}">함</button><button data-dgs="0" class="${state.shoot ? '' : 'on'}">안 함</button></div></div>
      <div class="dg-row col"><span>날리는 곳 (여러 개 고르기)</span><div class="chips-row wrap">${PLACES.map(([v, t]) => `<button class="chipbtn ${state.at.has(v) ? 'on' : ''}" data-dga="${v}">${t}</button>`).join('')}</div></div>
    </div>
    <ul class="dg-out"></ul>
    <p class="dg-foot">법적 판단이 아니라 ${BASIS} 기준 공식 자료(항공안전법·시행령·시행규칙, 국방부 항공촬영 지침서, 국토부·지방항공청 안내)를 정리한 안내입니다. 법은 바뀝니다. 날리기 전에 <a href="https://drone.onestop.go.kr" target="_blank" rel="noopener">드론원스톱</a>과 <a href="https://aim.koca.go.kr/xNotam/index.do?type=search2&language=ko_KR" target="_blank" rel="noopener">항공고시보(NOTAM)</a>에서 확인하십시오.</p>
  </details>`;
}
export function wireDroneGuide(root) {
  const g = root.querySelector('#dguide'); if (!g) return;
  const paint = () => {
    g.querySelector('.dg-out').innerHTML = result().map(r => `<li data-lv="${r.lv}"><i></i><b>${r.title}</b><p>${r.body}</p></li>`).join('');
    g.querySelectorAll('[data-dg]').forEach(b => b.classList.toggle('on', state[b.dataset.dg] === b.dataset.v));
    g.querySelectorAll('[data-dgs]').forEach(b => b.classList.toggle('on', state.shoot === (b.dataset.dgs === '1')));
    g.querySelectorAll('[data-dga]').forEach(b => b.classList.toggle('on', state.at.has(b.dataset.dga)));
  };
  g.querySelectorAll('[data-dg]').forEach(b => b.onclick = () => { state[b.dataset.dg] = b.dataset.v; paint(); });
  g.querySelectorAll('[data-dgs]').forEach(b => b.onclick = () => { state.shoot = b.dataset.dgs === '1'; paint(); });
  g.querySelectorAll('[data-dga]').forEach(b => b.onclick = () => {
    const v = b.dataset.dga; state.at.has(v) ? state.at.delete(v) : state.at.add(v);
    if (v === 'indoor' && state.at.has('indoor')) state.at = new Set(['indoor']);   // 실내는 다른 장소와 같이 고를 수 없다
    else if (v !== 'indoor') state.at.delete('indoor');
    paint(); });
  paint();
}

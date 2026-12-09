// 종목별 계산기. 입력값을 바꾸면 바로 다시 계산한다. 처방이 아니라 참고 계산이다.
import { spec } from '../gear.js?v=20261210025920';
const r1 = x => Math.round(x * 10) / 10;
// 내 장비가 있으면 계산기 칸을 그 값으로 채운다: [종목, 계산기 번호, 칸] → [장비 종류, 사양]
const FROM_GEAR = { astrophoto: { 0: { f: ['lens', 'focal'], n: ['lens', 'aperture'], p: ['camera', 'pitch_um'], crop: ['camera', 'crop'] } }, drone: { 0: { bat: ['drone', 'flight_min'], v: ['drone', 'speed_ms'] } }, scuba: { 0: { size: ['tank', 'size_L'] } }, paraglide: { 0: { g: ['wing', 'glide'] } }, camping: { 0: { comfort: ['bag', 'comfort_c'] } }, skydive: { 1: { size: ['canopy', 'size_sqft'], w: ['canopy', 'exit_lb'] } } };
const DIR = d => ['북', '북동', '동', '남동', '남', '남서', '서', '북서'][Math.round((((d % 360) + 360) % 360) / 45) % 8];

export const TOOLS = {
  diving: [
    { title: '해류에 밀리는 거리', inputs: [['c', '해류 속도', 'm/s', 0.3], ['t', '물속에 있는 시간', '분', 3]],
      calc: ({ c, t }) => [['밀리는 거리', `${Math.round(c * t * 60)} m`]], note: '부이에서 수직으로 내려갔다 올라와도 이만큼 옆으로 밀릴 수 있습니다. 포인트 조류는 모델 값과 다를 수 있습니다.' },
    { title: '수심과 압력', inputs: [['d', '수심', 'm', 20]],
      calc: ({ d }) => [['절대 압력', `${r1(1 + d / 10)} bar`], ['폐 부피(수면 대비)', `${Math.round(100 / (1 + d / 10))}%`]], note: '보일 법칙에 따른 이론값입니다. 이퀄라이징과 하강 속도는 교육받은 방법을 따르십시오.' },
  ],
  scuba: [
    { title: '공기 소모량(SAC)', inputs: [['size', '탱크 용량', 'L', 12], ['b0', '시작 압력', 'bar', 200], ['b1', '끝 압력', 'bar', 70], ['d', '평균 수심', 'm', 15], ['t', '잠수 시간', '분', 45]],
      calc: ({ size, b0, b1, d, t }) => { const sac = (b0 - b1) * size / t / (1 + d / 10); return [['수면 환산 소모량', `${r1(sac)} L/분`], ['이 수심에서', `${r1(sac * (1 + d / 10))} L/분`]]; },
      note: '다음 다이빙의 공기 계획 참고용입니다. 잔압 기준과 계획은 교육받은 대로 따르십시오.' },
    { title: '나이트록스 최대 운용 수심(MOD)', inputs: [['o2', '산소 비율', '%', 32], ['pp', '최대 산소 분압', 'bar', 1.4]],
      calc: ({ o2, pp }) => [['최대 운용 수심', `${r1((pp / (o2 / 100) - 1) * 10)} m`]], note: '나이트록스 교육을 받은 경우에만 쓰십시오. 감압 한계는 다이브 컴퓨터를 따르십시오.' },
  ],
  astrophoto: [
    { title: '별이 점으로 찍히는 최대 노출', inputs: [['f', '초점 거리', 'mm', 20], ['n', '조리개(F)', '', 1.8], ['p', '화소 크기', '㎛', 5.1], ['crop', '크롭 배율', '', 1]],
      calc: ({ f, n, p, crop }) => [['NPF 규칙', `${r1((35 * n + 30 * p) / f)} 초`], ['500 규칙(느슨)', `${r1(500 / (f * crop))} 초`]],
      note: '화소 크기 참고: 풀프레임 3300만 화소(예: A7C II) 약 5.1㎛, 풀프레임 2400만 약 5.9㎛, APS-C 2400만 약 3.9㎛. 적위가 높은 별은 더 길게 찍어도 됩니다.' },
    { title: '타임랩스 시간', inputs: [['i', '촬영 간격', '초', 15], ['k', '장수', '장', 300], ['fps', '영상 프레임', 'fps', 24]],
      calc: ({ i, k, fps }) => [['촬영에 걸리는 시간', `${Math.floor(i * k / 3600)}시간 ${Math.round((i * k % 3600) / 60)}분`], ['영상 길이', `${r1(k / fps)} 초`]], note: '' },
  ],
  drone: [
    { title: '맞바람 귀환 시간', inputs: [['dist', '나간 거리', 'km', 1.5], ['v', '기체 속도', 'm/s', 12], ['w', '바람', 'm/s', 6], ['bat', '비행 가능 시간', '분', 30]],
      calc: ({ dist, v, w, bat }) => { const go = dist * 1000 / (v + w) / 60, back = v > w ? dist * 1000 / (v - w) / 60 : Infinity;
        return [['나갈 때(뒷바람)', `${r1(go)} 분`], ['돌아올 때(맞바람)', back === Infinity ? '돌아올 수 없음' : `${r1(back)} 분`], ['배터리 사용', back === Infinity ? '-' : `${Math.round((go + back) / bat * 100)}%`]]; },
      note: '바람을 등지고 나가면 돌아올 때 맞바람입니다. 실제로는 고도와 기동에 따라 배터리가 더 듭니다.' },
  ],
  skydive: [
    { title: '캐노피 표류 거리', inputs: [['w', '캐노피 고도 바람', 'm/s', 8], ['t', '캐노피 비행 시간', '분', 4]],
      calc: ({ w, t }) => [['바람에 밀리는 거리', `${r1(w * t * 60 / 1000)} km`]], note: '착륙장에서 바람이 불어오는 쪽(풍상)으로 그만큼 떨어진 곳에서 캐노피를 펴야 돌아올 수 있습니다.' },
    { title: '날개 하중(윙 로딩)', inputs: [['w', '이탈 무게(장비 포함)', 'lb', 200], ['size', '캐노피 크기', 'sq ft', 190]],
      calc: ({ w, size }) => [['날개 하중', `${r1(w / size * 100) / 100} lb/sq ft`]], note: '하중이 클수록 캐노피가 빠르고 예민해집니다. 크기 선택은 교관과 상의하십시오.' },
  ],
  aviation: [
    { title: '측풍 성분', inputs: [['rwy', '활주로 방향', '°', 330], ['wd', '바람 방향', '°', 290], ['ws', '바람 속도', 'kt', 15]],
      calc: ({ rwy, wd, ws }) => { const a = (wd - rwy) * Math.PI / 180;
        return [['측풍', `${r1(Math.abs(ws * Math.sin(a)))} kt (${Math.sin(a) > 0 ? '오른쪽' : '왼쪽'}에서)`], [Math.cos(a) >= 0 ? '정풍' : '배풍', `${r1(Math.abs(ws * Math.cos(a)))} kt`]]; },
      note: '항공기 측풍 한계와 비교하십시오. 바람 방향은 불어오는 쪽 기준입니다.' },
  ],
  surf: [
    { title: '너울이 닿는 시간', inputs: [['d', '발생 해역까지 거리', 'km', 800], ['T', '너울 주기', '초', 12]],
      calc: ({ d, T }) => { const cg = 0.78 * T; return [['전파 속도', `${r1(cg * 3.6)} km/h`], ['도착까지', `${r1(d * 1000 / cg / 3600)} 시간`]]; },
      note: '깊은 바다에서 너울 무리의 속도(약 0.78×주기 m/s)로 계산한 값입니다.' },
  ],
  paraglide: [
    { title: '활공 거리', inputs: [['h', '지면 위 고도', 'm', 800], ['g', '활공비', '', 8], ['w', '맞바람', 'km/h', 10], ['v', '대기 속도', 'km/h', 36]],
      calc: ({ h, g, w, v }) => [['바람 없을 때', `${r1(h * g / 1000)} km`], ['맞바람일 때', `${r1(h * g / 1000 * Math.max(0, (v - w) / v))} km`]], note: '하강 기류를 만나면 더 짧아집니다.' },
  ],
  hike: [
    { title: '산행 시간과 정상 기온', inputs: [['d', '거리', 'km', 10], ['up', '오르는 높이', 'm', 900], ['t0', '산 아래 기온', '°C', 8], ['top', '정상 높이(산 아래 기준)', 'm', 1200]],
      calc: ({ d, up, t0, top }) => { const h = d / 4 + up / 600; return [['예상 시간(네이스미스 규칙)', `${Math.floor(h)}시간 ${Math.round((h % 1) * 60)}분`], ['정상 기온', `${r1(t0 - top * 0.0065)} °C`]]; },
      note: '평지 시속 4km, 600m 오를 때 1시간을 더하는 규칙입니다. 쉬는 시간과 하산 시간은 따로 잡으십시오.' },
  ],
  fishing: [
    { title: '물때(달 나이)', inputs: [['day', '며칠 뒤', '일', 0]],
      calc: ({ day }) => { const A = window.Astronomy, ph = A.MoonPhase(new Date(Date.now() + day * 864e5)), age = ph / 360 * 29.53;
        const near = Math.min(ph, Math.abs(ph - 180), 360 - ph) < 30, q = Math.min(Math.abs(ph - 90), Math.abs(ph - 270)) < 30;
        return [['달 나이', `약 ${r1(age)}일`], ['시기', near ? '사리 무렵(물살 강함)' : q ? '조금 무렵(물살 약함)' : '사리와 조금 사이']]; },
      note: '지역마다 물때 세는 법(몇 물)이 다릅니다. 정확한 시각은 조석 곡선과 공식 조석표를 확인하십시오.' },
  ],
  camping: [
    { title: '침낭 보온 여유', inputs: [['tmin', '밤 최저 기온', '°C', -3], ['comfort', '침낭 컴포트 온도', '°C', 0]],
      calc: ({ tmin, comfort }) => { const m = tmin - comfort; return [['여유', `${m >= 0 ? '+' : ''}${r1(m)} °C`], ['판단', m >= 3 ? '여유 있음' : m >= 0 ? '빠듯함' : '부족함, 보온 보강 필요']]; },
      note: '매트의 단열(R값)과 바람에 따라 체감이 달라집니다.' },
  ],
};

export function renderTools(actId, only) {
  const list = TOOLS[actId] || [];
  return list.map((t, k) => (only != null && k !== only) ? '' : `<section class="panel tool" data-tool="${k}">
    <div class="panel-h"><h2>${t.title}</h2></div>
    <div class="tool-in">${t.inputs.map(([id, label, unit, val]) => { const m = FROM_GEAR[actId]?.[k]?.[id], g = m && spec(actId, m[0], m[1]);
      return `<label><span>${label}${g ? ` <i class="from-gear">내 ${g.name}</i>` : ''}</span><span class="inp"><input type="number" inputmode="decimal" step="any" data-id="${id}" value="${g ? g.value : val}">${unit ? `<em>${unit}</em>` : ''}</span></label>`; }).join('')}</div>
    <dl class="tool-out"></dl>
    ${t.note ? `<p class="note">${t.note}</p>` : ''}
  </section>`).join('');
}

export function wireTools(root, actId) {
  const list = TOOLS[actId] || [];
  root.querySelectorAll('[data-tool]').forEach(sec => {
    const t = list[+sec.dataset.tool];
    const run = () => {
      const vals = {}; sec.querySelectorAll('input[data-id]').forEach(i => (vals[i.dataset.id] = parseFloat(i.value) || 0));
      sec.querySelector('.tool-out').innerHTML = t.calc(vals).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    };
    sec.querySelectorAll('input').forEach(i => (i.oninput = run));
    run();
  });
}
export { DIR };

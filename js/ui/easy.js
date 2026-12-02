// 쉽게 보기(초보·체험자용, 시범: 부나켄). 판정 근거는 빼지 않고 접어 두고,
// 맨 위에 "그래서 뭘 하면 되나" 한 줄, 숫자를 몸이 아는 말로 바꾼 것, 챙길 것, 처음이라면을 보여 준다.
import { suitAdvice, waterFeel } from '../engine/sea.js?v=20261202122910';
export const EASY_PILOT = new Set(['bunaken']);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ico = n => `<i class="ph ph-${n}" aria-hidden="true"></i>`;

const waveFeel = h => (h == null ? null : h < 0.3 ? ['잔잔한 물결', '발목 높이'] : h < 0.6 ? ['작은 물결', '무릎 높이'] : h < 1.0 ? ['출렁이는 파도', '허리 높이 · 입수·출수 때 휘청'] : h < 1.5 ? ['높은 파도', '가슴 높이 · 초보에겐 위험'] : ['매우 높은 파도', '사람 키 넘게']);
const curFeel = c => (c == null ? null : c < 0.2 ? ['흐름 거의 없음', '가만히 있어도 제자리'] : c < 0.4 ? ['약한 흐름', '천천히 떠밀림 · 줄 근처에서'] : c < 0.7 ? ['꽤 센 흐름', '거슬러 헤엄치기 힘듦'] : ['매우 센 조류', '초보는 들어가지 않기']);
const windFeel = w => (w == null ? null : w < 4 ? ['산들바람', '물 위가 잔잔'] : w < 8 ? ['물결 이는 바람', '보트 이동이 조금 흔들림'] : w < 12 ? ['강한 바람', '보트 멀미 주의'] : ['매우 강한 바람', '배가 안 뜰 수 있음']);

// 다이빙(프리·스쿠버) 쉬운 판정 문장
// 판정을 가른 항목(막힌 관문의 항목, 없으면 가장 나쁜 항목)을 쉬운 말로
function reasonOf(h) {
  if (h.level === 0) return '';
  const all = h.blockedAt >= 0 ? h.gates[h.blockedAt].items : h.gates.flatMap(g => g.items);
  const top = all.filter(x => x.level >= Math.max(1, h.level)).sort((x, y) => y.level - x.level)[0] || all.sort((x, y) => y.level - x.level)[0];
  return top ? `${top.label} ${top.value}` : '';
}
function actionLine(a, h, best, hhmm) {
  const t = best && best.level < 3 ? `${hhmm(best.from)}~${hhmm(best.to)}` : null;
  if (h.level === 0) return `들어가기 좋은 바다예요.${t ? ` ${t} 사이가 가장 좋아요.` : ''}`;
  if (h.level === 1) return `들어갈 수 있어요. 다만 처음이라면${t ? ` ${t} 사이에,` : ''} 가이드·버디와 함께 부이 줄 근처에서만.`;
  if (h.level === 2) return `처음이라면 오늘은 쉬는 게 좋아요. 경험자도 가이드 판단을 따르세요.${t ? ` 그나마 ${t}가 나아요.` : ''}`;
  return '오늘은 들어가지 마세요. 바다가 안전하지 않아요.';
}

export function easyCard(a, p, data, top, hhmm) {
  const v = data.v, i = top.h.i;
  const why = reasonOf(top.h);
  const pop = v.pop?.[i], rain = v.rain?.[i];
  const wave = waveFeel(v.wave?.[i]), cur = curFeel(v.current?.[i]), wind = windFeel(v.wind?.[i]);
  const sst = v.sst?.[i], suit = suitAdvice(sst, 'dive');
  const feels = [
    wave && { ic: 'waves', k: '파도', n: `${v.wave[i].toFixed(1)}m`, f: wave },
    cur && { ic: 'arrows-left-right', k: '물 흐름', n: `${v.current[i].toFixed(2)}m/s`, f: cur },
    sst != null && { ic: 'thermometer-simple', k: '물 온도', n: `${Math.round(sst)}°C`, f: [sst >= 27 ? '따뜻함' : sst >= 24 ? '살짝 시원함' : sst >= 20 ? '차가움' : '많이 차가움', waterFeel(sst).replace(/입니다\.?$/, '').replace(/\.$/, '')] },
    wind && { ic: 'wind', k: '바람', n: `${v.wind[i].toFixed(1)}m/s`, f: wind },
    pop != null && { ic: 'cloud-rain', k: '비', n: `${Math.round(pop)}%${rain ? ` · ${rain.toFixed(1)}mm` : ''}`, f: pop < 20 ? ['비 걱정 없음', '맑거나 흐림'] : pop < 50 ? ['비 올 수도', '우산·건조백 챙기기'] : ['비 올 가능성 큼', '시야가 흐려지고 보트 이동이 불편'] },
  ].filter(Boolean);
  const bring = ['마스크·스노클·핀', suit ? `슈트 ${suit}` : '슈트', '물·자외선 차단', a.id === 'scuba' ? '자격증·로그북' : '부이(가이드가 준비하는지 확인)'];
  return `<section class="panel easy">
    <p class="ez-act">${ico('hand-pointing')}<span>${esc(actionLine(a, top.h, top.best, ms => hhmm(ms, data.offset)))}${why ? `<small class="ez-why">왜? ${esc(why)}</small>` : ''}</span></p>
    <ul class="ez-feel">${feels.map(x => `<li><span class="ez-ic">${ico(x.ic)}</span><span class="ez-t"><b>${esc(x.f[0])}</b><small>${esc(x.f[1])}</small></span><em>${esc(x.k)} ${esc(x.n)}</em></li>`).join('')}</ul>
    <div class="ez-two">
      <div><p class="ez-h">${ico('backpack')}챙길 것</p><ul class="ez-list">${bring.map(b => `<li>${esc(b)}</li>`).join('')}</ul></div>
      <div><p class="ez-h">${ico('lifebuoy')}처음이라면</p><ul class="ez-list"><li>혼자 들어가지 말고 버디·가이드와</li><li>보트·부이에서 멀어지지 않기</li><li>흐름이 있으면 줄을 잡고 이동</li></ul></div>
    </div>
    <details class="ez-words"><summary>${ico('book-open')}낱말 풀이<i class="ph ph-caret-down"></i></summary>
      <dl><dt>너울</dt><dd>먼 바다에서 밀려오는 큰 물결. 바람이 없어도 들어옵니다.</dd><dt>해류·조류</dt><dd>바닷물이 한쪽으로 흐르는 것. 세면 몸이 떠밀립니다.</dd><dt>시야</dt><dd>물속에서 앞이 보이는 거리.</dd><dt>드롭오프(월)</dt><dd>바닥이 절벽처럼 깊게 떨어지는 지형.</dd></dl></details>
    <button class="ez-more" data-ez-more>${ico('list-magnifying-glass')}왜 이렇게 판정했는지 자세히 보기</button>
  </section>`;
}

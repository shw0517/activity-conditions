// 스쿠버다이빙. 관문(날씨 → 바다 → 물속)은 프리다이빙과 같고, 판정 말과 메모만 다르다.
// 스쿠버 기준값(파도·해류)은 강사·경험자 검토 후 따로 조정한다. 감압 계산은 하지 않는다.
import diving from './diving.js?v=20261222231639';

export default {
  ...diving,
  id: 'scuba',
  name: '스쿠버다이빙',
  short: '스쿠버',
  icon: 'anchor',
  matchActs: ['diving', 'scuba'],
  verdicts: ['입수 가능 · 적기', '입수 가능', '입수 주의', '입수 불가'],
};

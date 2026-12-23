// 실력별 판정 기준. 종목마다 "초보 / 보통 / 숙련"을 고르면 바람·파도 같은 한계값이 그만큼 낮아지거나 높아진다.
// 배율은 앱이 처음 잡은 값이다(종목 경험자 검토 전). 비·뇌우·일광 같은 안전 관문은 실력과 상관없이 그대로 둔다.
export const SKILLS = [
  { id: 'novice', name: '초보', f: 0.75, note: '체험·입문 단계. 한계값을 75%로 낮춰 판정합니다.' },
  { id: 'normal', name: '보통', f: 1, note: '자격을 갖추고 혼자 계획할 수 있는 단계. 앱 기본값입니다.' },
  { id: 'expert', name: '숙련', f: 1.25, note: '경험이 많고 거친 조건에 익숙한 단계. 한계값을 125%로 높여 판정합니다.' },
];
const KEY = act => `ac:skill:${act}`;
export function skillOf(act) { try { return localStorage.getItem(KEY(act)) || 'normal'; } catch { return 'normal'; } }
export function setSkill(act, id) { try { localStorage.setItem(KEY(act), id); } catch { /* 저장 못 해도 화면은 바뀐다 */ } try { dispatchEvent(new Event('gonogo:prefs')); } catch { /* 일꾼 등 */ } }
export const skillInfo = act => SKILLS.find(s => s.id === skillOf(act)) || SKILLS[1];

const r2 = x => Math.round(x * 100) / 100;
// steps: 값이 클수록 나쁜 한계 [보통부터, 주의부터, 나쁨부터]. 초보는 낮추고 숙련은 높인다.
export const th = (act, steps) => { const f = skillInfo(act).f; return steps.map(x => r2(x * f)); };
// 값이 작을수록 나쁜 한계(시정 등)는 반대로
export const thMin = (act, steps) => { const f = skillInfo(act).f; return steps.map(x => r2(x / f)); };

// 판정 기준 표: 활동마다 criteria 배열을 두면 화면이 이걸로 표를 그린다.
// { label, unit, steps:[a,b,c], scaled:true|false, dir:'max'|'min', note }
export function criteriaRows(activity) {
  const act = activity.id;
  return (activity.criteria || []).map(c => {
    const s = !c.scaled ? c.steps : c.dir === 'min' ? thMin(act, c.steps) : th(act, c.steps);
    return { ...c, s };
  });
}

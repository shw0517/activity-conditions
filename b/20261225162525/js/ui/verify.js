/* 판정 적중 기록(12-16 6차): 깃허브 작업(.github/workflows/verify.yml → .github/verify/run.mjs)이 하루 한 번 만드는 data/verify/summary.json 을 읽는다.
   장소 자세히 '판정 근거' 아래 한 줄(그 장소·종목 기록이 있을 때만)과 바닥 출처 줄 옆 전체 요약 한 줄. 기록이 없으면(첫 실행 전) 아무것도 안 보인다.
   적중 = 전날 예보로 낸 판정과 그날 실제 값(Open-Meteo 과거 값, 바다·대기질은 Copernicus 분석)으로 낸 판정이 같은 쪽(적합·가능 / 주의·비권장). */
let P = null;
const load = () => (P ||= fetch('/data/verify/summary.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).catch(() => null));
const OM = '<span>비교에 쓴 지난 날씨</span> <a href="https://open-meteo.com/" target="_blank" rel="noopener" data-noi18n>Open-Meteo (CC BY 4.0)</a>';
const ic = n => `<i class="ph ph-${n}" aria-hidden="true"></i>`;
/* 프리다이빙·스쿠버는 관문이 같아 같은 장소 기록을 서로 쓴다 */
const pick = (s, pid, aid) => { const L = s?.places || {}, x = L[`${pid}|${aid}`] || (aid === 'diving' ? L[`${pid}|scuba`] : aid === 'scuba' ? L[`${pid}|diving`] : null); return x && x[1] > 0 ? x : null; };

export const hitSlot = () => '<div class="vf-line" data-vf hidden></div>';
export async function fillPlaceHit(root, pid, aid) {
  const el = root?.querySelector('[data-vf]'); if (!el) return;
  const x = pick(await load(), pid, aid);
  if (!x || !el.isConnected) return;
  el.innerHTML = `${ic('target')}<span class="t"><b class="num">지난 30일 이 장소 판정 적중 ${x[0]}/${x[1]}일</b><small><span>전날 예보로 낸 판정과 그날 실제 값으로 낸 판정을 비교합니다.</span> ${OM}</small></span>`;
  el.hidden = false;
}
export async function fillFootHit(root) {
  const el = root?.querySelector('[data-vfall]'); if (!el) return;
  const s = await load(), a = s?.all;
  if (!a || !(a[1] > 0) || !el.isConnected) return;
  el.innerHTML = `<span>판정 적중 기록: 지난 30일 주요 장소 ${s.nPlaces}곳 ${a[0]}/${a[1]}건(${Math.round((a[0] / a[1]) * 100)}%)</span> · ${OM}`;
  el.hidden = false;
}

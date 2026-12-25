// 갈 만해지면 알림(12-11 실제 알림). 장소 카드·상세의 종 단추와 카드 아래 큰 단추가 같은 상태를 쓴다.
// - 알림이 켜진 사이트(구글 로그인 + 웹 푸시 공개 키 설정): 로그인 → 이 기기 알림 켜기 → 이 장소·종목 알림 걸기(계정에 저장).
// - 아직 설정 전: 예전처럼 '알림 신청'만 이 기기에 기억(ac:want)하고 수요 통계(want:<장소>)만 보낸다. 연락처는 받지 않는다.
import { hit } from '../stats.js?v=20261225105803';
import { alertsReady, me, myAlerts, enablePush, pushState } from './account.js?v=20261225105803';
import { noJudge } from './pointmeta.js?v=20261225105803';
import { openSheet, openPanel } from './alerts.js?v=20261225105803';

const KEY = 'ac:want';
const list = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const save = a => { try { localStorage.setItem(KEY, JSON.stringify(a.slice(-200))); } catch { /* */ } };
const ok = p => p?.id && !String(p.id).startsWith('pt:') && p.acts?.length;
const bell = on => `<i class="ph ph-bell${on ? '-ringing' : ''}" aria-hidden="true"></i>`;   // 채운 아이콘 글꼴은 안 싣는다(켜짐은 색으로)

// 실제 알림 상태(켜진 사이트에서만): 걸어 둔 장소 목록
let LIVE = false;
const liveOn = new Set();
const refreshLive = async () => {
  LIVE = await alertsReady();
  if (!LIVE) return;
  const m = await me(); liveOn.clear();
  if (m.user) (await myAlerts(true)).alerts?.forEach(a => liveOn.add(a.place));
  document.querySelectorAll('[data-want]').forEach(b => paintBtn(b, isOn(b.dataset.want)));
  document.querySelectorAll('[data-alcount]').forEach(paintCount);
};
refreshLive();
addEventListener('gonogo:alerts', refreshLive);
const isOn = id => (LIVE ? liveOn.has(id) : list().includes(id));

// 12-15 D1(사용자 승인): 큰 단추는 버튼만. 설명 글은 알림 설정 창 맨 위로 옮기고(alerts.js openSheet), 단추엔 마우스를 올리면 보이는 설명(title)으로만 남긴다
const desc = on => LIVE
  ? (on ? '고른 판정이 되면 알려 드립니다. 누르면 기준을 바꾸거나 끕니다.' : '받을 판정·기간·요일을 정해 두면 그날이 오기 전에 알려 드립니다.')
  : (on ? '알림 기능이 나오면 이 장소부터 켜 드립니다. 다시 누르면 취소됩니다.' : '준비 중입니다. 원하시면 눌러 두십시오.');
const label = on => LIVE
  ? (on ? `${bell(true)}<span><b>알림 켜짐</b></span>` : `${bell(false)}<span><b>이 장소가 갈 만해지면 알림 받기</b></span>`)
  : (on ? `${bell(true)}<span><b>알림 신청됨</b></span>` : `${bell(false)}<span><b>이 장소가 갈 만해지면 알림 받기</b></span>`);
// 제한구역(12-12): 종도 똑같이. 판정이 없는 동안은 울리지 않고, 제한이 풀린 뒤 갈 만해지면 알림
const title = p => (p && noJudge(p) ? (LIVE ? '제한이 풀리고 갈 만해지면 알림 받기' : '제한이 풀리고 갈 만해지면 알림 받기(준비 중)') : LIVE ? '갈 만해지면 알림 받기' : '갈 만해지면 알림 받기(준비 중)');
export function notifyHtml(p) {
  if (!ok(p)) return '';
  const on = isOn(p.id);
  return `<button type="button" class="want${on ? ' on' : ''}" data-want="${String(p.id).replace(/"/g, '')}" aria-pressed="${on}" title="${desc(on)}">${label(on)}</button>`;
}
// 6차(12-16 외부 평가 '찜한 곳이 GO 되는 날 알려 줘'가 묻혀 있음): 판정 바로 아래 한 줄(테두리 단추). 종 단추와 같은 동작·같은 상태
const lineLabel = on => `${bell(on)}<span>${on ? (LIVE ? '이 장소 알림 켜짐' : '알림 신청됨') : '이 장소 갈 만한 날 알림 받기'}</span><i class="ph ph-caret-right car" aria-hidden="true"></i>`;
export function wantLine(p) {
  if (!ok(p) || noJudge(p)) return '';
  const on = isOn(p.id);
  return `<button type="button" class="want-line${on ? ' on' : ''}" data-want="${String(p.id).replace(/"/g, '')}" aria-pressed="${on}">${lineLabel(on)}</button>`;
}
// 찜 목록 화면 위 한 줄: 알림 켠 곳 수. 누르면 알림 창 '걸어 둔 곳'(로그인 전이면 지금처럼 로그인 안내). 알림이 아직 꺼진 사이트면 숨김
const countHtml = () => `${bell(liveOn.size > 0)}<span class="t"><b>알림 켠 곳 ${liveOn.size}</b><small>판정이 좋아지면 알려 드립니다.</small></span><i class="ph ph-caret-right car" aria-hidden="true"></i>`;
function paintCount(b) { b.hidden = !LIVE; if (LIVE) b.innerHTML = countHtml(); }
export const alertCountLine = () => `<button type="button" class="al-count" data-alcount${LIVE ? '' : ' hidden'}>${LIVE ? countHtml() : ''}</button>`;
document.addEventListener('click', e => { if (e.target.closest?.('[data-alcount]') && LIVE) openPanel('places'); });
// 첫 방문 종목 고르기·사용법 안내가 끝난 뒤 한 번만: 찜 알림 안내 한 줄
export function alertHintOnce() {
  try { if (localStorage.getItem('ac:alerthint')) return; localStorage.setItem('ac:alerthint', '1'); } catch { return; }
  const el = document.createElement('div'); el.className = 'al-hint'; el.setAttribute('role', 'status');
  el.innerHTML = `${bell(false)}<span class="t"><b>찜 알림</b><span>장소의 종 단추를 켜 두면 갈 만한 날을 알려 드립니다.</span></span><a href="#/mine">찜 목록</a><button type="button" class="x" aria-label="닫기"><i class="ph ph-x" aria-hidden="true"></i></button>`;
  document.body.appendChild(el);
  const off = () => { el.classList.remove('in'); setTimeout(() => el.remove(), 300); };
  el.querySelector('.x').onclick = off; el.querySelector('a').addEventListener('click', off);
  requestAnimationFrame(() => el.classList.add('in'));
  setTimeout(off, 12000);
}
// 장소 단추 묶음에 들어가는 종 단추(같은 상태를 쓴다)
export function bellBtn(p) {
  if (!ok(p)) return '';
  const on = isOn(p.id);
  return `<button type="button" class="pa pa-bell${on ? ' on' : ''}" data-want="${String(p.id).replace(/"/g, '')}" aria-pressed="${on}" aria-label="${title(p)}" title="${title(p)}">${bell(on)}</button>`;
}
const toast = (msg, ms = 2600) => { const t = document.createElement('div'); t.className = 'share-toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), ms); };
function paintBtn(b, on) {
  b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
  if (b.classList.contains('pa-bell')) b.innerHTML = bell(on); else if (b.classList.contains('want-line')) b.innerHTML = lineLabel(on); else { b.innerHTML = label(on); b.title = desc(on); }   // 제목(제한구역이면 '제한이 풀리고…')은 그릴 때 정한 것 그대로
}
const paint = (id, on) => document.querySelectorAll(`[data-want="${CSS.escape(id)}"]`).forEach(b => paintBtn(b, on));
// 지금 보고 있는 종목: 주소(#/detail/장소/종목, #/map/p/장소/종목)에 있으면 그것, 아니면 이 장소의 첫 종목
const actOf = p => { const m = (window.__hash?.() ?? location.hash).match(/#\/(?:detail|map\/p)\/[^/]+\/([a-z]+)/); const a = m?.[1]; return a && p.acts?.includes(a) ? a : (p.acts?.[0] || a); };

// 종을 누르면 알림 설정 창(12-13): 받을 판정·기간·요일·받는 방식을 고르고 걸기/바꾸기/풀기
const toggleLive = p => openSheet(p, actOf(p));
// 로그인하러 갔다 돌아오면 누르려던 알림을 마저 건다
export async function finishPendingAlert() {
  let p = null; try { p = JSON.parse(sessionStorage.getItem('ac:pendingAlert') || 'null'); } catch { /* */ }
  if (!p?.place || !p.act || !(await alertsReady()) || !(await me()).user) return false;
  try { sessionStorage.removeItem('ac:pendingAlert'); } catch { /* */ }
  const { placeById } = await import('../places.js?v=20261225105803');
  openSheet(placeById(p.place) || { id: p.place, name: p.place, acts: [p.act] }, p.act, null, p.st || null);
  return p;
}

export function wireNotify(root, p) {
  if (!root || !ok(p)) return;
  root.querySelectorAll('[data-want]').forEach(b => b.onclick = e => {
    e.preventDefault(); e.stopPropagation();
    if (LIVE) return toggleLive(p);
    const a = list(), on = !a.includes(p.id);
    save(on ? [...a, p.id] : a.filter(x => x !== p.id));
    paint(String(p.id).replace(/"/g, ''), on);
    if (b.classList.contains('pa-bell')) toast(on ? '알림 신청됨 · 기능이 나오면 이 장소부터 켜 드립니다' : '알림 신청을 취소했습니다');
    if (on) {
      let first = false; try { if (!localStorage.getItem('ac:wantdev')) { localStorage.setItem('ac:wantdev', '1'); first = true; } } catch { /* */ }
      hit([`want:${String(p.id).toLowerCase()}`, ...(first ? ['wantdev'] : [])]);
    }
  });
}

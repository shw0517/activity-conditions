// 갈 만해지면 알림(12-11 실제 알림). 장소 카드·상세의 종 단추와 카드 아래 큰 단추가 같은 상태를 쓴다.
// - 알림이 켜진 사이트(구글 로그인 + 웹 푸시 공개 키 설정): 로그인 → 이 기기 알림 켜기 → 이 장소·종목 알림 걸기(계정에 저장).
// - 아직 설정 전: 예전처럼 '알림 신청'만 이 기기에 기억(ac:want)하고 수요 통계(want:<장소>)만 보낸다. 연락처는 받지 않는다.
import { hit } from '../stats.js?v=20261213011121';
import { alertsReady, me, myAlerts, enablePush, pushState } from './account.js?v=20261213011121';
import { noJudge } from './pointmeta.js?v=20261213011121';
import { skillOf } from '../engine/skill.js?v=20261213011121';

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
};
refreshLive();
addEventListener('gonogo:alerts', refreshLive);
const isOn = id => (LIVE ? liveOn.has(id) : list().includes(id));

const label = on => LIVE
  ? (on ? `${bell(true)}<span><b>알림 켜짐</b><small>갈 만해지면 아침에 알려 드립니다. 다시 누르면 끕니다.</small></span>`
        : `${bell(false)}<span><b>이 장소가 갈 만해지면 알림 받기</b><small>오늘·내일·모레 중 '가능' 이상이 되면 알려 드립니다.</small></span>`)
  : (on ? `${bell(true)}<span><b>알림 신청됨</b><small>알림 기능이 나오면 이 장소부터 켜 드립니다. 다시 누르면 취소됩니다.</small></span>`
        : `${bell(false)}<span><b>이 장소가 갈 만해지면 알림 받기</b><small>준비 중입니다. 원하시면 눌러 두세요.</small></span>`);
// 제한구역(12-12): 종도 똑같이. 판정이 없는 동안은 울리지 않고, 제한이 풀린 뒤 갈 만해지면 알림
const title = p => (p && noJudge(p) ? (LIVE ? '제한이 풀리고 갈 만해지면 알림 받기' : '제한이 풀리고 갈 만해지면 알림 받기(준비 중)') : LIVE ? '갈 만해지면 알림 받기' : '갈 만해지면 알림 받기(준비 중)');
export function notifyHtml(p) {
  if (!ok(p)) return '';
  const on = isOn(p.id);
  return `<button type="button" class="want${on ? ' on' : ''}" data-want="${String(p.id).replace(/"/g, '')}" aria-pressed="${on}">${label(on)}</button>`;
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
  if (b.classList.contains('pa-bell')) b.innerHTML = bell(on); else b.innerHTML = label(on);   // 제목(제한구역이면 '제한이 풀리고…')은 그릴 때 정한 것 그대로
}
const paint = (id, on) => document.querySelectorAll(`[data-want="${CSS.escape(id)}"]`).forEach(b => paintBtn(b, on));
// 지금 보고 있는 종목: 주소(#/detail/장소/종목, #/map/p/장소/종목)에 있으면 그것, 아니면 이 장소의 첫 종목
const actOf = p => { const m = location.hash.match(/#\/(?:detail|map\/p)\/[^/]+\/([a-z]+)/); const a = m?.[1]; return a && p.acts?.includes(a) ? a : (p.acts?.[0] || a); };

async function toggleLive(p, b) {
  const id = String(p.id), on = !liveOn.has(id);
  const m = await me();
  if (!m.user) {
    try { sessionStorage.setItem('ac:pendingAlert', JSON.stringify({ place: id, act: actOf(p) })); } catch { /* */ }
    if (window.__openLogin) window.__openLogin('갈 만해지면 알림을 받으려면 로그인해 주세요. 로그인하면 이 장소 알림을 바로 걸어 드립니다.');
    else { toast('로그인하면 알림을 걸 수 있습니다'); location.hash = '#/settings'; }
    return;
  }
  if (!on) {
    const { alerts = [] } = await myAlerts();
    await Promise.all(alerts.filter(a => a.place === id).map(a => fetch(`/api/alerts?id=${a.id}`, { method: 'DELETE', credentials: 'same-origin' })));
    liveOn.delete(id); paint(id, false); toast('알림을 껐습니다'); myAlerts(true);
    return;
  }
  b.disabled = true;
  try { await addAlert(id, actOf(p)); liveOn.add(id); paint(id, true); }
  catch (e) { toast(e.message || '알림을 걸지 못했습니다', 3600); }
  finally { b.disabled = false; }
}
// 알림 걸기: 이 기기 알림이 꺼져 있으면 먼저 켠다(아이폰 홈 화면 밖 등 못 켜는 기기는 걸어만 두고 안내)
export async function addAlert(place, act) {
  const st = await pushState();
  let note = '';
  if (st !== 'on') { const r = await enablePush(); if (!r.ok) note = r.why; }
  const res = await fetch('/api/alerts', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ place, act, lvl: 1, skill: skillOf(act), lang: window.__lang || 'ko' }) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || '알림을 걸지 못했습니다');
  myAlerts(true);
  toast(note ? `알림을 걸었습니다. ${note}` : '알림을 걸었습니다 · 갈 만해지면 아침에 알려 드립니다', note ? 5200 : 2600);
}
// 로그인하러 갔다 돌아오면 누르려던 알림을 마저 건다
export async function finishPendingAlert() {
  let p = null; try { p = JSON.parse(sessionStorage.getItem('ac:pendingAlert') || 'null'); } catch { /* */ }
  if (!p?.place || !p.act || !(await alertsReady()) || !(await me()).user) return false;
  try { sessionStorage.removeItem('ac:pendingAlert'); } catch { /* */ }
  try { await addAlert(p.place, p.act); liveOn.add(p.place); return p; } catch (e) { toast(e.message, 3600); return false; }
}

export function wireNotify(root, p) {
  if (!root || !ok(p)) return;
  root.querySelectorAll('[data-want]').forEach(b => b.onclick = e => {
    e.preventDefault(); e.stopPropagation();
    if (LIVE) return toggleLive(p, b);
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

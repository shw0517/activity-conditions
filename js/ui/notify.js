// 'Pro 알림' 수요 재기: 이 장소가 갈 만해지면 알림 받기(준비 중). 누른 장소는 이 기기에만 기억해 두고(ac:want),
// 통계에는 want:<장소>(장소별)와 wantdev(이 기기가 처음 누른 날 한 번)만 보낸다. 연락처는 받지 않는다.
import { hit } from '../stats.js?v=20261210022957';
const KEY = 'ac:want';
const list = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const save = a => { try { localStorage.setItem(KEY, JSON.stringify(a.slice(-200))); } catch { /* */ } };
const isOn = id => list().includes(id);
const ok = p => p?.id && !String(p.id).startsWith('pt:') && p.acts?.length;
const bell = on => `<i class="ph ph-bell${on ? '-ringing' : ''}" aria-hidden="true"></i>`;   // 채운 아이콘 글꼴은 안 싣는다(켜짐은 색으로)
const label = on => on
  ? `${bell(true)}<span><b>알림 신청됨</b><small>알림 기능이 나오면 이 장소부터 켜 드립니다. 다시 누르면 취소됩니다.</small></span>`
  : `${bell(false)}<span><b>이 장소가 갈 만해지면 알림 받기</b><small>준비 중입니다. 원하시면 눌러 두세요.</small></span>`;
export function notifyHtml(p) {
  if (!ok(p)) return '';
  const on = isOn(p.id);
  return `<button type="button" class="want${on ? ' on' : ''}" data-want="${String(p.id).replace(/"/g, '')}" aria-pressed="${on}">${label(on)}</button>`;
}
// 장소 단추 묶음에 들어가는 종 단추(같은 ac:want 를 쓴다)
export function bellBtn(p) {
  if (!ok(p)) return '';
  const on = isOn(p.id);
  return `<button type="button" class="pa pa-bell${on ? ' on' : ''}" data-want="${String(p.id).replace(/"/g, '')}" aria-pressed="${on}" aria-label="갈 만해지면 알림 받기(준비 중)" title="갈 만해지면 알림 받기(준비 중)">${bell(on)}</button>`;
}
const toast = msg => { const t = document.createElement('div'); t.className = 'share-toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); };
const paint = (id, on) => document.querySelectorAll(`[data-want="${CSS.escape(id)}"]`).forEach(b => {
  b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
  b.innerHTML = b.classList.contains('pa-bell') ? bell(on) : label(on);
});
export function wireNotify(root, p) {
  if (!root || !ok(p)) return;
  root.querySelectorAll('[data-want]').forEach(b => b.onclick = e => {
    e.preventDefault(); e.stopPropagation();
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

// 좋아요(12-11): 모든 등록 장소에 하트 하나. 숫자는 모두에게 같게 보인다. 로그인 없이 기기마다 한 번(다시 누르면 취소).
// 자리(12-11 사용자): 단추 줄(별·종·길찾기·공유) 바로 아래 오른쪽 빈자리에 큰 하트, 그 아래 숫자(0이면 '좋아요').
// 서버는 /api/want(표 wants: 장소·누구 한 줄)를 그대로 쓴다.
const devId = () => { try { let d = localStorage.getItem('ac:dev'); if (!d) { d = crypto.randomUUID(); localStorage.setItem('ac:dev', d); } return d; } catch { return ''; } };
const ok = p => p?.id && !String(p.id).startsWith('pt:') && !p.custom;
const cache = new Map();
const mineL = id => { try { return (JSON.parse(localStorage.getItem('ac:favs')) || []).some(f => f.id === id); } catch { return false; } };   // 이 기기 '좋아요' 앨범(12-23)
const heart = () => `<i class="ph ph-heart" aria-hidden="true"></i>`;   // 채운 아이콘 글꼴은 안 싣는다(켜짐은 색으로)

export const likeBig = p => (ok(p) ? `<button type="button" class="like-big" data-like="${String(p.id).replace(/"/g, '')}" aria-pressed="false" aria-label="내 창문에 달기" title="내 창문에 달기">${heart()}</button>` : '');

const paint = (id, j) => document.querySelectorAll(`[data-like="${CSS.escape(id)}"]`).forEach(b => {
  b.classList.toggle('on', !!j.mine); b.setAttribute('aria-pressed', !!j.mine);
  b.innerHTML = `${heart()}${j.n ? `<b>${j.n}</b>` : ''}`   /* 12-24 대표: 글씨 없이 하트만, 누른 사람이 있으면 숫자 */;
});
export function wireLike(root, p) {
  if (!root || !ok(p)) return;
  const id = String(p.id), btns = root.querySelectorAll(`[data-like="${CSS.escape(id)}"]`);
  if (!btns.length) return;
  const got = cache.get(id);
  if (got) paint(id, got);
  else fetch(`/api/want?place=${encodeURIComponent(id)}&dev=${encodeURIComponent(devId())}`).then(r => (r.ok ? r.json() : null)).then(j => { const v = j ? { ...j, mine: j.mine || mineL(id) } : { n: 0, mine: mineL(id) }; cache.set(id, v); paint(id, v); }).catch(() => { const v = { n: 0, mine: mineL(id) }; cache.set(id, v); paint(id, v); });
  btns.forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation(); return likeToggle(p); });
}
/* 첫 화면 창문의 하트도 같은 길로(12-27). quiet: 되돌리기처럼 다시 알리지 않을 때 */
export async function likeToggle(p, quiet) {
    const id = String(p.id); if (!cache.has(id)) cache.set(id, { n: 0, mine: mineL(id) });
    const was = cache.get(id) || { n: 0, mine: false };
    const guess = { n: Math.max(0, (was.n || 0) + (was.mine ? -1 : 1)), mine: !was.mine };
    cache.set(id, guess); paint(id, guess); dispatchEvent(new CustomEvent('gonogo:like', { detail: { p, on: guess.mine, quiet } }));   // 먼저 바꿔 보여 주고 서버 값으로 맞춘다
    try { for (let k = 0; k < 2; k++) { const r = await fetch('/api/want', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ place: id, dev: devId() }) }); if (!r.ok) break; const j = await r.json(); if (j.mine !== guess.mine && !k) continue; if (cache.get(id) === guess) { cache.set(id, j); paint(id, j); } break; } }   // 다른 기기에서 담아 서버와 어긋난 곳은 한 번 더 눌러 맞춤
    catch { /* 서버가 안 되어도 이 기기 앨범에는 남음 */ }
}

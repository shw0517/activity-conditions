// 장소 화면 '이 장소 블로그 글'(12-16): 그 장소가 관련 장소로 걸린 발행 글이 있을 때만 소개 칸 끝에 줄 목록. 없으면 아무것도 안 그림.
// 서버: GET /api/blog?place=<id>&lang=ko|en (한국어 말고는 영어 글)
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const T = s => (window.__tr || (x => x))(s);
const TYPE = { GO: 'GO', NOGO: 'NO-GO', when: '언제 갈까', safety: '안전·규정' };
const memo = new Map();
export async function fillBlogPosts(slot, id) {
  if (!slot || !id) return;
  const lang = (window.__lang || 'ko') === 'ko' ? 'ko' : 'en';
  const key = `${lang}:${id}`;
  if (!memo.has(key)) memo.set(key, fetch(`/api/blog?place=${encodeURIComponent(id)}&lang=${lang}`).then(r => (r.ok ? r.json() : { posts: [] })).then(j => j.posts || []).catch(() => []));
  const posts = await memo.get(key);
  if (!posts.length || !slot.isConnected) return;
  slot.innerHTML = `<div class="sgrp"><h3 class="t-h3">${esc(T('이 장소 블로그 글'))}</h3></div><ul class="bp-list">${posts.map(p => `<li><a href="${esc(p.url)}"><span class="bp-k${p.type === 'NOGO' ? ' ban' : p.type === 'safety' ? ' limit' : ''}" data-noi18n>${esc(lang === 'en' && p.type === 'when' ? 'When to go' : lang === 'en' && p.type === 'safety' ? 'Safety & rules' : TYPE[p.type] || p.type)}</span><b data-noi18n>${esc(p.title)}</b><i class="ph ph-caret-right" aria-hidden="true"></i></a></li>`).join('')}</ul>`;
  slot.hidden = false;
}

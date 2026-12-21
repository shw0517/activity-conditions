// 개편 B(★-20 ⑦, 12-20): 폰 첫 화면 양옆 칸 — 미리보기(?world=1)에서만.
// 왼쪽 칸 = 이번 달 가장 빛나는 지역 카드(누르면 그 지역으로 날아가고 지역 옆판), 오른쪽 칸 = 종목·날씨 지도·광해·안전·알림.
// 두 칸 다 바깥으로 밀거나 손잡이를 누르면 숨고, 손잡이를 누르면 다시 나온다(가장자리에서 끌어오기는 폰 뒤로 가기와 부딪쳐서 안 씀).
// 오른쪽 칸 버튼은 원래 버튼(.h2-tools 안, 종 버튼)을 그대로 눌러 주는 것 — 기능을 새로 만들거나 없애지 않음.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
import { thumb } from './map.js?v=20261221202710';
const ico = n => `<i class="ph ph-${n}" aria-hidden="true"></i>`;

// 장소 이름 보이기: 한글 이름이 있으면 한글 부분만, 없으면 영어 부분만('단정학 습지보호구 (盐城…)' → '단정학 습지보호구')
export const disp = n => {
  const t = String(n || '').trim();
  const parts = t.split(/\s*[·(（)）]\s*/).map(x => x.trim()).filter(Boolean);
  return parts.find(x => /[가-힣]/.test(x)) || parts.find(x => /^[A-Za-zÀ-ÿ0-9' .,&-]+$/.test(x) && /[A-Za-z]{3}/.test(x)) || parts[0] || t;
};

export async function mountWorldSides(root, map) {
  document.body.classList.add('ws-world');
  if (!document.getElementById('ws-world-css')) { const c = document.createElement('style'); c.id = 'ws-world-css'; c.textContent = 'body.ws-world .s5-mk{display:none}'; document.head.appendChild(c); }   /* 새 지구본에선 \'오늘 좋은 곳\' 첫 카드 표시(문섬 등)를 지도에 안 찍음 */
  if (!root || root.querySelector('.ws-l') || innerWidth >= 760) return;
  const mm = String(new Date().getMonth() + 1).padStart(2, '0');
  let gold = [];
  try { gold = await (await fetch(`/data/world/index/gold/${mm}.json`)).json(); } catch { /* 카드 없이 */ }
  const st = document.createElement('style');
  st.textContent = `
.ws-l{position:absolute;z-index:30;left:8px;top:132px;width:min(50vw,215px);bottom:180px;display:flex;flex-direction:column;background:var(--surface,#1f1f1f);color:var(--fg,#ececec);border-radius:12px;box-shadow:0 6px 20px rgba(0,0,0,.28);overflow:hidden;transition:transform .25s ease;touch-action:pan-y}
.ws-l.off{transform:translateX(calc(-100% - 12px))}
.ws-l h3{font-size:13px;font-weight:700;margin:0;padding:10px 12px 8px;border-bottom:1px solid rgba(127,127,127,.25)}
.ws-l ol{list-style:none;margin:0;padding:6px;overflow:auto;flex:1;display:flex;flex-direction:column;gap:6px}
.ws-l li button{all:unset;cursor:pointer;display:block;width:100%;border-radius:8px;overflow:hidden;position:relative}
.ws-l img{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;background:rgba(127,127,127,.2)}
.ws-l .cap{display:block;padding:5px 8px 7px}.ws-l .zn{display:block;font-size:13px;font-weight:600;line-height:1.3}.ws-l .zc{display:block;font-size:12px;opacity:.75}
.ws-l .gd{position:absolute;top:6px;left:6px;width:8px;height:8px;border-radius:50%;background:#e0a526;border:2px solid #fff}
.ws-t{position:absolute;z-index:31;left:0;width:20px;height:72px;border:0;padding:0;background:none;color:var(--fg,#ececec);cursor:pointer;transition:left .25s ease;filter:drop-shadow(2px 2px 6px rgba(0,0,0,.3))}
.ws-t svg{position:absolute;inset:0;width:100%;height:100%}.ws-t path{fill:var(--surface,#1f1f1f)}
.ws-t span{position:relative;font-size:13px;line-height:72px;display:block;text-align:center;padding-right:4px}`;
  root.appendChild(st);

  const L = document.createElement('aside'); L.className = 'ws-l'; L.setAttribute('aria-label', '이번 달 가장 빛나는 곳');
  L.innerHTML = `<h3>이번 달 가장 빛나는 곳</h3><ol>${gold.slice(0, 20).map((z, i) => `<li><button type="button" data-i="${i}"><span class="gd"></span><img loading="lazy" src="${esc(thumb(z.cover, 330))}" alt=""><span class="cap"><span class="zn">${esc(disp(z.n))}</span><span class="zc">${esc(z.zn)} · ${esc(z.cn)}</span></span></button></li>`).join('') || '<li style="font-size:13px;padding:8px">이번 달 자료를 불러오지 못했습니다.</li>'}</ol>`;
  // 손잡이: 네모가 아니라 가장자리에서 부드럽게 부풀어 나온 사다리꼴(대표 12-20)
  const tL = document.createElement('button'); tL.className = 'ws-t'; tL.type = 'button'; tL.setAttribute('aria-label', '이번 달 가장 빛나는 곳 칸 열고 닫기');
  tL.innerHTML = '<svg viewBox="0 0 20 72" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0 C0 10 20 12 20 22 L20 50 C20 60 0 62 0 72 Z"/></svg><span>‹</span>';
  root.append(L, tL);

  let userOff = false;   // 사람이 직접 닫았는지(아래 판을 내리면 그때 상태로 되돌림)
  const place = () => {   // 칸 아래 끝 = 아래 검색판 바로 위(겹치지 않게), 손잡이는 칸 가운데 높이
    const sh = document.querySelector('.s5p'), r = root.getBoundingClientRect();
    const sTop = sh ? sh.getBoundingClientRect().top - r.top : r.height - 180;
    L.style.bottom = Math.max(12, r.height - sTop + 10) + 'px';
    const lr = L.getBoundingClientRect();
    tL.style.top = (lr.top - r.top + lr.height / 2 - 36) + 'px';
    tL.style.left = L.classList.contains('off') ? '0px' : (lr.right - r.left - 2) + 'px';
  };
  const setL = (off, byUser) => { L.classList.toggle('off', off); tL.querySelector('span').textContent = off ? '›' : '‹'; if (byUser) userOff = off; requestAnimationFrame(place); setTimeout(place, 280); };
  tL.onclick = () => setL(!L.classList.contains('off'), true);
  let x0 = null;   // 칸을 왼쪽으로 밀면 숨김(칸 안에서 시작한 몸짓만 — 가장자리 뒤로 가기와 안 부딪침)
  L.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  L.addEventListener('touchend', e => { if (x0 != null && x0 - e.changedTouches[0].clientX > 40) setL(true, true); x0 = null; }, { passive: true });

  // 아래 검색판을 위로 올리면(반·전체) 칸은 저절로 접히고, 다시 내리면 원래대로(대표 12-20)
  const pnl = document.querySelector('.s5p');
  const sync = () => { const up = pnl && pnl.dataset.s !== 'peek'; if (up) setL(true); else setL(userOff); };
  if (pnl) { new MutationObserver(sync).observe(pnl, { attributes: true, attributeFilter: ['data-s', 'style'] }); }
  addEventListener('ws:fold', () => setL(true));
  addEventListener('resize', place); setTimeout(sync, 50); setTimeout(sync, 1500); setTimeout(place, 600);   // 처음 판이 자리 잡는 동안 접힌 채로 남지 않게 한 번 더

  L.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; const z = gold[+b.dataset.i];
    map?.flyTo({ center: [z.lon, z.lat], zoom: 9, duration: 1400 });
    map?.once('moveend', () => zoneOpen(map, z));
    setL(true, true); });
}
function zoneOpen(map, z) {   // 그 지역 옆판 열기(지역 점 누른 것과 같게)
  const f = map.querySourceFeatures('world').find(x => x.properties.id === z.id);
  if (f) map.fire('click', { point: map.project([z.lon, z.lat]), lngLat: { lng: z.lon, lat: z.lat }, features: [f], originalEvent: {} });
}

// 개편 C(★-19, 12-20): 아래 판을 끝까지 올리면 '이번 달 가장 빛나는 곳' 전체 목록 + 슬로건(가안). 기존 '오늘 좋은 곳' 카드 줄·목록은 그대로.
export async function mountWorldSheet(root, map) {
  const list = document.querySelector('.s5-list');
  if (!list || list.querySelector('[data-wsgold]')) return;
  const mm = new Date().getMonth() + 1;
  let gold = [];
  try { gold = await (await fetch(`/data/world/index/gold/${String(mm).padStart(2, '0')}.json`)).json(); } catch { return; }
  const ttl = list.querySelector('.s5-ttl');
  if (ttl && !ttl.querySelector('.ws-slogan')) ttl.insertAdjacentHTML('afterbegin', '<p class="ws-slogan" style="margin:0 0 4px;font-size:15px;font-weight:600">꿈꾸던 곳이 가장 빛나는 날</p>');
  const sec = document.createElement('section'); sec.className = 's5-sec'; sec.dataset.wsgold = '1'; sec.setAttribute('aria-label', '이번 달 가장 빛나는 곳');
  sec.innerHTML = `<div class="s5-sh"><h2 class="s5-h">이번 달 가장 빛나는 곳</h2><small>${mm}월이 좋은 시기인 곳</small></div>
<ul class="s5-rows" style="list-style:none;margin:0;padding:0">${gold.map((z, i) => `<li><button type="button" data-gi="${i}" style="all:unset;cursor:pointer;display:flex;gap:10px;align-items:center;width:100%;padding:6px 0"><img loading="lazy" src="${esc(thumb(z.cover, 120))}" alt="" style="width:48px;height:48px;border-radius:8px;object-fit:cover;flex:none"><span><b style="font-size:15px;font-weight:600">${esc(disp(z.n))}</b><br><small style="font-size:13px;opacity:.75">${esc(z.zn)} · ${esc(z.cn)}</small></span></button></li>`).join('')}</ul>`;
  if (innerWidth >= 760) {   // 개편 D(★-19): PC 왼쪽 판은 종목 바로 아래에 옆으로 넘기는 카드 줄
    sec.querySelector('ul').outerHTML = `<div class="ws-strip" style="display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;overscroll-behavior-x:contain;padding:2px 0 6px;scrollbar-width:thin">${gold.map((z, i) => `<button type="button" data-gi="${i}" style="all:unset;cursor:pointer;flex:0 0 150px;scroll-snap-align:start;border-radius:10px;overflow:hidden;background:rgba(127,127,127,.12)"><img loading="lazy" src="${esc(thumb(z.cover, 330))}" alt="" style="display:block;width:150px;height:96px;object-fit:cover"><span style="display:block;padding:6px 8px 8px"><b style="display:block;font-size:13px;font-weight:600;line-height:1.3">${esc(disp(z.n))}</b><small style="display:block;font-size:12px;opacity:.75">${esc(z.zn)} · ${esc(z.cn)}</small></span></button>`).join('')}</div>`;
    const acts = list.querySelector('.s5-actsec');
    if (acts) acts.after(sec); else list.prepend(sec);
  } else {
    const anchor = list.querySelector('[data-recsec]') || list.querySelector('.s5-lgsec');
    list.insertBefore(sec, anchor);
  }
  sec.addEventListener('click', e => { const b = e.target.closest('[data-gi]'); if (!b) return; const z = gold[+b.dataset.gi];
    if (innerWidth < 760) document.querySelector('.s5-grip')?.click();
    map?.flyTo({ center: [z.lon, z.lat], zoom: 9, duration: 1400 });
    map?.once('moveend', () => zoneOpen(map, z)); });
}

// 개편 F(★-20, 12-20): 장소 카드 맨 아래 '대안' 칸 — 같은 여행지역(장소에서 60km 안 가장 가까운 지역)의 실내·비와도 괜찮은 곳 4곳.
// 제목 문구는 ★-19 보류 후보 중 하나(가안). 지금 화면의 다른 칸은 건드리지 않고 맨 아래에 덧붙이기만.
let _zs = null;
const km = (a, b, c, d) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
export async function mountAlt(box, p) {
  if (!box || !p || p.lat == null || box.querySelector('.ws-alt')) return;
  try { _zs = _zs || await (await fetch('/data/world/index/zones.json')).json(); } catch { return; }
  let best = null, bd = 60;
  for (const z of _zs) { if (z[8] === 1) continue; const d = km(p.lat, p.lon, z[4], z[5]); if (d < bd) { bd = d; best = z; } }
  if (!best) return;
  let list = [];
  try { list = await (await fetch(`/data/world/pt/${best[1]}/${best[0]}.json`)).json(); } catch { return; }
  const nm = String(p.name || '').replace(/\s+/g, '');
  const alt = list.filter(x => /^(실내|비와도 괜찮음)$/.test(x.wa || '') && !nm.includes(disp(x.n).replace(/\s+/g, ''))).sort((a, b) => (b.ph ? 1 : 0) - (a.ph ? 1 : 0) || (a.wa === '실내' ? -1 : 1)).slice(0, 4);
  if (!alt.length || box.querySelector('.ws-alt')) return;
  const sec = document.createElement('section'); sec.className = 'ws-alt'; sec.style.cssText = 'margin:16px 0 4px;padding-top:12px;border-top:1px solid rgba(127,127,127,.25)';
  sec.innerHTML = `<h3 style="font-size:15px;font-weight:700;margin:0 0 2px">날씨가 안 좋은 날엔 대신</h3><p style="font-size:12px;opacity:.75;margin:0 0 8px">${esc(best[2])} · 실내이거나 비가 와도 괜찮은 곳</p>
<ul style="list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:8px">${alt.map(x => `<li><a href="/w/${esc(x.id)}" style="display:block;text-decoration:none;color:inherit;border-radius:8px;overflow:hidden;background:rgba(127,127,127,.12)">${x.ph?.[0] ? `<img loading="lazy" src="${esc(thumb(x.ph[0].u, 330))}" alt="" style="display:block;width:100%;aspect-ratio:16/10;object-fit:cover">` : ''}<span style="display:block;padding:6px 8px 8px"><b style="display:block;font-size:13px;font-weight:600;line-height:1.3">${esc(disp(x.n))}</b><small style="font-size:12px;opacity:.75">${esc(x.wa)}</small></span></a></li>`).join('')}</ul>`;
  box.appendChild(sec);
}

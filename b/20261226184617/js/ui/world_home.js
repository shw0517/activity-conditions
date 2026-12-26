// 개편 B(★-20 ⑦, 12-20): 폰 첫 화면 양옆 칸 — 미리보기(?world=1)에서만.
// 왼쪽 칸 = 이번 달 가장 빛나는 지역 카드(누르면 그 지역으로 날아가고 지역 옆판), 오른쪽 칸 = 종목·날씨 지도·광해·안전·알림.
// 두 칸 다 바깥으로 밀거나 손잡이를 누르면 숨고, 손잡이를 누르면 다시 나온다(가장자리에서 끌어오기는 폰 뒤로 가기와 부딪쳐서 안 씀).
// 오른쪽 칸 버튼은 원래 버튼(.h2-tools 안, 종 버튼)을 그대로 눌러 주는 것 — 기능을 새로 만들거나 없애지 않음.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
import { thumb } from './map.js?v=20261226184617';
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
.ws-l{position:absolute;z-index:30;left:8px;top:132px;width:min(44vw,190px);bottom:180px;display:flex;flex-direction:column;background:var(--surface,#1f1f1f);color:var(--fg,#ececec);border-radius:12px;box-shadow:0 6px 20px rgba(0,0,0,.28);overflow:hidden;transition:transform .25s ease;touch-action:pan-y}
.ws-l.off{transform:translateX(calc(-100% - 12px))}
.ws-l h3{font-size:13px;font-weight:700;margin:0;padding:10px 12px 8px;border-bottom:1px solid rgba(127,127,127,.25)}
.ws-l ol{list-style:none;margin:0;padding:6px;overflow:auto;scrollbar-width:none;flex:1;display:flex;flex-direction:column;gap:6px}
.ws-l li button{all:unset;cursor:pointer;display:block;width:100%;border-radius:8px;overflow:hidden;position:relative}
.ws-l ol::-webkit-scrollbar{display:none}
.ws-l img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:rgba(127,127,127,.2)}
.ws-l .cap{display:block;padding:5px 8px 7px}.ws-l .zn{display:block;font-size:13px;font-weight:600;line-height:1.3}.ws-l .zc{display:block;font-size:12px;opacity:.75}
.ws-l .wsr{display:flex!important;gap:8px;align-items:center;padding:4px}.ws-l .wsr img{width:44px;height:44px;aspect-ratio:auto;border-radius:6px;flex:none}.ws-l .wsr .cap{padding:0;min-width:0}.ws-l .wsr .zn,.ws-l .wsr .zc{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ws-l .gd{position:absolute;top:6px;left:6px;width:8px;height:8px;border-radius:50%;background:#e0a526;border:2px solid #fff}
.ws-t{position:absolute;z-index:31;left:0;width:26px;height:88px;border:0;padding:0;background:none;color:var(--fg,#ececec);cursor:pointer;transition:left .25s ease,opacity .15s;filter:drop-shadow(2px 2px 6px rgba(0,0,0,.3))}
.ws-t svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.ws-t path{fill:var(--surface,#1f1f1f)}.ws-t path.ol{fill:none;stroke:rgba(127,127,127,.55);stroke-width:1;vector-effect:non-scaling-stroke}
.ws-t span{position:absolute;top:50%;left:2px;width:20px;height:20px;margin-top:-10px;border-radius:50%;background:var(--fg,#ececec);color:var(--surface,#1f1f1f);font-size:16px;font-weight:800;line-height:19px;text-align:center}`;
  root.appendChild(st);

  const L = document.createElement('aside'); L.className = 'ws-l'; L.setAttribute('aria-label', '이번 달 가장 빛나는 곳');
  const goldHTML = () => `<h3>이번 달 가장 빛나는 곳</h3><ol>${gold.slice(0, 20).map((z, i) => `<li><button type="button" data-i="${i}"><span class="gd"></span><img loading="lazy" src="${esc(thumb(z.cover, 330))}" alt=""><span class="cap"><span class="zn">${esc(disp(z.n))}</span><span class="zc">${esc(z.zn)} · ${esc(z.cn)}</span></span></button></li>`).join('') || '<li style="font-size:13px;padding:8px">이번 달 자료를 불러오지 못했습니다.</li>'}</ol>`;
  L.innerHTML = goldHTML();
  // 12-22 대표 '왼쪽 칸에 아래 목록을 넣고 눌러서 판정 카드 보게(PC처럼)': 나라·지역을 고르면 왼쪽 칸 = 그 나라의 지역 / 그 지역의 장소 목록.
  // 아래 지역 판(map.js .wl)의 줄을 그대로 옮겨 보여 주고, 누르면 아래 판의 같은 줄을 눌러 줌(기능을 새로 만들지 않음)
  let mode = 'gold';
  const fill = () => {
    const wl = document.body.classList.contains('wl-on') && document.querySelector('.wl');
    const rows = wl ? [...wl.querySelectorAll(':scope > ol > li:not(.dsli):not(.tzh):not([hidden]):not(.wa-off) [data-z], :scope > ol > li:not(.dsli):not(.tzh):not([hidden]):not(.wa-off) [data-p]')] : [];
    if (!rows.length) { if (mode !== 'gold') { mode = 'gold'; L.innerHTML = goldHTML(); L.setAttribute('aria-label', '이번 달 가장 빛나는 곳'); } return; }
    const ttl = wl.querySelector('.hd h2')?.textContent || '', isZ = !!rows[0].dataset.p;
    mode = 'list';
    L.setAttribute('aria-label', `${ttl} ${isZ ? '장소' : '지역'}`);
    L.innerHTML = `<h3>${esc(ttl)} ${isZ ? '장소' : '지역'} <small style="font-weight:400;opacity:.7">${rows.length}</small></h3><ol>${rows.map((b, i) => { const im = b.querySelector('img');
      return `<li><button type="button" data-r="${i}" class="wsr">${im ? `<img loading="lazy" src="${esc(im.getAttribute('src'))}" alt="">` : ''}<span class="cap"><span class="zn">${esc(b.querySelector('.nm')?.textContent || '')}</span><span class="zc">${esc(((b.querySelector('.mt')?.innerText || b.querySelector('.mt')?.textContent) || '').replace(/\s*\n\s*/g, ' · ').slice(0, 40))}</span></span></button></li>`; }).join('')}</ol>`;
    L._rows = rows;
  };

  // 손잡이: 네모가 아니라 가장자리에서 부드럽게 부풀어 나온 사다리꼴(대표 12-20)
  const tL = document.createElement('button'); tL.className = 'ws-t'; tL.type = 'button'; tL.setAttribute('aria-label', '이번 달 가장 빛나는 곳 칸 열고 닫기');
  tL.innerHTML = '<svg viewBox="0 0 26 88" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0 C0 12 26 14 26 27 L26 61 C26 74 0 76 0 88 Z"/><path class="ol" d="M0 0 C0 12 26 14 26 27 L26 61 C26 74 0 76 0 88"/></svg><span>‹</span>';
  root.append(L, tL);

  tL.style.opacity = '0';   // 자리 잡기 전(맨 위에 잠깐 보였다가 툭 내려오던 것) 숨김
  // 사람이 직접 닫았는지(아래 판을 내리면 그때 상태로 되돌림). 12-22 대표 '접었는데 판을 내리면 다시 뜸': 접은 상태를 기억(새로 열어도 유지)
  let userOff = (() => { try { return localStorage.getItem('ac:wsl-off2') !== '0'; } catch { return true; } })();   // 12-22 3판: 새 열쇠(예전에 펼쳐 둔 상태는 무시하고 접힌 채 시작)   // 12-22 3판: 처음엔 접힌 채(지구본을 덮지 않게), 손잡이로 펼치면 그 상태를 기억
  if (userOff) { L.classList.add('off'); tL.querySelector('span').textContent = '›'; }
  const place = () => {   // 칸 아래 끝 = 지금 보이는 아래 판(검색판·지역 판·장소 카드) 바로 위(겹치지 않게), 손잡이는 칸 가운데 높이
    const B = document.body.classList, r = root.getBoundingClientRect();
    const sh = [B.contains('wl-card') && document.querySelector('.h2-sheet'), B.contains('wl-on') && document.querySelector('.wl'), document.querySelector('.s5p')].find(x => x && x.getClientRects().length && x.getBoundingClientRect().height);
    const sTop = sh ? sh.getBoundingClientRect().top - r.top : r.height - 180;
    // 12-22 피클 06: 폰 첫 화면에서 칸이 지도 저작권 줄(OpenFreeMap ©)의 왼쪽을 가리던 것 → 저작권 줄이 칸 아래쪽에 겹치면 그 위에서 끝냄
    const at = root.querySelector('.maplibregl-ctrl-attrib'), ar = at?.getClientRects().length ? at.getBoundingClientRect() : null;
    const atTop = ar && ar.left < L.getBoundingClientRect().right && ar.top - r.top < sTop ? ar.top - r.top : sTop;
    L.style.bottom = Math.max(12, r.height - Math.min(sTop, atTop) + (atTop < sTop ? 6 : 10)) + 'px';
    const lr = L.getBoundingClientRect();
    tL.style.top = (lr.top - r.top + lr.height / 2 - 44) + 'px';
    const first = tL.style.opacity !== '1';   // 처음 자리 잡을 땐 미끄러지지 않고 그 자리에 바로(12-22 재보니 왼쪽 끝에서 195px 미끄러져 0.2초 늦게 도착)
    if (first) tL.style.transition = 'none';
    tL.style.left = L.classList.contains('off') ? '0px' : (8 + L.offsetWidth - 2) + 'px';   // 12-22 대표 '버튼이 늦게 툭 튀어나옴': 칸이 움직이는 중의 자리 말고 도착할 자리로 같이 움직임
    tL.style.opacity = '1';
    if (first) { void tL.offsetWidth; requestAnimationFrame(() => requestAnimationFrame(() => { tL.style.transition = ''; })); }
  };
  requestAnimationFrame(place);   // 칸과 같은 때에 손잡이도
  const setL = (off, byUser) => { L.classList.toggle('off', off); tL.querySelector('span').textContent = off ? '›' : '‹'; if (byUser) { userOff = off; try { localStorage.setItem('ac:wsl-off2', off ? '1' : '0'); } catch { /* 저장 못 함 */ } } place(); setTimeout(place, 280); };
  let openIn = false;   // 나라·지역 안에서 손잡이로 연 상태(나라·지역 안에선 처음엔 닫힌 채 — 지도를 가리지 않게)
  tL.onclick = () => { const off = !L.classList.contains('off'); if (!off) fill(); if (document.body.classList.contains('wl-on')) openIn = !off; setL(off, !document.body.classList.contains('wl-on')); };
  // 칸을 왼쪽으로 밀면 손가락을 따라 밀려 나가고, 놓을 때 3분의 1 넘게 밀었거나 빠르게 튕겼으면 접힘, 아니면 제자리(12-22 대표)
  let sw = null;
  L.addEventListener('touchstart', e => { sw = (e.touches.length === 1 && !L.classList.contains('off')) ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now(), on: false, dx: 0 } : null; }, { passive: true });
  L.addEventListener('touchmove', e => { if (!sw) return; const dx = e.touches[0].clientX - sw.x, dy = e.touches[0].clientY - sw.y;
    if (!sw.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; } if (dx > -8) return; sw.on = true; L.style.transition = 'none'; tL.style.transition = 'none'; }
    sw.dx = Math.min(0, dx); L.style.transform = `translateX(${sw.dx}px)`; tL.style.left = (8 + L.offsetWidth - 2 + sw.dx) + 'px'; }, { passive: true });
  const swEnd = () => { const d = sw; sw = null; if (!d?.on) return; const v = d.dx / Math.max(1, performance.now() - d.t);
    L.style.transition = ''; tL.style.transition = ''; L.style.transform = '';
    if (-d.dx > L.offsetWidth * 0.33 || v < -0.5) setL(true, true); else { tL.style.left = (8 + L.offsetWidth - 2) + 'px'; place(); } };
  L.addEventListener('touchend', swEnd, { passive: true }); L.addEventListener('touchcancel', swEnd, { passive: true });
  // 손잡이를 잡고 밀어도 열고 닫힘(오른쪽 = 열기, 왼쪽 = 닫기)
  let hx = null;
  tL.addEventListener('touchstart', e => { hx = e.touches[0].clientX; }, { passive: true });
  tL.addEventListener('touchend', e => { if (hx == null) return; const dx = e.changedTouches[0].clientX - hx; hx = null; const off = L.classList.contains('off');
    if (dx > 24 && off) { fill(); if (document.body.classList.contains('wl-on')) openIn = true; setL(false, !document.body.classList.contains('wl-on')); }
    else if (dx < -24 && !off) { if (document.body.classList.contains('wl-on')) openIn = false; setL(true, !document.body.classList.contains('wl-on')); } }, { passive: true });

  // 아래 검색판을 위로 올리면(반·전체) 칸은 저절로 접히고, 다시 내리면 원래대로(대표 12-20)
  const pnl = document.querySelector('.s5p');
  let wasIn = false;
  const sync = () => {
    const B = document.body.classList, inC = B.contains('wl-on');
    if (inC !== wasIn) { wasIn = inC; openIn = false; }
    if (B.contains('wl-card') || (inC && document.body.dataset.wls && document.body.dataset.wls !== 'peek')) { setL(true); return; }   // 장소 카드·판을 올리면 접힘
    if (inC) { if (openIn) fill(); setL(!openIn); return; }
    fill();   // 세계로 돌아오면 '이번 달 가장 빛나는 곳'
    const up = pnl && pnl.dataset.s !== 'peek'; if (up) setL(true); else setL(userOff);
  };
  if (pnl) { new MutationObserver(sync).observe(pnl, { attributes: true, attributeFilter: ['data-s', 'style'] }); }
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  addEventListener('wl:stage', () => { sync(); setTimeout(place, 300); });
  addEventListener('ws:fold', () => setL(true));
  addEventListener('resize', place); setTimeout(sync, 50); setTimeout(sync, 1500); setTimeout(place, 600);   // 처음 판이 자리 잡는 동안 접힌 채로 남지 않게 한 번 더

  L.addEventListener('click', e => { const r = e.target.closest('[data-r]'); if (r) { const t = L._rows?.[+r.dataset.r]; if (t?.isConnected) { openIn = false; setL(true); t.click(); } return; }
    const b = e.target.closest('[data-i]'); if (!b) return; const z = gold[+b.dataset.i];
    map?.flyTo({ center: [z.lon, z.lat], zoom: 9, duration: 1400 });
    map?.once('moveend', () => zoneOpen(map, z));
    setL(true); });   // 12-22 피클 N3: 항목을 눌러 접힌 건 '사람이 닫은 것'으로 저장하지 않음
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
  try { _zs = _zs || await (window.__zonesJ ||= fetch('/data/world/index/zones.json?v=20261226184617').then(r => r.json())); } catch { return; }
  let best = null, bd = 60;
  for (const z of _zs) { if (z[8] === 1) continue; const d = km(p.lat, p.lon, z[4], z[5]); if (d < bd) { bd = d; best = z; } }
  if (!best) return;
  let list = [];
  try { list = await (await fetch(`/data/world/pt/${best[1]}/${best[0]}.json?v=20261226184617`)).json(); } catch { return; }
  const nm = String(p.name || '').replace(/\s+/g, '');
  const alt = list.filter(x => /^(실내|비와도 괜찮음)$/.test(x.wa || '') && !nm.includes(disp(x.n).replace(/\s+/g, ''))).sort((a, b) => (b.ph ? 1 : 0) - (a.ph ? 1 : 0) || (a.wa === '실내' ? -1 : 1)).slice(0, 4);
  if (!alt.length || box.querySelector('.ws-alt')) return;
  const sec = document.createElement('section'); sec.className = 'ws-alt'; sec.style.cssText = 'margin:16px 0 4px;padding-top:12px;border-top:1px solid rgba(127,127,127,.25)';
  sec.innerHTML = `<h3 style="font-size:15px;font-weight:700;margin:0 0 2px">날씨가 안 좋은 날엔 대신</h3><p style="font-size:12px;opacity:.75;margin:0 0 8px">${esc(best[2])} · 실내이거나 비가 와도 괜찮은 곳</p>
<ul style="list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:8px">${alt.map(x => `<li><a href="/w/${esc(x.id)}" style="display:block;text-decoration:none;color:inherit;border-radius:8px;overflow:hidden;background:rgba(127,127,127,.12)">${x.ph?.[0] ? `<img loading="lazy" src="${esc(thumb(x.ph[0].u, 330))}" alt="" style="display:block;width:100%;aspect-ratio:16/10;object-fit:cover">` : ''}<span style="display:block;padding:6px 8px 8px"><b style="display:block;font-size:13px;font-weight:600;line-height:1.3">${esc(disp(x.n))}</b><small style="font-size:12px;opacity:.75">${esc(x.wa)}</small></span></a></li>`).join('')}</ul>`;
  box.appendChild(sec);
}

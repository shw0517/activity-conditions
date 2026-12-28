/* 내 여행 핀(2026-12-24): 숙소·식당처럼 우리 목록에 없는 곳을 지도에 찍음. 지도를 누르거나, 지도 앱 주소·좌표를 붙여 넣거나, 지금 있는 곳으로.
   핀 = 여행 칸 {k:'p', id:'u-…', u:{n 이름, c 종류, lat, lon, ad 주소, m 메모, a·b 묵는 날(여행의 몇째 날), cc}}. 장소 칸과 같은 종류라 지도·이동 시간·순서가 그대로 따라옴. 이 기기(와 로그인하면 계정)의 여행 자료에만 남음 */
export const PK = { 숙소: ['bed', 30], 식당: ['fork-knife', 90], 카페: ['coffee', 60], 쇼핑: ['bag', 90], 역: ['train', 30], 그밖: ['map-pin', 60] };
export const isU = id => String(id || '').startsWith('u-');
const N = s => { const v = +s; return Number.isFinite(v) ? v : null; }, ok = (a, b) => a != null && b != null && Math.abs(a) <= 90 && Math.abs(b) <= 180 && !(a === 0 && b === 0);
const dec = s => { try { return decodeURIComponent(String(s).replace(/\+/g, ' ')); } catch { return String(s); } };
/* 붙여 넣은 글 → {lat, lon, n, g}. g = 중국 지도 앱처럼 좌표가 어긋나 있을 수 있는 주소 */
export function readLink(s) {
  s = String(s || '').trim(); if (!s) return null; const D = '(-?\\d{1,3}\\.\\d+)', u = dec(s); let m;
  const web = /https?:\/\//i.test(s), nm = (u.match(/\/place\/([^/@?]+)/) || u.match(/[?&](?:name|title|dname)=([^&#]+)/) || u.match(/\/link\/(?:map|to)\/([^,/]+),/) || [])[1], name = nm && !/^[-\d.,\s]+$/.test(nm) ? nm.trim().slice(0, 60) : '';
  const amap = /amap\.com|gaode\.com/i.test(u), goo = /google\.|maps\.apple\.com/i.test(u);
  if (web && amap && (m = u.match(new RegExp(`(?:position|dest|to|lnglat|center)=${D},${D}`)))) return ok(N(m[2]), N(m[1])) ? { lat: N(m[2]), lon: N(m[1]), n: name, g: 1 } : null;
  if (web && amap && (m = u.match(new RegExp(`[?&]p=[^,&]*,${D},${D},([^,&]*)`)))) return ok(N(m[1]), N(m[2])) ? { lat: N(m[1]), lon: N(m[2]), n: m[3] || name, g: 1 } : null;
  if ((m = u.match(new RegExp(`!3d${D}!4d${D}`)))) return ok(N(m[1]), N(m[2])) ? { lat: N(m[1]), lon: N(m[2]), n: name, g: 1 } : null;
  if ((m = u.match(new RegExp(`[?&](?:mlat|lat)=${D}`)))) { const l = u.match(new RegExp(`[?&](?:mlon|lng|lon)=${D}`)); if (l) return ok(N(m[1]), N(l[1])) ? { lat: N(m[1]), lon: N(l[1]), n: name } : null; }
  if ((m = u.match(new RegExp(`[?&](?:q|query|ll|sll|destination|daddr|coordinate|center)=(?:loc:)?${D},\\s*${D}`)))) return ok(N(m[1]), N(m[2])) ? { lat: N(m[1]), lon: N(m[2]), n: name || (goo && (u.match(/[?&]q=([^&\d-][^&]*)/) || [])[1]) || '', g: goo ? 1 : 0 } : null;
  if ((m = u.match(new RegExp(`/link/(?:map|to)/[^,/]+,${D},${D}`)))) return ok(N(m[1]), N(m[2])) ? { lat: N(m[1]), lon: N(m[2]), n: name } : null;
  if ((m = u.match(new RegExp(`@${D},${D}`)))) return ok(N(m[1]), N(m[2])) ? { lat: N(m[1]), lon: N(m[2]), n: name, g: 1 } : null;
  if ((m = u.match(new RegExp(`^(?:geo:)?\\(?\\s*${D}\\s*,\\s*${D}\\s*\\)?`)))) return ok(N(m[1]), N(m[2])) ? { lat: N(m[1]), lon: N(m[2]), n: '' } : null;
  return web ? { short: 1 } : null;
}
/* 중국 본토 지도 앱 좌표(GCJ-02) → 보통 좌표 */
export function gcj(lat, lon) {
  const a = 6378245, e = .006693421622965943, P = Math.PI, x = lon - 105, y = lat - 35, s = Math.sin, q = Math.sqrt(Math.abs(x)), z = (20 * s(6 * x * P) + 20 * s(2 * x * P)) * 2 / 3;
  let dy = -100 + 2 * x + 3 * y + .2 * y * y + .1 * x * y + .2 * q + z + (20 * s(y * P) + 40 * s(y / 3 * P)) * 2 / 3 + (160 * s(y / 12 * P) + 320 * s(y * P / 30)) * 2 / 3, dx = 300 + x + 2 * y + .1 * x * x + .1 * x * y + .1 * q + z + (20 * s(x * P) + 40 * s(x / 3 * P)) * 2 / 3 + (150 * s(x / 12 * P) + 300 * s(x / 30 * P)) * 2 / 3;
  const r = lat / 180 * P, g = 1 - e * s(r) ** 2, w = Math.sqrt(g); dy = dy * 180 / (a * (1 - e) / (g * w) * P); dx = dx * 180 / (a / w * Math.cos(r) * P); return [lat - dy, lon - dx];
}
/* 가장 가까운 우리 장소의 나라(핀이 어느 나라인지, 중국 본토인지) */
const ccAt = (X, lat, lon) => { let b = 9, c = ''; const k = Math.cos(lat * Math.PI / 180); for (const r of X.r) { if (r[4] == null) continue; const y = Math.abs(r[4] - lat); if (y >= b) continue; const d = Math.hypot(y, (r[5] - lon) * k); if (d < b) { b = d; c = X.z[r[2]][1]; } } return c; };

/* ---------- 넣기·고치기 화면 ---------- */
export async function pinSheet({ A, E, I, TX }, { u = null, dy, days, center, dayT }, done) {
  const e0 = u || {}, X = await A.IDX(), opt = (sel, from) => days.slice(1).map((_, i) => i + 1).filter(i => i >= from).map(i => `<option value="${i}"${i === sel ? ' selected' : ''}>${dayT(i)}</option>`).join('');
  const o = A.sheet(u ? '핀 고치기' : '핀 찍기', `<form class="tpf pnf"><div class="pmp" role="application" aria-label="지도를 눌러 위치 정하기"></div><p class="sub sm" data-ms>지도를 눌러 위치를 정합니다</p><div class="r2"><label>이름<input name="n" maxlength="60" autocomplete="off" placeholder="예: 묵을 호텔 이름" value="${E(e0.n || '')}" required></label><label>종류<select name="c">${Object.keys(PK).map(k => `<option value="${k}"${k === (e0.c || '숙소') ? ' selected' : ''}>${k === '그밖' ? '그 밖' : k}</option>`).join('')}</select></label></div>
  <label>지도 앱 주소나 좌표 붙여넣기<input name="l" autocomplete="off" inputmode="url" placeholder="구글 지도, 애플 지도, 고덕 지도 주소"></label><button type="button" class="lk" data-here>지금 있는 곳으로 정하기</button>
  <div class="r2" data-st><label>체크인<select name="a">${opt(e0.a || dy || 1, 1)}</select></label><label>체크아웃<select name="b">${opt(e0.b || Math.min(days.length - 1, (dy || 1) + 1), 1)}</select></label></div>
  <label>주소<input name="ad" maxlength="160" autocomplete="off" placeholder="기사님께 보여 줄 때 씁니다" value="${E(e0.ad || '')}"></label><label>메모<input name="m" maxlength="200" autocomplete="off" placeholder="예: 저녁 예약 7시" value="${E(e0.m || '')}"></label>
  <button class="bt">${u ? '저장' : '여행에 넣기'}</button>${u ? '<button type="button" class="lk" data-del>지우기</button>' : ''}</form>`), f = o.querySelector('form'), ms = o.querySelector('[data-ms]'); o.classList.add('tpo');
  let at = u ? [e0.lat, e0.lon] : null, M = null, K = null; const say = (t, bad) => { ms.textContent = TX(t); ms.classList.toggle('bad', !!bad); };
  const put = (lat, lon, z, t = '이 위치로 정했습니다. 다른 곳을 누르면 옮겨집니다') => { at = [+lat.toFixed(6), +lon.toFixed(6)]; say(t); if (!M) return; if (!K) { const k = document.createElement('div'); k.className = 'pk9'; K = new maplibregl.Marker({ element: k, anchor: 'bottom' }); } K.getElement().innerHTML = I(PK[f.c.value][0]); K.setLngLat([lon, lat]).addTo(M); if (z) M.jumpTo({ center: [lon, lat], zoom: Math.max(M.getZoom(), z) }); };
  const kind = () => { o.querySelector('[data-st]').hidden = f.c.value !== '숙소' || days.length < 2; if (at && K) K.getElement().innerHTML = I(PK[f.c.value][0]); }; f.c.onchange = kind; kind();
  f.l.oninput = () => { const r = readLink(f.l.value); if (!f.l.value.trim()) return say(at ? '이 위치로 정했습니다. 다른 곳을 누르면 옮겨집니다' : '지도를 눌러 위치를 정합니다'); if (!r) return say('위치를 읽지 못했습니다. 지도 앱에서 복사한 주소나 좌표를 넣어 주십시오', 1); if (r.short) return say('짧게 줄인 주소라 위치가 들어 있지 않습니다. 브라우저에서 한 번 연 뒤 긴 주소를 복사해 주십시오', 1); let q = [r.lat, r.lon]; if (r.g && ccAt(X, ...q) === 'CN') q = gcj(...q); if (r.n && !f.n.value) f.n.value = r.n; put(q[0], q[1], 15, '붙여 넣은 위치를 찍었습니다. 맞는지 지도에서 확인해 주십시오'); };
  o.querySelector('[data-here]').onclick = () => { say('위치를 확인하고 있습니다'); const no = () => say('위치를 받지 못했습니다. 브라우저 설정에서 위치를 허용해 주십시오', 1); navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => put(p.coords.latitude, p.coords.longitude, 15), no, { timeout: 12000, enableHighAccuracy: true }) : no(); };
  o.querySelector('[data-del]')?.addEventListener('click', () => { o.remove(); done(null); });
  f.onsubmit = e => { e.preventDefault(); if (!at) return say('지도를 눌러 위치를 먼저 정해 주십시오', 1); const v = Object.fromEntries(new FormData(f)), r = { n: v.n.trim().slice(0, 60), c: PK[v.c] ? v.c : '그밖', lat: at[0], lon: at[1], cc: ccAt(X, ...at) }; if (!r.n) return f.n.focus(); if (v.ad?.trim()) r.ad = v.ad.trim(); if (v.m?.trim()) r.m = v.m.trim(); if (r.c === '숙소' && days.length > 1) { r.a = +v.a || 1; r.b = Math.max(r.a, +v.b || r.a); } o.remove(); done(r); };
  try { await A.lib(); } catch { say('지도를 불러오지 못했습니다. 주소를 붙여 넣어 주십시오', 1); return; } if (!o.isConnected) return;
  M = new maplibregl.Map({ container: o.querySelector('.pmp'), style: `https://tiles.openfreemap.org/styles/${A.isDark() ? 'dark' : 'positron'}`, center: at ? [at[1], at[0]] : [center[1], center[0]], zoom: at ? 15 : center[2] || 12, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, fadeDuration: 0 }); M.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  M.on('load', () => { const L = { zh: 'zh-Hans' }[window.__lang] || window.__lang || 'ko'; for (const l of M.getStyle().layers) if (l.type === 'symbol' && l.layout?.['text-field']) try { M.setLayoutProperty(l.id, 'text-field', /shield|ref/.test(l.id) ? l.layout['text-field'] : ['coalesce', ['get', `name:${L}`], ['get', 'name:en'], ['get', 'name']]); } catch { /* */ } o.querySelector('.maplibregl-compact-show')?.classList.remove('maplibregl-compact-show'); });
  M.on('click', e => put(e.lngLat.lat, e.lngLat.lng)); if (at) put(at[0], at[1]);
  new MutationObserver((_, ob) => { if (!o.isConnected) { ob.disconnect(); try { M.remove(); } catch { /* */ } } }).observe(document.body, { childList: true });
}
/* 받은 여행의 핀: 모양을 하나씩 확인 */
export const cleanU = u => { if (!u || typeof u !== 'object') return null; const S = (s, n) => String(s ?? '').slice(0, n), lat = N(u.lat), lon = N(u.lon); if (!ok(lat, lon) || !u.n) return null; const r = { n: S(u.n, 60), c: PK[u.c] ? u.c : '그밖', lat, lon, cc: /^[A-Z]{2}$/.test(u.cc) ? u.cc : '' }; if (u.ad) r.ad = S(u.ad, 160); if (u.m) r.m = S(u.m, 200); if (+u.a > 0) { r.a = Math.min(60, +u.a | 0); r.b = Math.max(r.a, Math.min(60, +u.b | 0)); } return r; };

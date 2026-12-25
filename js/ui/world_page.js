// 장소 페이지(12-20 대표 '장소 페이지도 만들어', 탭 = 소개 · 날씨 판정 · 가는 법). 카드의 '자세히 보기'로 열림, 지도 위에 덮어 뜨고 뒤로 가기·ESC·‹ 로 닫힘.
// 주소 #/map/w/<장소id> — 뒤로 가기로 카드로 돌아감.
import { thumb, KIND_COLOR } from './map.js?v=20261225200937';
import * as W from './world_judge.js?v=20261225200937';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KN = { water: '물', sky: '하늘', land: '산·땅', scene: '장면', sight: '명소' };
const km = (a, b, c, d) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
const disp = n => { const parts = String(n).split(/\s*[·(（)）]\s*/).filter(Boolean); return parts.find(x => /[가-힣]/.test(x)) || parts[0] || n; };

let css = false;
function addCss() {
  if (css) return; css = true;
  const c = document.createElement('style');
  c.textContent = `
.wpg{position:absolute;inset:0;z-index:60;background:var(--bg,#121212);color:var(--fg,#ececec);font:15px/1.6 Pretendard,system-ui,sans-serif;overflow-y:auto;overscroll-behavior:contain}
.wpg .in{max-width:760px;margin:0 auto;padding:0 0 60px}
.wpg .top{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:8px;padding:10px 12px;background:var(--bg,#121212);border-bottom:1px solid rgba(127,127,127,.2)}
.wpg .top button{all:unset;cursor:pointer;font-size:14px;padding:6px 10px;border-radius:8px}.wpg .top button:hover{background:rgba(127,127,127,.15)}.wpg .top .x{margin-left:auto;font-size:20px;line-height:1}
.wpg .gal{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;background:#000}.wpg .gal figure{margin:0;flex:0 0 100%;scroll-snap-align:start;position:relative}
.wpg .gal img{width:100%;aspect-ratio:16/10;object-fit:cover;display:block}.wpg .gal figcaption{position:absolute;left:10px;bottom:8px;font-size:12px;color:#fff;background:rgba(0,0,0,.55);border-radius:6px;padding:1px 8px}
.wpg .gal .pn{position:absolute;right:10px;bottom:8px;font-size:12px;color:#fff;background:rgba(0,0,0,.55);border-radius:6px;padding:1px 8px}
.wpg .hd{padding:16px 18px 6px}.wpg h1{font-size:26px;line-height:1.25;margin:0}.wpg .on{font-size:13px;opacity:.6;margin-top:2px}
.wpg .k{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:13px;opacity:.85;margin:8px 0}.wpg .k i{width:9px;height:9px;border-radius:50%;display:inline-block}
.wpg .wlead{font-size:17px;margin:6px 0 0;width:auto;max-width:none}
.wpg .jd1{margin:14px 18px 0;padding:12px 14px;border-radius:12px;background:rgba(127,127,127,.12);display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center}
.wpg .lvb{font-size:13px;font-weight:700;color:#1b1b1b;border-radius:6px;padding:2px 9px}.wpg .jd1 b.t{font-size:15px}.wpg .jd1 small{flex-basis:100%;font-size:12px;opacity:.7}
.wpg .tabs{position:sticky;top:49px;z-index:2;display:flex;gap:4px;padding:12px 18px 0;background:var(--bg,#121212);border-bottom:1px solid rgba(127,127,127,.2)}
.wpg .tabs button{all:unset;cursor:pointer;padding:10px 14px;font-size:15px;font-weight:600;opacity:.6;border-bottom:2.5px solid transparent}.wpg .tabs button.on{opacity:1;border-color:currentColor}
.wpg section{padding:6px 18px}.wpg h2{font-size:17px;margin:22px 0 10px}
.wpg .mm{display:grid;grid-template-columns:repeat(12,1fr);gap:4px}.wpg .mm span{text-align:center;font-size:12px;padding:6px 0;border-radius:6px;background:rgba(127,127,127,.14);opacity:.75}.wpg .mm span.on{background:#d4af37;color:#1b1b1b;font-weight:700;opacity:1}.wpg .mm span.now{outline:2px solid currentColor;outline-offset:-2px}
.wpg dl{display:grid;grid-template-columns:auto 1fr;gap:8px 16px;margin:0;font-size:15px}.wpg dt{opacity:.6}.wpg dd{margin:0}
.wpg ul.fx{margin:0;padding-left:18px}.wpg ul.fx li{margin:6px 0}.wpg a{color:inherit}.wpg .src{font-size:12px;opacity:.65}
.wpg .days{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:6px}.wpg .days button{all:unset;box-sizing:border-box;cursor:pointer;text-align:center;padding:8px 2px;border-radius:10px;border:1.5px solid rgba(127,127,127,.25);font-size:12px;line-height:1.35}
.wpg .days button.sel{border-color:currentColor}.wpg .days b{display:block;font-size:13px}.wpg .days i{display:inline-block;margin-top:3px;font-style:normal;font-weight:700;font-size:12px;color:#1b1b1b;border-radius:5px;padding:0 6px}
.wpg table{width:100%;border-collapse:collapse;font-size:13px}.wpg th,.wpg td{padding:7px 4px;text-align:center;border-bottom:1px solid rgba(127,127,127,.15)}.wpg th{opacity:.6;font-weight:500}
.wpg .lk{display:flex;flex-wrap:wrap;gap:8px}.wpg .lk a{font-size:14px;font-weight:600;padding:9px 14px;border:1px solid rgba(127,127,127,.4);border-radius:999px;text-decoration:none}.wpg .lk a:hover{border-color:currentColor}
.wpg .nr{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.wpg .nr button{all:unset;cursor:pointer;display:flex;flex-direction:column;gap:3px;font-size:13px;line-height:1.3}.wpg .nr img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:10px;background:rgba(127,127,127,.18)}.wpg .nr small{opacity:.6}
@media (max-width:759px){.wpg{bottom:calc(62px + env(safe-area-inset-bottom))}}   /* 폰: 아래 탭 줄 위까지 */
.wpg .note{font-size:13px;opacity:.7;margin:10px 0 0}.wpg .old{all:unset;cursor:pointer;display:inline-block;margin-top:12px;font-size:14px;font-weight:600;padding:10px 14px;border:1.5px solid rgba(127,127,127,.4);border-radius:10px}`;
  document.head.appendChild(c);
}

// ctx: { host, zz:[zid,cc,zname,…], list(같은 지역 장소들), story(이 장소 이야기), cName, onOpen(다른 장소), onJudge(종목 판정 열기) | null }
export function openPage(p, ctx) {
  addCss();
  closePage(true);
  const pg = document.createElement('div'); pg.className = 'wpg'; pg.setAttribute('role', 'dialog'); pg.setAttribute('aria-label', disp(p.n));
  const ph = p.ph || [], mon = new Date().getMonth() + 1, ms = new Set(p.m || []), dn = disp(p.n), zz = ctx.zz;
  pg.innerHTML = `<div class="in"><div class="top"><button type="button" class="bk">‹ ${esc(zz[2])}</button><button type="button" class="x" aria-label="닫기">×</button></div>
${ph.length ? `<div class="gal">${ph.map((x, i) => `<figure><img ${i ? 'loading="lazy" ' : ''}src="${esc(thumb(x.u, 1280))}" data-o="${esc(x.u)}" alt="${esc(x.w || dn)}">${(c => c && /[가-힣]/.test(c) ? `<figcaption>${esc(c.slice(0, 40))}</figcaption>` : '')((x.w || '').replace(/\s*\(?\d{3,5}\s*[x×]\s*\d{3,5}\)?/g, '').replace(/^[^:：]{0,20}[:：]\s*File:.*$/i, '').replace(/File:.*$/i, '').trim())}${ph.length > 1 ? `<span class="pn">${i + 1}/${ph.length}</span>` : ''}</figure>`).join('')}</div>` : ''}
<div class="hd"><h1>${esc(dn)}</h1>${dn !== p.n ? `<div class="on">${esc(p.n)}</div>` : ''}
<div class="k"><i style="background:${KIND_COLOR[p.g] || KIND_COLOR.sight}"></i>${esc(KN[p.g] || '')} · ${esc(ctx.cName)} ${esc(zz[2])}${p.sg || p.tz ? ` · ${esc(p.sg || p.tz)}` : ''}</div>
${p.l ? `<p class="wlead">${esc(p.l)}</p>` : ''}</div>
<div class="jd1" data-j><span class="src">날씨 판정 불러오는 중…</span></div>
<nav class="tabs" role="tablist"><button type="button" class="on" data-t="a" role="tab">소개</button><button type="button" data-t="b" role="tab">날씨 판정</button><button type="button" data-t="c" role="tab">가는 법</button></nav>
<div data-p="a"></div><div data-p="b" hidden></div><div data-p="c" hidden></div></div>`;
  ctx.host.appendChild(pg);
  // 사이트 위쪽 메뉴 줄 아래부터(메뉴 줄이 지도 위에 떠 있어서 페이지 맨 위가 가려지던 것)
  { const hr = ctx.host.getBoundingClientRect(); let tb = 0; for (const el of document.querySelectorAll('.tabbar, .h2-logo, .h2-tr, .h2-top, #h2top, header')) { const r = el.getBoundingClientRect(); if (r.height && r.top < hr.top + 90 && r.bottom > tb) tb = r.bottom; } pg.style.top = Math.max(0, tb - hr.top + 6) + 'px'; }
  pg.querySelectorAll('.gal img').forEach(im => { im.onerror = () => { if (im.src !== im.dataset.o) im.src = im.dataset.o; else im.closest('figure')?.remove(); }; });
  const close = () => { if (location.hash.startsWith('#/map/w/')) history.back(); else closePage(); };
  pg.querySelector('.bk').onclick = close; pg.querySelector('.x').onclick = close;
  if (!location.hash.startsWith('#/map/w/')) history.pushState({ wpg: 1 }, '', `#/map/w/${p.id}`);
  const tabs = pg.querySelectorAll('.tabs button');
  const show = t => { tabs.forEach(b => b.classList.toggle('on', b.dataset.t === t)); pg.querySelectorAll('[data-p]').forEach(x => { x.hidden = x.dataset.p !== t; }); if (t === 'b') fillWeather(); };
  tabs.forEach(b => { b.onclick = () => show(b.dataset.t); });

  // ── 소개
  const facts = ctx.story || [];
  const rows = [['좋은 때', p.s], ['처음이어도', p.ft], ['비 오는 날', p.wa], ['자세히', p.d]].filter(r => r[1] && !/^(모름|없음|미상|-)$/.test(String(r[1]).trim()));
  pg.querySelector('[data-p="a"]').innerHTML = `<section>
${ms.size && ms.size < 12 ? `<h2>좋은 달</h2><div class="mm">${Array.from({ length: 12 }, (_, i) => `<span class="${ms.has(i + 1) ? 'on' : ''}${i + 1 === mon ? ' now' : ''}">${i + 1}</span>`).join('')}</div>` : ms.size === 12 ? '<h2>좋은 달</h2><p class="note">일 년 내내 좋은 곳</p>' : ''}
${rows.length ? `<h2>알아 둘 것</h2><dl>${rows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>` : ''}
${facts.length ? `<h2>이야기</h2><ul class="fx">${facts.filter(x => x.f && x.f !== p.l).map(x => `<li>${esc(x.f)}${x.u ? ` <a class="src" href="${esc(x.u)}" target="_blank" rel="noopener nofollow">출처</a>` : ''}</li>`).join('')}</ul>` : ''}
${p.ac?.st === 'closed' ? `<p class="note">지금 갈 수 없습니다. ${esc(p.ac.why || '')}</p>` : ''}</section>`;

  // ── 판정 한 줄(맨 위, 누구에게나)
  W.judgePlace(p).then(j => { const b = pg.querySelector('[data-j]'); if (!b || !j) return; b.innerHTML = `${j.level ? `<b class="lvb" style="background:${W.LV_COLOR[j.level]}">${W.GW[j.level]}</b>` : ''}<b class="t">${esc(W.dateLabel(j.date))} ${esc(j.text)}</b>${j.facts ? `<small>${esc(j.facts)}${j.why ? ` · ${esc(j.why)}` : ''}</small>` : ''}`; }).catch(() => {});

  // ── 날씨 판정: 16일 띠(날짜마다 판정) + 고른 날 시간별
  let wDone = false;
  async function fillWeather() {
    if (wDone) return; wDone = true;
    const box = pg.querySelector('[data-p="b"]');
    if (p.lat == null) { box.innerHTML = '<section><p class="note">정확한 위치를 확인하는 중이라 날씨 판정은 아직입니다. 위치가 확인되면 여기에 날짜별 판정이 뜹니다.</p></section>'; return; }
    box.innerHTML = '<section><p class="note">날씨 불러오는 중…</p></section>';
    const fc = await W.forecast(p.lat, p.lon); if (!fc?.daily) { box.innerHTML = '<section><p class="note">날씨를 못 불러왔습니다.</p></section>'; return; }
    const days = fc.daily.time.slice(3);   // 앞 3일은 지난 날(폭포 판정용)
    const js = await Promise.all(days.map(d => W.judgePlace(p, d).catch(() => null)));
    let sel = days.includes(W.tripDate()) ? W.tripDate() : days[0];
    const draw = () => {
      const i = fc.hourly.time.map((t, k) => [t, k]).filter(([t]) => t.startsWith(sel) && [6, 9, 12, 15, 18, 21].includes(+t.slice(11, 13)));
      const j = js[days.indexOf(sel)];
      box.innerHTML = `<section><h2>날짜별 판정 <span class="src">7일 시간별 예보 · 8~16일 경향 · 그 뒤 지난 5년 기록</span></h2>
<div class="days">${days.map((d, k) => `<button type="button" data-d="${d}" class="${d === sel ? 'sel' : ''}"><b>${esc(W.dateLabel(d))}</b>${js[k]?.level ? `<i style="background:${W.LV_COLOR[js[k].level]}">${js[k].level}</i>` : '<i style="background:#9aa0a6">-</i>'}</button>`).join('')}</div>
${j ? `<h2>${esc(W.dateLabel(sel))} ${j.level ? `<b class="lvb" style="background:${W.LV_COLOR[j.level]}">${W.GW[j.level]}</b>` : ''}</h2><p style="margin:0 0 10px">${esc(j.text)}${j.why ? ` <span class="src">${esc(j.why)}</span>` : ''}</p>` : ''}
<table><thead><tr><th>시각</th><th>체감</th><th>비</th><th>바람</th><th>구름(낮은 층)</th><th>시야</th></tr></thead><tbody>${i.map(([t, k]) => `<tr><td>${t.slice(11, 16)}</td><td>${Math.round(fc.hourly.apparent_temperature[k])}°C</td><td>${fc.hourly.precipitation_probability[k]}%</td><td>${fc.hourly.wind_speed_10m[k].toFixed(0)}m/s</td><td>${fc.hourly.cloud_cover_low[k]}%</td><td>${Math.round(fc.hourly.visibility[k] / 1000)}km</td></tr>`).join('')}</tbody></table>
${ctx.onJudge ? `<button type="button" class="old">${esc(ctx.onJudge.label)} 판정 자세히 (파도·시야·바람 기준) ›</button>` : ''}
<p class="note">판정 기준: 비·천둥·체감 온도·바람은 기상청 특보 기준, 장소 종류별 기준(일몰 구름·전망 시야·폭포 최근 비 등)은 GONOGO 기준표. 예보: ECMWF·DWD ICON·NOAA GFS(GONOGO 서버 처리), 한국은 기상청 단기예보 포함.</p></section>`;
      box.querySelectorAll('[data-d]').forEach(b => { b.onclick = () => { sel = b.dataset.d; W.setTripDate(sel); draw(); }; });
      box.querySelector('.old')?.addEventListener('click', ctx.onJudge?.go);
    };
    draw();
  }

  // ── 가는 법
  const q = encodeURIComponent(dn + ' ' + zz[2]);
  const gmap = p.lat != null ? `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lon}` : `https://www.google.com/maps/search/?api=1&query=${q}`;
  const gdir = p.lat != null ? `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}` : `https://www.google.com/maps/dir/?api=1&destination=${q}`;
  const nmap = `https://map.naver.com/p/search/${encodeURIComponent(dn)}`;
  const d2 = x => (x.lat != null && p.lat != null) ? km(p.lat, p.lon, x.lat, x.lon) : null;
  let near = ctx.list.filter(x => x.id !== p.id && x.ph?.length);
  near = p.lat != null ? near.filter(x => d2(x) != null && d2(x) < 50).sort((a, b) => d2(a) - d2(b)) : near.filter(x => (x.sg || x.tz) && (x.sg || x.tz) === (p.sg || p.tz));
  near = near.slice(0, 9);
  pg.querySelector('[data-p="c"]').innerHTML = `<section><h2>지도·길찾기</h2><div class="lk"><a href="${gdir}" target="_blank" rel="noopener">구글 지도 길찾기</a><a href="${gmap}" target="_blank" rel="noopener">구글 지도에서 보기</a><a href="${nmap}" target="_blank" rel="noopener">네이버 지도</a>${p.of ? `<a href="${esc(p.of)}" target="_blank" rel="noopener nofollow">공식 사이트</a>` : ''}</div>
<p class="note">${p.lat != null ? `좌표 ${p.lat}, ${p.lon}` : '정확한 위치가 아직 없습니다 — 지도 앱에서 이름으로 찾아 주십시오'} · ${esc(ctx.cName)} ${esc(zz[2])}${p.sg || p.tz ? ` · ${esc(p.sg || p.tz)}` : ''}</p>
${near.length ? `<h2>${p.lat != null ? '근처' : '같은 곳'} 장소</h2><div class="nr">${near.map(x => `<button type="button" data-n="${x.id}"><img loading="lazy" src="${esc(thumb(x.ph[0].u, 330))}" alt=""><span>${esc(disp(x.n))}</span>${d2(x) != null ? `<small>${d2(x) < 1 ? '1km 안' : Math.round(d2(x)) + 'km'}</small>` : ''}</button>`).join('')}</div>` : ''}
<h2>출처</h2><ul class="fx src">${p.src ? `<li><a href="${esc(p.src)}" target="_blank" rel="noopener nofollow">자료 출처</a></li>` : ''}${ph.map(x => `<li>사진 <a href="${esc(x.pg || x.u)}" target="_blank" rel="noopener nofollow">${esc(x.by || '작가 미상')}</a> · ${esc(x.lic || '')}</li>`).join('')}</ul>
<p class="note">운영 시간·요금은 자주 바뀌어 싣지 않습니다. 가기 전에 공식 사이트나 지도 앱에서 확인해 주십시오.${p.ck ? ` 확인일 ${esc(p.ck)}` : ''}</p></section>`;
  pg.querySelectorAll('[data-n]').forEach(b => { b.onclick = () => { const x = ctx.list.find(y => y.id === b.dataset.n); if (x) ctx.onOpen(x); }; });
  pg.scrollTop = 0;
  return pg;
}

export function closePage(silent) {
  document.querySelectorAll('.wpg').forEach(x => x.remove());
  if (!silent) document.body.classList.remove('wpg-on');
}
addEventListener('popstate', () => { if (!location.hash.startsWith('#/map/w/')) closePage(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && document.querySelector('.wpg')) { e.stopImmediatePropagation(); if (location.hash.startsWith('#/map/w/')) history.back(); else closePage(); } }, true);

// 5차 레이어 지도(날씨 지도, #/map/layers · 짧은 주소 #/layers). 시안: 만져보기/layers/a5 (a4 애플 날씨 지도형 + a3 구글 그림 타일 + 지도 옆 작은 카드).
// PC(900 이상) = 왼쪽 장소 목록 400(줄마다 그 레이어 값, 접으면 지도 왼쪽 위 '장소 목록'으로 다시 폄) + 오른쪽 지도:
//   왼쪽 위 범례 카드 / 오른쪽 위 작은 판 안 그림 타일(칠할 것 4 · 바탕 3 · 보기 3) / 누른 자리 = 핀 옆 작은 카드(지도 말풍선) / 구름이면 아래 가운데 재생 막대.
// 폰 = 지도 꽉 / 범례 접힌 칩 / 아래 탭 위 그림 타일 한 줄 / 장소 목록 한 줄 → 펼침 / 누른 자리 = 목록 줄 위 작은 카드.
// 자료·동작은 예전 레이어 화면(app.js mapHome) 그대로: 바다·구름 계산 = buildField(화면 한 번 = 요청 1회), 지구 전체 = map.world(), 3D = toggleTerrain.
// 목록의 값은 이 화면이 이미 계산한 값만(바다 = 파도 칸 값, 광해 + 오늘 밤 구름 = 구름 칸 값). 기본·구름·광해만일 때는 장소별 값이 없어 값 칸을 비우지 않고 빼 둔다.
import { PLACES, placeById, pointId } from '../places.js?v=20261223060911';
import { ACTIVITIES, activityById } from '../activities/index.js?v=20261223060911';
import { sectionsOf } from '../activities/hub.js?v=20261223060911';
import { mountMap, latestCloudTime, ACT_COLOR } from './map.js?v=20261223060911';
import { buildField, waveWord, MIN_ZOOM } from './quickmaps.js?v=20261223060911';
import { openViewer } from './viewer.js?v=20261223060911';
import { placeMatch } from '../searchkey.js?v=20261223060911';
import { inNogo } from './pointmeta.js?v=20261223060911';

const LAYERS = [['', '기본', 'map-trifold', 'base'], ['star', '광해 지도', 'lightbulb', 'star'], ['sea', '바다 상태', 'waves', 'sea'], ['clouds', '구름·태풍', 'cloud', 'clouds']];
const BASES = [['light', '라이트'], ['dark', '다크'], ['sat', '위성']];
const SEA_ACTS = ['diving', 'scuba', 'surf', 'fishing'];
const SEA_SW = [['#188038', '잔잔'], ['#f9ab00', '약간'], ['#e8710a', '거침'], ['#d93025', '높음']];
const WAVE_LV = h => (h <= 0.5 ? 0 : h <= 1 ? 1 : h <= 1.5 ? 2 : 3);
const CAP = 60;
const PHONE = () => matchMedia('(max-width: 899px)').matches;
const IMG = (k, base) => `/img/layers/${k}_${k === 'base' ? base : base === 'light' ? 'light' : 'dark'}.jpg`;

export async function mountLayers(root, { initial, loadPlace, fits, nowAndBest, miniVerdict, favs, FILTER_ACTS, dark, icon, esc }) {
  const DESC = '점 색은 종목입니다. 숫자 원은 가까운 장소 묶음이라 누르면 펼쳐집니다. 위 종목을 고르면 그 종목 장소만 남습니다. 점을 누르면 판정이, 빈 곳을 누르면 그 지점 판정이 뜹니다.';
  let m, quick = '', fieldNow = null, play, timer, starClouds = false, busy = false, frames = [], frameK = 11, legOpen = false, playing = false;
  const picks = new Set(); let nogo = false, actsOff = false, selId = null;

  const sideHtml = `
    <button type="button" class="lys-line" id="lyline" aria-expanded="false" aria-controls="lyopen"></button>
    <div class="lys-open" id="lyopen">
      <div class="lys-head">
        <div class="r1"><label class="search small">${icon('magnifying-glass')}<input id="mq" list="mql" type="search" placeholder="장소 이름이나 지역으로 바로 가기" autocomplete="off" aria-label="장소 이름이나 지역으로 바로 가기"></label><datalist id="mql">${PLACES.map(p => `<option value="${esc(p.name)}">${esc([p.area, p.region, ...(p.aliases || []).slice(0, 3)].filter(Boolean).join(' · '))}</option>`).join('')}</datalist>
          <button type="button" class="ui-tog lys-fold" data-uitog aria-pressed="false" title="종목 줄 접기">${icon('funnel-simple')}<span>접기</span></button>
          <button type="button" class="icon-btn lys-hide" id="lyhide" aria-label="목록 숨기기" title="목록 숨기기">${icon('sidebar-simple')}</button></div>
        <div class="actfilter lys-acts" role="group" aria-label="종목 고르기"><button data-af="" class="on">전체</button>${FILTER_ACTS.map(id => { const a = activityById(id); return a ? `<button data-af="${id}"><i style="background:${ACT_COLOR[id]}"></i>${esc(a.short)}</button>` : ''; }).join('')}<button data-af="nogo" class="nogo"><i style="background:#8a8f98"></i>제한구역</button></div>
      </div>
      <div class="lys-body">
        <div id="lylist"></div>
        <section class="lys-how"><h3>지도 읽는 법</h3><p>${DESC}</p></section>
        <a class="list-link panel lys-country" href="#/world">${icon('globe-hemisphere-east')}<span><b>나라별로 보기</b><small>대륙 → 나라 → 그 나라에서 할 수 있는 활동</small></span>${icon('caret-right').replace('ph ', 'ph chev ')}</a>
        <div class="lys-foot" id="lyfoot"></div>
      </div>
    </div>`;
  const tile = (attr, img, name, ic) => `<button type="button" class="lys-tl" ${attr}><span class="im" style="background-image:url(${img})">${ic ? icon(ic) : ''}</span><span class="nm">${name}</span></button>`;
  root.innerHTML = `<div class="s5ly" id="s5ly">
    <aside class="lys-side" data-st="line" aria-label="장소 목록">${sideHtml}</aside>
    <section class="lys-stage" aria-label="날씨 지도">
      <div id="map" class="map"></div>
      <button type="button" class="chipbtn lys-sideopen" id="lyshow" aria-label="장소 목록 보이기">${icon('sidebar-simple')}장소 목록</button>
      <div class="lys-leg" id="lyleg" aria-label="범례" hidden></div>
      <button type="button" class="lys-lbtn" id="lylbtn" aria-expanded="false" aria-controls="lylay" hidden><span class="im"></span><span class="lab">${icon('stack')}레이어</span><span class="cur"></span></button>
      <div class="lys-lay" id="lylay" role="group" aria-label="레이어">
        <div class="lys-lh"><b>${icon('stack')}레이어</b><button type="button" class="icon-btn" id="lyfold" aria-label="레이어 판 접기" aria-expanded="true">${icon('caret-up')}</button></div>
        <section class="lys-sec lys-sec-layer"><h3>지도에 칠할 것</h3><div class="lys-tls" role="group" aria-label="지도에 칠할 것">${LAYERS.map(([q, n, ic, k]) => tile(`data-q="${q}" data-img="${k}"`, '', n, ic)).join('')}</div></section>
        <section class="lys-sec lys-sec-base"><h3>바탕 지도</h3><div class="lys-tls" role="group" aria-label="바탕 지도">${BASES.map(([k, n]) => tile(`data-base="${k}"`, IMG('base', k), n)).join('')}</div></section>
        <section class="lys-sec lys-sec-view"><h3>보기</h3><div class="lys-vws"><button type="button" class="lys-vw ico" data-world aria-label="지구 전체" title="지구 전체">${icon('globe-hemisphere-east')}</button><button type="button" class="lys-vw" data-terrain aria-pressed="false" title="3D 지형">${icon('mountains')}<span>3D</span></button><button type="button" class="lys-vw" data-big title="크게 보기">${icon('arrows-out')}<span>크게 보기</span></button></div></section>
      </div>
      <div class="lys-note" id="mnote" hidden></div>
      <div class="lys-fl"><div class="lys-card" id="lycard" role="dialog" aria-label="이 자리 값" hidden></div><div class="lys-scrub" id="lyscrub" hidden></div></div>
    </section>
  </div>`;
  const $ = s => root.querySelector(s), S5 = $('#s5ly'), stage = $('.lys-stage'), side = $('.lys-side');
  // 바닥 글(면책·자료·출처 더 보기)은 틀의 것을 그대로 목록 끝으로 옮긴다(두 벌이 되지 않게)
  const foot = document.querySelector('#app > footer.foot'); if (foot) $('#lyfoot').appendChild(foot);

  // ---------- 누른 자리 카드: PC = 지도 말풍선(핀 옆), 폰 = 목록 줄 위 작은 카드 ----------
  const kindOf = p => (p.acts || []).map(id => { const a = activityById(id); const sp = a && sectionsOf(a.id).find(x => x.id === 'spots'); return sp ? sp.name.replace(/^추천 /, '') : null; }).filter(Boolean);
  const coord = p => `<span>${p.lat >= 0 ? '북위' : '남위'} ${Math.abs(p.lat).toFixed(3)}°</span>, <span>${p.lon >= 0 ? '동경' : '서경'} ${Math.abs(p.lon).toFixed(3)}°</span>`;   /* 6차: 따로 감싸 번역이 섞이지 않게 */
  const card = $('#lycard');
  const closeCard = () => { card.hidden = true; card.innerHTML = ''; selId = null; markSel(); m?.clearPick(); };
  const bubble = (lngLat, html) => {
    if (!PHONE()) { card.hidden = true; return m.bubble(lngLat, html); }
    m.map.easeTo({ center: lngLat, offset: [0, -Math.round(stage.clientHeight * 0.12)], duration: 300 });
    const set = h => { card.innerHTML = h + `<button type="button" class="lys-x" aria-label="닫기">${icon('x')}</button>`; card.hidden = false; card.querySelector('.lys-x').onclick = e => { e.stopPropagation(); closeCard(); }; };
    set(html); return { setHTML: set };
  };
  let curPick = null;
  const fieldText = p => { if (!fieldNow || !inBox(p, fieldNow)) return ''; const v = fieldNow.at(p.lat, p.lon); return v == null ? '' : quick === 'star' ? `구름 ${Math.round(v)}% (오늘 23시)` : `파도 ${v.toFixed(1)}m · ${waveWord(v)}`; };
  /* 지도를 옮겨 칸 값을 새로 계산하면 열린 카드의 그 자리 값도 같은 값으로(목록 값과 어긋나지 않게) */
  const syncField = () => {
    if (!curPick) return;
    const t = fieldText(curPick);
    document.querySelectorAll('.lys-stage .lyc-b').forEach(b => { const x = b.querySelector('.lyc-field'), rows = b.querySelector('.lyc-rows'); if (!rows) return; if (x && t) x.textContent = t; else if (x) x.remove(); else if (t) rows.insertAdjacentHTML('beforebegin', `<p class="lyc-field">${esc(t)}</p>`); });
  };
  const showPick = async (p, at) => {
    if (!p) return;
    const kinds = p.custom ? [] : [...new Set(kindOf(p))];
    const href = `#/place/${encodeURIComponent(p.id)}`;
    selId = p.custom ? null : p.id; markSel();
    const head = sea => `<div class="lyc-h"><p class="nm"><b>${esc(p.custom ? (sea == null ? '고른 지점' : sea ? '바다 지점' : '육지 지점') : p.name)}</b><small>${coord(p)}</small></p>${kinds.length ? `<span class="lyc-k">${kinds.map(k => `<span>${esc(k)}</span>`).join('')}</span>` : ''}</div>`;
    const b = bubble([p.lon, p.lat], head(null) + `<div class="lyc-b"><div class="skel"><span></span></div></div>`);
    curPick = at ? p : null;
    try {
      const data = await loadPlace(p);
      const acts = ACTIVITIES.filter(a => fits(a, p, data));
      const main = p.acts ? acts.filter(a => (a.matchActs || [a.id]).some(x => p.acts.includes(x))) : acts;
      const show = (p.acts ? main : acts).slice(0, 4), fieldTxt = fieldText(p);   /* 자료를 받는 동안 칸 값이 새로 계산됐을 수 있어 지금 값으로 */
      /* 12-16 저녁(사용자): 등록 장소는 자세히 화면 오른쪽 판정 카드 한 장을 그대로. 종목이 여럿이면 위 탭으로 바꿔 본다 */
      const vc = !p.custom && p.acts && miniVerdict ? show.map(a => ({ a, html: miniVerdict(a, p, data) })).filter(x => x.html) : [];
      if (vc.length) {
        const det = a => `#/detail/${encodeURIComponent(p.id)}/${a.id}`;
        const tabs = vc.length > 1 ? `<div class="lyc-tabs" role="tablist" aria-label="종목">${vc.map((x, k) => `<button type="button" role="tab" data-vi="${k}" aria-selected="${k === 0}">${icon(x.a.icon)}${esc(x.a.short)}</button>`).join('')}</div>` : '';
        b.setHTML(head(data.sea) + `<div class="lyc-b lyc-v">${fieldTxt ? `<p class="lyc-field">${esc(fieldTxt)}</p>` : ''}${tabs}
          <div class="a7 lyc-vc"><div class="verdict-card vd" data-vc>${vc[0].html}</div></div>
          <a class="lyc-go" data-vgo href="${det(vc[0].a)}">자세히 보기 ${icon('caret-right')}</a></div>`);
        requestAnimationFrame(() => {
          const box = [...document.querySelectorAll('.lys-stage .lyc-v, .maplibregl-popup .lyc-v')].pop(); if (!box) return;
          box.querySelectorAll('[data-vi]').forEach(t => t.onclick = e => { e.stopPropagation(); const x = vc[+t.dataset.vi]; box.querySelector('[data-vc]').innerHTML = x.html; box.querySelector('[data-vgo]').setAttribute('href', det(x.a)); box.querySelectorAll('[data-vi]').forEach(o => o.setAttribute('aria-selected', String(o === t))); });
          /* PC 말풍선이 화면 위로 넘치면 지도를 내려 카드가 다 보이게 */
          /* 오른쪽 레이어 판(#lylay)에 가리면 지도를 왼쪽으로 밀어 판 옆으로 */
          const pop = box.closest('.maplibregl-popup'); if (pop && m?.map) {
            const top = stage.getBoundingClientRect().top + 12, r = pop.getBoundingClientRect(), ly = $('#lylay')?.getBoundingClientRect();
            const dy = r.top < top ? top - r.top : 0, dx = ly && ly.width && r.right > ly.left - 12 && r.left < ly.right && r.top < ly.bottom ? r.right - (ly.left - 12) : 0;
            if (dx || dy) m.map.panBy([dx, -dy], { duration: 250 }); }
        });
        return;
      }
      b.setHTML(head(data.sea) + `<div class="lyc-b">
        ${fieldTxt ? `<p class="lyc-field">${esc(fieldTxt)}</p>` : ''}
        <div class="lyc-rows">${show.map(a => { const { now, best } = nowAndBest(a, p, data); const L = now || best;
          return `<a class="lyc-r" href="#/detail/${encodeURIComponent(p.id)}/${a.id}">${icon(a.icon)}<span>${esc(a.short)}</span>${L ? `<b data-lv="${L.level}">${esc(a.verdicts[L.level].split(' ')[1])}</b>` : '<small>-</small>'}</a>`; }).join('')}</div>
        <a class="lyc-go" href="${href}">자세히 보기 ${icon('caret-right')}</a></div>`);
    } catch (e) { b.setHTML(head(null) + `<p class="err">${esc(e.message)}</p>`); }
  };

  // ---------- 범례(PC 작은 카드 · 폰 접힌 칩) ----------
  let leg = null;
  const legEl = $('#lyleg');
  const sw = it => `<span class="lys-it">${it.sw === 'cloud' ? '<i class="lys-sw cloud"></i>' : it.sw === 'lights' ? '<i class="lys-sw lights"></i>' : `<i class="lys-sw" style="background:${it.c}${it.round ? ';border-radius:50%' : ''}"></i>`}${esc(it.t)}</span>`;
  const gradHtml = g => `<div class="lys-grad"><span class="lys-gb" style="background:linear-gradient(90deg,${g.stops.map((c, i) => `${c} ${Math.round(i / (g.stops.length - 1) * 100)}%`).join(',')})"></span>${g.ticks ? `<span class="lys-gt">${g.ticks.map((t, i) => `<em style="left:${(i + 1) / (g.ticks.length + 1) * 100}%">${t}</em>`).join('')}</span>` : ''}<span class="lys-ge"><small>${esc(g.lo)}</small><small>${esc(g.hi)}</small></span></div>`;
  const SEA_GRAD = { stops: SEA_SW.map(s => s[0]), ticks: ['0.5m', '1.0m', '1.5m'], lo: '잔잔', hi: '높음' };
  const actBtn = a => (a ? `<button type="button" class="chipbtn" id="${a.id}">${icon(a.icon)}${esc(a.t)}</button>` : '');
  function drawLegend() {
    legEl.hidden = !leg;
    if (!leg) { legEl.innerHTML = ''; return; }
    const ic = icon(LAYERS.find(l => l[0] === quick)[2]);
    const body = (leg.grad ? gradHtml(leg.grad) : '') + (leg.items?.length ? `<div class="lys-its">${leg.items.map(sw).join('')}</div>` : '') + (leg.notes?.length ? `<p class="ln">${leg.notes.map(esc).join(' · ')}</p>` : '') + actBtn(leg.act);
    if (PHONE()) {
      const mini = leg.grad ? `<i class="mini" style="background:linear-gradient(90deg,${leg.grad.stops.join(',')})"></i>` : '';
      legEl.classList.toggle('open', legOpen);
      legEl.innerHTML = `<button type="button" class="lys-lgt" aria-expanded="${legOpen}" aria-label="${legOpen ? '범례 접기' : `범례 펼치기 · ${esc(leg.title)}`}"><b>${ic}${esc(leg.title)}</b>${legOpen ? '' : mini}${icon(legOpen ? 'caret-up' : 'caret-down')}</button>${legOpen ? body : ''}`;
      legEl.querySelector('.lys-lgt').onclick = e => { e.stopPropagation(); legOpen = !legOpen; drawLegend(); };
    } else { legEl.classList.remove('open'); legEl.innerHTML = `<b class="lt">${ic}${esc(leg.title)}</b>${body}`; }
    const sc = legEl.querySelector('#starcl'); if (sc) sc.onclick = () => { starClouds = !starClouds; refresh(); };
  }
  // 구름 2시간 재생 막대(구름일 때만)
  const scrub = $('#lyscrub'), hm = ms => new Date(ms).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
  const showFrame = k => { frameK = k; m.setCloudTime(frames[k]); const t = `${hm(frames[k])} 관측`; if (leg && quick === 'clouds') { leg.notes = [t]; drawLegend(); } const r = scrub.querySelector('input'); if (r) r.value = k; const tm = scrub.querySelector('.tm'); if (tm) tm.textContent = t; };
  function togglePlay() {
    clearInterval(play);
    if (playing) { playing = false; drawScrub(); return; }
    playing = true; drawScrub(); let k = 0;
    play = setInterval(() => { showFrame(k); if (++k >= 12) { clearInterval(play); playing = false; drawScrub(); } }, 700);
  }
  function drawScrub() {
    scrub.hidden = quick !== 'clouds' || !frames.length;
    if (scrub.hidden) { scrub.innerHTML = ''; return; }
    const lab = playing ? '멈춤' : '2시간 재생';
    scrub.innerHTML = `<button type="button" class="chipbtn" id="cplay2" aria-label="${lab}" title="${lab}">${icon(playing ? 'pause' : 'play')}<span>${lab}</span></button><input type="range" min="0" max="11" step="1" value="${frameK}" aria-label="관측 시각"><b class="tm">${hm(frames[frameK])} 관측</b>`;
    scrub.querySelector('#cplay2').onclick = togglePlay;
    scrub.querySelector('input').oninput = e => { clearInterval(play); playing = false; showFrame(+e.target.value); };
  }

  // ---------- 장소 목록(줄마다 그 레이어 값) ----------
  const listEl = $('#lylist'), lineEl = $('#lyline');
  const inBox = (p, b) => p.lat >= b.s && p.lat <= b.n && (b.e - b.w >= 358 || (b.w <= b.e ? p.lon >= b.w && p.lon <= b.e : p.lon >= b.w || p.lon <= b.e));
  const layerOk = p => !p.acts || (quick === 'sea' ? p.acts.some(a => SEA_ACTS.includes(a)) : quick === 'star' ? p.acts.includes('astrophoto') : true);
  const gray = p => ['banned', 'closed', 'suspended'].includes(p.status?.type) || p.nogo === true;   /* 지도(map.js toFeatures)와 같은 거르기 */
  const chipOk = p => (inNogo(p) ? nogo : !actsOff) && (!picks.size || gray(p) || (p.acts || []).some(a => picks.has(a)));
  const what = () => (quick === 'sea' ? '파도' : quick === 'star' ? (starClouds ? '오늘 밤 구름' : '') : '');
  function valueOf(p) {   /* 이미 계산한 칸 값만 */
    if (quick === 'sea' || (quick === 'star' && starClouds)) {
      if (busy) return { wait: true };
      if (!fieldNow || fieldNow.kind !== quick || !inBox(p, fieldNow)) return null;
      const v = fieldNow.at(p.lat, p.lon);
      if (v == null) return { none: true };
      if (quick === 'sea') { const lv = WAVE_LV(v); return { big: `${v.toFixed(1)}m`, word: waveWord(v), lv, mark: SEA_SW[lv][0] }; }
      return { big: `${Math.round(v)}%`, word: '오늘 23시', mark: `color-mix(in srgb, var(--fg) ${Math.round(Math.min(100, v))}%, var(--line2))` };
    }
    return null;
  }
  const rowHtml = (p, mine) => {
    const v = valueOf(p), acts = (p.acts || []).map(a => activityById(a)?.short).filter(Boolean).join('·');
    const vv = !v ? '' : v.wait ? '<span class="vv"><small>계산 중</small></span>' : v.none ? '<span class="vv"><small>자료 없음</small></span>'
      : `<span class="vv"><b>${esc(v.big)}</b><small${v.lv != null ? ` data-lv="${v.lv}" class="w"` : ''}>${esc(v.word)}</small></span>`;
    return `<li><button type="button" class="lys-pr${selId === p.id ? ' on' : ''}" data-pid="${esc(p.id)}"><i class="mk"${v?.mark ? ` style="background:${v.mark}"` : ''}></i><span class="nm"><b>${esc(p.name)}${mine ? ' ' + icon('star') : ''}</b><small>${[p.area || p.region, acts].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join(' · ')}</small></span>${vv}</button></li>`;
  };
  function drawList() {
    if (!m) return;
    const b = m.bounds(), c = m.map.getCenter();
    const favList = favs().map(f => placeById(f.id) || (f.lat != null ? { ...f, custom: true } : null)).filter(p => p && layerOk(p) && (p.custom || chipOk(p)));
    const favIds = new Set(favList.map(p => p.id));
    const all = PLACES.filter(p => !p.custom && !favIds.has(p.id) && layerOk(p) && chipOk(p) && inBox(p, b));
    const d2 = p => (p.lat - c.lat) ** 2 + ((p.lon - c.lng) * Math.cos(c.lat * Math.PI / 180)) ** 2;
    const rest = all.sort((x, y) => d2(x) - d2(y)).slice(0, CAP);
    const L = LAYERS.find(l => l[0] === quick), w = what();
    const head = `<div class="lys-lhd"><b>${icon(L[2])}${esc(L[1])}</b><small>${w ? `${esc(w)} · ` : ''}지도 안 장소 ${all.length}곳</small></div>${leg?.notes?.length && PHONE() ? `<p class="lys-lnote">${leg.notes.map(esc).join(' · ')}</p>` : ''}`;
    let body;
    if (!favList.length && !rest.length) body = (actsOff && !nogo) || (picks.size && !all.length && !PLACES.some(p => chipOk(p) && layerOk(p)))
      ? `<div class="lys-emp">${icon('map-pin')}<b>고른 종목 장소가 없습니다.</b><small>위 종목을 바꾸거나 전체를 누르십시오.</small></div>`
      : `<div class="lys-emp">${icon('map-pin')}<b>지도 안에 장소가 없습니다.</b><small>지도를 옮기거나 축소하십시오.</small></div>`;
    else body = (favList.length ? `<h3>찜 목록</h3><ul class="lys-pl">${favList.map(p => rowHtml(p, true)).join('')}</ul>` : '')
      + (rest.length ? `<h3>등록 장소</h3><ul class="lys-pl">${rest.map(p => rowHtml(p, false)).join('')}</ul>` : '')
      + (all.length > CAP ? `<p class="lys-cap">지도 가운데에서 가까운 ${CAP}곳만 보입니다.</p>` : '');
    listEl.innerHTML = head + body;
    listEl.querySelectorAll('[data-pid]').forEach(x => x.onclick = () => {
      const p = placeById(x.dataset.pid) || favList.find(f => f.id === x.dataset.pid); if (!p) return;
      if (PHONE()) setSheet(false);
      m.goTo(p.lat, p.lon, Math.max(m.zoom(), 7), () => showPick(p, true));
    });
    lineEl.innerHTML = `${icon('list-bullets')}<span class="cn">${favList.length + rest.length ? `<b>찜 목록 ${favList.length}</b><span class="sep">·</span><b>등록 장소 ${all.length}</b>` : '<b>지도 안에 장소가 없습니다.</b>'}</span>${w ? `<small class="wv">${esc(w)} 값</small>` : ''}${icon('caret-up').replace('ph ', 'ph cu ')}`;
  }
  const markSel = () => listEl.querySelectorAll('.lys-pr').forEach(x => x.classList.toggle('on', x.dataset.pid === selId));
  const setSheet = open => { side.dataset.st = open ? 'open' : 'line'; lineEl.setAttribute('aria-expanded', open); S5.classList.toggle('lopen', open); };

  // ---------- 레이어 타일 표시 ----------
  function markLayer() {
    const base = m?.base === 'light' && !satOn ? 'light' : 'dark';
    root.querySelectorAll('[data-q]').forEach(x => { x.classList.toggle('on', x.dataset.q === quick); x.querySelector('.im').style.backgroundImage = `url(${IMG(x.dataset.img, base)})`; x.setAttribute('aria-pressed', x.dataset.q === quick); });
    root.querySelectorAll('[data-base]').forEach(x => { const on = x.dataset.base === (satOn ? 'sat' : m?.base); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    const L = LAYERS.find(l => l[0] === quick), lb = $('#lylbtn');
    lb.querySelector('.im').style.backgroundImage = `url(${IMG(L[3], base)})`; lb.querySelector('.cur').textContent = L[1];
    S5.dataset.layer = L[3];
  }
  let satOn = false;

  // ---------- 레이어 계산(예전 레이어 화면과 같은 순서·같은 요청) ----------
  const refresh = async () => {
    clearInterval(play); playing = false; fieldNow = null; busy = false;
    const note = $('#mnote');
    if (!quick) { m.setOverlay(''); leg = null; note.hidden = true; drawLegend(); drawScrub(); drawList(); return; }
    note.hidden = true;
    if (quick === 'clouds') {
      m.setOverlay('clouds'); leg = { title: '구름 위성', notes: ['불러오는 중'] }; frames = []; drawLegend(); drawScrub(); drawList();
      const last = await latestCloudTime();
      if (quick !== 'clouds') return;
      frames = Array.from({ length: 12 }, (_, k) => last - (11 - k) * 600e3);
      const st = await m.loadStorms();
      if (quick !== 'clouds') return;
      leg = { title: '구름 위성', items: [{ sw: 'cloud', t: '높은 구름' }, { c: '#d93025', round: true, t: `열대저기압 ${st.length}개` }], notes: [] };   /* 재생 단추는 아래 재생 막대에 */
      frameK = 11; drawScrub(); showFrame(11); drawLegend();
      return;
    }
    frames = []; drawScrub();
    if (quick === 'star' && !starClouds) {
      m.setOverlay('lights');
      leg = { title: '광해 지도', items: [{ sw: 'lights', t: '도시 불빛(밤 위성, NASA)' }], notes: ['밝은 곳에서 멀수록 별이 잘 보입니다'], act: { id: 'starcl', icon: 'cloud', t: '오늘 밤 구름 겹쳐 보기' } };
      drawLegend(); drawList(); return;
    }
    if (m.zoom() < MIN_ZOOM) {
      // 멀리서는 계산하지 않는다(칸이 너무 굵어 뜻이 없다). 안내는 지도 위에
      if (quick === 'star') { m.setOverlay('lights'); leg = { title: '도시 불빛(빛공해)', notes: ['확대하면 오늘 밤 23시 구름까지 계산합니다'], act: { id: 'starcl', icon: 'x', t: '구름 겹치기 끄기' } }; }
      else { m.setOverlay(''); leg = { title: '파도', notes: ['확대하면 바다 상태를 계산합니다'] }; }
      note.innerHTML = `<span>${quick === 'star' ? '지금은 도시 불빛만 보입니다. 나라 하나가 보일 만큼 확대하면 오늘 밤 구름 예보를 칠합니다.' : '바다 상태는 나라 하나가 보일 만큼 확대해야 계산합니다.'}</span><button type="button" class="chipbtn" id="mzoom">${icon('magnifying-glass-plus')}가까이 보기</button>`;
      note.hidden = false;
      note.querySelector('#mzoom').onclick = () => m.zoomTo(MIN_ZOOM + 1.2);
      drawLegend(); drawList(); return;
    }
    const base = quick === 'star'
      ? { title: '오늘 밤 23시', items: [{ sw: 'cloud', t: '구름' }, { sw: 'lights', t: '도시 불빛' }], note0: '둘 다 없는 어두운 곳이 좋습니다', act: { id: 'starcl', icon: 'x', t: '구름 겹치기 끄기' } }
      : { title: '파도', grad: SEA_GRAD, items: SEA_SW.map(([c, t]) => ({ c, t })), note0: '등록한 바다 장소 둘레만 칠합니다' };
    leg = { ...base, notes: [base.note0, '계산 중'] }; busy = true; drawLegend(); drawList();
    // 계산은 화면 안 수십 곳 예보를 받아서 칠하므로 몇 초 걸린다. 지도 위에 계산 중을 띄운다
    note.innerHTML = `<span>${quick === 'sea' ? '바다 상태' : '오늘 밤 구름'}을 계산하고 있습니다. 몇 초 걸립니다.</span>`; note.hidden = false;
    const kind = quick;
    try {
      const f = await buildField(kind, m.bounds());
      if (quick !== kind) return;
      fieldNow = f; m.setField(f); m.setOverlay(kind);
      leg = { ...base, notes: [base.note0, '지도를 누르면 그 자리 값이 나옵니다'] };
    } catch (e) { if (quick !== kind) return; leg = { ...base, notes: [base.note0, e?.status === 503 ? '예보 자료를 준비하고 있습니다. 잠시 뒤 다시 계산합니다.' : '자료를 잠시 못 받았습니다. 지도를 옮기면 다시 계산합니다.'] }; }
    busy = false; note.hidden = true; drawLegend(); drawList(); syncField();
  };

  // ---------- 지도 ----------
  try {
    const normal = PLACES.filter(p => !inNogo(p)), nogoList = PLACES.filter(p => inNogo(p) && !p.custom);   /* 제한구역(12-11): 평소엔 빼고, '제한구역' 칩을 켜면 그것만 */
    m = await mountMap($('#map'), { places: normal, dark, cluster: true,
      onPick: ({ lat, lon }) => showPick(placeById(pointId(lat, lon)), true),
      onPlace: ({ place }) => showPick(place, true) });
    // 종목 칩(12-11 지구본과 같게): 제한구역도 칩 하나 — 다른 종목과 같이 켜고 끔. 제한구역을 켠 채 '전체'(또는 마지막 종목)를 끄면 제한구역만
    root.querySelectorAll('[data-af]').forEach(b => b.onclick = () => {
      const id = b.dataset.af;
      if (id === 'nogo') { nogo = !nogo; if (!nogo) actsOff = false; }
      else if (!id) { if (!actsOff && !picks.size && nogo) actsOff = true; else { actsOff = false; picks.clear(); } }
      else if (actsOff) { actsOff = false; picks.clear(); picks.add(id); }
      else if (picks.has(id)) { picks.delete(id); if (!picks.size && nogo) actsOff = true; }
      else picks.add(id);
      root.querySelectorAll('[data-af]').forEach(x => x.classList.toggle('on', x.dataset.af === 'nogo' ? nogo : actsOff ? false : x.dataset.af ? picks.has(x.dataset.af) : picks.size === 0));
      m.setPlaces([...(actsOff ? [] : normal), ...(nogo ? nogoList : [])]); m.setPlaceFilter([...picks]);
      drawList();
    });
    // 종목 줄 접기(12-11): 고른 상태는 기억(예전 검색·종목 줄 접기와 같은 저장 칸)
    { const tog = root.querySelector('[data-uitog]');
      const set = min => { S5.classList.toggle('ui-min', min); tog.setAttribute('aria-pressed', min); tog.querySelector('span').textContent = min ? '펼치기' : '접기'; tog.title = min ? '종목 줄 펴기' : '종목 줄 접기'; };
      let min0 = null; try { min0 = localStorage.getItem('ac:layerMin'); } catch { /* */ }
      set(min0 === '1');
      tog.onclick = () => { const min = !S5.classList.contains('ui-min'); set(min); try { localStorage.setItem('ac:layerMin', min ? '1' : '0'); } catch { /* */ } }; }
    // PC 왼쪽 목록 접기 → 지도 왼쪽 위 '장소 목록'으로 다시 폄(기억)
    { const setSide = off => { S5.classList.toggle('sideoff', off); side.setAttribute('aria-hidden', off && !PHONE()); try { localStorage.setItem('ac:lySide', off ? '1' : '0'); } catch { /* */ } setTimeout(() => m.resize(), 230); };
      $('#lyhide').onclick = () => setSide(true); $('#lyshow').onclick = () => setSide(false);
      let s0 = null; try { s0 = localStorage.getItem('ac:lySide'); } catch { /* */ } if (s0 === '1') setSide(true); }
    // PC 레이어 판 접기 → 그림 단추 하나
    { const setPanel = on => { S5.classList.toggle('pclosed', !on); $('#lylbtn').hidden = on; $('#lylbtn').setAttribute('aria-expanded', on); $('#lyfold').setAttribute('aria-expanded', on); };
      $('#lyfold').onclick = e => { e.stopPropagation(); setPanel(false); }; $('#lylbtn').onclick = e => { e.stopPropagation(); setPanel(true); }; }
    lineEl.onclick = e => { e.stopPropagation(); setSheet(side.dataset.st !== 'open'); };
    root.querySelector('[data-terrain]').onclick = e => { const on = m.toggleTerrain(); e.currentTarget.classList.toggle('on', on); e.currentTarget.setAttribute('aria-pressed', on); };
    root.querySelector('[data-world]').onclick = () => m.world();
    root.querySelector('[data-big]').onclick = () => openViewer({ title: '지도', node: stage, onResize: () => { m.resize(); drawLegend(); } });
    root.querySelectorAll('[data-base]').forEach(b => b.onclick = () => { satOn = b.dataset.base === 'sat'; m.setBase(b.dataset.base); markLayer(); });
    // 장소가 기준인 사람: 검색해서 바로 그 장소 카드로
    const mq = $('#mq');
    const hay = x => [x.name, x.area, x.region, ...(x.aliases || [])].filter(Boolean).join(' ').toLowerCase();
    mq.onchange = () => { const q = mq.value.trim().toLowerCase(); if (!q) return; const p = PLACES.find(x => x.name.toLowerCase() === q) || PLACES.find(x => (x.aliases || []).some(a => a.toLowerCase() === q)) || PLACES.find(x => hay(x).includes(q)) || PLACES.find(x => placeMatch(x, q)); if (!p) return; mq.blur(); if (PHONE()) setSheet(false); m.goTo(p.lat, p.lon, 9, () => showPick(p, false)); };
    mq.addEventListener('input', () => { if (PLACES.some(x => x.name === mq.value.trim())) mq.onchange(); }); /* 사파리: 목록에서 고르면 input 만 온다 */
    root.querySelectorAll('[data-q]').forEach(b => b.onclick = () => {
      quick = b.dataset.q; legOpen = false; markLayer(); refresh();
      if (PHONE()) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    m.onMoveEnd(() => { clearTimeout(timer); timer = setTimeout(() => { if (quick && quick !== 'clouds' && !(quick === 'star' && !starClouds)) refresh(); else drawList(); }, 600); });
    // 폰 ↔ PC 폭이 바뀌면 카드·범례 자리를 다시
    let wasPhone = PHONE();
    addEventListener('resize', () => { if (!document.body.contains(S5) || PHONE() === wasPhone) return; wasPhone = PHONE(); card.hidden = true; m.clearPick(); drawLegend(); drawList(); });
    markLayer(); m.ready.then(() => { markLayer(); drawList(); });
    /* PC 막대: 탭 칸 너비(--tabw)를 글꼴·딱지 숫자가 늦게 온 뒤에도 다시 재게(KO·◐ 단추가 탭 글자와 겹치던 것) */
    document.fonts?.ready.then(() => dispatchEvent(new Event('resize')));
    const tb = document.querySelector('#app .tabbar'); if (tb && window.ResizeObserver) new ResizeObserver(() => dispatchEvent(new Event('resize'))).observe(tb);
    if (initial) root.querySelector(`[data-q="${initial}"]`)?.click(); else refresh();
  } catch (e) { $('#map').innerHTML = `<p class="err">${esc(e.message)}</p>`; }
}

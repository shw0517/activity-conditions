// 검색용 장소 페이지(site/p/<id>/)의 '이번 주 판정' 칸: 들어올 때마다 예보로 새로 계산한다.
// 페이지가 <script id="spot" type="application/json"> 에 장소 자료를, <section id="live" data-*> 에 언어별 글을 넣어 둔다.
import { fetchConditions } from '../sources/openmeteo.js?v=20261209123809';
import { derive, buildDays } from '../engine/engine.js?v=20261209123809';
import { activityById } from '../activities/index.js?v=20261209123809';
import { pageHit, hit, placeTime } from '../stats.js?v=20261209123809';
import { dayWx } from '../engine/wx.js?v=20261209123809';

const ICON = { sun: 'sun', part: 'cloud-sun', cloud: 'cloud', fog: 'cloud-fog', rain: 'cloud-rain', snow: 'cloud-snow', storm: 'cloud-lightning' };
const LV = ['#2bd39a', '#9bd35a', '#f5a524', '#ef5b5b'];
const box = document.getElementById('live');
const p = JSON.parse(document.getElementById('spot').textContent);
const L = box.dataset;   // lang, today, words(쉼표), fail, app(앱 주소 앞부분)
const WORDS = L.words.split(',');
const days = box.querySelector('.days'), go = box.querySelector('.go');
let data = null;

async function draw(actId) {
  const act = activityById(actId);
  box.querySelectorAll('[data-act]').forEach(b => b.setAttribute('aria-pressed', b.dataset.act === actId));
  go.href = `${L.app}/#/map/p/${encodeURIComponent(p.id)}/${actId}`;
  try {
    data ||= derive(await fetchConditions(p));
    const list = buildDays(act, data, { ...p, sea: data.sea }).slice(0, 7);
    days.innerHTML = list.map((d, i) => {
      const dt = new Date(Date.UTC(d.label.y, d.label.m - 1, d.label.d)), wx = dayWx(data, d.label.key), lv = d.best.level;
      const wd = dt.toLocaleDateString(L.lang, { weekday: 'short', timeZone: 'UTC' });
      return `<div class="d" style="--c:${LV[lv]}"><small>${i === 0 ? L.today : `${d.label.m}/${d.label.d}`}</small><small class="wd">${wd}</small>`
        + (wx ? `<i class="ph ph-${ICON[wx.kind] || 'cloud'}" aria-hidden="true"></i><span class="t"><em>${wx.tmax}°</em><s>${wx.tmin}°</s></span>` : '')
        + `<b>${WORDS[lv]}</b></div>`;
    }).join('');
  } catch { days.innerHTML = `<p class="fail">${L.fail}</p>`; }
}
box.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) draw(b.dataset.act); });
draw(box.querySelector('[data-act][aria-pressed="true"]')?.dataset.act || p.acts[0]);
pageHit('spv', [`sp:${p.id}`]);
placeTime(p.id);   // 장소 소개 페이지에서 머문 시간
go.addEventListener('click', () => hit([`go:${p.id}`]));

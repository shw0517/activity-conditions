// 6차(12-16) 첫 방문 무게 줄이기 + 운영 정보.
// 1) hint: 그 자리 한 줄 안내. 한 번 보이면 다시 안 뜨고(이 기기), 닫기로 바로 지운다. 자동으로 뜨던 단계별 안내(tour.js)를 대신한다.
// 2) openHelp: 설정·운영 정보의 '사용법 다시 보기'. 단계별 안내 글을 화면별로 모아 보여 주고, 원하면 화면마다 다시 짚어 준다.
// 3) renderAbout: 운영 정보(#/about). 운영 주체·문의 메일 칸은 data/operator.json 값이 있을 때만 보인다(값은 지어내지 않는다).
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const seen = k => { try { return localStorage.getItem('ac:hint:' + k) === '1'; } catch { return true; } };
const mark = k => { try { localStorage.setItem('ac:hint:' + k, '1'); } catch { /* 저장 못 하면 다음에 또 보일 뿐 */ } };

// 한 줄 안내 글(합니다체). 단계별 안내의 핵심만 그 자리에.
export const HINTS = {
  map: '지구본의 점을 누르면 날씨, 시기, 볼거리, 주의할 점이 나옵니다.',
  layers: '점을 누르면 판정이 나옵니다. 숫자 원은 가까운 포인트 묶음입니다.',
  dates: '날짜를 누르면 그날 판정으로 바뀝니다. 7일은 시간별 예보, 8~16일은 바뀔 수 있는 경향, 그 뒤는 지난 5년 기록입니다.',
};

export function hint(k, host, { icon, cls = '', before = null } = {}) {
  if (!host || seen(k) || document.querySelector(`.s6-hint[data-k="${k}"]`)) return null;
  mark(k);
  const el = document.createElement('p');
  el.className = `s6-hint ${cls}`.trim(); el.dataset.k = k; el.setAttribute('role', 'note');
  el.innerHTML = `${icon('info')}<span>${esc(HINTS[k])}</span><button type="button" class="s6-hint-x" aria-label="안내 닫기" title="안내 닫기">${icon('x')}</button>`;
  el.querySelector('button').onclick = e => { e.stopPropagation(); el.remove(); };
  if (before && before.parentNode === host) host.insertBefore(el, before); else host.append(el);
  return el;
}

// ---------- 사용법 다시 보기 ----------
// groups: [[화면 이름, [{title, text}]]]. onReplay: 화면마다 짚어 보기를 켠다(지도부터)
export function openHelp({ icon, groups, onReplay }) {
  document.querySelector('.s6-sheet')?.remove();
  const back = document.activeElement;
  const w = document.createElement('div');
  w.className = 's6-sheet'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 's6ht');
  w.innerHTML = `<div class="s6-sh-card">
    <div class="s6-sh-h"><h2 id="s6ht">사용법</h2><button type="button" class="icon-btn" data-x aria-label="닫기" title="닫기">${icon('x')}</button></div>
    <div class="s6-sh-body">${groups.filter(([, st]) => st.length).map(([name, st]) => `<section><h3>${esc(name)}</h3><ol>${st.map(s => `<li><b>${esc(s.title)}</b><p>${esc(s.text)}</p></li>`).join('')}</ol></section>`).join('')}</div>
    <div class="s6-sh-f"><button type="button" class="btn-ink" data-replay>${icon('hand-pointing')}<span>화면마다 짚어 보기</span></button><p>지금 창에서 지도부터 화면마다 한 번씩 단추를 짚어 안내합니다.</p></div>
  </div>`;
  document.body.appendChild(w);
  requestAnimationFrame(() => w.classList.add('in'));
  const close = () => { removeEventListener('keydown', key, true); w.classList.remove('in'); setTimeout(() => w.remove(), 250); back?.focus?.({ preventScroll: true }); };
  const key = e => { if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); } };
  addEventListener('keydown', key, true);
  w.addEventListener('click', e => { if (e.target === w || e.target.closest('[data-x]')) close(); });
  w.querySelector('[data-replay]').onclick = () => { close(); onReplay?.(); };
  setTimeout(() => w.querySelector('[data-x]')?.focus({ preventScroll: true }), 60);
  return close;
}

// ---------- 운영 정보 ----------
let opP = null;
export const operator = () => (opP ||= fetch('data/operator.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : {})).catch(() => ({})));
// 자료 출처(바닥 글 '출처 더 보기'와 같은 목록). 이름·라이선스는 번역하지 않는 영어 그대로(app.js wxCredit 과 같은 원칙)
export const CREDITS_REST = [
  { text: 'Marine: Copernicus Marine Service (E.U. Copernicus Marine Service Information)', url: 'https://marine.copernicus.eu/' },
  { text: 'Past records: Copernicus Climate Change Service (ERA5)', url: 'https://cds.climate.copernicus.eu/' },
  { text: 'Astronomy: astronomy-engine' },
  { text: 'Map: OpenFreeMap · OpenMapTiles · © OpenStreetMap contributors' },
  { text: "Satellite: We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS)" },
  { text: 'Cloud satellite: JMA Himawari (processed) · NOAA GOES' },
  { text: 'Tropical cyclones: GDACS (EC JRC)' },
  { text: 'Terrain: Mapzen Terrain Tiles' },
];
const val = v => (typeof v === 'string' ? v.trim() : '');

export async function renderAbout(box, { icon, credits = [], onHelp = null }) {
  const op = await operator();
  if (!box.isConnected) return;
  const row = (k, v, html = false) => (val(v) ? `<div class="ab-row"><span>${esc(k)}</span><b data-noi18n>${html ? v : esc(v)}</b></div>` : '');
  const mail = val(op.email);
  box.innerHTML = `
    <section class="panel ab-sec ab-lead"><p>GONOGO는 야외 활동 장소의 날씨·바다 조건을 판정해 보여 주는 서비스입니다.</p></section>
    <section class="panel ab-sec"><h2>${icon('buildings')}운영 주체</h2>
      <div class="ab-row"><span>서비스 이름</span><b data-noi18n>GONOGO</b></div>
      <div class="ab-row"><span>운영</span><b>${esc(val(op['status_' + (window.__lang || 'ko')]) || val(op.status) || '개인 운영 · 사업자 등록 준비 중')}</b></div>
      ${row('상호', op.bizName)}${row('사업자 등록 번호', op.bizNo)}${row('대표자', op.owner)}${row('주소', op.address)}
    </section>
    <section class="panel ab-sec"><h2>${icon('chats-circle')}문의</h2>
      <p class="ab-p">오류·불편한 점·틀린 정보는 오류·피드백 게시판에 남겨 주십시오. 확인한 뒤 답합니다.</p>
      <a class="ab-link" href="#/together/feedback">${icon('bug-beetle')}<span>같이 만들기 › 오류·피드백</span>${icon('caret-right')}</a>
      ${mail ? row('메일', `<a href="mailto:${esc(mail)}">${esc(mail)}</a>`, true) : ''}
    </section>
    <section class="panel ab-sec"><h2>${icon('scroll')}이용 규칙 · 개인정보</h2>
      <a class="ab-link" href="#/together/rules">${icon('shield-check')}<span>이용 규칙 · 개인정보 처리방침</span>${icon('caret-right')}</a>
      <a class="ab-link" href="#/settings/delete">${icon('trash')}<span>계정 삭제</span>${icon('caret-right')}</a>
      <p class="ab-sub">로그인한 계정은 설정 맨 아래 '계정 삭제'에서 바로 지울 수 있습니다. 계정·설정·알림은 바로 지워집니다.</p>
    </section>
    <section class="panel ab-sec"><h2>${icon('warning-circle')}면책</h2>
      <p class="ab-p">정보 제공용 추정치입니다. 안전 판단의 단독 근거로 사용하지 마십시오.</p>
      <p class="ab-p">판정은 공개 예보·관측 자료를 계산한 값이며 현장 상황과 다를 수 있습니다. 규정·통제 정보는 출발 전 현지 기관에 확인하십시오.</p>
    </section>
    <section class="panel ab-sec"><h2>${icon('database')}자료 출처</h2>
      <ul class="ab-src">${credits.map(c => `<li>${c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.text)}</a>` : esc(c.text)}</li>`).join('')}</ul>
      <p class="ab-sub">장소별 근거 자료는 장소 화면 맨 아래 '출처'에 있습니다.</p>
    </section>
    ${onHelp ? `<section class="panel ab-sec"><h2>${icon('question')}사용법</h2><button type="button" class="ab-link" data-help>${icon('book-open')}<span>사용법 다시 보기</span>${icon('caret-right')}</button></section>` : ''}`;
  box.querySelector('[data-help]')?.addEventListener('click', () => onHelp());
}

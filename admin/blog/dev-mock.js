/* 로컬 확인용 가짜 API — /api/admin/blog/* 를 계약(reports/GONOGO 블로그/블로그 API 계약 (2026-12-16).md)대로 흉내 낸다.
   editor.js 가 localhost·127.0.0.1 에서만 불러온다(?mock=0 이면 안 부름). 올린 사이트에서는 실리지 않는다.
   자료는 이 브라우저 localStorage(blogmock:db)에 남고, 올린 사진은 이 탭 메모리에만 있다(새로고침하면 시험 사진은 사라짐).
   미리보기 HTML 은 서버의 진짜 글 그리기 함수가 아니라 시안 a4 글 화면을 흉내 낸 간이판이다. */
const KEY = 'blogmock:db';
const IMG = new Map();
const SEED_IMG = { a1: '/img/places/tekapo-1.jpg', a2: '/img/places/tekapo-2.jpg', a3: '/img/places/tekapo-3.jpg', b1: '/img/places/anbandegi-1.jpg' };
const hex = n => Array.from(crypto.getRandomValues(new Uint8Array(n / 2)), b => b.toString(16).padStart(2, '0')).join('');
const skey = s => (s + '0'.repeat(32)).slice(0, 32);
for (const [k, v] of Object.entries(SEED_IMG)) IMG.set(skey(k), v);
const IN_BUNDLE = /\/editor\/(index\.html)?$/.test(location.pathname);
window.BLOG_MOCK = {
  img: k => IMG.get(k),
  spotsUrl: '/data/spots.json', climateUrl: '/data/climate.json',
  links: IN_BUNDLE ? { site: '../index.html', blog: '../pages/blog.html' } : { site: '/', blog: '/blog/' },
  reset() { localStorage.removeItem(KEY); location.reload(); },
  bump(id) { const db = load(); const p = db.posts.find(x => x.id === id); if (p) { p.updated = Date.now(); p.by = 'draft'; p.doc.ko.title += ' (Claude 수정)'; save(db); } return 'ok'; },
};

const r = t => [{ text: t }];
const now = Date.now(), H = 3600e3, D = 864e5;
function seed() {
  const tek = {
    slug: 'tekapo-milky-way-months', type: 'GO', act: 'astrophoto', places: ['tekapo'],
    cover: { key: skey('a2'), credit: 'GONOGO 장소 사진', focus: '50% 60%', alt: { ko: '테카포호 밤하늘', en: 'Night sky over Lake Tekapo' } }, stats: null,
    ko: {
      title: '테카포 은하수, 몇 월에 가야 할까 · 지난 5년 기록', summary: '2월이 가장 맑았습니다(갈 만한 날 34%). 7월은 13%로 가장 어려웠습니다.',
      lead: '테카포(Lake Tekapo)는 2월이 가장 맑았습니다. 지난 5년 2월 밤 가운데 34%가 별 사진을 찍을 만했고, 7월은 13%였습니다.',
      facts: [], place_label: '뉴질랜드 테카포호', note_line: null,
      blocks: [
        { type: 'paragraph', runs: [{ text: '결론부터: ' }, { text: '2월', bold: true, color: 'ok' }, { text: '이 가장 좋고, ' }, { text: '7월', bold: true, color: 'bad' }, { text: '이 가장 어렵습니다.' }] },
        { type: 'heading', level: 2, text: '달마다 갈 만한 날' },
        { type: 'graph', place: 'tekapo', act: 'astrophoto' },
        { type: 'image', size: 'body', images: [{ key: skey('a1'), alt: '테카포호와 선한 목자의 교회', credit: 'GONOGO 장소 사진', w: 1600, h: 1067 }] },
        { type: 'heading', level: 2, text: '이번 주 판정' },
        { type: 'widget', place: 'tekapo', act: 'astrophoto' },
        { type: 'list', style: 'bullet', items: [r('구름 15% 아래'), r('달 고도와 밝기'), r('비·강풍 없음')] },
        { type: 'heading', level: 2, text: '가기 전 확인' },
        { type: 'checklist', place: 'tekapo', extra: [] },
        { type: 'note', runs: r('삼각대 무게추는 꼭 챙기십시오. 호숫가 바람이 셉니다.') },
      ],
      sources: [{ name: '아오라키 맥켄지 밤하늘 보호구역 공식 안내', url: 'https://darkskyreserve.org.nz/the-reserve' }],
    },
    en: null,
  };
  const mun = {
    slug: 'munseom-freediving-season', type: 'when', act: 'diving', places: ['munseom'], cover: null, stats: null,
    ko: {
      title: '제주 문섬 프리다이빙, 몇 월이 좋을까', summary: '', lead: '문섬은 9~10월 물이 가장 따뜻하고 시야가 좋았습니다.', facts: [], place_label: '', note_line: null,
      blocks: [
        { type: 'paragraph', runs: r('Claude가 만든 초안입니다. 사진 위치와 글을 고쳐 발행하십시오.') },
        { type: 'image', size: 'pair', images: [{ key: skey('b1'), alt: '안반데기 능선', credit: '', w: 1600, h: 1067 }, { key: skey('a3'), alt: '', credit: '', w: 1600, h: 1067 }] },
        { type: 'table', caption: '달마다 갈 만한 날(%)', header: ['달', '갈 만한 날'], rows: [['8월', '72'], ['9월', '84'], ['10월', '81']], style: 'band' },
        { type: 'note', runs: [] },
      ],
      sources: [],
    },
    en: null,
  };
  const lau = {
    slug: 'lauterbrunnen-skydive-august', type: 'GO', act: 'skydive', places: [], cover: null, stats: null,
    ko: { title: '라우터브루넨 스카이다이빙, 8월이 가장 좋았습니다', summary: '8월 갈 만한 날 43%.', lead: '8월이 가장 좋았습니다.', facts: [], place_label: '', note_line: null, blocks: [{ type: 'note', runs: r('구름 아래 점프는 기다림의 연속입니다.') }], sources: [] },
    en: { title: 'Lauterbrunnen skydiving: August was best', summary: '43% good days in August.', lead: 'August was the best month.', facts: [], place_label: '', note_line: null, blocks: [{ type: 'note', runs: r('Expect to wait for the clouds.') }], sources: [] },
  };
  const mk = (id, doc, by, updated, ko, en) => ({ id, doc, by, updated, created: updated, live: { ko: ko ? JSON.parse(JSON.stringify(doc.ko)) : null, en: en && doc.en ? JSON.parse(JSON.stringify(doc.en)) : null }, pub: { ko: ko || null, en: en || null }, first: { ko: ko ? Math.min(ko, now) : null, en: en ? Math.min(en, now) : null }, revs: [{ rev: 1, created: updated, by, note: '처음', doc: JSON.parse(JSON.stringify(doc)) }] });
  return { posts: [mk('p1', tek, 'admin', now - 2 * D, now - 2 * D, null), mk('p2', mun, 'draft', now - 3 * H, null, null), mk('p3', lau, 'admin', now - 5 * H, now + 2 * D, now + 2 * D)] };
}
function load() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d?.posts) return d; } catch { /* 처음 */ } const d = seed(); save(d); return d; }
function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* 꽉 참 */ } }

const state = (p, l) => { if (!p.doc[l] && !p.live[l]) return null; const pub = p.pub[l]; return pub == null ? (p.first[l] ? 'unpublished' : 'draft') : pub > Date.now() ? 'scheduled' : 'published'; };
const meta = (p, l) => { const st = state(p, l); return st ? { state: st, pub: p.pub[l], first: p.first[l], changed: !!p.live[l] && JSON.stringify(p.live[l]) !== JSON.stringify(p.doc[l]) } : null; };
const J = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });
const E = (status, error, code, extra = {}) => J({ error, code, ...extra }, status);
const wait = ms => new Promise(res => setTimeout(res, ms));
let SPOTS = null;
const spots = () => SPOTS || (SPOTS = window.__realFetch('/data/spots.json').then(x => x.json()).catch(() => []));
let CLIM = null;
const climate = () => CLIM || (CLIM = window.__realFetch('/data/climate.json').then(x => x.json()).catch(() => ({})));
const txt = rs => (rs || []).map(x => x.text).join('').trim();

async function check(doc, lang) {
  const problems = [], warnings = [], P = doc[lang];
  const add = (field, msg, block) => problems.push({ lang, field, msg, ...(block != null ? { block } : {}) });
  if (!/^[a-z0-9](?:[a-z0-9-]{1,78})[a-z0-9]$/.test(doc.slug || '')) add('slug', '주소(slug)는 소문자·숫자·하이픈 3~80자입니다.');
  if (!P) { add('lang', '판이 없습니다.'); return { problems, warnings }; }
  if (!P.title?.trim()) add('title', '제목이 비었습니다.');
  if (doc.cover) { if (!doc.cover.credit) add('cover.credit', '대표 사진 출처가 비었습니다.'); if (!doc.cover.alt?.[lang]) add('cover.alt', '대표 사진 설명이 비었습니다.'); }
  const S = new Set((await spots()).map(s => s.id));
  let notes = 0, figs = 0;
  (P.blocks || []).forEach((b, i) => {
    if (b.type === 'note' && txt(b.runs)) notes++;
    if (['graph', 'widget', 'checklist', 'table'].includes(b.type)) figs++;
    if (b.type === 'image') {
      const ims = (b.images || []).filter(m => m.key);
      if (b.size === 'pair' ? ims.length !== 2 : ims.length < 1) add('images', b.size === 'pair' ? '두 장 나란히는 사진 2장이 필요합니다.' : '사진이 없습니다.', i);
      (b.images || []).forEach(m => { if (!m.alt) add('alt', '사진 설명이 비었습니다.', i); if (!m.credit) add('credit', '사진 출처가 비었습니다.', i); });
    }
    if (['graph', 'widget', 'checklist'].includes(b.type) && S.size && !S.has(b.place)) add('place', `장소 id '${b.place}'를 찾을 수 없습니다.`, i);
  });
  if (!notes) add('note', '한마디 블록이 비었습니다. 한마디가 없으면 발행할 수 없습니다.');
  if (!figs) warnings.push({ lang, msg: '우리 그림(그래프·판정 카드·가기 전 확인·표)이 없습니다.' });
  if (!(P.sources || []).length) warnings.push({ lang, msg: '출처가 없습니다.' });
  return { problems, warnings };
}

/* ---------- 간이 글 화면(시안 a4 글 모양 흉내) ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const img = k => IMG.get(k) || `/blog/img/${k}.jpg`;
function runsHTML(rs) {
  return (rs || []).map(x => {
    let t = esc(x.text).replace(/\n/g, '<br>');
    if (x.underline) t = `<u>${t}</u>`; if (x.italic) t = `<i>${t}</i>`; if (x.bold) t = `<b>${t}</b>`;
    if (x.color) t = `<span class="v-${x.color}">${t}</span>`;
    if (x.link) t = `<a href="${esc(x.link)}">${t}</a>`;
    return t;
  }).join('');
}
const cellTxt = x => (Array.isArray(x) ? x.map(r => r.text).join('') : String(x ?? ''));
const rich = (r, t) => (Array.isArray(r) && r.length ? runsHTML(r) : esc(t ?? ''));
const MO = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
const band = v => (v >= 70 ? 'ok' : v >= 45 ? 'fair' : 'bad');
async function render(doc, lang) {
  const P = doc[lang] || doc.ko, en = lang === 'en', S = new Map((await spots()).map(s => [s.id, s])), C = await climate();
  const pname = id => S.get(id)?.name || id;
  const TT = { GO: 'GO', NOGO: 'NO-GO', when: en ? 'When to go' : '언제 갈까', safety: en ? 'Safety' : '안전·규정' };
  const facts = P.facts_off || P.lead_off ? [] : P.facts?.length ? P.facts : (() => {
    const b = C[doc.places[0]]?.a?.[doc.act]; if (!b) return [];
    const m = MO.map((_, i) => Math.round((b[i * 2] + b[i * 2 + 1]) / 2)), mx = Math.max(...m), mn = Math.min(...m);
    return [{ label: en ? 'Best' : '가장 좋은 달', value: mx + '%', sub: (m.indexOf(mx) + 1) + (en ? '' : '월') }, { label: en ? 'Hardest' : '가장 어려운 달', value: mn + '%', sub: (m.indexOf(mn) + 1) + (en ? '' : '월') }, { label: en ? 'Average' : '1년 평균', value: Math.round(m.reduce((a, c) => a + c, 0) / 12) + '%', sub: en ? 'all year' : '12개월' }];
  })();
  let h2n = 0; const toc = [];
  const blk = b => {
    switch (b.type) {
      case 'paragraph': return `<p>${runsHTML(b.runs)}</p>`;
      case 'heading': { const id = b.id || 's-' + (++h2n); if (b.level === 2) toc.push([id, b.text]); return b.level === 2 ? `<h2 id="${id}">${esc(b.text)}</h2>` : `<h3>${esc(b.text)}</h3>`; }
      case 'quote': return `<blockquote>${runsHTML(b.runs)}${b.cite ? `<cite>${esc(b.cite)}</cite>` : ''}</blockquote>`;
      case 'list': { const t = b.style === 'number' ? 'ol' : 'ul'; return `<${t}>${(b.items || []).map(i => `<li>${runsHTML(i)}</li>`).join('')}</${t}>`; }
      case 'divider': return '<hr>';
      case 'table': return `<div class="tbl"><table class="dt"><caption>${esc(b.caption)}</caption><thead><tr>${(b.header || []).map(x => `<th>${rich(x, cellTxt(x))}</th>`).join('')}</tr></thead><tbody>${(b.rows || []).map(row => `<tr>${row.map((x, i) => { const n = parseFloat(cellTxt(x)); return `<td class="${b.style === 'band' && i && !isNaN(n) ? 'v-' + band(n) : ''}">${b.style === 'bars' && i && !isNaN(n) ? `<span class="hb"><i style="width:${n}%"></i></span>` : ''}${rich(x, cellTxt(x))}</td>`; }).join('')}</tr>`).join('')}</tbody></table>${b.note ? `<p class="cnote">${esc(b.note)}</p>` : ''}</div>`;
      case 'image': return `<figure class="pic ${b.size}"><div class="ims">${(b.images || []).filter(m => m.key).map(m => `<div><img src="${esc(img(m.key))}" alt="${esc(m.alt)}" style="object-position:${esc(m.focus || '50% 50%')}"><figcaption>${esc(m.alt)} · ${en ? 'Photo: ' : '사진 '}${esc(m.credit)}</figcaption></div>`).join('')}</div>${b.caption ? `<figcaption>${esc(b.caption)}</figcaption>` : ''}</figure>`;
      case 'graph': {
        const bins = C[b.place]?.a?.[b.act]; if (!bins) return `<div class="fig">${en ? 'No records' : '기록 없음'}</div>`;
        const v = b.half ? bins : MO.map((_, i) => Math.round((bins[i * 2] + bins[i * 2 + 1]) / 2)), mx = Math.max(...v), mn = Math.min(...v);
        return `<div class="fig"><div class="st"><b>${esc(b.title || (en ? 'Good days by month' : `${pname(b.place)} · 달마다 갈 만한 날`))}</b></div><div class="months" style="--n:${v.length}">${v.map(x => `<i class="b-${band(x)}${x === mx ? ' best' : x === mn ? ' worst' : ''}" style="height:${Math.max(3, x / Math.max(40, Math.ceil(mx / 10) * 10) * 100)}%"></i>`).join('')}</div><div class="mlab" style="--n:12">${MO.map(m => `<span>${m}</span>`).join('')}</div>${b.half ? '' : `<div class="mlab pc" style="--n:12">${v.map(x => `<span>${x}</span>`).join('')}</div>`}<p class="cnote">${en ? 'Share of good days, 2021–2025 records (not a forecast). Source: Copernicus ERA5, calculated by GONOGO.' : '지난 5년(2021~2025) 날씨 기록으로 계산한 갈 만한 날 비율(예보 아님). 자료: Copernicus ERA5, GONOGO 계산.'}</p></div>`;
      }
      case 'widget': return `<section class="pan vcard"><div class="vh"><b>${en ? 'This week’s verdict' : '이번 주 판정'}</b><span class="mk">${en ? 'live' : '실시간'}</span></div><p class="vp">${esc(pname(b.place))}</p><ol class="vdays">${['오늘', '목', '금', '토', '일'].map((d, i) => `<li${i ? '' : ' class="now"'}><small>${d}</small><b class="v-${['fair', 'ok', 'ok', 'warn', 'bad'][i]}">${['가능', '적합', '적합', '주의', '부적합'][i]}</b></li>`).join('')}</ol><a class="ink" href="/p/${esc(b.place)}/">${en ? 'Open the live verdict' : '장소 판정 화면 보기'}</a><p class="cnote">${en ? 'Mock values in the local preview.' : '로컬 가짜 미리보기 값입니다. 실제 글에서는 열 때마다 새로 계산합니다.'}</p></section>`;
      case 'checklist': return `<ul class="pan before">${[['긴급 번호', '111'], ['가까운 응급실', '42km'], ['큰 병원', '76km'], ['공항', '68km']].map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join('')}${(b.extra || []).map(x => `<li><span>${esc(x.label)}<small>${esc(x.desc)}</small></span><b>${esc(x.value)}</b></li>`).join('')}</ul><p class="cnote">${esc(pname(b.place))} · ${en ? 'filled by the server from place data' : '서버가 장소 자료로 채웁니다(가짜 값)'}</p>`;
      case 'places': return `<ul class="rel">${((b.ids || []).length ? b.ids : doc.places).map(id => `<li class="pan"><a href="/p/${esc(id)}/"><b>${esc(pname(id))}</b><small>${esc(S.get(id)?.area || '')}</small></a></li>`).join('')}</ul>`;
      case 'note': return txt(b.runs) ? `<aside class="note"><b>${en ? 'From the operator' : '운영자 한마디'}</b><p>${runsHTML(b.runs)}</p></aside>` : '';
      default: return '';
    }
  };
  const body = (P.blocks || []).map(blk).join('');
  const cov = doc.cover ? `<figure class="pic body g-mid"><div class="ims"><div><img src="${esc(img(doc.cover.key))}" alt="${esc(doc.cover.alt?.[lang])}" style="object-position:${esc(doc.cover.focus || '50% 50%')}"><figcaption>${esc(doc.cover.alt?.[lang])} · ${en ? 'Photo: ' : '사진 '}${esc(doc.cover.credit)}</figcaption></div></div></figure>` : '';
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(P.title)}</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<style>
:root{--bg:#f1f3f4;--bar:#fff;--card:#fff;--cell:#e8eaed;--line:#e3e3e3;--line2:#c4c4c4;--fg:#1f1f1f;--fg2:#474747;--fg3:#6b6b6b;--ink:#1b1d1f;--on-ink:#fff;--ok:#1f7a50;--fair:#8a6400;--warn:#c2501a;--bad:#c0262d;--ban-bg:#f6dada;--lim-bg:#f8e2d6;--read:17px}
:root[data-theme="dark"]{--bg:#131313;--bar:#131313;--card:#1f1f1f;--cell:#2a2a2a;--line:#2e2e2e;--line2:#4a4a4a;--fg:#e8e8e8;--fg2:#b0b0b0;--fg3:#949494;--ink:#e8e8e8;--on-ink:#131313;--ok:#52cf96;--fair:#dcc35a;--warn:#f0964b;--bad:#f26a6a;--ban-bg:#371a16;--lim-bg:#352110}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.55 "Pretendard Variable",Pretendard,system-ui,sans-serif;font-variant-numeric:tabular-nums}
a{color:var(--fg)}.top{height:56px;display:flex;align-items:center;gap:10px;padding:0 20px;background:var(--bar);border-bottom:1px solid var(--line);font-weight:900;font-size:17px}.top small{font-weight:400;font-size:13px;color:var(--fg3)}
.wrap{display:grid;grid-template-columns:minmax(0,680px) 300px;justify-content:center;gap:48px;padding:28px 24px 64px}.rail{position:sticky;top:20px;align-self:start;display:grid;gap:12px}
.pan{background:var(--card);border:1px solid var(--line2);border-radius:12px}:root:not([data-theme="dark"]) .pan{border-color:var(--line)}
.chip{display:inline-flex;padding:2px 8px;border-radius:6px;background:var(--cell);font-size:12px;font-weight:700}.chip.ban{background:var(--ban-bg);color:var(--bad)}.chip.limit{background:var(--lim-bg);color:var(--warn)}
h1{font-size:26px;line-height:1.32;margin:12px 0 8px}.meta{font-size:13px;color:var(--fg3);margin-bottom:20px}
.ans{padding:16px 18px;margin-bottom:16px}.ans .l{font-size:13px;font-weight:700;color:var(--fg3)}.ans p{font-size:var(--read);line-height:1.75;margin:6px 0 14px}
.ans ul{list-style:none;margin:0;padding:12px 0 0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid var(--line)}.ans li{display:grid}.ans li+li{padding-left:14px;border-left:1px solid var(--line)}.ans small{font-size:12px;color:var(--fg3)}.ans b{font-size:17px}.ans span{font-size:13px;color:var(--fg2)}
.nl{font-size:13px;color:var(--fg3);padding:10px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line);margin:0 0 8px}
.art{font-size:var(--read);line-height:1.8}.art p{margin:0 0 18px}.art h2{font-size:var(--read);margin:40px 0 14px;padding-top:20px;border-top:1px solid var(--line2)}.art h3{font-size:15px;margin:24px 0 8px}
blockquote{margin:0 0 18px;padding-left:14px;border-left:3px solid var(--line2);color:var(--fg2)}cite{display:block;font-size:13px;font-style:normal;color:var(--fg3)}hr{border:0;border-top:1px solid var(--line2);margin:28px 0}
.v-ok{color:var(--ok)}.v-fair{color:var(--fair)}.v-warn{color:var(--warn)}.v-bad{color:var(--bad)}.v-gray{color:var(--fg3)}td.v-ok,td.v-fair,td.v-bad{font-weight:700}
figure{margin:24px 0}.ims{display:grid;gap:8px}.pair .ims{grid-template-columns:1fr 1fr}figure img{width:100%;display:block;border-radius:12px;background:var(--cell);max-height:560px;object-fit:cover}.g-mid img{height:400px}
figcaption{font-size:12px;color:var(--fg3);margin-top:8px;line-height:1.5}.wide{margin-left:-80px;margin-right:-80px}.wide img{border-radius:0}
.fig{margin:20px 0 24px;padding:16px;background:var(--card);border:1px solid var(--line2);border-radius:12px}.fig .st{font-size:15px}.months{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:4px;align-items:end;height:88px;margin-top:14px}.months i{display:block;border-radius:3px 3px 0 0;opacity:.85}.months .b-ok{background:var(--ok)}.months .b-fair{background:var(--fair)}.months .b-bad{background:var(--bad)}.months .best{opacity:1;outline:2px solid var(--ink);outline-offset:1px}.months .worst{outline:1px dashed var(--fg2);outline-offset:1px}
.mlab{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:4px;text-align:center;font-size:12px;color:var(--fg3);margin-top:6px}.mlab.pc{color:var(--fg);font-weight:600;margin-top:2px}.cnote{font-size:12px;color:var(--fg3);line-height:1.6;margin:10px 0 0}
.vcard{padding:16px;margin:16px 0 24px;font-size:15px}.vh{display:flex;justify-content:space-between}.mk{font-size:12px;color:var(--fg3)}.vp{margin:2px 0 12px;font-size:13px;color:var(--fg3)}.vdays{list-style:none;margin:0 0 12px;padding:0;display:grid;grid-template-columns:repeat(5,1fr);border:1px solid var(--line2);border-radius:8px;overflow:hidden}.vdays li{display:grid;justify-items:center;padding:10px 2px}.vdays li+li{border-left:1px solid var(--line)}.vdays .now{background:var(--cell);box-shadow:inset 0 2px 0 var(--ink)}.vdays small{font-size:12px;color:var(--fg3)}.vdays b{font-size:13px}
.ink{display:flex;justify-content:center;align-items:center;height:40px;border-radius:8px;background:var(--ink);color:var(--on-ink);font-weight:700;text-decoration:none}
.before{list-style:none;margin:16px 0 0;padding:0}.before li{display:flex;justify-content:space-between;gap:12px;padding:12px 14px;font-size:15px}.before li+li{border-top:1px solid var(--line)}.before small{display:block;font-size:13px;color:var(--fg3)}
.rel{list-style:none;padding:0;display:grid;gap:8px}.rel a{display:grid;padding:12px 14px;text-decoration:none}.rel small{font-size:13px;color:var(--fg3)}
.note{padding:16px;border:1px solid var(--line2);border-radius:12px;margin:8px 0 24px}.note b{font-size:13px;color:var(--fg3)}.note p{margin:4px 0 0}
.tbl{margin:16px 0 24px;overflow-x:auto}.dt{width:100%;border-collapse:collapse;font-size:13px}.dt caption{text-align:left;font-weight:700;padding-bottom:8px}.dt th{text-align:left;font-size:12px;color:var(--fg3);padding:8px 10px;border-bottom:1px solid var(--line2)}.dt td{padding:9px 10px;border-bottom:1px solid var(--line)}.hb{display:inline-block;width:56px;height:6px;border-radius:3px;background:var(--cell);margin-right:8px;overflow:hidden;vertical-align:middle}.hb i{display:block;height:100%;background:var(--fg3)}
.srcs{margin-top:32px;padding-top:20px;border-top:1px solid var(--line2)}.srcs h2{font-size:15px;margin:0 0 10px}.srcs ol{margin:0;padding-left:20px;font-size:13px;color:var(--fg2)}.srcs small{display:block;font-size:12px;color:var(--fg3);word-break:break-all}
.toc{padding:12px 0}.toc b{display:block;font-size:13px;padding:0 16px 6px}.toc a{display:block;font-size:13px;color:var(--fg2);text-decoration:none;padding:6px 16px}
@media (max-width:899px){:root{--read:16px}.wrap{display:block;padding:16px}.rail{display:none}h1{font-size:22px}.wide{margin:24px -16px}.g-mid{margin:0 -16px 16px}.g-mid img{height:auto;aspect-ratio:16/9;border-radius:0}.g-mid figcaption{padding:0 16px}}
</style></head><body><div class="top">GONOGO <small>${en ? 'Blog' : '블로그'} · ${en ? 'local mock preview' : '로컬 가짜 미리보기'}</small></div>
<div class="wrap"><article><span class="chip ${doc.type === 'NOGO' ? 'ban' : doc.type === 'safety' ? 'limit' : ''}">${TT[doc.type] || 'GO'}</span>
<h1>${esc(P.title) || (en ? '(no title)' : '(제목 없음)')}</h1><div class="meta">${esc(P.place_label || pname(doc.places[0] || ''))}</div>
${P.lead_off ? '' : `<section class="pan ans"><b class="l">${en ? 'Short answer' : '짧은 답'}</b><p>${rich(P.lead_runs, P.lead)}</p>${facts.length ? `<ul>${facts.map(f => `<li><small>${rich(f.label_runs, f.label)}</small><b>${rich(f.value_runs, f.value)}</b><span>${rich(f.sub_runs, f.sub)}</span></li>`).join('')}</ul>` : ''}</section>`}
${cov}<p class="nl">${esc(P.note_line || (en ? 'Not a trip report: compiled from official sources and five years of weather records.' : '직접 다녀온 곳이 아니라 공식 자료와 지난 5년 날씨 기록으로 정리했습니다.'))}</p>
<div class="art">${body}</div>
${(P.sources || []).length ? `<section class="srcs"><h2>${en ? 'Sources' : '출처'}</h2><ol>${P.sources.map(s => `<li>${esc(s.name)}<small>${esc(s.url)}</small></li>`).join('')}</ol></section>` : ''}
</article><aside class="rail">${toc.length ? `<nav class="pan toc"><b>${en ? 'In this post' : '이 글에서'}</b>${toc.map(([id, t]) => `<a href="#${id}">${esc(t)}</a>`).join('')}</nav>` : ''}</aside></div></body></html>`;
}

/* ---------- 끝점 ---------- */
async function handle(url, init) {
  const u = new URL(url, location.origin), path = u.pathname.replace(/^\/api\/admin\/blog\//, ''), m = (init?.method || 'GET').toUpperCase();
  const seg = path.split('/').map(decodeURIComponent);
  let body = {};
  if (init?.body && typeof init.body === 'string') try { body = JSON.parse(init.body); } catch { /* 없음 */ }
  await wait(120 + Math.random() * 180);
  const db = load(), find = id => db.posts.find(p => p.id === id);
  if (seg[0] === 'posts' && seg.length === 1 && m === 'GET') {
    return J({ posts: db.posts.slice().sort((a, b) => b.updated - a.updated).map(p => ({ id: p.id, slug: p.doc.slug, type: p.doc.type, act: p.doc.act, places: p.doc.places, title_ko: p.doc.ko?.title || '', title_en: p.doc.en?.title || '', ko: meta(p, 'ko'), en: meta(p, 'en'), updated: p.updated, by: p.by })) });
  }
  if (seg[0] === 'posts' && seg.length === 1 && m === 'POST') {
    if (db.posts.some(p => p.doc.slug === body.doc?.slug)) return E(409, '이미 있는 주소입니다.', 'slug_taken');
    const id = 'p' + hex(8), t = Date.now();
    db.posts.push({ id, doc: body.doc, by: 'admin', updated: t, created: t, live: { ko: null, en: null }, pub: { ko: null, en: null }, first: { ko: null, en: null }, revs: [{ rev: 1, created: t, by: 'admin', note: '새 글', doc: body.doc }] });
    save(db); return J({ id, updated: t });
  }
  if (seg[0] === 'posts' && seg[1]) {
    const p = find(seg[1]); if (!p) return E(404, '글이 없습니다.', 'not_found');
    const conflict = () => (body.base !== p.updated && !body.force ? E(409, '다른 곳에서 먼저 저장했습니다.', 'conflict', { current: { doc: p.doc, updated: p.updated, by: p.by } }) : null);
    if (seg.length === 2 && m === 'GET') return J({ post: { id: p.id, doc: p.doc, updated: p.updated, by: p.by, ko: meta(p, 'ko'), en: meta(p, 'en') } });
    if (seg.length === 2 && m === 'PUT') {
      const c = conflict(); if (c) return c;
      if (db.posts.some(x => x !== p && x.doc.slug === body.doc.slug)) return E(409, '이미 있는 주소입니다.', 'slug_taken');
      p.doc = body.doc; p.updated = Date.now(); p.by = 'admin';
      const rev = (p.revs[0]?.rev || 0) + 1; p.revs.unshift({ rev, created: p.updated, by: 'admin', note: body.note || '', doc: JSON.parse(JSON.stringify(body.doc)) }); p.revs = p.revs.slice(0, 200);
      save(db); return J({ ok: true, updated: p.updated, rev });
    }
    if (seg[2] === 'autosave' && m === 'POST') { const c = conflict(); if (c) return c; p.doc = body.doc; p.updated = Date.now(); p.by = 'admin'; save(db); return J({ ok: true, updated: p.updated }); }
    if (seg[2] === 'revisions' && seg.length === 3) return J({ revisions: p.revs.map(x => ({ rev: x.rev, created: x.created, by: x.by, note: x.note, size: JSON.stringify(x.doc).length })) });
    if (seg[2] === 'revisions' && seg.length === 4) { const x = p.revs.find(v => v.rev === +seg[3]); return x ? J({ rev: x.rev, created: x.created, by: x.by, doc: x.doc }) : E(404, '판이 없습니다.', 'not_found'); }
    if (seg[2] === 'revisions' && seg[4] === 'restore') {
      const c = conflict(); if (c) return c; const x = p.revs.find(v => v.rev === +seg[3]); if (!x) return E(404, '판이 없습니다.', 'not_found');
      p.doc = JSON.parse(JSON.stringify(x.doc)); p.updated = Date.now(); const rev = p.revs[0].rev + 1; p.revs.unshift({ rev, created: p.updated, by: 'admin', note: `${x.rev}번 판으로 되돌림`, doc: JSON.parse(JSON.stringify(x.doc)) });
      save(db); return J({ ok: true, updated: p.updated, rev });
    }
    if (seg[2] === 'publish') {
      const l = body.lang, r = await check(p.doc, l); if (r.problems.length) return E(422, '발행 검사에 걸렸습니다.', 'check_failed', { problems: r.problems });
      p.live[l] = JSON.parse(JSON.stringify(p.doc[l])); p.pub[l] = body.at || Date.now(); p.first[l] = p.first[l] || Date.now(); save(db); return J({ ok: true, pub: p.pub[l], warnings: r.warnings });
    }
    if (seg[2] === 'unpublish') { p.pub[body.lang] = null; save(db); return J({ ok: true }); }
    if (seg.length === 2 && m === 'DELETE') {
      if (['ko', 'en'].some(l => ['published', 'scheduled'].includes(state(p, l)))) return E(409, '발행 중인 판이 있습니다.', 'published');
      db.posts = db.posts.filter(x => x !== p); save(db); return J({ ok: true });
    }
  }
  if (seg[0] === 'check') { const p = find(seg[1]); return p ? J(await check(p.doc, body.lang)) : E(404, '글이 없습니다.', 'not_found'); }
  if (seg[0] === 'preview') { const p = find(seg[1]); if (!p) return E(404, '글이 없습니다.', 'not_found'); return new Response(await render(p.doc, u.searchParams.get('lang') || 'ko'), { headers: { 'content-type': 'text/html; charset=utf-8' } }); }
  if (seg[0] === 'places') {
    const q = (u.searchParams.get('q') || '').trim().toLowerCase();
    const list = (await spots()).filter(s => `${s.name} ${s.area || ''} ${s.id}`.toLowerCase().includes(q)).slice(0, 30).map(s => ({ id: s.id, name: s.name, en: '', region: [s.region, s.area].filter(Boolean).join(' '), acts: s.acts || [] }));
    return J({ places: list });
  }
  if (seg[0] === 'upload' && m === 'POST') {
    const pub = init.body.get('pub'); if (!(pub instanceof Blob) || pub.size > 3e6) return E(400, '사진 파일이 아니거나 너무 큽니다.', 'bad_image');
    const key = hex(32); IMG.set(key, URL.createObjectURL(pub));
    return J({ key, url: `/blog/img/${key}.jpg`, w: +init.body.get('w') || undefined, h: +init.body.get('h') || undefined });
  }
  return E(404, '없는 끝점입니다(가짜 API).', 'unknown');
}
window.__realFetch = window.fetch.bind(window);
window.fetch = (input, init) => {
  const url = typeof input === 'string' ? input : input.url;
  if (url.startsWith('/api/admin/blog/') || url.startsWith(location.origin + '/api/admin/blog/')) return handle(url, init);
  return window.__realFetch(input, init);
};
console.info('[blog editor] 가짜 API 켜짐(로컬 전용). 초기화: BLOG_MOCK.reset()');

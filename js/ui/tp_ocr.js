/* 예약 캡처 읽기(2026-12-23): 캡처·카메라 → 글자(tesseract)·탑승권 바코드(zxing) → 칸(ocr_parse) → 사용자가 확인 → 내 여행
   - 사진은 이 기기 안에서만 읽고 저장하지 않음. 읽는 부품은 처음 누를 때 받음(/vendor/ocr)
   - 예약번호·이름·좌석·금액은 여행 계획과 따로 이 기기에만(ac:bk). 보내기·계정 저장에 섞이지 않게 처음부터 나눔 */
import { parse, bcbp, AIRPORTS, AIRLINES } from './ocr_parse.js?v=20261225191831';
const V = '/vendor/ocr/', PK = ['no', 'who', 'seat', 'amt', 'cur'], S1 = v => String(v ?? '').slice(0, 60), KO = () => (window.__lang || 'ko') === 'ko';
export const KINDS = ['비행기', '숙소', '기차', '버스', '배', '식당', '예약'], ICON = { 비행기: 'airplane-tilt', 숙소: 'bed', 기차: 'train', 버스: 'bus', 배: 'boat', 식당: 'fork-knife', 예약: 'ticket' };

/* ---------- 이 기기에만 두는 것 ---------- */
const get = () => { try { return JSON.parse(localStorage.getItem('ac:bk')) || {}; } catch { return {}; } }, put = o => { try { localStorage.setItem('ac:bk', JSON.stringify(o)); } catch { /* */ } };
export const priv = id => get()[id] || {};
export const SEND = [['no', '예약번호'], ['who', '이름'], ['seat', '좌석'], ['amt', '금액']];   // 보낼 때 고를 수 있는 것
export const cleanP = p => { const o = {}; if (p && typeof p === 'object') for (const k of PK) if (p[k]) o[k] = S1(p[k]); return Object.keys(o).length ? o : null; };
export const prune = ids => { const o = get(), n = Object.keys(o).filter(k => !ids.has(k)); if (n.length) { n.forEach(k => delete o[k]); put(o); } };
export const split = r => { const f = {}, p = {}; for (const [k, v] of Object.entries(r.f)) if (v !== '' && v != null && k !== 'al') (PK.includes(k) ? p : f)[k] = v; const id = r.i || 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), o = get(); if (Object.keys(p).length) o[id] = p; else delete o[id]; put(o); return { c: r.c, i: id, f }; };
export const full = r => ({ c: r.c, i: r.i, f: { ...r.f, ...priv(r.i) } });

/* ---------- 보여 주는 글 ---------- */
export const port = c => (AIRPORTS[c] ? (KO() ? AIRPORTS[c] : c) : c || '');
export const head = r => { const f = r.f || {}; return r.c === '숙소' || r.c === '식당' || r.c === '예약' ? f.n || '' : [f.fn, f.from || f.to ? `${port(f.from) || '?'} → ${port(f.to) || '?'}` : ''].filter(Boolean).join(' ') || f.n || ''; };

/* ---------- 읽기 ---------- */
const js = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.append(s); });
let W = null, WL = '', Z = null;
async function worker(l) { if (W && WL === l) return W; if (W) await W.then(w => w.terminate()).catch(() => {}); WL = l; W = (async () => { const T = await import(V + 'tesseract.esm.min.js'), c = (T.default || T).createWorker; return c(l.split('+'), 1, { workerPath: V + 'worker.min.js', corePath: V + 'core-simd.wasm.js', langPath: location.origin + V.slice(0, -1), workerBlobURL: false, gzip: true, logger: m => worker.on?.(m) }); })(); W.catch(() => { W = null; }); return W; }
export const done = () => { if (W) { W.then(w => w.terminate()).catch(() => {}); W = null; } };
async function codes(cv) { try { if (!Z) { await js(V + 'zxing.js'); Z = window.ZXingWASM; Z.prepareZXingModule({ overrides: { locateFile: (p, d) => (p.endsWith('.wasm') ? V + 'zxing_reader.wasm' : d + p) } }); } const x = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height), R = await Z.readBarcodes(x, { formats: ['PDF417', 'Aztec', 'QRCode', 'DataMatrix'], tryHarder: true, maxNumberOfSymbols: 4 }); return R.filter(r => r.isValid).map(r => r.text); } catch { return []; } }
/* 회색으로, 어두운 화면은 뒤집어서. 작은 그림은 키우고 큰 사진은 줄임 */
async function canvas(file) {
  const m = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(Math.sqrt(4.2e6 / (m.width * m.height)), Math.max(1, 1100 / Math.min(m.width, m.height))), c = document.createElement('canvas'); c.width = Math.round(m.width * k); c.height = Math.round(m.height * k);
  const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(m, 0, 0, c.width, c.height); m.close?.(); const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const D = x.getImageData(0, 0, c.width, c.height), d = D.data; let s = 0; for (let i = 0; i < d.length; i += 4) { const g = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; d[i] = d[i + 1] = d[i + 2] = g; s += g; } if (s / (d.length / 4) < 112) for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 255 - d[i]; o.getContext('2d', { willReadFrequently: true }).putImageData(D, 0, 0); return [c, o];
}
/* 낱말 자리로 줄을 다시 세움: 이름표와 값이 따로 묶여 읽히는 것을 막고, 넓게 벌어진 곳은 칸으로 나눔 */
const words = data => (data.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines.flatMap(l => l.words.filter(w => w.text.trim()).map(w => ({ t: w.text.trim(), c: w.confidence, a: w.bbox.x0, b: w.bbox.x1, t0: w.bbox.y0, b0: w.bbox.y1, y: (w.bbox.y0 + w.bbox.y1) / 2, h: w.bbox.y1 - w.bbox.y0, lh: l.bbox.y1 - l.bbox.y0 })))));
/* 한글 모델은 ICN·OZ317·ABC4DE 같은 영문 코드에 약함: 영어 모델이 자신 있게 읽은 코드로 그 자리를 바꿈 */
function mergeEn(K, N) {
  const HG = /[가-힣ぁ-んァ-ヶ一-龥]/; for (const n of N) {
    const q = n.t.replace(/^[(\[]|[)\],.]+$/g, ''), dg = /\d/.test(q); if (n.c < 78 || !/^[A-Z0-9][A-Z0-9-]+$/.test(q) || !/[A-Z]/.test(q)) continue;
    const O = K.filter(k => Math.min(k.b, n.b) - Math.max(k.a, n.a) > .5 * Math.min(k.b - k.a, n.b - n.a) && Math.min(k.b0, n.b0) - Math.max(k.t0, n.t0) > .5 * Math.min(k.h, n.h)), R = O.filter(k => !(HG.test(k.t) && !/[A-Z0-9]/.test(k.t) && k.b - k.a < .5 * (n.b - n.a) && k.c > 40));
    if (R.some(k => k.b - k.a > (n.b - n.a) * 1.4 || (HG.test(k.t) && (dg ? k.c > 55 && /[가-힣]{2}/.test(k.t) : !AIRPORTS[q])) || (k.c > n.c && /^[A-Z0-9()-]+$/.test(k.t) && /[A-Z]/.test(k.t)))) continue; K = K.filter(k => !R.includes(k)); K.push(n);
  }
  return K;
}
export function lines(data, en) {
  let Q = words(data).filter(w => w.c > 18); if (en) Q = mergeEn(Q, words(en)); if (!Q.length) return data.text || '';
  Q.sort((p, q) => p.y - q.y); const L = [], cj = /[가-힣ぁ-んァ-ヶ一-龥]/; for (const w of Q) { const r = L.findLast(r => Math.abs(r.y - w.y) < Math.max(8, Math.min(r.h, w.lh) * .45)); if (r) { r.w.push(w); r.y = r.w.reduce((s, q) => s + q.y, 0) / r.w.length; } else L.push({ y: w.y, h: w.lh, w: [w] }); }
  return L.sort((a, b) => a.y - b.y).map(r => { r.w.sort((a, b) => a.a - b.a); return r.w.reduce((s, w, i) => { if (!i) return w.t; const v = r.w[i - 1], g = (w.a - v.b) / r.h; return s + (g > 1.1 ? '   ' : g < .15 && (cj.test(w.t[0]) || cj.test(v.t.at(-1))) ? '' : ' ') + w.t; }, ''); }).join('\n');
}
export async function read(file, { lang, base, on } = {}) {
  const [c, g] = await canvas(file); on?.('바코드를 찾고 있습니다', .05); const B = (await codes(c)).map(s => bcbp(s, base)).find(Boolean); on?.('글자를 읽을 준비를 하고 있습니다', .1);
  let text = '', conf = 0, two = null; try { worker.on = m => { if (m.status === 'recognizing text') on?.('글자를 읽고 있습니다', .3 + .6 * m.progress); }; const w = await worker(lang), r = await w.recognize(g, {}, { blocks: true, text: true }); conf = r.data.confidence; let en = null; if (lang !== 'eng') { worker.on = null; on?.('영문 코드를 한 번 더 읽고 있습니다', .92); await w.reinitialize('eng', 1); en = (await w.recognize(g, {}, { blocks: true, text: true })).data; await w.reinitialize(lang.split('+'), 1); } text = lines(r.data, en); if (en) two = [r.data.text, en.text].map(x => x.toUpperCase().replace(/[\s-]/g, '')); } catch (e) { if (!B) throw e; }
  const R = parse(text, { base, kind: B ? '비행기' : undefined }); if (B) { B.forEach((b, i) => { const q = R.find(r => r.f.fn === b.f.fn) || R[i]; for (const k of ['h', 'h2', 'd2', 'amt', 'cur']) if (q?.f[k] && !b.f[k]) b.f[k] = q.f[k]; }); return { R: B, conf: 100, text, bar: 1 }; }
  if (two) R.forEach(r => { r.q = ['no', 'fn', 'seat'].filter(k => r.f[k] && !two.every(x => x.includes(k === 'no' ? r.f[k].toUpperCase().replace(/[\s-]/g, '') : r.f[k].toUpperCase().replace(/\s/g, '').slice(-3)))); });   // 두 번 읽은 것이 서로 다르면 확인하라고 표시
  return { R: R.filter(r => Object.keys(r.f).length), conf, text };
}

/* ---------- 화면 ---------- */
const FORM = {
  비행기: [['fn', '편명'], ['no', '예약번호'], ['from', '출발 공항'], ['to', '도착 공항'], ['d', '출발 날짜', 'date'], ['h', '출발 시간', 'time'], ['d2', '도착 날짜', 'date'], ['h2', '도착 시간', 'time'], ['seat', '좌석'], ['who', '이름']],
  숙소: [['n', '숙소 이름', '', 1], ['a', '주소', '', 1], ['d', '체크인', 'date'], ['h', '시간', 'time'], ['d2', '체크아웃', 'date'], ['h2', '시간', 'time'], ['no', '예약번호'], ['who', '이름']],
  기차: [['fn', '열차'], ['no', '예약번호'], ['from', '출발'], ['to', '도착'], ['d', '출발 날짜', 'date'], ['h', '출발 시간', 'time'], ['h2', '도착 시간', 'time'], ['seat', '좌석']],
  식당: [['n', '이름', '', 1], ['a', '주소', '', 1], ['d', '날짜', 'date'], ['h', '시간', 'time'], ['ppl', '인원'], ['no', '예약번호']],
};
FORM.버스 = FORM.배 = FORM.기차.map(x => (x[0] === 'fn' ? ['fn', '노선'] : x)); FORM.예약 = FORM.식당;
const LANG = () => ({ ko: 'kor+eng', ja: 'jpn+eng', zh: 'chi_sim+eng' })[window.__lang || 'ko'] || 'eng', LN = [['kor+eng', '한국어, 영어'], ['eng', '영어'], ['jpn+eng', '일본어, 영어'], ['chi_sim+eng', '중국어, 영어']];
const showV = (k, v) => ((k === 'from' || k === 'to') && AIRPORTS[v] ? (KO() ? `${AIRPORTS[v]} ${v}` : v) : v || '');
const readV = (k, v) => { v = v.trim(); if (k === 'from' || k === 'to') { const m = v.toUpperCase().match(/(?<![A-Z])[A-Z]{3}(?![A-Z])/); if (m && AIRPORTS[m[0]]) return m[0]; } if (k === 'fn') return v.toUpperCase(); return v; };
function form(X, r, i, t) {
  const { E, I, TX } = X, f = r.f, F = FORM[r.c], out = f.d && t.from && (f.d < t.from || f.d > (t.to || t.from)), miss = F.some(x => !f[x[0]] && !['seat', 'who', 'd2', 'h2', 'ppl', 'a'].includes(x[0]));
  return `<section class="bkf" data-n="${i}">${r.src ? `<button type="button" class="scv sm2" data-big aria-label="사진 크게 보기"><img src="${r.src}" alt=""></button>` : ''}<div class="bkh">${I(ICON[r.c])}<select data-c aria-label="종류">${KINDS.map(k => `<option value="${k}"${k === r.c ? ' selected' : ''}>${k}</option>`).join('')}</select>${r.c === '비행기' && KO() && AIRLINES[f.fn?.slice(0, 2)] ? `<span data-noi18n>${E(AIRLINES[f.fn.slice(0, 2)])}</span>` : ''}${r.x ? `<button type="button" class="ib s" data-rm aria-label="빼기">${I('x')}</button>` : ''}</div>
  <div class="bkg">${F.map(([k, n, ty, w]) => `<label class="${w ? 'w' : ''}${f[k] ? '' : ' no'}"><span>${n}${r.q?.includes(k) ? ' <em>확인해 주세요</em>' : ''}</span><input data-k="${k}" type="${ty || 'text'}" value="${E(showV(k, f[k]))}" autocomplete="off"${ty ? '' : ` placeholder="${TX('비어 있음')}"`}></label>`).join('')}${f.amt ? `<label><span>금액</span><input data-k="amt" value="${E(f.amt)}" inputmode="decimal" autocomplete="off"></label><label><span>통화</span><input data-k="cur" value="${E(f.cur || '')}" autocomplete="off"></label>` : ''}</div>${out ? '<p class="sub sm">이 날짜는 여행 기간 밖입니다. 맞는지 확인해 주세요.</p>' : miss && r.x ? '<p class="sub sm">못 읽은 칸은 비워 두었습니다. 직접 적어 주세요.</p>' : ''}</section>`;
}
const wire = (X, o, R, t) => { const box = o.querySelector('.bks'), paint = () => { box.innerHTML = R.map((r, i) => form(X, r, i, t)).join(''); }; paint(); box.oninput = e => { const s = e.target.closest('[data-n]'), k = e.target.dataset.k; if (!s || !k) return; const r = R[+s.dataset.n], v = readV(k, e.target.value); if (v) r.f[k] = v; else delete r.f[k]; e.target.closest('label').classList.toggle('no', !v); }; box.onchange = e => { const s = e.target.closest('[data-n]'); if (s && 'c' in e.target.dataset) { R[+s.dataset.n].c = e.target.value; paint(); } }; box.onclick = e => { const s = e.target.closest('[data-n]'), g = e.target.closest('[data-big]'); if (g) return g.classList.toggle('sm2'); if (s && e.target.closest('[data-rm]')) { R.splice(+s.dataset.n, 1); paint(); o.querySelector('[data-ok]').disabled = !R.length; } }; };

/* 적힌 예약 고치기 */
export function edit(X, row, t, cb) { const R = [full(row)], o = X.A.sheet('예약 고치기', `<div class="bks"></div><button type="button" class="bt wd" data-ok>저장</button><button type="button" class="lk rd9" data-del>이 예약 지우기</button><p class="sub sm">예약번호와 이름, 좌석, 금액은 이 기기에만 저장합니다.</p>`); o.classList.add('tpo'); wire(X, o, R, t); o.querySelector('[data-ok]').onclick = () => { o.remove(); cb(split(R[0])); }; o.querySelector('[data-del]').onclick = () => { o.remove(); cb(null); }; }

/* 캡처 넣기 → 읽기 → 확인 → cb(예약들) */
export function scan(X, t, cb) {
  const { A, I } = X, touch = matchMedia('(pointer:coarse)').matches, o = A.sheet('예약 캡처 넣기', '<div class="scn"></div>'), S = o.querySelector('.scn'); o.classList.add('tpo'); let lang = LANG(), urls = [];
  const gone = new MutationObserver(() => { if (!o.isConnected) { gone.disconnect(); removeEventListener('paste', paste); urls.forEach(u => URL.revokeObjectURL(u)); setTimeout(done, 20000); } }); gone.observe(document.body, { childList: true });
  const paste = e => { const f = [...(e.clipboardData?.files || [])].filter(x => x.type.startsWith('image/')); if (f.length) { e.preventDefault(); go(f); } }; addEventListener('paste', paste);
  const pick = (msg = '') => { S.innerHTML = `${msg ? `<p class="scm">${msg}</p>` : ''}<p class="sub">비행기, 숙소, 기차 예약 화면을 넣으면 시간과 예약번호를 읽어서 채웁니다.</p><div class="scb"><label class="bt" data-drop>${I('images')}<span>캡처 고르기</span><input type="file" accept="image/*" multiple hidden></label>${touch ? `<label class="bt l">${I('camera')}<span>사진 찍기</span><input type="file" accept="image/*" capture="environment" hidden></label>` : ''}</div>${touch ? '' : '<p class="sub sm">캡처를 복사했다면 이 창에서 붙여 넣어도 됩니다.</p>'}<label class="scl"><span>캡처에 있는 글자</span><select data-l>${LN.map(l => `<option value="${l[0]}"${l[0] === lang ? ' selected' : ''}>${l[1]}</option>`).join('')}</select></label><p class="sub sm">사진은 이 기기 안에서만 읽고 저장하지 않습니다. 처음 한 번은 읽는 데 필요한 자료를 약 9MB 받습니다.</p>`; S.querySelectorAll('input[type=file]').forEach(i => { i.onchange = () => i.files.length && go([...i.files]); }); S.querySelector('[data-l]').onchange = e => { lang = e.target.value; }; };
  o.ondragover = e => e.preventDefault(); o.ondrop = e => { e.preventDefault(); const f = [...e.dataTransfer.files].filter(x => x.type.startsWith('image/')); if (f.length) go(f); };
  async function go(F) {
    F = F.slice(0, 6); urls.forEach(u => URL.revokeObjectURL(u)); urls = F.map(f => URL.createObjectURL(f)); S.innerHTML = '<div class="scv"><img alt=""></div><div class="scp"><i></i></div><p class="sub ct" role="status"></p>'; S.querySelector('img').src = urls[0]; const bar = S.querySelector('.scp i'), p = S.querySelector('.ct'), R = []; let bad = 0;
    for (const [i, f] of F.entries()) { S.querySelector('img').src = urls[i]; try { const r = await read(f, { lang, base: t.from || A.D0(), on: (m, k) => { if (p.textContent !== X.TX(m)) p.textContent = X.TX(m); bar.style.width = `${(i + k) / F.length * 100}%`; } }); if (!o.isConnected) return; R.push(...r.R.map((x, j) => ({ ...x, x: 1, src: j ? '' : urls[i] }))); if (!r.R.length || r.conf < 45) bad = 1; } catch { bad = 2; } }
    if (!o.isConnected) return; if (!R.length) return pick(bad === 2 ? '이 사진을 읽지 못했습니다. 인터넷 연결을 확인하고 다시 해 보세요.' : '예약 내용을 찾지 못했습니다. 글자가 크게 나온 캡처로 다시 해 보세요.');
    o.querySelector('h2').textContent = X.TX('읽은 내용 확인'); S.innerHTML = `${bad ? '<p class="scm">흐린 곳이 있어 틀린 글자가 있을 수 있습니다. 사진과 비교해 주세요.</p>' : ''}<div class="bks"></div><button type="button" class="bt wd" data-ok>내 여행에 넣기</button><button type="button" class="lk rd9" data-re>다른 캡처로 다시 하기</button><p class="sub sm">예약번호와 이름, 좌석, 금액은 이 기기에만 저장합니다. 여행을 보낼 때 함께 보낼지 고를 수 있습니다.</p>`; wire(X, o, R, t);
    S.querySelector('[data-re]').onclick = () => { o.querySelector('h2').textContent = X.TX('예약 캡처 넣기'); pick(); }; S.querySelector('[data-ok]').onclick = () => { o.remove(); cb(R.map(split)); };
  }
  pick();
}

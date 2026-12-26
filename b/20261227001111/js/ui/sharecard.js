// 공유 카드(12-23): 길쭉한 비행기 탑승권 모양 1080×1920(12-23 대표 "짜리몽땅하다"). 장소 사진 + 이름 + 7일 판정 + QR(찍으면 그 장소가 열림). 저장하거나 카톡·인스타·스레드로 바로 공유.
// 캔버스 글은 번역 층이 못 바꾸므로 window.__tr 로 직접 번역한다.
import { fetchConditions } from '../sources/index.js?v=20261227001111';
import { derive, buildDays } from '../engine/engine.js?v=20261227001111';
import { activityById } from '../activities/index.js?v=20261227001111';
import { dayWx } from '../engine/wx.js?v=20261227001111';
import { mediaOf } from './placemedia.js?v=20261227001111';
import { loadQr } from './a7.js?v=20261227001111';

const ICON = { sun: 'sun', part: 'cloud-sun', cloud: 'cloud', fog: 'cloud-fog', rain: 'cloud-rain', snow: 'cloud-snow', storm: 'cloud-lightning' };
const COL = { go: '#2B9A57', cau: '#F2A51A', no: '#D8453C', off: '#9aa0a6' };
const LANGS = ['ko', 'en', 'ja', 'zh', 'es'];
const CAU = ['주의', 'Caution', '注意', '注意', 'Precaución'], OFF = ['휴무', 'Closed', '休業', '休息', 'Cerrado'], TODAY = ['오늘', 'Today', '今日', '今天', 'Hoy'];
const SCAN = ['찍으면 이 장소가 열립니다', 'Scan to open this place', '読み取るとこの場所が開きます', '扫码查看此地点', 'Escanea para abrir este lugar'];
const BASE = ['예보 기준', 'Forecast as of', '予報基準', '预报基准', 'Pronóstico del'];
const INK = '#17181a', MUT = '#63676c', PAPER = '#FCFCFA', BG = '#131314';
const FONT = 'SUITv, "Pretendard Variable", system-ui, -apple-system, "Apple SD Gothic Neo", "Hiragino Sans", "PingFang SC", sans-serif';
const LOGO = `<svg xmlns="http://www.w3.org/2000/svg" width="630" height="144" viewBox="-16 -16 315 72"><path d="M33.4 8.8 A17.5 17.5 0 1 0 37.5 20 L21.0 20" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="butt" stroke-linejoin="miter"/><circle cx="67" cy="20" r="17.5" fill="none" stroke="#fff" stroke-width="5"/><path d="M96.5 40 L96.5 2.5 L121.5 37.5 L121.5 0" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="miter"/><circle cx="151" cy="20" r="17.5" fill="none" stroke="#fff" stroke-width="5"/><path d="M211.4 8.8 A17.5 17.5 0 1 0 215.5 20 L199.0 20" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="butt" stroke-linejoin="miter"/><circle cx="254" cy="20" r="20" fill="#E9B949" stroke="#E9B949" stroke-width="0"/><line x1="254.0" y1="-4.0" x2="254.0" y2="-12.0" stroke="#E9B949" stroke-width="3.2" stroke-linecap="round"/><line x1="266.0" y1="-0.8" x2="270.0" y2="-7.7" stroke="#E9B949" stroke-width="3.2" stroke-linecap="round"/><line x1="274.8" y1="8.0" x2="281.7" y2="4.0" stroke="#E9B949" stroke-width="3.2" stroke-linecap="round"/><line x1="278.0" y1="20.0" x2="286.0" y2="20.0" stroke="#E9B949" stroke-width="3.2" stroke-linecap="round"/><line x1="274.8" y1="32.0" x2="281.7" y2="36.0" stroke="#E9B949" stroke-width="3.2" stroke-linecap="round"/><line x1="266.0" y1="40.8" x2="270.0" y2="47.7" stroke="#E9B949" stroke-width="3.2" stroke-linecap="round"/><line x1="254.0" y1="44.0" x2="254.0" y2="52.0" stroke="#E9B949" stroke-width="3.2" stroke-linecap="round"/><line x1="242.0" y1="40.8" x2="238.0" y2="47.7" stroke="#E9B949" stroke-width="3.2" stroke-linecap="round"/><line x1="233.2" y1="32.0" x2="226.3" y2="36.0" stroke="#E9B949" stroke-width="3.2" stroke-linecap="round"/><line x1="230.0" y1="20.0" x2="222.0" y2="20.0" stroke="#E9B949" stroke-width="3.2" stroke-linecap="round"/><line x1="233.2" y1="8.0" x2="226.3" y2="4.0" stroke="#E9B949" stroke-width="3.2" stroke-linecap="round"/><line x1="242.0" y1="-0.8" x2="238.0" y2="-7.7" stroke="#E9B949" stroke-width="3.2" stroke-linecap="round"/></svg>`;
let cssP;
const glyphs = () => (cssP ||= fetch('/vendor/phosphor/style.css').then(r => r.text()).catch(() => ''));
const img = (src, cors = true) => new Promise((res, rej) => { const i = new Image(); if (cors) i.crossOrigin = 'anonymous'; const t = setTimeout(rej, 9000); i.onload = () => { clearTimeout(t); res(i); }; i.onerror = e => { clearTimeout(t); rej(e); }; i.src = src; });

// o: { url: QR·링크 주소, shut: 날짜 열쇠 → 휴무인지 }
export async function drawCard(p, actId, o = {}) {
  const L = window.__lang || 'ko', li = Math.max(0, LANGS.indexOf(L)), tr = window.__tr || (s => s);
  const act = activityById(actId && (p.acts || []).includes(actId) ? actId : p.acts[0]);
  const [css, M, data, lg] = await Promise.all([glyphs(), mediaOf(p.id).catch(() => null), fetchConditions(p).then(derive), img(`data:image/svg+xml,${encodeURIComponent(LOGO)}`, false).catch(() => null)]);
  const glyph = n => { const m = css.match(new RegExp(`\\.ph-${n}:before\\s*\\{\\s*content:\\s*"\\\\([0-9a-f]+)"`)); return m ? String.fromCodePoint(parseInt(m[1], 16)) : ''; };
  const name0 = tr(String(p.name || '').replace(/\s*\(.*?\)/g, ''));
  /* 글꼴이 글자 묶음으로 나뉘어 있어(12-26) 카드에 찍는 글을 모두 적어 줘야 그 묶음을 받음 */
  const say = [name0, tr(p.region || ''), tr(p.area || ''), tr(act.short || act.name), CAU[li], OFF[li], TODAY[li], SCAN[li], BASE[li], ...(M?.photos || []).slice(0, 3).map(q => `${q.author || ''}${q.license || ''}`), 'GO NO-GO BOARDING PASS 0123456789 ·…°/ 년월일화수목금토요오전후()'].join(' ');
  await Promise.all([document.fonts.load('54px Phosphor'), ...[500, 700, 800].map(w => document.fonts.load(`${w} 40px SUITv`, say))]).catch(() => {});
  const days = buildDays(act, data, { ...p, sea: data.sea, fresh: p.sea === false && !p.custom }).slice(0, 7);
  const verd = d => (o.shut?.(d.label.key) ? ['off', OFF[li]] : d.best.level <= 1 ? ['go', 'GO'] : d.best.level === 2 ? ['cau', CAU[li]] : ['no', 'NO-GO']);
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const x = c.getContext('2d');
  const T = (t, X, Y, w, s, col, { al = 'left', sp = 0, max = 0 } = {}) => {
    x.font = `${w} ${s}px ${FONT}`; x.fillStyle = col; x.textAlign = al; if ('letterSpacing' in x) x.letterSpacing = `${sp}px`;
    if (max) while (s > 22 && x.measureText(t).width > max) { s -= 2; x.font = `${w} ${s}px ${FONT}`; }
    if (max && x.measureText(t).width > max) { while (t.length > 4 && x.measureText(`${t}…`).width > max) t = t.slice(0, -1).trimEnd(); t += '…'; }
    x.fillText(t, X, Y); const W = x.measureText(t).width; if ('letterSpacing' in x) x.letterSpacing = '0px'; return W; };
  const X0 = 110, W0 = 860, Y0 = 60, H0 = 1800, PADX = 164, CUT = 1372, XR = X0 + W0;
  x.fillStyle = BG; x.fillRect(0, 0, 1080, 1920);
  x.save(); x.beginPath(); x.roundRect(X0, Y0, W0, H0, 28); x.clip();
  x.fillStyle = PAPER; x.fillRect(X0, Y0, W0, H0);
  // 머리: 로고 + BOARDING PASS
  x.fillStyle = '#1d1e20'; x.fillRect(X0, Y0, W0, 118);
  if (lg) x.drawImage(lg, 138, 86, 298, 68); else T('GONOGO', PADX, 132, 800, 40, '#fff');
  T('BOARDING PASS', 1080 - PADX, 130, 700, 27, '#fff', { al: 'right', sp: 5 });
  // 사진: 그 장소에서 찍은 사진만. 없으면 검은 바탕에 이름만
  const PY = 178, PH = 762, list = (M?.photos || []).filter(q => q.url && !/^\/api\//.test(q.url)).slice(0, 3); let ph = null;
  x.fillStyle = '#2a2c2f'; x.fillRect(X0, PY, W0, PH);
  for (const q of list) { try { const i = await img(q.url), k = Math.max(W0 / i.width, PH / i.height), w = i.width * k, h = i.height * k, f = /(\d+)%\s+(\d+)%/.exec(q.focus || '');
    x.save(); x.beginPath(); x.rect(X0, PY, W0, PH); x.clip(); x.drawImage(i, X0 + (W0 - w) * (f ? f[1] / 100 : .5), PY + (PH - h) * (f ? f[2] / 100 : .5), w, h); x.restore(); ph = q; break; } catch { /* 다음 사진 */ } }
  const g = x.createLinearGradient(0, PY + 380, 0, PY + PH); g.addColorStop(0, 'rgba(12,13,15,0)'); g.addColorStop(1, 'rgba(12,13,15,.82)'); x.fillStyle = g; x.fillRect(X0, PY + 380, W0, PH - 380);
  T([p.region, p.area].filter((v, i, a) => v && a.indexOf(v) === i).map(tr).join(' · '), PADX, PY + PH - 122, 600, 32, 'rgba(255,255,255,.92)', { max: 750 });
  T(name0, PADX, PY + PH - 44, 800, 76, '#fff', { max: 752, sp: -1.5 });
  if (ph?.author) { const t = `${ph.author}${ph.license ? ` · ${ph.license}` : ''}`; x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 8; T(t.length > 64 ? `${t.slice(0, 63)}…` : t, XR - 20, PY + 32, 500, 18, 'rgba(255,255,255,.9)', { al: 'right' }); x.shadowBlur = 0; }
  // 칸: 활동 · 날짜
  const d0 = days[0], ld = d => new Date(Date.UTC(d.label.y, d.label.m - 1, d.label.d)), wd = (d, w = 'short') => ld(d).toLocaleDateString(L, { weekday: w, timeZone: 'UTC' });
  T('ACTIVITY', PADX, 1000, 700, 22, MUT, { sp: 2 }); T(tr(act.short || act.name), PADX, 1044, 750, 37, INK, { max: 340 });
  if (d0) { T('DATE', 536, 1000, 700, 22, MUT, { sp: 2 }); T(ld(d0).toLocaleDateString(L, { month: 'long', day: 'numeric', weekday: 'short', timeZone: 'UTC' }), 536, 1044, 750, 37, INK, { max: 380 }); }
  x.fillStyle = '#e3e5e7'; x.fillRect(PADX, 1084, 1080 - PADX * 2, 2);
  // 7일
  const cw = (1080 - PADX * 2) / 7;
  days.forEach((d, n) => { const cx = PADX + cw * (n + .5), [k, w] = verd(d), wx = dayWx(data, d.label.key);
    T(n ? `${d.label.m}/${d.label.d} ${wd(d)}` : TODAY[li], cx, 1140, n ? 600 : 750, 21, n ? MUT : INK, { al: 'center', max: cw - 6 });
    if (wx) { x.font = '46px Phosphor'; x.fillStyle = INK; x.textAlign = 'center'; x.fillText(glyph(ICON[wx.kind] || 'cloud'), cx, 1206); T(`${wx.tmax}°`, cx, 1248, 650, 27, INK, { al: 'center' }); }
    x.font = `800 25px ${FONT}`; const tw = Math.min(cw - 10, x.measureText(w).width); T(w, cx, 1298, 800, 25, k === 'off' ? MUT : INK, { al: 'center', max: cw - 10 }); x.fillStyle = COL[k]; x.fillRect(cx - tw / 2, 1308, tw, 5); });
  // 절취선 아래: 오늘 판정 + QR
  if (d0) { const [k, w] = verd(d0); T(`TODAY  ${d0.label.m}/${d0.label.d}`, PADX, 1446, 700, 24, MUT, { sp: 2 }); const tw = T(w, PADX - 4, 1572, 800, 128, k === 'off' ? MUT : INK, { sp: -3, max: 440 }); x.fillStyle = COL[k]; x.fillRect(PADX, 1594, Math.max(60, tw - 6), 12); }
  T('GATE', PADX, 1706, 700, 22, MUT, { sp: 2 }); T(L === 'ko' ? 'gonogo.kr' : 'getgonogo.com', PADX, 1748, 750, 34, INK, { max: 400 });
  T(`${BASE[li]} ${new Date().toLocaleDateString(L)}`, PADX, 1800, 500, 23, MUT, { max: 430 });
  try { const q = (await loadQr())(0, 'M'); q.addData(o.url || location.href); q.make(); const n = q.getModuleCount(), s = Math.floor(270 / n), S = s * n, qx = 1080 - PADX - S, qy = 1424;
    x.fillStyle = '#fff'; x.fillRect(qx - 12, qy - 12, S + 24, S + 24); x.fillStyle = '#111'; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(qx + k * s, qy + r * s, s, s);
    T(SCAN[li], qx + S, 1748, 600, 23, INK, { al: 'right', max: 330 }); } catch { /* QR 없이도 카드는 나감 */ }
  x.restore();
  x.fillStyle = '#b9bdc2'; for (let i = X0 + 40; i < XR - 34; i += 16) { x.beginPath(); x.arc(i, CUT, 3, 0, 7); x.fill(); }
  x.fillStyle = BG; for (const X of [X0, X0 + W0]) { x.beginPath(); x.arc(X, CUT, 26, 0, 7); x.fill(); }
  x.textAlign = 'left';
  return c;
}

// 만들어서 공유(폰) 또는 저장(PC)
export async function shareCard(p, actId, url, o = {}) {
  const c = await drawCard(p, actId, { ...o, url });
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const f = new File([blob], `gonogo-${p.id}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f], title: 'GONOGO', text: url }); return 'shared'; } catch (e) { if (e?.name === 'AbortError') return 'cancel'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return 'saved';
}

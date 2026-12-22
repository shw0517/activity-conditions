// 판정 카드 이미지(1080×1350): 장소 사진 + 이름 + 이번 주 7일 판정·날씨. 저장하거나 카톡·인스타·스레드로 바로 공유.
// 캔버스 글은 번역 층이 못 바꾸므로 window.__tr 로 직접 번역한다.
import { fetchConditions } from '../sources/index.js?v=20261223003529';
import { derive, buildDays } from '../engine/engine.js?v=20261223003529';
import { activityById } from '../activities/index.js?v=20261223003529';
import { dayWx } from '../engine/wx.js?v=20261223003529';

const ICON = { sun: 'sun', part: 'cloud-sun', cloud: 'cloud', fog: 'cloud-fog', rain: 'cloud-rain', snow: 'cloud-snow', storm: 'cloud-lightning' };
const LV = ['#2bd39a', '#9bd35a', '#f5a524', '#ef5b5b'];
const WORDS = { ko: ['가능 · 적기', '가능', '주의', '불가'], en: ['Ideal', 'Good', 'Caution', 'Not advised'], ja: ['適期', '可能', '注意', '不適合'], zh: ['适宜', '可行', '谨慎', '不宜'], es: ['Ideal', 'Posible', 'Con precaución', 'Desaconsejado'] };
const TXT = { week: ['이번 주 판정', "This week's verdict", '今週の判定', '本周判断', 'Esta semana'], today: ['오늘', 'Today', '今日', '今天', 'Hoy'], base: ['예보 기준', 'forecast as of', '予報基準', '预报基准', 'pronóstico del'] };
const LANGS = ['ko', 'en', 'ja', 'zh', 'es'];
const FONT = 'system-ui, -apple-system, "Apple SD Gothic Neo", "Hiragino Sans", "PingFang SC", sans-serif';
let cssP, mediaP;
const glyphs = () => (cssP ||= fetch('/vendor/phosphor/style.css').then(r => r.text()).catch(() => ''));
const media = () => (mediaP ||= fetch('/data/placemedia.json').then(r => r.json()).catch(() => ({})));
const img = src => new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = rej; i.src = src; });

export async function drawCard(p, actId) {
  const L = window.__lang || 'ko', li = Math.max(0, LANGS.indexOf(L)), tr = window.__tr || (s => s);
  const act = activityById(actId && (p.acts || []).includes(actId) ? actId : p.acts[0]);
  const [css, M, data] = await Promise.all([glyphs(), media(), fetchConditions(p).then(derive)]);
  const glyph = n => { const m = css.match(new RegExp(`\\.ph-${n}:before\\s*\\{\\s*content:\\s*"\\\\([0-9a-f]+)"`)); return m ? String.fromCodePoint(parseInt(m[1], 16)) : ''; };
  await document.fonts.load('54px Phosphor').catch(() => {});
  const days = buildDays(act, data, { ...p, sea: data.sea }).slice(0, 7);
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
  x.fillStyle = '#0b1117'; x.fillRect(0, 0, 1080, 1350);
  const ph = ((M[p.id] || {}).photos || []).find(q => q.url);
  if (ph) try { const i = await img(ph.url); const k = Math.max(1080 / i.width, 860 / i.height), w = i.width * k, h = i.height * k; x.drawImage(i, (1080 - w) / 2, (860 - h) / 2, w, h); } catch { /* 사진 못 그리면 바탕만 */ }
  const g = x.createLinearGradient(0, 380, 0, 900); g.addColorStop(0, 'rgba(11,17,23,0)'); g.addColorStop(1, 'rgba(11,17,23,1)'); x.fillStyle = g; x.fillRect(0, 380, 1080, 520);
  x.fillStyle = '#0b1117'; x.fillRect(0, 900, 1080, 450);
  x.font = `800 40px ${FONT}`; x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 12; x.fillText('GONOGO', 60, 90); x.shadowBlur = 0;
  x.font = `800 74px ${FONT}`; x.fillStyle = '#fff';
  let nm = tr(String(p.name || '').replace(/\s*\(.*?\)/g, '')); while (x.measureText(nm).width > 960 && nm.length > 4) nm = nm.slice(0, -2) + '…'; x.fillText(nm, 60, 790);
  x.font = `500 34px ${FONT}`; x.fillStyle = 'rgba(232,238,242,.8)';
  let sub = `${[p.area, p.region].filter(Boolean).map(tr).join(' · ')}  ·  ${tr(act.short || act.name)}`; while (x.measureText(sub).width > 960 && sub.length > 6) sub = sub.slice(0, -2) + '…'; x.fillText(sub, 60, 850);
  x.font = `700 34px ${FONT}`; x.fillStyle = '#e8eef2'; x.fillText(TXT.week[li], 60, 950);
  const W = 130, gap = 10, top = 980;
  days.forEach((d, n) => {
    const X = 60 + n * (W + gap), lv = d.best.level, col = LV[lv], wx = dayWx(data, d.label.key);
    const dt = new Date(Date.UTC(d.label.y, d.label.m - 1, d.label.d));
    x.beginPath(); x.roundRect(X, top, W, 270, 22); x.fillStyle = col + '22'; x.fill(); x.lineWidth = 3; x.strokeStyle = col + '88'; x.stroke();
    x.textAlign = 'center'; x.fillStyle = '#a9b6c1'; x.font = `600 26px ${FONT}`; x.fillText(n === 0 ? TXT.today[li] : `${d.label.m}/${d.label.d}`, X + W / 2, top + 44);
    x.font = `500 22px ${FONT}`; x.fillText(dt.toLocaleDateString(L, { weekday: 'short', timeZone: 'UTC' }), X + W / 2, top + 72);
    if (wx) { x.font = '54px Phosphor'; x.fillStyle = '#e8eef2'; x.fillText(glyph(ICON[wx.kind] || 'cloud'), X + W / 2, top + 140);
      x.font = `700 28px ${FONT}`; x.fillText(`${wx.tmax}°`, X + W / 2, top + 184); x.font = `500 22px ${FONT}`; x.fillStyle = '#a9b6c1'; x.fillText(`${wx.tmin}°`, X + W / 2, top + 212); }
    x.fillStyle = col; x.font = `800 ${WORDS[L][lv].length > 5 ? 22 : 26}px ${FONT}`; x.fillText(WORDS[L][lv], X + W / 2, top + 252);
    x.textAlign = 'left';
  });
  x.font = `600 28px ${FONT}`; x.fillStyle = '#35d0c4'; x.fillText(L === 'ko' ? 'gonogo.kr' : `getgonogo.com/${L}`, 60, 1305);
  x.textAlign = 'right'; x.font = `500 22px ${FONT}`; x.fillStyle = '#6f8190'; x.fillText(`${TXT.base[li]} ${new Date().toLocaleDateString(L)}`, 1020, 1305);
  if (ph?.author) { x.font = `400 18px ${FONT}`; x.fillStyle = 'rgba(255,255,255,.6)'; x.fillText(`${ph.author} · ${ph.license || ''}`, 1020, 90); }
  x.textAlign = 'left';
  return c;
}

// 만들어서 공유(폰) 또는 저장(PC)
export async function shareCard(p, actId, url) {
  const c = await drawCard(p, actId);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const f = new File([blob], `gonogo-${p.id}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f], title: 'GONOGO', text: url }); return 'shared'; } catch (e) { if (e?.name === 'AbortError') return 'cancel'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return 'saved';
}

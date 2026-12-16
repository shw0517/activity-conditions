/* 판정 카드 → 날짜 박은 PNG(12-16, 네이버 글에 넣는 용도). 카드에 지금 보이는 값을 캔버스에 그대로 옮겨 그린다(바깥 도구 없음). */
export function save(card, name) {
  const cs = getComputedStyle(document.documentElement), v = k => cs.getPropertyValue(k).trim();
  const W = 720, S = 2, pad = 28, days = [...card.querySelectorAll('.vdays li')];
  const cv = document.createElement('canvas'); cv.width = W * S; cv.height = 400 * S;
  const g = cv.getContext('2d'); g.scale(S, S);
  const font = (w, px) => `${w} ${px}px "Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", sans-serif`;
  g.fillStyle = v('--card') || '#1f1f1f'; g.fillRect(0, 0, W, 400);
  g.fillStyle = v('--fg'); g.font = font(700, 22); g.fillText(card.querySelector('.vh b')?.textContent || '', pad, pad + 20);
  const at = card.querySelector('[data-v-at]')?.textContent || ''; g.font = font(700, 16); g.fillStyle = v('--fg2'); g.textAlign = 'right'; g.fillText(at, W - pad, pad + 18); g.textAlign = 'left';
  g.font = font(500, 16); g.fillStyle = v('--fg3'); g.fillText(card.querySelector('.vp')?.textContent || '', pad, pad + 50);
  const top = pad + 72, cw = (W - pad * 2) / Math.max(1, days.length), ch = 110;
  g.strokeStyle = v('--line2'); g.lineWidth = 1; g.strokeRect(pad + .5, top + .5, W - pad * 2 - 1, ch);
  days.forEach((li, i) => {
    const x = pad + cw * i, cx = x + cw / 2;
    if (i) { g.beginPath(); g.moveTo(x + .5, top); g.lineTo(x + .5, top + ch); g.strokeStyle = v('--line'); g.stroke(); }
    if (i === 0) { g.fillStyle = v('--cell'); g.fillRect(x + 1, top + 1, cw - 1, ch - 1); g.fillStyle = v('--ink'); g.fillRect(x + 1, top + 1, cw - 1, 3); }
    g.textAlign = 'center';
    g.fillStyle = i === 0 ? v('--fg') : v('--fg3'); g.font = font(i === 0 ? 700 : 500, 15); g.fillText(li.querySelector('small')?.textContent.trim() || '', cx, top + 30);
    const b = li.querySelector('b'), cls = [...(b?.classList || [])].find(c => c.startsWith('v-'))?.slice(2);
    g.fillStyle = cls && v(`--${cls}`) ? v(`--${cls}`) : v('--fg3'); g.font = font(700, 19); g.fillText(b?.textContent || '', cx, top + 64);
    g.fillStyle = v('--fg2'); g.font = font(500, 14); g.fillText(li.querySelector('span')?.textContent.trim() || '', cx, top + 92);
  });
  g.textAlign = 'left'; g.fillStyle = v('--fg2'); g.font = font(500, 15);
  const words = (card.querySelector('[data-v-why]')?.textContent || '').split(' '); let line = '', y = top + ch + 34;
  for (const w of words) { const t = line ? `${line} ${w}` : w; if (g.measureText(t).width > W - pad * 2) { g.fillText(line, pad, y); y += 22; line = w; if (y > 340) break; } else line = t; }
  if (line && y <= 340) g.fillText(line, pad, y);
  g.fillStyle = v('--fg3'); g.font = font(500, 13); g.fillText('GONOGO · gonogo.kr · ECMWF open data (CC BY 4.0), GONOGO 계산', pad, 400 - pad + 6);
  const a = document.createElement('a'); a.download = `${name}-${new Date().toISOString().slice(0, 10)}.png`; a.href = cv.toDataURL('image/png'); a.click();
}

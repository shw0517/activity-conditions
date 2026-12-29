// 사진 받기가 잠깐 실패했을 때 칸이 비지 않게(12-27 대표: 둘러보기에서 새로고침하면 사진 두 개가 안 뜸).
// 화면마다 있는 '실패하면 사진을 지움' 보다 먼저 받아서, 조금 뒤 다시 받고 그래도 안 되면 다른 크기로 받음. 세 번 다 안 되면 원래 처리로 넘김
const W = [250, 330, 500, 960, 1280, 1920], WAIT = [900, 2600, 7000];
const other = u => u.replace(/\/(\d+)px-([^/]+)$/, (m, n, f) => { const i = W.indexOf(+n), k = i < 0 ? 500 : W[i > 2 ? i - 1 : i + 1]; return `/${k}px-${f}`; });
export const setup = () => document.addEventListener('error', e => {
  const m = e.target; if (!(m instanceof HTMLImageElement) || !/^https:\/\/(?:upload\.wikimedia\.org|images\.(?:unsplash|pexels)\.com)\//.test(m.src)) return;
  const n = +(m.dataset.rt || 0); if (n >= WAIT.length || navigator.onLine === false) return;
  e.stopPropagation(); m.dataset.rt = n + 1; const s = m.src;
  setTimeout(() => { if (!m.isConnected || m.src !== s) return; const t = n === 1 ? other(s) : s; m.removeAttribute('src'); m.src = t; }, WAIT[n] + Math.random() * 500);
}, true);

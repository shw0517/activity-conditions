/* 오프라인으로 보는 내 여행(2026-12-24). 저장 = 보이지 않는 작은 창에서 이 여행의 화면을 날짜마다·장소마다 한 번씩 열고, 그때 받은 파일을 sw.js 가 담음.
   그래서 화면이 쓰는 것이 빠지지 않는다. 담은 때는 ac:off = {여행 id: {at, mb}} */
const K = 'ac:off', rd = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } }, wr = o => { try { localStorage.setItem(K, JSON.stringify(o)); } catch { /* */ } };
const wait = ms => new Promise(r => setTimeout(r, ms));
export const inner = () => window.top !== window;   // 저장용 작은 창 안인지
export const can = () => !inner() && 'serviceWorker' in navigator && 'caches' in window && isSecureContext;
export const info = id => rd()[id] || null;
const ask = async m => { const w = (await navigator.serviceWorker.ready).active; return new Promise(ok => { const c = new MessageChannel(), k = setTimeout(() => ok(null), 5000); c.port1.onmessage = e => { clearTimeout(k); ok(e.data); }; w.postMessage(m, [c.port2]); }); };
let run = null;
export const saving = () => !!run;
/* t 여행, hs = 열어 볼 화면 주소들, tiles = 지도 조각을 더 받을 좌표들, step(0~1) */
export function store(t, hs, pts, step = () => {}) {
  if (run) return run; return (run = (async () => {
    const name = `gt-${t.id}-${Date.now()}`; let f = null, beat = 0;
    try {
      const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' }); await reg.update().catch(() => {}); await navigator.serviceWorker.ready;
      for (let i = 0; i < 40 && (reg.installing || reg.waiting || !navigator.serviceWorker.controller); i++) await wait(250);
      if (!await ask({ t: 'rec', name })) throw new Error('sw'); beat = setInterval(() => ask({ t: 'rec', name }), 4000);
      const calm = async (max, min = 500) => { const t0 = Date.now(); let q = 0; await wait(min); while (Date.now() - t0 < max) { const s = await ask({ t: 'rec', name }); if (s && !s.busy) { if (++q >= 3) return; } else q = 0; await wait(200); } };
      f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1; f.title = ''; f.style.cssText = `position:fixed;left:0;top:0;width:${Math.min(innerWidth, 1100)}px;height:${innerHeight}px;border:0;opacity:.01;pointer-events:none;z-index:-1`;
      f.src = `${location.pathname}?keep=1${hs[0]}`; document.body.append(f); await calm(25000, 2500); step(.25);
      for (let i = 1; i < hs.length; i++) { if (!f.isConnected) throw new Error('gone'); f.contentWindow.location.hash = hs[i]; await calm(9000); step(.25 + .65 * i / hs.length); }
      /* 지도를 조금 더 크게 봐도 나오게 갈 곳 둘레의 조각을 더 받음(최대 160장) */
      const st = await fetch('https://tiles.openfreemap.org/planet').then(r => r.json()).catch(() => null), T = st?.tiles?.[0];
      if (T) { const S = new Set(); for (const z of [11, 12, 13, 14]) for (const [la, lo] of pts) { const n = 2 ** z, x = Math.floor((lo + 180) / 360 * n), r = la * Math.PI / 180, y = Math.floor((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2 * n), w = z === 14 ? 1 : 0; for (let a = -w; a <= w; a++) for (let b = -w; b <= w; b++) S.add(`${z}/${x + a}/${y + b}`); }
        const L = [...S].slice(0, 160); let i = 0; await Promise.all(Array.from({ length: 5 }, async () => { while (i < L.length) { const [z, x, y] = L[i++].split('/'); await fetch(T.replace('{z}', z).replace('{x}', x).replace('{y}', y)).then(r => r.arrayBuffer()).catch(() => {}); step(.9 + .1 * i / L.length); } })); }
      /* 글꼴은 쓰는 글자만 나눠 받으므로(12-26, css/nh.css) 저장할 때는 묶음을 다 받아 둠. 드문 글자(r)는 뺌 */
      { const c = document.querySelector('link[href*="css/nh.css"]')?.href, x = c ? await fetch(c).then(r => r.text()).catch(() => '') : ''; await Promise.all([...new Set(x.match(/\/fonts\/suit1\/[lsk]\d*\.woff2/g) || [])].map(u => fetch(u).then(r => r.arrayBuffer()).catch(() => {}))); }
      await calm(6000, 100); clearInterval(beat); const s = await ask({ t: 'done', name }); if (!s?.ok || s.got < 20) throw new Error(s?.err || 'few');
      navigator.storage?.persist?.().catch(() => {}); const o = rd(); o[t.id] = { at: Date.now(), mb: Math.max(1, Math.round(s.bytes / 1048576)) }; wr(o); return o[t.id];
    } catch (e) { clearInterval(beat); await ask({ t: 'stop', name }).catch(() => {}); throw e; } finally { f?.remove(); run = null; }
  })());
}
export async function drop(id) { const o = rd(); delete o[id]; wr(o); if (await navigator.serviceWorker?.getRegistration('/')) await ask({ t: 'drop', id }); }
/* 지운 여행의 저장본은 같이 지움 */
export const tidy = ids => { for (const id of Object.keys(rd())) if (!ids.includes(id)) drop(id).catch(() => {}); };

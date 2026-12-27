// 폰 저장 공간(12-27 대표 폰: 칭다오 여행이 0곳으로 저장됨): 옛 판이 연 장소마다 날씨를 통째로(ac:data6:… 하나에 수백 KB) 남겨 5MB 를 다 채우면,
// 짧은 것은 저장되고 긴 여행만 말없이 버려졌음 → 날씨는 최근 다섯 곳만 두고, 그래도 모자라면 날씨부터 치우고 다시 저장
const RE = /^ac:data\d*:/, LK = 'ac:dataL', keys = () => { try { return Object.keys(localStorage).filter(k => RE.test(k)); } catch { return []; } }, rm = k => { try { localStorage.removeItem(k); } catch { /* */ } };
export const sweep = (n = 0) => { let L = []; try { L = (localStorage.getItem(LK) || '').split(' ').filter(Boolean).slice(0, n); } catch { /* */ } for (const k of keys()) if (!L.includes(k)) rm(k); };
export const put = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { sweep(0); try { localStorage.setItem(k, v); return true; } catch { return false; } } };
export const putData = (k, v) => { let L = []; try { L = (localStorage.getItem(LK) || '').split(' ').filter(x => x && x !== k); } catch { /* */ } L = [k, ...L].slice(0, 5); try { localStorage.setItem(LK, L.join(' ')); sweep(5); localStorage.setItem(k, v); } catch { rm(k); } };

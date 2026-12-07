// 사이트 판정 엔진(site/js/engine/engine.js + activities)을 node 로 그대로 돌린다.
// 모듈로 쓰면 loadJudge() → judge(actId, data, place) = 시간별 판정 단계(0~3) 배열.
// 명령으로 쓰면: node judge.mjs 입력.json 출력.json  (입력: [{ key, act, place, data }])
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SITE = process.env.SITE || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export async function loadJudge() {
  globalThis.window = globalThis;
  globalThis.localStorage ||= { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  globalThis.document ||= { querySelector: () => null, createElement: () => ({}) };
  if (!globalThis.Astronomy) vm.runInThisContext(fs.readFileSync(path.join(SITE, 'vendor/astronomy.browser.min.js'), 'utf8'));
  const { ACTIVITIES } = await import(pathToFileURL(path.join(SITE, 'js/activities/index.js')).href);
  const { derive, evaluateHour } = await import(pathToFileURL(path.join(SITE, 'js/engine/engine.js')).href);
  const judge = (actId, data, place) => {
    const act = ACTIVITIES.find(a => a.id === actId);
    if (!act || !act.gates) return null;
    const d = derive(structuredClone(data));
    return d.times.map((_, i) => { try { return evaluateHour(act, d, i, place).level; } catch { return null; } });
  };
  return { judge, ACTIVITIES };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && process.argv[2]) {
  const { judge } = await loadJudge();
  const jobs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), out = {};
  for (const j of jobs) out[j.key] = judge(j.act, j.data, j.place);
  fs.writeFileSync(process.argv[3], JSON.stringify(out));
  console.log('judged', Object.keys(out).length);
}

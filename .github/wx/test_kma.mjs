// 기상청 부분 단위 시험(키 없이): 격자 변환, 발표시각 고르기, 범주 문자열, 응답 해석, 덮어쓰기
// 사용: node test_kma.mjs
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const kma = await import(pathToFileURL(path.join(SITE, 'functions/_kma.js')).href);
const lib = await import(pathToFileURL(path.join(SITE, 'functions/_wxlib.js')).href);
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };

ok('격자 변환(기상청 검증점)', () => {
  assert.deepEqual(kma.toGrid(37.5665, 126.9780), { nx: 60, ny: 127 });   // 서울시청
  assert.deepEqual(kma.toGrid(35.1796, 129.0756), { nx: 98, ny: 76 });    // 부산시청
  assert.deepEqual(kma.toGrid(33.4996, 126.5312), { nx: 53, ny: 38 });    // 제주시청
  assert.deepEqual(kma.toGrid(37.4979, 127.0276), { nx: 61, ny: 125 });   // 강남역
});
ok('한국 범위', () => {
  assert.equal(kma.inKorea(33.227, 126.568), true);    // 문섬
  assert.equal(kma.inKorea(37.24, 131.87), true);      // 독도
  assert.equal(kma.inKorea(9.948, 123.366), false);    // 모알보알
  assert.equal(kma.inKorea(35.68, 139.76), false);     // 도쿄
});
ok('발표시각', () => {
  const at = (iso) => kma.baseTime(Date.parse(iso));
  assert.deepEqual([at('2026-12-08T05:20:00+09:00').date, at('2026-12-08T05:20:00+09:00').time], ['20261208', '0500']);
  assert.deepEqual([at('2026-12-08T05:10:00+09:00').date, at('2026-12-08T05:10:00+09:00').time], ['20261208', '0200']);
  assert.deepEqual([at('2026-12-08T01:00:00+09:00').date, at('2026-12-08T01:00:00+09:00').time], ['20261207', '2300']);
  assert.equal(at('2026-12-08T05:20:00+09:00').ms, Date.parse('2026-12-08T05:00:00+09:00'));
});
ok('범주 문자열', () => {
  assert.equal(kma.parseAmount('강수없음'), 0);
  assert.equal(kma.parseAmount('1.0mm 미만'), 0.5);
  assert.equal(kma.parseAmount('1mm 미만'), 0.5);
  assert.equal(kma.parseAmount('6.2mm'), 6.2);
  assert.equal(kma.parseAmount('30.0~50.0mm'), 40);
  assert.equal(kma.parseAmount('50.0mm 이상'), 50);
  assert.equal(kma.parseAmount('적설없음'), 0);
  assert.equal(kma.parseAmount('1.0cm 미만'), 0.5);
  assert.equal(kma.parseAmount('5.0cm 이상'), 5);
  assert.equal(kma.parseAmount('2.3cm'), 2.3);
});
ok('URL 키 인코딩', () => {
  const b = { date: '20261208', time: '0500' };
  assert.match(kma.vilageUrl('ab+c/d==', b, 60, 127), /serviceKey=ab%2Bc%2Fd%3D%3D&/);
  assert.match(kma.vilageUrl('ab%2Bc', b, 60, 127), /serviceKey=ab%2Bc&/);
});

// 응답 예시(활용가이드 형식). 오늘 06~09시 1시간 간격 + 연장 기간 3시간 간격 1개
const mk = (d, t, c, v) => ({ baseDate: '20261208', baseTime: '0500', category: c, fcstDate: d, fcstTime: t, fcstValue: v, nx: 60, ny: 127 });
const items = [];
for (const [t, tmp, pty, pcp, sky, sno] of [['0600', '-2', '0', '강수없음', '1', '적설없음'], ['0700', '-1', '3', '강수없음', '4', '1.0cm 미만'], ['0800', '0', '1', '3.5mm', '4', '적설없음'], ['0900', '2', '4', '30.0~50.0mm', '3', '적설없음']]) {
  items.push(mk('20261208', t, 'TMP', tmp), mk('20261208', t, 'REH', '80'), mk('20261208', t, 'WSD', '3.2'), mk('20261208', t, 'VEC', '270'),
    mk('20261208', t, 'POP', '60'), mk('20261208', t, 'PTY', pty), mk('20261208', t, 'PCP', pcp), mk('20261208', t, 'SKY', sky), mk('20261208', t, 'SNO', sno));
}
items.push(mk('20261208', '1200', 'TMP', '5'), mk('20261208', '1200', 'PCP', '1'));   // 3시간 뒤(연장 기간 흉내) → 빠져야 함
ok('응답 해석(1시간 구간만)', () => {
  const k = kma.parseVilage(items);
  assert.equal(k.hours.size, 4);
  const t7 = Date.parse('2026-12-08T07:00:00+09:00');
  assert.deepEqual(k.hours.get(t7), { TMP: -1, REH: 80, WSD: 3.2, VEC: 270, POP: 60, PTY: 3, SKY: 4, PCP: 0, SNO: 0.5 });
  assert.equal(k.end, Date.parse('2026-12-08T09:00:00+09:00'));
  const back = kma.unpackKma(JSON.parse(JSON.stringify(kma.packKma(k))));
  assert.deepEqual(back.hours.get(t7), k.hours.get(t7));
});
ok('덮어쓰기·날씨 코드', () => {
  const k = kma.parseVilage(items);
  const t0 = Date.parse('2026-12-08T05:00:00+09:00');
  const times = Array.from({ length: 8 }, (_, i) => t0 + i * 3600e3), nul = () => times.map(() => null);
  const v = { temp: times.map(() => 10), rh: times.map(() => 50), dew: nul(), wind: times.map(() => 1), windDir: nul(), pop: nul(), rain: times.map(() => 0),
    snow: nul(), cloud: times.map(() => 10), gust: times.map(() => 2), wcode: times.map((_, i) => (i === 4 ? 95 : 0)), feels: nul() };
  const s = { times, v };
  const n = kma.overlayKma(s, k, { dewFrom: lib.dewFrom, cloudCode: lib.cloudCode, rainCode: lib.rainCode, snowCode: lib.snowCode, refeel: lib.refeel });
  assert.equal(n, 4);
  assert.deepEqual(v.temp, [10, -2, -1, 0, 2, 10, 10, 10]);
  assert.deepEqual(v.wcode, [0, 1, 73, 63, 95, 0, 0, 0]);   // 맑음→1, 눈 '1cm 미만'(0.5)→73, 비 3.5mm→63, 소나기+모델 뇌우→95
  assert.deepEqual(v.cloud.slice(1, 5), [25, 95, 95, 70]);
  assert.equal(v.gust[1], 3.2);
  assert.ok(Math.abs(v.feels[1] - lib.feels(-2, 80, 3.2)) < 0.11);
  assert.equal(s.kma.hours, 4);
});
ok('날씨 코드 기준', () => {
  assert.equal(lib.wcode({ rain: 0, cloud: 5 }), 0);
  assert.equal(lib.wcode({ rain: 0, cloud: 40 }), 1);
  assert.equal(lib.wcode({ rain: 0, cloud: 100, vis: 500 }), 45);
  assert.equal(lib.wcode({ rain: 2.0, cp: 0, cloud: 100 }), 61);
  assert.equal(lib.wcode({ rain: 5.0, cp: 4, cloud: 100 }), 81);
  assert.equal(lib.wcode({ rain: 3.0, cp: 2, cloud: 100, cape: 1500 }), 95);
  assert.equal(lib.wcode({ rain: 1.0, cp: 0, snowWE: 1.0, snow: 1.2, cloud: 100 }), 75);
});
console.log(`all ${n} ok`);

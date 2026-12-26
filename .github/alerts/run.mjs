// 갈 만해지면 알림(12-11, 기준 12-13): 매시간 돌아, '받는 시간'이 된 사람의 알림만 판정해 웹 푸시를 보낸다.
// 사이트를 화면 없이 열어 같은 엔진(window.__gonogoJudge)으로 판정한다. 보낸 알림은 받은 알림함(notes)에도 남긴다.
// 규칙(12-13)
// - 알림마다: 고른 단계(lv)인 날만, 기간(앞으로 N일 또는 날짜 지정) 안, 요일(매일/주말만)
// - 바뀔 때만(run): 좋은 날이 이어지는 구간은 처음 한 번만. 새 구간이 생기거나, 알린 날이 나빠지면 그때만
// - 매일 아침(daily): 좋은 날이 있으면 매일 한 번 요약
// - 장소마다 아침에 1건. 사람마다 하루에 한 번(last_run). 늦게 돌아도(깃허브 예약은 늦기도 함) 그날 안이면 보낸다
// - 날짜 지정이 끝나면: 멈춤(stop) 또는 평소처럼 앞으로 7일(keep)
// - 주말 브리핑: 사람마다 정한 요일·시간에 1건(걸어 둔 곳 전부의 토·일), 누르면 알림 창의 주말 브리핑
// 필요한 저장소 비밀값: CRON_SECRET(사이트와 같은 값) · VAPID_PUBLIC · VAPID_PRIVATE. 없으면 아무것도 하지 않고 끝난다.
import webpush from 'web-push';

const SITE = process.env.SITE || 'https://gonogo.kr';
const { CRON_SECRET, VAPID_PUBLIC, VAPID_PRIVATE } = process.env;
const RULE = '1225';   // 판정 기준 판(12-25 활동마다 기준을 나눔). 기준을 바꾸면 이 값도 바꾼다: 첫날은 '날씨가 바뀐 것'이 아니라 '기준이 바뀐 것'이라 바뀜 알림을 보내지 않고 새 판정만 기억해 둔다
const DRY = process.env.DRY === '1';   // 1이면 보내지도 기록하지도 않고 글만 찍는다(시험용)
if (!CRON_SECRET || !VAPID_PUBLIC || !VAPID_PRIVATE) { console.log('비밀값이 없어 알림을 건너뜁니다'); process.exit(0); }
webpush.setVapidDetails(`${SITE}/`, VAPID_PUBLIC, VAPID_PRIVATE);

const H = { 'x-cron': CRON_SECRET, 'content-type': 'application/json', 'user-agent': 'gonogo-alerts' };
// 12-26 07:41 서버가 잠깐 503 을 내 그 회차 알림이 통째로 안 나감 → 20초·60초·120초 쉬고 다시(읽기만 하는 요청이라 여러 번 불러도 안전)
const getJobs = async () => { for (let k = 0; ; k++) { let st = 0; try { const r = await fetch(`${SITE}/api/push/jobs`, { headers: H }); if (r.ok) return await r.json(); st = r.status; } catch (e) { st = e.message; } if (k > 2 || st === 401 || st === 403) throw new Error(`jobs ${st}`); console.log(`알림 목록 받기 실패 ${st}, 다시 시도 ${k + 1}`); await new Promise(r => setTimeout(r, [20, 60, 120][k] * 1000)); } };
const jobs = await getJobs();
const { alerts = [], prefs = [], subs = [] } = jobs;
console.log(`알림 ${alerts.length}개, 기기 ${subs.length}개`);
if (!alerts.length) process.exit(0);

// ---------- 사람별 지금 현지 시각 ----------
const DEF = { hour: 7, tz: 'Asia/Seoul', brief: 1, brief_dow: 4, brief_hour: 20 };
const prefOf = new Map(prefs.map(p => [p.uid, p]));
const localNow = tz => {
  let parts; try { parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(new Date()); }
  catch { parts = new Intl.DateTimeFormat('en-CA', { timeZone: DEF.tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(new Date()); }
  const g = t => parts.find(x => x.type === t)?.value;
  return { date: `${g('year')}-${g('month')}-${g('day')}`, hour: +g('hour'), dow: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(g('weekday')) };
};
const byUid = new Map(); for (const a of alerts) { if (!byUid.has(a.uid)) byUid.set(a.uid, []); byUid.get(a.uid).push(a); }
const due = [];   // { uid, list, pr, now, daily, brief }
for (const [uid, list] of byUid) {
  const p = { ...DEF, ...(prefOf.get(uid) || {}) }; p.tz = p.tz || DEF.tz;
  const n = localNow(p.tz);
  const daily = n.hour >= p.hour && p.last_run !== n.date;
  const brief = !!p.brief && n.dow === p.brief_dow && n.hour >= p.brief_hour && p.brief_last !== n.date;
  if (daily || brief) due.push({ uid, list, pr: p, now: n, daily, brief });
}
console.log(`지금 받을 사람 ${due.length}명`);
if (!due.length) process.exit(0);

// ---------- 판정(같은 장소·종목·실력은 한 번만) ----------
const { default: puppeteer } = await import('puppeteer-core');
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-gpu'] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(() => { try { localStorage.setItem('ac:nostat', '1'); localStorage.setItem('ac:welcomed', '1'); localStorage.setItem('ac:toured', '1'); } catch { /* */ } });
await page.goto(`${SITE}/?nostat=1#/mine`, { waitUntil: 'domcontentloaded', timeout: 90e3 });
await page.waitForFunction(() => typeof window.__gonogoJudge === 'function', { timeout: 90e3 });
const cache = new Map();
const judge = async (place, act, skill) => {
  const k = `${place}|${act}|${skill}`;
  if (!cache.has(k)) {
    let r = null;
    try { r = await page.evaluate((p, a, s) => window.__gonogoJudge(p, a, s, 7), place, act, skill); } catch (e) { console.log('판정 실패', k, e.message); }
    cache.set(k, r);
  }
  return cache.get(k);
};

// ---------- 글 ----------
const dayOf = k => { const [y, m, d] = String(k).split('-').map(Number); return Date.UTC(y, m - 1, d); };
const keyOf = ms => { const d = new Date(ms); return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`; };
const wdOf = k => new Date(dayOf(k)).getUTCDay();
const T = {
  ko: { was: w => `어제 ${w}`, today: '오늘', tomorrow: '내일', wd: [...'일월화수목금토'], day: (k, w) => `${new Date(dayOf(k)).getUTCDate()}일(${w})`, at: (f, t) => `${f}~${t}시`, lv: ['GO', 'GO', '주의', 'NO-GO'], shut: '휴무', to: '~', became: (d, w) => `${d} ${w}로 바뀌었습니다`, moved: (d, a, b) => `${d} ${a}에서 ${b}로 바뀌었습니다`, sat: '토', sun: '일',
    brief: (n, g) => `이번 주말 걸어 둔 ${n}곳 중 ${g}곳이 GO입니다`, briefNone: n => `이번 주말 걸어 둔 ${n}곳 모두 GO인 날이 없습니다`, briefT: '주말 브리핑', ended: '날짜가 지나 알림을 멈췄습니다', keep: '날짜가 지나 앞으로 7일 알림으로 바꿨습니다' },
  en: { was: w => `was ${w}`, today: 'Today', tomorrow: 'Tomorrow', wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], day: (k, w) => `${w} ${new Date(dayOf(k)).getUTCDate()}`, at: (f, t) => `${f}:00–${t}:00`, lv: ['GO', 'GO', 'Caution', 'NO-GO'], shut: 'closed', to: '–', became: (d, w) => `${d} is now ${w}`, moved: (d, a, b) => `${d}: ${a} → ${b}`, sat: 'Sat', sun: 'Sun',
    brief: (n, g) => `This weekend: ${g} of your ${n} places are GO`, briefNone: n => `This weekend: none of your ${n} places are GO`, briefT: 'Weekend briefing', ended: 'The dates have passed, so this alert is paused', keep: 'The dates have passed, so this alert now watches the next 7 days' },
  ja: { was: w => `昨日は${w}`, today: '今日', tomorrow: '明日', wd: [...'日月火水木金土'], day: (k, w) => `${new Date(dayOf(k)).getUTCDate()}日(${w})`, at: (f, t) => `${f}〜${t}時`, lv: ['GO', 'GO', '注意', 'NO-GO'], shut: '休業', to: '〜', became: (d, w) => `${d}は${w}に変わりました`, moved: (d, a, b) => `${d}は${a}から${b}に変わりました`, sat: '土', sun: '日',
    brief: (n, g) => `今週末、登録した${n}か所のうち${g}か所がGOです`, briefNone: n => `今週末、登録した${n}か所はどこもGOの日がありません`, briefT: '週末ブリーフィング', ended: '日付が過ぎたため通知を止めました', keep: '日付が過ぎたため、今後7日間の通知に切り替えました' },
  zh: { was: w => `昨天${w}`, today: '今天', tomorrow: '明天', wd: [...'日一二三四五六'], day: (k, w) => `${new Date(dayOf(k)).getUTCDate()}日(周${w})`, at: (f, t) => `${f}–${t}时`, lv: ['GO', 'GO', '注意', 'NO-GO'], shut: '休息', to: '–', became: (d, w) => `${d}变为${w}`, moved: (d, a, b) => `${d}由${a}变为${b}`, sat: '六', sun: '日',
    brief: (n, g) => `本周末，你关注的${n}个地点中有${g}个为GO`, briefNone: n => `本周末，你关注的${n}个地点都没有GO的日子`, briefT: '周末简报', ended: '日期已过，提醒已暂停', keep: '日期已过，已改为未来7天提醒' },
  es: { was: w => `antes ${w}`, today: 'Hoy', tomorrow: 'Mañana', wd: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], day: (k, w) => `${w} ${new Date(dayOf(k)).getUTCDate()}`, at: (f, t) => `${f}:00–${t}:00`, lv: ['GO', 'GO', 'Precaución', 'NO-GO'], shut: 'cerrado', to: '–', became: (d, w) => `${d} pasa a ${w}`, moved: (d, a, b) => `${d}: de ${a} a ${b}`, sat: 'sáb', sun: 'dom',
    brief: (n, g) => `Este fin de semana: ${g} de sus ${n} lugares están en GO`, briefNone: n => `Este fin de semana: ninguno de sus ${n} lugares está en GO`, briefT: 'Resumen del fin de semana', ended: 'Las fechas ya pasaron; esta alerta se ha pausado', keep: 'Las fechas ya pasaron; esta alerta vigila ahora los próximos 7 días' },
};
const Lof = a => T[a.lang] || T.en;
const dname = (L, k, today) => dayOf(k) === dayOf(today) ? L.today : dayOf(k) === dayOf(today) + 864e5 ? L.tomorrow : L.day(k, L.wd[wdOf(k)]);
const wordOf = (L, a, d) => L.lv[d.level] ?? L.shut;   // 12-23: 어디서나 GO·주의·NO-GO 셋(0·1은 둘 다 GO)
const cls = l => (l == null ? '' : Math.max(1, +l));
const urlOf = a => (/^w[0-9a-f]{8}$/.test(a.place) ? `${SITE}/#/w/${a.place}` : `${SITE}/#/detail/${encodeURIComponent(a.place)}/${a.act}`);
const lvOf = a => (a.lv ? String(a.lv).split(',').map(Number) : (+a.lvl === 0 ? [0] : [0, 1]));

// 연속된 날끼리 묶기
const runsOf = list => { const out = []; for (const d of list) { const last = out[out.length - 1]; if (last && dayOf(d.key) - dayOf(last[last.length - 1].key) === 864e5) last.push(d); else out.push([d]); } return out; };
const runText = (L, a, run, today, offset) => {
  const hh = ms => new Date(ms + (offset || 0) * 1000).getUTCHours();
  if (run.length === 1) { const d = run[0]; return `${dname(L, d.key, today)} ${wordOf(L, a, d)}${d.from ? ` · ${L.at(hh(d.from), hh(d.to))}` : ''}`; }
  const same = run.every(d => cls(d.level) === cls(run[0].level));
  const w = same ? wordOf(L, a, run[0]) : [...new Set(run.map(d => L.lv[d.level]))].join('·');
  return `${dname(L, run[0].key, today)}${L.to}${dname(L, run[run.length - 1].key, today)} ${w}`;
};

const sendTo = async (uid, payload) => {
  let any = false;
  for (const s of subsOf.get(uid) || []) {
    if (DRY) { any = true; continue; }
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 6 * 3600 }); any = true; }
    catch (e) { if ([404, 410].includes(e.statusCode)) gone.add(s.endpoint); else console.log('보내기 실패', e.statusCode || e.message); }
  }
  return any;
};
const subsOf = new Map(); for (const s of subs) { if (!subsOf.has(s.uid)) subsOf.set(s.uid, []); subsOf.get(s.uid).push(s); }
const upd = [], runs = [], notes = [], gone = new Set();
let pushed = 0;

for (const u of due) {
  // ----- 장소별 아침 알림 -----
  if (u.daily) {
    for (const a of u.list) {
      const r = await judge(a.place, a.act, a.skill);
      if (!r?.days?.length) continue;
      const L = Lof(a), today = r.days[0].key, t0 = dayOf(today);
      // 날짜 지정이 끝났으면
      if (a.d_to && dayOf(a.d_to) < t0) {
        upd.push(a.after_end === 'keep' ? { id: a.id, keep: 1 } : { id: a.id, stop: 1 });
        notes.push({ uid: a.uid, kind: 'info', title: r.name, body: a.after_end === 'keep' ? L.keep : L.ended, url: urlOf(a) });
        continue;
      }
      const pick = a.dates ? new Set(String(a.dates).split(',').map(dayOf)) : null;   // 고른 날짜들(떨어진 날 가능)
      const inWin = d => (pick ? pick.has(dayOf(d.key)) : a.d_from ? dayOf(d.key) >= dayOf(a.d_from) && dayOf(d.key) <= dayOf(a.d_to) : (dayOf(d.key) - t0) / 864e5 < (a.ahead || 7));
      const win = r.days.filter(d => inWin(d) && (a.days !== 'weekend' || [0, 6].includes(wdOf(d.key))));
      const lv = lvOf(a), M = win.filter(d => lv.includes(d.level));
      let S = {}; try { S = JSON.parse(a.state || '{}') || {}; } catch { /* */ }
      const rebase = Object.keys(S).length > 0 && S._r !== RULE; delete S._r;
      for (const k of Object.keys(S)) if (dayOf(k) < t0) delete S[k];
      const parts = [];
      if (rebase && !['all', 'daily'].includes(a.mode)) { /* 기준이 바뀐 첫날: 조용히 새로 기억 */ }
      else if (a.mode === 'chg') {   // 12-23: 바뀔 때마다(좋아져도 나빠져도). 처음 예보에 들어온 날은 첫 판정을 묶어서 한 번
        const D = win.filter(d => d.level != null), first = D.filter(d => S[d.key] == null);
        for (const d of D) { const was = S[d.key]; if (was != null && cls(was) !== cls(d.level)) parts.push(L.moved(dname(L, d.key, today), L.lv[+was], L.lv[d.level])); }
        const g = []; for (const d of first) { const l = g[g.length - 1]; if (l && cls(l[0].level) === cls(d.level) && dayOf(d.key) - dayOf(l[l.length - 1].key) === 864e5) l.push(d); else g.push([d]); }
        g.forEach(run => parts.push(runText(L, a, run, today, r.offset)));
      } else if (a.mode === 'all') {   // 매일 그날 판정(좋든 나쁘든): 고른 날마다 판정 한 줄, 어제 알린 것과 달라졌으면 그것도
        for (const d of win) { if (d.level == null && !d.off) continue; const was = S[d.key]; parts.push(`${dname(L, d.key, today)} ${wordOf(L, a, d)}${was != null && !rebase && cls(was) !== cls(d.level) ? ` (${L.was(L.lv[+was])})` : ''}`); }
      } else if (a.mode === 'daily') { runsOf(M).forEach(run => parts.push(runText(L, a, run, today, r.offset))); }
      else {
        for (const run of runsOf(M)) if (!run.some(d => d.key in S)) parts.push(runText(L, a, run, today, r.offset));   // 이미 알린 구간에 이어 붙은 날은 조용히
        for (const k of Object.keys(S)) { if (M.some(d => d.key === k)) continue; const d = win.find(x => x.key === k); if (d && (d.level != null || d.off)) parts.push(L.became(dname(L, k, today), wordOf(L, a, d))); }
      }
      const next = {}; for (const d of (['all', 'chg'].includes(a.mode) ? win.filter(x => x.level != null) : M)) next[d.key] = d.level; next._r = RULE;
      if (!parts.length) { upd.push({ id: a.id, state: next }); continue; }
      const body = parts.slice(0, 4).join(' · ') + (parts.length > 4 ? ' …' : '');
      /* 12-25: 알림함 카드에 이유 한 줄. 여러 날이면 맨 앞에 적은 날의 것. 화면에서 고른 언어로 바꿔 보이고, 폰 알림에는 한국어일 때만 붙임 */
      const whyD = win.find(d => d.why && parts[0].startsWith(dname(L, d.key, today))), why = whyD?.why || '';
      const url = urlOf(a);
      if (DRY) console.log('[알림]', u.uid, r.name, '|', body, '|', why);
      if (await sendTo(a.uid, { title: r.name, body: why && L === T.ko && parts.length === 1 ? `${body}\n${why}` : body, url, tag: `gonogo-${a.id}` })) pushed++;
      notes.push({ uid: a.uid, kind: 'alert', title: r.name, body: parts.join(' · ') + (why ? ` ¶ ${why}` : ''), url });
      upd.push({ id: a.id, state: next, sent: today });
    }
    runs.push({ uid: u.uid, date: u.now.date });
  }
  // ----- 주말 브리핑 -----
  if (u.brief) {
    const L = Lof(u.list[0]); let n = 0; const good = [];
    for (const a of u.list) {
      const r = await judge(a.place, a.act, a.skill); if (!r?.days?.length) continue;
      const t0 = dayOf(r.days[0].key), dw = wdOf(r.days[0].key);
      const sat = keyOf(dw === 0 ? t0 - 864e5 : t0 + (6 - dw) * 864e5), sun = keyOf(dayOf(sat) + 864e5);   // 일요일에 보면 어제·오늘
      const lv = lvOf(a); n++;
      const hit = [sat, sun].map(k => r.days.find(d => d.key === k)).filter(d => d && lv.includes(d.level));
      if (hit.length) good.push(`${r.name} ${hit.map(d => `${wdOf(d.key) === 6 ? L.sat : L.sun} ${wordOf(L, a, d)}`).join(', ')}`);
    }
    if (n) {
      const head = good.length ? L.brief(n, good.length) : L.briefNone(n);
      const body = good.length ? `${head} · ${good.slice(0, 2).join(' · ')}${good.length > 2 ? ' …' : ''}` : head;
      const url = `${SITE}/#/alerts/brief`;
      if (DRY) console.log('[브리핑]', u.uid, body);
      if (await sendTo(u.uid, { title: L.briefT, body, url, tag: 'gonogo-brief' })) pushed++;
      notes.push({ uid: u.uid, kind: 'brief', title: L.briefT, body: good.length ? `${head} · ${good.join(' · ')}` : head, url });
    }
    runs.push({ uid: u.uid, date: u.now.date, brief: 1 });
  }
}
await browser.close();
console.log(`보냄 ${pushed}, 알림함 ${notes.length}, 사라진 기기 ${gone.size}`);
if (!DRY && (upd.length || runs.length || notes.length || gone.size)) {
  const r = await fetch(`${SITE}/api/push/jobs`, { method: 'POST', headers: H, body: JSON.stringify({ upd, runs, notes, gone: [...gone] }) });
  console.log('기록', r.status);
}

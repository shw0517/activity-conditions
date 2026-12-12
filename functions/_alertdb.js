// 알림 기준(12-13) 표 준비: 처음 부르면 빠진 칸·표를 만든다(한 번 확인하면 이 워커가 살아 있는 동안 다시 안 본다)
let ready = null;
const COLS = [['lv', 'TEXT'], ['mode', 'TEXT'], ['ahead', 'INTEGER'], ['d_from', 'TEXT'], ['d_to', 'TEXT'], ['after_end', 'TEXT'], ['state', 'TEXT'], ['paused', 'INTEGER DEFAULT 0'], ['dates', 'TEXT']];
export function ensureAlertDb(env) {
  if (!env.DB) return Promise.resolve();
  return (ready ||= (async () => {
    const db = env.DB;
    const { results } = await db.prepare('PRAGMA table_info(alerts)').all();
    const have = new Set(results.map(r => r.name));
    for (const [c, t] of COLS) if (!have.has(c)) await db.prepare(`ALTER TABLE alerts ADD COLUMN ${c} ${t}`).run().catch(() => {});
    await db.prepare('CREATE TABLE IF NOT EXISTS alert_prefs (uid INTEGER PRIMARY KEY, hour INTEGER DEFAULT 7, tz TEXT, brief INTEGER DEFAULT 1, brief_dow INTEGER DEFAULT 4, brief_hour INTEGER DEFAULT 20, last_run TEXT, brief_last TEXT)').run();
    await db.prepare('CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, created INTEGER NOT NULL, kind TEXT, title TEXT, body TEXT, url TEXT, seen INTEGER DEFAULT 0)').run();
    await db.prepare('CREATE INDEX IF NOT EXISTS notes_uid ON notes (uid, created)').run();
  })().catch(e => { ready = null; throw e; }));
}
export const PREF_DEF = { hour: 7, tz: 'Asia/Seoul', brief: 1, brief_dow: 4, brief_hour: 20 };
export async function prefsOf(env, uid) {
  const r = await env.DB.prepare('SELECT hour, tz, brief, brief_dow, brief_hour FROM alert_prefs WHERE uid=?').bind(uid).first();
  return { ...PREF_DEF, ...(r || {}), tz: r?.tz || PREF_DEF.tz };
}

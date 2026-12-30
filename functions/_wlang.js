// 외국어 장소 화면 /en|ja|zh|es/w/<장소 id> (12-26). 한국어 화면(w/[[path]].js placePage)과 같은 모양·같은 판정 글자. 정식 주소는 getgonogo.com/<언어>/w/<id>.
// 번역이 있는 것만 싣는다: 이름·한 줄 소개·판정·시즌·운영 시간·사진·가까운 곳. '어떤 곳인가요'의 이야기는 한국어뿐이라 싣지 않음. 이름이나 소개가 없으면 앱으로 넘김(302).
// 색인 여부·언어 짝은 _wl.js(lang.json). 읽는 것은 자료 파일과 R2 판정뿐, D1 은 읽지 않음.
import { CSS, LOGO, esc, ld, eventLd, km, thumb, getJSON, preAll } from './w/[[path]].js';
import { shutOn, shutWord, seasonHard, inSeason } from '../js/engine/shut.js';
import { tzAt, offAt } from './_tz.js';
import { offsetFor } from './_wxlib.js';
import { HL, HAN, urlOf, langIdx, altLinks, nameOf, lineOf } from './_wl.js';

const SUB = {   // 종류 이름: [en, ja, zh, es]
  freedive: ['Freediving', 'フリーダイビング', '自由潜水', 'Apnea'], scuba: ['Scuba diving', 'スキューバダイビング', '水肺潜水', 'Buceo'], snorkel: ['Snorkeling', 'シュノーケリング', '浮潜', 'Snorkel'], surf: ['Surfing', 'サーフィン', '冲浪', 'Surf'],
  paddle: ['Kayaking & paddleboarding', 'カヤック・SUP', '皮划艇·桨板', 'Kayak y paddle surf'], raft: ['Rafting', 'ラフティング', '漂流', 'Rafting'], whale: ['Whales & dolphins', 'クジラ・イルカ', '鲸鱼·海豚', 'Ballenas y delfines'], fish: ['Fishing', '釣り', '钓鱼', 'Pesca'],
  boat: ['Boat trips', 'ボート・遊覧船', '游船', 'Paseos en barco'], swim: ['Beaches & swimming', 'ビーチ・水遊び', '海滩·戏水', 'Playas y baño'], aurora: ['Aurora', 'オーロラ', '极光', 'Auroras'], stars: ['Stargazing', '星空観察', '观星', 'Observación de estrellas'],
  paraglide: ['Paragliding', 'パラグライダー', '滑翔伞', 'Parapente'], skydive: ['Skydiving', 'スカイダイビング', '跳伞', 'Paracaidismo'], balloon: ['Hot air balloons', '熱気球', '热气球', 'Globos aerostáticos'], flight: ['Light aircraft & helicopters', '軽飛行機・ヘリコプター', '小型飞机·直升机', 'Avionetas y helicópteros'],
  climb: ['Climbing', 'クライミング', '攀登', 'Escalada'], ski: ['Skiing & snow', 'スキー・雪', '滑雪·玩雪', 'Esquí y nieve'], glacier: ['Glaciers', '氷河', '冰川', 'Glaciares'], cave: ['Caves', '洞窟', '洞穴', 'Cuevas'], bike: ['Cycling', 'サイクリング', '骑行', 'Ciclismo'],
  zip: ['Cable cars & zip lines', 'ロープウェイ・ジップライン', '缆车·滑索', 'Teleféricos y tirolinas'], safari: ['Safari', 'サファリ', '野生动物观赏', 'Safari'], horse: ['Horse riding', '乗馬', '骑马', 'Paseos a caballo'], camp: ['Camping', 'キャンプ', '露营', 'Camping'], spring: ['Hot springs', '温泉', '温泉', 'Aguas termales'],
  hike: ['Hiking', 'ハイキング', '徒步', 'Senderismo'], culture: ['Cultural experiences', '文化体験', '文化体验', 'Experiencias culturales'], sunset: ['Sunrise & sunset', '日の出・日の入り', '日出·日落', 'Amanecer y atardecer'], waterfall: ['Waterfalls', '滝', '瀑布', 'Cascadas'], flower: ['Flowers & autumn colors', '花・紅葉', '赏花·红叶', 'Flores y colores de otoño'],
  view: ['Views & scenery', '眺望・景色', '观景·风光', 'Vistas y paisajes'], coast: ['Coast', '海岸', '海岸', 'Costa'], mountain: ['Mountains', '山', '山岳', 'Montaña'], city: ['Cityscapes', '街の風景', '城市风光', 'Paisaje urbano'], event: ['Festivals & events', '祭り・イベント', '节庆·活动', 'Fiestas y eventos'],
  museum: ['Museums & galleries', '博物館・美術館', '博物馆·美术馆', 'Museos y galerías'], religion: ['Temples & churches', '寺社・教会', '寺庙·教堂', 'Templos e iglesias'], castle: ['Castles & palaces', '城・宮殿', '城堡·宫殿', 'Castillos y palacios'], ruin: ['Historic sites', '遺跡', '历史遗迹', 'Sitios históricos'],
  oldtown: ['Old towns', '古い町並み', '老街·古镇', 'Cascos antiguos'], landmark: ['Landmarks', 'ランドマーク', '地标建筑', 'Monumentos emblemáticos'], park: ['Parks & gardens', '公園・庭園', '公园·花园', 'Parques y jardines'], zoo: ['Zoos & aquariums', '動物園・水族館', '动物园·水族馆', 'Zoos y acuarios'], theme: ['Theme parks', 'テーマパーク', '主题乐园', 'Parques temáticos'],
};
const COL = { g: 'go', i: 'go', h: 'cau', x: 'nog', s: 'off', c: 'off', n: 'off', z: 'off' };
/* 화면 문구. 판정 말은 앱 사전(data/i18n/<언어>.json)의 '주의·시즌 밖·휴무' 와 같은 말.
   ttl 제목(시즌이 있을 때·없을 때), sea 시즌 글, md 달·날, row 표 이름 [시간·휴무·요금·예약·주소] */
const T = {
  en: {
    i: 0, loc: 'en-US', menu: ['Find', 'Explore', 'Map', 'My trips', 'My info'], home: 'GONOGO home', nav: 'Menu',
    at: ['Today', 'Tomorrow', 'Right now'], v: { g: 'GO', i: 'GO', h: 'Caution', x: 'NO-GO', s: 'Out of season', c: 'Closed', n: 'Not on now', z: 'Not accessible' }, wait: 'No forecast',
    say: { g: 'Good weather to go.', i: 'It’s indoors, so you can go in any weather.', h: 'You can go, but take care.', x: 'Better to pick another day.', c: 'It’s closed on this day.', n: 'The event isn’t on right now.', z: 'It’s closed for now.' },
    wk: n => (n === 7 ? 'All of the next 7 days are GO.' : `${n} of the next 7 days ${n === 1 ? 'is' : 'are'} GO.`), nx: d => `The next GO is ${d}.`, none: 'There are no GO days in the next 7 days.', sea: r => `The season is ${r}.`, seaH: r => `Season: ${r}`, seaN: m => `${m} is out of season, so we don’t call it GO even in good weather.`,
    ttl: (n, s) => (s ? `${n}: weather and best season` : `${n}: weather today and this week`), dsc: w => `${w}: a 7-day weather outlook with a GO, Caution or NO-GO verdict for each day.`, shut: n => `${n} is closed for now`,
    days: 'Verdict by day', local: 'Dates are local to the place.', app: 'See hourly weather and the reasons', app0: 'See the weather and verdict', about: 'About this place', hrs: 'Hours and prices', bef: 'Before you go', row: ['Hours', 'Closed', 'Price', 'Booking', 'Address', 'Good to know'], rs: ['Booking required', 'Booking recommended', 'No booking needed'],
    book: 'Booking page', off: 'Official site', ck: d => `Checked on ${d}. `, chg: 'Details can change, so check the official site before you go.', pics: 'Photos', near: 'Nearby places', in1: 'Within 1 km', src: 'Place source', ph: i => `Photo ${i} source`, unk: 'Unknown author',
    foot: ['Verdicts are calculated from forecasts and are for reference only. For safety, follow local guidance.', 'Forecast data: ECMWF (CC BY 4.0); Korea Meteorological Administration for Korea. Some place names: GeoNames (CC BY 4.0)'], gone: ['This place could not be found.', 'Go to GONOGO'], sep: ', ',
  },
  ja: {
    i: 1, loc: 'ja', menu: ['探す', '見て回る', '地図', 'マイトリップ', 'マイ情報'], home: 'GONOGO トップへ', nav: 'メニュー',
    at: ['今日は', '明日は', '現在'], v: { g: 'GO', i: 'GO', h: '注意', x: 'NO-GO', s: 'シーズン外', c: '休み', n: '期間外', z: '立入不可' }, wait: '予報前',
    say: { g: 'お出かけによい天気です。', i: '屋内なので、天気に関係なく行けます。', h: '行けますが、注意が必要な天気です。', x: '別の日にするのがおすすめです。', c: 'この日は休みです。', n: '今は開催期間ではありません。', z: '現在は閉鎖されています。' },
    wk: n => (n === 7 ? 'これから7日間は毎日GOです。' : `これから7日間のうち${n}日がGOです。`), nx: d => `次のGOは${d}です。`, none: 'これから7日間にGOの日はありません。', sea: r => `シーズンは${r}です。`, seaH: r => `シーズンは${r}です`, seaN: m => `${m}はシーズン外のため、天気がよくてもGOにはしません。`,
    ttl: (n, s) => (s ? `${n}の天気とベストシーズン` : `${n}の天気 今日と今週`), dsc: w => `${w}の7日間の天気を、日ごとにGO・注意・NO-GOで判定しています。`, shut: n => `${n}は現在閉鎖中`,
    days: '日ごとの判定', local: '日付は現地の日付です。', app: '時間ごとの天気と判定の理由を見る', app0: '天気と判定を見る', about: 'どんなところ？', hrs: '営業時間と料金', bef: '行く前に', row: ['営業時間', '休み', '料金', '予約', '住所', '知っておきたいこと'], rs: ['予約が必要です', '予約がおすすめです', '予約なしで行けます'],
    book: '予約ページ', off: '公式サイト', ck: d => `${d}に確認しました。`, chg: '変更されることがあるため、行く前に公式の案内をご確認ください。', pics: '写真', near: '近くの場所', in1: '1km以内', src: '場所データの出典', ph: i => `写真${i}の出典`, unk: '作者不明',
    foot: ['判定は予報から計算した参考情報です。安全については現地の案内に従ってください。', '天気予報: ECMWF(CC BY 4.0)、韓国は韓国気象庁。一部の地名: GeoNames(CC BY 4.0)'], gone: ['お探しの場所が見つかりません。', 'GONOGOを開く'], sep: '、',
  },
  zh: {
    i: 2, loc: 'zh-CN', menu: ['查找', '游览', '地图', '我的行程', '我的信息'], home: '返回GONOGO首页', nav: '菜单',
    at: ['今天', '明天', '目前'], v: { g: 'GO', i: 'GO', h: '谨慎', x: 'NO-GO', s: '非适合季节', c: '休息', n: '不在活动期间', z: '无法前往' }, wait: '暂无预报',
    say: { g: '天气适合前往。', i: '在室内，不受天气影响。', h: '可以前往，但请多加注意。', x: '建议改天再去。', c: '当天休息。', n: '目前不在活动期间。', z: '目前关闭。' },
    wk: n => (n === 7 ? '未来7天每天都是GO。' : `未来7天中有${n}天为GO。`), nx: d => `下一个GO是${d}。`, none: '未来7天内没有GO的日子。', sea: r => `适合季节为${r}。`, seaH: r => `适合季节：${r}`, seaN: m => `${m}不在适合季节内，即使天气好也不会判为GO。`,
    ttl: (n, s) => (s ? `${n}天气与最佳季节` : `${n}天气：今天和本周`), dsc: w => `${w}未来7天的天气，逐日给出GO、谨慎或NO-GO判定。`, shut: n => `${n}目前关闭`,
    days: '逐日判定', local: '日期为当地日期。', app: '查看逐时天气和判定理由', app0: '查看天气和判定', about: '这是什么地方', hrs: '营业时间和费用', bef: '出发前', row: ['营业时间', '休息', '费用', '预约', '地址', '行前须知'], rs: ['需要预约', '建议预约', '无需预约'],
    book: '预约页面', off: '官方网站', ck: d => `${d}确认。`, chg: '信息可能有变，出发前请查看官方说明。', pics: '照片', near: '附近的地点', in1: '1公里内', src: '地点资料来源', ph: i => `照片${i}来源`, unk: '作者不详',
    foot: ['判定根据天气预报计算，仅供参考。安全事项请遵循现场指引。', '天气预报：ECMWF（CC BY 4.0），韩国为韩国气象厅。部分地名：GeoNames（CC BY 4.0）'], gone: ['找不到该地点。', '前往GONOGO'], sep: '，',
  },
  es: {
    i: 3, loc: 'es', menu: ['Buscar', 'Explorar', 'Mapa', 'Mis viajes', 'Mi información'], home: 'Inicio de GONOGO', nav: 'Menú',
    at: ['Hoy', 'Mañana', 'Ahora'], v: { g: 'GO', i: 'GO', h: 'Con precaución', x: 'NO-GO', s: 'Fuera de temporada', c: 'Cerrado', n: 'Fuera de fechas', z: 'Sin acceso' }, wait: 'Sin pronóstico',
    say: { g: 'Hace buen tiempo para ir.', i: 'Es un lugar cubierto, así que puedes ir haga el tiempo que haga.', h: 'Se puede ir, pero con cuidado.', x: 'Mejor elige otro día.', c: 'Ese día está cerrado.', n: 'El evento no se celebra en estas fechas.', z: 'Está cerrado por ahora.' },
    wk: n => (n === 7 ? 'Los próximos 7 días son GO.' : `${n} de los próximos 7 días ${n === 1 ? 'es' : 'son'} GO.`), nx: d => `El próximo GO es el ${d}.`, none: 'No hay ningún día GO en los próximos 7 días.', sea: r => `La temporada es ${r}.`, seaH: r => `Temporada: ${r}`, seaN: m => `${m} queda fuera de temporada, así que no lo marcamos como GO aunque haga buen tiempo.`,
    ttl: (n, s) => (s ? `${n}: tiempo y mejor temporada` : `${n}: tiempo hoy y esta semana`), dsc: w => `${w}: pronóstico a 7 días con un veredicto para cada día (GO, Con precaución o NO-GO).`, shut: n => `${n}: cerrado por ahora`,
    days: 'Veredicto por día', local: 'Las fechas son las del lugar.', app: 'Ver el tiempo por horas y los motivos', app0: 'Ver el tiempo y el veredicto', about: 'Sobre este lugar', hrs: 'Horario y precios', bef: 'Antes de ir', row: ['Horario', 'Cierre', 'Precio', 'Reserva', 'Dirección', 'Conviene saber'], rs: ['Hay que reservar', 'Se recomienda reservar', 'No hace falta reservar'],
    book: 'Página de reservas', off: 'Sitio oficial', ck: d => `Comprobado el ${d}. `, chg: 'Los datos pueden cambiar; consulta la web oficial antes de ir.', pics: 'Fotos', near: 'Lugares cercanos', in1: 'A menos de 1 km', src: 'Fuente del lugar', ph: i => `Fuente de la foto ${i}`, unk: 'Autor desconocido',
    foot: ['Los veredictos se calculan a partir de pronósticos y son solo orientativos. Por seguridad, sigue las indicaciones del lugar.', 'Pronóstico: ECMWF (CC BY 4.0); en Corea, la Administración Meteorológica de Corea. Algunos topónimos: GeoNames (CC BY 4.0)'], gone: ['No encontramos este lugar.', 'Ir a GONOGO'], sep: ', ',
  },
};
const ICON = ['magnifying-glass', 'squares-four', 'map-trifold', 'suitcase-rolling', 'user-circle'], HREF = ['', 'acts', 'm', 'trips', 'settings'];
const D8 = d => new Date(d + 'T12:00:00Z'), fmt = (loc, o, d) => new Intl.DateTimeFormat(loc, { timeZone: 'UTC', ...o }).format(D8(d));
const cap = s => s.replace(/^\p{Ll}/u, c => c.toUpperCase());
const month = (l, m) => (l === 'ja' || l === 'zh' ? `${m}月` : fmt(T[l].loc, { month: 'long' }, `2026-${String(m).padStart(2, '0')}-10`));
// 달 묶음: [4,5,6,10] → 'April–June, October' · '4〜6月、10月' · 'abril–junio, octubre' (한국어 화면 ranges 와 같은 규칙, 12월과 1월을 이음)
export function rangesL(ms, l) {
  const a = [...new Set((ms || []).filter(x => x >= 1 && x <= 12))].sort((x, y) => x - y), g = []; if (!a.length) return '';
  for (const x of a) { const e = g[g.length - 1]; if (e && e[1] === x - 1) e[1] = x; else g.push([x, x]); }
  if (g.length > 1 && g[0][0] === 1 && g[g.length - 1][1] === 12) { const e = g.pop(); g[0][0] = e[0]; g.push(g.shift()); }
  const z = l === 'ja' ? '〜' : l === 'zh' ? '至' : null;
  return g.map(([s, e]) => (s === e ? month(l, s) : z ? `${s}${l === 'zh' ? '月' : ''}${z}${e}月` : l === 'es' ? `de ${month(l, s)} a ${month(l, e)}` : `${month(l, s)} to ${month(l, e)}`)).join(l === 'zh' || l === 'ja' ? '、' : ', ');
}
// 사진 저작자·사용 조건에 한국어가 있으면: 뜻이 분명한 것만 바꾸고, 못 바꾸는 사진은 싣지 않음(이름 표시는 사용 조건이라 뺄 수 없음)
function credit(h, L) {
  let by = String(h.by || '').trim(), lic = String(h.lic || '').replace(/^[^(]*공공누리.*$/, 'KOGL Type 1').replace(/\s*\([^()]*[가-힣][^()]*\)/g, '').trim();
  if (/^(작가 미상|미상|작자 미상)$/.test(by)) by = L.unk; else if (/^한국관광공사$/.test(by)) by = 'Korea Tourism Organization'; else by = by.replace(/\s*\([^()]*[가-힣][^()]*\)/g, '').trim();
  return HAN.test(by + lic) || (h.by && !by) ? null : [by, lic].filter(Boolean).join(' · ');
}
const link = u => { u = String(u || ''); if (/^\/?img\//.test(u)) return `https://getgonogo.com/${u.replace(/^\//, '')}`; /* 12-26 뮤즈 7차: 우리 서버에 둔 사진(테카포·문섬)이 외국어 화면에서 빈칸이던 것 */ if (!/^https?:\/\//.test(u)) return ''; try { return new URL(u).href; } catch { return ''; } };   // 주소 속 한글은 %xx 로

function page(l, { title, body, id, index, desc, image, extra = '', ix }) {
  const L = T[l], url = urlOf(l, id), d = desc.replace(/\s+/g, ' ').trim();
  return `<!doctype html><html lang="${HL[l]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#ffffff" media="(prefers-color-scheme:light)"><meta name="theme-color" content="#131314" media="(prefers-color-scheme:dark)">
<meta name="robots" content="${index ? 'index,follow,max-image-preview:large' : 'noindex'}"><title>${esc(title)} | GONOGO</title><link rel="canonical" href="${url}">${index ? altLinks(ix, id) : ''}<meta name="description" content="${esc(d)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="GONOGO"><meta property="og:title" content="${esc(title)}"><meta property="og:url" content="${url}"><meta property="og:description" content="${esc(d)}">${image ? `<meta property="og:image" content="${esc(image)}"><meta name="twitter:card" content="summary_large_image">` : ''}
<link rel="icon" href="/img/brand/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/vendor/phosphor/style.css">
<style>${CSS}
${l === 'ja' || l === 'zh' ? `body{font-family:SUITv,${l === 'ja' ? '"Hiragino Sans","Noto Sans JP","Yu Gothic"' : '"PingFang SC","Noto Sans SC","Microsoft YaHei"'},system-ui,sans-serif;word-break:normal;line-break:strict;letter-spacing:0}` : 'body{word-break:normal}'}dl{grid-template-columns:104px minmax(0,1fr)}.btn{white-space:normal;text-align:center;padding:10px 20px;line-height:1.35}</style>${extra}</head><body>
<header class="bar"><a class="logo" href="/${l}/" aria-label="${L.home}">${LOGO}</a><nav class="nav" aria-label="${L.nav}">${L.menu.map((t, i) => `<a href="/${l}/#/${HREF[i]}"><i class="ph ph-${ICON[i]}" aria-hidden="true"></i><span>${t}</span></a>`).join('')}</nav></header>
<main>${body}
<footer class="foot"><p>${L.foot[0]}</p><p>${L.foot[1]}</p></footer></main></body></html>`;
}

let _s = {};   // 언어마다 보충 사전(배포마다 새로)
/* 돌려주는 것: { html, ttl(초) } · { to: 새 id } 합친 곳 · { app: true } 번역이 모자라 앱으로 · null 없는 곳 */
async function placeL(env, req, id, l) {
  const get = u => getJSON(env, req, u), L = T[l], loc = await get(`/data/world/index/loc/${id.slice(1, 3)}.json`), at = loc?.[id];
  if (!at) return null;
  if (at[3]) return { to: at[3] };
  const [cc, zid, no] = at;
  const [list, prCC, dic, sup, ix, pre, WN] = await Promise.all([
    get(`/data/world/pt/${cc}/${zid}.json`), get(`/data/world/prac/${cc}.json`), get(`/data/i18n/names/${l}/${cc}.json`),
    _s[l] || get(`/data/i18n/w_${l}.json`), langIdx(get), preAll(env, req).catch(() => null), get(`/data/nh/warn.json`).catch(() => null),
  ]);
  if (sup) _s[l] = sup;
  const p = (list || []).find(x => x.id === id); if (!p) return null;
  const S = sup || {}, X = dic?.x || {}, tr = s => { s = String(s || '').trim(); const t = S.t?.[s] || X[s] || s; return HAN.test(t) ? '' : t; };
  const name = nameOf(p, l, cc, S, X), line = lineOf(p, l, S, X); if (!name || !line) return { app: true };
  const zn = S.z?.[zid] || '', cn = S.c?.[cc] || '', where = [zn, cn].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i && x !== name);
  // 날짜는 그 장소의 오늘부터. 낮에 가는 곳인데 이미 저녁(18시 뒤)이면 내일 판정부터(한국어 화면과 같은 규칙)
  const now = Date.now() + (p.lon == null ? 9 * 3600 : (offAt(tzAt(p.lat, p.lon)) ?? offsetFor(null, p.lon))) * 1e3, days = Array.from({ length: 7 }, (_, i) => new Date(now + i * 864e5).toISOString().slice(0, 10)), hour = new Date(now).getUTCHours();
  const closed = p.ac?.st === 'closed', ok = pre && no != null && !closed && (pre.h === loc._h || (loc._p && pre.h === loc._p[1] && no < loc._p[0]));
  const V = days.map(d => { const s = closed ? '' : shutOn(p.cx, d); return s ? (shutWord(s) === '휴무' ? 'c' : 'n') : (ok && pre.d[d]?.[no]) || '-'; });
  const night = /stars|aurora|camp|night|firefly/.test([].concat(p.a || []).join()), T0 = hour >= 18 && !night && /[ghx]/.test(V[0]) && /[ghx]/.test(V[1]) ? 1 : 0, k = closed ? 'z' : V[T0], big = L.v[k];
  const nx = V.findIndex((x, i) => i > T0 && (x === 'g' || x === 'i')), nGo = V.filter(x => x === 'g' || x === 'i').length, dl = d => fmt(L.loc, { weekday: 'long', month: 'long', day: 'numeric' }, d).replace(',', l === 'es' ? '' : ',');
  const part = (p.m || []).length > 0 && p.m.length < 12, sr = part ? rangesL(p.m, l) : '';
  const say = !big ? [line] : [closed ? tr(p.ac.why).replace(/([^.。!?])$/, `$1${l === 'ja' || l === 'zh' ? '。' : '.'}`) || L.say.z : k === 's' ? (sr ? L.sea(sr) : '') : L.say[k], closed || k === 's' || k === 'i' ? '' : k === 'g' ? L.wk(nGo) : nx > 0 ? L.nx(dl(days[nx])) : /[^cn]/.test(V.join('')) ? L.none : ''];
  const app = `/${l}/#/w/${id}`, ph = (p.ph || []).map(h => ({ ...h, cr: credit(h, L) })).filter(h => h.cr != null && h.u), h0 = ph[0];
  const cls = `${COL[k] || ''}${k === 'x' ? ' s2' : String(big).length > 7 || (/[^\x20-\x7e]/.test(big || '') && big.length > 3) ? ' off' : String(big).length > 5 ? ' s2' : ''}`;
  // 저작자 글이 길면(에펠탑 조명 등) 큰 사진 위 판정 글과 겹치므로 사진 위에는 사용 조건만, 저작자 전체는 아래 출처 줄에
  const hero = `<div class="vhero${h0 ? '' : ' nop'}">${h0 ? `<img src="${esc(thumb(link(h0.u), 960))}" alt="${esc(name)}" fetchpriority="high" onerror="this.remove()">` : ''}<div class="vt"><h1>${esc(name)}</h1>${big ? `<p class="vat">${L.at[closed ? 2 : T0]}</p><p class="vgo ${cls}"><span>${big}</span></p>` : ''}<div class="vsay"${big ? '' : ' style="margin-top:8px"'}>${say.filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('')}</div></div>${h0 ? `<span class="cr">${esc(h0.cr.length > 60 ? h0.lic && !HAN.test(h0.lic) ? h0.lic : L.ph(1) : h0.cr)}</span>` : ''}</div>`;
  const sd = (d, i) => `${i < 2 ? L.at[i].replace(/は$/, '') : l === 'ja' || l === 'zh' ? `${+d.slice(5, 7)}/${+d.slice(8)}` : cap(fmt(L.loc, { month: 'short', day: 'numeric' }, d))} ${fmt(L.loc, { weekday: 'short' }, d)}`;
  const wk = V.some(x => x !== '-') ? `<section><h2>${L.days}</h2><p class="sub">${L.local}</p><div class="vds">${days.map((d, i) => `<div><small>${esc(sd(d, i))}</small><span class="vw ${COL[V[i]] || 'off'}">${L.v[V[i]] || L.wait}</span></div>`).join('')}</div><div class="bts"><a class="btn" href="${app}">${L.app}</a></div></section>` : `<div class="bts"><a class="btn" href="${app}">${L.app0}</a></div>`;
  const intro = `<section><h2>${L.about}</h2><div class="intro"><p>${esc(line)}</p></div></section>`;
  const mo = +days[0].slice(5, 7), season = part ? `<section><h2>${esc(L.seaH(sr))}</h2><div class="sm">${Array.from({ length: 12 }, (_, i) => `<span${p.m.includes(i + 1) ? ' class="in"' : ''}><i></i>${i + 1}</span>`).join('')}</div>${seasonHard(p.a, p.n) && inSeason(p.m, mo) === 2 ? `<p class="note">${esc(L.seaN(cap(month(l, mo))))}</p>` : ''}</section>` : '';
  // 운영 시간 표: 번역이 있는 칸만. 주소는 현지 글자 그대로(한국 장소의 한글 주소 포함), 한국어 설명이 섞인 외국 주소는 뺌
  const pr = prCC?.[id], RS = { 필요: 0, 권장: 1, 불필요: 2, '필요 없음': 2 }, ad = pr?.ad ? tr(pr.ad) || (cc === 'KR' ? pr.ad : '') : '';
  const rows = pr ? [pr.h, closed ? '' : pr.off, pr.fee, null, ad, pr.nt].map((x, i) => [L.row[i], i === 3 ? (RS[pr.rsv] != null ? L.rs[RS[pr.rsv]] : tr(pr.rsv)) : i === 4 ? x : cap(tr(x)), i]).filter(r => r[1]).sort((a, b) => (a[2] === 4) - (b[2] === 4)) : [];
  const bt = [[link(pr?.ru), L.book], [link(pr?.ou || p.of), L.off]].filter(x => x[0]);
  const prac = rows.length || bt.length ? `<section><h2>${rows.some(r => r[2] === 0 || r[2] === 2) ? L.hrs : L.bef}</h2>${rows.length ? `<dl>${rows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>` : ''}${bt.length ? `<div class="bts">${bt.map(([u, x]) => `<a class="btn l" href="${esc(u)}" rel="nofollow noopener">${x}</a>`).join('')}</div>` : ''}${rows.length ? `<p class="note">${pr.ck ? L.ck(fmt(L.loc, { year: 'numeric', month: 'long', day: 'numeric' }, pr.ck)) : ''}${L.chg}</p>` : ''}</section>` : '';
  const pics = ph.length > 1 ? `<section><h2>${L.pics}</h2><div class="phg">${ph.slice(1, 7).map(x => `<figure><img loading="lazy" decoding="async" src="${esc(thumb(link(x.u), 500))}" alt="${esc(name)}" onerror="this.parentNode.remove()"><figcaption>${esc(x.cr)}</figcaption></figure>`).join('')}</div></section>` : '';
  // 가까운 곳: 이 언어에서 색인하는 장소만(번역이 없는 곳으로 이어지지 않게)
  const N = p.lat == null ? [] : list.filter(x => x.id !== id && x.lat != null && x.ph?.[0] && x.ac?.st !== 'closed' && ix.has(l, x.id)).map(x => [km(p, x), x]).filter(x => x[0] < 150).sort((a, b) => a[0] - b[0]).slice(0, 8).map(([d, x]) => [d, x, nameOf(x, l, cc, S, X)]).filter(x => x[2] && x[2] !== name);
  const nearS = N.length >= 2 ? `<section><h2>${L.near}</h2><ul class="rc">${N.map(([d, x, n]) => `<li><a href="/${l}/w/${x.id}"><img class="ph" loading="lazy" decoding="async" src="${esc(thumb(link(x.ph[0].u), 330))}" alt="${esc(n)}" onerror="this.style.visibility='hidden'"><span class="nm">${esc(n)}</span><span class="mt" style="display:block">${d < 1 ? L.in1 : `${Math.round(d)}${l === 'ja' ? 'km' : l === 'zh' ? '公里' : ' km'}`}${SUB[x.a] ? ` · ${SUB[x.a][L.i]}` : ''}</span></a></li>`).join('')}</ul></section>` : '';
  const w1 = WN?.[id], w2 = w1?.tr?.[l], wnS = w2?.[1] && (!w1.until || w1.until >= new Date().toISOString().slice(0, 10)) ? `<section class="wn">${w2[0] ? `<h2>${esc(w2[0])}</h2>` : ''}<div class="intro"><p>${esc(w2[1])}</p></div></section>` : '';   // 막힘·취소 안내(12-30)
  const body = `${hero}<p class="meta">${[SUB[p.a]?.[L.i], ...where.map(x => (x === zn ? `<a href="/${l}/#/go/${zid}">${esc(x)}</a>` : `<a href="/${l}/#/m/${cc}">${esc(x)}</a>`))].filter(Boolean).join(' · ')}</p>
${wnS}${wk}${intro}${season}${prac}${pics}${nearS}
<p class="note" style="margin-top:36px">${[link(p.src) && `<a href="${esc(link(p.src))}" rel="nofollow noopener">${L.src}</a>`, ...ph.slice(0, 7).map((x, i) => `<a href="${esc(link(x.pg) || link(x.u))}" rel="nofollow noopener">${L.ph(i + 1)}</a>${!i && x.cr.length > 60 ? ` (${esc(x.cr)})` : ''}`)].filter(Boolean).join(' · ')}</p>`;
  const url = urlOf(l, id), index = ix.has(l, id);
  const NY = Date.now() > Date.UTC(2027, 0, 2, 15) ? null : (await get('/data/nh/ny27e.json').catch(() => null))?.[id] || null, nyT = NY && { en: [' · New Year 2027, Dec 31–Jan 1', ' · First sunrise of 2027, Jan 1'], ja: ['｜2027年 年越し 12月31日~1月1日', '｜2027年1月1日 初日の出'], zh: ['｜2027跨年 12月31日~1月1日', '｜2027年1月1日 新年日出'], es: [' · Año Nuevo 2027, 31 dic–1 ene', ' · Primer amanecer de 2027, 1 ene'] }[l][NY.k === 'r' ? 1 : 0];
  // 제목: 이름(+지역)이 길면 지역을 뺌 — 검색 결과에서 잘리지 않게
  const wide = l === 'ja' || l === 'zh', nz = zn && zn !== name && !name.toLowerCase().includes(zn.toLowerCase()) ? (wide ? `${name}（${zn}）` : `${name}, ${zn}`) : name, ttl0 = n => (closed ? L.shut(name) : L.ttl(n, part)), title = ttl0(nz).length <= (wide ? 32 : 60) ? ttl0(nz) : ttl0(name);
  const jl = ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['GONOGO', `https://getgonogo.com/${l}/`], [name, url]].map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: u })) }) +
    ld({ '@context': 'https://schema.org', '@type': 'TouristAttraction', name, description: line, url, image: h0 ? thumb(link(h0.u), 960) : undefined, geo: p.lat != null ? { '@type': 'GeoCoordinates', latitude: p.lat, longitude: p.lon } : undefined, address: { '@type': 'PostalAddress', addressCountry: cc, addressRegion: zn || undefined } }) + eventLd(NY, { name, desc: line, url, image: h0 ? thumb(link(h0.u), 960) : '', p, cc, zn });
  const html = page(l, { title: nyT ? name + nyT : title, body, id, index, ix, desc: (closed ? [line, say[0]] : [line, part && L.sea(sr), L.dsc(name)]).filter(Boolean).join(wide ? '' : ' '), image: h0 ? thumb(link(h0.u), 960) : 'https://getgonogo.com/og/home-en.jpg', extra: jl });
  // 다시 그릴 때: 여섯 시간(전체 판정 계산 간격) · 현지 자정 · 저녁 6시(내일 판정으로 바뀜) 가운데 먼저 오는 때
  const left = h => (h * 3600 - Math.floor(now / 1e3) % 86400), ttl = Math.max(60, Math.min(6 * 3600, left(24), left(18) > 0 ? left(18) : 1e9, big || closed ? 1e9 : 900));
  return { html, ttl };
}

let _v = null;
export async function langPage(l, { request, env, params }) {
  const L = T[l], parts = [].concat(params.path || []), id = parts[0] || '', go = (to, s = 302, age = 3600) => new Response(null, { status: s, headers: { location: to, 'cache-control': `public, max-age=${age}` } });
  if (parts.length === 2 && parts[0] === 'z' && /^[A-Z]{2}-[0-9a-f]{6}$/.test(parts[1])) return go(`/${l}/#/go/${parts[1]}`);   // 지역·나라 화면은 아직 한국어뿐 → 앱
  if (parts.length === 2 && parts[0] === 'c' && /^[A-Z]{2}$/.test(parts[1])) return go(`/${l}/#/m/${parts[1]}`);
  const lost = () => new Response(`<!doctype html><html lang="${HL[l]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>GONOGO</title><style>body{margin:32px 24px;font:16px/1.6 system-ui;color-scheme:light dark}</style></head><body><p>${L.gone[0]}</p><p><a href="/${l}/">${L.gone[1]}</a></p></body></html>`, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
  if (parts.length !== 1 || !/^w[0-9a-f]{8}\d*$/.test(id)) return lost();
  // 캐시 열쇠: 언어·장소·배포 번호만(꼬리표 ?utm= 이나 도메인이 달라도 같은 것을 씀)
  _v ??= (await getJSON(env, request, '/version.json'))?.v || '';
  const cache = caches.default, key = new Request(`${urlOf(l, id)}?__v=${_v}`), hit = await cache.match(key); if (hit) return hit;
  const r = await placeL(env, request, id, l);
  if (!r) return lost();
  if (r.to) return go(`/${l}/w/${r.to}`, 301, 86400);
  if (r.app) return go(`/${l}/#/w/${id}`);
  const res = new Response(r.html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': `public, max-age=${Math.min(600, r.ttl)}, s-maxage=${r.ttl}` } });
  await cache.put(key, res.clone());
  return res;
}

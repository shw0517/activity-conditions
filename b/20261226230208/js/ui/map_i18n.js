// 12-22 대표 '영어·스페인어 화면인데 지도 위 글자가 다 한국어': 지도 위 글자(maplibre 가 그림 위에 직접 그림)는 화면 글자 번역(i18n.js)이 닿지 않는다.
// 우리 자료 원(source)에 데이터를 넣을 때 글자 칸(n·ln·k·name·label)마다 번역본 칸(_t_<칸>)을 더하고, 글자 층은 번역본 칸을 먼저 쓰게 한다.
// 이름 사전이 아직 안 왔으면 받은 뒤(i18n-ready) 같은 자료를 다시 넣는다. 한국어 화면은 아무것도 안 함.
const KEYS = ['n', 'ln', 'k', 'name', 'label'], HANG = /[가-힣]/;
export function wireMapI18n() {
  const ml = window.maplibregl, L = window.__lang;
  if (!ml || !L || L === 'ko' || ml.__i18nWired) return;
  ml.__i18nWired = true;
  let ready = false; const later = new Set();
  window.__i18nReady?.then(() => { ready = true; later.forEach(s => { try { s.setData(s.__rawData); } catch { /* 지도 없어짐 */ } }); later.clear(); });
  const addT = (data, src) => {
    if (!data || typeof data !== 'object' || !Array.isArray(data.features)) return data;
    let miss = false;
    for (const f of data.features) { const p = f.properties; if (!p) continue;
      for (const k of KEYS) { const v = p[k]; if (typeof v !== 'string' || !HANG.test(v)) continue; const t = window.__tr(v); if (t !== v) p['_t_' + k] = t; else miss = true; } }
    if (miss && !ready && src) later.add(src);
    return data;
  };
  const GS = ml.GeoJSONSource?.prototype;
  if (GS?.setData) { const o = GS.setData; GS.setData = function (data, ...r) { if (data && typeof data === 'object') { this.__rawData = data; addT(data, this); } return o.call(this, data, ...r); }; }
  const MP = ml.Map.prototype, oA = MP.addSource, oL = MP.addLayer;
  MP.addSource = function (id, spec, ...r) { if (spec?.type === 'geojson' && spec.data && typeof spec.data === 'object') addT(spec.data); const res = oA.call(this, id, spec, ...r); if (spec?.type === 'geojson' && typeof spec.data === 'object') { const s = this.getSource(id); if (s) { s.__rawData = spec.data; if (!ready) later.add(s); } } return res; };
  const wrap = tf => {   // ['get','n'] → ['coalesce',['get','_t_n'],['get','n']] (안쪽 coalesce 도)
    if (!Array.isArray(tf)) return tf;
    if (tf[0] === 'get' && KEYS.includes(tf[1]) && tf.length === 2) return ['coalesce', ['get', '_t_' + tf[1]], tf];
    if (tf[0] === 'coalesce') return ['coalesce', ...tf.slice(1).flatMap(x => (Array.isArray(x) && x[0] === 'get' && KEYS.includes(x[1]) && x.length === 2 ? [['get', '_t_' + x[1]], x] : [x]))];
    return tf;
  };
  MP.addLayer = function (layer, ...r) { if (layer?.type === 'symbol' && layer.layout?.['text-field'] && typeof layer.source === 'string') layer = { ...layer, layout: { ...layer.layout, 'text-field': wrap(layer.layout['text-field']) } }; return oL.call(this, layer, ...r); };
}

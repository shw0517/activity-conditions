// R2 읽기만(S3 서명, 라이브러리 없이). 사이트 함수의 env.GRID 와 같은 모양: get(열쇠, {range}) → {json, text, arrayBuffer} | null
import crypto from 'node:crypto';
const hm = (k, s) => crypto.createHmac('sha256', k).update(s).digest(), sha = s => crypto.createHash('sha256').update(s).digest('hex');
const enc = p => p.split('/').map(s => encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase())).join('/');
export function sign({ host, path, range, id, key, region = 'auto', now = new Date() }) {
  const t = now.toISOString().replace(/[-:]|\.\d{3}/g, ''), d = t.slice(0, 8), h = { host, ...(range ? { range } : {}), 'x-amz-content-sha256': sha(''), 'x-amz-date': t };
  const ks = Object.keys(h).sort(), sh = ks.join(';'), cr = ['GET', path, '', ...ks.map(k => `${k}:${h[k]}`), '', sh, sha('')].join('\n'), sc = `${d}/${region}/s3/aws4_request`;
  const sg = hm(hm(hm(hm(hm('AWS4' + key, d), region), 's3'), 'aws4_request'), ['AWS4-HMAC-SHA256', t, sc, sha(cr)].join('\n')).toString('hex');
  const { host: _, ...o } = h; return { ...o, authorization: `AWS4-HMAC-SHA256 Credential=${id}/${sc},SignedHeaders=${sh},Signature=${sg}` };
}
export function r2grid({ account, id, key, bucket, fetchFn = fetch }) {
  const host = `${account}.r2.cloudflarestorage.com`, g = { n: 0, async get(k, o) {
    const path = `/${bucket}/${enc(k)}`, r = o?.range, range = r ? `bytes=${r.offset}-${r.offset + r.length - 1}` : null;
    for (let i = 0; ; i++) {
      try { g.n++; const x = await fetchFn(`https://${host}${path}`, { headers: sign({ host, path, range, id, key }), signal: AbortSignal.timeout(20000) });
        if (x.status === 404 || x.status === 416) return null; if (x.ok) return x; if (i >= 3) throw new Error('R2 ' + x.status); } catch (e) { if (i >= 3) throw e; }
      await new Promise(z => setTimeout(z, 400 * 2 ** i)); } } }; return g;
}

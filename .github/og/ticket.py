"""링크 미리보기 그림(가로 비행기 티켓 1000×525). 12-23 대표: "초기에 만들었던 티켓을 링크로 보내면 그 티켓이 가게".
메신저가 미리보기를 저장해 두므로 날씨·판정은 넣지 않고 장소만 넣는다.
장소마다 R2 og/<언어>/<장소id>.jpg 로 쌓고, og/state.json 에 무엇으로 그렸는지(사진·이름) 적어 바뀐 곳만 다시 그린다.
사진 서버에 무리 주지 않게 한 장씩 천천히 받는다. 아직 못 그린 장소는 functions/og/[[path]].js 가 장소 사진으로 넘긴다.
"""
import io, json, os, re, sys, time, glob, hashlib, random, urllib.request, urllib.parse
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageEnhance
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(HERE, '..', '..'); FONT = os.path.join(SITE, 'fonts', 'suit.woff2')
VER = 1; S = 2; W, H = 1000, 525   # 두 배로 그려 줄임(글자 가장자리)
INK, MUT, PAPER, BG = '#17181a', '#6a6e73', '#FCFCFA', '#131314'
J = lambda p: json.load(open(os.path.join(SITE, p), encoding='utf-8'))
_f = {}
def font(sz, wt):
    k = (sz, wt)
    if k not in _f: _f[k] = ImageFont.truetype(FONT, round(sz * S)); _f[k].set_variation_by_axes([wt])
    return _f[k]
def text(d, xy, t, sz, wt, fill, sp=0, anchor='ls', maxw=0):
    """글자. sp 자간(px). maxw 를 넘으면 줄이고, 그래도 넘으면 …"""
    wd = lambda t, f: f.getlength(t) + sp * S * max(0, len(t) - 1); lo = sz * .62
    while maxw and wd(t, font(sz, wt)) > maxw * S and sz > lo: sz -= 1
    f = font(sz, wt)
    if maxw and wd(t, f) > maxw * S:
        while len(t) > 3 and wd(t + '…', f) > maxw * S: t = t[:-1].rstrip()
        t += '…'
    x, y = xy[0] * S, xy[1] * S; w = wd(t, f)
    if anchor[0] == 'r': x -= w
    if not sp: d.text((x, y), t, font=f, fill=fill, anchor='l' + anchor[1])
    else:
        for c in t: d.text((x, y), c, font=f, fill=fill, anchor='l' + anchor[1]); x += f.getlength(c) + sp * S
    return w / S, sz
def logo(d, x, y, k, fg='#fff', sig='#E9B949'):
    import math
    k *= S; X, Y = x * S, y * S; P = lambda a, b: (X + a * k, Y + b * k); lw = round(5 * k)
    def arc(cx, a0, a1): d.arc([*P(cx - 20, 0), *P(cx + 20, 40)], a0, a1, fill=fg, width=lw)
    for cx in (20, 200 - 1.0):
        arc(cx, 0, 320); d.line([P(cx + 17.5, 20), P(cx + 1, 20)], fill=fg, width=lw)
    for cx in (67, 151): arc(cx, 0, 360)
    d.line([P(96.5, 40), P(96.5, 2.5), P(121.5, 37.5), P(121.5, 0)], fill=fg, width=lw, joint='curve')
    d.ellipse([*P(234, 0), *P(274, 40)], fill=sig)
    for i in range(12): a = math.pi * i / 6; d.line([P(254 + 24 * math.sin(a), 20 - 24 * math.cos(a)), P(254 + 32 * math.sin(a), 20 - 32 * math.cos(a))], fill=sig, width=round(3.2 * k))
CAU = {'ko': '주의', 'en': 'Caution'}
CJK = next((f for f in ('/usr/share/fonts/opentype/noto/NotoSansCJK-Medium.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc', '/System/Library/Fonts/Hiragino Sans GB.ttc') if os.path.exists(f)), None)
def credit(d, xy, by):
    """작가 · 라이선스. 우리 글꼴에 없는 글자(한자·키릴)면 CJK 글꼴로, 그래도 없으면 출처 이름으로"""
    t = plain(by); full = len(re.sub(r'\W', '', by)); by = by if len(by) <= 60 else by[:59] + '…'
    if len(re.sub(r'\W', '', t)) >= full: return text(d, xy, t[:60], 13, 600, '#ffffff', 0, 'rs', 420)
    if CJK and not re.search('[\u0590-\u0e7f\u1000-\u109f]', by):
        f = ImageFont.truetype(CJK, 13 * S); return d.text((xy[0] * S, xy[1] * S), by, font=f, fill='#fff', anchor='rs')
    text(d, xy, 'Wikimedia Commons · ' + by.split(' · ')[-1], 13, 600, '#ffffff', 0, 'rs', 420)
def draw(photo, o, lang):
    """o: name, where, act, by, id"""
    im = Image.new('RGB', (W * S, H * S), BG); card = Image.new('RGB', (W * S, H * S), PAPER); d = ImageDraw.Draw(card)
    L, T, R, B, CUT = 28, 28, W - 28, H - 28, 694
    d.rectangle([0, 0, W * S, 98 * S], fill='#1d1e20'); logo(d, 64, 49, .62)
    text(d, (CUT - 26, 74), 'BOARDING PASS', 21, 700, '#fff', 3, 'rs'); text(d, (CUT + 30, 74), 'GO / NO-GO', 21, 700, '#fff', 2)
    pw, ph = (CUT - L) * S, 282 * S; p = ImageOps.fit(photo, (pw, ph), Image.LANCZOS, centering=(.5, .45))
    g = Image.new('L', (1, ph)); [g.putpixel((0, y), int(215 * max(0, (y / ph - .38) / .62) ** 1.15)) for y in range(ph)]
    [g.putpixel((0, y), max(g.getpixel((0, y)), int(130 * (1 - y / (44 * S))))) for y in range(44 * S)]   # 작가 이름이 밝은 하늘에서도 보이게
    p = Image.composite(Image.new('RGB', p.size, '#0c0d0f'), p, g.resize(p.size)); card.paste(p, (L * S, 98 * S)); d = ImageDraw.Draw(card)
    if o.get('by'): credit(d, (CUT - 14, 119), o['by'])
    text(d, (58, 356), o['name'], 50, 800, '#fff', 0, 'ls', CUT - 58 - 34)
    y = 418; cols = [('DESTINATION', o['where'], 58, 330), ('ACTIVITY', o['act'], 412, 250)]
    for k, v, x, m in cols: text(d, (x, y), k, 15, 700, MUT, 1.6); text(d, (x, y + 36), v, 25, 760, INK, 0, 'ls', m)
    y = 150
    for w, c in (('GO', '#2B9A57'), (CAU[lang], '#F2A51A'), ('NO-GO', '#D8453C')):
        tw, _ = text(d, (CUT + 30, y + 34), w, 42, 800, INK); d.rectangle([(CUT + 30) * S, (y + 43) * S, (CUT + 30 + tw) * S, (y + 48) * S], fill=c); y += 78
    text(d, (CUT + 30, 418), 'GATE', 15, 700, MUT, 1.6); text(d, (CUT + 30, 454), 'gonogo.kr' if lang == 'ko' else 'getgonogo.com', 23, 760, INK, 0, 'ls', 170)
    r = random.Random(o['id']); y = 122
    while y < 466: h = r.choice((2, 2, 3, 4, 5)); d.rectangle([(R - 62) * S, y * S, (R - 24) * S, min(466, y + h) * S - 1], fill=INK); y += h + r.choice((2, 3, 3, 4))
    for y in range(116, B - 14, 9): d.ellipse([(CUT - 1.6) * S, (y - 1.6) * S, (CUT + 1.6) * S, (y + 1.6) * S], fill='#b9bdc2')
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).rounded_rectangle([L * S, T * S, R * S, B * S], 16 * S, fill=255); im.paste(card, (0, 0), m); d = ImageDraw.Draw(im)
    for y in (98, B): d.ellipse([(CUT - 16) * S, (y - 16) * S, (CUT + 16) * S, (y + 16) * S], fill=BG)
    return im.resize((W, H), Image.LANCZOS)
UA = 'Mozilla/5.0 (compatible; link-preview-builder/1.0)'
def small(u, w=960):
    u = u.split('?')[0] if 'wikimedia.org' in u else u
    m = re.match(r'https://(?:upload|thumb)\.wikimedia\.org/wikipedia/commons/(?:thumb/)?([0-9a-f])/([0-9a-f]{2})/([^/]+)', u)
    if m: a, b, n = m.groups(); return f'https://upload.wikimedia.org/wikipedia/commons/thumb/{a}/{b}/{n}/{w}px-{n}' + ('.jpg' if re.search(r'\.(tiff?|svg)$', n, re.I) else ''), f'https://upload.wikimedia.org/wikipedia/commons/{a}/{b}/{n}'
    if 'images.pexels.com' in u: return u.split('?')[0] + f'?auto=compress&w={w}', u
    if 'images.unsplash.com' in u: return u.split('?')[0] + f'?w={w}&q=75&fm=jpg', u
    return u, u
def fetch(u):
    if u.startswith('/'): return Image.open(SITE + u).convert('RGB')
    a, b = small(u)
    for x in dict.fromkeys((a, b)):
        try:
            q = urllib.request.Request(x, headers={'User-Agent': UA}); r = urllib.request.urlopen(q, timeout=30).read(30_000_000); return ImageOps.exif_transpose(Image.open(io.BytesIO(r))).convert('RGB')
        except urllib.error.HTTPError as e:
            if e.code == 429: raise
            err = e
        except Exception as e: err = e
    raise err
_ok = {}
def plain(t):
    """글꼴에 없는 글자는 악센트를 떼고, 그래도 없으면 뺀다(키릴·한자 작가 이름)"""
    import unicodedata as U
    f = font(20, 600); miss = f.getmask('\uffff').getbbox(), f.getlength('\uffff')
    def ok(c):
        if c not in _ok: _ok[c] = c == ' ' or (f.getlength(c) > 0 and (f.getmask(c).getbbox(), f.getlength(c)) != miss and f.getmask(c).getbbox() is not None)
        return _ok[c]
    o = ''.join(c if ok(c) else ''.join(x for x in U.normalize('NFKD', c) if ok(x) and not U.combining(x)) for c in t)
    return re.sub(r'^[ ·,()]+|\s{2,}', '', o).strip()
def clean(s):
    s = s or ''; o = None
    while o != s: o, s = s, re.sub(r'\s*[(\uFF08][^()\uFF08\uFF09]*[)\uFF09]', '', s)   # 겹친 괄호까지
    return re.sub(r'\s+', ' ', s).strip()
class Local:
    def __init__(self, root): self.root = root
    def get(self, k): f = os.path.join(self.root, k); return open(f, 'rb').read() if os.path.exists(f) else None
    def put(self, k, body, ctype, cache): f = os.path.join(self.root, k); os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'wb').write(body)
class R2:
    def __init__(self):
        import boto3
        from botocore.config import Config
        e = os.environ; self.b = e.get('R2_BUCKET', 'gonogo-grid'); self.c = boto3.client('s3', endpoint_url=f"https://{e['R2_ACCOUNT_ID']}.r2.cloudflarestorage.com", aws_access_key_id=e['R2_ACCESS_KEY_ID'], aws_secret_access_key=e['R2_SECRET_ACCESS_KEY'],
            region_name='auto', config=Config(retries={'max_attempts': 5, 'mode': 'standard'}, request_checksum_calculation='when_required', response_checksum_validation='when_required'))
    def get(self, k):
        try: return self.c.get_object(Bucket=self.b, Key=k)['Body'].read()
        except self.c.exceptions.NoSuchKey: return None
    def put(self, k, body, ctype, cache): self.c.put_object(Bucket=self.b, Key=k, Body=body, ContentType=ctype, CacheControl=cache)
def places():
    C = {c['code']: c['n'] for c in J('data/world/countries.json')}; KN = J('data/known_names.json'); act = {a['id']: a['n'] for a in J('data/world/index/acts.json')}
    en = {**J('data/i18n/names_en.json'), **J('data/i18n/en.json')['x']}; out = []
    for f in sorted(glob.glob(os.path.join(SITE, 'data/world/pt/*/*.json'))):
        cc, zid = f.split('/')[-2], f.split('/')[-1][:-5]
        nf = os.path.join(SITE, f'data/i18n/names/en/{cc}.json'); E = {**en, **(json.load(open(nf)).get('x', {}) if os.path.exists(nf) else {})}
        zn = KN.get(zid) or next((z['n'] for z in J(f'data/world/zones/{cc}.json') if z['id'] == zid), '')
        for p in json.load(open(f)):
            if not p.get('ph'): continue
            h = p['ph'][0]; n = clean(p['n']) or p['n']; k = re.sub(r"(?<=[가-힣])\s+[A-Z][A-Za-z'’.&-]*[a-z](\s+[A-Za-z'’.&-]+)+$", '', n); n = plain(k if len(re.findall('[가-힣]', k)) >= 3 else n) or n; a = act.get((p.get('a') or [''])[0]) if isinstance(p.get('a'), list) else act.get(p.get('a') or '')
            a = a or clean(p.get('d') or '') or {'exp': '체험', 'scene': '장면', 'sight': '명소'}.get((p.get('k') or ['sight'])[0], '')
            by = ' · '.join(x for x in (h.get('by'), h.get('lic')) if x); zk = clean(zn)
            tr = lambda t: E.get(t) or ''
            ko = dict(id=p['id'], name=n, where=' · '.join(dict.fromkeys(x for x in (C.get(cc, cc), zk) if x)), act=a, by=by)
            e = dict(id=p['id'], name=plain(clean(tr(p['n']) or tr(n))), where=', '.join(dict.fromkeys(x for x in (clean(tr(zn) or tr(zk)), tr(C.get(cc, cc))) if x)), act=tr(a) or 'Place', by=by)
            out.append((-(p.get('pop') or 0), p['id'], h['u'], ko, e if e['name'] else None))
    return sorted(out, key=lambda x: x[:2])
def main():
    R = Local(os.environ['WX_R2_LOCAL']) if os.environ.get('WX_R2_LOCAL') else R2(); st = json.loads(R.get('og/state.json') or b'{}'); t0 = time.time(); lim = float(os.environ.get('OG_MIN', '100')) * 60; n = bad = 0; wait = 1.0
    P = places(); alive = {x[1] for x in P}
    todo = [x for x in P if st.get(x[1]) != (k := hashlib.md5(json.dumps([VER, x[2], x[3], x[4]], ensure_ascii=False).encode()).hexdigest()[:10]) and not str(st.get(x[1])).startswith('x' + k)]
    print('그릴 것', len(todo), '/', len(P), flush=True)
    for i, (_, id, u, ko, en) in enumerate(todo):
        if time.time() - t0 > lim or (os.environ.get('OG_MAX') and i >= int(os.environ['OG_MAX'])): break
        k = hashlib.md5(json.dumps([VER, u, ko, en], ensure_ascii=False).encode()).hexdigest()[:10]
        try:
            ph = fetch(u)
            for l, o in (('ko', ko), ('en', en)):
                if not o: continue
                b = io.BytesIO(); draw(ph, o, l).save(b, 'JPEG', quality=76, progressive=True, optimize=True); R.put(f'og/{l}/{id}.jpg', body=b.getvalue(), ctype='image/jpeg', cache='public, max-age=86400')
            st[id] = k; n += 1; wait = max(1.0, wait * .98)
        except urllib.error.HTTPError as e:
            if e.code == 429: wait = min(wait * 1.5, 20); time.sleep(min(600, int(e.headers.get('retry-after') or 0) or wait * 15)); bad += 1   # 다음 번에 다시
            else: st[id] = 'x' + k; bad += 1
        except Exception as e: st[id] = 'x' + k; bad += 1; print(id, str(e)[:90])
        time.sleep(wait)
        if i % 200 == 199: R.put('og/state.json', body=json.dumps(st, separators=(',', ':')).encode(), ctype='application/json', cache='no-store'); print(i + 1, n, bad, round(time.time() - t0), flush=True)
    R.put('og/state.json', body=json.dumps(st, separators=(',', ':')).encode(), ctype='application/json', cache='no-store'); print('끝', n, '못 받음', bad, '남음', len(todo) - n - bad)
if __name__ == '__main__': main()

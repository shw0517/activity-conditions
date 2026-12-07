# 한국관광공사 관광사진(포토코리아, 공공누리 1유형) + 관광공모전 수상작을 검색어로 찾아 data/kto/<검색어>.json 에 저장.
# 키는 GitHub 비밀값 DATA_GO_KR_KEY. 사진 파일은 받지 않고 주소·촬영자·촬영지만 저장한다.
import json, os, pathlib, re, sys, time, urllib.parse, urllib.request
KEY = os.environ['KEY']; OUT = pathlib.Path('data/kto'); OUT.mkdir(parents=True, exist_ok=True)
def call(path, **p):
    q = {'serviceKey': KEY, 'MobileOS': 'ETC', 'MobileApp': 'GONOGO', '_type': 'json', 'numOfRows': 50, 'pageNo': 1, **p}
    u = f'https://apis.data.go.kr/B551011/{path}?' + urllib.parse.urlencode(q)
    try: d = json.loads(urllib.request.urlopen(u, timeout=30).read())
    except Exception as e: print(path, 'ERR', str(e)[:80]); return []
    items = ((d.get('response') or {}).get('body') or {}).get('items') or {}
    items = items.get('item') if isinstance(items, dict) else []
    items = items if isinstance(items, list) else [items]
    return [x for x in items if isinstance(x, dict)]
for kw in [k.strip() for k in sys.argv[1].split(',') if k.strip()]:
    res = []
    for it in call('PhotoGalleryService1/gallerySearchList1', keyword=kw, arrange='A'):
        res.append({'src': 'phoko', 'title': it.get('galTitle'), 'url': it.get('galWebImageUrl'), 'place': it.get('galPhotographyLocation'), 'author': it.get('galPhotographer'), 'month': it.get('galPhotographyMonth'), 'keywords': it.get('galSearchKeyword'), 'license': '공공누리 제1유형'})
    for op in ('awrdList', 'phokoAwrdList'):
        items = call(f'PhokoAwrdService/{op}', keyword=kw, arrange='A')
        if items:
            print('awrd op', op, list(items[0].keys())[:20])
            for it in items: res.append({'src': 'award', **{k: v for k, v in it.items() if isinstance(v, (str, int))}})
            break
    slug = re.sub(r'[^0-9A-Za-z가-힣]+', '-', kw).strip('-')
    (OUT / f'{slug}.json').write_text(json.dumps(res, ensure_ascii=False, indent=1))
    print(kw, len(res)); time.sleep(.5)

# 블로그 매일 백업(12-16, 지금은 꺼 둠): D1 의 blog_posts·blog_revisions(글마다 최근 20판)를 Cloudflare API 로 읽어
# 사용자의 비공개 백업 저장소에 파일로 올린다(공개 저장소에 올리지 않음). 사진은 글에 쓰인 키만 공개 주소(/blog/img/<key>.jpg)에서 받아 같이 둔다.
# 필요한 저장소 비밀값(사용자가 만듦, 값은 채팅으로 받지 않음):
#   CF_API_TOKEN       Cloudflare API 토큰(권한: Account · D1 · Read 하나만)
#   CF_ACCOUNT_ID      Cloudflare 계정 ID
#   CF_D1_DATABASE_ID  사이트 D1 데이터베이스 ID
# 출력: backup/blog/posts.json, backup/blog/revisions.json, backup/blog/img/<key>.jpg, backup/blog/README.txt
import json, os, pathlib, sys, urllib.request

TOK, ACC, DBID = os.environ.get('CF_API_TOKEN'), os.environ.get('CF_ACCOUNT_ID'), os.environ.get('CF_D1_DATABASE_ID')
SITE = os.environ.get('SITE', 'https://gonogo.kr')
OUT = pathlib.Path(os.environ.get('OUT', 'backup/blog'))
if not (TOK and ACC and DBID):
    print('백업 비밀값이 없어 건너뜁니다(CF_API_TOKEN · CF_ACCOUNT_ID · CF_D1_DATABASE_ID)'); sys.exit(0)

def q(sql):
    req = urllib.request.Request(f'https://api.cloudflare.com/client/v4/accounts/{ACC}/d1/database/{DBID}/query', data=json.dumps({'sql': sql}).encode(),
                                 headers={'authorization': f'Bearer {TOK}', 'content-type': 'application/json'}, method='POST')
    with urllib.request.urlopen(req, timeout=60) as r: j = json.load(r)
    if not j.get('success'): sys.exit(f'D1 읽기 실패: {j.get("errors")}')
    return j['result'][0]['results']

try: posts = q('SELECT * FROM blog_posts ORDER BY id')
except SystemExit: raise
except Exception as e: sys.exit(f'D1 읽기 실패: {e}')
revs = q('SELECT r.* FROM blog_revisions r WHERE r.rev > (SELECT COALESCE(MAX(rev),0) - 20 FROM blog_revisions x WHERE x.post_id = r.post_id) ORDER BY post_id, rev')
OUT.mkdir(parents=True, exist_ok=True); (OUT / 'img').mkdir(exist_ok=True)
(OUT / 'posts.json').write_text(json.dumps(posts, ensure_ascii=False, indent=1), encoding='utf-8')
(OUT / 'revisions.json').write_text(json.dumps(revs, ensure_ascii=False, indent=1), encoding='utf-8')
keys = set()
def walk(x):
    if isinstance(x, dict):
        k = x.get('key')
        if isinstance(k, str) and len(k) == 32: keys.add(k)
        for v in x.values(): walk(v)
    elif isinstance(x, list):
        for v in x: walk(v)
for p in posts:
    for col in ('doc', 'ko_live', 'en_live'):
        if p.get(col):
            try: walk(json.loads(p[col]))
            except Exception: pass
got = 0
for k in sorted(keys):
    f = OUT / 'img' / f'{k}.jpg'
    if f.exists(): continue
    try:
        with urllib.request.urlopen(f'{SITE}/blog/img/{k}.jpg', timeout=60) as r: f.write_bytes(r.read()); got += 1
    except Exception as e: print('사진 못 받음', k, e)
(OUT / 'README.txt').write_text('GONOGO 블로그 백업. posts.json = blog_posts 표 그대로(doc = 초안, ko_live/en_live = 발행본). 되살리기: 보고서 참고.\n', encoding='utf-8')
print(f'글 {len(posts)}개, 판 {len(revs)}개, 사진 {len(keys)}장(새로 받은 것 {got})')

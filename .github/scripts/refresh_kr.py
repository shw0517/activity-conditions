# 공공데이터포털 자료를 받아 data/seafog.json(항구 해무 CCTV 최신 사진), data/beaches.json(해수욕장 예보)을 만든다.
# 깃허브 Actions 가 30분마다 돌린다. 키는 저장소 비밀값 DATA_GO_KR_KEY 에서만 읽고 파일에는 쓰지 않는다.
# 출처: 해양수산부 국립해양조사원 (공공누리 제1유형, 출처표시). 표준 라이브러리만 쓴다.
import json, os, time, urllib.parse, urllib.request, pathlib
KEY = os.environ['DATA_GO_KR_KEY']
DATA = pathlib.Path(__file__).resolve().parents[2] / 'data'
def get(url, **p):
    q = urllib.parse.urlencode({'serviceKey': KEY, **p})
    for _ in range(3):
        try: return json.loads(urllib.request.urlopen(url + '?' + q, timeout=40).read().decode('utf-8'))
        except Exception: time.sleep(3)
    return {}
items = lambda d: (d.get('body') or d.get('response', {}).get('body') or {}).get('items', {}).get('item', []) or []
# 항구 좌표(항만 위치를 지도에서 어림, 사진 위치와 몇 km 다를 수 있음)
PORTS = {'대산항': (37.006, 126.37), '목포항': (34.78, 126.38), '부산항(북항)': (35.11, 129.05), '부산항(신항서측)': (35.07, 128.78), '여수항': (34.74, 127.74),
         '울산항': (35.50, 129.38), '인천항': (37.46, 126.60), '평택당진항': (36.97, 126.82), '포항항': (36.03, 129.38)}
latest = {}
for it in items(get('https://apis.data.go.kr/1192136/seafogCctv/GetSeafogCctvApiService', type='json', numOfRows=200, pageNo=1)):
    n = it.get('sfogObsvtrNm')
    if n and (n not in latest or it['imgDt'] > latest[n]['imgDt']): latest[n] = it
ports = [{'name': n, 'lat': PORTS.get(n, (None, None))[0], 'lon': PORTS.get(n, (None, None))[1], 'img': it['uri'], 'time': it['imgDt']} for n, it in sorted(latest.items())]
if ports:
    (DATA / 'seafog.json').write_text(json.dumps({'made': time.strftime('%Y-%m-%d %H:%M', time.gmtime(time.time() + 9 * 3600)), 'src': '해양수산부 국립해양조사원 해무 CCTV(공공누리 제1유형)', 'ports': ports}, ensure_ascii=False))
rows, page = [], 1
while page < 6:
    got = items(get('https://apis.data.go.kr/1192136/fcstBeachv2/GetFcstBeachApiServicev2', type='json', numOfRows=300, pageNo=page))
    if not got: break
    rows += got; page += 1
beach = {}
for r in rows:
    b = beach.setdefault((r['bbchNm'], r.get('lat'), r.get('lot')), {  # 이름이 같은 해수욕장(부산·강릉 송정 등)은 좌표로 가른다
        'name': r['bbchNm'], 'lat': r.get('lat'), 'lon': r.get('lot'), 'days': []})
    b['days'].append({'date': r.get('predcYmd'), 'half': r.get('predcNoonSeCd'), 'wave': r.get('maxWvhgt'), 'wtemp': r.get('avgWtem'), 'atemp': r.get('avgArtmp'), 'wind': r.get('maxWspd'), 'open': r.get('opnStat'), 'index': r.get('totalIndex')})
if beach:
    for b in beach.values(): b['days'].sort(key=lambda d: (d['date'] or '', 0 if d['half'] == '오전' else 1))
    (DATA / 'beaches.json').write_text(json.dumps({'made': time.strftime('%Y-%m-%d %H:%M', time.gmtime(time.time() + 9 * 3600)), 'src': '해양수산부 국립해양조사원 해수욕지수(공공누리 제1유형)', 'beaches': sorted(beach.values(), key=lambda b: b['name'])}, ensure_ascii=False))
print(f'항구 {len(ports)}곳, 해수욕장 {len(beach)}곳')

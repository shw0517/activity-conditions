"""하루 한 번: 전 세계 바다 장소가 든 0.1도 칸(sea_cells.json)마다 파도·너울·수온·해류·조위(Copernicus Marine)를 받아 R2 에 올린다.
marine.py 는 옛 등록 장소(약 370곳) 둘레 30km 만 받아서, 그 밖의 바다 장소 5천여 곳이 '파도 자료 없음'으로 묶여 있었음(12-26).
- sea/g/<칸>.json   장소 하나가 읽는 값(모양은 sea/<id>.json 의 marine 과 같음). 서버 functions/api/wx.js seaCell
- sea/gz/<조각>.json.gz  같은 값을 묶은 것. 4만 곳 미리 판정(pre_sea.py)이 한 번에 받음
사용: SHARD=0 SHARDS=6 python sea_world.py   (시험: WX_R2_LOCAL=폴더)
쓰기: 하루 약 4,500회 = 한 달 14만 회(무료 100만 회)
"""
import gzip, json, math, os, sys, time
from concurrent.futures import ThreadPoolExecutor
os.environ.setdefault("WX_SEA_REACH", "2")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import OUT, log  # noqa: E402
import marine  # noqa: E402
from upload import store  # noqa: E402

K, N = int(os.environ.get("SHARD", "0")), int(os.environ.get("SHARDS", "1"))
FRESH_H = float(os.environ.get("SEA_FRESH_H", "0"))   # 이 시간 안에 이미 올렸으면 건너뜀(예비 실행)
S = store(); GZ = f"sea/gz/{K}.json.gz"
if FRESH_H:
    b = S.get(GZ)
    if b and time.time() * 1000 - json.loads(gzip.decompress(b))["made"] < FRESH_H * 3600e3: log("이미 새 값이 있음"); sys.exit(0)
C = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "sea_cells.json")))
box = {}
for k, la, lo, *far in C: box.setdefault((math.floor(la / 20), math.floor(lo / 20)), []).append(dict(id=k, lat=la, lon=lo, sea=True, **({"reach": far[0]} if far else {})))
load = [[0, []] for _ in range(N)]                     # 상자를 여는 데 드는 시간이 커서 상자 하나를 60칸쯤으로 치고 고르게 나눔
for b in sorted(box.values(), key=lambda b: -len(b)): t = min(load, key=lambda x: x[0]); t[0] += 60 + len(b); t[1] += b
P = load[K][1]; os.makedirs(OUT, exist_ok=True)
json.dump(P, open(os.path.join(OUT, "places.json"), "w")); log("조각", K, "/", N, "칸", len(P))
marine.main()
M = json.load(open(os.path.join(OUT, "marine.json"))); made = int(time.time() * 1000)
ok = {k: v for k, v in M["places"].items() if any(x is not None for x in v.get("wave") or [])}
SRC = "Copernicus Marine Service (CMEMS) global analysis & forecast"
def put(k):
    S.put(f"sea/g/{k}.json", body=json.dumps({"made": made, "marine": {"source": SRC, "times": M["times"], "cellKm": M["cellKm"].get(k), "v": ok[k]}}, separators=(",", ":")).encode(), ctype="application/json", cache="public, max-age=3600")
if len(ok) < len(P) * .4: log("값이 너무 적음", len(ok), len(P)); sys.exit(1)
with ThreadPoolExecutor(12) as ex: list(ex.map(put, ok))
S.put(GZ, body=gzip.compress(json.dumps({"made": made, "source": SRC, "times": M["times"], "cellKm": M["cellKm"], "places": ok}, separators=(",", ":")).encode(), 6), ctype="application/gzip", cache="no-store")
log("올림", len(ok), "/", len(P), "파도 없음", len(P) - len(ok), [p["id"] for p in P if p["id"] not in ok][:200])

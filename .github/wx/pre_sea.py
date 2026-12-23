"""4만 곳 미리 판정(pre_all.mjs, WX_LOCAL=1)이 읽을 바다·대기질 파일을 R2 에서 WX_OUT/sea 로 받는다. 날씨 조각은 같은 작업에서 방금 만든 WX_OUT/grid 를 그대로 읽는다."""
import os, sys, json
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from upload import store  # noqa: E402
from common import OUT  # noqa: E402

S = store(); D = os.path.join(OUT, "sea"); os.makedirs(D, exist_ok=True)
b = S.get("sea/index.json")
if not b: print("sea: 목록 없음"); sys.exit(0)
open(os.path.join(D, "index.json"), "wb").write(b)
ids = [p[0] for p in json.loads(b)["places"] if p[3] or p[4]]
def one(i):
    try:
        x = S.get(f"sea/{i}.json")
        if x: open(os.path.join(D, i + ".json"), "wb").write(x); return 1
    except Exception as e: print("sea", i, str(e)[:80])
    return 0
with ThreadPoolExecutor(24) as P: print("sea: 받음", sum(P.map(one, ids)), "/", len(ids))

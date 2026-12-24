"""미리 판정 결과(WX_OUT/pre/*.json)를 R2 pre/ 로: latest(pre.mjs), all·win(pre_all.mjs). 올리기 방식은 upload.py 의 store() 를 그대로 쓴다. 이름을 주면 그것만."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from upload import store  # noqa: E402
from common import OUT  # noqa: E402

import glob  # noqa: E402

# "hours" = 시각마다 만든 묶음(pre/h/*.json, 이름이 시각%48 이라 이틀마다 덮어써짐)
names = [x for a in (sys.argv[1:] or ["latest"]) for x in (sorted("h/" + os.path.basename(p)[:-5] for p in glob.glob(os.path.join(OUT, "pre", "h", "*.json"))) if a == "hours" else [a])]
for n in names:
    p = os.path.join(OUT, "pre", n + ".json")
    if not os.path.exists(p):
        print(f"pre/{n}: 파일 없음, 건너뜀"); continue
    store().put(f"pre/{n}.json", path=p, ctype="application/json", cache="public, max-age=600")
    print(f"pre/{n}: 올림 {os.path.getsize(p) // 1024}KB")

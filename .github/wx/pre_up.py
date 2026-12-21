"""pre.mjs 결과(WX_OUT/pre/latest.json)를 R2 pre/latest.json 으로. 올리기 방식은 upload.py 의 store() 를 그대로 쓴다."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from upload import store  # noqa: E402
from common import OUT  # noqa: E402

p = os.path.join(OUT, "pre", "latest.json")
if not os.path.exists(p):
    print("pre: 파일 없음, 건너뜀"); sys.exit(0)
store().put("pre/latest.json", path=p, ctype="application/json", cache="public, max-age=300")
print(f"pre: 올림 {os.path.getsize(p) // 1024}KB")

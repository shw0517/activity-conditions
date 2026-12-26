"""pre_kr.mjs 앞뒤: get = R2 pre/{all,win}.json 과 앞으로 14시간 pre/h/* 를 WX_OUT/prekr/in 으로, put = WX_OUT/prekr/out 을 R2 pre/ 로. WX_R2_LOCAL=폴더 면 로컬 시험."""
import glob, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from upload import store  # noqa: E402
from common import OUT  # noqa: E402

D = os.path.join(OUT, "prekr"); H = int(time.time() // 3600)
if sys.argv[1] == "get":
    for n in ["all", "win"] + [f"h/{k}-{(H + i) % 48}" for k in ("all", "win") for i in range(14)]:
        b = store().get(f"pre/{n}.json"); p = os.path.join(D, "in", n + ".json"); os.makedirs(os.path.dirname(p), exist_ok=True)
        if b: open(p, "wb").write(b)
else:
    L = sorted(glob.glob(os.path.join(D, "out", "**", "*.json"), recursive=True), key=lambda p: (p.endswith("out/all.json"), p))   # all.json 의 표시(kr)는 맨 끝에
    for p in L: store().put("pre/" + os.path.relpath(p, os.path.join(D, "out")), path=p, ctype="application/json", cache="public, max-age=600")
    K = sorted(glob.glob(os.path.join(D, "kma", "*")))   # 기상청 칸 묶음: .bin 먼저, 차례표(.json)는 나중. 사흘 지난 발표는 지움
    for p in K: store().put("kma/" + os.path.basename(p), path=p, ctype="application/octet-stream" if p.endswith(".bin") else "application/json", cache="public, max-age=600")
    if K:
        old = time.gmtime(time.time() + 9 * 3600 - 3 * 86400)
        for h in ("02", "05", "08", "11", "14", "17", "20", "23"):
            for x in ("bin", "json"): store().delete(f"kma/{time.strftime('%Y%m%d', old)}{h}00.{x}")
    print("한국 판정 올림", len(L), "개 · 기상청 묶음", len(K))

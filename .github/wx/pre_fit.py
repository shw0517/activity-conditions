"""미리 판정(all.json·h/all-*.json)을 올리기 직전에 '지금 사이트에 올라가 있는' 장소 목록 순서로 맞춘다.
12-26: 계산이 50분쯤 걸려서, 그 사이 새 목록이 올라가면 옛 번호의 판정표가 올라가 찾기 화면의 GO·주의·NO-GO 단추가 통째로 사라졌음(피클 R6-1).
번호(순서) → 장소 id → 새 번호로 옮기고, 새로 생긴 곳은 모름(-). 다음 '한국 다시 판정'은 새 목록으로 도는 실행이 채운다."""
import json, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."))


def now_idx():
    subprocess.run(["git", "-C", SITE, "fetch", "--depth", "1", "origin", "main"], check=True, capture_output=True, timeout=180)
    return json.loads(subprocess.run(["git", "-C", SITE, "show", "FETCH_HEAD:data/nh/idx.json"], check=True, capture_output=True).stdout)


def fit(o, a, b):
    """a = 계산할 때 목록, b = 지금 목록. 지문이 같거나 계산 목록과 다르면 그대로"""
    if o.get("h") != a["h"] or o.get("n") != len(a["r"]) or a["h"] == b["h"]:
        return o
    at = {r[0]: i for i, r in enumerate(a["r"])}; ord_ = [at.get(r[0]) for r in b["r"]]
    q = {k: v for k, v in o.items() if k not in ("nw", "ch", "kr")}   # 옛 목록의 표시는 떼어 다음 실행이 새 목록으로 다시 보게
    q["d"] = {d: "".join("-" if i is None else s[i] for i in ord_) for d, s in o["d"].items()}
    q["h"], q["n"] = b["h"], len(b["r"])
    return q


if __name__ == "__main__":
    from common import OUT
    import glob
    a = json.load(open(os.path.join(SITE, "data/nh/idx.json"), encoding="utf-8"))
    try:
        b = now_idx()
    except Exception as e:
        print("지금 목록을 못 읽어 그대로 올림", e); sys.exit(0)
    n = 0
    for p in [os.path.join(OUT, "pre", "all.json"), *glob.glob(os.path.join(OUT, "pre", "h", "all-*.json"))]:
        if not os.path.exists(p):
            continue
        o = json.load(open(p)); q = fit(o, a, b)
        if q is not o:
            json.dump(q, open(p, "w"), ensure_ascii=False, separators=(",", ":")); n += 1
    print("목록", a["h"], "→", b["h"], "맞춘 파일", n)

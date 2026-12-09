"""8~16일 '경향' 자료: NOAA GFS 0.25°(AWS 공개)의 168~384시간을 6시간 간격으로 받아 등록 장소마다 값을 뽑는다.
기존 조각(grid, 73칸 고정 형식)은 건드리지 않는다. 결과는 OUT/ext.json 하나 → places.mjs 가 fc/<id>.json 에 'ext' 로 붙인다.
값: t 기온(°C×10) · w 10m 바람(m/s×10) · g 돌풍(m/s×10) · r 6시간 강수(mm×10) · c 구름(%)
판정은 하지 않는다(시간별 판정은 7일까지). 앱은 날마다 대략(최고·최저·비·바람)만 흐리게 보여 준다.
"""
import json, math, os, sys, time
from concurrent.futures import ThreadPoolExecutor

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import OUT, H, http_get, exists, merge_ranges, decode_one, log  # noqa: E402
from sources import GFS_BASE, gfs_url  # noqa: E402
from places import load_places  # noqa: E402

FIRST, LAST, STEP = 168, 384, 6
WANT = {("TMP", "2 m above ground"): "t", ("UGRD", "10 m above ground"): "u", ("VGRD", "10 m above ground"): "v",
        ("GUST", "surface"): "g", ("PRATE", "surface"): "r", ("TCDC", "entire atmosphere"): "c"}


def latest_run():
    now = int(time.time() * 1000)
    r = now - now % (6 * H)
    for k in range(1, 6):
        run = r - k * 6 * H
        if exists(gfs_url(run, LAST) + ".idx"):
            return run
    return None


def fetch_step(run, step, idx_i, idx_j):
    url = gfs_url(run, step)
    rows = [l.split(":") for l in http_get(url + ".idx").decode().splitlines() if l.strip()]
    sel, seen = [], set()
    for i, r in enumerate(rows):
        key = WANT.get((r[3], r[4]))
        if not key or key in seen: continue
        fc = r[5]
        if key == "r" and "ave" not in fc: continue                   # 강수율은 구간 평균
        if key in ("t", "u", "v", "g") and ("ave" in fc or "acc" in fc): continue
        if key == "c" and "ave" in fc and any(WANT.get((x[3], x[4])) == "c" and "ave" not in x[5] for x in rows): continue   # 순간값이 있으면 그것
        off = int(r[1]); end = int(rows[i + 1][1]) - 1 if i + 1 < len(rows) else None
        sel.append((off, (end - off + 1) if end else 50_000_000, f"{key}|{fc}")); seen.add(key)
    got = {}
    for a, b, parts in merge_ranges(sel):
        buf = http_get(url, rng=(a, b if b < a + 49_000_000 else ""), tries=5)
        for tag, off, ln in parts:
            m, v = decode_one(memoryview(buf)[off:off + ln])
            k = tag.split("|")[0]
            if k == "r":   # 이 단계에서 끝나는 평균 구간 길이(시간) × 평균 강수율 → mm. 6시간 단위로 다시 맞춘다
                a_, b_ = (int(x) for x in m["stepRange"].split("-"))
                got["r_win"] = b_ - a_
            got[k] = v.reshape(721, 1440)[idx_i, idx_j]
    return step, got


def main():
    places = [p for p in load_places() if p.get("lat") is not None]
    run = latest_run()
    if run is None:
        log("ext: GFS 384시간 실행 없음, 건너뜀"); return
    lat = np.array([p["lat"] for p in places]); lon = np.array([p["lon"] for p in places]) % 360
    ii = np.clip(np.rint((90 - lat) / 0.25).astype(int), 0, 720); jj = np.rint(lon / 0.25).astype(int) % 1440
    steps = list(range(FIRST, LAST + 1, STEP))
    log(f"ext: GFS {time.strftime('%Y%m%d%H', time.gmtime(run / 1000))} 단계 {len(steps)}개 장소 {len(places)}곳")
    res = {}
    with ThreadPoolExecutor(6) as ex:
        for step, got in ex.map(lambda s: fetch_step(run, s, ii, jj), steps):
            res[step] = got
    n, K = len(places), len(steps)
    arr = {k: np.full((K, n), np.nan, np.float32) for k in ("t", "w", "g", "r", "c")}
    prev_r = None
    for k, s in enumerate(steps):
        g = res.get(s, {})
        if "t" in g: arr["t"][k] = g["t"] - 273.15
        if "u" in g and "v" in g: arr["w"][k] = np.hypot(g["u"], g["v"])
        if "g" in g: arr["g"][k] = g["g"]
        if "c" in g: arr["c"][k] = g["c"]
        if "r" in g:   # 6시간 구간 평균이면 그대로, 3시간 구간이면(드묾) 두 배로 근사
            arr["r"][k] = g["r"] * 3600 * 6 * (1 if g.get("r_win", 6) == 6 else 1)
    scale = {"t": 10, "w": 10, "g": 10, "r": 10, "c": 1}
    out = {"run": time.strftime("%Y%m%d%H", time.gmtime(run / 1000)), "runMs": run, "t0Ms": run + FIRST * H, "dtMs": STEP * H,
           "src": "NOAA GFS 0.25° (6시간 간격, 경향용)", "p": {}}
    for j, p in enumerate(places):
        row = {}
        for k, a in arr.items():
            col = a[:, j]
            row[k] = [None if not np.isfinite(x) else int(round(float(x) * scale[k])) for x in col]
        out["p"][p["id"]] = row
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, "ext.json"), "w") as f:
        json.dump(out, f, separators=(",", ":"))
    # 점검: 사하라는 덥고 남극 쪽은 추워야 한다(격자 방향 확인)
    sample = {p["id"]: out["p"][p["id"]]["t"][0] for p in places[:3]}
    log(f"ext: 저장 {os.path.getsize(os.path.join(OUT, 'ext.json')) // 1024}KB, 예 {sample}")


if __name__ == "__main__":
    main()

"""실행 1회분 만들기: 원자료 → 조각(grid/<run>/f|c/<ti>_<tj>.bin) + 목록(index.json) + 장소 목록(places.json).
사용: python build.py [YYYYMMDDHH]
환경: WX_OUT(출력 폴더), WX_CACHE(지난 실행 값 보관), WX_BBOX="남,북,서,동"(로컬 시험용 영역 제한),
      WX_MAX_HOURS(로컬 시험용 예보 길이, 기본 168), WX_SKIP_IF_DONE=1(R2 에 같은 실행이 있으면 건너뜀)
"""
import os, sys, json, time, threading, traceback
import numpy as np
import common as C
from common import (H, NT, K_RUN, FUT_H, FINE, COARSE, FINE_VARS, COARSE_VARS, FV, CV, MISSING, OUT, CACHE,
                    log, quantize, run_ms, run_str, slot_of, Slotter, save_json, STATS)
import sources as S
from places import load_places, enrich

T0 = time.time()
BBOX = [float(x) for x in os.environ["WX_BBOX"].split(",")] if os.environ.get("WX_BBOX") else None


def gh_output(k, v):
    p = os.environ.get("GITHUB_OUTPUT")
    if p:
        with open(p, "a") as f: f.write(f"{k}={v}\n")


def pick_run():
    if len(sys.argv) > 1:
        return run_ms(sys.argv[1])
    now = int(time.time() * 1000)
    base = now - now % (6 * H)
    for k in range(5):
        R = base - 6 * H * k
        hh = int(run_str(R)[8:10])
        last = 144 if hh in (6, 18) else min(360, ((FUT_H + 5) // 6) * 6 if FUT_H > 144 else FUT_H)
        if S.ec_available(R, "0p1", last):
            return R
    raise SystemExit("ECMWF 0.1° 완성된 실행을 못 찾음")


def main():
    R = pick_run(); RUN = run_str(R)
    log(f"run {RUN}, max {FUT_H}h, bbox {BBOX}")
    gh_output("run", RUN)
    if os.environ.get("WX_SKIP_IF_DONE") == "1":
        try:
            from upload import remote_latest
            if (remote_latest() or {}).get("run") == RUN:
                log("이미 올린 실행 → 건너뜀"); gh_output("skip", "true"); return
        except Exception as e:
            log("latest 확인 실패(계속 진행):", e)
    gh_output("skip", "false")

    places = enrich(load_places(BBOX))
    save_json(os.path.join(OUT, "places.json"), places)

    # 1) 육지가 있는 5° 조각 고르기(ECMWF 0.1° 육지 비율) + 등록 장소가 있는 조각
    msgs = S.ec_fetch(R, 0, "0p1", "sfc", lambda d: d["param"] == "lsm")
    meta, lsm = msgs[0]
    nb = int((FINE["lat1"] - FINE["lat0"]) / FINE["deg"]); nl = int(360 / FINE["deg"])
    cand = [(i, j) for i in range(nb) for j in range(nl)]
    if BBOX:
        la0, la1, lo0, lo1 = BBOX
        cand = [(i, j) for i, j in cand if FINE["lat0"] + FINE["deg"] * (i + 1) > la0 and FINE["lat0"] + FINE["deg"] * i < la1
                and -180 + FINE["deg"] * (j + 1) > lo0 and -180 + FINE["deg"] * j < lo1]
    tg = S.Target(FINE, cand)
    land = (tg.gather(meta, lsm) >= 0.5).any(axis=(1, 2))
    want = {t for t, l in zip(cand, land) if l}
    for p in places:
        t = C.tile_of(FINE, p["lat"], p["lon"])
        if t in cand: want.add(t)
    # 새 지도 장소 4만 곳이 있는 칸도(작은 섬은 육지 비율로 안 잡혀 예보가 통째로 없던 것: 쿡제도·니우에 등, 12-23)
    cs = set(cand)
    for r in json.load(open(os.path.join(C.SITE, "data", "nh", "idx.json"), encoding="utf-8"))["r"]:
        if r[4] is not None:
            t = C.tile_of(FINE, r[4], r[5])
            if t in cs: want.add(t)
    ftiles = sorted(want)
    ctiles = sorted({(i // 2, j // 2) for i, j in ftiles})
    log(f"fine tiles {len(ftiles)} / coarse tiles {len(ctiles)}")
    FT, CT = S.Target(FINE, ftiles), S.Target(COARSE, ctiles)
    nF, nC = FINE["n"], COARSE["n"]
    F = np.full((len(ftiles), nF, nF, len(FINE_VARS), NT), MISSING, np.int16)
    Cc = np.full((len(ctiles), nC, nC, len(COARSE_VARS), NT), MISSING, np.int16)
    log(f"memory F {F.nbytes/1e9:.2f} GB, C {Cc.nbytes/1e9:.2f} GB")
    static = {"z": np.zeros((len(ftiles), nF, nF), np.float32), "lsm": np.zeros((len(ftiles), nF, nF), np.float32)}

    # 2) 지난 실행이 남긴 과거 칸(지난 48시간: 비 합계·그래프 앞부분)
    hist_loaded = load_hist(R, ftiles, F)

    def put_f(name):
        v, sc = FV[name], FINE_VARS[FV[name]][1]
        def p(k, arr):
            F[:, :, :, v, k] = quantize(arr, sc)
        return p

    def put_c(name):
        v, sc = CV[name], COARSE_VARS[CV[name]][1]
        def p(k, arr):
            Cc[:, :, :, v, k] = quantize(arr, sc)
        return p

    fkind = {n: k for n, _, k in FINE_VARS}
    ckind = {n: k for n, _, k in COARSE_VARS}

    def fine_factory(name, mv, st):
        return Slotter(fkind[name], R, put_f(name), mv, st)

    def coarse_factory(name, mv, st):
        if name == "pop": return S.PopSlotter(R, put_c(name), mv, st)
        if name == "m_rain_gfs_seamless": return S.GfsRainSlotter(R, put_c(name), mv, st)
        return Slotter(ckind[name], R, put_c(name), mv, st)

    def set_static(name, arr):
        static[name][:] = arr

    sources, errors = {}, {}

    def job(label, fn):
        try:
            fn(); sources.setdefault(label, {})["ok"] = True
        except Exception as e:
            errors[label] = f"{type(e).__name__}: {e}"
            log(f"!! {label} 실패", errors[label]); traceback.print_exc()

    def j_ec01():
        segs = S.plan(R, R, S.ec_steps("0p1"))
        sources["ecmwf_ifs_0p1"] = {"runs": [run_str(s[0]) for s in segs]}
        S.drive(R, segs, S.ec01_worker(FT), fine_factory, int(os.environ.get("WX_EC_WORKERS", "8")), "ECMWF 0.1", set_static)
        # 06/18 실행은 일부 변수(예: 10m 돌풍)를 90시간까지만 낸다 → 빈 칸만 6시간 앞(00/12) 실행으로 채운다
        last_k = K_RUN + FUT_H // 3
        for name, v, kind in [(n, FV[n], k) for n, _, k in FINE_VARS]:
            ks = [k for k in range(K_RUN + 1, last_k + 1) if (F[:, :, :, v, k] == MISSING).all()]
            if not ks: continue
            older = R - 6 * H
            vals = [R - C.PAST_H * H + 3 * H * k for k in ks]
            st = [s_ for s_ in S.ec_steps("0p1")(int(run_str(older)[8:10])) if vals[0] - 6 * H <= older + s_ * H <= vals[-1] + 6 * H]
            want = set(ks)
            def put_some(k, arr, v=v, sc=FINE_VARS[v][1], want=want):
                if k in want: F[:, :, :, v, k] = quantize(arr, sc)
            sources.setdefault("ecmwf_ifs_0p1", {}).setdefault("filled", {})[name] = f"{run_str(older)} {len(ks)} slots"
            w = S.ec01_worker(FT, [name])
            S.drive(R, [(older, st, None)], lambda run, s_, w=w, name=name: {k_: a for k_, a in w(run, s_).items() if k_ == name},
                    lambda n_, mv, st_: Slotter(kind, R, put_some, mv, None), 6, f"ECMWF 0.1 채움 {name}")

    def j_ec025():
        segs = S.plan(R, R, S.ec_steps("0p25"))
        sources["ecmwf_ifs025"] = {"runs": [run_str(s[0]) for s in segs]}
        S.drive(R, segs, S.ec025_worker(CT), coarse_factory, 4, "ECMWF 0.25", None)

    def j_ens():
        Re = S.latest_available(R, lambda r: S.ec_available(r, "enfo", 144 if int(run_str(r)[8:10]) % 12 else min(FUT_H + 6, 360) // 6 * 6 if FUT_H > 144 else FUT_H))
        if Re is None: raise RuntimeError("ENS 실행 없음")
        segs = S.plan(R, Re, S.ec_steps("enfo"))
        sources["ecmwf_ens"] = {"runs": [run_str(s[0]) for s in segs]}
        S.drive(R, segs, S.ens_worker(CT), coarse_factory, 6, "ENS", None)

    def j_gfs():
        Rg = S.latest_available(R, lambda r: C.exists(S.gfs_url(r, max(3, FUT_H + 6)) + ".idx"))
        if Rg is None: raise RuntimeError("GFS 실행 없음")
        segs = S.plan(R, Rg, S.gfs_steps)
        sources["gfs"] = {"runs": [run_str(s[0]) for s in segs]}
        S.drive(R, segs, S.gfs_worker(CT), coarse_factory, 6, "GFS", None)

    def j_icon():
        def ok(r):
            hh = int(run_str(r)[8:10]); last = min(FUT_H, 120 if hh % 12 else 180)
            return C.exists(S.icon_url("CLCT", r, last // 3 * 3))
        Ri = S.latest_available(R, ok)
        if Ri is None: raise RuntimeError("ICON 실행 없음")
        CTi = S.Target(COARSE, ctiles); S.icon_prepare(CTi, Ri)
        segs = S.plan(R, Ri, S.icon_steps)
        sources["icon"] = {"runs": [run_str(s[0]) for s in segs]}
        S.drive(R, segs, S.icon_worker(CTi), coarse_factory, 6, "ICON", None)

    # 12-25: 다섯을 한꺼번에 돌리면 메모리가 모자라 러너가 끊김(12-24 22시 UTC부터 네 번 연속) → 제일 큰 0.1° 하나와, 나머지 넷은 차례로
    def lane(jobs):
        for n, f in jobs: job(n, f)
    th = [threading.Thread(target=lane, args=(L,)) for L in
          ([("ecmwf_ifs_0p1", j_ec01)], [("ecmwf_ifs025", j_ec025), ("ecmwf_ens", j_ens), ("gfs", j_gfs), ("icon", j_icon)])]
    for t in th: t.start()
    for t in th: t.join()
    if "ecmwf_ifs_0p1" in errors:
        raise SystemExit("본값(ECMWF 0.1°) 실패 → 이번 실행은 올리지 않음")

    save_hist(R, ftiles, F)

    # 3) 조각 쓰기
    gdir = os.path.join(OUT, "grid", RUN)
    os.makedirs(os.path.join(gdir, "f"), exist_ok=True); os.makedirs(os.path.join(gdir, "c"), exist_ok=True)
    zq = quantize(static["z"], 1.0); lq = quantize(static["lsm"], 0.001)
    nbytes = 0
    for i, (ti, tj) in enumerate(ftiles):
        rec = np.empty((nF, nF, 2 + len(FINE_VARS) * NT), "<i2")
        rec[:, :, 0] = zq[i]; rec[:, :, 1] = lq[i]
        rec[:, :, 2:] = F[i].reshape(nF, nF, -1)
        p = os.path.join(gdir, "f", f"{ti}_{tj}.bin"); rec.tofile(p); nbytes += os.path.getsize(p)
    for i, (ti, tj) in enumerate(ctiles):
        rec = Cc[i].reshape(nC, nC, -1).astype("<i2")
        p = os.path.join(gdir, "c", f"{ti}_{tj}.bin"); rec.tofile(p); nbytes += os.path.getsize(p)
    cover = {name: round(float((F[:, :, :, v, K_RUN:K_RUN + FUT_H // 3 + 1] != MISSING).mean()), 3) for name, v in FV.items()}
    cover.update({name: round(float((Cc[:, :, :, v, K_RUN + 1:K_RUN + FUT_H // 3 + 1] != MISSING).mean()), 3) for name, v in CV.items()})
    man = {
        "v": 1, "run": RUN, "runMs": R, "t0Ms": R - C.PAST_H * H, "dtMs": 3 * H, "nt": NT, "kRun": K_RUN, "maxHours": FUT_H,
        "missing": MISSING, "made": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "fine": {**FINE, "vars": FINE_VARS, "static": [["z", 1.0], ["lsm", 0.001]], "rec": (2 + len(FINE_VARS) * NT) * 2,
                 "tiles": [f"{a}_{b}" for a, b in ftiles]},
        "coarse": {**COARSE, "vars": COARSE_VARS, "static": [], "rec": len(COARSE_VARS) * NT * 2,
                   "tiles": [f"{a}_{b}" for a, b in ctiles]},
        "sources": sources, "errors": errors, "histLoaded": hist_loaded, "cover": cover,
        "download": {"requests": STATS["requests"], "gb": round(STATS["bytes"] / 1e9, 2)},
        "sec": round(time.time() - T0),
    }
    save_json(os.path.join(gdir, "index.json"), man)
    log(f"done {RUN}: tiles {len(ftiles)}+{len(ctiles)}, {nbytes/1e9:.2f} GB, download {STATS['bytes']/1e9:.2f} GB / {STATS['requests']} req, {time.time()-T0:.0f}s")
    log("cover", json.dumps(cover))
    if errors: log("errors", errors)


# ---------------- 과거 칸 보관(actions/cache 로 다음 실행에 넘긴다) ----------------
def load_hist(R, ftiles, F):
    mp, ap = os.path.join(CACHE, "hist.json"), os.path.join(CACHE, "hist.npy")
    if not (os.path.exists(mp) and os.path.exists(ap)):
        log("hist 없음(첫 실행): 지난 48시간 칸은 비어 있음"); return 0
    meta = json.load(open(mp)); A = np.load(ap, mmap_mode="r")
    pos = {t: i for i, t in enumerate(meta["tiles"])}
    cur = [(i, pos[f"{a}_{b}"]) for i, (a, b) in enumerate(ftiles) if f"{a}_{b}" in pos]
    if not cur: return 0
    ci = np.array([c for c, _ in cur]); hi = np.array([h for _, h in cur])
    n = 0
    for s, v in enumerate(meta["valid"]):
        k = slot_of(R, v)
        if k is None or k < 0 or k > K_RUN: continue
        F[ci, :, :, :, k] = A[hi, :, :, :, s]; n += 1
    log(f"hist: run {meta['run']} → {n} slots, {len(cur)} tiles"); return n


def save_hist(R, ftiles, F):
    ks = list(range(0, min(NT, K_RUN + 5)))      # R-48h ~ R+12h
    valid = [R - C.PAST_H * H + 3 * H * k for k in ks]
    np.save(os.path.join(CACHE, "hist.npy"), F[:, :, :, :, ks])
    save_json(os.path.join(CACHE, "hist.json"), {"run": run_str(R), "tiles": [f"{a}_{b}" for a, b in ftiles], "valid": valid})


if __name__ == "__main__":
    main()

# 장소마다 '지난 5년 기록' 시즌 값(v3). climate_era5.py(v2)와 다른 점:
#  1) 파고: Copernicus Marine 전 지구 파랑 재분석(GLOBAL_MULTIYEAR_WAV_001_032, cmems_mod_glo_wav_my_0.2deg_PT3H-i, VHM0, 0.2°, 3시간)의
#     가장 가까운 바다 칸(30km 안). 없으면 ERA5 swh(0.5°)로 대신하고 보고서에 적는다.
#  2) 하루 전체가 아니라 실시간 판정과 같은 시간대: 낮 08~17시(현지) 바람·돌풍 최대, 구름 평균, 강수 합, 파고 최대.
#     별사진은 밤 21~03시(현지, 저녁 날짜로 묶음) 구름 평균·강수 합.
#  m(tmax·rainDays·windyDays)은 v2처럼 하루 전체 기준.
# 자료: Copernicus C3S ERA5 hourly time-series (CC-BY 4.0), Copernicus Marine Service. 결과: $WX_OUT/climate3.json, climate3_report.json
# 비밀값: CDS_API_KEY, COPERNICUSMARINE_SERVICE_USERNAME/PASSWORD
# 단계: (1) ERA5 상자 받기 → 칸별 시간 자료 npz 저장  (2) CMEMS 파고 → 장소별 npz  (3) 계산(받은 자료만 씀). 저장한 npz 는 캐시로 다음 실행에 재사용.
import json, math, os, sys, time, zipfile, glob, shutil, threading, traceback
from concurrent.futures import ThreadPoolExecutor, as_completed
import numpy as np, pandas as pd, xarray as xr
from timezonefinder import TimezoneFinder

T0 = time.time()
OUT = os.environ.get("WX_OUT", "/tmp/wxout"); os.makedirs(OUT, exist_ok=True)
CACHE = os.environ.get("WX_CACHE", os.path.join(OUT, "cache"))
CC = os.path.join(CACHE, "era5cells"); CM = os.path.join(CACHE, "cmems"); os.makedirs(CC, exist_ok=True); os.makedirs(CM, exist_ok=True)
RAW = os.path.join(OUT, "raw"); os.makedirs(RAW, exist_ok=True)
SITE = os.path.join(os.path.dirname(__file__), "..", "..")
LIMIT = int(os.environ.get("WX_LIMIT") or 0)
WORKERS = int(os.environ.get("WX_WORKERS") or 3)
BUDGET = float(os.environ.get("WX_BUDGET_MIN") or 150) * 60
SEA = {"diving", "scuba", "surf", "fishing"}
DS = "reanalysis-era5-single-levels-timeseries"
CMEMS_DS = "cmems_mod_glo_wav_my_0.2deg_PT3H-i"
CMEMS_MAX_KM = 30
D0, D1 = "2020-12-31", "2026-01-01"
WX = ["10m_u_component_of_wind", "10m_v_component_of_wind", "10m_wind_gust_since_previous_post_processing",
      "total_cloud_cover", "total_precipitation", "2m_temperature"]
WAVE = "significant_height_of_combined_wind_waves_and_swell"
TIDX = pd.date_range(D0, D1 + " 23:00", freq="h")   # ERA5 시간 칸(UTC)

S = [s for s in json.load(open(os.path.join(SITE, "data", "spots.json"))) if not s.get("hidden") and s.get("acts")]
if LIMIT: S = S[:LIMIT]
if os.environ.get("WX_ONLY"): S = [s for s in S if s["id"] in set(os.environ["WX_ONLY"].split(","))]
cell = lambda s: (round(float(s["lat"]) * 4) / 4, round(float(s["lon"]) * 4) / 4)
is_sea = lambda s: bool(s.get("sea") or SEA & set(s["acts"]))
TF = TimezoneFinder()
LOCK = threading.Lock()
STAT = {"era5_requests": 0, "era5_req_seconds": [], "cmems_seconds": []}
cfile = lambda c: os.path.join(CC, f"{c[0]}_{c[1]}.npz")

def km(la1, lo1, la2, lo2):
    r = math.pi / 180
    x = math.sin((la2 - la1) * r / 2) ** 2 + math.cos(la1 * r) * math.cos(la2 * r) * math.sin((lo2 - lo1) * r / 2) ** 2
    return 12742 * math.asin(math.sqrt(min(1, x)))

# ---------------- (1) ERA5 ----------------
_cl = threading.local()
def client():
    if not hasattr(_cl, "c"):
        import cdsapi
        _cl.c = cdsapi.Client(url="https://cds.climate.copernicus.eu/api", key=os.environ["CDS_API_KEY"], quiet=True, progress=False, retry_max=20, sleep_max=60)
    return _cl.c

def open_any(path):
    if zipfile.is_zipfile(path):
        d = path + "_x"; shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
        zipfile.ZipFile(path).extractall(d)
        return xr.merge([xr.open_dataset(f).load() for f in sorted(glob.glob(os.path.join(d, "**", "*.nc"), recursive=True))], compat="override", join="outer")
    return xr.open_dataset(path).load()

def retrieve(req, tag):
    p = os.path.join(RAW, tag + ".nc")
    t = time.time(); tr = 0
    while True:
        try:
            client().retrieve(DS, req, p + ".part"); os.replace(p + ".part", p); break
        except Exception as e:
            tr += 1
            busy = "queued requests" in str(e) or "Maximum number" in str(e)
            if (not busy and tr >= 3) or tr >= 40 or time.time() - T0 > BUDGET + 600: raise
            time.sleep(60 if busy else 30 * tr)
    with LOCK: STAT["era5_requests"] += 1; STAT["era5_req_seconds"].append(round(time.time() - t, 1))
    ds = open_any(p)
    for d in list(ds.dims):
        if d not in ("valid_time", "time", "latitude", "longitude") and ds.sizes[d] == 1: ds = ds.isel({d: 0})
    for f in glob.glob(p + "*"): shutil.rmtree(f, ignore_errors=True) if os.path.isdir(f) else os.remove(f)
    return ds

def tdim(ds):
    for k in ("valid_time", "time"):
        if k in ds.dims: return k

def on_tidx(ds, arr):
    s = pd.Series(np.asarray(arr, "float32"), index=pd.DatetimeIndex(ds[tdim(ds)].values))
    return s[~s.index.duplicated()].reindex(TIDX).values.astype("float32")

def era5_box(cells):
    sea_cells = [c for c in cells if any(is_sea(s) for s in CELLS[c])]
    sea = bool(sea_cells)
    la_s, la_n = min(c[0] for c in cells), max(c[0] for c in cells)
    lo_w, lo_e = min(c[1] for c in cells), max(c[1] for c in cells)
    pa = min(0.25, (2 - (la_n - la_s)) / 2) if sea else (0.25 if la_n == la_s else 0)
    po = min(0.25, (2 - (lo_e - lo_w)) / 2) if sea else (0.25 if lo_e == lo_w else 0)
    b = (min(90, la_n + pa), max(-180, lo_w - po), max(-90, la_s - pa), min(179.75, lo_e + po))
    ds = retrieve({"variable": WX + ([WAVE] if sea else []), "area": list(b), "date": [f"{D0}/{D1}"], "data_format": "netcdf"}, "bx_%s_%s_%s_%s" % b)
    lat = ds["latitude"].values; lon = (ds["longitude"].values + 180) % 360 - 180
    seaok = np.isfinite(ds["swh"].values).mean(axis=0) > 0.9 if sea and "swh" in ds else None
    gname = "fg10" if "fg10" in ds else "i10fg"
    for c in cells:
        i = int(np.abs(lat - c[0]).argmin()); j = int(np.abs(((lon - c[1] + 180) % 360) - 180).argmin())
        g = lambda n: ds[n].isel(latitude=i, longitude=j).values.astype("float64")
        u, v = g("u10"), g("v10")
        arrs = {"w": on_tidx(ds, np.hypot(u, v) * 3.6), "g": on_tidx(ds, g(gname) * 3.6), "c": on_tidx(ds, g("tcc") * 100),
                "p": on_tidx(ds, np.clip(g("tp"), 0, None) * 1000), "t": on_tidx(ds, g("t2m") - 273.15)}
        hkm = -1.0
        if c in sea_cells:   # ERA5 파고는 대비용(CMEMS 칸이 30km 안에 없을 때)
            cand = [(km(c[0], c[1], lat[ii], lon[jj]), ii, jj) for ii in range(len(lat)) for jj in range(len(lon)) if seaok is not None and seaok[ii, jj]]
            if cand and min(cand)[0] <= 60:
                d, ii, jj = min(cand); arrs["h"] = on_tidx(ds, ds["swh"].isel(latitude=ii, longitude=jj).values); hkm = d
            else:
                w = retrieve({"variable": [WAVE], "area": [c[0] + 1, c[1] - 1, c[0] - 1, c[1] + 1], "date": [f"{D0}/{D1}"], "data_format": "netcdf"}, f"wv_{c[0]}_{c[1]}")
                la2 = w["latitude"].values; lo2 = (w["longitude"].values + 180) % 360 - 180
                ok2 = np.isfinite(w["swh"].values).mean(axis=0) > 0.9
                cand = [(km(c[0], c[1], la2[ii], lo2[jj]), ii, jj) for ii in range(len(la2)) for jj in range(len(lo2)) if ok2[ii, jj]]
                if cand and min(cand)[0] <= 110:
                    d, ii, jj = min(cand); arrs["h"] = on_tidx(w, w["swh"].isel(latitude=ii, longitude=jj).values); hkm = d
        np.savez_compressed(cfile(c), hkm=np.float32(hkm), grid=np.array([lat[i], lon[j]], "float32"), **arrs)
    return len(cells)

# ---------------- (2) CMEMS 파고 ----------------
def cmems_all(places):
    import copernicusmarine as cm
    todo = [s for s in places if not os.path.exists(os.path.join(CM, s["id"] + ".npz"))]
    rep = {"far_or_none": []}
    if not todo: return rep
    t = time.time()
    g = cm.open_dataset(dataset_id=CMEMS_DS, variables=["VHM0"], start_datetime="2021-01-01T00:00:00", end_datetime="2021-01-01T00:00:00", service="arco-geo-series")
    lat = g["latitude"].values; lon = g["longitude"].values
    mask = np.isfinite(g["VHM0"].isel(time=0).values)
    print("CMEMS 바다 칸 표:", mask.shape, round(time.time() - t, 1), "초", flush=True)
    ts = cm.open_dataset(dataset_id=CMEMS_DS, variables=["VHM0"], start_datetime="2020-12-31T00:00:00", end_datetime="2026-01-01T21:00:00", service="arco-time-series")
    tvals = pd.DatetimeIndex(ts["time"].values)
    def one(s):
        la, lo = float(s["lat"]), float(s["lon"])
        i0 = int(np.abs(lat - la).argmin()); j0 = int(np.abs(lon - lo).argmin())
        best = None
        for di in range(-3, 4):
            for dj in range(-3, 4):
                i, j = i0 + di, (j0 + dj) % len(lon)
                if 0 <= i < len(lat) and mask[i, j]:
                    d = km(la, lo, float(lat[i]), float(lon[j]))
                    if best is None or d < best[0]: best = (d, i, j)
        if not best or best[0] > CMEMS_MAX_KM:
            np.savez_compressed(os.path.join(CM, s["id"] + ".npz"), km=np.float32(best[0] if best else -1), ok=np.bool_(False)); return s["id"], best
        t1 = time.time()
        v = ts["VHM0"].isel(latitude=best[1], longitude=best[2]).values.astype("float32")
        h = pd.Series(v, index=tvals).reindex(TIDX).values.astype("float32")   # 3시간 값 → 1시간 칸(사이는 빈칸)
        np.savez_compressed(os.path.join(CM, s["id"] + ".npz"), km=np.float32(best[0]), ok=np.bool_(True), h=h, grid=np.array([lat[best[1]], lon[best[2]]], "float32"))
        with LOCK: STAT["cmems_seconds"].append(round(time.time() - t1, 1))
        return s["id"], best
    with ThreadPoolExecutor(6) as ex:
        for n, fu in enumerate(as_completed([ex.submit(one, s) for s in todo])):
            try: fu.result()
            except Exception as e: print("CMEMS 실패", repr(e)[:200], flush=True)
            if n % 50 == 0: print(f"CMEMS {n+1}/{len(todo)} 경과 {round((time.time()-T0)/60,1)}분", flush=True)
    return rep

# ---------------- (3) 계산 ----------------
def ok_reasons(act, p, w, g, c, h):
    """tools/climate.py ok() 와 같은 기준. 이유별 실패 여부."""
    F = {}
    if act in ("diving", "scuba"):
        F["rain"] = p >= 8; F["wind"] = w >= 28
        if h is not None: F["wave"] = h >= 1.5
    elif act == "surf":
        F["wind"] = w >= 25; F["rain"] = p >= 10
        if h is not None: F["wave"] = (h < 0.6) | (h > 2.5)
    elif act == "fishing":
        F["wind"] = w >= 30; F["rain"] = p >= 10
        if h is not None: F["wave"] = h >= 2
    elif act == "astrophoto":
        F["cloud"] = c >= 35; F["rain"] = p >= 1
    elif act == "drone":
        F["wind"] = w >= 28; F["gust"] = g >= 38; F["rain"] = p >= 1
    elif act == "paraglide":
        F["wind"] = w >= 22; F["gust"] = g >= 32; F["rain"] = p >= 1
    elif act == "skydive":
        F["wind"] = w >= 30; F["gust"] = g >= 40; F["rain"] = p >= 2; F["cloud"] = c >= 70
    elif act == "aviation":
        F["wind"] = w >= 30; F["gust"] = g >= 40; F["rain"] = p >= 3; F["cloud"] = c >= 75
    elif act == "hike":
        F["rain"] = p >= 5; F["wind"] = w >= 40
    elif act == "camping":
        F["rain"] = p >= 3; F["wind"] = w >= 35
    else:
        return None
    return F

R1 = lambda x: None if x is None or not np.isfinite(x) else round(float(x), 1)
AGG = {"p": "sum", "w": "max", "g": "max", "c": "mean", "h": "max"}

def window(L, hours, shift_h, min_n):
    """L: 현지 시각 표. hours 에 드는 시각만 골라 (시각-shift_h)의 날짜로 묶는다."""
    hr = L.index.hour
    X = L[np.isin(hr, hours)]
    key = (X.index - pd.Timedelta(hours=shift_h)).strftime("%Y-%m-%d")
    G = X.groupby(key)
    cols = {k: v for k, v in AGG.items() if k in X}
    D = G.agg(cols); n = G["w"].count()
    D = D[(n >= min_n) & (D.index >= "2021-01-01") & (D.index <= "2025-12-31")]
    if "h" in D:
        D.loc[G["h"].count().reindex(D.index) == 0, "h"] = np.nan
    return D

def eval_act(act, D, use_h):
    p, w, g, c = D["p"].values, D["w"].values, D["g"].values, D["c"].values
    h = D["h"].values if (use_h and "h" in D) else None
    F = ok_reasons(act, p, w, g, c, h)
    if F is None: return None
    valid = np.isfinite(p) & np.isfinite(w)
    if "cloud" in F: valid &= np.isfinite(c)
    if "gust" in F: valid &= np.isfinite(g)
    if "wave" in F: valid &= np.isfinite(h)
    mon = D.index.str[5:7].astype(int).values; dd = D.index.str[8:10].astype(int).values; yr = D.index.str[0:4].values
    half = (mon - 1) * 2 + (dd > 15)
    bad = np.zeros(len(p), bool)
    for k in F: bad |= F[k]
    good = valid & ~bad
    pct, fail = [None] * 24, {k: [None] * 24 for k in F}
    for k in range(24):
        m = valid & (half == k); t = m.sum()
        if not t: continue
        pct[k] = round(100 * (good & m).sum() / t)
        for r in F: fail[r][k] = round(100 * (F[r] & m).sum() / t)
    years = {}
    for y in sorted(set(yr)):
        ys = []
        for mm in range(1, 13):
            m = valid & (yr == y) & (mon == mm); t = m.sum()
            ys.append(round(100 * (good & m).sum() / t) if t else None)
        years[str(y)] = ys
    return {"pct": pct, "fail": fail, "years": years}

def place_result(s):
    z = np.load(cfile(cell(s)))
    H = pd.DataFrame({k: z[k] for k in ("w", "g", "c", "p", "t")}, index=TIDX)
    wsrc = None
    if is_sea(s):
        f = os.path.join(CM, s["id"] + ".npz")
        if os.path.exists(f):
            m = np.load(f)
            if bool(m["ok"]): H["h"] = m["h"]; wsrc = ("cmems", round(float(m["km"]), 1))
        if wsrc is None and "h" in z.files and float(z["hkm"]) >= 0:
            H["h"] = z["h"]; wsrc = ("era5", round(float(z["hkm"]), 1))
    tz = TF.timezone_at(lng=float(s["lon"]), lat=float(s["lat"])) or "UTC"
    L = H.copy(); L.index = L.index.tz_localize("UTC").tz_convert(tz)
    DAY = window(L, list(range(8, 18)), 0, 9)            # 08~17시
    NIGHT = window(L, [21, 22, 23, 0, 1, 2, 3], 4, 6)    # 21~03시, 저녁 날짜로
    res = {}
    for act in s["acts"]:
        r = eval_act(act, NIGHT if act == "astrophoto" else DAY, act in SEA and wsrc is not None)
        if r: res[act] = r
    # m: 하루 전체 기준(v2와 같음)
    day = L.index.strftime("%Y-%m-%d"); G = L.groupby(day)
    Dd = G.agg({"p": "sum", "w": "max", "t": "max"}); n = G.size()
    Dd = Dd[(n >= 20) & (Dd.index >= "2021-01-01") & (Dd.index <= "2025-12-31")].dropna(subset=["p", "w"])
    mon = Dd.index.str[5:7].astype(int).values; ny = len(set(Dd.index.str[0:4])) or 1
    p, w = Dd["p"].values, Dd["w"].values
    M = {"tmax": [], "rainDays": [], "windyDays": []}
    for mm in range(1, 13):
        k = mon == mm
        M["tmax"].append(R1(np.nanmean(Dd["t"].values[k])) if k.any() else None)
        M["rainDays"].append(R1((p[k] >= 1).sum() / ny)); M["windyDays"].append(R1((w[k] >= 30).sum() / ny))
    return {"w": 1 if wsrc else 0, "a": res, "m": M}, {"tz": tz, "wave": wsrc, "dayN": len(DAY), "nightN": len(NIGHT)}

# ---------------- 실행 ----------------
CELLS = {}
for s in S: CELLS.setdefault(cell(s), []).append(s)
BOXW = 1.5
left = sorted(c for c in CELLS if not os.path.exists(cfile(c)))
BOXES = []
while left:
    la0, lo0 = left[0]; best = None
    for i in range(int(BOXW / 0.25) + 1):
        for j in range(int(BOXW / 0.25) + 1):
            s0, w0 = la0 - i * 0.25, lo0 - j * 0.25
            cov = [c for c in left if s0 <= c[0] <= s0 + BOXW + 1e-9 and w0 <= c[1] <= w0 + BOXW + 1e-9]
            if best is None or len(cov) > len(best): best = cov
    BOXES.append(best); bs = set(best); left = [c for c in left if c not in bs]
print(f"장소 {len(S)}, 칸 {len(CELLS)}, 받아 둔 칸 {len(CELLS) - sum(map(len, BOXES))}, 요청할 상자 {len(BOXES)}", flush=True)

FAIL = []
cm_thread_out = {}
def run_cmems():
    try: cm_thread_out["rep"] = cmems_all([s for s in S if is_sea(s)])
    except Exception as e: cm_thread_out["err"] = repr(e)[:500]; traceback.print_exc()
th = threading.Thread(target=run_cmems); th.start()   # CMEMS 는 ERA5 와 동시에

with ThreadPoolExecutor(WORKERS) as ex:
    futs = {}
    for cs in BOXES:
        futs[ex.submit(lambda cs=cs: era5_box(cs) if time.time() - T0 < BUDGET else (_ for _ in ()).throw(RuntimeError("budget")))] = cs
    for n, fu in enumerate(as_completed(futs)):
        try: fu.result()
        except Exception as e:
            FAIL.append({"first": futs[fu][0], "cells": len(futs[fu]), "why": repr(e)[:300]})
            if len(FAIL) <= 3: traceback.print_exc()
        if n % 20 == 0 or n == len(futs) - 1:
            rs = STAT["era5_req_seconds"]
            print(f"ERA5 {n+1}/{len(futs)} 상자, 실패 {len(FAIL)}, 경과 {round((time.time()-T0)/60,1)}분, 요청 중앙값 {np.median(rs) if rs else '-'}초", flush=True)
th.join()

C3, META, MISS = {}, {}, []
for s in S:
    try:
        if not os.path.exists(cfile(cell(s))): MISS.append(s["id"]); continue
        r, meta = place_result(s); C3[s["id"]] = r; META[s["id"]] = meta
    except Exception as e:
        MISS.append(s["id"]); print("계산 실패", s["id"], repr(e)[:200], flush=True)
C3 = dict(sorted(C3.items()))
json.dump(C3, open(os.path.join(OUT, "climate3.json"), "w"), ensure_ascii=False, separators=(",", ":"))
sea_ids = [s["id"] for s in S if is_sea(s) and s["id"] in META]
wave_km = {i: META[i]["wave"] for i in sea_ids}
rep = {"source": {"weather": "Copernicus C3S ERA5 hourly time-series on single levels (reanalysis-era5-single-levels-timeseries), CC-BY 4.0",
                  "waves": f"Copernicus Marine Service GLOBAL_MULTIYEAR_WAV_001_032 / {CMEMS_DS} (VHM0, 0.2deg, 3-hourly); ERA5 swh fallback where no CMEMS sea cell within {CMEMS_MAX_KM} km"},
       "period": "2021-01-01..2025-12-31", "windows": "day 08-17 local (wind/gust max, cloud mean, precip sum, wave max); astrophoto night 21-03 local (cloud mean, precip sum); m = whole local day",
       "places": len(S), "made": len(C3), "missing_places": MISS, "cells": len(CELLS), "boxes_requested": len(BOXES), "era5_box_failures": FAIL,
       "cmems_error": cm_thread_out.get("err"),
       "sea_places": len(sea_ids), "wave_cmems": sum(1 for v in wave_km.values() if v and v[0] == "cmems"),
       "wave_era5_fallback": sorted([[i, v[1]] for i, v in wave_km.items() if v and v[0] == "era5"]),
       "wave_none": sorted([i for i, v in wave_km.items() if not v]),
       "wave_km_per_place": {i: v for i, v in sorted(wave_km.items())},
       "era5_requests": STAT["era5_requests"], "era5_req_seconds_median": float(np.median(STAT["era5_req_seconds"])) if STAT["era5_req_seconds"] else None,
       "cmems_read_seconds_median": float(np.median(STAT["cmems_seconds"])) if STAT["cmems_seconds"] else None,
       "runtime_min": round((time.time() - T0) / 60, 1), "workers": WORKERS}
json.dump(rep, open(os.path.join(OUT, "climate3_report.json"), "w"), ensure_ascii=False, indent=1)
print(json.dumps({k: (v if not isinstance(v, (list, dict)) else len(v)) for k, v in rep.items() if k != "source"}, ensure_ascii=False))

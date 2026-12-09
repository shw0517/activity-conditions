# 장소마다 '지난 5년 기록' 시즌 값을 ERA5 시간별 점 시계열(2021~2025)로 다시 계산하고, 이번에는 왜 못 갔는지(비·바람·돌풍·파도·구름)도 남긴다.
# 자료: Copernicus Climate Change Service, "ERA5 hourly time-series data on single levels" (reanalysis-era5-single-levels-timeseries, CC-BY 4.0).
# 가까운 0.25° 칸들을 최대 2°×2° 영역 하나로 묶어 요청한다(이 자료는 대기열 한도가 작아 요청 수를 줄여야 함). 날씨는 장소 칸, 파고는 영역 안 가장 가까운 바다 칸(60km 안, 없으면 둘레 1° 따로).
# 하루 기준은 tools/climate.py 의 ok() 와 같다(현지 날짜 기준). 결과: $WX_OUT/climate2.json, climate2_report.json. 비밀값: CDS_API_KEY
# 환경변수: WX_LIMIT(시험용 장소 수), WX_WORKERS(동시 요청 수), WX_BUDGET_MIN(이 시간이 지나면 새 요청을 멈추고 저장)
import json, math, os, sys, time, zipfile, glob, shutil, threading, traceback
from concurrent.futures import ThreadPoolExecutor, as_completed
import numpy as np, pandas as pd, xarray as xr
from timezonefinder import TimezoneFinder

T0 = time.time()
OUT = os.environ.get("WX_OUT", "/tmp/wxout"); os.makedirs(OUT, exist_ok=True)
CACHE = os.environ.get("WX_CACHE", os.path.join(OUT, "cache")); os.makedirs(CACHE, exist_ok=True)   # 장소별 결과(다시 돌릴 때 건너뜀)
RAW = os.path.join(OUT, "raw"); os.makedirs(RAW, exist_ok=True)
SITE = os.path.join(os.path.dirname(__file__), "..", "..")
LIMIT = int(os.environ.get("WX_LIMIT") or 0)
WORKERS = int(os.environ.get("WX_WORKERS") or 2)
BUDGET = float(os.environ.get("WX_BUDGET_MIN") or 160) * 60
SEA = {"diving", "scuba", "surf", "fishing"}
DS = "reanalysis-era5-single-levels-timeseries"
D0, D1 = "2020-12-31", "2026-01-01"   # 현지 날짜로 2021-01-01~2025-12-31 을 채우려고 앞뒤 하루씩 더
WX = ["10m_u_component_of_wind", "10m_v_component_of_wind", "10m_wind_gust_since_previous_post_processing",
      "total_cloud_cover", "total_precipitation", "2m_temperature"]
WAVE = "significant_height_of_combined_wind_waves_and_swell"

S = [s for s in json.load(open(os.path.join(SITE, "data", "spots.json"))) if not s.get("hidden") and s.get("acts")]
if LIMIT: S = S[:LIMIT]
cell = lambda s: (round(float(s["lat"]) * 4) / 4, round(float(s["lon"]) * 4) / 4)
is_sea = lambda s: bool(s.get("sea") or SEA & set(s["acts"]))
TF = TimezoneFinder()

_cl = threading.local()
def client():
    if not hasattr(_cl, "c"):
        import cdsapi
        _cl.c = cdsapi.Client(url="https://cds.climate.copernicus.eu/api", key=os.environ["CDS_API_KEY"], quiet=True, progress=False, retry_max=20, sleep_max=60)
    return _cl.c

STAT = {"requests": 0, "req_seconds": [], "req_mb": [], "errors": []}
LOCK = threading.Lock()

def open_any(path):
    """받은 파일(netcdf 하나 또는 zip 안의 여러 개)을 하나의 Dataset 으로."""
    if zipfile.is_zipfile(path):
        d = path + "_x"; shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
        zipfile.ZipFile(path).extractall(d)
        fs = sorted(glob.glob(os.path.join(d, "**", "*.nc"), recursive=True))
        dss = [xr.open_dataset(f).load() for f in fs]
        if not dss:   # csv 로 왔을 때 대비
            raise RuntimeError("zip 안에 nc 없음: " + str(os.listdir(d)))
        return xr.merge(dss, compat="override", join="outer")
    return xr.open_dataset(path).load()

def retrieve(req, tag):
    p = os.path.join(RAW, tag + ".nc")
    if os.path.exists(p) and os.path.getsize(p) > 0: return open_any(p)
    t = time.time(); tr = 0
    while True:
        try:
            client().retrieve(DS, req, p + ".part"); os.replace(p + ".part", p); break
        except Exception as e:
            tr += 1
            busy = "queued requests" in str(e) or "Maximum number" in str(e)
            if (not busy and tr >= 3) or tr >= 40 or time.time() - T0 > BUDGET + 600: raise
            time.sleep(60 if busy else 30 * tr)
    with LOCK: STAT["requests"] += 1; STAT["req_seconds"].append(round(time.time() - t, 1)); STAT["req_mb"].append(round(os.path.getsize(p) / 1e6, 1))
    return open_any(p)

def tdim(ds):
    for k in ("valid_time", "time", "date"):
        if k in ds.dims or k in ds.coords: return k
    raise RuntimeError("시간 축 없음: " + str(list(ds.coords)))

def series(ds, name):
    v = ds[name]
    for d in list(v.dims):
        if d not in ("valid_time", "time") and v.sizes[d] == 1: v = v.isel({d: 0})
    return v

_SHOWN = False
def frame_at(ds, i, j):
    """상자 자료에서 (i,j) 칸의 시간별 표."""
    t = pd.DatetimeIndex(ds[tdim(ds)].values)
    g = lambda n: ds[n].isel(latitude=i, longitude=j).values.astype("float64").reshape(-1)
    u, v = g("u10"), g("v10")
    return pd.DataFrame({"w": np.hypot(u, v) * 3.6, "g": g("fg10" if "fg10" in ds else "i10fg") * 3.6, "c": g("tcc") * 100,
                         "p": np.clip(g("tp"), 0, None) * 1000, "t": g("t2m") - 273.15}, index=t)

def get_box(b, sea):
    N, W, S_, E = b
    ds = retrieve({"variable": WX + ([WAVE] if sea else []), "area": [N, W, S_, E], "date": [f"{D0}/{D1}"], "data_format": "netcdf"},
                  f"bx_{N}_{W}_{S_}_{E}_{int(sea)}")
    for d in list(ds.dims):
        if d not in ("valid_time", "time", "latitude", "longitude") and ds.sizes[d] == 1: ds = ds.isel({d: 0})
    global _SHOWN
    if not _SHOWN:
        _SHOWN = True
        print("변수·단위:", {k: (ds[k].attrs.get("units"), ds[k].dims) for k in ds.data_vars}, "크기", dict(ds.sizes), flush=True)
    return ds

def get_wave_area(la, lo, half):
    """둘레 영역에서 가장 가까운 바다 칸의 시간별 파고. (시계열, 떨어진 km) 또는 None"""
    N, S_, W, E = la + half, la - half, lo - half, lo + half
    ds = retrieve({"variable": [WAVE], "area": [N, W, S_, E], "date": [f"{D0}/{D1}"], "data_format": "netcdf"}, f"wv_{la}_{lo}_{half}")
    v = ds["swh"]; td = tdim(ds)
    lat = ds["latitude"].values; lon = ds["longitude"].values
    best = None
    for i, a in enumerate(lat):
        for j, b in enumerate(lon):
            col = v.isel(latitude=i, longitude=j).values
            if np.isfinite(col).mean() < 0.9: continue
            d = math.hypot(a - la, ((b - lo + 180) % 360 - 180) * math.cos(math.radians(la))) * 111
            if best is None or d < best[0]: best = (d, i, j)
    if not best: return None
    d, i, j = best
    return pd.Series(v.isel(latitude=i, longitude=j).values.astype("float64").reshape(-1), index=pd.DatetimeIndex(ds[td].values)), round(d)

def ok_reasons(act, p, w, g, c, h):
    """tools/climate.py ok() 와 같은 기준. 각 이유별 실패 여부(bool 배열)를 돌려준다. 해당 없는 이유는 없음."""
    F = {}
    hv = None if h is None else h
    if act in ("diving", "scuba"):
        F["rain"] = p >= 8; F["wind"] = w >= 28
        if hv is not None: F["wave"] = hv >= 1.5
    elif act == "surf":
        F["wind"] = w >= 25; F["rain"] = p >= 10
        if hv is not None: F["wave"] = (hv < 0.6) | (hv > 2.5)
    elif act == "fishing":
        F["wind"] = w >= 30; F["rain"] = p >= 10
        if hv is not None: F["wave"] = hv >= 2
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

def place_result(s, H, wave_ok):
    tz = TF.timezone_at(lng=float(s["lon"]), lat=float(s["lat"])) or "UTC"
    L = H.copy(); L.index = L.index.tz_localize("UTC").tz_convert(tz)
    day = L.index.strftime("%Y-%m-%d")
    agg = {"p": "sum", "w": "max", "g": "max", "c": "mean", "t": "max"}
    if wave_ok: agg["h"] = "max"
    G = L.groupby(day)
    Dd = G.agg(agg); n = G.size()
    Dd = Dd[(n >= 20) & (Dd.index >= "2021-01-01") & (Dd.index <= "2025-12-31")]
    Dd = Dd.dropna(subset=["p", "w"])
    mon = Dd.index.str[5:7].astype(int).values; dd = Dd.index.str[8:10].astype(int).values; yr = Dd.index.str[0:4].values
    half = (mon - 1) * 2 + (dd > 15)
    p, w, g, c = Dd["p"].values, Dd["w"].values, Dd["g"].values, Dd["c"].values
    h = Dd["h"].values if wave_ok else None
    res = {}
    for act in s["acts"]:
        F = ok_reasons(act, p, w, g, c, h if act in SEA else None)
        if F is None: continue
        valid = np.isfinite(p) & np.isfinite(w)
        if act == "astrophoto": valid &= np.isfinite(c)
        if "gust" in F: valid &= np.isfinite(g)
        if "cloud" in F and act != "astrophoto": valid &= np.isfinite(c)
        if "wave" in F: valid &= np.isfinite(h)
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
        res[act] = {"pct": pct, "fail": fail, "years": years}
    nyears = len(set(yr)) or 1
    M = {"tmax": [], "rainDays": [], "windyDays": []}
    for mm in range(1, 13):
        m = mon == mm
        M["tmax"].append(R1(np.nanmean(Dd["t"].values[m])) if m.any() else None)
        M["rainDays"].append(R1((p[m] >= 1).sum() / nyears))
        M["windyDays"].append(R1((w[m] >= 30).sum() / nyears))
    return {"w": 1 if wave_ok else 0, "a": res, "m": M}, tz, len(Dd)

# 0.25° 칸을 최대 BOXW°(+바다면 둘레 0.25°) 상자로 묶어 요청 수를 줄인다(이 자료는 영역 요청이 최대 2°×2°).
BOXW = float(os.environ.get("WX_BOX") or 1.5)
CELLS = {}
for s in S: CELLS.setdefault(cell(s), []).append(s)
done = {}
for s in S:
    f = os.path.join(CACHE, s["id"] + ".json")
    if os.path.exists(f): done[s["id"]] = json.load(open(f))
left = sorted(k for k, v in CELLS.items() if any(s["id"] not in done for s in v))
BOXES = []
while left:
    la0, lo0 = left[0]; best = None
    for i in range(int(BOXW / 0.25) + 1):
        for j in range(int(BOXW / 0.25) + 1):
            s0, w0 = la0 - i * 0.25, lo0 - j * 0.25
            cov = [c for c in left if s0 <= c[0] <= s0 + BOXW + 1e-9 and w0 <= c[1] <= w0 + BOXW + 1e-9]
            if best is None or len(cov) > len(best): best = cov
    BOXES.append(best); bs = set(best); left = [c for c in left if c not in bs]
print(f"장소 {len(S)}, 칸 {len(CELLS)}, 이미 끝난 장소 {len(done)}, 요청할 상자 {len(BOXES)}", flush=True)
FAIL = []

def km(a, b, la, lo): return math.hypot(a - la, ((b - lo + 180) % 360 - 180) * math.cos(math.radians(la))) * 111

def work(cells):
    if time.time() - T0 > BUDGET: return cells, "skip_budget", None
    places = [s for c in cells for s in CELLS[c] if s["id"] not in done]
    sea = any(is_sea(s) for s in places)
    la_s, la_n = min(c[0] for c in cells), max(c[0] for c in cells)
    lo_w, lo_e = min(c[1] for c in cells), max(c[1] for c in cells)
    pa = min(0.25, (2 - (la_n - la_s)) / 2) if sea else (0.25 if la_n == la_s else 0)
    po = min(0.25, (2 - (lo_e - lo_w)) / 2) if sea else (0.25 if lo_e == lo_w else 0)
    b = (min(90, la_n + pa), max(-180, lo_w - po), max(-90, la_s - pa), min(179.75, lo_e + po))
    ds = get_box(b, sea)
    lat = ds["latitude"].values; lon = ds["longitude"].values
    lon180 = (lon + 180) % 360 - 180
    seaok = None
    if sea and "swh" in ds:
        seaok = np.isfinite(ds["swh"].values).mean(axis=0) > 0.9   # (lat, lon)
    out = {}
    for c in cells:
        i = int(np.abs(lat - c[0]).argmin()); j = int(np.abs(((lon180 - c[1] + 180) % 360) - 180).argmin())
        H = frame_at(ds, i, j)
        winfo = None
        if any(is_sea(s) for s in CELLS[c]):
            cand = []
            if seaok is not None:
                for ii in range(len(lat)):
                    for jj in range(len(lon)):
                        if seaok[ii, jj]: cand.append((km(lat[ii], lon180[jj], c[0], c[1]), ii, jj))
            if cand and min(cand)[0] <= 60:
                d, ii, jj = min(cand)
                H["h"] = ds["swh"].isel(latitude=ii, longitude=jj).values.astype("float64").reshape(-1)
                winfo = ("cell" if d < 1 else "near", round(d))
            else:   # 상자 안에 가까운 바다 칸이 없으면 둘레 1° 영역을 따로 받는다
                r = get_wave_area(c[0], c[1], 1.0)
                if r and r[1] <= 110: H["h"] = r[0].reindex(H.index).values; winfo = ("near", r[1])
        for s in CELLS[c]:
            if s["id"] in done: continue
            wave_ok = is_sea(s) and winfo is not None
            r, tz, nd = place_result(s, H, wave_ok)
            meta = {"tz": tz, "days": nd, "wave": winfo, "grid": [float(lat[i]), float(lon180[j])]}
            json.dump({"r": r, "meta": meta}, open(os.path.join(CACHE, s["id"] + ".json"), "w"), separators=(",", ":"))
            out[s["id"]] = {"r": r, "meta": meta}
    for f in glob.glob(os.path.join(RAW, "bx_%s_%s_%s_%s_*" % b)): shutil.rmtree(f, ignore_errors=True) if os.path.isdir(f) else os.remove(f)
    return cells, "ok", out

n_ok = 0
with ThreadPoolExecutor(WORKERS) as ex:
    futs = {ex.submit(work, cs): cs for cs in BOXES}
    for i, fu in enumerate(as_completed(futs)):
        k = futs[fu]
        try:
            k, st, out = fu.result()
            if st == "ok": done.update(out); n_ok += 1
            else: FAIL.append({"cells": len(k), "first": k[0], "why": st})
        except Exception as e:
            FAIL.append({"cells": len(k), "first": k[0], "why": repr(e)[:300]})
            if len(FAIL) <= 3: traceback.print_exc()
        if i % 20 == 0 or i == len(futs) - 1:
            rs = STAT["req_seconds"]
            print(f"{i+1}/{len(futs)} 상자, 장소 {len(done)}, 실패 {len(FAIL)}, 경과 {round((time.time()-T0)/60,1)}분, 요청당 중앙값 {np.median(rs) if rs else '-'}초", flush=True)

C2 = {sid: done[sid]["r"] for sid in sorted(done)}
json.dump(C2, open(os.path.join(OUT, "climate2.json"), "w"), ensure_ascii=False, separators=(",", ":"))
far = sorted([(sid, d["meta"]["wave"][1]) for sid, d in done.items() if d["meta"].get("wave") and d["meta"]["wave"][0] == "near"], key=lambda x: -x[1])
sea_nowave = [s["id"] for s in S if is_sea(s) and s["id"] in done and not done[s["id"]]["meta"].get("wave")]
rs = STAT["req_seconds"]
rep = {"source": "Copernicus C3S ERA5 hourly time-series on single levels (reanalysis-era5-single-levels-timeseries), CC-BY 4.0; 2021-01-01..2025-12-31, local-day aggregation",
       "places": len(S), "made": len(C2), "cells": len(CELLS), "boxes": len(BOXES), "box_deg": BOXW, "box_failures": FAIL,
       "missing_places": [s["id"] for s in S if s["id"] not in done],
       "sea_places_no_wave": sea_nowave, "wave_from_nearby_cell_km": far[:80],
       "requests": STAT["requests"], "req_seconds_median": float(np.median(rs)) if rs else None,
       "req_seconds_max": max(rs) if rs else None, "req_mb_median": float(np.median(STAT["req_mb"])) if STAT["req_mb"] else None, "runtime_min": round((time.time() - T0) / 60, 1), "workers": WORKERS}
json.dump(rep, open(os.path.join(OUT, "climate2_report.json"), "w"), ensure_ascii=False, indent=1)
print(json.dumps({k: (v if not isinstance(v, list) else len(v)) for k, v in rep.items()}, ensure_ascii=False))
if FAIL: print("실패 예:", FAIL[:5])

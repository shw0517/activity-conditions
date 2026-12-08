# 바다 장소의 달별 평균 수온(지난 기록)을 ERA5 월평균(2021~2025, 0.25°)으로 다시 계산한다. 결과: $WX_OUT/sst.json, sst_report.json
# 전에는 Open-Meteo Marine 의 2024년 달마다 3일만 써서 얇았고(2024 여름 고수온 해가 그대로 들어감), Open-Meteo 무료판은 비상업이었다.
# 자료: Copernicus Climate Change Service, ERA5 monthly averaged data on single levels (sea_surface_temperature). 비밀값: CDS_API_KEY
# 해안 장소는 바로 밑 칸이 육지(값 없음)일 수 있어서 가장 가까운 바다 칸(최대 약 100km)을 쓴다.
import json, math, os, sys
import numpy as np
OUT = os.environ.get("WX_OUT", "/tmp/wxout"); os.makedirs(OUT, exist_ok=True)
SITE = os.path.join(os.path.dirname(__file__), "..", "..")
SEA = {"diving", "scuba", "surf", "fishing"}
S = [s for s in json.load(open(os.path.join(SITE, "data", "spots.json"))) if not s.get("hidden") and (s.get("sea") or SEA & set(s.get("acts") or []))]
nc = os.path.join(OUT, "era5_sst.nc")
if not os.path.exists(nc):
    import cdsapi
    c = cdsapi.Client(url="https://cds.climate.copernicus.eu/api", key=os.environ["CDS_API_KEY"], quiet=True)
    c.retrieve("reanalysis-era5-single-levels-monthly-means", {
        "product_type": ["monthly_averaged_reanalysis"], "variable": ["sea_surface_temperature"],
        "year": [str(y) for y in range(2021, 2026)], "month": [f"{m:02d}" for m in range(1, 13)], "time": ["00:00"],
        "data_format": "netcdf", "download_format": "unarchived"}, nc)
import xarray as xr
ds = xr.open_dataset(nc)
v = ds["sst"]
if "expver" in v.dims: v = v.max("expver")   # 최근 달은 ERA5T 와 ERA5 가 칸이 나뉘어 올 때가 있다
tdim = "valid_time" if "valid_time" in v.dims else "time"
clim = v.groupby(f"{tdim}.month").mean(tdim) - 273.15   # 12 × 위도 × 경도, ℃
lat = ds["latitude"].values; lon = ds["longitude"].values   # 위도 90→-90, 경도 0→359.75
A = clim.values   # (12, nlat, nlon)
ok = np.isfinite(A).all(axis=0)
def nearest(la, lo):
    lo360 = lo % 360
    i = int(np.abs(lat - la).argmin()); j = int(np.abs(((lon - lo360 + 180) % 360) - 180).argmin())
    for r in range(0, 5):   # 0.25°씩 넓혀 가며(최대 1°, 약 100km) 가장 가까운 바다 칸
        best = None
        for di in range(-r, r + 1):
            for dj in range(-r, r + 1):
                if max(abs(di), abs(dj)) != r: continue
                ii, jj = i + di, (j + dj) % len(lon)
                if 0 <= ii < len(lat) and ok[ii, jj]:
                    d = math.hypot((lat[ii] - la), ((lon[jj] - lo360 + 180) % 360 - 180) * math.cos(math.radians(la)))
                    if best is None or d < best[0]: best = (d, ii, jj)
        if best: return best[1], best[2], round(best[0] * 111)
    return None
R, far, none = {}, [], []
for s in S:
    n = nearest(float(s["lat"]), float(s["lon"]))
    if not n: none.append(s["id"]); continue
    ii, jj, km = n
    R[s["id"]] = [round(float(x)) for x in A[:, ii, jj]]
    if km > 30: far.append((s["id"], km))
json.dump(R, open(os.path.join(OUT, "sst.json"), "w"), separators=(",", ":"))
rep = {"places": len(S), "made": len(R), "none": none, "far_over_30km": far[:60], "source": "ERA5 monthly means 2021-2025 (C3S)"}
json.dump(rep, open(os.path.join(OUT, "sst_report.json"), "w"), ensure_ascii=False, indent=1)
print(json.dumps({k: (v if not isinstance(v, list) else len(v)) for k, v in rep.items()}, ensure_ascii=False))

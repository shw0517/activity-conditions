"""4단계 대기질: CAMS 전 지구 대기 조성 예보(Copernicus Atmosphere Data Store)에서 PM10·PM2.5·에어로졸 광학 두께(550nm)를 받아
등록 장소마다 3시간 값(5일)을 뽑는다. Open-Meteo 대기질 API 를 대신한다(같은 CAMS 자료, 출처 표시: Copernicus Atmosphere Monitoring Service).
- 자료: cams-global-atmospheric-composition-forecasts, 단일 층, 00시 실행, 0~120시간(3시간 간격), 0.4°
- 단위: PM 은 kg/m³ → µg/m³(×1e9), AOD 는 그대로
- 장소: 가장 가까운 칸(0.4° 칸이라 해안·내륙 구분 없이)
환경: ADS_API_KEY(ADS 개인 열쇠). 처음 한 번 ADS 누리집에서 자료 라이선스 동의가 필요할 수 있다(오류 문구에 나옴).
사용: python air.py [YYYY-MM-DD]   → $WX_OUT/air.json  {run, times:[UTC ms], places:{id:{pm10:[], pm25:[], aod:[]}}}
"""
import json, os, sys, time, datetime as dt
import numpy as np

OUT = os.environ.get("WX_OUT", os.path.join(os.path.dirname(__file__), "_out"))
SITE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
VARS = {"particulate_matter_10um": "pm10", "particulate_matter_2.5um": "pm25", "total_aerosol_optical_depth_550nm": "aod"}


def log(*a):
    print(*a, flush=True)


def places():
    p = os.path.join(OUT, "places.json")
    if os.path.exists(p): return json.load(open(p))
    return [s for s in json.load(open(os.path.join(SITE, "data", "spots.json"))) if not s.get("hidden") and s.get("acts")]


def main():
    import cdsapi, xarray as xr
    day = sys.argv[1] if len(sys.argv) > 1 else None
    tries = [day] if day else [(dt.datetime.utcnow() - dt.timedelta(days=k)).strftime("%Y-%m-%d") for k in (0, 1)]
    c = cdsapi.Client(url="https://ads.atmosphere.copernicus.eu/api", key=os.environ["ADS_API_KEY"], quiet=True)
    os.makedirs(OUT, exist_ok=True); target = os.path.join(OUT, "cams.nc"); t0 = time.time(); used = None; err = None
    for d in tries:
        try:
            c.retrieve("cams-global-atmospheric-composition-forecasts", {
                "date": [f"{d}/{d}"], "time": ["00:00"], "type": ["forecast"],
                "leadtime_hour": [str(h) for h in range(0, 121, 3)], "variable": list(VARS), "data_format": "netcdf",
            }, target)
            used = d; break
        except Exception as e:
            err = str(e); log("cams 실패", d, err[:300])
    if not used:
        json.dump({"error": err}, open(os.path.join(OUT, "air_report.json"), "w")); sys.exit(1)
    ds = xr.open_dataset(target)
    lat = ds["latitude"].values; lon = ds["longitude"].values
    # 시간: forecast_reference_time + forecast_period, 또는 valid_time
    if "valid_time" in ds.coords or "valid_time" in ds:
        vt = np.asarray(ds["valid_time"].values).reshape(-1)
    else:
        vt = (np.datetime64(f"{used}T00:00") + ds["forecast_period"].values).reshape(-1)
    times = (vt.astype("datetime64[ms]").astype("int64")).tolist()
    P = places(); out = {}
    lon360 = lon.max() > 180
    for p in P:
        lo = p["lon"] % 360 if lon360 else p["lon"]
        i = int(np.abs(lat - p["lat"]).argmin()); j = int(np.abs(lon - lo).argmin())
        o = {}
        for v, k in VARS.items():
            name = next((n for n in ds.data_vars if n in (v, {"particulate_matter_10um": "pm10", "particulate_matter_2.5um": "pm2p5", "total_aerosol_optical_depth_550nm": "aod550"}[v])), None)
            if not name: continue
            a = np.asarray(ds[name].values).reshape(len(times), len(lat), len(lon))[:, i, j]
            if k != "aod": a = a * 1e9
            o[k] = [None if not np.isfinite(x) else round(float(x), 1 if k != "aod" else 3) for x in a]
        out[p["id"]] = o
    body = {"run": used, "source": "CAMS global atmospheric composition forecasts (Copernicus Atmosphere Monitoring Service)", "times": times, "places": out}
    json.dump(body, open(os.path.join(OUT, "air.json"), "w"), separators=(",", ":"))
    rep = {"run": used, "places": len(out), "steps": len(times), "vars": list(ds.data_vars), "sec": round(time.time() - t0), "mb": round(os.path.getsize(target) / 1e6, 1)}
    json.dump(rep, open(os.path.join(OUT, "air_report.json"), "w")); log("air", json.dumps(rep))


if __name__ == "__main__":
    main()

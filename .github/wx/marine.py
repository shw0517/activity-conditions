"""4단계 바다: Copernicus Marine(CMEMS) 전 지구 예보로 바다 장소의 파도·너울·수온·해류·조위를 fc/<id>.json 에 넣는다.
Open-Meteo 바다 API 를 대신한다(상업 이용 가능: Copernicus Marine 서비스 약관, 출처 표시).

자료(분석·예보, 매일 갱신, 약 10일 앞까지):
- 파도: cmems_mod_glo_wav_anfc_0.083deg_PT3H-i  VHM0(유의파고) VMDR(평균 파향) VTM10(평균 주기, 판정에 씀) VTPK(첨두 주기)
        VHM0_SW1 VMDR_SW1 VTM01_SW1(제1 너울 파고·방향·주기)
- 물리: cmems_mod_glo_phy_anfc_0.083deg_PT1H-m  thetao(표층 수온). 이 시간 자료의 zos 는 조석이 빠져 있어(하루 폭 수 cm) 쓰지 않는다
- 해류: cmems_mod_glo_phy_anfc_merged-uv_PT1H-i(SMOC) utotal vtotal(조류 포함)
- 조위: cmems_mod_glo_phy_anfc_merged-sl_PT1H-i total_sea_level(조석 ocean_tide + 해일·기압 포함, 1시간)
장소 좌표가 육지 칸(해안)이면 주변 ±4칸(약 35km) 안에서 값이 있는 가장 가까운 바다 칸을 쓴다(거리 기록).
시간: 3시간 값은 1시간으로 직선 보간(방향은 가까운 시각 값), fc 의 times(UTC ms)에 맞춘다.
환경: COPERNICUSMARINE_SERVICE_USERNAME / COPERNICUSMARINE_SERVICE_PASSWORD (GitHub 비밀값 CMEMS_USERNAME / CMEMS_PASSWORD)
사용: python marine.py   (WX_OUT/places.json 필요) → WX_OUT/marine.json {times:[UTC ms, 1시간], places:{id:{wave,...}}, cellKm:{id:km}}
     WX_MARINE_ONLY=id,id 시험용
"""
import json, math, os, sys, time
import numpy as np

OUT = os.environ.get("WX_OUT", os.path.join(os.path.dirname(__file__), "_out"))
WAV = "cmems_mod_glo_wav_anfc_0.083deg_PT3H-i"
PHY = "cmems_mod_glo_phy_anfc_0.083deg_PT1H-m"
SMOC = "cmems_mod_glo_phy_anfc_merged-uv_PT1H-i"   # 해류: 조류·스토크스 포함 전체 해류(utotal/vtotal). Open-Meteo 도 이 자료
SSH15 = "cmems_mod_glo_phy_anfc_merged-sl_PT1H-i"   # 조위: 합친 해수면(조석·폭풍해일·기압 포함 total_sea_level)
WAV_VARS = {"VHM0": "wave", "VMDR": "waveDir", "VTM10": "wavePeriod", "VTPK": "wavePeakPeriod", "VHM0_SW1": "swell", "VMDR_SW1": "swellDir", "VTM01_SW1": "swellPeriod"}
PHY_VARS = {"thetao": "sst"}
SMOC_VARS = {"utotal": "_uo", "vtotal": "_vo"}
SSH_VARS = {"total_sea_level": "tide"}
DIRS = {"waveDir", "swellDir"}


def log(*a):
    print(*a, flush=True)


def km(a, b, c, d):
    r = math.pi / 180
    x = math.sin((c - a) * r / 2) ** 2 + math.cos(a * r) * math.cos(c * r) * math.sin((d - b) * r / 2) ** 2
    return 12742 * math.asin(math.sqrt(x))


def open_ds(cm, dataset_id, variables, t0, t1, lat0, lat1, lon0, lon1):
    kw = dict(dataset_id=dataset_id, variables=variables, start_datetime=t0, end_datetime=t1,
              minimum_latitude=lat0, maximum_latitude=lat1, minimum_longitude=lon0, maximum_longitude=lon1)
    try:
        return cm.open_dataset(**kw, minimum_depth=0, maximum_depth=1)
    except TypeError:
        return cm.open_dataset(**kw)


REACH = int(os.environ.get("WX_SEA_REACH", "4"))   # sea_world.py 는 2칸(약 18km): 바다에서 먼 호수에 바다 값이 붙지 않게


def sea_cell(field0, lats, lons, lat, lon, reach=REACH):
    """첫 시각 값(2차원)에서 장소에 가장 가까운, 값이 있는 칸의 (i, j, 거리km)."""
    i0 = int(np.abs(lats - lat).argmin()); j0 = int(np.abs(lons - lon).argmin())
    best = None
    for di in range(-reach, reach + 1):
        for dj in range(-reach, reach + 1):
            i, j = i0 + di, j0 + dj
            if not (0 <= i < len(lats) and 0 <= j < len(lons)): continue
            if not np.isfinite(field0[i, j]): continue
            d = km(lat, lon, float(lats[i]), float(lons[j]))
            if best is None or d < best[2]: best = (i, j, d)
    return best


def to_hourly(src_t, vals, dst_t, circular=False):
    """src_t·dst_t: UTC ms. 범위 밖은 None."""
    out = []
    for t in dst_t:
        if t < src_t[0] or t > src_t[-1]: out.append(None); continue
        k = int(np.searchsorted(src_t, t))
        if k < len(src_t) and src_t[k] == t:
            v = vals[k]
        elif circular:
            k0 = k - 1 if (t - src_t[k - 1]) <= (src_t[k] - t) else k
            v = vals[k0]
        else:
            a, b = vals[k - 1], vals[k]
            if not (np.isfinite(a) and np.isfinite(b)): out.append(None); continue
            w = (t - src_t[k - 1]) / (src_t[k] - src_t[k - 1]); v = a + (b - a) * w
        out.append(None if not np.isfinite(v) else round(float(v), 2))
    return out


def main():
    import copernicusmarine as cm
    import pandas as pd
    t_start = time.time()
    places = json.load(open(os.path.join(OUT, "places.json")))
    only = set(filter(None, os.environ.get("WX_MARINE_ONLY", "").split(",")))
    sea = [p for p in places if p.get("sea") and (not only or p["id"] in only)]
    rep = {"places": len(sea), "written": 0, "noSea": [], "far": [], "errors": []}
    if not sea:
        log("marine: no sea places"); json.dump(rep, open(os.path.join(OUT, "marine_report.json"), "w")); return
    now = pd.Timestamp.utcnow().floor("h").tz_localize(None)
    t0, t1 = (now - pd.Timedelta(hours=48)).isoformat(), (now + pd.Timedelta(days=8)).isoformat()
    T = [int((now + pd.Timedelta(hours=h)).value // 10**6) for h in range(-48, 24 * 8 + 1)]   # 공통 시간 칸(UTC ms, 1시간)
    RES = {"times": T, "places": {}, "cellKm": {}}
    # 장소를 넓은 상자 몇 개로 묶어 연다(전 지구를 한 번에 열면 너무 큼): 위도·경도 20° 상자
    boxes = {}
    for p in sea: boxes.setdefault((math.floor(p["lat"] / 20), math.floor(p["lon"] / 20)), []).append(p)
    for (bi, bj), group in boxes.items():
        lat0 = max(-80, min(p["lat"] for p in group) - 0.5); lat1 = min(90, max(p["lat"] for p in group) + 0.5)
        lon0 = max(-180, min(p["lon"] for p in group) - 0.5); lon1 = min(180, max(p["lon"] for p in group) + 0.5)
        got = {}
        for ds_id, vmap in ((WAV, WAV_VARS), (PHY, PHY_VARS), (SMOC, SMOC_VARS), (SSH15, SSH_VARS)):
            try:
                ds = open_ds(cm, ds_id, list(vmap), t0, t1, lat0, lat1, lon0, lon1)
                if "depth" in ds.dims: ds = ds.isel(depth=0)
                lats, lons = ds["latitude"].values, ds["longitude"].values
                st = (ds["time"].values.astype("datetime64[ms]").astype("int64"))
                first = list(vmap)[0]
                f0 = ds[first].isel(time=0).values
                cells = {p["id"]: sea_cell(f0, lats, lons, p["lat"], p["lon"], p.get("reach", REACH)) for p in group}
                ok = {k: c for k, c in cells.items() if c}
                if ok:
                    import xarray as xr
                    ii = xr.DataArray([c[0] for c in ok.values()], dims="pt"); jj = xr.DataArray([c[1] for c in ok.values()], dims="pt")
                    sub = ds[list(vmap)].isel(latitude=ii, longitude=jj).load()
                    for n, pid in enumerate(ok):
                        got.setdefault(pid, {})[ds_id] = (st, {vmap[v]: sub[v].values[:, n] for v in vmap}, ok[pid][2])
                for pid, c in cells.items():
                    if not c: got.setdefault(pid, {})[ds_id] = None
                log(f"box {bi},{bj} {ds_id.split('_')[3]}: {len(ok)}/{len(group)}")
            except Exception as e:
                rep["errors"].append(f"{ds_id} box {bi},{bj}: {str(e)[:200]}"); log("error", ds_id, e)
        for p in group:
            g = got.get(p["id"], {})
            if not any(g.values()): rep["noSea"].append(p["id"]); continue
            fc = {"v": {}}
            dist = None
            for ds_id, val in g.items():
                if not val: continue
                st, series, d = val; dist = d if dist is None else max(dist, d)
                for k, arr in series.items():
                    fc["v"][k] = to_hourly(st, np.asarray(arr, dtype=float), T, circular=k in DIRS)
            if "_uo" in fc["v"] and "_vo" in fc["v"]:
                u, v = fc["v"].pop("_uo"), fc["v"].pop("_vo")
                fc["v"]["current"] = [None if a is None or b is None else round(math.hypot(a, b), 2) for a, b in zip(u, v)]
                fc["v"]["currentDir"] = [None if a is None or b is None else round((math.degrees(math.atan2(a, b)) + 360) % 360) for a, b in zip(u, v)]   # 흘러가는 쪽(해양 관례)
            RES["places"][p["id"]] = fc["v"]; RES["cellKm"][p["id"]] = round(dist or 0, 1)
            if dist and dist > 15: rep["far"].append([p["id"], round(dist, 1)])
            rep["written"] += 1
    json.dump(RES, open(os.path.join(OUT, "marine.json"), "w"), separators=(",", ":"))
    rep["sec"] = round(time.time() - t_start)
    json.dump(rep, open(os.path.join(OUT, "marine_report.json"), "w"))
    log("marine", json.dumps(rep, ensure_ascii=False)[:1500])


if __name__ == "__main__":
    main()

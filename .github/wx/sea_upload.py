"""하루 한 번: 바다(marine.json, Copernicus Marine)와 대기질(air.json, CAMS)을 장소마다 한 파일 sea/<id>.json 으로 R2 에 올린다.
사이트 날씨 서버(/api/wx?id=)가 장소 날씨에 붙여 준다. 쓰기: 하루 장소 수(약 720회) = 한 달 약 2.2만 회(무료 100만 회의 2%).
모양: {made, marine:{source, times, cellKm, v:{wave,...}} | null, air:{source, run, times, v:{pm10,pm25,aod}} | null}

장소 파일을 다 올린 뒤 두 개를 더 올린다(하루 쓰기 2회 추가):
- sea/index.json  {made, places:[[id, 위도, 경도, 바다값 있음 1|0, 대기질값 있음 1|0, 시간대 이름|""], ...]}
  지도에서 고른 지점(/api/wx?lat=&lon=)에 가까운 등록 장소의 바다(30km)·대기질(50km) 값과 시간대(200km)를 붙일 때 쓴다.
- sea/map.json    {made, t0, step, n, p:[[위도, 경도, [파고*10 정수 n개], [파향 정수 n개]], ...]}
  한눈 지도 '파도' 층(/api/wx?seamap=1)이 쓴다. 지금 3시간 칸 기준 6시간 전 ~ 78시간 뒤, 3시간 간격.
"""
import os, json, time, tempfile
from concurrent.futures import ThreadPoolExecutor
from common import OUT, log
from upload import R2, Local

def main():
    M = json.load(open(os.path.join(OUT, "marine.json"))) if os.path.exists(os.path.join(OUT, "marine.json")) else None
    A = json.load(open(os.path.join(OUT, "air.json"))) if os.path.exists(os.path.join(OUT, "air.json")) else None
    ids = set((M or {}).get("places", {})) | set((A or {}).get("places", {}))
    S = Local(os.environ["WX_R2_LOCAL"]) if os.environ.get("WX_R2_LOCAL") else R2()
    made = int(time.time() * 1000); n = 0; err = []
    def put(i):
        body = {"made": made,
                "marine": {"source": "Copernicus Marine Service (CMEMS) global analysis & forecast", "times": M["times"], "cellKm": M["cellKm"].get(i), "v": M["places"][i]} if M and i in M["places"] else None,
                "air": {"source": A.get("source"), "run": A.get("run"), "times": A["times"], "v": A["places"][i]} if A and i in A.get("places", {}) else None}
        S.put(f"sea/{i}.json", body=json.dumps(body, separators=(",", ":")).encode(), ctype="application/json", cache="public, max-age=3600")
    with ThreadPoolExecutor(8) as ex: list(ex.map(put, ids))
    n = len(ids)
    idx, wmap = side_files(M, A, made)
    if idx:
        S.put("sea/index.json", body=json.dumps(idx, separators=(",", ":")).encode(), ctype="application/json", cache="no-store")
    if wmap:
        S.put("sea/map.json", body=json.dumps(wmap, separators=(",", ":")).encode(), ctype="application/json", cache="no-store")
    rep = {"places": len(ids), "written": n, "marine": bool(M), "air": bool(A), "airRun": (A or {}).get("run"),
           "index": len(idx["places"]) if idx else 0, "map": len(wmap["p"]) if wmap else 0}
    json.dump(rep, open(os.path.join(OUT, "sea_report.json"), "w")); log("sea", json.dumps(rep))

def side_files(M, A, made):
    """등록 장소 좌표 목록(sea/index.json)과 파도 지도용 묶음(sea/map.json). places.json 이 없으면 둘 다 건너뛴다."""
    pf = os.path.join(OUT, "places.json")
    if not os.path.exists(pf):
        log("sea: places.json 없음 → index/map 건너뜀"); return None, None
    P = json.load(open(pf))
    mp, ap = (M or {}).get("places", {}), (A or {}).get("places", {})
    rows = [[p["id"], round(p["lat"], 4), round(p["lon"], 4), 1 if p["id"] in mp else 0, 1 if p["id"] in ap else 0, p.get("tz") or ""]
            for p in P if p["id"] in mp or p["id"] in ap]
    idx = {"made": made, "places": rows} if rows else None
    wmap = None
    if M and mp:
        H3 = 3 * 3600 * 1000
        t0 = made // H3 * H3 - 2 * H3
        n = 29
        pos = {t: i for i, t in enumerate(M["times"])}
        p = []
        for q in P:
            v = mp.get(q["id"])
            if not v or not v.get("wave"): continue
            h, d = [], []
            for k in range(n):
                i = pos.get(t0 + k * H3)
                hv = v["wave"][i] if i is not None and i < len(v["wave"]) else None
                dv = v.get("waveDir", [])[i] if i is not None and i < len(v.get("waveDir", [])) else None
                h.append(None if hv is None else int(round(hv * 10)))
                d.append(None if dv is None else int(round(dv)) % 360)
            if any(x is not None for x in h):
                p.append([round(q["lat"], 4), round(q["lon"], 4), h, d])
        wmap = {"made": made, "t0": t0, "step": H3, "n": n, "p": p} if p else None
    return idx, wmap


if __name__ == "__main__":
    main()

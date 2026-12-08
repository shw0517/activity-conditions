"""하루 한 번: 바다(marine.json, Copernicus Marine)와 대기질(air.json, CAMS)을 장소마다 한 파일 sea/<id>.json 으로 R2 에 올린다.
사이트 날씨 서버(/api/wx?id=)가 장소 날씨에 붙여 준다. 쓰기: 하루 장소 수(약 720회) = 한 달 약 2.2만 회(무료 100만 회의 2%).
모양: {made, marine:{source, times, cellKm, v:{wave,...}} | null, air:{source, run, times, v:{pm10,pm25,aod}} | null}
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
    rep = {"places": len(ids), "written": n, "marine": bool(M), "air": bool(A), "airRun": (A or {}).get("run")}
    json.dump(rep, open(os.path.join(OUT, "sea_report.json"), "w")); log("sea", json.dumps(rep))

if __name__ == "__main__":
    main()

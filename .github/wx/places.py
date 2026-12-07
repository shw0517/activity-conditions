"""등록 장소 목록(site/js/places.js 기본 장소 + site/data/spots.json, 숨김 제외) + 장소 고도 + 시간대.
- 고도: Mapzen Terrain Tiles(AWS elevation-tiles-prod, terrarium PNG, z12 ≈ 적도 38m/칸). 사이트 지도·지평선 계산과 같은 자료.
  출처 표기: 사이트 바닥글 '지형 Mapzen Terrain Tiles' 에 이미 있다.
- 시간대: timezonefinder(MIT) 가 있으면 이름, 없으면 None(사이트 어댑터가 다른 응답의 시간대를 쓴다).
결과는 캐시(WX_CACHE/elev.json)에 남겨 다음 실행에서 다시 받지 않는다.
"""
import os, re, json, math, zlib, struct
import numpy as np
from common import SITE, CACHE, OUT, log, http_get, save_json

TERRARIUM = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
Z = 12


def load_places(bbox=None):
    js = open(os.path.join(SITE, "js", "places.js"), encoding="utf-8").read()
    body = js.split("export const PLACES = [", 1)[1].split("];", 1)[0]
    defaults = []
    for m in re.finditer(r"\{([^{}]*)\}", body):
        t = m.group(1)
        g = lambda k: (re.search(rf"\b{k}:\s*'([^']*)'", t) or re.search(rf"\b{k}:\s*([-\d.]+|true|false)", t))
        d = {"id": g("id").group(1), "lat": float(g("lat").group(1)), "lon": float(g("lon").group(1)),
             "sea": (g("sea").group(1) == "true") if g("sea") else None, "region": g("region").group(1) if g("region") else ""}
        a = re.search(r"acts:\s*\[([^\]]*)\]", t)
        d["acts"] = re.findall(r"'([^']+)'", a.group(1)) if a else []
        defaults.append(d)
    try:
        meta = json.load(open(os.path.join(SITE, "data", "placemeta.json"), encoding="utf-8"))
    except Exception:
        meta = {}
    out = []
    for d in defaults:
        pm = meta.get(d["id"]) or {}
        if pm.get("hidden"):
            continue
        if pm.get("acts"): d["acts"] = pm["acts"]
        out.append(d)
    spots = json.load(open(os.path.join(SITE, "data", "spots.json"), encoding="utf-8"))
    have = {p["id"] for p in out}
    for s in spots:
        if s.get("hidden") or s["id"] in have:
            continue
        # 기본 장소와 1km 안에 겹치면 사이트가 기본 장소로 합친다(places.js loadSpots 의 near 규칙과 같음)
        if any(abs(p["lat"] - s["lat"]) < 0.01 and abs(p["lon"] - s["lon"]) < 0.012 for p in defaults):
            continue
        out.append({"id": s["id"], "lat": s["lat"], "lon": s["lon"], "sea": bool(s.get("sea")), "region": s.get("region", ""), "acts": s.get("acts") or []})
    if bbox:
        la0, la1, lo0, lo1 = bbox
        out = [p for p in out if la0 <= p["lat"] <= la1 and lo0 <= p["lon"] <= lo1]
    return out


# ---------------- PNG(terrarium) 풀기: 표준 PNG 필터 5종(PNG 명세 ISO/IEC 15948 9장) ----------------
def png_decode(b):
    assert b[:8] == b"\x89PNG\r\n\x1a\n"
    pos, idat, w = 8, b"", None
    while pos < len(b):
        ln, typ = struct.unpack(">I4s", b[pos:pos + 8]); data = b[pos + 8:pos + 8 + ln]; pos += 12 + ln
        if typ == b"IHDR":
            w, h, depth, ctype = struct.unpack(">IIBB", data[:10])
        elif typ == b"IDAT":
            idat += data
        elif typ == b"IEND":
            break
    bpp = {2: 3, 6: 4}[ctype]
    raw = np.frombuffer(zlib.decompress(idat), np.uint8).reshape(h, 1 + w * bpp)
    img = np.zeros((h, w * bpp), np.int32)
    prev = np.zeros(w * bpp, np.int32)
    for y in range(h):
        f, x = raw[y, 0], raw[y, 1:].astype(np.int32)
        if f == 0:
            cur = x
        elif f == 1:
            cur = x.copy()
            for i in range(bpp, len(cur)): cur[i] = (cur[i] + cur[i - bpp]) & 255
        elif f == 2:
            cur = (x + prev) & 255
        elif f == 3:
            cur = x.copy()
            for i in range(len(cur)):
                a = cur[i - bpp] if i >= bpp else 0
                cur[i] = (cur[i] + ((a + prev[i]) >> 1)) & 255
        else:
            cur = x.copy()
            for i in range(len(cur)):
                a = cur[i - bpp] if i >= bpp else 0; c = prev[i - bpp] if i >= bpp else 0; bb = prev[i]
                p = a + bb - c; pa, pb, pc = abs(p - a), abs(p - bb), abs(p - c)
                pr = a if (pa <= pb and pa <= pc) else (bb if pb <= pc else c)
                cur[i] = (cur[i] + pr) & 255
        img[y] = cur; prev = cur
    return img.reshape(h, w, bpp)


def terrarium_elev(lat, lon, tiles):
    n = 2 ** Z
    x = (lon + 180) / 360 * n
    r = math.radians(lat)
    y = (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * n
    tx, ty = int(x), int(y)
    key = (tx, ty)
    if key not in tiles:
        tiles[key] = png_decode(http_get(TERRARIUM.format(z=Z, x=tx, y=ty)))
    img = tiles[key]
    px, py = min(255, int((x - tx) * 256)), min(255, int((y - ty) * 256))
    R, G, B = (int(v) for v in img[py, px, :3])
    return R * 256 + G + B / 256 - 32768   # terrarium 부호화(Mapzen 문서)


def enrich(places):
    cf = os.path.join(CACHE, "elev.json")
    try:
        cache = json.load(open(cf))
    except Exception:
        cache = {}
    try:
        from timezonefinder import TimezoneFinder
        tzf = TimezoneFinder()
    except Exception:
        tzf = None
    tiles, miss = {}, 0
    for p in places:
        k = f"{p['lat']:.5f},{p['lon']:.5f}"
        c = cache.get(k) or {}
        if "elev" not in c:
            try:
                e = terrarium_elev(p["lat"], p["lon"], tiles)
                c["elev"] = round(max(e, 0.0), 1)       # 바다는 0
            except Exception as ex:
                log("elev fail", p["id"], ex); miss += 1
        if "tz" not in c and tzf:
            c["tz"] = tzf.timezone_at(lat=p["lat"], lng=p["lon"])
        cache[k] = c
        p["elev"] = c.get("elev"); p["tz"] = c.get("tz")
    save_json(cf, cache)
    log(f"places: {len(places)} (새 지형 조각 {len(tiles)}개, 실패 {miss})")
    return places


if __name__ == "__main__":
    ps = enrich(load_places())
    save_json(os.path.join(OUT, "places.json"), ps)

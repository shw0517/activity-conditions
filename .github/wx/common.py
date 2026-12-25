"""GONOGO 날씨 자료 파이프라인: 공통(경로·요청 예의·격자·저장 형식).

저장 형식(사이트 함수 site/functions/_wxlib.js 가 같은 규칙으로 읽는다)
- 시간 칸(slot): 실행시각 R 기준 R-48h ~ R+168h, 3시간 간격 73칸. 칸 k 의 유효시각 = R-48h + 3h*k.
  * 순간값(inst/lin): 그 시각 값
  * 누적값(acc): (유효시각-3h, 유효시각] 동안의 합(mm)
  * 구간값(max/int): (유효시각-3h, 유효시각] 동안의 최대(돌풍)·확률(강수확률)
- 고운 조각(fine, ECMWF 0.1°): 5°x5° 조각, 51x51 점(가장자리 겹침). 점마다 고정 길이 기록
  [지형고도 m, 육지비율*1000, 변수1 칸0..72, 변수2 칸0..72, ...] int16 little-endian. 결측 = -32768.
  점 순서: 남→북 행, 서→동 열. 그래서 한 행의 이웃 두 점은 붙어 있어 범위 읽기 한 번에 나온다.
- 굵은 조각(coarse, 0.25°): 10°x10° 조각, 41x41 점. 정적 값 없이 [변수1 칸.., ...].
"""
import os, sys, time, json, ssl, threading, http.client, urllib.parse
import numpy as np

UA = "gonogo.kr data pipeline (https://gonogo.kr/)"
HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.environ.get("WX_OUT", os.path.join(HERE, "_out"))
CACHE = os.environ.get("WX_CACHE", os.path.join(HERE, "_cache"))
for d in (OUT, CACHE):
    os.makedirs(d, exist_ok=True)

H = 3600 * 1000
SLOT_H = 3
PAST_H = 48
FUT_H = int(os.environ.get("WX_MAX_HOURS", "168"))      # 로컬 시험에서 줄여 쓸 수 있다
NT = (PAST_H + 168) // SLOT_H + 1                          # 칸 수는 항상 73(형식 고정)
K_RUN = PAST_H // SLOT_H                                   # 실행시각 R 의 칸 번호(16)
MISSING = -32768

FINE = dict(res=0.1, deg=5, n=51, lat0=-60.0, lat1=75.0)
COARSE = dict(res=0.25, deg=10, n=41, lat0=-60.0, lat1=80.0)

# (이름, 배율, 종류). 저장값 = round(값/배율)
FINE_VARS = [
    ("t2m", 0.01, "inst"), ("d2m", 0.01, "inst"),
    ("u10", 0.01, "inst"), ("v10", 0.01, "inst"), ("u100", 0.01, "inst"), ("v100", 0.01, "inst"),
    ("gust", 0.01, "max"),
    ("tp", 0.01, "acc"), ("cp", 0.01, "acc"), ("sf", 0.01, "acc"),
    ("tcc", 0.01, "inst"), ("lcc", 0.01, "inst"), ("mcc", 0.01, "inst"), ("hcc", 0.01, "inst"),
    ("cape", 1.0, "inst"),
]
COARSE_VARS = [
    ("vis", 1.0, "lin"), ("freeze", 1.0, "lin"), ("w850", 0.01, "inst"), ("w700", 0.01, "inst"),
    ("pop", 0.01, "int"),
    ("m_wind_ecmwf_ifs025", 0.01, "inst"), ("m_rain_ecmwf_ifs025", 0.01, "acc"), ("m_cloud_ecmwf_ifs025", 0.01, "inst"),
    ("m_wind_gfs_seamless", 0.01, "inst"), ("m_rain_gfs_seamless", 0.01, "acc"), ("m_cloud_gfs_seamless", 0.01, "inst"),
    ("m_wind_icon_seamless", 0.01, "inst"), ("m_rain_icon_seamless", 0.01, "acc"), ("m_cloud_icon_seamless", 0.01, "inst"),
    # 12-25 셋을 합친 판정: 기온은 해수면 높이로 고친 값(읽을 때 그 장소 높이로 되돌림, functions/_wxlib.js). 돌풍은 그 시각 값
    ("m_temp_gfs_seamless", 0.01, "inst"), ("m_gust_gfs_seamless", 0.01, "inst"),
    ("m_temp_icon_seamless", 0.01, "inst"), ("m_gust_icon_seamless", 0.01, "inst"),
]
FV = {n: i for i, (n, _, _) in enumerate(FINE_VARS)}
CV = {n: i for i, (n, _, _) in enumerate(COARSE_VARS)}


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


# ---------------- 요청: 스레드마다 연결을 살려 두고 재사용(서버 부담·시간을 줄인다) ----------------
try:
    import certifi
    _CTX = ssl.create_default_context(cafile=certifi.where())
except Exception:
    _CTX = ssl.create_default_context()
_tl = threading.local()
STATS = {"requests": 0, "bytes": 0}
_slock = threading.Lock()


def _conn(scheme, host):
    pool = getattr(_tl, "pool", None)
    if pool is None:
        pool = _tl.pool = {}
    c = pool.get((scheme, host))
    if c is None:
        c = (http.client.HTTPSConnection(host, timeout=120, context=_CTX) if scheme == "https"
             else http.client.HTTPConnection(host, timeout=120))
        pool[(scheme, host)] = c
    return c


def http_get(url, rng=None, tries=4, pause=4.0, method="GET", ok404=False):
    """rng=(a,b) 이면 바이트 범위. 404 는 ok404 면 None."""
    u = urllib.parse.urlsplit(url)
    path = u.path + (("?" + u.query) if u.query else "")
    hd = {"User-Agent": UA, "Accept-Encoding": "identity"}
    if rng:
        hd["Range"] = f"bytes={rng[0]}-{rng[1]}"
    last = None
    for k in range(tries):
        c = _conn(u.scheme, u.netloc)
        try:
            c.request(method, path, headers=hd)
            r = c.getresponse()
            body = r.read()
            if r.status == 404 and ok404:
                return None
            if r.status in (200, 206):
                with _slock:
                    STATS["requests"] += 1
                    STATS["bytes"] += len(body)
                return body if method == "GET" else r.status
            last = RuntimeError(f"HTTP {r.status} {url}")
            if r.status in (403, 404):
                break
        except Exception as e:   # 끊긴 연결은 새로 만든다
            last = e
            try:
                c.close()
            except Exception:
                pass
            _tl.pool.pop((u.scheme, u.netloc), None)
        time.sleep(pause * (k + 1))
    if ok404 and isinstance(last, RuntimeError) and "404" in str(last):
        return None
    raise last


def exists(url):
    try:
        return http_get(url, method="HEAD", ok404=True, tries=2) is not None
    except Exception:
        return False


def merge_ranges(items):
    """[(offset, length, tag)] → [(a, b, [(tag, rel_offset, length)])] 붙은 것은 한 요청으로"""
    items = sorted(items)
    out = []
    for off, ln, tag in items:
        if out and out[-1][1] + 1 == off:
            out[-1][1] = off + ln - 1
            out[-1][2].append((tag, off - out[-1][0], ln))
        else:
            out.append([off, off + ln - 1, [(tag, 0, ln)]])
    return out


# ---------------- GRIB 풀기 ----------------
import eccodes


def decode_one(buf):
    """GRIB2 메시지 하나 → (meta, values 2D[Nj,Ni] 또는 1D) 결측은 NaN"""
    h = eccodes.codes_new_from_message(bytes(buf))
    try:
        g = lambda k: eccodes.codes_get(h, k)
        meta = {"shortName": g("shortName"), "gridType": g("gridType"), "stepRange": str(g("stepRange")),
                "stepType": g("stepType"), "typeOfLevel": g("typeOfLevel"), "level": g("level")}
        try:
            meta["number"] = g("number")
        except Exception:
            pass
        v = eccodes.codes_get_values(h).astype(np.float32)
        if g("bitmapPresent"):
            v[v == g("missingValue")] = np.nan
        if meta["gridType"] == "regular_ll":
            for k in ("Ni", "Nj", "latitudeOfFirstGridPointInDegrees", "longitudeOfFirstGridPointInDegrees",
                      "iDirectionIncrementInDegrees", "jDirectionIncrementInDegrees", "jScansPositively", "iScansNegatively"):
                meta[k] = g(k)
            v = v.reshape(meta["Nj"], meta["Ni"])
        return meta, v
    finally:
        eccodes.codes_release(h)


def decode_all(buf):
    out, pos = [], 0
    while True:
        i = buf.find(b"GRIB", pos)
        if i < 0:
            break
        ln = int.from_bytes(buf[i + 8:i + 16], "big")
        out.append(decode_one(buf[i:i + ln]))
        pos = i + ln
    return out


def regular_index(meta, lats, lons):
    """정규 위경도 격자에서 목표 위도·경도 벡터의 가장 가까운 행·열 번호(1차원 둘)"""
    la0, lo0 = meta["latitudeOfFirstGridPointInDegrees"], meta["longitudeOfFirstGridPointInDegrees"]
    dj, di = meta["jDirectionIncrementInDegrees"], meta["iDirectionIncrementInDegrees"]
    sj = 1 if meta["jScansPositively"] else -1
    si = -1 if meta["iScansNegatively"] else 1
    rows = np.rint((np.asarray(lats) - la0) / (sj * dj)).astype(int)
    rows = np.clip(rows, 0, meta["Nj"] - 1)
    cols = np.rint(((np.asarray(lons) - lo0) * si % 360.0) / di).astype(int) % meta["Ni"]
    return rows, cols


# ---------------- 조각 정의 ----------------
def domain(G):
    """조각 전체를 덮는 영역 격자의 위도(남→북)·경도(-180→) 벡터"""
    n_lat = int(round((G["lat1"] - G["lat0"]) / G["res"])) + 1
    n_lon = int(round(360 / G["res"]))
    lats = G["lat0"] + G["res"] * np.arange(n_lat)
    lons = -180.0 + G["res"] * np.arange(n_lon)
    return np.round(lats, 4), np.round(lons, 4)


def tile_of(G, lat, lon):
    ti = int(np.floor((lat - G["lat0"]) / G["deg"]))
    tj = int(np.floor(((lon + 180.0) % 360.0) / G["deg"]))
    return ti, tj


def tile_index(G, ti, tj):
    """조각 (ti,tj) 의 점들이 영역 격자에서 몇 번째 행·열인지"""
    step = int(round(G["deg"] / G["res"]))
    n_lon = int(round(360 / G["res"]))
    rows = ti * step + np.arange(G["n"])
    cols = (tj * step + np.arange(G["n"])) % n_lon
    return rows, cols


def quantize(x, scale):
    q = np.rint(np.asarray(x, np.float32) / scale)
    q = np.where(np.isfinite(q), np.clip(q, -32767, 32767), MISSING)
    return q.astype(np.int16)


# ---------------- 시간 ----------------
def run_ms(run):
    """'2026120706' → UTC ms"""
    import calendar
    t = time.strptime(run, "%Y%m%d%H")
    return calendar.timegm(t) * 1000


def run_str(ms):
    return time.strftime("%Y%m%d%H", time.gmtime(ms / 1000))


def slot_of(R_ms, valid_ms):
    k = (valid_ms - (R_ms - PAST_H * H)) / (SLOT_H * H)
    return int(k) if k == int(k) else None


class Slotter:
    """모델 예보 시각(steps)을 차례로 받아 3시간 칸으로 바꾼다.
    kind: inst/lin(그 시각 값, 칸 사이는 직선으로 채움), acc(실행 시작부터 누적 → 구간 합을 칸에 고르게 나눔),
          max(직전 출력 이후 최대 → 구간의 모든 칸에 같은 값)
    put(k, array) 로 결과를 넘긴다. min_valid 보다 이른(같은) 시각 칸은 넘기지 않는다(꼬리 이어 붙이기용)."""

    def __init__(self, kind, R_ms, put, min_valid=None, start_t=None):
        """start_t: 모델 실행 시작 시각(누적이 0 인 때). 주면 첫 출력 시각 앞 구간도 채운다."""
        self.kind, self.R, self.put, self.min_valid = kind, R_ms, put, min_valid
        self.prev_t = self.prev = None
        self.start_t = start_t

    def _emit(self, t, arr):
        if self.min_valid is not None and t <= self.min_valid:
            return
        k = slot_of(self.R, t)
        if k is not None and 0 <= k < NT:
            self.put(k, arr)

    def feed(self, t, arr):
        pt, pv = self.prev_t, self.prev
        if pt is None and self.start_t is not None and t > self.start_t and self.kind in ("acc", "max"):
            pt, pv = self.start_t, np.zeros_like(arr)
        if self.kind in ("inst", "lin"):
            if pt is not None and t - pt > SLOT_H * H:
                n = int((t - pt) / (SLOT_H * H))
                for j in range(1, n):
                    w = j / n
                    self._emit(pt + j * SLOT_H * H, pv * (1 - w) + arr * w)
            self._emit(t, arr)
        elif self.kind == "acc":
            if pt is not None:
                n = max(1, int((t - pt) / (SLOT_H * H)))
                amt = np.maximum(arr - pv, 0) / n
                for j in range(1, n + 1):
                    self._emit(pt + j * SLOT_H * H, amt)
        elif self.kind == "max":
            if pt is not None:
                n = max(1, int((t - pt) / (SLOT_H * H)))
                for j in range(1, n + 1):
                    self._emit(pt + j * SLOT_H * H, arr)
        self.prev_t, self.prev = t, arr


def save_json(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
    return path

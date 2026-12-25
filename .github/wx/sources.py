"""원자료 받기 → 조각 점으로 모으기. 모델마다 '예보 시각 하나'를 받아 풀고 모으는 일꾼(worker)과
그 결과를 시간 칸으로 바꾸는 운전(drive)을 둔다. 원파일은 디스크에 쓰지 않는다(필요한 필드만 바이트 범위로).

자료처(모두 공개, 상업 이용 가능):
- ECMWF 공개 예보(IFS 0.1°/0.25°, ENS 0.25°) CC BY 4.0 — AWS 미러 우선, 실패하면 data.ecmwf.int
- NOAA GFS 0.25° — AWS Open Data(noaa-gfs-bdp-pds), 공공 영역
- DWD ICON global — opendata.dwd.de (출처 표시)
"""
import json, time, collections
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from common import (H, SLOT_H, FUT_H, log, http_get, exists, merge_ranges, decode_all, decode_one,
                    regular_index, run_str)

ECMWF_MIRRORS = ["https://ecmwf-forecasts.s3.eu-central-1.amazonaws.com", "https://data.ecmwf.int/forecasts"]
GFS_BASE = "https://noaa-gfs-bdp-pds.s3.amazonaws.com"
DWD = "https://opendata.dwd.de/weather/nwp/v1/m/icon/p"


def ordered_parallel(fn, items, workers):
    """순서를 지키며 병렬로. 한 번에 workers*2 개까지만 앞서 받는다(메모리 제한)."""
    items = list(items)
    win = max(2, workers * 2)
    with ThreadPoolExecutor(workers) as ex:
        q = collections.deque()
        it = iter(items)
        for x in it:
            q.append((x, ex.submit(fn, x)))
            if len(q) >= win:
                break
        while q:
            x, f = q.popleft()
            nxt = next(it, None)
            if nxt is not None:
                q.append((nxt, ex.submit(fn, nxt)))
            yield x, f.result()


# ---------------- 목표 점(조각) ----------------
class Target:
    def __init__(self, G, tiles):
        self.G, self.tiles = G, tiles
        n, res, deg = G["n"], G["res"], G["deg"]
        ti = np.array([t[0] for t in tiles]); tj = np.array([t[1] for t in tiles])
        self.lats = np.round(G["lat0"] + deg * ti[:, None] + res * np.arange(n)[None, :], 4)
        lo = -180.0 + deg * tj[:, None] + res * np.arange(n)[None, :]
        self.lons = np.round((lo + 180.0) % 360.0 - 180.0, 4)
        self._cache = {}

    def gather(self, meta, field):
        """정규 격자 필드 → [조각, n, n] (가장 가까운 격자점. 목표 격자가 원격자와 같으면 그대로 같은 점)"""
        sig = tuple(meta[k] for k in ("Ni", "Nj", "latitudeOfFirstGridPointInDegrees", "longitudeOfFirstGridPointInDegrees",
                                       "iDirectionIncrementInDegrees", "jDirectionIncrementInDegrees", "jScansPositively", "iScansNegatively"))
        if sig not in self._cache:
            self._cache[sig] = regular_index(meta, self.lats, self.lons)
        r, c = self._cache[sig]
        return field[r[:, :, None], c[:, None, :]]

    def set_points(self, idx):
        self._pts = idx

    def gather_points(self, flat):
        return flat[self._pts]


# ---------------- 실행분·예보 시각 계획 ----------------
def plan(R, Rm, steps_for_hour, older_ok=True):
    """valid R..R+FUT_H 를 덮는 (실행, [예보시각들], min_valid) 목록. 06/18 실행이 짧으면 6시간 앞 실행으로 꼬리를 잇는다."""
    need_end = R + FUT_H * H
    segs, covered, run = [], None, Rm
    for _ in range(3):
        st = steps_for_hour(int(run_str(run)[8:10]))
        lo = R if covered is None else covered
        vals = [run + s * H for s in st]
        base = [s for s, v in zip(st, vals) if v <= lo]
        s0 = base[-1] if base else st[0]
        picked = [s for s, v in zip(st, vals) if s >= s0 and v <= need_end + 6 * H]
        # need_end 를 넘는 첫 시각까지만
        cut = []
        for s in picked:
            cut.append(s)
            if run + s * H >= need_end:
                break
        segs.append((run, cut, covered))
        covered = run + cut[-1] * H
        if covered >= need_end or not older_ok:
            break
        run = run - 6 * H
    return segs


def drive(R, segs, worker, factory, workers, label, static=None):
    """segs 의 예보 시각을 차례로 받아 이름별 Slotter 에 먹인다."""
    t0 = time.time(); n = 0
    for run, steps, min_valid in segs:
        start_t = run if steps[0] == 0 else None
        slot = {}
        for step, res in ordered_parallel(lambda s, run=run: worker(run, s), steps, workers):
            for name, arr in res.items():
                if name.startswith("_static_"):
                    if static: static(name[8:], arr)
                    continue
                if name not in slot:
                    slot[name] = factory(name, min_valid, start_t)
                slot[name].feed(run + step * H, arr)
            n += 1
        log(f"{label}: run {run_str(run)} steps {steps[0]}..{steps[-1]} ({len(steps)}) min_valid={run_str(min_valid) if min_valid else '-'}")
    log(f"{label}: {n} steps, {time.time() - t0:.0f}s")


def wind(u, v):
    return np.hypot(u, v)


# ---------------- ECMWF IFS (0.1° 본값, 0.25° 비교) ----------------
def ec_steps(res):
    def f(hh):
        if hh in (0, 12):
            return list(range(0, 145, 3)) + list(range(150, 361, 6))
        return list(range(0, 145, 3))   # 06/18 실행은 144시간까지
    return f


def ec_url(mirror, run, step, res, kind):
    d, hh = run_str(run)[:8], run_str(run)[8:10]
    stem = f"{d}{hh}0000-{step}h"
    if res == "0p1":
        return f"{mirror}/{d}/{hh}z/ifs/0p1/oper/{stem}-oper-fc-{kind}"
    if kind == "enfo":
        return f"{mirror}/{d}/{hh}z/ifs/0p25/enfo/{stem}-enfo-ef"
    return f"{mirror}/{d}/{hh}z/ifs/0p25/oper/{stem}-oper-fc"


def ec_fetch(run, step, res, kind, pick):
    """색인에서 pick(색인 줄) 이 참인 메시지만 받아 [(meta, values)]"""
    last = None
    for m in ECMWF_MIRRORS:
        base = ec_url(m, run, step, res, kind)
        try:
            idx = [json.loads(l) for l in http_get(base + ".index").decode().splitlines() if l.strip()]
            sel = [(d["_offset"], d["_length"], d["param"]) for d in idx if pick(d)]
            out = []
            for a, b, parts in merge_ranges(sel):
                buf = http_get(base + ".grib2", rng=(a, b), tries=5)
                for tag, off, ln in parts:
                    out.append(decode_one(memoryview(buf)[off:off + ln]))
            return out
        except Exception as e:
            last = e
    raise last


def ec_available(run, res="0p1", last_step=144):
    for m in ECMWF_MIRRORS:
        kind = "sfc" if res == "0p1" else ("enfo" if res == "enfo" else "fc")
        if exists(ec_url(m, run, last_step, "0p25" if res == "enfo" else res, kind) + ".index"):
            return True
    return False


EC_SFC = {"2t", "2d", "10u", "10v", "100u", "100v", "10fg", "10fg3", "10fg6", "tp", "cp", "sf", "tcc", "lcc", "mcc", "hcc", "mucape"}


def pct(x):
    return x * 100.0 if np.nanmax(x) <= 1.0001 else x


FINE2EC = {"t2m": "2t", "d2m": "2d", "u10": "10u", "v10": "10v", "u100": "100u", "v100": "100v", "gust": ("10fg", "10fg3", "10fg6"),
           "tp": "tp", "cp": "cp", "sf": "sf", "tcc": "tcc", "lcc": "lcc", "mcc": "mcc", "hcc": "hcc", "cape": "mucape"}


def ec01_worker(target, only=None):
    want = {x for n in only for x in (FINE2EC[n] if isinstance(FINE2EC[n], tuple) else (FINE2EC[n],))} if only else EC_SFC
    def w(run, step):
        msgs = ec_fetch(run, step, "0p1", "sfc", lambda d: d["param"] in want or (step == 0 and not only and d["param"] in ("z", "lsm")))
        f = {m["shortName"]: target.gather(m, v) for m, v in msgs}
        out = {}
        if "z" in f: out["_static_z"] = f["z"] / 9.80665
        if "lsm" in f: out["_static_lsm"] = f["lsm"]
        if "2t" in f: out["t2m"] = f["2t"] - 273.15
        if "2d" in f: out["d2m"] = f["2d"] - 273.15
        # 돌풍: 90시간까지는 10fg(직전 출력 이후 최대), 그 뒤 3시간 간격 구간은 10fg3(최근 3시간 최대), 6시간 간격은 10fg/10fg6
        for g in ("10fg", "10fg3", "10fg6"):
            if g in f: out["gust"] = f[g]
        for a, b in (("10u", "u10"), ("10v", "v10"), ("100u", "u100"), ("100v", "v100"), ("mucape", "cape")):
            if a in f: out[b] = f[a]
        for a in ("tp", "cp", "sf"):
            if a in f: out[a] = f[a] * 1000.0          # m → mm(물 높이)
        for a in ("tcc", "lcc", "mcc", "hcc"):
            if a in f: out[a] = pct(f[a])
        return out
    return w


def ec025_worker(target):
    def w(run, step):
        msgs = ec_fetch(run, step, "0p25", "fc", lambda d: d.get("levtype") == "sfc" and d["param"] in ("10u", "10v", "tp", "tcc"))
        f = {m["shortName"]: target.gather(m, v) for m, v in msgs}
        out = {}
        if "10u" in f and "10v" in f: out["m_wind_ecmwf_ifs025"] = wind(f["10u"], f["10v"])
        if "tp" in f: out["m_rain_ecmwf_ifs025"] = f["tp"] * 1000.0
        if "tcc" in f: out["m_cloud_ecmwf_ifs025"] = pct(f["tcc"])
        return out
    return w


# ---------------- ECMWF ENS 강수확률 ----------------
POP_MM = 0.254   # 0.01 inch. 미국 기상청 강수확률(PoP) 정의의 '측정 가능한 강수' 기준(NWS Glossary: Probability of Precipitation)


def ens_worker(target):
    def w(run, step):
        msgs = ec_fetch(run, step, "0p25", "enfo", lambda d: d["param"] == "tp")
        mem = sorted(((m.get("number", 0), target.gather(m, v)) for m, v in msgs), key=lambda x: x[0])
        return {"pop": np.stack([v for _, v in mem]) * 1000.0} if mem else {}
    return w


class PopSlotter:
    """멤버마다 (앞 시각, 이 시각] 강수를 3시간 칸으로 고르게 나누고, 칸 강수가 POP_MM 이상인 멤버 비율(%)."""
    def __init__(self, R, put, min_valid, start_t):
        from common import Slotter
        self.s = Slotter("acc", R, self._put, min_valid, start_t)
        self.put = put

    def _put(self, k, amt):
        self.put(k, (amt >= POP_MM).mean(axis=0) * 100.0)

    def feed(self, t, stack):
        self.s.feed(t, stack)


# ---------------- GFS 0.25° (AWS) ----------------
def gfs_steps(hh):
    return list(range(0, 385, 3))


def gfs_url(run, step):
    d, hh = run_str(run)[:8], run_str(run)[8:10]
    return f"{GFS_BASE}/gfs.{d}/{hh}/atmos/gfs.t{hh}z.pgrb2.0p25.f{step:03d}"


GFS_WANT = [("VIS", "surface"), ("UGRD", "10 m above ground"), ("VGRD", "10 m above ground"),
            ("TCDC", "entire atmosphere"), ("PRATE", "surface"),
            ("TMP", "2 m above ground"), ("GUST", "surface"), ("HGT", "surface")]   # 기온·돌풍·모델 땅 높이(12-25)
LAPSE = 0.0065   # functions/_wxlib.js 와 같은 값


def gfs_worker(target):
    def w(run, step):
        url = gfs_url(run, step)
        lines = http_get(url + ".idx").decode().splitlines()
        rows = [l.split(":") for l in lines if l.strip()]
        sel = []
        for i, r in enumerate(rows):
            var, lev, fc = r[3], r[4], r[5]
            if (var, lev) not in GFS_WANT: continue
            if var == "PRATE" and "ave" not in fc: continue
            if var in ("TCDC", "VIS", "UGRD", "VGRD") and ("ave" in fc or "acc" in fc): continue
            off = int(r[1]); end = int(rows[i + 1][1]) - 1 if i + 1 < len(rows) else None
            sel.append((off, (end - off + 1) if end else 50_000_000, f"{var}|{fc}"))
        out, got = {}, {}
        for a, b, parts in merge_ranges(sel):
            buf = http_get(url, rng=(a, b if b < a + 49_000_000 else ""), tries=5)
            for tag, off, ln in parts:
                m, v = decode_one(memoryview(buf)[off:off + ln])
                got[tag.split("|")[0]] = (m, target.gather(m, v))
        if "VIS" in got: out["vis"] = got["VIS"][1]
        if "UGRD" in got and "VGRD" in got: out["m_wind_gfs_seamless"] = wind(got["UGRD"][1], got["VGRD"][1])
        if "TCDC" in got: out["m_cloud_gfs_seamless"] = got["TCDC"][1]
        if "TMP" in got and "HGT" in got: out["m_temp_gfs_seamless"] = got["TMP"][1] - 273.15 + LAPSE * got["HGT"][1]
        if "GUST" in got: out["m_gust_gfs_seamless"] = got["GUST"][1]
        if "PRATE" in got:
            m = got["PRATE"][0]; a_, b_ = (int(x) for x in m["stepRange"].split("-"))
            out["m_rain_gfs_seamless"] = (a_, b_, got["PRATE"][1])
        return out
    return w


class GfsRainSlotter:
    """GFS 평균 강수율(6시간마다 다시 시작하는 구간 평균) → 실행 시작부터 누적(mm) → acc Slotter"""
    def __init__(self, R, put, min_valid, start_t):
        from common import Slotter
        self.s = Slotter("acc", R, put, min_valid, start_t)
        self.cum = {}       # 구간 시작 시각(h) → 그때까지 누적

    def feed(self, t, val):
        a, b, rate = val
        start = self.cum.get(a)
        if start is None:
            start = 0.0 if a == 0 else None
        if start is None:   # 앞 구간을 못 받았으면(꼬리 첫 시각) 이번 구간을 기준으로만 삼는다
            start = np.zeros_like(rate)
        tot = start + rate * (b - a) * 3600.0
        if b % 6 == 0:
            self.cum[b] = tot
        self.s.feed(t, tot)


# ---------------- DWD ICON global ----------------
def icon_steps(hh):
    return list(range(0, 181, 3)) if hh in (0, 12) else list(range(0, 121, 3))


def icon_run(run):
    s = run_str(run)
    return f"{s[:4]}-{s[4:6]}-{s[6:8]}T{s[8:10]}:00"


def icon_url(var, run, step, lev=None):
    r = icon_run(run)
    if lev:
        return f"{DWD}/{var}/lvt1/100/lv1/{lev}/r/{r}/s/PT{step:03d}H00M.grib2"
    return f"{DWD}/{var}/r/{r}/s/PT{step:03d}H00M.grib2"


ICON_FILES = [("HZEROCL", None), ("U", 85000), ("V", 85000), ("U", 70000), ("V", 70000),
              ("U_10M", None), ("V_10M", None), ("TOT_PREC", None), ("CLCT", None), ("T_2M", None), ("VMAX_10M", None)]


def icon_prepare(target, run):
    """정이십면체 격자 칸 중심 → 목표 점마다 가장 가까운 칸 번호(구면 거리, 3차원 직교좌표 KD-트리)"""
    from scipy.spatial import cKDTree
    clat = decode_one(http_get(icon_url("CLAT", run, 0)))[1]
    clon = decode_one(http_get(icon_url("CLON", run, 0)))[1]
    def xyz(la, lo):
        la, lo = np.radians(la), np.radians(lo)
        return np.stack([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)], -1)
    tree = cKDTree(xyz(clat.astype(np.float64), clon.astype(np.float64)))
    nt, n = len(target.tiles), target.G["n"]
    LA = np.broadcast_to(target.lats[:, :, None], (nt, n, n)).astype(np.float64)
    LO = np.broadcast_to(target.lons[:, None, :], (nt, n, n)).astype(np.float64)
    _, idx = tree.query(xyz(LA, LO).reshape(-1, 3))
    target.set_points(idx.reshape(nt, n, n))
    target.hsurf = None
    try:   # 모델 땅 높이. 못 받으면 독일 기온만 빠지고(합친 판정은 쉬고 유럽만) 나머지는 그대로
        target.hsurf = target.gather_points(decode_one(http_get(icon_url("HSURF", run, 0)))[1])
    except Exception as e:
        print("ICON HSURF 실패", e, flush=True)


def icon_worker(target):
    def w(run, step):
        f = {}
        for var, lev in ICON_FILES:
            if step == 0 and var == "TOT_PREC":
                continue
            b = http_get(icon_url(var, run, step, lev), tries=5, ok404=True)
            if b is None: continue
            v = decode_one(b)[1]
            f[f"{var}{lev or ''}"] = target.gather_points(v)
        out = {}
        if "HZEROCL" in f:
            z = f["HZEROCL"]; out["freeze"] = np.where(z < -500, np.nan, z)
        if "U85000" in f and "V85000" in f: out["w850"] = wind(f["U85000"], f["V85000"])
        if "U70000" in f and "V70000" in f: out["w700"] = wind(f["U70000"], f["V70000"])
        if "U_10M" in f and "V_10M" in f: out["m_wind_icon_seamless"] = wind(f["U_10M"], f["V_10M"])
        if "TOT_PREC" in f: out["m_rain_icon_seamless"] = f["TOT_PREC"]
        if "CLCT" in f: out["m_cloud_icon_seamless"] = f["CLCT"]
        if "T_2M" in f and target.hsurf is not None: out["m_temp_icon_seamless"] = f["T_2M"] - 273.15 + LAPSE * target.hsurf
        if "VMAX_10M" in f: out["m_gust_icon_seamless"] = f["VMAX_10M"]
        return out
    return w


def latest_available(R, check, back=4):
    """R 부터 6시간씩 거슬러 올라가며 check(run) 가 참인 첫 실행"""
    for k in range(back):
        run = R - 6 * H * k
        if check(run):
            return run
    return None

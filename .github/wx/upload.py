"""만든 것을 R2(gonogo-grid)에 올리기. 쓰기 횟수 상한을 지킨다.
- 순서: 조각(grid/<run>/f,c, 8~16일 전 지구 격자 ext.bin·ext.json) → 목록(index.json) → 장소(fc/*.json) → 비교(cmp/<run>.json) → 가리킴(grid/latest.json) → 횟수 기록
  가리킴을 맨 끝에 바꾸므로, 올리는 동안 사이트는 이전 실행을 온전히 읽는다.
- 쓰기 상한: 한 달 WX_R2_MONTH_CAP(기본 300,000 = 무료 100만 회의 30%). 한 번 실행 상한 = 한 달 상한 / 124(하루 4회 x 31일).
  이번 달 쓴 횟수는 state/writes-YYYYMM.json 에 적는다(그 기록 쓰기도 센다).
  조각은 전부 아니면 하나도 안 올린다(섞이면 안 되므로). 상한에 걸리면 조각을 건너뛰고 장소 파일을 상한까지만.
- 지우기(무료 작업): 가리킴을 바꾸고 2분 뒤 이전 실행 조각. 목록 조회(ListObjects, 유료 작업)는 쓰지 않고 그 실행의 index.json 으로 지울 목록을 만든다.
환경: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET(기본 gonogo-grid)
      WX_R2_LOCAL=폴더 → R2 대신 로컬 폴더에 쓴다(시험용)
"""
import os, sys, json, time, shutil, calendar
from concurrent.futures import ThreadPoolExecutor
from common import OUT, log

BUCKET = os.environ.get("R2_BUCKET", "gonogo-grid")
MONTH_CAP = int(os.environ.get("WX_R2_MONTH_CAP", "300000"))
RUN_CAP = int(os.environ.get("WX_R2_RUN_CAP", str(MONTH_CAP // 124)))
LOCAL = os.environ.get("WX_R2_LOCAL")


class Local:
    def __init__(self, root): self.root = root
    def get(self, key):
        p = os.path.join(self.root, key)
        return open(p, "rb").read() if os.path.exists(p) else None
    def put(self, key, path=None, body=None, ctype=None, cache=None):
        p = os.path.join(self.root, key); os.makedirs(os.path.dirname(p), exist_ok=True)
        if path: shutil.copyfile(path, p)
        else: open(p, "wb").write(body)
    def delete(self, key):
        p = os.path.join(self.root, key)
        if os.path.exists(p): os.remove(p)


class R2:
    def __init__(self):
        import boto3
        from botocore.config import Config
        self.c = boto3.client("s3", endpoint_url=f"https://{os.environ['R2_ACCOUNT_ID']}.r2.cloudflarestorage.com",
                              aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"], aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
                              region_name="auto", config=Config(retries={"max_attempts": 5, "mode": "standard"}, max_pool_connections=32,
                                            request_checksum_calculation="when_required", response_checksum_validation="when_required"))  # R2 권장(boto3 1.36+)
    def get(self, key):
        try:
            return self.c.get_object(Bucket=BUCKET, Key=key)["Body"].read()
        except self.c.exceptions.NoSuchKey:
            return None
        except Exception as e:
            if "NoSuchKey" in str(e) or "404" in str(e): return None
            raise
    def put(self, key, path=None, body=None, ctype=None, cache=None):
        extra = {"ContentType": ctype or "application/octet-stream"}
        if cache: extra["CacheControl"] = cache
        if path:
            with open(path, "rb") as f:
                self.c.put_object(Bucket=BUCKET, Key=key, Body=f, **extra)   # 한 번에 올림(멀티파트는 쓰기 횟수가 늘어난다)
        else:
            self.c.put_object(Bucket=BUCKET, Key=key, Body=body, **extra)
    def delete(self, key):
        self.c.delete_object(Bucket=BUCKET, Key=key)


def store():
    return Local(LOCAL) if LOCAL else R2()


def remote_latest():
    b = store().get("grid/latest.json")
    return json.loads(b) if b else None


def main():
    t0 = time.time()
    S = store()
    runs = sorted(x for x in os.listdir(os.path.join(OUT, "grid")) if x.isdigit())
    if not runs: raise SystemExit("올릴 실행 없음")
    RUN = runs[-1]
    gdir = os.path.join(OUT, "grid", RUN)
    man = json.load(open(os.path.join(gdir, "index.json")))
    grid = [(f"grid/{RUN}/f/{t}.bin", os.path.join(gdir, "f", f"{t}.bin")) for t in man["fine"]["tiles"]]
    grid += [(f"grid/{RUN}/c/{t}.bin", os.path.join(gdir, "c", f"{t}.bin")) for t in man["coarse"]["tiles"]]
    # 8~16일 경향 전 지구 0.5° 격자(ext.py). 조각과 같이 전부 아니면 하나도 안 올린다. 이 실행과 너무 먼(48시간 넘게) 것은 남은 옛 파일로 보고 뺀다
    ext_ok = False
    eb, ej = os.path.join(OUT, "ext_grid.bin"), os.path.join(OUT, "ext_grid.json")
    if os.path.exists(eb) and os.path.exists(ej):
        try:
            em = json.load(open(ej))
            run_ms = calendar.timegm(time.strptime(RUN, "%Y%m%d%H")) * 1000
            ext_ok = abs(em["runMs"] - run_ms) <= 48 * 3600 * 1000 and os.path.getsize(eb) == em["nlat"] * em["nlon"] * em["rec"]
            if not ext_ok: log(f"ext 격자 건너뜀: 실행 {em.get('run')} / 크기 {os.path.getsize(eb)} 가 맞지 않음")
        except Exception as e:
            log(f"ext 격자 건너뜀: {e!r}")
    if ext_ok:
        grid += [(f"grid/{RUN}/ext.bin", eb)]
    fcdir = os.path.join(OUT, "fc")
    fc = [(f"fc/{f}", os.path.join(fcdir, f)) for f in sorted(os.listdir(fcdir))] if os.path.isdir(fcdir) else []
    cmpf = os.path.join(OUT, "cmp", f"{RUN}.json")

    month = time.strftime("%Y%m", time.gmtime())
    sk = f"state/writes-{month}.json"
    st = json.loads(S.get(sk) or b'{"used":0,"runs":[]}')
    allow = min(RUN_CAP, MONTH_CAP - st["used"])
    # 꼭 필요한 쓰기: index + latest + state = 3
    need_grid = len(grid) + 3 + (1 if ext_ok else 0)
    plan_grid = need_grid <= allow
    left = allow - (need_grid if plan_grid else 1)
    plan_fc = fc[:max(0, left - 1)]          # 장소 파일은 서로 독립이라 상한까지만 올려도 된다(비교 파일 1개 몫 남김)
    left -= len(plan_fc)
    plan_cmp = os.path.exists(cmpf) and left >= 1
    log(f"run {RUN}: allow {allow} (이번 달 {st['used']}/{MONTH_CAP}), grid {len(grid)}{'+ext' if ext_ok else ''} {'O' if plan_grid else 'X'}, fc {len(plan_fc)}/{len(fc)}, cmp {'O' if plan_cmp else 'X'}")

    writes, sent = 0, 0
    def up(item, ctype, cache):
        k, p = item; S.put(k, path=p, ctype=ctype, cache=cache); return os.path.getsize(p)
    with ThreadPoolExecutor(16) as ex:
        if plan_grid:
            sent += sum(ex.map(lambda it: up(it, "application/octet-stream", "public, max-age=31536000, immutable"), grid)); writes += len(grid)
            if ext_ok:   # 설명 파일은 격자 다음(사이트 함수는 이것이 있어야 격자를 읽는다)
                S.put(f"grid/{RUN}/ext.json", path=ej, ctype="application/json", cache="public, max-age=31536000, immutable"); writes += 1; sent += os.path.getsize(ej)
            S.put(f"grid/{RUN}/index.json", path=os.path.join(gdir, "index.json"), ctype="application/json", cache="public, max-age=31536000, immutable"); writes += 1
        if plan_fc:
            sent += sum(ex.map(lambda it: up(it, "application/json", "public, max-age=900"), plan_fc)); writes += len(plan_fc)
    if plan_cmp:
        S.put(f"cmp/{RUN}.json", path=cmpf, ctype="application/json"); writes += 1
    prev = remote_latest() if plan_grid else None
    if plan_grid:
        S.put("grid/latest.json", body=json.dumps({"run": RUN, "prev": (prev or {}).get("run"), "made": man["made"]}).encode(), ctype="application/json", cache="no-store"); writes += 1
    st["used"] += writes + 1
    st["runs"] = (st.get("runs", []) + [{"run": RUN, "writes": writes + 1, "at": time.strftime("%Y-%m-%dT%H:%MZ", time.gmtime())}])[-150:]
    S.put(sk, body=json.dumps(st).encode(), ctype="application/json")

    # 이전 실행 조각 지우기(지우기는 무료 작업). 사이트 함수는 가리킴을 1분까지 기억하므로 2분 기다렸다 지운다.
    # 이렇게 해야 저장량이 실행 1회분(약 6.5GB)으로 유지된다(무료 10GB). 목록 조회 대신 그 실행의 index.json 으로 지울 목록을 만든다.
    deleted = 0
    olds = [r for r in {(prev or {}).get("run"), (prev or {}).get("prev")} if r and r != RUN]
    if plan_grid and olds:
        time.sleep(int(os.environ.get("WX_DELETE_WAIT", "120")))
        for old in olds:
            ob = S.get(f"grid/{old}/index.json")
            if not ob: continue
            om = json.loads(ob)
            keys = [f"grid/{old}/f/{t}.bin" for t in om["fine"]["tiles"]] + [f"grid/{old}/c/{t}.bin" for t in om["coarse"]["tiles"]] + [f"grid/{old}/ext.bin", f"grid/{old}/ext.json", f"grid/{old}/index.json"]   # ext 는 없을 수도 있음(없는 키 지우기는 오류 아님)
            with ThreadPoolExecutor(16) as ex:
                list(ex.map(S.delete, keys))
            deleted += len(keys)
    rep = {"run": RUN, "writes": writes + 1, "month_used": st["used"], "month_cap": MONTH_CAP, "gb": round(sent / 1e9, 2), "ext": ext_ok and plan_grid, "deleted": deleted, "sec": round(time.time() - t0)}
    log("upload", json.dumps(rep))
    json.dump(rep, open(os.path.join(OUT, "upload_report.json"), "w"))


if __name__ == "__main__":
    main()

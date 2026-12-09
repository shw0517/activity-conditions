"""한국 응급의료기관 공식 목록(국립중앙의료원 응급의료기관 정보 조회, 공공데이터포털) → kr_er.json
GitHub 작업(kr-er.yml)에서만 돈다. 인증키는 비밀값 DATA_GO_KR_KEY(파일·기록에 남기지 않음).
"""
import json, os, sys, urllib.error, urllib.parse, urllib.request, xml.etree.ElementTree as ET

KEY = os.environ["DATA_GO_KR_KEY"]
BASE = "http://apis.data.go.kr/B552657/ErmctInfoInqireService/getEgytListInfoInqire"


def page(n):
    q = urllib.parse.urlencode({"pageNo": n, "numOfRows": 500})
    url = f"{BASE}?serviceKey={KEY}&{q}"   # 키는 이미 인코딩된 값일 수 있어 그대로 붙인다
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "GONOGO-safety/1.0"}), timeout=60) as r:
            b = r.read()
    except urllib.error.HTTPError as e:   # 키는 찍지 않고 서버가 준 사유만
        print("HTTP", e.code, (e.read() or b"")[:400].decode("utf-8", "ignore").replace(KEY, "***")); sys.exit(1)
    root = ET.fromstring(b)
    code = root.findtext(".//resultCode") or root.findtext(".//returnReasonCode")
    if code not in (None, "00"):
        print("오류", code, root.findtext(".//resultMsg") or root.findtext(".//returnAuthMsg")); sys.exit(1)
    items = [{c.tag: (c.text or "").strip() for c in it} for it in root.iter("item")]
    total = int(root.findtext(".//totalCount") or 0)
    return items, total


out, n, total = [], 1, None
while True:
    items, total = page(n)
    out += items
    print(f"쪽 {n}: {len(items)}개 (전체 {total})")
    if not items or len(out) >= total: break
    n += 1
keep = ("hpid", "dutyName", "dutyAddr", "dutyTel1", "dutyTel3", "dutyEmcls", "dutyEmclsName", "wgs84Lat", "wgs84Lon", "dutyDivNam")
rows = [{k: x.get(k) for k in keep if x.get(k)} for x in out]
json.dump({"src": "국립중앙의료원 응급의료기관 정보 조회서비스(공공데이터포털)", "n": len(rows), "rows": rows}, open("kr_er.json", "w"), ensure_ascii=False)
print("저장", len(rows))

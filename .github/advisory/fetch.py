"""나라별 공식 여행경보 모으기(12-10) → site/data/advisory.json
여권 국가(= 경보를 낸 정부)마다 목적지 나라의 단계를 1~4로 맞춘다. 지어내지 않는다: 자료를 낸 정부만 싣는다.
  1 = 보통 주의 / 2 = 각별한 주의 / 3 = 필요 없는 여행 자제·출국 권고 / 4 = 여행 금지·모든 여행 자제
  part = 나라 일부 지역에만 그 단계(나머지는 더 낮음)
정부(키): US 미국 국무부 · GB 영국 외무부 · CA 캐나다 · DE 독일 외무부 · JP 일본 외무성 · KR 한국 외교부(공공데이터포털 키가 이 API에 등록돼 있을 때만)
사용: python3 .github/advisory/fetch.py  (site 저장소 안에서. 매일 .github/workflows/advisory.yml 이 돌린다)
     키: 환경변수 DATA_GO_KR_KEY(GitHub 비밀값) 또는 프로젝트 keys.env. 값은 출력하지 않는다
"""
import json, os, re, sys, time, unicodedata, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HERE, "..", "..")          # site 저장소
ROOT = os.path.join(SITE, "..")                  # 프로젝트(로컬에서만 keys.env)
UA = {"User-Agent": "Mozilla/5.0 (travel-advisory-reader)"}

# 목적지: 우리 장소가 있는 나라 + 분쟁·여행금지로 자주 거론되는 나라(나중에 포인트를 넣을 때 쓰려고)
NM = json.load(open(os.path.join(HERE, "names.json")))   # Natural Earth 에서 뽑은 FIPS·영문 이름·한국어 이름 → ISO
REG_OV = {"영국령 트리스탄다쿠냐": "SH", "영국령 핏케언 제도": "PN", "호주령 허드 섬": "HM", "남아프리카공화국": "ZA", "대만": "TW", "미국(하와이)": "US", "보네르(네덜란드령)": "BQ", "북마리아나(사이판)": "MP", "북마리아나(티니안)": "MP", "중국": "CN",
          "케이맨제도": "KY", "퀴라소(네덜란드령)": "CW", "튀르키예": "TR", "프랑스령 레위니옹": "RE", "한국": "KR", "호주": "AU", "괌": "GU", "프랑스령 폴리네시아": "PF", "북한": "KP"}
REG = {}
for p in json.load(open(os.path.join(SITE, "data", "spots.json"))):
    r = p.get("region"); iso = REG_OV.get(r) or NM["ko"].get(r)
    if r and iso: REG[r] = iso
EXTRA = "UA RU BY PS IR IQ SY AF YE LB SD SS LY ML NE BF SO MM VE HT SA KP PK ET CD CF NG".split()
CC = sorted(set(REG.values()) | set(EXTRA))

# 일본 외무성 나라 번호(국제전화 번호 기반). 받은 뒤 일본어 이름을 찍어 사람이 맞는지 본다
JPC = {"AE": "0971", "AR": "0054", "AU": "0061", "BO": "0591", "BQ": "0599", "BR": "0055", "BS": "1242", "BZ": "0501", "CA": "9001", "CH": "0041",
       "CL": "0056", "CN": "0086", "CO": "0057", "CR": "0506", "CW": "0599", "CY": "0357", "DE": "0049", "EC": "0593", "EG": "0020", "ES": "0034",
       "FJ": "0679", "FR": "0033", "GB": "0044", "GU": "1002", "HN": "0504", "HR": "0385", "HU": "0036", "ID": "0062", "IE": "0353", "IL": "0972",
       "IN": "0091", "IS": "0354", "IT": "0039", "JO": "0962", "KE": "0254", "KR": "0082", "KY": "1345", "LK": "0094", "MA": "0212", "MG": "0261",
       "MN": "0976", "MP": "1001", "MT": "0356", "MU": "0230", "MV": "0960", "MX": "0052", "MY": "0060", "MZ": "0258", "NA": "0264", "NO": "0047",
       "NP": "0977", "NZ": "0064", "OM": "0968", "PE": "0051", "PF": "9689", "PH": "0063", "PT": "0351", "PW": "0680", "RE": "0262", "SC": "0248",
       "SE": "0046", "SI": "0386", "TH": "0066", "TR": "0090", "TW": "0886", "TZ": "0255", "US": "1000", "UY": "0598", "VN": "0084", "VU": "0678",
       "ZA": "0027", "UA": "0380", "RU": "9007", "BY": "0375", "PS": "0970", "IR": "0098", "IQ": "0964", "SY": "0963", "AF": "0093", "YE": "0967",
       "LB": "0961", "SD": "0249", "SS": "0211", "LY": "0218", "ML": "0223", "NE": "0227", "BF": "0226", "SO": "0252", "MM": "0095", "VE": "0058",
       "HT": "0509", "SA": "0966", "KP": "0850", "PK": "0092", "ET": "0251", "CD": "0243", "CF": "0236", "NG": "0234"}


def get(url, timeout=40, raw=False):
    for k in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r:
                b = r.read()
                return b if raw else json.loads(b)
        except Exception as ex:
            err = ex; time.sleep(2 + k * 3)
    print("  받기 실패", url.split("?")[0][:90], type(err).__name__, getattr(err, "code", ""), file=sys.stderr); return None   # 주소 뒤 키 값은 찍지 않는다


def norm(s):
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z]", "", s.replace("&", "and"))


FIPS, NAME = dict(NM["fips"]), dict(NM["name"])
NAME.update({norm(k): v for k, v in {"usa": "US", "uk": "GB", "south korea": "KR", "north korea": "KP", "the bahamas": "BS", "ivory coast": "CI",
    "palestine": "PS", "the occupied palestinian territories": "PS", "israel": "IL", "russia": "RU", "turkey": "TR", "turkiye": "TR", "taiwan": "TW",
    "bonaire st eustatius and saba": "BQ", "curacao": "CW", "reunion": "RE", "french polynesia": "PF", "guam": "GU", "cayman islands": "KY",
    "northern mariana islands": "MP", "czech republic": "CZ", "vietnam": "VN", "laos": "LA", "burma": "MM", "myanmar": "MM", "myanmar burma": "MM", "democratic republic of the congo": "CD",
    "the gambia": "GM", "cape verde": "CV", "eswatini": "SZ", "north macedonia": "MK", "sao tome and principe": "ST", "timor-leste": "TL", "east timor": "TL"}.items()})


def lv_us():
    out = {}
    for a in get("https://cadataapi.state.gov/api/TravelAdvisories") or []:
        m = re.search(r"Level (\d)", a.get("Title", ""))
        if not m: continue
        title = a["Title"].split(" - Level")[0].split(" – Level")[0]
        isos = {FIPS.get(c) for c in a.get("Category") or []} - {None} or {NAME.get(norm(title))} - {None}
        for iso in isos:
            part = bool(re.search(r"(?i)do not travel to|reconsider travel to", a.get("Summary", ""))) and int(m.group(1)) < 4
            out[iso] = {"lv": int(m.group(1)), "part": 1 if part else 0, "url": a.get("Link"), "t": a["Title"]}
    return out


UKMAP = {"avoid_all_travel_to_whole_country": (4, 0), "avoid_all_but_essential_travel_to_whole_country": (3, 0),
         "avoid_all_travel_to_parts": (4, 1), "avoid_all_but_essential_travel_to_parts": (3, 1)}


def lv_gb(need):
    idx = get("https://www.gov.uk/api/content/foreign-travel-advice")
    if not idx: return {}
    slug = {}
    for c in idx["links"].get("children", []):
        nm = c.get("details", {}).get("country", {}).get("name") or c["title"].replace(" travel advice", "")
        iso = NAME.get(norm(nm))
        if iso: slug[iso] = (c["base_path"], nm)
    out = {}
    for iso in need:
        if iso not in slug: continue
        d = get("https://www.gov.uk/api/content" + slug[iso][0])
        if not d: continue
        st = d.get("details", {}).get("alert_status") or []
        lv, part = max([UKMAP.get(s, (1, 0)) for s in st] or [(1, 0)])
        out[iso] = {"lv": lv, "part": part, "url": "https://www.gov.uk" + slug[iso][0], "t": ", ".join(st) or "no FCDO travel warning"}
        time.sleep(0.3)
    return out


def lv_ca():
    d = get("https://data.international.gc.ca/travel-voyage/index-alpha-eng.json")
    out = {}
    for iso, c in ((d or {}).get("data") or {}).items():
        lv = (c.get("advisory-state") or 0) + 1
        out[iso] = {"lv": lv, "part": 1 if c.get("has-regional-advisory") else 0,
                    "url": f"https://travel.gc.ca/destinations/{(c.get('eng') or {}).get('url-slug', '')}", "t": (c.get("eng") or {}).get("advisory-text") or f"state {lv - 1}"}
    return out


def lv_de():
    d = get("https://www.auswaertiges-amt.de/opendata/travelwarning")
    out = {}
    for k, c in ((d or {}).get("response") or {}).items():
        if not isinstance(c, dict) or not c.get("countryCode"): continue
        if c.get("warning"): lv, part = 4, 0
        elif c.get("partialWarning"): lv, part = 4, 1
        elif c.get("situationWarning"): lv, part = 3, 0
        elif c.get("situationPartWarning"): lv, part = 3, 1
        else: lv, part = 1, 0
        out[c["countryCode"]] = {"lv": lv, "part": part, "url": f"https://www.auswaertiges-amt.de/de/service/laender/{k}", "t": c.get("title", ""), "k": k}
    return out


DE_ADV = re.compile(r"Von (?:allen |nicht notwendigen |nicht erforderlichen )?Reisen (?:in|nach) ([^.]{0,160}?) wird (?:(?:weiterhin|derzeit|daher) )?(?:dringend )?abgeraten")
def de_text(de, need):
    """표시값(warning 등)이 없는 나라도 본문에 '…로의 여행을 (강력히) 만류한다'가 있으면 3단계로 본다(예: 북한 'dringend abgeraten').
    나라 전체를 말하면 전체, 특정 지역만 말하면 일부."""
    for iso in need:
        c = de.get(iso)
        if not c or c["lv"] > 1: continue
        d = get(f"https://www.auswaertiges-amt.de/opendata/travelwarning/{c['k']}")
        body = next((v.get("content", "") for v in ((d or {}).get("response") or {}).values() if isinstance(v, dict) and v.get("content")), "")
        txt = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", body))
        m = DE_ADV.search(txt)
        if m and not re.search(r"Sperrgebiet|Nähe militärisch", m.group(1)):   # '군사 구역 근처'는 일반 주의라 뺌
            land = re.split(r"[:(]", c["t"])[0].strip()
            where = m.group(1)
            local = re.search(r"Gebiet|Region|Grenz|Nord|Süd|Ost|West|Teil|Provinz|Nähe|folgende|Insel|Exklave|Stadt|Umgebung|Küste", where)
            whole = not local and bool(land) and land.split()[0][:6] in where
            c.update(lv=3, part=0 if whole else 1, t=m.group(0)[:200], x="adv")
        time.sleep(0.2)


def lv_jp(need):
    out, names = {}, {}
    for iso in need:
        cd = JPC.get(iso)
        if not cd: continue
        b = get(f"https://www.ezairyu.mofa.go.jp/opendata/country/{cd}A.xml", raw=True)
        if not b: continue
        try: x = ET.fromstring(b)
        except ET.ParseError: continue
        nm = x.findtext("country/name"); names[iso] = nm
        risk = x.find(".//riskLevel1/..")
        sm = (x.findtext(".//safetyMeasureMainText2") or "").strip()   # 위험 레벨과 별개인 정부 조치(예: 북한 '渡航を自粛してください')
        noflag = risk is None or not any(int((risk.findtext(f"riskLevel{n}") or "0").strip() or 0) for n in (1, 2, 3, 4))
        if noflag and re.match(r"渡航(を自粛|は止めて|は控えて)", sm):
            out[iso] = {"lv": 4 if "止めて" in sm else 3, "part": 0, "url": x.findtext(".//safetyMeasureUrl") or "https://www.anzen.mofa.go.jp/", "t": sm[:80], "jp": nm, "x": "stop" if "止めて" in sm else "jsk"}; continue
        if risk is None: out[iso] = {"lv": 1, "part": 0, "url": f"https://www.anzen.mofa.go.jp/", "t": "危険情報なし", "jp": nm}; continue
        flags = [int((risk.findtext(f"riskLevel{n}") or "0").strip() or 0) for n in (1, 2, 3, 4)]
        top = max([n + 1 for n, f in enumerate(flags) if f] or [0])
        out[iso] = {"lv": top + 1 if top < 4 else 4, "part": 1 if sum(flags) > 1 else 0, "url": risk.findtext("riskUrl") or "https://www.anzen.mofa.go.jp/", "t": (risk.findtext("riskTitle") or "").strip(), "jp": nm}
        # 일본 위험 레벨: 1 충분히 주의 · 2 불필요불급한 도항 자제 · 3 도항 중지 권고 · 4 대피 권고 → 우리 단계는 2·3·4·4 (레벨 없음 = 1)
        time.sleep(0.2)
    return out, names


def lv_kr():
    key = os.environ.get("DATA_GO_KR_KEY")
    if not key:
        try:
            for ln in open(os.path.join(ROOT, "keys.env")):
                if ln.startswith("DATA_GO_KR_KEY="): key = ln.split("=", 1)[1].strip()
        except Exception: pass
    if not key: return {}
    q = urllib.parse.urlencode({"serviceKey": key, "returnType": "JSON", "numOfRows": 300, "pageNo": 1})
    d = get("https://apis.data.go.kr/1262000/TravelAlarmService2/getTravelAlarmList2?" + q)
    items = (((d or {}).get("response") or {}).get("body") or {}).get("items", {})
    items = items.get("item", []) if isinstance(items, dict) else items
    if not items: print("  한국 외교부: 자료 없음(공공데이터포털에서 '외교부_국가·지역별 여행경보' 활용신청 필요)", file=sys.stderr); return {}
    out = {}
    for it in items:
        iso = it.get("country_iso_alp2"); lv = int(it.get("alarm_lvl") or 0)
        if not iso or not lv: continue
        o = out.setdefault(iso, {"lv": 0, "part": 0, "url": "https://www.0404.go.kr/", "t": ""})
        if lv > o["lv"]: o["lv"] = lv
        if it.get("region_ty") and it["region_ty"] != "전체": o["part"] = 1
        o["t"] = (o["t"] + " / " if o["t"] else "") + f"{it.get('region_ty') or ''} {lv}단계 {it.get('remark') or ''}".strip()
    return out


def main():
    print("목적지", len(CC))
    G = {"US": lv_us(), "GB": lv_gb(CC), "CA": lv_ca(), "DE": lv_de()}
    de_text(G["DE"], CC)
    G["JP"], jpn = lv_jp(CC)
    kr = lv_kr()
    if kr: G["KR"] = kr
    try: prev = json.load(open(os.path.join(SITE, "data", "advisory.json")))
    except Exception: prev = {}
    for g, n in (prev.get("gov") or {}).items():   # 그날 받기 실패(예: 미국 API 503)로 한 정부가 반 넘게 비면 전날 값을 그대로 둔다
        if n and len(G.get(g) or {}) < n / 2:
            print(f"  {g}: {len(G.get(g) or {})}곳만 받음 → 전날 값 유지", file=sys.stderr)
            G[g] = {iso: {"lv": r[g][0], "part": r[g][1], "url": r[g][2], **({"x": r[g][3]} if len(r[g]) > 3 else {})} for iso, r in (prev.get("c") or {}).items() if g in r}
            G[g]["_n"] = n
    out = {"updated": time.strftime("%Y-%m-%d"), "gov": {k: v.pop("_n", None) or len(v) for k, v in G.items()}, "r": REG, "c": {}}
    for iso in CC:
        row = {g: [v[iso]["lv"], v[iso]["part"], v[iso]["url"]] + ([v[iso]["x"]] if v[iso].get("x") else []) for g, v in G.items() if iso in v and iso != g}   # 4번째 = 단계 대신 보일 말(adv 독일 본문 만류, jsk 일본 도항 자제 요청)
        if row: out["c"][iso] = row
    json.dump(out, open(os.path.join(SITE, "data", "advisory.json"), "w"), ensure_ascii=False, separators=(",", ":"))
    print("정부별 나라 수", out["gov"])
    miss = {g: [c for c in CC if c not in v and c != g] for g, v in G.items()}
    print("정부별로 빠진 목적지", {g: m for g, m in miss.items() if m})
    if "-v" in sys.argv: print("일본 이름 확인", jpn)


if __name__ == "__main__":
    main()

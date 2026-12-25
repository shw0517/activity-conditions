"""나라별 공식 여행경보 모으기(12-10) → site/data/advisory.json
여권 국가(= 경보를 낸 정부)마다 목적지 나라의 단계를 1~4로 맞춘다. 지어내지 않는다: 자료를 낸 정부만 싣는다.
  1 = 보통 주의 / 2 = 각별한 주의 / 3 = 필요 없는 여행 자제·출국 권고 / 4 = 여행 금지·모든 여행 자제
  part = 나라 일부 지역에만 그 단계(나머지는 더 낮음)
정부(키): US 미국 국무부 · GB 영국 외무부 · CA 캐나다 · DE 독일 외무부 · JP 일본 외무성 · KR 한국 외교부(공공데이터포털 키가 이 API에 등록돼 있을 때만)
  한국은 특별여행주의보(2.5, x=sp)·최근 30일 조정 날짜(adj)도 싣고, 재외공관 목록을 data/embassy.json 으로(7일에 한 번) 따로 쓴다(12-15)
사용: python3 .github/advisory/fetch.py  (site 저장소 안에서. 매일 .github/workflows/advisory.yml 이 돌린다)
     키: 환경변수 DATA_GO_KR_KEY(GitHub 비밀값) 또는 프로젝트 keys.env. 값은 출력하지 않는다
"""
import html, json, os, re, sys, time, unicodedata, urllib.parse, urllib.request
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
try: WORLD = {z[1] for z in json.load(open(os.path.join(SITE, "data", "nh", "idx.json")))["z"]}   # 12-25: 새 장소 4만 곳의 나라 전부(전에는 옛 장소 나라만 받아 이란·캄보디아 등에 경보가 안 떴음)
except Exception: WORLD = set()
CC = sorted(set(REG.values()) | set(EXTRA) | WORLD)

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


def kr_key():
    key = os.environ.get("DATA_GO_KR_KEY")
    if not key:
        try:
            for ln in open(os.path.join(ROOT, "keys.env")):
                if ln.startswith("DATA_GO_KR_KEY="): key = ln.split("=", 1)[1].strip()
        except Exception: pass
    return key


def kr_items(key, path, n=300):
    """외교부 공공데이터(apis.data.go.kr/1262000/…) 목록 받기. 실패면 None"""
    q = urllib.parse.urlencode({"serviceKey": key, "returnType": "JSON", "numOfRows": n, "pageNo": 1})
    d = get(f"https://apis.data.go.kr/1262000/{path}?" + q)
    if not d: return None
    items = (((d or {}).get("response") or {}).get("body") or {}).get("items", {})
    items = items.get("item", []) if isinstance(items, dict) else items
    return items if isinstance(items, list) else [items] if items else []


KR_TXT = {}   # 한국 경보의 지역 이름(12-25): {ISO: [[단계, 지역 글, 유형]]}
def lv_kr(key):
    if not key: return {}
    items = kr_items(key, "TravelAlarmService2/getTravelAlarmList2")
    if not items: print("  한국 외교부: 자료 없음(공공데이터포털에서 '외교부_국가·지역별 여행경보' 활용신청 필요)", file=sys.stderr); return {}
    out = {}
    KR_TXT.clear()
    for it in items:
        iso = it.get("country_iso_alp2"); lv = int(it.get("alarm_lvl") or 0)
        if iso and lv >= 3: KR_TXT.setdefault(iso, []).append([float(lv), (it.get("remark") or "").strip(), it.get("region_ty") or ""])
        if not iso or not lv: continue
        o = out.setdefault(iso, {"lv": 0, "part": 0, "url": "https://www.0404.go.kr/", "t": ""})
        if lv > o["lv"]: o["lv"] = lv
        if it.get("region_ty") and it["region_ty"] != "전체": o["part"] = 1
        o["t"] = (o["t"] + " / " if o["t"] else "") + f"{it.get('region_ty') or ''} {lv}단계 {it.get('remark') or ''}".strip()
    return out


# 특별여행주의보(12-15): 외교부 훈령 「여행경보제도 운영지침」 — 단기적으로 긴급한 위험이 있을 때, 행동요령은 '2단계 이상 3단계 이하에 준함'(외교부 보도자료 표현 '2.5단계').
# 그래서 단계 값을 2.5 로 두고 4번째 칸에 'sp'(단계 이름 대신 '특별여행주의보'). 더 높은 단계(3·4)가 이미 걸린 나라는 그 단계를 두고 sp 목록에만 적는다.
SP_URL = "https://www.0404.go.kr/travelAlert/apntStatus/specialTravelCutn"
def sp_kr(key):
    """특보가 걸린 나라 {ISO: part}. part=1 이면 일부 지역. 받기 실패면 None"""
    if not key: return None
    items = kr_items(key, "SptravelWarningServiceV2/getSptravelWarningListV2")
    if items is None: print("  한국 외교부 특별여행주의보: 받기 실패", file=sys.stderr); return None
    out = {}
    for it in items:
        iso = it.get("country_iso_alp2")
        ty, rm = (it.get("evacuate_region_ty") or "").strip(), (it.get("evacuate_rcmnd_remark") or "").strip()   # 필드 이름은 '철수권고'지만 실제로는 특보 지역유형·지역
        if it.get("forbidden_region_ty") or it.get("forbidden_rcmnd_remark"):
            print("  특보 목록에 '즉시대피' 칸이 찬 나라(코드 확인 필요):", iso, file=sys.stderr)
        if not iso or not (ty or rm): continue
        KR_TXT.setdefault(iso, []).append([2.5, rm, ty])
        whole = ty.replace(" ", "") in ("전지역", "전체") or rm.replace(" ", "") in ("전지역", "전체")
        out[iso] = 0 if whole else 1
    return out


# 여행경보 조정(12-15): 최근 30일 안에 단계가 바뀐 나라 {ISO: 'YYYY-MM-DD'}.
# 한 공지에 여러 나라가 묶이면(예: '12개국 특별여행주의보 연장 또는 해제') 본문에서 그 나라가 처음 나오는 대목이 '연장'뿐이면 뺀다.
KO_NAMES = {}
for _k, _v in NM["ko"].items(): KO_NAMES.setdefault(_v, set()).add(_k)
CHG = re.compile(r"해제|상향|하향|발령|격상|완화|지정|추가|조정")
def adj_kr(key, days=30):
    if not key: return None
    items = kr_items(key, "CountryHistoryService2/getCountryHistoryList2", n=1000)
    if items is None: print("  한국 외교부 여행경보 조정: 받기 실패", file=sys.stderr); return None
    today = time.strftime("%Y-%m-%d"); lim = time.strftime("%Y-%m-%d", time.localtime(time.time() - days * 86400))
    out = {}
    for it in items:
        dt = (it.get("wrt_dt") or "")[:10]
        if not (lim <= dt <= today): continue
        title = it.get("title") or ""
        body = re.sub(r"&[a-z]+;", " ", it.get("txt_origin_cn") or "")
        segs = [x.strip() for x in re.split(r"[▲☐□\n]|(?<=다)\.", title + "\n" + body) if x.strip()]
        main = it.get("country_iso_alp2")
        isos = [main] + [x.strip() for x in (it.get("other_country_iso_alp2") or "").split(",") if x.strip()]
        for iso in dict.fromkeys(isos):
            if not iso: continue
            names = set(KO_NAMES.get(iso, ())) | {re.sub(r"(연방|공화국)$", "", it.get("country_nm") or "")} if iso == main else set(KO_NAMES.get(iso, ()))
            names = {n for n in names if n}
            seg = next((x for x in segs if any(n in x for n in names)), None)
            if seg is None: ok = iso == main and not ("연장" in title and not CHG.search(title))
            else: ok = bool(CHG.search(seg)) or ("연장" not in seg and iso == main)
            if ok and dt > out.get(iso, ""): out[iso] = dt
    return out


# 재외공관(12-15): 전 세계 한국 대사관·총영사관 → data/embassy.json. 자주 안 바뀌어 7일에 한 번만 받는다(--embassy 면 바로)
CENTER = "232100404"   # 영사콜센터 +82-2-3210-0404 (화면에 따로 늘 보임)
def _ph(s):
    """전화 표기를 '+국가번호 나머지'로 맞춘다(원자료가 (1) 202…, (+977-1) 537…, +504) 2235…, 1-416…, +41-(0)31… 처럼 제각각)"""
    s = (s or "").replace("（", "(").replace("）", ")")
    s = re.sub(r"\((국가번호|지역번호)\)", "", s)
    s = re.split(r"[,~/]", s.strip())[0].strip()   # 여러 번호(…9036~9038, …6488/9)는 첫 번호만
    s = s.replace("(0)", " ")
    m = re.match(r"^\+?\(\+?(\d{1,4})(?:[-\s]?(\d{1,4}))?\)\s*-?\s*(.+)$", s)
    if m: s = f"+{m.group(1)} " + (m.group(2) + " " if m.group(2) else "") + m.group(3)
    m = re.match(r"^\+(\d{1,4})\)\s*(.+)$", s)
    if m: s = f"+{m.group(1)} {m.group(2)}"
    if re.match(r"^[1-9]\d{0,2}-\d", s): s = "+" + s
    s = re.sub(r"^\+(\d{1,4})[\s-]+", r"+\1 ", s)
    s = re.sub(r"\s*-\s*", "-", s)
    s = re.sub(r"\s{2,}", " ", s).strip(" -")
    s = re.sub(r"^\+(\d{1,4}) 0(?=\d)", lambda m: m.group(0) if m.group(1) == "39" else f"+{m.group(1)} ", s)   # 국가번호 뒤 앞자리 0 빼기(이탈리아 +39 는 0 을 그대로 건다)
    return s if re.search(r"\d{3}", s) else ""
# 원자료가 틀린 공관(12-15 확인): 주멕시코 대사관 칸에 쿠바(아바나) 사무소 전화·주소가 들어 있음 → 전화·주소만 뺀다(이름·좌표는 멕시코시티로 맞음)
BAD = {"주 멕시코 대한민국 대사관": ("tel", "urg", "addr")}
def _addr(s):
    s = html.unescape(s or "")
    s = re.sub(r"[가-힣]+", "", s)   # 주소 끝·앞의 한국어 나라 이름(… 10310 태국)은 외국어 화면에서 섞여 보여 뺀다
    return re.sub(r"\s*,\s*(,\s*)+", ", ", re.sub(r"\s{2,}", " ", s)).strip(" ,")
def _cc(s): m = re.match(r"^\+(\d{1,4})", s or ""); return m.group(1) if m else None
def embassies(key, force=False):
    path = os.path.join(SITE, "data", "embassy.json")
    try: old = json.load(open(path))
    except Exception: old = {}
    if not force and old.get("updated") and time.time() - time.mktime(time.strptime(old["updated"], "%Y-%m-%d")) < 7 * 86400:
        print("재외공관: 7일 안에 받음 → 건너뜀"); return
    if not key: return
    items = kr_items(key, "EmbassyService2/getEmbassyList2", n=1000)
    if not items: print("  재외공관: 받기 실패 → 전 파일 유지", file=sys.stderr); return
    rows, seen = [], set()
    for it in items:
        lat, lon, nm = it.get("embassy_lat"), it.get("embassy_lng"), (it.get("embassy_kor_nm") or "").strip()
        if lat in (None, "") or lon in (None, "") or not nm or nm in seen: continue
        iso = "HK" if "홍콩" in nm else "MO" if "마카오" in nm else it.get("country_iso_alp2") or ""   # 홍콩 총영사관이 중국으로도 한 번 더 와서
        seen.add(nm)
        ty = it.get("embassy_ty_cd_nm") or ""
        t = "o" if ("분관" in ty or "출장소" in ty) else "g" if ty.startswith("총영사관") else "e" if ty.startswith("대사관") else "o"
        tel, urg = _ph(it.get("tel_no")), _ph(it.get("urgency_tel_no"))
        if re.sub(r"\D", "", urg).endswith(CENTER) or urg == tel: urg = ""
        addr = _addr(it.get("emblgbd_addr"))
        bad = BAD.get(nm, ())
        if "tel" in bad: tel = ""
        if "urg" in bad: urg = ""
        if "addr" in bad: addr = ""
        rows.append([round(float(lat), 4), round(float(lon), 4), nm, t, tel, urg, iso, addr])
    # 원자료에서 두 공관의 전화·주소가 서로 뒤바뀐 곳(12-15 확인: 하노이 대사관 칸에 다낭 주소·0236 번호). 주소로 확인될 때만 바꾼다(원자료가 고쳐지면 그대로 둠)
    by = {r[2]: r for r in rows}
    for a_, b_, mark in [("주 베트남 대한민국 대사관", "주 다낭 대한민국 총영사관", "Da Nang")]:
        ra, rb = by.get(a_), by.get(b_)
        if ra and rb and mark in ra[7] and mark not in rb[7]: ra[4:6], rb[4:6], (ra[7], rb[7]) = rb[4:6], ra[4:6], (rb[7], ra[7])
    # 같은 나라 공관 대부분과 국가번호가 다른 전화(예: 청두 총영사관에 칠레 +56)는 잘못 들어간 값이라 뺀다. 긴급 전화의 한국 번호(+82)는 둔다
    from collections import Counter
    for iso in {r[6] for r in rows}:
        g = [r for r in rows if r[6] == iso]
        cnt = Counter(_cc(r[4]) for r in g if _cc(r[4]))
        if len(g) < 3 or not cnt: continue
        top, n = cnt.most_common(1)[0]
        if n < 2: continue
        for r in g:
            if _cc(r[4]) and _cc(r[4]) != top: print("  재외공관 전화 국가번호 이상 → 뺌:", r[2], file=sys.stderr); r[4] = ""; r[5] = r[5] if _cc(r[5]) in (top, "82") else ""; r[7] = ""   # 주소도 같이 잘못 들어간 경우(청두에 칠레 산티아고 주소)
    rows.sort(key=lambda r: (r[6], r[2]))
    new = {"updated": time.strftime("%Y-%m-%d"), "src": "https://www.data.go.kr/data/15075354/openapi.do", "k": ["lat", "lon", "name", "type(e대사관 g총영사관 o분관·출장소·대표부)", "tel", "urgent", "iso", "addr"], "e": rows}
    json.dump(new, open(path, "w"), ensure_ascii=False, separators=(",", ":"))
    print("재외공관", len(rows), "곳")


def main():
    print("목적지", len(CC))
    G = {"US": lv_us(), "GB": lv_gb(CC), "CA": lv_ca(), "DE": lv_de()}
    de_text(G["DE"], CC)
    G["JP"], jpn = lv_jp(CC)
    key = kr_key()
    kr, sp, adj = lv_kr(key), sp_kr(key), adj_kr(key)
    try: prev = json.load(open(os.path.join(SITE, "data", "advisory.json")))
    except Exception: prev = {}
    if sp is None: sp = prev.get("sp") or {}     # 그날 받기 실패면 전날 값
    if adj is None: adj = prev.get("adj") or {}
    for iso, part in sp.items():   # 특보를 한국 단계에 합친다(2.5 = 2단계와 3단계 사이)
        if not kr: break
        o = kr.get(iso)
        if not o: kr[iso] = {"lv": 2.5, "part": part, "url": SP_URL, "x": "sp"}
        elif o["lv"] < 2.5: o.update(lv=2.5, part=part, url=SP_URL, x="sp")
    if kr: G["KR"] = kr
    embassies(key, "--embassy" in sys.argv)
    for g, n in (prev.get("gov") or {}).items():   # 그날 받기 실패(예: 미국 API 503)로 한 정부가 반 넘게 비면 전날 값을 그대로 둔다
        if n and len(G.get(g) or {}) < n / 2:
            print(f"  {g}: {len(G.get(g) or {})}곳만 받음 → 전날 값 유지", file=sys.stderr)
            G[g] = {iso: {"lv": r[g][0], "part": r[g][1], "url": r[g][2], **({"x": r[g][3]} if len(r[g]) > 3 else {})} for iso, r in (prev.get("c") or {}).items() if g in r}
            G[g]["_n"] = n
    out = {"updated": time.strftime("%Y-%m-%d"), "gov": {k: v.pop("_n", None) or len(v) for k, v in G.items()}, "r": REG, "c": {},
           "sp": {k: v for k, v in sorted(sp.items()) if k in CC}, "adj": {k: v for k, v in sorted(adj.items()) if k in CC}}   # sp: 한국 특별여행주의보(1=일부 지역) · adj: 한국 외교부가 최근 30일 안에 단계를 바꾼 날
    # 어느 지역의 경보인지(12-25): 사람이 짝지은 표 zones_kr.json. 외교부 글이 바뀌면(지문이 다르면) 표를 쓰지 않는다 → 화면은 나라 전체에 띠를 띄움(안전한 쪽)
    if kr:
        import hashlib, html
        try: ZT = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "zones_kr.json")))
        except Exception: ZT = {}
        out["kz"], out["kt"] = {}, {}
        for iso, L in KR_TXT.items():
            if iso not in CC or not any(t[2] not in ("전체", "전 지역") for t in L): continue
            L = sorted(L, key=lambda x: -x[0]); out["kt"][iso] = [[a, html.unescape(b)[:220]] for a, b, _ in L if b]
            z = ZT.get(iso); h = hashlib.md5(json.dumps([[a, b] for a, b, _ in L], ensure_ascii=False).encode()).hexdigest()[:8]
            if z and z.get("h") == h: out["kz"][iso] = {k: v for k, v in z.items() if k != "h"}
            else: print("  한국 경보 지역 글이 표와 다름(zones_kr.json 다시 볼 것):", iso, h, file=sys.stderr)
    else:
        for k in ("kz", "kt"):
            if prev.get(k): out[k] = prev[k]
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

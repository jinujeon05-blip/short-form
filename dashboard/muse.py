# -*- coding: utf-8 -*-
"""수아(뮤즈 AI) 탭 (2026-11-29, 캡틴 결정 '가-1, 나-1') — server.py 가 불러 쓴다.

뮤즈는 API가 없어서 반자동으로 잇는다(docs/muse-pipeline.md 7장).
1) 가게를 고르면 수아에게 보낼 지시문을 채워 준다(docs/muse-prompt.md 의 코드 블록). 보내기는 캡틴이 직접 한다(외부 발송).
2) 수아가 만든 <가게>_메뉴판.html 을 내려받기 폴더·드라이브 QR메뉴판 폴더에서 찾아 보여 준다.
3) [초안 처리] = muse-extract → muse-lint --raw 를 돌려 결과만 보여 준다(AI 토큰 0).
4) [비서실장에게 넘기기]는 화면이 /api/order 로 '수아 초안' 지시를 보낸다(server.py ORDER_RULES 의 수아 줄).
기록: dashboard/out/muse-log.json (git 제외).
"""

import json
import re
import subprocess
import threading
import time
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent  # 저장소 루트
SV = None  # server 모듈
LOCK = threading.Lock()
ID_RE = re.compile(r"^[a-z][a-z0-9]{1,39}$")  # 영문으로 시작(숫자로 시작하면 seo.mjs 문법 오류, 2026-12-04 84koala 건) · 하이픈 금지 — muse-build 등 도구가 영문 소문자·숫자만 받는다(2026-12-03 jobakshin-seoho 건)
MAX_AGE = 30 * 86400  # 30일 안에 바뀐 초안만 보여 준다


def init(server):
    global SV
    SV = server


def _drive():
    return Path(r"G:\내 드라이브\QR메뉴판")


def _downloads():
    return SV.HOME / "Downloads"


def _log_path():
    return SV.OUT / "muse-log.json"


def _log():
    try:
        return json.loads(_log_path().read_text("utf-8"))
    except Exception:
        return {}


def _save(log):
    SV.write_atomic(_log_path(), json.dumps(log, ensure_ascii=False, indent=1))


def prompt_template():
    """docs/muse-prompt.md 의 첫 ``` 블록 = 수아에게 보낼 말."""
    t = (SV.ROOT / "docs" / "muse-prompt.md").read_text("utf-8")
    m = re.search(r"```\n(.*?)```", t, re.S)
    return m.group(1).strip() if m else ""


def make_prompt(folder, kind):
    kind_ko = "정식" if kind == "full" else "가게 찾기용"
    t = prompt_template().replace("<가게 찾기용 | 정식>", kind_ko).replace("<가게>", folder or "<가게>")
    # 이름이 비슷한 가게가 이미 있으면(체인 다른 지점일 수 있음) 수아에게 알려 준다(2026-12-03 캡틴 가-1 족발신선생 서호점 건)
    try:
        sim = [] if not folder or drive_map().get(folder) else similar_stores(folder)
    except Exception:
        sim = []
    if sim:
        names = ", ".join(n for _, n in sim[:3])
        t = t.rstrip() + (f"\n\n[체인·지점 주의] 이름이 비슷한 가게({names})가 이미 메뉴판에 있어. 이 폴더는 다른 지점이야. "
                          "그 가게 메뉴판을 베끼지 말고 이 폴더 사진·클로드_안내.md 만으로 만들어 줘. 가격·메뉴·주소·전화·영업시간이 지점마다 다를 수 있어. "
                          "마지막 보고 첫 줄에 '지점: <이 가게 지점 이름>'을 써 줘.\n")
    return t


def _norm(s):
    """한글은 유지하고 영문·베트남어 성조만 벗겨 가게 이름 비교용 문자열로 만든다."""
    out = []
    for ch in (s or "").lower():
        if "가" <= ch <= "힣":
            out.append(ch)
        elif ch == "đ":
            out.append("d")
        else:
            for c in unicodedata.normalize("NFKD", ch):
                if not unicodedata.combining(c) and ("a" <= c <= "z" or "0" <= c <= "9"):
                    out.append(c)
    return "".join(out)


_SKIP_DIRS = {"static", "backup", "tmp", "temp"}
_GENERIC_TOKS = {"하노이", "박닌", "미딩", "시푸차", "션샤인", "식당", "카페", "치킨", "펍", "점", "pub", "bbq", "cafe"}
_CITY_WORDS = ("박닌", "하노이", "미딩", "시푸차", "션샤인")


def _is_generic_tok(t):
    """'박닌점'·'박닌본점'·'본점'처럼 지점을 가리킬 뿐인 말은 가게 이름으로 치지 않는다(2026-11-30 내고향 박닌점 건)."""
    if t in _GENERIC_TOKS:
        return True
    if t.endswith("점"):
        stem = t[:-1]
        stem = stem[:-1] if stem.endswith("본") else stem
        return stem == "" or stem in _CITY_WORDS
    return False


def _all_drive_dirs():
    """드라이브 QR메뉴판 아래 모든 가게 폴더(최근 바뀐 순)."""
    d = _drive()
    out = []
    try:
        for p in d.iterdir():
            if p.is_dir() and not p.name.startswith(("(", ".")) and p.name.lower() not in _SKIP_DIRS:
                try:
                    out.append((p.stat().st_mtime, p.name))
                except Exception:
                    out.append((0, p.name))
    except Exception:
        return []
    return [n for _, n in sorted(out, reverse=True)]


def drive_folders():
    """드라이브 QR메뉴판 아래 가게 폴더(최근 바뀐 순 60개)."""
    return _all_drive_dirs()[:60]


_city_cache = {}


def _store_cities(sid):
    """가게 폴더(menu.js·index.html)에 적힌 도시. 못 알아내면 빈 집합(= 도시로는 거르지 않음)."""
    key = (sid, (ROOT / "restaurants" / sid / "menu.js").stat().st_mtime if (ROOT / "restaurants" / sid / "menu.js").exists() else 0)
    if key in _city_cache:
        return _city_cache[key]
    txt = ""
    for fn in ("menu.js", "index.html"):
        try:
            txt += (ROOT / "restaurants" / sid / fn).read_text(encoding="utf-8", errors="ignore")
        except Exception:
            pass
    out = set()
    if "박닌" in txt or re.search(r"B[aắ]c\s*Ninh", txt, re.I):
        out.add("박닌")
    if "하노이" in txt or re.search(r"H[aà]\s*N[oộ]i|Hanoi", txt, re.I):
        out.add("하노이")
    _city_cache[key] = out
    return out


def _folder_cities(f):
    out = set()
    if "박닌" in f:
        out.add("박닌")
    if "하노이" in f or "미딩" in f:
        out.add("하노이")
    return out


MAP_PATH = ROOT / "tools" / "drive-map.json"


def drive_map():
    """드라이브 폴더 이름 → 가게id 짝 기록(tools/drive-map.json, 2026-12-03 캡틴 가-1).
    이름이 비슷한지로 '만든 가게'를 짐작하지 않고 이 짝으로만 판단한다(족발신선생 서호점 건)."""
    try:
        return json.loads(MAP_PATH.read_text("utf-8"))
    except Exception:
        return {}


def link_folder(folder, shop_id):
    """폴더↔가게 짝을 기록한다(photos.py prep·muse-build·[초안 처리]가 부름)."""
    folder, shop_id = (folder or "").strip(), (shop_id or "").strip()
    if not folder or not shop_id:
        return
    m = drive_map()
    if m.get(folder) == shop_id:
        return
    m[folder] = shop_id
    MAP_PATH.write_text(json.dumps(dict(sorted(m.items())), ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")


def _store_index():
    """이미 만든 가게들의 이름 정보(비슷한 가게 찾기용)."""
    loose = []  # (가게id, 가게 이름, 이름들, 토큰들, 도시들)
    try:
        stores_data = SV.cached("stores", 30, SV.build_stores) if hasattr(SV, "cached") else SV.build_stores()
        stores = (stores_data or {}).get("stores") or []
    except Exception:
        stores = []
    for st in stores:
        nm = st.get("name") or ""
        names = set()
        nn = _norm(nm)
        if nn:
            names.add(nn)
        ko = re.sub(r"[A-Za-z0-9].*$", "", nm).strip()
        if len(_norm(ko)) >= 2:
            names.add(_norm(ko))
        en = re.sub(r"[가-힣]+", "", nm).strip()
        if len(_norm(en)) >= 3:
            names.add(_norm(en))
        toks = {_norm(t) for t in re.split(r"[\s·\-_/()&]+", nm) if len(_norm(t)) >= 2}
        loose.append((st.get("id") or "", nm, names, toks, _store_cities(st.get("id") or "")))
    return loose


def similar_stores(f, loose=None):
    """이름이 비슷한 이미 만든 가게(가게id, 이름) 목록. '만든 가게'로 숨기는 데 쓰지 않고 ⚠ 안내에만 쓴다.
    (예전 판단 규칙 그대로: 내고향 박닌점·Pizza 4P's·삼원 박닌점 건)"""
    loose = _store_index() if loose is None else loose
    built_ids = {_norm(x[0]) for x in loose}
    nf = _norm(f)
    if not nf:
        return []
    ftoks = [_norm(t) for t in re.split(r"[\s·\-_/()&.,]+", f) if len(_norm(t)) >= 2]
    ftok_set = set(ftoks)
    sig_toks = [t for t in ftoks if not _is_generic_tok(t)]
    fcity = _folder_cities(f)
    out = []
    for sid, nm, names, toks, scity in loose:
        if nf == _norm(sid) or nf in names:
            out.insert(0, (sid, nm))
            continue
        if fcity and scity and not (fcity & scity):
            continue
        if (
            any(len(nf) >= 2 and (nf in bn or (len(bn) >= 2 and bn in nf)) for bn in names)
            or (len(ftok_set) >= 2 and ftok_set.issubset(toks))
            or any(len(t) >= 3 and t == _norm(sid) for t in sig_toks[:2])
            or (sig_toks[:2] and all(len(t) >= 2 and any(t == x or (len(t) >= 3 and t in x) for x in toks) for t in sig_toks[:2]))
            or (fcity and scity and sig_toks and set(sig_toks) <= toks)
        ):
            out.append((sid, nm))
    return out


def pending_info():
    """드라이브 폴더 중 아직 메뉴판이 없는 가게(최근 순)와 그중 이름이 비슷한 가게 안내.
    만든 가게 = drive-map.json 에 짝이 있고 restaurants/<id> 가 있음(또는 폴더 이름 = 가게id, [초안 처리] 기록).
    이름이 비슷해도 숨기지 않는다 — 체인 다른 지점일 수 있으니 ⚠ 만 붙인다(2026-12-03 캡틴 가-1)."""
    m = drive_map()
    rest = ROOT / "restaurants"
    ids = {p.name for p in rest.iterdir() if p.is_dir()} if rest.is_dir() else set()
    log_folders = {_norm(r.get("folder")) for sid, r in _log().items() if r.get("folder") and sid in ids}
    loose = None
    pend, sim = [], {}
    for f in _all_drive_dirs():
        if m.get(f) in ids or f in ids or _norm(f) in log_folders:
            continue
        pend.append(f)
        loose = _store_index() if loose is None else loose
        s = similar_stores(f, loose)
        if s:
            sim[f] = [{"id": a, "name": b} for a, b in s[:3]]
    return pend, sim


def pending_folders():
    return pending_info()[0]


def inbox():
    """수아 초안 후보: 내려받기 폴더 + 드라이브 가게 폴더의 *메뉴판*.html (30일 안)."""
    now = time.time()
    found = []
    places = [("내려받기", _downloads(), False)]
    d = _drive()
    try:
        for p in d.iterdir():
            if p.is_dir() and not p.name.startswith(("(", ".")) and p.name.lower() not in _SKIP_DIRS:
                places.append(("드라이브", p, False))
    except Exception:
        pass
    for where, base, _ in places:
        try:
            for f in base.glob("*.html"):
                if "메뉴판" not in f.name:
                    continue
                st = f.stat()
                if now - st.st_mtime > MAX_AGE:
                    continue
                found.append({"path": str(f), "name": f.name, "where": where, "size": st.st_size, "mtime": st.st_mtime})
        except Exception:
            continue
    found.sort(key=lambda x: -x["mtime"])
    return found


def guess_id(name):
    """'목향_메뉴판.html' → 이미 처리한 기록에서 가게id 추측."""
    log = _log()
    for sid, r in log.items():
        if r.get("file") and Path(r["file"]).name == name:
            return sid
    return ""


def state():
    log = _log()
    items = inbox()
    pend, sim = pending_info()
    pend_n = {_norm(f) for f in pend}
    for it in items:
        it["guessId"] = guess_id(it["name"])
        it["done"] = any(r.get("file") == it["path"] and r.get("fileMtime") == it["mtime"] for r in log.values())
        # 폴더가 '제작 전' 목록에 없으면 이미 만든 가게(다른 경로로 만든 것 포함) — 사무실 '초안 처리'가 뒤로 보낸다(2026-11-30)
        fol = it["path"].replace("\\", "/").split("/")[-2] if it["where"] == "드라이브" else re.sub(r"_?메뉴판.*$", "", it["name"])
        it["built"] = _norm(fol) not in pend_n
    try:
        tpl_ok = bool(prompt_template())
    except Exception:
        tpl_ok = False
    return {"folders": drive_folders(), "pendingFolders": pend, "pendingSimilar": sim, "inbox": items, "log": log, "templateOk": tpl_ok,
            "downloads": str(_downloads()), "drive": str(_drive())}


def _run(args):
    env = dict(SV.os.environ, PYTHONUTF8="1")
    for k in getattr(SV, "SECRET_ENV", ()):  # 비밀값은 넘기지 않는다
        env.pop(k, None)
    p = subprocess.run(args, cwd=str(SV.ROOT), capture_output=True, env=env, timeout=120,
                       creationflags=getattr(SV, "NO_WINDOW", 0))
    out = (p.stdout or b"").decode("utf-8", "replace") + (p.stderr or b"").decode("utf-8", "replace")
    return p.returncode, out.strip()


def process(shop_id, path, folder="", kind="listing"):
    shop_id = (shop_id or "").strip().lower()
    if not ID_RE.match(shop_id):
        return None, "가게id는 영어 소문자로 시작하고 영어 소문자·숫자만(하이픈 - 없이) 적어 주세요(예: gisasikdang, 지점은 jokbalseoho, 숫자 가게명은 84koala 대신 koala84)"
    known = {it["path"]: it for it in inbox()}
    if path not in known:
        return None, "목록에 있는 수아 초안 파일만 처리할 수 있어요(새로 고침 후 다시)"
    if not LOCK.acquire(blocking=False):
        return None, "다른 초안을 처리하는 중이에요. 잠시 뒤 다시 눌러 주세요"
    try:
        code1, out1 = _run(["node", "tools/muse-extract.mjs", shop_id, path])
        if code1 != 0:
            return None, "데이터 뽑기 실패: " + out1[-400:]
        code2, out2 = _run(["node", "tools/muse-lint.mjs", shop_id, "--raw"])
        m = re.search(r"결과: 오류 (\d+) · 경고 (\d+)", out2)
        errs, warns = (int(m.group(1)), int(m.group(2))) if m else (None, None)
        lines = [l for l in out2.splitlines() if l.startswith(("ERR", "WARN"))]
        # 사전 점검(2026-12-04 캡틴 나-1): 도구가 처리 못 할 것(모르는 가격 글자·메뉴에 안 붙는 사진)이 있으면
        # 비서실장에게 넘기지 않는다 — 넘기면 설정으로 우회하며 토큰을 쓴다(진로 비비큐 70만)
        code3, out3 = _run(["node", "tools/muse-precheck.mjs", shop_id])
        broken = next((l.split(":", 1)[1].strip() for l in out3.splitlines() if l.startswith("도구고장:")), None) if code3 else None
        rec = {"file": path, "fileMtime": known[path]["mtime"], "folder": folder, "kind": kind,
               "at": time.time(), "extract": out1.splitlines()[-1] if out1 else "",
               "summary": next((l for l in out2.splitlines() if l.startswith("점검")), ""),
               "errors": errs, "warnings": warns, "lines": lines[:60], "broken": broken,
               "configExists": (SV.ROOT / "tools" / "muse-config" / f"{shop_id}.json").exists(),
               "shopExists": (SV.ROOT / "restaurants" / shop_id).exists()}
        log = _log()
        log[shop_id] = rec
        _save(log)
        if folder and rec["shopExists"]:
            link_folder(folder, shop_id)
        return {"id": shop_id, **rec}, None
    except subprocess.TimeoutExpired:
        return None, "2분 안에 끝나지 않았어요"
    finally:
        LOCK.release()


def order_text(shop_id):
    """비서실장에게 넘길 지시문(캡틴이 화면에서 고쳐 보낼 수 있다)."""
    r = _log().get(shop_id)
    if not r:
        return None, "먼저 [초안 처리]를 눌러 주세요"
    if r.get("broken"):
        return None, ("비서실장에게 넘기지 않았어요 — 도구가 처리 못 하는 것이 있어요: " + r["broken"])
    kind_ko = "정식(사장님 동의)" if r.get("kind") == "full" else "가게 찾기용(무동의·무료)"
    t = (f"{r.get('folder') or shop_id} 수아 초안으로 {kind_ko} 새 메뉴판 만들어줘. "
         f"가게id {shop_id}, 드라이브 폴더 \"{r.get('folder') or '?'}\". "
         f"수아 초안: {r['file']} — 대시보드에서 데이터 뽑기·자동 점검 끝남"
         f"({r.get('summary', '')}, 오류 {r.get('errors')} · 경고 {r.get('warnings')}). "
         f"`node tools/muse-build.mjs {shop_id} \"{r.get('folder') or '?'}\" \"{r['file']}\"` 부터 해줘.")
    return t, None

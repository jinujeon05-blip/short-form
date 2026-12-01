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
ID_RE = re.compile(r"^[a-z0-9][a-z0-9-]{1,40}$")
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


def pending_folders():
    """드라이브 폴더 중 아직 메뉴판이 제작되지 않은 가게만 추려 최근 순으로 돌려준다.
    이름이 비슷해도 지점 도시가 다르면(내고향 하노이 본점 ≠ 내고향 박닌점) 다른 가게로 본다(2026-11-30)."""
    built_ids = set()
    exact_names = set()
    loose = []  # (이름들, 토큰들, 도시들) — 이름이 비슷한지로만 판단하는 규칙용
    try:
        stores_data = SV.cached("stores", 30, SV.build_stores) if hasattr(SV, "cached") else SV.build_stores()
        stores = (stores_data or {}).get("stores") or []
    except Exception:
        stores = []
    for st in stores:
        sid = _norm(st.get("id"))
        if sid:
            built_ids.add(sid)
        nm = st.get("name") or ""
        names = set()
        nn = _norm(nm)
        if nn:
            names.add(nn)
            exact_names.add(nn)
        ko = re.sub(r"[A-Za-z0-9].*$", "", nm).strip()
        if len(_norm(ko)) >= 2:
            names.add(_norm(ko))
        en = re.sub(r"[가-힣]+", "", nm).strip()
        if len(_norm(en)) >= 3:
            names.add(_norm(en))
        toks = {_norm(t) for t in re.split(r"[\s·\-_/()&]+", nm) if len(_norm(t)) >= 2}
        loose.append((names, toks, _store_cities(st.get("id") or "")))
    # 이미 restaurants/<id> 가 만들어진 로그 기록도 제외
    log_folders = {_norm(r.get("folder")) for r in _log().values() if r.get("folder") and r.get("shopExists")}

    unbuilt = []
    for f in _all_drive_dirs():
        nf = _norm(f)
        if not nf:
            continue
        ftoks = [_norm(t) for t in re.split(r"[\s·\-_/()&.,]+", f) if len(_norm(t)) >= 2]
        ftok_set = set(ftoks)
        sig_toks = [t for t in ftoks if not _is_generic_tok(t)]
        fcity = _folder_cities(f)
        is_built = nf in built_ids or nf in exact_names or nf in log_folders
        if not is_built:
            for names, toks, scity in loose:
                if fcity and scity and not (fcity & scity):
                    continue  # 도시가 다르면 다른 지점
                if (
                    any(len(nf) >= 2 and (nf in bn or (len(bn) >= 2 and bn in nf)) for bn in names)
                    or (len(ftok_set) >= 2 and ftok_set.issubset(toks))
                    # 단어 하나가 가게id 와 같으면 만든 가게(oshima). 'pizza' 같은 흔한 단어 하나만 겹치면 안 된다 —
                    # 앞 두 핵심 단어가 모두 그 가게 이름 단어에 들어 있어야 만든 가게(2026-12-01 Pizza 4P's ↔ 피자앤펍 PIZZA & PUB 건,
                    # 드라이브 204폴더로 바꾸기 전후 비교: Pizza 4P's 하나만 새로 뜨고 빠지는 가게 0)
                    or any(len(t) >= 3 and t in built_ids for t in sig_toks[:2])
                    or (sig_toks[:2] and all(len(t) >= 2 and any(t == x or (len(t) >= 3 and t in x) for x in toks) for t in sig_toks[:2]))
                    or (fcity and scity and sig_toks and set(sig_toks) <= toks)  # 같은 도시 + 핵심 단어 같음(삼원 박닌점)
                ):
                    is_built = True
                    break
        if not is_built:
            unbuilt.append(f)
    return unbuilt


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
    pend = pending_folders()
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
    return {"folders": drive_folders(), "pendingFolders": pend, "inbox": items, "log": log, "templateOk": tpl_ok,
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
        return None, "가게id는 영어 소문자·숫자·- 로 적어 주세요(예: gisasikdang)"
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
        rec = {"file": path, "fileMtime": known[path]["mtime"], "folder": folder, "kind": kind,
               "at": time.time(), "extract": out1.splitlines()[-1] if out1 else "",
               "summary": next((l for l in out2.splitlines() if l.startswith("점검")), ""),
               "errors": errs, "warnings": warns, "lines": lines[:60],
               "configExists": (SV.ROOT / "tools" / "muse-config" / f"{shop_id}.json").exists(),
               "shopExists": (SV.ROOT / "restaurants" / shop_id).exists()}
        log = _log()
        log[shop_id] = rec
        _save(log)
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
    kind_ko = "정식(사장님 동의)" if r.get("kind") == "full" else "가게 찾기용(무동의·무료)"
    t = (f"{r.get('folder') or shop_id} 수아 초안으로 {kind_ko} 새 메뉴판 만들어줘. "
         f"가게id {shop_id}, 드라이브 폴더 \"{r.get('folder') or '?'}\". "
         f"수아 초안: {r['file']} — 대시보드에서 데이터 뽑기·자동 점검 끝남"
         f"({r.get('summary', '')}, 오류 {r.get('errors')} · 경고 {r.get('warnings')}). "
         f"`node tools/muse-build.mjs {shop_id} \"{r.get('folder') or '?'}\" \"{r['file']}\"` 부터 해줘.")
    return t, None

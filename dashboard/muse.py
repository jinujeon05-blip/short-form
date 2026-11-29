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
from pathlib import Path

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


def drive_folders():
    """드라이브 QR메뉴판 아래 가게 폴더(최근 바뀐 순 60개)."""
    d = _drive()
    out = []
    try:
        for p in d.iterdir():
            if p.is_dir() and not p.name.startswith(("(", ".")):
                out.append((p.stat().st_mtime, p.name))
    except Exception:
        return []
    return [n for _, n in sorted(out, reverse=True)[:60]]


def inbox():
    """수아 초안 후보: 내려받기 폴더 + 드라이브 가게 폴더의 *메뉴판*.html (30일 안)."""
    now = time.time()
    found = []
    places = [("내려받기", _downloads(), False)]
    d = _drive()
    try:
        for p in d.iterdir():
            if p.is_dir() and now - p.stat().st_mtime < MAX_AGE:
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
    for it in items:
        it["guessId"] = guess_id(it["name"])
        it["done"] = any(r.get("file") == it["path"] and r.get("fileMtime") == it["mtime"] for r in log.values())
    try:
        tpl_ok = bool(prompt_template())
    except Exception:
        tpl_ok = False
    return {"folders": drive_folders(), "inbox": items, "log": log, "templateOk": tpl_ok,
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

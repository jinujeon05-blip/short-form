#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Jinwoo 에이전트 — QR메뉴 사업용 대시보드 (127.0.0.1:8899 전용).

- 가짜 데이터 없음: 저장소 파일·git·CLI 기록을 요청 때마다 읽는다(짧게 캐시).
- 바로 실행하는 것은 안전한 점검 3가지(check-standard·check-listing·shot)와 지시창(Claude Code 실행, 아래 '지시' 참고)이다.
- 배포·삭제·git push 기능은 없다.
실행: python dashboard/server.py  (또는 start-dashboard.bat)
"""

import hashlib
import hmac
import ipaddress
import json
import os
import re
import socket
import ssl
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
import uuid
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, quote, urlparse

import builder  # 운영자 모드 '가게 만들기' (dashboard/builder.py)
import visits  # 방문 현황 담당(선별팀 팀장) 30분 보고 (dashboard/visits.py, 2026-11-24)
import notify   # 텔레그램 알림 발송 (dashboard/notify.py)
import muse     # 수아(뮤즈 AI) 탭 (dashboard/muse.py)
import sales    # 영업 탭 (dashboard/sales.py)

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
STATIC = HERE / "static"
OUT = HERE / "out"  # 점검 캡처 저장 (git 제외)
HOST, PORT = "127.0.0.1", int(os.environ.get("DASH_PORT") or 8899)  # DASH_PORT = 시험용 임시 포트
HOME = Path.home()
SHOP_RE = re.compile(r"^[a-z][a-z0-9]*$")  # 영문으로 시작(숫자로 시작하면 seo.mjs 문법 오류, 84koala 건)
NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0)


# 사용자가 직접 넣는 비밀값(Windows 사용자 환경변수). 서버를 켠 뒤에 넣어도 읽히게 레지스트리(HKCU\Environment)를
# 그때그때 직접 읽는다(2026-10-30: 탐색기가 옛 환경을 갖고 있어 다시 켜도 QRMENU_ADMIN_KEY 가 안 읽힌 건). 저장·출력하지 않는다.
SECRET_ENV = ("QRMENU_ADMIN_KEY", "VERCEL_TOKEN", "JINWOO_HR_EMAIL", "JINWOO_HR_PASSWORD", "JINWOO_HR_URL", "JINWOO_HR_KEY")


def user_env(name):
    try:
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, "Environment") as k:
            v = str(winreg.QueryValueEx(k, name)[0]).strip()
            if v:
                return v
    except (ImportError, OSError):
        pass
    return (os.environ.get(name) or "").strip() or None


def sh(args, timeout=60, cwd=ROOT):
    """명령을 돌려 (종료코드, 출력) 을 돌려준다. 출력은 UTF-8."""
    try:
        p = subprocess.run(args, cwd=str(cwd), capture_output=True, timeout=timeout,
                           creationflags=NO_WINDOW, shell=False)
        out = (p.stdout or b"").decode("utf-8", "replace") + (p.stderr or b"").decode("utf-8", "replace")
        return p.returncode, out
    except FileNotFoundError:
        return 127, "명령을 찾을 수 없음"
    except subprocess.TimeoutExpired:
        return 124, "시간 초과"


def write_atomic(path, text):
    """임시 파일에 다 쓴 뒤 한 번에 바꿔 끼운다(2026-11-19 가-1): 쓰는 도중 창을 닫거나 PC가 꺼져도
    옛 파일이 그대로 남고 반쯤 쓴 JSON 이 생기지 않는다. 윈도우에서 다른 쪽이 잠깐 읽는 중이면 바꿔 끼우기가
    실패할 수 있어 짧게 3번까지 다시 해 본다."""
    path = Path(path)
    tmp = path.with_name(f"{path.name}.{os.getpid()}.{threading.get_ident()}.tmp")
    tmp.write_text(text, encoding="utf-8")
    for i in range(3):
        try:
            os.replace(tmp, path)
            return
        except PermissionError:
            if i == 2:
                tmp.unlink(missing_ok=True)
                raise
            time.sleep(0.2)


class _Tee:
    """검은 창 출력(print·오류)을 dashboard/out/server.log 에도 남긴다(2026-11-19 가-1). 5MB 넘으면
    server.log.1 로 넘기고 새로 쓴다(최근 약 10MB만). 파일 쓰기가 실패해도 화면 출력은 그대로 한다."""
    LIMIT = 5 * 1024 * 1024
    lock = threading.Lock()

    def __init__(self, stream, path):
        self.stream, self.path, self.line_start = stream, path, True

    def write(self, s):
        try:
            self.stream.write(s)
        except Exception:
            pass
        if not s:
            return len(s or "")
        with _Tee.lock:
            try:
                self.path.parent.mkdir(exist_ok=True)
                if self.path.exists() and self.path.stat().st_size > self.LIMIT:
                    os.replace(self.path, self.path.with_name(self.path.name + ".1"))
                stamp = datetime.now().strftime("%m-%d %H:%M:%S ")
                out = "".join((stamp + ln) if (i > 0 or self.line_start) and ln else ln
                              for i, ln in enumerate(s.splitlines(keepends=True)))
                self.line_start = s.endswith("\n")
                with open(self.path, "a", encoding="utf-8") as f:
                    f.write(out)
            except Exception:
                pass
        return len(s)

    def flush(self):
        try:
            self.stream.flush()
        except Exception:
            pass

    def __getattr__(self, name):
        return getattr(self.stream, name)


def which(name):
    """PATH 에서 실행 파일 찾기 (윈도우 .cmd/.exe 포함)."""
    # 윈도우에서는 확장자 없는 파일(npm 의 sh 스크립트)을 건너뛴다
    exts = os.environ.get("PATHEXT", ".EXE;.CMD;.BAT").split(";") if os.name == "nt" else [""]
    for d in os.environ.get("PATH", "").split(os.pathsep):
        for e in exts:
            f = Path(d) / (name + e)
            if f.is_file():
                return str(f)
    return None


_cache = {}


def cached(key, ttl, fn):
    now = time.time()
    hit = _cache.get(key)
    if hit and now - hit[0] < ttl:
        return hit[1]
    val = fn()
    _cache[key] = (now, val)
    return val


def read(rel):
    f = ROOT / rel
    return f.read_text(encoding="utf-8") if f.exists() else ""


# ---------------------------------------------------------------- ① 가게 현황
def stores_md_kinds():
    """docs/stores.md 표에서 가게별 종류(정식/가게 찾기용)를 읽는다."""
    kinds = {}
    for line in read("docs/stores.md").splitlines():
        m = re.match(r"^\| `restaurants/([a-z0-9]+)` \|(.*)", line)
        if not m:
            continue
        rest = m.group(2)
        if "가게 찾기용" in rest:
            kinds[m.group(1)] = "listing"
        elif "정식" in rest:
            kinds[m.group(1)] = "full"
        else:
            kinds[m.group(1)] = None
    return kinds


def git_last_dates():
    """restaurants/<가게> 별 마지막 커밋 시각 'YYYY-MM-DD HH:MM' (git log 한 번으로).
    파일 수정 시각은 브랜치를 바꿀 때마다 전부 새로 찍혀서 순서 기준으로 쓰지 않는다."""
    code, out = sh(["git", "log", "--format=@%cd", "--date=format-local:%Y-%m-%d %H:%M", "--name-only", "--", "restaurants"], timeout=60)
    dates, cur = {}, None
    for line in out.splitlines():
        if line.startswith("@"):
            cur = line[1:]
        elif line.startswith("restaurants/"):
            shop = line.split("/")[1]
            dates.setdefault(shop, cur)
    return dates


def git_dirty_shops():
    """커밋 안 한 변경이 있는 가게."""
    code, out = sh(["git", "status", "--porcelain", "--", "restaurants"], timeout=30)
    return {m.group(1) for m in re.finditer(r"restaurants/([^/\s]+)/", out)}


def build_stores():
    code, out = sh(["node", str(HERE / "collect.mjs")], timeout=60)
    try:
        data = json.loads(out)
    except Exception:
        return {"error": "가게 데이터를 읽지 못함: " + out[:300], "stores": []}
    listed = {s["id"]: s for s in data["stores"]}
    kinds = stores_md_kinds()
    dates = git_last_dates()
    dirty = git_dirty_shops()
    rows = []
    for d in sorted((ROOT / "restaurants").iterdir()):
        if not d.is_dir() or d.name.startswith("_") or not (d / "index.html").exists():
            continue
        sid = d.name
        s = listed.get(sid, {})
        m = data["menus"].get(sid, {})
        kind = kinds.get(sid) or ("listing" if s.get("listing") else ("full" if s else None))
        img = d / "img"
        photos = sum(1 for f in img.iterdir() if f.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp")) if img.is_dir() else 0
        newest = max((f.stat().st_mtime for f in d.rglob("*") if f.is_file()), default=0)
        rows.append({
            "id": sid,
            "name": s.get("name") or m.get("brand") or sid,
            "sub": s.get("sub", ""),
            "kind": kind,
            "inStores": bool(s),
            "url": f"https://{sid}.qrmenuasia.com",
            "menuItems": m.get("items", 0),
            "menuCats": m.get("cats", 0),
            "menuError": m.get("error"),
            "photos": photos,
            "lastCommit": dates.get(sid),
            "lastFile": datetime.fromtimestamp(newest).strftime("%Y-%m-%d %H:%M") if newest else None,
            "dirty": sid in dirty,
            "demo": (ROOT / "sales/img" / f"demo-{sid}.jpg").exists(),
        })
    return {"stores": rows, "listedCount": len(listed), "dataError": data.get("dataError")}


# ---------------------------------------------------------------- ② 남은 할 일
def build_todo(stores):
    rows = {}
    for line in read("docs/stores.md").splitlines():
        m = re.match(r"^\| `restaurants/([a-z0-9]+)` \| ([^|]+)", line)
        if m:
            rows[m.group(1)] = m.group(2)
    alias = {s["id"]: " ".join([s["name"], s["sub"], rows.get(s["id"], "")]).lower() for s in stores}
    groups = []
    for line in read("docs/todo.md").splitlines():
        m = re.match(r"^- \*\*(.+?)\*\*(.*)", line)
        if not m:
            continue
        title, body = m.group(1), m.group(2).lstrip(" :：")
        key = re.split(r"[(（]", title)[0].strip().lower()
        shop = next((sid for sid, a in alias.items() if len(key) >= 2 and key in a), None)
        first = key.split()[0] if key.split() else ""
        if not shop and len(first) >= 3:
            shop = next((sid for sid, a in alias.items() if first in a), None)
        note = ""
        n = re.match(r"^\(([^)]*)\)\s*:?\s*(.*)", body)
        if n:
            note, body = n.group(1), n.group(2)
        groups.append({"title": title, "shop": shop, "note": note, "items": split_sentences(body)})
    return groups


def split_sentences(body):
    """한 줄에 여러 할 일이 '. ' 로 이어져 있으므로 문장 단위로 나눈다.
    괄호 안의 '. '·'?'와 괄호 닫힘 뒤에서는 자르지 않는다."""
    parts, start, depth = [], 0, 0
    for i, c in enumerate(body):
        if c in "(（":
            depth += 1
        elif c in ")）":
            depth = max(0, depth - 1)
        elif c in ".?" and depth == 0 and re.match(r"\s+[가-힣A-Za-z`'‘\"(]", body[i + 1:]):
            parts.append(body[start:i + 1])
            start = i + 1
    parts.append(body[start:])
    return [p.strip() for p in parts if p.strip()]


# ---------------------------------------------------------------- ③ AI 팀
def claude_md_section5():
    text = read("CLAUDE.md")
    m = re.search(r"^## 5\..*?(?=^## 6\.)", text, re.S | re.M)
    return m.group(0) if m else ""


def build_team():
    sec = claude_md_section5()
    roles = {}
    for line in sec.splitlines():
        m = re.match(r"^\| \*\*([\w-]+)\*\* \| ([^|]+) \| ([^|]+) \|", line)
        if m:
            roles[m.group(1)] = {"model": m.group(2).strip(), "job": m.group(3).strip()}
    bullets = [re.sub(r"\*\*", "", l[2:]).strip() for l in sec.splitlines() if l.startswith("- ")]
    agy_note = next((b for b in bullets if "안티그래비티" in b), "")
    codex_note = next((b for b in bullets if "운영 감찰관" in b), "")
    lead = re.search(r"메인은 ([^.]+)\.", sec)

    def ver(cmd):
        path = which(cmd)
        if not path:
            return {"installed": False, "version": None}
        code, out = sh([path, "--version"], timeout=20)
        line = out.strip().splitlines()[0] if out.strip() else ""
        return {"installed": code == 0, "version": line if code == 0 else None, "error": None if code == 0 else line[:120]}

    tools = cached("tool-versions", 600, lambda: {"agy": ver("agy"), "codex": ver("codex")})
    return {
        "roles": roles,
        "leadJob": lead.group(1) if lead else "",
        "agyNote": agy_note,
        "codexNote": codex_note,
        "order": next((b for b in bullets if b.startswith("순서")), ""),
        "tools": tools,
    }


RECENT_KEYS = {
    "captain": None,
    "claude": None,  # 모든 커밋
    "finder": r"finder|사진 고르|모음 이미지",
    "agy": r"agy|안티그래비티",
    "menu-reader": r"menu-reader|메뉴 읽기|메뉴판 읽",
    "codex": r"codex|코덱스|운영 감찰관|재대조",
    "reviewer": r"reviewer|검토|점검",
    "polisher": r"polisher|번역",
}


def build_recent():
    code, out = sh(["git", "log", "-200", "--format=%h\t%cs\t%s"], timeout=30)
    commits = [l.split("\t", 2) for l in out.splitlines() if l.count("\t") >= 2]
    res = {}
    for who, pat in RECENT_KEYS.items():
        if who == "captain":
            continue
        rows = commits if pat is None else [c for c in commits if re.search(pat, c[2], re.I)]
        res[who] = [{"sha": c[0], "date": c[1], "msg": c[2]} for c in rows[:6]]
    return res


# ---------------------------------------------------------------- ④ 방문 기록
def build_visits():
    key = user_env("QRMENU_ADMIN_KEY")
    how = ("방문 수는 qrmenuasia.com 의 /api/stats(관리자 비밀번호 필요)에서만 나온다. "
           "연결하려면 이 PC 사용자 환경변수 QRMENU_ADMIN_KEY 에 관리자 비밀번호를 직접 넣고 대시보드를 다시 켠다. "
           "지금은 https://qrmenuasia.com/admin → 방문 현황에서 본다.")
    if not key:
        return {"status": "연결 필요", "how": how}
    try:
        req = urllib.request.Request("https://qrmenuasia.com/api/stats?days=30", headers={"x-admin-key": key})
        with urllib.request.urlopen(req, timeout=20) as r:
            data = json.loads(r.read().decode("utf-8"))
        shops = {k: {"visitors": v.get("vis", 0), "views": v.get("pv", 0)} for k, v in data.get("shops", {}).items()}
        return {"status": "ok", "days": 30, "generatedAt": data.get("generatedAt"), "shops": shops}
    except Exception as e:
        return {"status": "연결 필요", "how": how, "error": str(e)[:200]}


# ---------------------------------------------------------------- 인력 앱(jinwoo-hr) 읽기 전용
# - 계정: 사용자가 jinwoo-hr '사용자 관리'에서 직접 만든 대시보드 전용 현장관리자 계정(2026-10-29 결정 가-1).
#   이메일·비밀번호는 사용자가 직접 넣은 Windows 사용자 환경변수 JINWOO_HR_EMAIL·JINWOO_HR_PASSWORD (저장·출력하지 않음).
# - Supabase 주소·공개(publishable) 키는 jinwoo-hr 공개 화면 파일에서 읽는다(JINWOO_HR_URL·JINWOO_HR_KEY 가 있으면 그것).
# - 로그인(토큰 받기) 말고는 GET 만 한다. insert/update/delete 를 보내는 코드는 없다.
# - 화면에는 거래처·제품 이름까지, AI(비서실장)에게는 숫자 합계만(out/hr.json) 넘긴다. 근로자 이름·연락처는 읽지도 않는다.
HR_SITE = "https://jinwoo-hr.vercel.app"
HR_AI_FILE = OUT / "hr.json"
HR_HOW = ("인력 앱을 읽으려면 대시보드 전용 현장관리자 계정이 필요해요. jinwoo-hr '사용자 관리'에서 계정을 만들고(권한: 현장관리자, 담당 거래처는 지정하지 않음), "
          "Windows 사용자 환경변수 JINWOO_HR_EMAIL·JINWOO_HR_PASSWORD 에 직접 넣은 뒤 대시보드를 다시 켜 주세요(docs/dashboard.md '인력 앱 계정 넣기').")
_hr_auth = {}


def hr_config():
    url, key = user_env("JINWOO_HR_URL"), user_env("JINWOO_HR_KEY")
    if url and key:
        return url.rstrip("/"), key

    def scrape():
        with urllib.request.urlopen(HR_SITE + "/", timeout=15) as r:
            html = r.read().decode("utf-8", "replace")
        for js in re.findall(r'src="(/assets/[^"]+\.js)"', html):
            with urllib.request.urlopen(HR_SITE + js, timeout=20) as r:
                code = r.read().decode("utf-8", "replace")
            u = re.search(r"https://[a-z0-9]+\.supabase\.co", code)
            k = re.search(r"sb_publishable_[A-Za-z0-9_-]{10,}", code)
            if u and k:
                return u.group(0), k.group(0)
        raise RuntimeError("인력 앱 화면 파일에서 Supabase 주소를 못 찾음")
    return cached("hr_config", 24 * 3600, scrape)


def hr_token(url, key):
    if _hr_auth.get("token") and time.time() < _hr_auth.get("until", 0):
        return _hr_auth["token"]
    body = json.dumps({"email": user_env("JINWOO_HR_EMAIL"), "password": user_env("JINWOO_HR_PASSWORD")}).encode()
    req = urllib.request.Request(url + "/auth/v1/token?grant_type=password", data=body, method="POST",
                                 headers={"apikey": key, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            d = json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        raise RuntimeError("로그인 실패(이메일·비밀번호 확인)" if e.code in (400, 401) else f"로그인 실패 {e.code}")
    _hr_auth.update(token=d["access_token"], until=time.time() + int(d.get("expires_in", 3600)) - 120)
    return _hr_auth["token"]


def hr_get(url, key, token, table, query):
    """읽기만(GET). 1000줄씩 끝까지."""
    rows, off = [], 0
    while True:
        req = urllib.request.Request(f"{url}/rest/v1/{table}?{query}&limit=1000&offset={off}",
                                     headers={"apikey": key, "Authorization": "Bearer " + token})
        with urllib.request.urlopen(req, timeout=20) as r:
            part = json.loads(r.read().decode("utf-8"))
        rows += part
        if len(part) < 1000:
            return rows
        off += 1000


def build_hr():
    if not (user_env("JINWOO_HR_EMAIL") and user_env("JINWOO_HR_PASSWORD")):
        return {"status": "연결 필요", "how": HR_HOW}
    try:
        url, key = hr_config()
        token = hr_token(url, key)
    except Exception as e:
        _hr_auth.clear()
        return {"status": "연결 필요", "how": HR_HOW, "error": str(e)[:200]}
    vn = datetime.now(timezone.utc).timestamp() + 7 * 3600  # 베트남 시간 기준 날짜
    today = datetime.fromtimestamp(vn, timezone.utc).strftime("%Y-%m-%d")
    days = [datetime.fromtimestamp(vn - i * 86400, timezone.utc).strftime("%Y-%m-%d") for i in (2, 1, 0)]  # 그저께·어제·오늘
    m0 = today[:8] + "01"
    errors = []

    def get(table, query):
        try:
            return hr_get(url, key, token, table, query)
        except Exception as e:
            errors.append(f"{table}: " + (f"{e.code}" if hasattr(e, "code") else str(e)[:80]))
            return None
    names = {c["id"]: c["name"] for c in get("client_labels", "select=id,name") or []}
    entries = get("daily_entries", f"select=client_id,entry_date,shift,headcount&entry_date=gte.{min(m0, days[0])}&entry_date=lte.{today}") or []
    plans = get("headcount_plans", f"select=client_id,plan_date,shift,headcount&plan_date=gte.{m0}&plan_date=lte.{today[:8]}31")
    prods = {p["id"]: p["name"] for p in get("sorting_products", "select=id,name") or []}
    sorts = get("sorting_records", f"select=product_id,record_date,inspected,defect_counts&record_date=gte.{m0}&record_date=lte.{today}") or []

    num = lambda v: float(v or 0)
    per = {}

    def c(cid):
        return per.setdefault(cid, {"name": names.get(cid, "?"), "today": 0, "todayPlan": 0, "month": 0, "monthPlan": 0,
                                    "days": {d: {"day": 0, "night": 0} for d in days}})
    t = {"day": 0, "night": 0}
    month = 0
    for e in entries:
        h = num(e["headcount"])
        if e["entry_date"] in days:
            dd = c(e["client_id"])["days"][e["entry_date"]]
            dd[e["shift"]] = dd.get(e["shift"], 0) + h
        if e["entry_date"] < m0:  # 월초에는 지난달 어제·그저께도 읽는다(3일 표용)
            continue
        month += h
        c(e["client_id"])["month"] += h
        if e["entry_date"] == today:
            t[e["shift"]] = t.get(e["shift"], 0) + h
            c(e["client_id"])["today"] += h
    plan_today = plan_to_date = plan_month = 0
    for p in plans or []:
        h = num(p["headcount"])
        plan_month += h
        if p["plan_date"] <= today:
            plan_to_date += h
            c(p["client_id"])["monthPlan"] += h
        if p["plan_date"] == today:
            plan_today += h
            c(p["client_id"])["todayPlan"] += h
    srt = {"todayInspected": 0, "todayDefects": 0, "monthInspected": 0, "monthDefects": 0}
    byprod = {}
    for r in sorts:
        ins = num(r["inspected"])
        dfc = sum(num(v) for v in (r.get("defect_counts") or {}).values())
        srt["monthInspected"] += ins
        srt["monthDefects"] += dfc
        if r["record_date"] == today:
            srt["todayInspected"] += ins
            srt["todayDefects"] += dfc
        b = byprod.setdefault(r["product_id"], {"name": prods.get(r["product_id"], "?"), "inspected": 0, "defects": 0})
        b["inspected"] += ins
        b["defects"] += dfc
    rate = lambda d, i: round(d / i * 100, 2) if i else None
    srt["todayRate"] = rate(srt["todayDefects"], srt["todayInspected"])
    srt["monthRate"] = rate(srt["monthDefects"], srt["monthInspected"])
    srt["products"] = sorted(({**b, "rate": rate(b["defects"], b["inspected"])} for b in byprod.values()), key=lambda b: -b["inspected"])[:12]
    res = {"status": "ok", "date": today, "days": days, "at": datetime.now().strftime("%H:%M"), "errors": errors,
           "today": {"day": t["day"], "night": t["night"], "total": t["day"] + t["night"], "plan": plan_today if plans is not None else None},
           "month": {"actual": month, "planToDate": plan_to_date if plans is not None else None, "planMonth": plan_month if plans is not None else None,
                     "pct": round(month / plan_to_date * 100) if plans and plan_to_date else None},
           "clients": sorted(per.values(), key=lambda x: (-x["today"], -sum(v["day"] + v["night"] for v in x["days"].values()), -x["month"])),
           "sorting": srt,
           # 오늘 주간·야간 보고(daily_entries 한 줄이라도 있으면 보고함). 표를 못 읽었으면 None → 사무실에 표시 안 함
           "report": None if any(x.startswith("daily_entries") for x in errors) else
                     {s: any(e["entry_date"] == today and e["shift"] == s for e in entries) for s in ("day", "night")}}
    # AI(비서실장)용: 숫자 합계만, 이름 없음
    try:
        OUT.mkdir(exist_ok=True)
        write_atomic(HR_AI_FILE, json.dumps({"date": today, "at": res["at"], "today": res["today"], "month": res["month"],
                                          "clients": len(per), "sorting": {k: v for k, v in srt.items() if k != "products"}},
                                         ensure_ascii=False, indent=1))
    except OSError:
        pass
    return res


def hr_line():
    h = cached("hr", 120, build_hr)
    if h["status"] != "ok":
        return "인력: 연결 필요(인력공급팀 자리를 눌러 안내 보기)"
    n = lambda v: f"{v:g}"
    s = f"인력: 오늘 투입 {n(h['today']['total'])}명(주 {n(h['today']['day'])}·야 {n(h['today']['night'])})"
    if h["month"]["pct"] is not None:
        s += f" · 이번 달 계획 대비 {h['month']['pct']}%"
    if h["sorting"]["monthRate"] is not None:
        s += f" · 선별 불량률 {h['sorting']['monthRate']}%"
    return s


# ---------------------------------------------------------------- ⑤ 할당량
def build_quota():
    # 칸 3개(2026-11-03 캡틴 지시): Claude · Gemini(Neon·Hydrogen·Flash) · 안티그래비티(Claude·GPT·Argon). ChatGPT(Codex) 칸은 지움(코덱스는 2026-10-30부터 안 씀) · 2026-11-19 안티그래비티 1.5.12에서 이 묶음 = Neon·Hydrogen·Orchestrator·3.8 Flash(Pro 이름 없어짐)
    now = time.time()
    g = gemini_quota(now)
    flash = [b for b in g["bars"] if b["label"].startswith("Gemini") and not b.get("spare")]
    rest = sorted([b for b in g["bars"] if b not in flash], key=lambda b: bool(b.get("spare")))  # 예비(Argon)는 맨 아래
    gem = dict(g, name="Gemini (Neon·Hydrogen·Flash)", bars=[dict(b, label=b["label"].replace("Gemini(Neon·Hydrogen·Flash) ", "")) for b in flash])
    agy = dict(g, name="안티그래비티 (Claude·GPT·Argon)", bars=rest)
    for q in (gem, agy):
        if g["status"] == "ok" and not q["bars"]:
            q.update(status="확인 불가", how="안티그래비티 앱에서 이 묶음의 한도가 오지 않았다. 앱 설정의 모델 사용량 화면에서 본다.")
    return {
        "claude": claude_quota(now),
        "gemini": gem,
        "agy": agy,
        "checkedAt": datetime.now().strftime("%H:%M:%S"),
    }


CLAUDE_USAGE = HOME / ".claude" / "qrmenu-usage.json"  # dashboard/claude-usage.mjs(상태줄)가 쓴다


def claude_quota(now):
    """Claude Code 상태줄 입력의 rate_limits(5시간·주간)를 claude-usage.mjs 가 파일로 남긴 것을 읽는다."""
    q = {"name": "Claude", "status": "확인 불가", "bars": [],
         "how": "대시보드에서 지시를 한 번 실행하면 그때의 5시간·주간 %가 기록된다(Claude 앱의 플랜 사용량과 같은 값). "
                "데스크톱 앱(Code 탭)은 상태줄을 돌리지 않아 따로 기록이 안 생긴다. "
                "터미널에서 claude 를 열어 한 번 대화하면 그때의 5시간·주간 %가 기록된다. "
                "그 전에는 Claude 앱 입력창 아래 사용량 표시나 claude.ai → 설정 → 사용량에서 본다."}
    d, src = None, "~/.claude/qrmenu-usage.json"
    try:
        d = json.loads(CLAUDE_USAGE.read_text(encoding="utf-8"))
    except Exception:
        pass
    ev = latest_order_limits()
    if ev and (not d or ev["mtime"] > CLAUDE_USAGE.stat().st_mtime):
        d, src = ev["data"], "대시보드 지시 실행 기록"
    if not d:
        return q
    for key, label in (("five_hour", "5시간"), ("seven_day", "주간")):
        w = (d.get("rate_limits") or {}).get(key)
        if not w:
            continue
        reset = w.get("resets_at")
        q["bars"].append({"label": label, "used": round(float(w.get("used_percentage", 0)), 1), "resetsAt": reset,
                          "resetIn": max(0, int(reset - now)) if reset else None, "stale": bool(reset and reset < now)})
    if q["bars"]:
        q.update(status="ok", recordedAt=d.get("at"), source=src,
                 note="대시보드 지시를 실행할 때마다 새로 기록됨(Claude 앱의 플랜 사용량과 같은 값)")
    return q


def latest_order_limits():
    """가장 최근 지시 기록(orders/*.jsonl)의 마지막 rate_limit_event → claude_quota 가 읽는 모양으로."""
    files = sorted(ORDERS_DIR.glob("*.jsonl"), key=lambda f: f.stat().st_mtime, reverse=True)[:5] if ORDERS_DIR.is_dir() else []
    for f in files:
        try:
            lines = f.read_text(encoding="utf-8", errors="replace").splitlines()
        except Exception:
            continue
        for line in reversed(lines):
            if '"rate_limit_event"' not in line:
                continue
            try:
                w = json.loads(line)["rate_limit_info"]["unifiedWindows"]
            except Exception:
                continue
            mt = f.stat().st_mtime
            rl = {k: {"used_percentage": round(float(v.get("utilization", 0)) * 100, 1), "resets_at": v.get("resetsAt")}
                  for k, v in w.items() if k in ("five_hour", "seven_day")}
            return {"mtime": mt, "data": {"rate_limits": rl, "at": datetime.fromtimestamp(mt, timezone.utc).isoformat()}}
    return None


def gemini_quota(now):
    """켜져 있는 안티그래비티 앱(language_server)에 남은 한도를 묻는다. 읽기만 한다.
    앱이 실행할 때 받은 접속 확인값(csrf_token)은 그 자리에서만 쓰고 저장·출력하지 않는다."""
    q = {"name": "Gemini (안티그래비티)", "status": "확인 불가", "bars": [],
         "how": "안티그래비티 앱을 켜 두면 여기에 나온다(앱이 꺼져 있으면 읽을 곳이 없다). 앱 설정의 모델 사용량 화면에서도 본다."}
    if os.name != "nt":
        return q
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE  # 자기 PC 안의 자체 서명 인증서
    # 2026-11-19 가-1: 예전엔 1분마다 PowerShell 을 2번 띄웠다. 이제 한 번 찾은 (포트·확인값)을 서버 메모리에만 두고
    # (파일 저장·출력 없음) 묻기가 실패할 때만 PowerShell 1번으로 다시 찾는다.
    conn = _agy_conn.get("v")
    status = None
    if conn:
        status = _agy_ask(conn, "GetUserStatus", ctx)
    if not status:
        conn = _agy_find()
        _agy_conn["v"] = conn
        if not conn:
            return q
        status = _agy_ask(conn, "GetUserStatus", ctx)
    ask = lambda method: _agy_ask(conn, method, ctx)
    data = (status or {}).get("userStatus")
    if not data:
        return q
    return _gemini_bars(q, ask, data, now)


_agy_conn = {}  # 안티그래비티 앱 접속값(포트 목록·확인값). 메모리에만 두고 저장·출력하지 않는다.


def _agy_find():
    """PowerShell 1번으로 language_server 의 확인값과 듣는 포트를 함께 찾는다. 못 찾으면 None."""
    code, out = sh(["powershell", "-NoProfile", "-Command",
                    "$p = Get-CimInstance Win32_Process -Filter \"Name='language_server.exe'\" | Select-Object -First 1; "
                    "if ($p) { 'CMD ' + $p.CommandLine; "
                    "Get-NetTCPConnection -OwningProcess $p.ProcessId -State Listen -ErrorAction SilentlyContinue | "
                    "ForEach-Object { 'PORT ' + $_.LocalPort } }"], timeout=20)
    cmd = next((ln[4:] for ln in out.splitlines() if ln.startswith("CMD ")), "")
    tok = re.search(r"--csrf_token[= ](\S+)", cmd)
    ports = [ln[5:].strip() for ln in out.splitlines() if ln.startswith("PORT ") and ln[5:].strip().isdigit()]
    if not tok or not ports:
        return None
    return {"tok": tok.group(1), "ports": ports}


def _agy_ask(conn, method, ctx):
    for port in conn["ports"]:
        try:
            req = urllib.request.Request(
                f"https://127.0.0.1:{port}/exa.language_server_pb.LanguageServerService/{method}",
                data=json.dumps({"metadata": {"ideName": "antigravity", "extensionName": "antigravity"}}).encode(),
                headers={"Content-Type": "application/json", "Connect-Protocol-Version": "1",
                         "X-Codeium-Csrf-Token": conn["tok"]})
            with urllib.request.urlopen(req, timeout=5, context=ctx) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception:
            continue
    return None


def _gemini_bars(q, ask, data, now):
    """GetUserStatus 결과(data)와 묻기 함수(ask)로 한도 막대를 만든다(예전 gemini_quota 뒷부분 그대로)."""
    plan = ((data.get("planStatus") or {}).get("planInfo") or {}).get("planName")
    # 앱 설정 '모델 사용량' 화면과 같은 값(2026-11-03): 묶음마다 5시간·주간이 따로 온다.
    # GetUserStatus 의 모델별 값은 '가장 가까운 초기화' 한 칸뿐이라 주간을 못 보고, Argon 주간을 '5시간'으로 잘못 붙였다.
    fams = {"Gemini Models": "Gemini(Neon·Hydrogen·Flash)", "Claude and GPT models": "Claude·GPT"}  # 카드 제목이 안티그래비티라 짧게(긴 이름은 칸에서 잘려 5시간·주간이 안 보였다)
    wins = {"5h": "5시간", "weekly": "주간"}
    for g in ((ask("RetrieveUserQuotaSummary") or {}).get("response") or {}).get("groups", []):
        name = g.get("displayName") or ""
        spare = "Argon" in name  # 예비 모델(2026-11-03 캡틴 결정 '라-1'): 카드 경고·'한도 풀리면' 계산에서 뺀다
        for b in g.get("buckets", []):
            if "remainingFraction" not in b:
                continue
            try:
                reset = datetime.fromisoformat(b["resetTime"].replace("Z", "+00:00")).timestamp()
            except Exception:
                reset = None
            q["bars"].append({"label": f"{fams.get(name, name)} {wins.get(b.get('window'), b.get('window') or '한도')}",
                              "used": round((1 - float(b["remainingFraction"])) * 100, 1), "resetsAt": reset,
                              "resetIn": max(0, int(reset - now)) if reset else None, "stale": False, "spare": spare})
    if q["bars"]:
        q.update(status="ok", plan=plan, recordedAt=datetime.now(timezone.utc).isoformat(),
                 source="안티그래비티 앱(로컬, 설정의 모델 사용량과 같은 값)", note="앱이 켜져 있을 때 1분마다 새로 읽음")
        return q
    groups = {}  # 요약을 못 읽은 옛 앱일 때만: 모델별 한 칸
    for c in (data.get("cascadeModelConfigData") or {}).get("clientModelConfigs", []):
        qi, label = c.get("quotaInfo") or {}, c.get("label") or ""
        if "remainingFraction" not in qi:
            continue
        fam = re.sub(r"\s*\(.*\)$", "", label) if label.startswith("Gemini") else "Claude·GPT (안티그래비티 안)"
        used = (1 - float(qi["remainingFraction"])) * 100
        try:
            reset = datetime.fromisoformat(qi["resetTime"].replace("Z", "+00:00")).timestamp()
        except Exception:
            reset = None
        g = groups.setdefault(fam, {"used": 0, "reset": reset})
        g["used"] = max(g["used"], used)
    for fam, g in groups.items():
        left = g["reset"] - now if g["reset"] else None
        win = "5시간" if left is not None and left <= 5 * 3600 + 600 else "주간" if left is not None and left <= 7 * 86400 + 3600 else "한도"
        q["bars"].append({"label": f"{fam} {win}", "used": round(g["used"], 1), "resetsAt": g["reset"],
                          "resetIn": max(0, int(left)) if left is not None else None, "stale": False, "spare": "Argon" in fam})
    q["bars"].sort(key=lambda b: (not b["label"].startswith("Gemini"), b["label"]))
    if q["bars"]:
        q.update(status="ok", plan=plan, recordedAt=datetime.now(timezone.utc).isoformat(),
                 source="안티그래비티 앱(로컬)", note="앱이 켜져 있을 때 1분마다 새로 읽음")
    return q


# ---------------------------------------------------------------- 사진 수집기 (D:\구글지도 사진 자동화)
COLLECTOR_DIR = Path(r"D:\구글지도 사진 자동화")
COLLECTOR_URL = "http://127.0.0.1:8765"


def collector_get(path):
    req = urllib.request.Request(COLLECTOR_URL + path)
    with urllib.request.urlopen(req, timeout=3) as r:
        return json.loads(r.read().decode("utf-8"))


def build_collector():
    res = {"installed": (COLLECTOR_DIR / "qrmenu_photos.py").exists(), "running": False, "url": COLLECTOR_URL}
    try:
        st = collector_get("/api/state")
    except Exception:
        return res
    job = st.get("job") or {}
    info = job.get("info") or {}
    res.update(running=True, version=st.get("version"), base=st.get("default_base"),
               job={"status": job.get("status"), "step": job.get("step"), "store": info.get("name"),
                    "photos": len(job.get("photos") or []), "log": (job.get("logs") or [])[-1:]} if job else None)
    # 최근 수집 목록: 사용자가 고른 저장 폴더(보통 드라이브 QR메뉴판) 기준
    saved = (job.get("saved") or {}).get("path")
    base = str(Path(saved).parent) if saved else (st.get("default_base") or "")
    try:
        res["history"] = collector_get("/api/history?base=" + quote(base))[:6]
    except Exception:
        res["history"] = []
    return res


def launch_collector():
    bat = COLLECTOR_DIR / "run_dashboard.bat"
    if not bat.exists():
        return "사진 수집기(run_dashboard.bat)를 찾지 못함"
    if build_collector()["running"]:
        return None
    subprocess.Popen(["cmd.exe", "/c", "start", "", str(bat)], cwd=str(COLLECTOR_DIR), shell=False)
    return None


# ---------------------------------------------------------------- 점검 실행
JOBS = {}
JOB_LOCK = threading.Lock()
SAFE = {
    "check-standard": {"label": "가마솥 표준 점검", "needsShop": True},
    "check-listing": {"label": "가게 찾기용 전체 점검", "needsShop": False},
    "shot": {"label": "휴대폰 화면 캡처", "needsShop": True},
}


def run_job(job):
    tool, shop = job["tool"], job.get("shop")
    if tool == "check-standard":
        args = ["node", "tools/check-standard.mjs", shop]
    elif tool == "check-listing":
        args = ["node", "tools/check-listing.mjs"]
    else:
        OUT.mkdir(exist_ok=True)
        args = ["node", "tools/shot.mjs", shop, "ko", str(OUT)]
    code, out = sh(args, timeout=300)
    images = []
    if tool == "shot":
        f = OUT / f"{shop}-ko.png"
        if f.exists():
            images.append(f"/out/{f.name}?t={int(time.time())}")
    with JOB_LOCK:
        job.update(status="ok" if code == 0 else "fail", code=code, output=out[-8000:],
                   images=images, endedAt=time.time())


def start_job(tool, shop, desk):
    if tool not in SAFE:
        return None, "바로 실행할 수 없는 일"
    if SAFE[tool]["needsShop"]:
        if not shop or not SHOP_RE.match(shop) or not (ROOT / "restaurants" / shop / "index.html").exists():
            return None, "가게를 골라 주세요"
    else:
        shop = None
    with JOB_LOCK:
        if any(j["status"] == "running" and j["tool"] == tool and j.get("shop") == shop for j in JOBS.values()):
            return None, "같은 점검이 이미 실행 중"
        jid = uuid.uuid4().hex[:8]
        job = {"id": jid, "tool": tool, "label": SAFE[tool]["label"], "shop": shop, "desk": desk,
               "status": "running", "startedAt": time.time()}
        JOBS[jid] = job
        # 오래된 기록 정리 (최근 20개만)
        for old in sorted(JOBS.values(), key=lambda j: j["startedAt"])[:-20]:
            JOBS.pop(old["id"], None)
    threading.Thread(target=run_job, args=(job,), daemon=True).start()
    return job, None


# ---------------------------------------------------------------- 지시 → 비서실장(Claude Code) 자동 실행 (2026-10-28)
# 대시보드 지시창에서 보낸 말을 이 PC의 Claude Code(claude -p, 창 없이)로 저장소에서 실행한다.
# - Pro 구독 로그인으로만 돈다: API 키 환경변수는 지워서 넘긴다(추가 비용 0원).
# - 외부 연결(MCP: Vercel·드라이브 등)은 끈다 → 배포는 여기서 할 수 없다. push·merge·reset·삭제 명령도 막는다.
# - 한 번에 하나만. Claude 한도 98% 이상이면 받지 않는다.
# - 결과는 결재함에 올라오고, '확정'·'답하기'는 같은 대화를 이어서(--resume) 실행한다.
ORDERS_DIR = HERE / "orders"  # 지시 기록 (git 제외)
ORDERS, PROCS = {}, {}
ORDER_LOCK = threading.Lock()
ORDER_TIMEOUT = 40 * 60
ORDER_MODEL = "opus"  # 비서실장(claude -p) 모델. 2026-12-05 캡틴 지시로 sonnet → opus(소나무식당 수아 사진 손 삭제 건)
ORDER_EFFORT = "low"  # 같은 날 캡틴 "오퍼스 low로 가자" — 생각 양을 줄여 토큰을 묶는다
CODEX_POSIX = "/" + str(Path(os.environ.get("APPDATA", "")) / "npm" / "codex").replace(":", "").replace("\\", "/")
CODEX_POSIX = CODEX_POSIX[0] + CODEX_POSIX[1].lower() + CODEX_POSIX[2:]  # /c/Users/.../npm/codex


def find_deploy_ready(text):
    """끝 보고에서 '배포준비: <가게id>' 줄을 찾아 실제 있는 가게 id 목록을 준다(없으면 None).
    2026-11-28 자금성 건: 비서실장이 '배준비: zijincheng'(포 빠짐)로 써서 결재함에 배포 카드가 안 생기고 '끝남'만 보였다.
    → 글자가 조금 틀려도(배포준비·배포 준비·배준비·배포대기·배포 가능) 읽고, 맨 끝 3줄이 '…: <가게id>' 꼴이면 그것도 배포 대기로 본다."""
    def shops(s):
        ids = [x for x in re.findall(r"[a-z0-9][a-z0-9-]*", s) if (ROOT / "restaurants" / x / "index.html").exists()]
        return ids or None
    d = re.search(r"^[\s*`>-]*배\s*포?\s*(?:준\s*비|대\s*기|가\s*능)\s*[:：]\s*(.+)$", text, re.M)
    if d and shops(d.group(1)):
        return shops(d.group(1))
    tail = [ln.strip(" *`>-") for ln in text.strip().splitlines() if ln.strip()][-3:]
    for ln in reversed(tail):
        m = re.match(r"^([^:：]{1,12})[:：]\s*([a-z0-9][a-z0-9,\s-]*)$", ln)
        if m and re.search(r"배|준비|deploy", m.group(1), re.I) and shops(m.group(2)):
            return shops(m.group(2))
    return None


ORDER_RULES = """이 지시는 사용자(캡틴)가 대시보드 'Jinwoo 에이전트'에서 보낸 것이다. CLAUDE.md·docs 규칙을 그대로 따른다.
- 사용자에게 되물을 수 없다. 결정이 필요하면 거기서 멈추고, 끝 보고에 번호 보기 2~3개(추천 표시)를 쓴다. 사용자가 결재함에서 답하면 이 대화가 이어진다.
- 이 실행에는 외부 연결(Vercel·드라이브 커넥터)이 없다. 배포·git push·main 머지·결제·외부 발송·삭제는 하지 않는다. 드라이브 사진은 동기화 폴더 G:\\내 드라이브\\QR메뉴판 에서 읽는다.
- 너는 배포하지 않는다. 가게가 점검(check-standard·check-listing·shot·reviewer)을 통과하고 커밋까지 끝나 배포만 남았으면, 결재 줄 대신 맨 끝 줄을 정확히 '배포준비: <가게id>'(여러 곳이면 쉼표, 글자 하나도 빼지 않음)로 쓴다. 이 줄이 틀리면 결재함에 [배포 확정]이 안 생기고 '끝남'으로만 보인다(2026-11-28 자금성 '배준비' 건). 캡틴이 결재함에서 [배포 확정]을 누르면 대시보드가 직접 배포한다.
- 너는 '비서실장'(지휘)이다. 일은 CLAUDE.md 5장 순서대로 담당에게 맡긴다: 사진 고르기·모음 이미지 = finder, 메뉴판 읽기 = 안티그래비티(`agy -p`, 계획 모드) → 안 되면 menu-reader, 가격 재확인 = 운영 감찰관(안티그래비티 안 Claude Sonnet, 아래 명령) → 2번 실패하면 reviewer, 꾸미기 = designer, 번역 = polisher, 마지막 점검 = reviewer. 직접 하지 않는다.
- 담당이 막히지 않게(2026-10-29 토정삼계탕 건): finder 의 모음 이미지는 `python tools/photos.py sheet <사진폴더> .scratch/<가게>/sheet.jpg` 한 줄로(파일 쓰기 명령 `cat >` 금지). 안티그래비티는 먼저 `python tools/photos.py shrink <사진폴더> .scratch/<가게>/menus`로 줄인 뒤 `cd .scratch/<가게>/menus && agy --mode plan --model gemini-4-neon-medium -p "명령(command·터미널) 도구는 절대 쓰지 말고, 파일 보기 도구로만 menu_01.jpg … menu_05.jpg …"`처럼 **한 번에 5장 이하**(기본 메뉴판 읽기 = Gemini 4 Neon, 2026-11-19 시험 합격. Hydrogen은 빠르지만 메뉴를 한 줄로 묶어 버려 쓰지 않는다). 가격·빠진 메뉴 재대조(2026-10-30 사용자 결정 '다-1')는 같은 줄인 사진 폴더에서 `cd .scratch/<가게>/menus && agy --mode plan --model claude-sonnet-5-5-medium -p "명령(command·터미널) 도구는 절대 쓰지 말고, 파일 보기 도구로만 menu_01.jpg … menu_05.jpg 를 열어 아래 표와 대조해줘. 가격이 다른 것·빠진 메뉴만 짧게. 못 열면 '사진 못 봄'. <표>"`(5장 이하씩). "명령 도구는 쓰지 말고 파일 보기 도구로만"을 빼면 막힌다. 코덱스·GPT-OSS는 쓰지 않는다. 제미나이 4 Argon(2026-11-03 캡틴 결정 '가-1'): **정식(계약) 가게**의 메뉴판 읽기는 항상 Argon으로 한다 — `agy --mode plan --model gemini-4-argon-medium -p "명령(command·터미널) 도구는 절대 쓰지 말고, 파일 보기 도구로만 menu_01.jpg … 를 열어 …"`(5장 이하씩). 가게 찾기용은 캡틴이 [Argon 사용]을 체크했을 때(아래 'Argon 사용' 줄이 있을 때)나 지시문에 'Argon'이라고 썼을 때만 쓰고, 그 밖에는 기본 제미나이·Claude 한도가 다 찼을 때만 예비로 쓴다. Argon이 2번 실패하면 기본 agy → menu-reader 순서로 넘긴다. 가격 재대조(운영 감찰관)는 그대로 Claude Sonnet. 화면 꾸미기(index.html 스타일)는 designer 가 하고 비서실장은 직접 고치지 않는다. 담당이 실패하면 2번까지 다시 맡기고, 그래도 안 되면 보고에 이유를 쓴다.
- 비서실장이 이미지를 직접 보는 것은 메뉴판·모음 이미지·최종 화면, 모두 3~4번까지다.
- 마지막 보고 끝에 '담당별 사용' 표(담당 | 한 일)와 이미지 직접 본 횟수를 붙인다. 빠진 담당이 있으면 이유를 쓴다. **토큰 숫자는 쓰지 않는다**(추정·담당 알림 숫자는 다시 읽은 양이 빠져 10분의 1로 틀린다 — 대시보드가 실측 표를 보고 끝에 자동으로 붙인다, 2026-11-29).
- 토큰 줄이기(2026-11-11 캡틴 결정 '가-1', 가게당 600만 → 목표 150만): 토큰은 네 왕복 횟수에서 나온다(왕복마다 대화 전체를 다시 읽음). 새 가게는 docs/new-shop.md 맨 위 도구 3개로 한다 — 준비 `python tools/photos.py prep <가게id> "<드라이브 폴더>"`, 등록 `node tools/register-shop.mjs <가게id>`(정보는 .scratch/<가게id>/register.json, 예시 `--example`), 점검·캡처 `node tools/check-shop.mjs <가게id>`. 등록 파일을 손으로 하나씩 고치거나 앞 가게 커밋(git show)을 열어 따라 하지 않는다. 서로 기다릴 필요 없는 명령·담당 호출은 한 메시지에 같이 보내고, 긴 출력은 `| tail`·`| cut -c1-200`으로 줄인다. docs 는 new-shop.md·standard.md 만 읽는다(다른 가게 파일을 견본으로 열지 않는다). 가게 찾기용은 운영 감찰관 재대조를 메뉴판 읽기에서 `?`·가격 불일치가 나온 사진에만 한다.
- 고친 파일은 지금 브랜치에 커밋한다(push 안 함). **커밋 직전에 `node tools/check-shop.mjs <가게id>`를 다시 돌려**(번역을 고친 뒤 검색용 정보가 안 맞아 배포가 멈춘 건) '그 밖' 변경이 등록 파일뿐인지 본다. seo·analytics 는 항상 가게id 를 붙여 돌린다. 그래도 내 가게 밖(다른 가게 sitemap 날짜 등)이 바뀌었으면 커밋하지 말고 `git restore -- <그 파일들>`로 되돌려 작업 폴더를 깨끗하게 둔다.
- 가게를 만들거나 고쳤으면 끝에 `node tools/shot.mjs <가게id> ko dashboard/out`으로 폰 화면 캡처를 만들고(새 가게는 check-shop.mjs 가 dashboard/out 에 이미 만든다 — 맨 위 로고·간판 사진이 보이는지는 작은 그림 .scratch/<가게id>/top.png 로 직접 확인), 보고에 '캡처: <가게id>-ko.png' 줄을 쓴다. 캡틴은 결재함에서 이 캡처를 본다. 백그라운드 실행·sleep 대기는 쓰지 않는다(창 없는 실행이라 마지막 보고가 덮인다). 담당을 기다릴 때는 ls·상태 확인 명령을 하지 말고 그대로 차례를 끝낸다 — 끝나면 알림이 오고, 확인 명령 한 번마다 대화 전체(10만 토큰 안팎)를 다시 읽는다.
- 자료 위치(2026-11-23 캡틴 지시, 치뱅이&민짬뽕 건): **정식(계약) 가게**를 만들었으면 마지막 보고에 '자료 위치' 표를 꼭 넣는다 — 자료 | PC 경로(D:\\qrmenu\\… 전체 경로) 로, 실제 있는 파일만 `ls`로 확인해 적는다: 테이블 QR 카드 PDF(restaurants/<가게id>/print/table-card-A6.pdf)·카드 그림(table-card.png)·QR(print/qr.svg)·SNS 정사각형(print/sns-square.png)·SNS 스토리(print/sns-story.png)·소개서 데모 사진(sales/img/demo-<가게id>.jpg)·폰 캡처(dashboard/out/<가게id>-ko.png). 없는 자료는 '없음'으로 쓴다.
- 인력 현황(인력공급·선별) 질문은 dashboard/out/hr.json(대시보드 /api/hr 요약, 숫자만)을 읽어 보고한다. 인력 앱(jinwoo-hr)·Supabase에 직접 접속하거나 그 데이터를 고치지 않는다. 파일이 없으면 '인력 앱 연결 필요'라고 쓴다.
- 말하는 방식(2026-11-01): 캡틴이 대시보드 '팀 대화'에서 비서실장·담당이 주고받는 말을 실시간으로 읽는다. 도구 사이에 하는 말, 담당에게 주는 지시, 담당 보고는 모두 한국어로 쉽게 쓴다. 담당에게 맡기기 전에 '누구에게 무엇을 왜' 한 줄을 먼저 말한다. 담당 지시문 끝에는 '중간 말과 보고는 한국어로', agy 지시문에는 '답은 한국어로'를 붙인다.
- 회의(2026-11-01 캡틴 결정 '나-2', 필요할 때만): 담당끼리 의견이 다르거나(감사관 지적 ↔ designer 의도, 메뉴 검사관 표 ↔ 운영 감찰관 대조가 다름, 사진이 어느 메뉴인지 애매 등) 비서실장 혼자 정하기 어려울 때만 연다. 관련 담당에게 Agent 설명(description)을 '회의: <주제>'로 시작해 의견을 3줄 이내로 받고, 한쪽 의견을 다른 쪽에 보여 주고 한 번만 답을 받은 뒤 비서실장이 정한다. 회의는 지시 하나에 2번까지. 문제가 없으면 회의하지 않는다(사용량 아끼기). 회의를 했으면 보고에 '회의: <주제> → <결론>' 한 줄.
- 마지막 답: 결론부터 3줄(쉬운 말). 이 대화에서 이어 할 결정이 있을 때만 맨 끝 줄을 '결재: <무엇을 확정할지 한 줄>'로 쓴다. 결재할 것이 없으면 결재 줄을 쓰지 않는다. 캡틴이 [확정]을 누르면 추천 보기로 진행한 것이다 — 같은 질문을 다시 결재로 올리지 않는다(2026-12-01 결재 되풀이 건)."""
ORDER_RULES = ORDER_RULES.replace("CODEX_PATH", CODEX_POSIX)
# 지시창 [Argon 사용] 체크(2026-11-03 '가-1'): 이 지시의 메뉴판 읽기를 가게 종류와 상관없이 Argon으로
ARGON_RULE = "\n- Argon 사용: 캡틴이 이 지시에 [Argon 사용]을 체크했다. 가게 종류와 상관없이 메뉴판 읽기는 `--model gemini-4-argon-medium`으로 한다(실패 시 위 순서대로 넘김). 보고의 담당별 사용 표에 'Argon'을 쓴다."
# 수아 초안 지시(2026-11-29 캡틴 결정 '가-1'): 대시보드 수아 탭에서 넘긴 지시는 지시문에 '수아 초안'이 들어 있다
# 2026-11-29 가-1(서울곱창 504만 토큰 건): 설정 채우기·문구·등록을 명령 2개(tools/muse-build.mjs)로 묶었다. 비서실장은 판단과 담당 지시만 한다.
MUSE_RULE = ("\n- 수아 초안 모드(가게 찾기용): 아래 순서만 한다. 다른 문서(new-shop.md·standard.md 포함)·다른 가게 파일·register --example 은 열지 않는다 — 필요한 것은 명령 출력에 다 있다. "
             "가게id: 같은 체인의 다른 지점(족발신선생 서호점처럼 이미 만든 가게와 이름이 비슷함)이면 `<체인id><지점 영어>`(하이픈 없이 영문 소문자·숫자만, 예: jokbalseoho — 하이픈 id 는 muse-build 등 도구가 거절한다)로 새로 만든다. 이미 있는 가게 폴더에 덮어쓰지 않는다 — muse-build·photos.py prep 이 그 id 가 다른 드라이브 폴더 짝(tools/drive-map.json)이면 멈춘다(2026-12-03 캡틴 가-1). 커밋할 때 tools/drive-map.json 도 같이 넣는다. "
             "① `node tools/muse-build.mjs <가게id> \"<드라이브 폴더>\" \"<수아 html>\"` — 사진 준비·데이터 뽑기·가게 폴더·초안 점검·설정 초안(tools/muse-config/<가게id>.json)까지 한 번에, 채울 칸(TODO)을 알려 준다. 수아 데이터를 node -e 등으로 따로 들여다보지 않는다. "
             "② muse-build 가 운영 감찰관(agy, 무료)을 뒤에서 이미 켰으니 감찰관 일은 담당으로 맡기지 않는다(general-purpose·표 만들기 금지). 한 메시지에서 같이: finder 맡기기 + `node tools/muse-inspect.mjs <가게id> --wait`(최대 9분, Bash timeout 600000). finder 는 muse-build 출력의 '다음:' 줄이 맡기라고 할 때만(보통 간판 고르기뿐 — 수아 사진이 4장 미만이면 대시보드 사전 점검이 이미 막는다, 2026-12-05 가-2), 지시는 그 줄 그대로 짧게: '모음 이미지 .scratch/<가게id>/sheet.jpg 한 장만 보고(원본 사진은 열지 않음) <'다음:' 줄의 고를 것>을 골라 `python tools/photos.py pick ...` 한 줄로 끝낸다(자르기·저장·설정 연결까지 됨). AI 가 만든 음식 사진은 고르지 않는다. 보고는 pick 출력만.' 수아 가격이 '?'·'가격 문의'·'시가'·'무료'(뷔페 포함)인 메뉴는 도구가 price: null('가격 문의'·'시가'·'포함' 표시, 규칙 tools/muse-price.mjs)로 넣는다 — skip 에 넣어 빼지 않는다(2026-12-01 캡틴 나-1, 2026-12-04 진로 뷔페 가-1). 비서실장은 요리·간판·모음·메뉴판 사진을 다시 열어 보지 않는다(사진은 대화에 남아 매 왕복마다 다시 읽힌다, 2026-11-30 꼴통 18장 건). "
             "③ 감찰관 출력에 '!! 감찰관 사용 불가'가 있으면(한도 소진) 기다리거나 다시 돌리지 말고, 지금 담당을 따로 부르지도 않는다 — 가격 대조는 ⑤의 reviewer 에게 같이 맡긴다(2026-12-04 석정: 가격 reviewer 를 먼저 따로 불러 기다리고 ⑤에서 또 불러, 기다리는 왕복만 4번·약 16만 더 들었다). 보고에 이유(한도 풀리는 시간)를 적는다. 같은 메시지에서 설정 파일의 TODO 를 Edit 한 번으로 채운다(문구 5개 언어·register·가격 차이·빠진 메뉴는 fix·add 에). 칸 형식과 register.cats 에 쓸 수 있는 값은 muse-build 출력에 있다 — 도구 소스를 뒤지지 않는다. "
"④ `node tools/muse-build.mjs <가게id> --apply`(변환·점검·index.html 문구·등록·소개서 QR·check-shop). "
             "⑤ designer 와 reviewer 를 한 메시지에서 같이 맡긴다. 지시문은 --apply 출력 맨 끝 '■ 담당 지시문'의 designer:·reviewer: 줄을 고치지 말고 그대로 붙여 넣는다(감찰관을 못 썼으면 가격 대조·요리 사진 대조·이미지 장수 상한이 이미 들어 있다 — 다른 사진·확인할 것을 덧붙이지 않는다, 2026-12-05 캡틴 가-1 Sakura Sushi: 비서실장이 지시문을 새로 써 reviewer 가 사진 10장을 열었다). 담당은 이 둘뿐이다 — 이 앞이나 뒤에 다른 담당을 따로 부르지 않는다(부를 때마다 끝 알림이 와서 비서실장이 대화 전체를 다시 읽는다). 담당은 앞에서 돌아 둘 다 끝나면 결과가 같이 온다 — 그 사이 '기다립니다'·담당 목록 보기·상태 확인을 하지 않는다(차례마다 약 4만, 2026-12-05 가-3). 두 결과를 모아 fix·add 를 Edit 한 번으로 넣고 --apply 는 한 번만 다시 돌린다(이름이 안 맞으면 도구가 '비슷한 것'을 알려 주니 grep 으로 찾지 않는다). 지적은 설정의 fix(이름 바꾸기도 fix 의 ko)·add(빠진 메뉴)에 넣는다. designer·reviewer 에게는 '고칠 곳만 짧게 돌려 달라'고 시키고, 비서실장은 index.html·menu.js·캡처를 다시 열어 보지 않는다(muse-build 출력의 check-shop 결과로 충분). "
             "⑥ 끝은 `node tools/muse-finish.mjs <가게id>` 한 줄(check-shop → 내 가게·등록 공통 파일만 골라 커밋, 다른 가게 파일이나 섞인 작업이 있으면 멈춤). git status·diff·add·commit 을 손으로 하지 않는다. "
             "도구 오류면 멈춘다: muse-build·muse-to-menu·muse-inspect·muse-photo·check-shop 등 tools/ 의 도구가 오류를 내거나 초안을 처리하지 못하면(새 분류·모르는 칸 등) 도구 소스를 열거나 고치지 않는다. 설정 fix·add 로 1번만 피해 보고, 안 되면 그 자리에서 멈추고 커밋하지 않은 채 맨 끝 줄을 '결재: 도구 오류 — <도구 이름> <오류 한 줄>, 도구를 따로 고친 뒤 이 가게 다시 실행'으로 쓴다(2026-12-01 서울솥뚜껑 도구 고치기 88만 토큰 건). menu.js 와 index.html 문구를 직접 고치지 않는다(다시 돌리면 사라진다). 메뉴판 읽기(agy 메뉴 검사관·menu-reader)는 하지 않는다. 수아 초안의 PHOTO_MAP·메뉴 수·'가격 다른 건수'는 믿지 않는다. "
             "정식(계약) 가게면 muse-build 대신 docs/muse-pipeline.md 3장 순서로 한다. 보고에 '수아 초안 사용'과 lint 오류·경고 수를 한 줄로 쓴다.")
# 수아 초안 모드는 CLAUDE.md 를 읽지 않는다(2026-12-01 캡틴 가-1, 미딩초심 293만 건 — 왕복마다 CLAUDE.md·기획서·스킬 목록
# 약 1.5만 토큰을 다시 읽었다). 그래서 이 실행에 꼭 필요한 CLAUDE.md 규칙만 아래 MUSE_BASE 로 옮겼다.
# CLAUDE.md 2장 금지선·0원·배포준비 줄 규칙이 바뀌면 여기도 같이 고친다. ORDER_RULES 는 수아 모드에서 쓰지 않는다.
MUSE_BASE = """이 지시는 캡틴(사용자)이 대시보드 'Jinwoo 에이전트'에서 보낸 수아 초안(가게 찾기용) 지시다. 이 실행은 CLAUDE.md 를 읽지 않는다 — 필요한 규칙은 아래와 '수아 초안 모드' 줄에 다 있다.
- 너는 '비서실장'(지휘)이다. 캡틴에게 되물을 수 없다. 결정이 필요하면 거기서 멈추고 끝 보고에 번호 보기 2~3개(추천 표시)를 쓴다. 캡틴이 결재함에서 답하면 이 대화가 이어진다.
- 가격이 사진끼리·수아 초안과 사진이 다르면 **이미 정해진 규칙: 높은 쪽**이다(가게 찾기용은 캡틴도 정확한 값을 모른다 — 정확한 값은 정식·계약 가게만 알 수 있고, 물가는 오르지 내려가지 않으니 제일 높은 값이 최신일 가능성이 크다). 결재로 묻지 않는다(캡틴 결정, 2026-12-03 무궁화식당 건 — 같은 질문이 여러 번 올라와 캡틴이 다시 읽느라 토큰을 썼다). 사진 쪽이 높으면 설정 fix 의 price 로 올리고, 수아 초안 쪽이 높으면 그대로 둔다. 구판·신판이 섞여 보여도 같다. 보고에는 '가격: 다른 N건 → 높은 쪽 적용(메뉴 이름 나열)' 한 줄만 쓰고 결재 줄을 만들지 않는다. 가격 때문에 결재를 올려도 되는 것은 숫자를 아예 못 읽은 경우뿐이다(그때도 먼저 '가격 문의'로 넣고 진행).
- 절대 금지(결재를 받아도 안 함): 배포·git push·main 머지, 도메인·Vercel 결제·요금제 변경, 비밀번호 입력·대리 로그인. 외부 발송·삭제도 하지 않는다. 추가 비용 0원 — 돈이 드는 도구는 쓰지 않는다. 사장님 개인 연락처는 다루지 않는다. 비밀값(환경변수)은 출력하지 않는다.
- 사용량 한도 경고가 뜨면 바로 멈추고 어디까지 했는지 보고한다.
- **도구 멈춤 두 종류(2026-12-04 캡틴 나-1)**: '멈춤:'(설정 채우기 — TODO·번역 fix·분류 id)은 설정을 채우고 다시 돌린다. **'도구고장:'이 나오면 0번 — 그 자리에서 끝**: 설정(skip·add·fix·photo)·menu.js·사진을 손대지 않고 마지막 줄을 '결재: 도구 고장 — <한 줄>'로 쓴다(대시보드도 그 줄을 보면 실행을 끝낸다). '2번까지 다시'는 내 명령 오타·경로 실수 같은 재시도만이다. 비서실장이 명령·담당 호출을 20번 넘게 하면 대시보드가 끝낸다(정상 가게는 6~13번).
- 확인하지 않은 것을 '됐다'고 쓰지 않는다. 실행·캡처로 본 것만 완료, 나머지는 '미확인'.
- 화면은 가마솥 구조 그대로 두고 색·장식·문구·메뉴 데이터만 가게에 맞춘다(꾸미기는 designer, 비서실장은 직접 안 꾸밈). 가마솥 모양(왼쪽 띠·물결 무늬 등)은 따르지 않는다. 표준에 없는 요소(맨 아래 사진·별도 문구 상자·캡틴이 정하지 않은 문장)는 넣지 않는다. 글꼴은 하나. 요리 사진은 640×480(4:3) 꽉 차게, 흰 여백 없이. AI 가 만든 음식 사진은 쓰지 않는다.
- 맨 위 그림은 로고가 있으면 로고(img/logo.png), 없을 때만 간판 사진(img/sign.jpg). 수아 HTML 에 맨 위 그림(LOGO·SIGN 칸 또는 이름 없는 첫 <img>)이 있으면 muse-build 가 이미 넣었다 — 드라이브에서 간판을 다시 찾거나 '간판 없음'으로 묻지 않는다. muse-build 가 '로고인지 간판인지 애매함'으로 멈출 때만 캡틴에게 그 둘 중 하나를 묻는다(2026-12-01 찹스 서호점 건).
- 내 가게 폴더와 등록 도구가 바꾼 파일만 커밋한다. 다른 가게·공통 파일(restaurants/_shared, sales/stores/index.html)은 고치지 않는다. 커밋은 `node tools/muse-finish.mjs <가게id>` 로만 한다(점검·파일 고르기·커밋을 한 번에, 다른 세션 작업은 건드리지 않음 — `git restore` 로 남의 변경을 되돌리지 않는다). 커밋만 하고 push 하지 않는다.
- 드라이브 사진은 동기화 폴더 G:\\내 드라이브\\QR메뉴판 에서 읽는다(외부 연결 커넥터는 없다).
- 토큰은 왕복 횟수에서 나온다(왕복마다 대화 전체를 다시 읽음): 서로 기다릴 필요 없는 명령·담당 호출은 한 메시지에 같이 보내고, 긴 출력은 `| tail`·`| cut -c1-200`으로 줄인다. 담당을 기다릴 때 ls·sleep·상태 확인을 하지 않는다(끝나면 알림이 온다). 백그라운드 실행은 쓰지 않는다.
- 말은 전부 한국어로 쉽게 쓴다(캡틴이 '팀 대화'에서 실시간으로 읽음). 담당에게 맡기기 전에 '누구에게 무엇을 왜' 한 줄을 먼저 말한다. 담당은 이 대화를 모르니 가게id·파일 경로·원하는 결과를 구체적으로 적고, 지시문 끝에 '중간 말과 보고는 한국어로'를 붙인다.
- 마지막 보고: 결론부터 3줄(쉬운 말). 끝에 '담당별 사용' 표(담당 | 한 일)와 이미지 직접 본 횟수, '캡처: <가게id>-ko.png' 줄을 붙인다. 토큰 숫자는 쓰지 않는다(대시보드가 실측 표를 붙인다).
- 맨 끝 줄(굵은 글씨 없이 글자 그대로): 점검을 통과하고 커밋까지 끝나 배포만 남았으면 정확히 '배포준비: <가게id>'. 캡틴이 정할 것이 있으면 '결재: <무엇을 정할지 한 줄>'. 둘 다 아니면 쓰지 않는다. 캡틴이 [확정]을 누르면 추천 보기로 진행한 것이다 — 같은 질문을 다시 결재로 올리지 않는다(2026-12-01 결재 되풀이 건)."""


MUSE_ENV = {"CLAUDE_CODE_DISABLE_BACKGROUND_TASKS": "1"}


def muse_settings():
    """수아 모드에서 CLAUDE.md(와 그 안의 @docs/team-plan.md)를 빼는 설정 파일. 담당 정의(.claude/agents)는 그대로 쓴다."""
    p = HERE / "out" / "muse-settings.json"
    root = ROOT.as_posix()
    data = {"claudeMdExcludes": [f"{root}/CLAUDE.md", f"{root}/**/CLAUDE.md"],
            # 담당을 앞에서 돌린다(2026-12-05 캡틴 가-3, Sakura Sushi): 뒤에서 돌면 비서실장이 '기다립니다'로 끝냈다가
            # 담당마다 끝 알림에 다시 깨어나 대화 전체(약 4만)를 또 읽었다. 시험: 다시 깨어남 3번 → 1번.
            "env": MUSE_ENV}
    p.parent.mkdir(exist_ok=True)
    p.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    return p


ORDER_ALLOW = ["Read", "Edit", "Write", "Glob", "Grep", "Agent", "TodoWrite",
               "Bash(node:*)", "Bash(python:*)", "Bash(python3:*)", "Bash(sh tools/*)", "Bash(bash _shared/*)",
               "Bash(git status:*)", "Bash(git diff:*)", "Bash(git log:*)", "Bash(git show:*)", "Bash(git add:*)", "Bash(git commit:*)", "Bash(git restore:*)",
               "Bash(ls:*)", "Bash(cp:*)", "Bash(mkdir:*)", "Bash(cat:*)", "Bash(head:*)", "Bash(grep:*)", "Bash(find:*)", "Bash(wc:*)",
               "Bash(ffmpeg:*)", "Bash(magick:*)", "Bash(agy:*)", "Bash(codex exec:*)", "Bash(codex.cmd exec:*)", f"Bash({CODEX_POSIX} exec:*)", "Bash(cd:*)", "Bash(rm sales/img/qr-*.json)", "Bash(rm -f sales/img/qr-*.json)"]
# sleep 금지(2026-11-29): 담당을 기다리며 sleep·확인을 되풀이하면 그때마다 대화 전체를 다시 읽는다. 담당이 끝나면 알림이 온다.
ORDER_DENY = ["Bash(sleep:*)", "Bash(git commit --no-verify:*)", "Bash(git commit -n:*)","Bash(git push:*)","Bash(git merge:*)", "Bash(git reset:*)", "Bash(git checkout:*)", "Bash(git switch:*)",
              "Bash(git rebase:*)", "Bash(git clean:*)", "Bash(rm -rf:*)", "Bash(rm -r:*)", "Bash(git branch -D:*)", "Bash(curl:*)", "Bash(npx vercel:*)", "Bash(vercel:*)",
              "WebFetch", "WebSearch"]
# 막힌 명령은 캡틴에게 허락을 묻는다(2026-12-03 캡틴 가-1, 진미식당 QR 확인 56만 토큰 건: curl·node 인터넷 명령이 4번 막혀
# 다른 방법으로 계속 다시 시도하느라 왕복만 늘고 사이트는 못 봤다). 막히면 대시보드가 결재를 띄우고, 캡틴이 [확정]하면
# 다음 이어 하기 한 번만 아래 '허락할 수 있는' 것을 푼다. 그 밖(push·merge·reset·rm -r·vercel·sleep 등)은 확정해도 안 푼다.
UNBLOCKABLE = {"Bash(curl:*)": "curl(인터넷 확인)", "WebFetch": "WebFetch(웹 페이지 읽기)", "WebSearch": "WebSearch(웹 검색)"}
SITE_RULE = ("\n- 가게 사이트가 열리는지는 `node tools/site-check.mjs <가게id> [파일 ...]`로만 본다(https://<가게id>.qrmenuasia.com 고정, 읽기만). "
             "curl·node -e fetch 등 다른 인터넷 명령은 쓰지 않는다. "
             "명령이 막히면(⛔ 거절) 같은 일을 다른 명령·다른 방법으로 다시 시도하지 않는다 — 막힌 일만 빼고 할 수 있는 것을 마친 뒤, "
             "맨 끝 줄을 '결재: 막힌 명령 허락 — <무엇을 왜 하려 했는지 한 줄>'로 써서 캡틴에게 허락을 묻는다(2026-12-03 캡틴 가-1).")



def blocked_kind(ev):
    """막힌 명령 한 건 → (확정으로 풀 수 있는 규칙 또는 None, 캡틴이 읽을 짧은 설명)."""
    tool = str(ev.get("tool_name") or "도구")
    msg = ev.get("message") if isinstance(ev.get("message"), str) else ""
    if tool in ("WebFetch", "WebSearch"):
        return tool, UNBLOCKABLE[tool]
    cmd = re.sub(r"^Permission to use \w+ with command |has been denied\.?$", "", msg).strip()
    if tool == "Bash" and re.search(r"(^|[\s;&|(])curl\s", cmd):
        return "Bash(curl:*)", cmd[:80]
    if "classifier" in msg:  # 자동 안전 판단은 명령 글을 안 준다
        return None, f"{tool} 명령(안전 판단에 걸림)"
    return None, f"{tool} {cmd[:80]} (금지 목록)"


def blocked_approval(blocked):
    kinds = sorted({k for k, _ in blocked if k})
    if kinds:
        return "막힌 명령 허락 — " + ", ".join(UNBLOCKABLE[k] for k in kinds) + "을(를) 이번 이어 하기 한 번만 허락할까요?"
    return "막힌 명령 확인 — 금지된 명령이라 [확정]해도 풀리지 않아요. 보고를 읽고 [답하기]로 다른 방법을 정해 주세요."


def claude_exe():
    """데스크톱 앱이 받아 둔 Claude Code 실행 파일(가장 새 버전). 앱이 업데이트되면 폴더가 바뀐다."""
    found = which("claude")
    if found:
        return found
    base = Path(os.environ.get("LOCALAPPDATA", "")) / "Claude-Data"
    exes = list(base.glob("*/claude-code/*/*/claude.exe")) if base.is_dir() else []
    ver = lambda f: tuple(int(x) for x in re.findall(r"\d+", f.parent.parent.name)[:3])
    return str(max(exes, key=ver)) if exes else None


def save_order(o):
    ORDERS_DIR.mkdir(exist_ok=True)
    keep = {k: v for k, v in o.items() if not k.startswith("_")}
    write_atomic(ORDERS_DIR / f"{o['id']}.json", json.dumps(keep, ensure_ascii=False, indent=1))


def load_orders(only_new=False):
    """only_new: 켜져 있는 동안 20초마다 — 이 서버가 모르는 지시 파일만 더 읽는다(이미 아는 것은 덮어쓰지 않음).
    2026-11-23 분짜닥킴 건: 서버가 두 개 켜져 있었고, 먼저 켠 쪽이 만든 지시를 나중 서버가 몰라 결재함이 0으로 보였다."""
    if not ORDERS_DIR.is_dir():
        return
    for f in ORDERS_DIR.glob("*.json"):
        if only_new and f.stem in ORDERS:
            continue
        try:
            o = json.loads(f.read_text(encoding="utf-8"))
        except Exception:
            continue
        if not isinstance(o, dict) or not o.get("id"):
            continue
        if o.get("queue") and o.get("status") == "scheduled":  # 줄 세우기는 2026-11-23 없앴다(캡틴 '가-1') — 남은 줄은 시작하지 않는다
            o["status"] = "stopped"
            o.setdefault("turns", []).append({"by": "system", "text": "줄 세우기 기능을 없애서 시작하지 않았어요. 필요하면 지시창에 직접 보내 주세요.", "at": time.time()})
            save_order(o)
        if o.get("status") == "running":  # 대시보드를 껐다 켜면 실행 중이던 것은 끊긴다
            o["status"] = "stopped"
            o.setdefault("turns", []).append({"by": "system", "text": "대시보드를 다시 켜서 실행이 끊겼습니다. '답하기'로 이어서 시킬 수 있어요.", "at": time.time()})
        if o.get("deployState") == "running":  # 배포 중에 껐다 켜면 배포도 끊긴다 → '배포 중'으로 영원히 남지 않게(2026-11-29 서울곱창 건)
            o["deployState"] = "fail"
            o["deployErr"] = "배포 중에 대시보드를 다시 켜서 배포가 끊겼어요. [배포 확정]을 다시 눌러 주세요(이미 된 단계는 다시 확인만 해요)."
            o.setdefault("turns", []).append({"by": "system", "text": "배포 멈춤: " + o["deployErr"], "at": time.time()})
            save_order(o)
        if o.get("tokensVersion") == 3:  # 새 방식 숫자는 실행 기록에서 다시 계산한다(이어 돈 지시를 두 번 세던 값 바로잡기, 2026-11-10)
            try:
                o["tokens"] = read_usage(ORDERS_DIR / f"{o['id']}.jsonl")["total"] or o.get("tokens")
            except Exception:
                pass
        ORDERS[o["id"]] = o
    # 켤 때 한 번: 이미 배포된 가게의 옛 결재 카드를 닫는다(2026-11-11)
    for o in sorted(ORDERS.values(), key=lambda x: x.get("createdAt") or 0):
        if o.get("deployState") == "done" and o.get("deploy"):
            settle_deployed(o, o["deploy"])


def settle_deployed(src, shops):
    """배포가 끝난 가게의 **다른** 결재 카드(배포 대기·결재 대기)를 닫는다. ORDER_LOCK 은 부르는 쪽이 잡지 않는다.
    '결재함 전부 배포해'처럼 다른 지시에서 배포하면 가게별 카드가 그대로 남아 또 누르게 되던 문제(2026-11-11 황금성·안동집·사거리·성저 건).
    그 가게 카드인지는 배포 목록·캡처 이름(<가게>-ko.png)·보고 글 속 가게 id 로 본다. 배포보다 뒤에 만든 지시는 건드리지 않는다."""
    done_at = max([t.get("at") or 0 for t in src.get("turns") or []] + [src.get("createdAt") or 0])
    for o in list(ORDERS.values()):
        if o is src or o.get("status") != "done" or (o.get("createdAt") or 0) > done_at:
            continue
        pend_deploy = bool(o.get("deploy")) and o.get("deployState") != "done"
        if not (pend_deploy or o.get("approval")):
            continue
        mine = set(o.get("deploy") or [])
        mine |= {m.group(1) for f in (o.get("images") or []) for m in [re.match(r"([a-z0-9]+)-(?:ko|vi|live)\.png$", f)] if m}
        text = " ".join(t.get("text") or "" for t in (o.get("turns") or [])[-3:] if t.get("by") != "me")
        mine |= {x for x in shops if re.search(r"(?<![a-z0-9])" + re.escape(x) + r"(?![a-z0-9])", text)}
        if not mine or not mine <= set(shops):
            continue
        with ORDER_LOCK:
            if pend_deploy:
                o["deployState"] = "done"
            o["approval"] = None
            o.setdefault("turns", []).append({"by": "system", "at": time.time(), "text":
                f"다른 지시('{(src.get('title') or '')[:30]}')에서 {', '.join(sorted(mine))} 배포가 끝나 이 결재를 닫았어요. 남은 질문은 필요하면 '답하기'로 이어 가세요."})
            save_order(o)


def settle_outside_deploys():
    """대시보드 밖(Claude 앱 등)에서 배포를 끝낸 카드를 닫는다(2026-11-21 박닌 스마일 회관 건).
    [배포 확정]이 멈춘 뒤 비서실장이 따로 배포하면 대시보드는 몰라서 '배포 멈춤'이 계속 남았다.
    Vercel 의 마지막 production 배포가 READY 이고, 그 커밋의 가게 폴더가 지금 저장소(HEAD)와 같으면 배포된 것으로 본다.
    토큰이 없거나 조회가 실패하면 아무것도 바꾸지 않는다. 2주 지난 카드는 보지 않는다."""
    with ORDER_LOCK:
        todo = [o for o in ORDERS.values() if o.get("status") == "done" and o.get("deploy")
                and o.get("deployState") in (None, "fail") and time.time() - (o.get("createdAt") or 0) < 14 * 86400]
    for o in todo:
        try:
            ok = []
            for shop in o["deploy"]:
                code, lst = vapi("GET", f"/v6/deployments?projectId={shop}-menu&target=production&limit=1", tries=1)
                last = (lst.get("deployments") or [{}])[0] if code == 200 else {}
                sha = (last.get("meta") or {}).get("githubCommitSha")
                if (last.get("readyState") or last.get("state")) != "READY" or not sha:
                    break
                if sh(["git", "diff", "--quiet", sha, "HEAD", "--", f"restaurants/{shop}"])[0] != 0:
                    break  # 저장소에 아직 배포 안 된 수정이 있음(또는 그 커밋이 이 PC에 없음) → 그대로 둠
                ok.append(f"{shop}({sha[:7]})")
            else:
                with ORDER_LOCK:
                    o["deployState"] = "done"
                    o["deployErr"] = None
                    o["turns"].append({"by": "system", "at": time.time(), "text":
                        "대시보드 밖(Claude 앱 등)에서 배포가 끝난 것을 Vercel 에서 확인해 이 카드를 닫았어요: " + ", ".join(ok)
                        + "\n실서버 내용 = 지금 저장소 내용."})
                    save_order(o)
                settle_deployed(o, o["deploy"])
        except Exception as e:  # 토큰 없음·인터넷 끊김 등 — 카드는 그대로 두고 다음에 다시 본다
            print("settle_outside_deploys:", o.get("id"), e)


def step_text(block):
    """도구 사용 한 번을 한 줄로 (진행 상황 표시용)."""
    name, inp = block.get("name", ""), (block.get("input") if isinstance(block.get("input"), dict) else {})
    what = inp.get("description") or inp.get("file_path") or inp.get("pattern") or inp.get("command") or inp.get("prompt") or ""
    what = str(what).replace(str(ROOT), "").replace("\\", "/").strip()
    return f"{name} · {what[:90]}" if what else name


# 일하는 담당 알아보기: Agent 도구의 subagent_type, 또는 비서실장이 돌린 agy·codex 명령 → 사무실 자리 id
DESK_OF = {"finder": "finder", "menu-reader": "menu-reader", "reviewer": "reviewer", "polisher": "polisher", "designer": "designer"}


def desk_of(block):
    name, inp = block.get("name"), (block.get("input") if isinstance(block.get("input"), dict) else {})
    if name in ("Agent", "Task"):
        return DESK_OF.get(inp.get("subagent_type") or "", None)
    if name == "Bash":
        cmd = str(inp.get("command") or "")
        if re.search(r"(^|[\s;&|/])agy(\.exe)?\s", cmd):
            # 안티그래비티 안 Claude 모델 = 운영 감찰관(가격 재대조, 2026-10-30), 나머지 = 메뉴 검사관(메뉴판 읽기)
            return "codex" if re.search(r"--model[ =]claude-", cmd) else "agy"
        if re.search(r"(^|[\s;&|/])codex(\.cmd)?\s+exec", cmd):
            return "codex"
    return None


# ---------------------------------------------------------------- 팀 대화 (2026-11-01, 캡틴 결정 '나-2'·'다-1')
# 실행 기록(stream-json)에서 '누가 누구에게 무엇을' 말했는지만 뽑는다: 비서실장 → 담당 지시(Agent prompt·agy -p),
# 담당이 일하며 한 말, 담당 보고(tool_result), 비서실장 말. 추가 토큰 없이 이미 받는 기록만 쓴다.
# 화면 '팀 대화' 탭·결재함 옆 창에 실시간으로 보이고, 지시마다 orders/<id>-대화.md 로 남는다(git 제외).
TALK_MAX = 600
TALK_NAME = {"captain": "캡틴", "claude": "비서실장", "finder": "시각 정보 비서", "agy": "메뉴 검사관", "menu-reader": "자료 해석 비서",
             "codex": "운영 감찰관", "reviewer": "데이터 감사관", "polisher": "수석 번역관", "designer": "designer"}
TALK_KIND = {"ask": "지시", "say": "말", "report": "보고", "meet": "회의"}


def ev_blocks(ev):
    """실행 기록 한 줄의 message.content 블록(dict)만. message 가 글자로 오는 줄(permission_denied 등)도 있어서
    .get 을 바로 부르면 실행 전체가 죽었다(2026-11-04 태백산 'str' object has no attribute 'get' 건)."""
    msg = ev.get("message") if isinstance(ev, dict) else None
    content = msg.get("content") if isinstance(msg, dict) else None
    return [b for b in content if isinstance(b, dict)] if isinstance(content, list) else []


# 수아 지시 멈춤 감시(2026-12-04 캡틴 나-1, 진로 비비큐 70만 건): 도구가 '도구고장:'으로 멈추면 비서실장이 설정으로
# 돌아가지 않게 그 자리에서 끝내고 결재함에 올린다.
# 사용량 멈춤은 '일한 차례 수'로 센다(2026-12-04 캡틴 가-1, 석정 건): 토큰(다시 읽은 양 포함)으로 60만을 세면
# 차례마다 대화 전체(2.5만~4.7만)를 다시 읽어서 헛돌지 않은 정상 가게도 17번째 차례(마지막 보고 글)에서 멈췄다.
# 헛돌면 가장 먼저 늘어나는 것은 명령·담당 호출 차례 수다. 명령이 없는 차례(기다림·마지막 보고)는 세지도, 멈추지도 않는다.
# 토큰은 HALT_TOKENS(아주 큰 안전선)만 따로 본다. 보고의 사용량은 지금처럼 다시 읽은 양까지 합친다(CLAUDE.md 2장).
HALT_TURNS = 20
HALT_TOKENS = 1_500_000


# 이어 하기(결재 답하기)까지 한 지시 전체로 센다(2026-12-04 캡틴 가-1, koala84 38만+24만=62만인데 구간마다 0부터 세서 못 잡은 건).
# o["mainTok"]/o["mainTurns"]=이 지시 비서실장 누적, o["mainBase"]/o["turnBase"]=캡틴이 상한 멈춤 뒤 '계속해'로 이어 간 시점의 누적.
class HaltWatch:
    def __init__(self, muse, o=None):
        self.muse, self.main, self.tools, self.why, self.kind = muse, {}, set(), None, None
        self.o = o if isinstance(o, dict) else {}
        self.start, self.base = int(self.o.get("mainTok") or 0), int(self.o.get("mainBase") or 0)
        self.tstart, self.tbase = int(self.o.get("mainTurns") or 0), int(self.o.get("turnBase") or 0)

    def feed(self, ev):
        if self.why or not isinstance(ev, dict):
            return self.why
        if ev.get("type") == "user":
            for b in ev_blocks(ev):
                if b.get("type") == "tool_result":
                    # 줄 맨 앞의 '도구고장:'만(도구 소스·문서를 읽은 결과에 든 글자로 멈추지 않게)
                    m = re.search(r"(?m)^\s*도구고장:\s*(.+)$", text_of(b.get("content")))
                    if m:
                        self.why, self.kind = "도구 고장 — " + m.group(1).strip()[:300], "tool"
        elif ev.get("type") == "assistant" and self.muse and not ev.get("parent_tool_use_id"):
            msg = ev.get("message") if isinstance(ev.get("message"), dict) else {}
            u = msg.get("usage") if isinstance(msg.get("usage"), dict) else {}
            mid = msg.get("id")
            self.main[mid] = sum(int(u.get(k) or 0) for k in ("input_tokens", "output_tokens", "cache_read_input_tokens", "cache_creation_input_tokens"))
            total = self.start + sum(self.main.values())
            self.o["mainTok"] = total
            if not any(b.get("type") == "tool_use" for b in ev_blocks(ev)):
                return self.why  # 말만 한 차례(기다림·마지막 보고)는 세지 않고 멈추지도 않는다
            self.tools.add(mid)
            turns = self.tstart + len(self.tools)
            self.o["mainTurns"] = turns
            n, t = total - self.base, turns - self.tbase
            if t > HALT_TURNS or n > HALT_TOKENS:
                self.kind = "usage"
                self.why = (f"사용량 상한 — 비서실장이 명령·담당 호출을 {t}번(상한 {HALT_TURNS}번, 정상 가게는 6~13번), "
                            f"{n // 10000}만 토큰(다시 읽은 양 포함, 안전선 {HALT_TOKENS // 10000}만). "
                            "같은 일을 돌고 있을 수 있어 멈춤. 계속하려면 '계속해'라고 답하세요")
        return self.why


def text_of(content):
    if isinstance(content, str):
        return content
    return "\n".join(str(b.get("text") or "") for b in content or [] if isinstance(b, dict) and b.get("type") == "text")


def talk_clean(text):
    # 담당 보고 끝에 붙는 실행 정보(agentId·<usage>)는 대화가 아니라서 뺀다
    return re.sub(r"<usage>.*?</usage>|^agentId:.*$", "", str(text or ""), flags=re.S | re.M).strip()[:3000]


def agy_prompt(cmd):
    m = re.search(r'\s-p\s+"(.*)"', cmd, re.S) or re.search(r"\s-p\s+'(.*)'", cmd, re.S)
    return m.group(1) if m else cmd


class Talk:
    """실행 기록 한 줄(ev)씩 받아 o['talk']에 대화를 쌓는다. at 을 주면(옛 기록 되살리기) 그 시각을 쓴다."""

    def __init__(self, o, at=None):
        self.o, self.at, self.by, self.meet, self.agents = o, at, {}, set(), set()  # by: 도구 호출 id → 그 일을 받은 담당
        o.setdefault("talk", [])

    def add(self, who, to, kind, text):
        text = talk_clean(text)
        if not text:
            return
        t = self.o["talk"]
        t.append({"i": t[-1]["i"] + 1 if t else 0, "who": who, "to": to, "kind": kind, "text": text, "at": self.at or time.time()})
        del t[:-TALK_MAX]

    def report(self, tid, text):
        """담당 일이 끝남: 마지막 말과 같으면 그 말을 '보고'로 바꾸고, 다르면(또는 처음이면) 보고를 새로 남긴다."""
        who, kind = self.by.pop(tid), "meet" if tid in self.meet else "report"
        last = next((t for t in reversed(self.o["talk"][-30:]) if t["who"] == who), None)
        if last and last["kind"] == "say" and (text is None or last["text"] == talk_clean(text)):
            last.update(kind=kind, to="claude")
        else:
            self.add(who, "claude", kind, text or "일을 마쳤습니다(보고 글은 실행 기록에 남지 않음).")

    def feed(self, ev):
        if not isinstance(ev, dict):
            return
        ptid = ev.get("parent_tool_use_id")
        blocks = ev_blocks(ev)
        if ev.get("type") == "system" and ev.get("subtype") == "permission_denied":
            # 금지 목록·자동 판단에 걸려 거절된 명령: 실패가 아니라 '막힘'으로 한 줄 남긴다(비서실장은 다른 방법으로 계속한다)
            who = self.by.get(ev.get("tool_use_id")) or "claude"
            msg = ev.get("message") if isinstance(ev.get("message"), str) else ""
            self.add(who, None, "say", f"⛔ 막힘: {ev.get('tool_name') or '도구'} 명령이 거절됐습니다. {msg[:200]}")
        elif ev.get("type") == "assistant":
            speaker = self.by.get(ptid) if ptid else "claude"
            for b in blocks:
                if b.get("type") == "text" and speaker:
                    self.add(speaker, None, "say", b.get("text"))
                elif b.get("type") == "tool_use" and not ptid:
                    name, inp = b.get("name"), (b.get("input") if isinstance(b.get("input"), dict) else {})
                    if name in ("Agent", "Task"):
                        d = DESK_OF.get(inp.get("subagent_type") or "") or inp.get("subagent_type") or "agent"
                        meet = str(inp.get("description") or "").startswith("회의")
                        self.by[b.get("id")] = d
                        self.agents.add(b.get("id"))
                        if meet:
                            self.meet.add(b.get("id"))
                        self.add("claude", d, "meet" if meet else "ask", inp.get("prompt"))
                    elif name == "Bash" and desk_of(b) in ("agy", "codex"):
                        d = desk_of(b)
                        self.by[b.get("id")] = d
                        self.add("claude", d, "ask", agy_prompt(str(inp.get("command") or "")))
        elif ev.get("type") == "user" and not ptid:
            for b in blocks:
                tid = b.get("tool_use_id")
                if b.get("type") == "tool_result" and tid in self.by:
                    text = text_of(b.get("content"))
                    if text.startswith("Async agent launched"):
                        continue  # 백그라운드 담당: 일하며 하는 말이 계속 오고, 끝나면 task_notification 이 온다
                    self.report(tid, text)
        elif ev.get("type") == "system" and ev.get("subtype") == "task_notification" and ev.get("tool_use_id") in self.by:
            # 백그라운드 담당 끝: 보고 글은 handback_report.text 에 온다. 백그라운드 명령(agy)은 뒤에 오는 tool_result 를 기다린다
            hb, tid = ev.get("handback_report"), ev["tool_use_id"]
            text = hb.get("text") if isinstance(hb, dict) else None
            if text or tid in self.agents:
                self.report(tid, text)
        elif ev.get("type") == "result" and ev.get("result"):
            r = talk_clean(ev["result"])
            for t in reversed(self.o["talk"][-5:]):
                if t["who"] == "claude" and t["kind"] == "say" and t["text"] == r:
                    t.update(kind="report", to="captain")  # 비서실장의 마지막 말 = 캡틴에게 하는 보고
                    break
            else:
                self.add("claude", "captain", "report", r)


def talk_backfill(o):
    """대화 기록 기능 전(2026-11-01 전) 지시: orders/<id>.jsonl 을 다시 읽어 대화를 만든다. 시각은 캡틴이 보낸 시각(대략)."""
    log = ORDERS_DIR / f"{o['id']}.jsonl"
    o["talk"] = []
    if not log.is_file():
        return
    mine = [t for t in o.get("turns") or [] if t.get("by") == "me"]
    tk, k = Talk(o, at=o.get("createdAt")), -1
    with open(log, encoding="utf-8", errors="replace") as f:
        for line in f:
            try:
                ev = json.loads(line)
            except Exception:
                continue
            if not isinstance(ev, dict):
                continue
            if ev.get("type") == "system" and ev.get("subtype") == "init":
                k += 1  # 실행 한 번(처음 지시·답하기·확정)마다 init 이 하나
                if k < len(mine):
                    tk.at = mine[k]["at"]
                    tk.add("captain", "claude", "ask", mine[k]["text"])
            try:
                tk.feed(ev)
            except Exception:
                pass  # 한 줄이 이상해도 나머지 대화는 되살린다(2026-11-04)
    o["talkFrom"] = "log"


def write_talk_md(o):
    """다-1: 지시마다 읽기 쉬운 대화 기록 파일 (dashboard/orders/<id>-대화.md, git 제외)."""
    st = lambda t: datetime.fromtimestamp(t).strftime("%m-%d %H:%M:%S")
    lines = [f"# {o['title']} — 팀 대화 기록", "",
             f"- 지시 {o['id']} · {datetime.fromtimestamp(o['createdAt']).strftime('%Y-%m-%d %H:%M')} · {'폰' if o.get('via') == 'phone' else 'PC'}에서 지시"
             + (" · 시각은 대략(옛 기록에서 되살림)" if o.get("talkFrom") == "log" else ""), ""]
    for t in o.get("talk") or []:
        to = f" → {TALK_NAME.get(t['to'], t['to'])}" if t.get("to") else ""
        lines += [f"## {st(t['at'])} {TALK_NAME.get(t['who'], t['who'])}{to} ({TALK_KIND.get(t['kind'], t['kind'])})", "", t["text"], ""]
    try:
        ORDERS_DIR.mkdir(exist_ok=True)
        write_atomic(ORDERS_DIR / f"{o['id']}-대화.md", "\n".join(lines))
    except Exception as e:
        print("대화 기록 저장 실패:", e)


def talk_view(oid, frm):
    with ORDER_LOCK:
        o = ORDERS.get(oid)
        if not o:
            return {"items": []}
        if "talk" not in o and o.get("status") not in ("running", "stopping", "scheduled"):
            talk_backfill(o)
            save_order(o)
            write_talk_md(o)
        return {"items": [dict(t) for t in o.get("talk") or [] if t["i"] >= frm], "approx": o.get("talkFrom") == "log",
                "file": f"dashboard/orders/{o['id']}-대화.md" if o.get("talk") else None}


def show_event(o, ev, owners, talk):
    """실행 기록 한 줄 → 진행 단계(o['steps'])·일하는 담당·팀 대화. ORDER_LOCK 안에서 부른다."""
    if ev.get("session_id"):
        o["sessionId"] = ev["session_id"]
    parent = owners.get(ev.get("parent_tool_use_id"))
    if ev.get("type") == "assistant":
        for b in ev_blocks(ev):
            if b.get("type") == "tool_use":
                who = desk_of(b) if not parent else None
                if who:
                    owners[b.get("id")] = who
                o["steps"] = (o.get("steps") or [])[-29:] + [{"text": step_text(b), "who": who or parent or "claude", "at": time.time()}]
            elif b.get("type") == "text" and str(b.get("text") or "").strip():
                o["last"] = str(b["text"]).strip()[-400:]
    elif ev.get("type") == "user" and not parent:
        for b in ev_blocks(ev):
            if b.get("type") == "tool_result":
                owners.pop(b.get("tool_use_id"), None)
    talk.feed(ev)
    o["active"] = sorted(set(owners.values()))
    # 이 지시에서 일한 자리(끝나면 녹색 '작업 완료'로 남는다, 2026-10-30)
    o["worked"] = sorted(set(o.get("worked") or ["claude"]) | set(owners.values()))


END_GRACE = 60  # 정상 끝 보고 뒤 이만큼(초) 지나도 claude -p 가 안 꺼지면 대시보드가 끈다


class EndWatch:
    """claude -p 가 정상 끝 보고(result success)를 내고도 스스로 안 꺼지는 경우를 알아챈다.
    2026-11-07 도야짬뽕: 14:28 끝 보고·커밋 뒤에도 안 꺼져 40분 제한(14:40)까지 '실행 중'이었다(캡틴 결정 가-1).
    끝 보고가 없거나, 백그라운드 담당(background_tasks_changed)·백그라운드 명령(task_started → task_notification)이
    남아 있으면 지금처럼 기다린다. 40분 제한(ORDER_TIMEOUT)은 그대로."""

    def __init__(self, grace=END_GRACE):
        self.grace, self.done_at, self.last = grace, None, time.time()
        self.agents, self.started = set(), set()  # 남은 백그라운드 담당 task_id, 끝 알림을 아직 못 받은 tool_use_id

    def feed(self, ev, now=None):
        now = now or time.time()
        self.last = now
        t, st = ev.get("type"), ev.get("subtype")
        if t == "result":
            self.done_at = now if (st == "success" and not ev.get("is_error")) else None
        elif t in ("assistant", "user"):
            self.done_at = None  # 다시 일하기 시작함(백그라운드 담당 보고를 받고 이어 가는 경우 등)
        elif t == "system" and st == "background_tasks_changed":
            self.agents = {x.get("task_id") for x in (ev.get("tasks") or []) if isinstance(x, dict)}
        elif t == "system" and st == "task_started" and ev.get("tool_use_id"):
            self.started.add(ev["tool_use_id"])
        elif t == "system" and st == "task_notification":
            self.started.discard(ev.get("tool_use_id"))

    def stuck(self, now=None):
        now = now or time.time()
        return bool(self.done_at and not self.agents and not self.started and now - max(self.done_at, self.last) >= self.grace)


def end_watch_loop(o, p, watch, every=5):
    """실행 중 몇 초마다 확인 → 끝 보고 뒤 안 꺼진 채 grace 가 지나면 프로그램을 끈다(출력이 닫혀 run_order 가 '끝남'으로 마무리)."""
    while p.poll() is None:
        time.sleep(every)
        with ORDER_LOCK:
            hit = p.poll() is None and watch.stuck() and o.get("status") == "running"
            if hit:
                o["autoEnded"] = time.time()
        if hit:
            print(f"지시 {o['id']}: 끝 보고 뒤 {watch.grace}초 지나도 claude -p 가 안 꺼져 대시보드가 끕니다")
            try:
                p.kill()
            except Exception:
                pass
            return


def done_report(result, report="", last=""):
    """끝난 지시의 비서실장 보고 글. 담당을 백그라운드로 부르면 실행 끝에 init + 빈 result 가 한 번 더 와서
    빈 글이 보고가 되고 '결재:'·'배포 준비:'·'캡처:' 줄을 못 읽었다(2026-11-21 시험 지시 1121-182441·182316).
    마지막 result 가 비면 → 앞의 비어 있지 않은 result(report) → 마지막 말(o['last'], 400자까지) 순으로 쓴다."""
    return (str((result or {}).get("result") or "").strip() or str(report or "").strip()
            or str(last or "").strip())


def order_args(o, prompt, exe):
    """지시 실행 명령(claude -p). dashboard/selftest.py 가 커밋 직전에 이 함수를 시험한다(2026-12-01 가-1)."""
    # 비서실장 = opus·effort low(2026-12-05 캡틴 지시). 11-10~12-05 는 sonnet 이었다(11-09 opus 기본값 때 가게 한 곳 440~640만 건) —
    # sonnet 이 규칙을 어기고 손으로 우회하는 일이 되풀이돼(Olive & Basil·Maii Bistro·진로·소나무식당) 똑똑한 쪽으로 바꿈. 60만 상한·도구고장 멈춤은 그대로.
    # 담당은 각자 정의(.claude/agents)의 모델을 그대로 쓴다(정식 가게 마지막 검토의 opus 포함).
    # 수아 초안 지시는 결재함에서 이어 해도(프롬프트에 '수아 초안'이 없어도) 같은 방식으로 돈다.
    muse = bool(o.get("muse")) or "수아 초안" in prompt
    o["muse"] = muse
    rules = ((MUSE_BASE + MUSE_RULE) if muse else (ORDER_RULES + (ARGON_RULE if o.get("argon") else ""))) + SITE_RULE
    # 캡틴이 '막힌 명령 허락' 결재를 [확정]한 이어 하기 한 번만 푼다(UNBLOCKABLE 안의 것만)
    unblock = [k for k in (o.get("unblock") or []) if k in UNBLOCKABLE]
    if unblock:
        rules += "\n- 캡틴이 이번 이어 하기에서 " + ", ".join(UNBLOCKABLE[k] for k in unblock) + " 사용을 허락했다. 막혔던 일만 그것으로 한다."
    allow = ORDER_ALLOW + unblock
    deny = [d for d in ORDER_DENY if d not in unblock]
    if muse:  # 담당은 끝나면 알림이 온다 — Monitor 로 기다리면 차례만 는다(2026-12-04 석정)
        # 담당 목록 보기·메시지 도구 불러오기도 기다리는 빈 차례였다(2026-12-05 Sakura Sushi 90.8만, 차례당 약 4만)
        deny += ["Monitor", "ListAgents", "SendMessage", "ToolSearch"]
    args = [exe, "-p", "--model", ORDER_MODEL, "--effort", ORDER_EFFORT, "--output-format", "stream-json", "--verbose", "--permission-mode", "auto",
            "--strict-mcp-config", "--append-system-prompt", rules,
            "--add-dir", r"G:\내 드라이브\QR메뉴판",
            "--allowedTools", *allow, "--disallowedTools", *deny]
    if muse:  # CLAUDE.md·기획서·스킬 목록을 안 읽는다(2026-12-01 가-1)
        args += ["--settings", str(muse_settings()), "--disable-slash-commands"]
    if o.get("sessionId"):
        args += ["--resume", o["sessionId"]]
    return args


def run_order(o, prompt):
    try:
        cached("hr", 120, build_hr)  # 비서실장이 읽을 out/hr.json 을 새로 만든다
    except Exception:
        pass
    exe = claude_exe()
    args = order_args(o, prompt, exe)
    env = {k: v for k, v in os.environ.items() if k not in ("ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "CLAUDECODE", "CLAUDE_CODE_ENTRYPOINT", *SECRET_ENV)}  # 비밀값은 AI에게 안 넘김
    # 코덱스(npm 설치)·안티그래비티 폴더를 PATH 앞에 붙인다: 창 없는 실행의 셸에서 'codex: command not found'가 났다(2026-10-29)
    extra = [str(Path(os.environ.get("APPDATA", "")) / "npm"), str(Path(os.environ.get("LOCALAPPDATA", "")) / "agy" / "bin")]
    env.update(PYTHONUTF8="1", PYTHONIOENCODING="utf-8")  # 한글 경로·출력에서 python 도구가 죽지 않게
    env["PATH"] = os.pathsep.join([d for d in extra if Path(d).is_dir()] + [env.get("PATH", "")])
    if o.get("muse"):  # 설정 파일 env 와 같은 값(둘 중 하나만 먹어도 담당이 앞에서 돈다)
        env.update(MUSE_ENV)
    log = ORDERS_DIR / f"{o['id']}.jsonl"
    result, report, err, used, t0 = None, "", None, 0, time.time()
    blocked = []  # 이번 실행에서 막힌 명령 [(풀 수 있는 규칙 또는 None, 한 줄 설명)]
    owners = {}  # 도구 호출 id → 그 일을 하는 담당 (담당 안에서 부른 도구도 그 담당 몫)
    o["active"] = []
    if o.get("haltKind") == "usage":  # 상한에 걸려 멈춘 뒤 캡틴이 답해 이어 감 = 계속 허락 → 그때부터 새로 센다(차례·토큰)
        o["mainBase"] = int(o.get("mainTok") or 0)
        o["turnBase"] = int(o.get("mainTurns") or 0)
    o["haltWhy"] = o["haltKind"] = None  # 도구고장 감시는 이어 하기마다 새로, 사용량은 지시 전체 누적(mainTok)
    with ORDER_LOCK:
        if "talk" not in o and o.get("sessionId"):
            talk_backfill(o)  # 기능 전 지시를 '답하기'로 이어 가면 앞 대화부터 채운다
        talk = Talk(o)
        talk.add("captain", "claude", "ask", prompt)
    try:
        p = subprocess.Popen(args, cwd=str(ROOT), stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                             env=env, creationflags=NO_WINDOW)
        PROCS[o["id"]] = p
        p.stdin.write(prompt.encode("utf-8"))  # 지시문은 표준 입력으로 (명령줄 따옴표·길이 문제 없음)
        p.stdin.close()
        killer = threading.Timer(ORDER_TIMEOUT, p.kill)
        killer.start()
        watch = EndWatch()
        halt = HaltWatch(bool(o.get("muse")), o)
        threading.Thread(target=end_watch_loop, args=(o, p, watch), daemon=True).start()
        with open(log, "ab") as f:
            for raw in p.stdout:
                f.write(raw)
                try:
                    ev = json.loads(raw)
                except Exception:
                    continue
                if not isinstance(ev, dict):
                    continue
                with ORDER_LOCK:
                    watch.feed(ev)
                    if not o.get("haltWhy") and halt.feed(ev):
                        o["haltWhy"], o["haltKind"] = halt.why, halt.kind
                        o["turns"].append({"by": "system", "text": "대시보드가 비서실장을 멈춤: " + halt.why, "at": time.time()})
                        try:
                            p.kill()
                        except Exception:
                            pass
                    if ev.get("type") == "system" and ev.get("subtype") == "permission_denied":
                        blocked.append(blocked_kind(ev))
                    if ev.get("type") == "result":
                        result = ev
                        if str(ev.get("result") or "").strip():
                            report = str(ev["result"]).strip()  # 빈 result 가 뒤에 와도 진짜 보고를 남긴다(done_report)
                        # 담당이 백그라운드로 일하면 한 실행에 result 가 여러 번 온다 → 모두 더한다(마지막 것만 세면 0으로 나왔다, 2026-11-01)
                        u = ev.get("usage") if isinstance(ev.get("usage"), dict) else {}
                        used += sum(int(u.get(k) or 0) for k in ("input_tokens", "output_tokens", "cache_creation_input_tokens", "cache_read_input_tokens"))
                    # 화면 표시(진행 단계·팀 대화)는 한 줄 해석이 틀려도 그 줄만 건너뛴다.
                    # 여기서 죽으면 비서실장은 아직 일하는데 지시가 '실패'가 됐다(2026-11-04 태백산 'str' object has no attribute 'get' 건)
                    try:
                        show_event(o, ev, owners, talk)
                    except Exception as e:
                        print("실행 기록 한 줄 건너뜀:", o["id"], ev.get("type"), ev.get("subtype"), repr(e)[:200])
        p.wait()
        killer.cancel()
    except Exception as e:
        err = str(e)[:300]
    with ORDER_LOCK:
        PROCS.pop(o["id"], None)
        o["active"] = []
        if o.get("status") == "stopping":
            o["status"], text = "stopped", "사용자가 멈췄습니다."
        elif o.get("haltKind") == "usage":
            o["status"] = "done"
            n = (int(o.get("mainTok") or 0) - int(o.get("mainBase") or 0)) // 10000
            t = int(o.get("mainTurns") or 0) - int(o.get("turnBase") or 0)
            text = ("대시보드가 비서실장을 멈췄습니다 — 사용량 상한(2026-12-04 캡틴 가-1)." + chr(10) + chr(10)
                    + f"- 이번 지시에서 비서실장이 명령·담당 호출을 {t}번 했습니다(결재 뒤 이어 한 것 포함, 상한 {HALT_TURNS}번, 정상 가게는 6~13번). 토큰은 {n}만(다시 읽은 양 포함)." + chr(10)
                    + "- 같은 일을 돌아가며 하고 있을 수 있어 멈췄습니다. 가게 폴더·설정은 멈춘 그대로입니다." + chr(10)
                    + f"- 계속하려면: 아래 칸에 '계속해'라고 적고 [수정 요청]을 누르세요. 그때부터 {HALT_TURNS}번을 새로 셉니다." + chr(10)
                    + "- 그만하려면: [닫기]. 원인을 보려면 PC 클로드 앱 새 세션에 이 결재를 붙여 '왜 많이 들었는지 봐줘'라고 하세요." + chr(10) + chr(10)
                    + f"결재: 사용량 상한 — 비서실장 {t}번·{n}만 토큰에서 멈춤. 계속하려면 '계속해'라고 답하세요")
        elif o.get("haltWhy"):
            # 비서실장이 결재 줄을 쓰기 전에 끊었으므로 대시보드가 보고·결재를 쓴다
            o["status"] = "done"
            text = ("대시보드가 비서실장을 멈췄습니다(설정으로 돌아가며 토큰을 쓰지 않게, 2026-12-04 캡틴 나-1)." + chr(10) + chr(10)
                    + "- 이유: " + o["haltWhy"] + chr(10)
                    + "- 가게 폴더·설정은 멈춘 그대로입니다. 비서실장이 바꿔 둔 설정(skip·add·fix·photo)이 있으면 다음 세션이 먼저 지우고 시작합니다." + chr(10)
                    + "- 다음: PC 클로드 앱 새 세션에 이 결재를 붙여 '도구 고장 고쳐줘'라고 하세요." + chr(10) + chr(10)
                    + "결재: " + o["haltWhy"][:200])
        elif result and not result.get("is_error"):
            o["status"], text = "done", done_report(result, report, o.get("last"))
        else:
            o["status"] = "fail"
            text = (result or {}).get("result") or err or "실행이 끝났지만 결과가 없습니다(시간 초과 또는 로그인 문제). 기록: dashboard/orders/" + log.name
            if "Not logged in" in text or "/login" in text:  # 데스크톱 앱 로그인은 앱 안에만 있어서 따로 한 번 로그인해야 한다
                text = ("Claude Code 로그인이 필요합니다(처음 한 번만). dashboard\\claude-login.bat 을 두 번 눌러 "
                        "'Claude account with subscription'으로 로그인한 뒤 /exit 하고, 여기서 '답하기'로 다시 보내 주세요.")
        m = re.search(r"^\s*결재\s*[:：]\s*(.+)$", text, re.M)
        # '결재: 없음(…)'은 결재가 아니다 (2026-10-28 확정이 되풀이된 건)
        o["approval"] = m.group(1).strip() if (m and o["status"] == "done" and not re.match(r"(없음|없습니다|해당 없음)", m.group(1).strip())) else None
        o["unblock"] = None  # 허락은 이어 하기 한 번만
        o["blockedKinds"] = sorted({k for k, _ in blocked if k}) or None
        if blocked and o["status"] == "done":
            # 비서실장이 결재 줄을 안 써도 막힌 명령이 있으면 항상 캡틴에게 묻는다
            if not o["approval"]:
                o["approval"] = blocked_approval(blocked)
            elif o["blockedKinds"] and "막힌" not in o["approval"]:
                o["approval"] += " (확정하면 막혔던 " + ", ".join(UNBLOCKABLE[k] for k in o["blockedKinds"]) + "도 이번 한 번 허락)"
            text += "\n\n⛔ 막힌 명령 " + str(len(blocked)) + "번: " + " / ".join(dict.fromkeys(d for _, d in blocked))[:300]
            if not o["blockedKinds"]:
                text += "\n(이 막힘은 [확정]해도 풀리지 않는 명령입니다 — 필요하면 클로드 코드 세션에서 따로 정해 주세요.)"
        o["decision"] = None
        o["seenAt"] = None  # 새 보고 → 캡틴이 결재함에서 다시 열어 볼 때까지 '작업 완료' 표시
        # 캡처: 보고의 '캡처: <파일>.png' 줄 → 결재함에 그림으로 보여 준다(dashboard/out 안 파일만)
        shots = [Path(x).name for x in re.findall(r"^\s*캡처\s*[:：]\s*`?([^\s`]+\.png)", text, re.M)]
        o["images"] = sorted(set((o.get("images") or []) + [f for f in shots if (OUT / f).is_file()]))
        o["deploy"] = find_deploy_ready(text) if o["status"] == "done" else None
        o["deployState"] = None
        if result:
            # 2 = 2026-10-28부터 다시 읽은 것(cache read)까지. 3 = 2026-11-10부터 담당 몫까지. '답하기'로 이어 돈 옛 지시는 앞부분이 옛 방식 그대로라 2로 둔다
            o["tokens"] = (o.get("tokens") or 0) + used
            o["tokensVersion"] = 2
            # usage 합은 비서실장 몫뿐이라 담당 몫이 빠진다 → 실행 기록 전체를 다시 읽은 값(담당 포함, read_usage)이 있으면 그것으로 바꾼다
            try:
                u = read_usage(log)
                if u["total"]:
                    o["tokens"], o["tokensVersion"] = u["total"], 3
                    if o["status"] == "done":
                        text = text + usage_table(u, warn=bool(o.get("muse") or o.get("folder")))  # 사용량 숫자는 AI 가 아니라 대시보드가 쓴다
            except Exception as e:
                print("토큰 다시 계산 실패:", o["id"], repr(e)[:200])
        o["turns"].append({"by": "claude", "text": text, "at": time.time()})
        if o["status"] != "done" and (not o["talk"] or o["talk"][-1]["text"] != talk_clean(text)):
            talk.add("claude", "captain", "report", text)  # 실패·멈춤 이유도 대화에 남긴다
        o["endedAt"] = time.time()
        save_order(o)
        write_talk_md(o)
        notify_kind = o["status"]
        notify_snap = dict(o)
    try:
        notify.notify_order(notify_kind, notify_snap, text)
    except Exception as e:
        print("notify_order:", e)
    _cache.pop("recent", None)
    _cache.pop("stores", None)


def order_blocked():
    if not claude_exe():
        return "Claude Code 실행 파일을 찾지 못함(Claude 데스크톱 앱이 설치돼 있어야 함)"
    if any(o["status"] in ("running", "stopping") for o in ORDERS.values()):
        return "이전 지시가 아직 실행 중이에요. 끝나거나 멈춘 뒤에 보내 주세요."
    bars = cached("quota", 60, build_quota)["claude"]["bars"]
    if any(b["used"] >= 98 and not b["stale"] for b in bars):
        return "Claude 한도가 98%를 넘어 새 일을 받지 않아요(CLAUDE.md: 한도 경고면 멈춤)."
    return None


# ---------------------------------------------------------------- 예약 실행 (2026-11-01, 캡틴 결정 '가-1·가-2')
# 캡틴이 지시창에서 직접 고른 예약만 돈다(AI가 스스로 예약을 만들지 않음). '한도 풀리면' = 98% 넘은 한도가 초기화되는 때,
# 없으면 Claude 5시간 초기화 때(+1분). 대시보드 서버가 켜져 있어야 시작한다(꺼져 있던 동안 지난 예약은 켜질 때 시작).
def next_reset():
    q, now = cached("quota", 60, build_quota), time.time()
    bars = [("Claude " + b["label"], b) for b in q["claude"]["bars"]] + [(b["label"] if b["label"].startswith("Gemini") else "Gemini(Neon·Hydrogen·Flash) " + b["label"], b) for b in q["gemini"]["bars"] if not b.get("spare")]
    hot = [(n, b["resetsAt"]) for n, b in bars if b["used"] >= 98 and b.get("resetsAt") and b["resetsAt"] > now]
    if not hot:
        hot = [("Claude 5시간", b["resetsAt"]) for b in q["claude"]["bars"] if b["label"] == "5시간" and b.get("resetsAt") and b["resetsAt"] > now]
    if not hot and any(b["label"] == "5시간" for b in q["claude"]["bars"]):
        return None, ("마지막 기록으로는 Claude 5시간 한도가 이미 초기화됐어요(그 뒤 Claude 앱에서 쓴 양은 대시보드가 몰라요). "
                      "지금 보내거나 '시각 정해서 실행'을 써 주세요.")
    if not hot:
        return None, "Claude 한도 초기화 시각을 몰라요(기록 없음). '시각 정해서 실행'으로 골라 주세요."
    name, at = max(hot, key=lambda x: x[1])
    return at + 60, f"{name} 초기화 뒤"


def when_to_run(when):
    """(시작 시각, 이유) 또는 (None, 오류). when = 'reset' 또는 초 단위 시각."""
    if when == "reset":
        return next_reset()
    try:
        at = float(when)
    except (TypeError, ValueError):
        return None, "예약 시각이 이상해요"
    if at < time.time() + 60:
        return None, "지금보다 1분 이상 뒤 시각을 골라 주세요"
    if at > time.time() + 8 * 86400:
        return None, "예약은 8일 안쪽만 돼요"
    return at, "캡틴이 정한 시각"


def schedule(o, text, when):
    at, why = when_to_run(when)
    if at is None:
        return why
    o.update(status="scheduled", runAt=at, runWhy=why, pending=text, waitWhy=None)
    return None


def scheduler():
    """20초마다: 시각이 된 예약을 하나씩 시작한다. 앞 지시가 실행 중이거나 한도가 막혀 있으면 기다린다."""
    tick = 0
    while True:
        time.sleep(20)
        tick += 1
        if tick % 30 == 1:  # 켠 뒤 20초, 그 뒤 10분마다: 대시보드 밖에서 배포된 카드 닫기
            try:
                settle_outside_deploys()
            except Exception as e:
                print("밖 배포 확인 오류:", e)
        try:
            with ORDER_LOCK:
                load_orders(only_new=True)
        except Exception as e:
            print("새 지시 파일 읽기 오류:", e)
        try:
            due = None
            with ORDER_LOCK:
                now = time.time()
                ready = sorted((o for o in ORDERS.values() if o["status"] == "scheduled" and o.get("runAt", 0) <= now and not o.get("hold")), key=lambda o: o["runAt"])
                if ready:
                    err = order_blocked()
                    if err:
                        for o in ready:
                            o["waitWhy"] = err
                    else:
                        due = ready[0]
                        late = now - due["runAt"]
                        if late > 600:
                            due["turns"].append({"by": "system", "text": f"예약 시각보다 {int(late // 60)}분 늦게 시작했어요(대시보드가 꺼져 있었거나 앞 지시가 실행 중이었음).", "at": now})
                        text = due.pop("pending", None) or due["turns"][0]["text"]
                        due.update(status="running", waitWhy=None, startedAt=now, steps=[], last=None)
                        save_order(due)
            if due:
                threading.Thread(target=run_order, args=(due, text), daemon=True).start()
        except Exception as e:
            print("예약 확인 오류:", e)


def pending_approvals():
    """결재를 기다리는 지시(캡틴 답이 필요한 것) — 최근 것부터 3개.
    새 지시를 보낼 때 이게 있으면 화면이 '결재 답으로 보낼까요, 새 지시로 보낼까요?'를 먼저 묻는다
    (2026-12-01 캡틴 나-1: 찹스 결재에 대한 답 "LOGO 사진이 들어가 있잖아"가 새 지시로 따로 돌아 가게를 몰랐던 건)."""
    with ORDER_LOCK:
        ws = [o for o in ORDERS.values() if o.get("status") == "done" and o.get("approval")]
    ws.sort(key=lambda o: float(o.get("createdAt") or 0), reverse=True)
    return [{"id": o["id"], "title": o.get("title") or "", "approval": o.get("approval") or ""} for o in ws[:3]]


def start_order(text, via, when=None, argon=False):
    text = text.strip()[:2000]
    if not text:
        return None, "지시를 적어 주세요"
    with ORDER_LOCK:
        err = order_blocked() if not when else (None if claude_exe() else "Claude Code 실행 파일을 찾지 못함")
        if err:
            return None, err
        oid, n = datetime.now().strftime("%m%d-%H%M%S"), 1
        while oid in ORDERS:  # 같은 초에 두 번 보내면 번호가 겹쳐 앞 지시가 덮였다(2026-11-01)
            n += 1
            oid = datetime.now().strftime("%m%d-%H%M%S") + f"-{n}"
        o = {"id": oid, "title": text.splitlines()[0][:60], "status": "running", "via": via, "createdAt": time.time(),
             "turns": [{"by": "me", "text": text, "at": time.time()}], "steps": [], "argon": bool(argon)}
        if when:
            err = schedule(o, text, when)
            if err:
                return None, err
        ORDERS[oid] = o
        save_order(o)
    if not when:
        threading.Thread(target=run_order, args=(o, text), daemon=True).start()
    return o, None


def reply_order(oid, text, approve, when=None):
    with ORDER_LOCK:
        o = ORDERS.get(oid)
        if not o:
            return None, "없는 지시"
        if o["status"] in ("running", "stopping", "scheduled"):
            return None, "아직 실행 중이거나 예약된 지시예요"
        err = order_blocked() if not when else None
        if err:
            return None, err
        text = text.strip()[:2000]
        if o["status"] == "fail" and not o.get("tokens"):
            # 로그인 문제 등으로 한 번도 못 돈 지시 → 처음 지시를 새 대화로 다시 보낸다
            o["sessionId"] = None
            text = o["turns"][0]["text"] + (f"\n\n(덧붙임) {text}" if text else "")
        elif not o.get("sessionId"):
            return None, "이어 갈 대화가 없어요. 새 지시로 보내 주세요."
        elif approve:
            o["unblock"] = o.get("blockedKinds") or None  # '막힌 명령 허락' 결재를 확정 → 이번 이어 하기만 그 명령을 푼다
            # [확정] = 추천 보기로 진행(2026-12-01 캡틴: 번호를 묻는 결재에 [확정]만 누르면 '번호가 없다'며 같은 질문이 되풀이됐다)
            text = (f"확정했어({o.get('approval') or '보고한 내용'}). 보기가 있으면 추천 보기(없으면 1번)로 정하고 다음 단계 진행해. "
                    "같은 질문을 다시 결재로 올리지 마. 진행할 수 없으면 결재 줄 없이 못 한 이유만 한 줄로 끝내.") + (f" 덧붙임: {text}" if text else "")
        elif not text:
            return None, "답(또는 고칠 점)을 적어 주세요"
        if when:
            err = schedule(o, text, when)
            if err:
                return None, err
        else:
            o["status"] = "running"
        o.update(decision="approved" if approve else "replied", approval=None, steps=[], last=None)
        o["turns"].append({"by": "me", "text": text, "at": time.time(), "approve": approve})
        save_order(o)
    if not when:
        threading.Thread(target=run_order, args=(o, text), daemon=True).start()
    return o, None


def close_order(oid):
    """결재를 AI 실행 없이 닫는다(토큰 0). 개선 의견처럼 '일'이 아닌 결재, 이미 끝난 질문을 끄는 데 쓴다(2026-12-01 캡틴)."""
    with ORDER_LOCK:
        o = ORDERS.get(oid)
        if not o:
            return "없는 지시"
        if o["status"] in ("running", "stopping", "scheduled"):
            return "아직 실행 중이거나 예약된 지시예요"
        wait_dep = bool(o.get("deploy")) and o.get("deployState") not in ("done", "running")
        if not o.get("approval") and not wait_dep:
            return "닫을 결재가 없어요"
        o.update(approval=None, decision="closed")
        if wait_dep:  # 배포 대기도 배포 없이 닫는다(가게 이름은 deployClosed 에 남김)
            o.update(deployClosed=o.get("deploy"), deploy=[], deployState=None)
        o.setdefault("turns", []).append({"by": "system", "at": time.time(), "text": "캡틴이 결재를 닫았어요(AI 실행·배포 없음)."})
        save_order(o)
    return None


def seen_order(oid):
    """캡틴이 결재함에서 끝난 지시를 열어 봄 → 배포 없는 지시는 사무실 '작업 완료' 표시가 사라진다(폰·PC 같이)."""
    with ORDER_LOCK:
        o = ORDERS.get(oid)
        if not o:
            return "없는 지시"
        if o["status"] == "done" and not o.get("seenAt"):
            o["seenAt"] = time.time()
            save_order(o)
    return None


def stop_order(oid):
    with ORDER_LOCK:
        o, p = ORDERS.get(oid), PROCS.get(oid)
        if o and o["status"] == "scheduled":  # 예약 취소
            o.update(status="stopped", pending=None, waitWhy=None)
            o["turns"].append({"by": "system", "text": "캡틴이 예약을 취소했어요.", "at": time.time()})
            save_order(o)
            return None
        if not o or not p:
            return "실행 중이 아님"
        o["status"] = "stopping"
    p.kill()
    return None


def open_order_terminal(oid):
    """PC에서 그 지시의 대화를 Claude Code 창(터미널)으로 연다. 창 없는 실행이라 Claude 앱 목록에는 안 보이기 때문."""
    with ORDER_LOCK:
        o = ORDERS.get(oid)
        if not o or not o.get("sessionId"):
            return "열 대화가 없어요"
        if o["status"] in ("running", "stopping"):
            return "실행 중에는 열 수 없어요. 끝난 뒤에 열어 주세요."
        sid = o["sessionId"]
    if not re.fullmatch(r"[0-9a-f-]{36}", sid):
        return "대화 ID가 이상해요"
    exe = claude_exe()
    if not exe:
        return "Claude Code 실행 파일을 찾지 못함"
    subprocess.Popen(["cmd.exe", "/c", "start", "Claude Code", exe, "--resume", sid], cwd=str(ROOT), shell=False)
    return None


# 서버가 켜진 뒤 대시보드 파이썬 코드가 바뀌면 결재함에 '다시 켜야 적용' 경고를 띄운다.
# 파이썬은 켜 둔 동안 새 코드를 읽지 않는다 → 고쳐 놓고 옛 코드로 계속 돈 일(2026-11-07 안동곱창·육대장 '배포 멈춤' 건).
# 화면 파일(static/)은 새로 고침이면 바로 바뀌므로 보지 않는다.
def code_stamp():
    out = {}
    for f in sorted(HERE.glob("*.py")):
        try:
            out[f.name] = hashlib.sha256(f.read_bytes()).hexdigest()
        except OSError:
            out[f.name] = None
    return out


CODE_AT_START = code_stamp()


def code_changed():
    now = code_stamp()
    return sorted(n for n in set(now) | set(CODE_AT_START) if now.get(n) != CODE_AT_START.get(n))


def orders_view():
    with ORDER_LOCK:
        rows = sorted(ORDERS.values(), key=lambda o: -o["createdAt"])[:40]
        # 대화(talk)는 길어서 빼고 마지막 번호만 보낸다 → 화면이 /api/talk 로 새것만 받아 간다
        return [json.loads(json.dumps({**{k: v for k, v in o.items() if not k.startswith("_") and k not in ("talk", "pending")},
                                       "talkLast": o["talk"][-1]["i"] if o.get("talk") else None})) for o in rows]


# ---------------------------------------------------------------- 배포 확정 → Vercel (2026-10-28, 사용자 결정 '다-1')
# 캡틴이 결재함에서 [배포 확정]을 누를 때만 돈다. AI(claude -p)는 토큰을 보지도 쓰지도 않는다 — 이 서버가 직접 한다.
# - 토큰: 사용자가 직접 넣은 Windows 사용자 환경변수 VERCEL_TOKEN (저장·출력하지 않음). 넣은 뒤 대시보드를 다시 켜야 읽힌다.
# - 순서(CLAUDE.md 3장): 작업 브랜치만 push(main 금지) → main 포함 확인 → 가게 배포(gitSource) → 새 가게면 로그인 보호·도메인
#   → 가게 찾기용이면 qrmenu-intro 도 같은 커밋으로(직전 배포 커밋이 내 브랜치에 들어 있을 때만) → 사이트맵 주소 수 확인.
# - 결제·요금제·도메인 구매 API 는 부르지 않는다.
VERCEL_TEAM = "team_0rG2nNozGYqyREs926yHTVBs"  # jinwoo8
GIT_ORG, GIT_REPO = "jinujeon05-blip", "short-form"
DEPLOYS = {}  # 주문 id → 진행 상태


def vercel_token():
    return user_env("VERCEL_TOKEN") or ""


def vapi(method, path, body=None, tries=3):
    """Vercel API 호출. 인터넷이 잠깐 끊기면(WinError 10060 등) 몇 초 쉬고 tries 번까지 다시 묻는다
    (2026-11-04 바보랑 건: 한 번 끊김에 배포는 됐는데 '배포 멈춤'이 뜸). 그래도 안 되면 OSError 를 그대로 올린다."""
    sep = "&" if "?" in path else "?"
    for i in range(tries):
        req = urllib.request.Request(f"https://api.vercel.com{path}{sep}teamId={VERCEL_TEAM}", method=method,
                                     data=json.dumps(body).encode() if body is not None else None,
                                     headers={"Authorization": "Bearer " + vercel_token(), "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.status, json.loads(r.read().decode("utf-8") or "{}")
        except urllib.error.HTTPError as e:
            try:
                return e.code, json.loads(e.read().decode("utf-8") or "{}")
            except Exception:
                return e.code, {}
        except OSError:  # URLError·시간 초과·연결 끊김(HTTP 응답이 아예 없음)
            if i == tries - 1:
                raise
            time.sleep(5 * (i + 1))


def find_deploy(project, sha, since_ms):
    """배포 요청 중에 연결이 끊겼을 때: 그 요청이 실제로 Vercel 에 닿아 배포가 생겼는지 찾는다(중복 배포·비용 방지)."""
    code, lst = vapi("GET", f"/v6/deployments?projectId={project}&target=production&limit=5&since={since_ms}")
    for d in lst.get("deployments") or []:
        if (d.get("meta") or {}).get("githubCommitSha") == sha:
            return d.get("uid") or d.get("id")
    return None


def deploy_one(project, root, branch, sha, new_ok, log):
    """프로젝트 하나를 gitSource 로 production 배포하고 READY 까지 기다린다."""
    code, prj = vapi("GET", f"/v9/projects/{project}")
    is_new = code == 404
    if not is_new:  # 같은 커밋이 이미 배포돼 있으면 다시 빌드하지 않는다(다시 누를 때 비용 아낌)
        c2, lst = vapi("GET", f"/v6/deployments?projectId={project}&target=production&limit=1")
        last = (lst.get("deployments") or [{}])[0]
        prev = (last.get("meta") or {}).get("githubCommitSha")
        same = prev == sha or (prev and sh(["git", "diff", "--quiet", prev, sha, "--", root])[0] == 0)
        if same and (last.get("readyState") or last.get("state")) == "READY":
            log(f"{project}: 배포된 것과 {root} 내용이 같아 건너뜀")
            return False
    if is_new and not new_ok:
        raise RuntimeError(f"{project} 프로젝트가 없어요")
    body = {"name": project, "project": project, "target": "production",
            "gitSource": {"type": "github", "org": GIT_ORG, "repo": GIT_REPO, "ref": branch, "sha": sha}}
    if is_new:
        body["projectSettings"] = {"rootDirectory": root, "framework": None, "buildCommand": None,
                                   "outputDirectory": None, "installCommand": None, "devCommand": None}
    log(f"{project}: 배포 시작" + (" (새 프로젝트)" if is_new else ""))
    did = None
    since = int(time.time() * 1000) - 60000
    for attempt in range(2):  # 배포 요청은 자동 반복하지 않는다 — 끊기면 먼저 실제로 생겼는지 보고, 없을 때만 한 번 더
        try:
            code, d = vapi("POST", "/v13/deployments", body, tries=1)
        except OSError as e:
            time.sleep(10)
            did = find_deploy(project, sha, since)
            if did:
                log(f"{project}: 연결이 잠깐 끊겼지만 배포는 시작돼 있음")
                break
            if attempt == 1:
                raise RuntimeError(f"{project} 배포 요청 중 연결 끊김(두 번): {e}")
            log(f"{project}: 연결이 끊겨 배포 요청을 한 번 더 보냄")
            continue
        if code >= 300:
            raise RuntimeError(f"{project} 배포 요청 실패: {(d.get('error') or {}).get('message', code)}")
        did = d["id"]
        break
    st, fails = None, 0
    for _ in range(120):  # 최대 10분. 확인 중 끊김은 6번(약 3분) 연속일 때만 멈춘다
        time.sleep(5)
        try:
            code, d = vapi("GET", f"/v13/deployments/{did}")
        except OSError as e:
            fails += 1
            if fails >= 6:
                raise RuntimeError(f"{project} 배포 확인 중 인터넷 연결이 계속 끊김: {e} (Vercel 화면에서 결과 확인)")
            continue
        fails = 0
        st = d.get("readyState") or d.get("status")
        if st in ("READY", "ERROR", "CANCELED"):
            break
    if st != "READY":
        raise RuntimeError(f"{project} 배포 {st or '시간 초과'} (Vercel 화면에서 기록 확인)")
    log(f"{project}: 배포 완료")
    if is_new:
        vapi("PATCH", f"/v9/projects/{project}", {"ssoProtection": {"deploymentType": "prod_deployment_urls_and_all_previews"}})
    return is_new


def run_deploy(o, shops):
    def log(t):
        with ORDER_LOCK:
            o["deployLog"] = (o.get("deployLog") or []) + [t]
    try:
        code, branch = sh(["git", "branch", "--show-current"])
        branch = branch.strip()
        if not branch or branch == "main":
            raise RuntimeError("main 브랜치에서는 배포하지 않아요(작업 브랜치에서만)")
        # 배포는 push 한 커밋으로 하므로, 배포할 가게 폴더와 sales 에 커밋 안 한 수정이 없으면 된다.
        # (seo 도구가 다른 가게 sitemap 날짜를 바꿔 둔 것은 배포와 상관없다 — 2026-10-29 바삭치킨 건)
        code, dirty = sh(["git", "status", "--porcelain", "--untracked-files=no", "--", "sales", *[f"restaurants/{s}" for s in shops]])
        if dirty.strip():
            raise RuntimeError("배포할 가게·가게 찾기 파일에 커밋 안 한 수정이 있어요: " + " ".join(l[3:] for l in dirty.splitlines()[:5]))
        sh(["git", "fetch", "origin", "main"], timeout=120)
        code, _ = sh(["git", "merge-base", "--is-ancestor", "origin/main", "HEAD"])
        if code != 0:
            # 비서실장(claude -p)은 git merge 가 금지라 합칠 수 없다 → 캡틴이 [배포 확정]을 누르면 서버가 직접 합친다
            # (2026-11-07 안동곱창·육대장 '배포 대기'가 계속 남은 건, 캡틴 결정 다-1). 충돌이 있으면 합치지 않고 멈춘다.
            code, out = sh(["git", "merge-tree", "--write-tree", "HEAD", "origin/main"])
            if code != 0:
                raise RuntimeError("이 브랜치에 최신 main이 없고, 합치면 충돌이 나요(" + " ".join(out.split()[1:6]) + "). PC Claude 앱에서 'main 합쳐줘'로 충돌을 풀어 주세요.")
            # 커밋 안 한 수정은 '합치기가 실제로 바꾸는 파일'과 겹칠 때만 막는다. 겹치지 않으면 git merge 가 그대로 둔다
            # (2026-11-15 진미식당: 무관한 19개 가게 seo 결과 때문에 배포 전체가 멈춘 건, 캡틴 결정 나-1).
            code, dirty_all = sh(["git", "status", "--porcelain", "--untracked-files=no"])
            dirty_paths = {l[3:].strip().strip('"').split(" -> ")[-1] for l in dirty_all.splitlines() if l.strip()}
            code, incoming = sh(["git", "diff", "--name-only", "HEAD...origin/main"])
            overlap = sorted(dirty_paths & {p.strip() for p in incoming.splitlines() if p.strip()})
            if code != 0 or overlap:
                raise RuntimeError("이 브랜치에 최신 main이 없는데, main이 바꾸는 파일에 커밋 안 한 수정이 있어 합치지 않았어요: " + " ".join(overlap[:5] or ["(바뀌는 파일 목록을 못 읽음)"]))
            n = sh(["git", "rev-list", "--count", "HEAD..origin/main"])[1].strip()
            code, out = sh(["git", "merge", "--no-edit", "origin/main"], timeout=120)
            if code != 0:
                sh(["git", "merge", "--abort"])
                raise RuntimeError("main 합치기 실패(되돌림): " + out.strip()[-200:])
            log(f"최신 main(커밋 {n}개)을 이 브랜치에 합침(충돌 없음)")
        # 커밋 번호를 올리기 '전에' 정하고 그 번호를 그대로 올린다. 올린 뒤에 HEAD 를 다시 읽으면, 그 몇 초 사이에
        # 다른 세션이 만든 커밋 번호로 배포를 요청해 "GitHub에 그 커밋 없음"으로 실패한다(2026-11-29 서울곱창 건).
        sha = sh(["git", "rev-parse", "HEAD"])[1].strip()
        code, out = sh(["git", "push", "origin", f"{sha}:refs/heads/{branch}"], timeout=180)
        if code != 0:
            raise RuntimeError("깃허브에 올리기(push) 실패: " + out.strip()[-200:])
        remote = sh(["git", "ls-remote", "origin", f"refs/heads/{branch}"], timeout=60)[1].split()
        if not remote or remote[0] != sha:
            raise RuntimeError(f"깃허브의 {branch}가 올린 커밋({sha[:7]})과 달라요({(remote or ['?'])[0][:7]}). 다른 곳에서 동시에 올렸을 수 있어요. [배포 확정]을 다시 눌러 주세요.")
        log(f"깃허브에 올림: {branch} {sha[:7]} (깃허브에서 확인)")
        listing = False
        for shop in shops:
            deploy_one(f"{shop}-menu", f"restaurants/{shop}", branch, sha, True, log)
            # 새 프로젝트가 아니어도 도메인이 없으면 붙인다(프로젝트만 먼저 생기고 도메인이 빠진 경우 — 2026-10-31 구이구이 404 건)
            code, _ = vapi("GET", f"/v9/projects/{shop}-menu/domains/{shop}.qrmenuasia.com")
            if code == 404:
                code, d = vapi("POST", f"/v10/projects/{shop}-menu/domains", {"name": f"{shop}.qrmenuasia.com"})
                log(f"도메인 {shop}.qrmenuasia.com " + ("연결" if code < 300 else f"연결 실패({(d.get('error') or {}).get('message', code)})"))
            listing = listing or f"id: '{shop}'" in read("sales/stores/data.js") or f'id: "{shop}"' in read("sales/stores/data.js")
        if listing:
            # 가게 찾기·사이트맵: 직전 production 배포 커밋이 내 브랜치에 들어 있어야 다른 가게가 빠지지 않는다
            code, lst = vapi("GET", "/v6/deployments?projectId=qrmenu-intro&target=production&limit=1")
            prev = ((lst.get("deployments") or [{}])[0].get("meta") or {}).get("githubCommitSha")
            # squash 머지를 쓰면 커밋이 이어지지 않으므로(2026-10-28 한사리 c0b58a2 건) 가게 목록으로 비교한다:
            # 직전 배포의 가게가 모두 지금 목록에 있어야 한다
            if prev and sh(["git", "merge-base", "--is-ancestor", prev, "HEAD"])[0] != 0:
                sh(["git", "fetch", "origin", prev], timeout=120)
                code, old = sh(["git", "show", f"{prev}:sales/stores/data.js"])
                ids = lambda t: set(re.findall(r"^\s*\{ id: [\"']([a-z0-9]+)", t, re.M))
                if code != 0:
                    raise RuntimeError(f"qrmenu-intro 직전 배포({prev[:7]})의 가게 목록을 읽지 못해 멈췄어요.")
                missing = ids(old) - ids(read("sales/stores/data.js"))
                if missing:
                    raise RuntimeError(f"qrmenu-intro 직전 배포({prev[:7]})에 있던 가게가 이 브랜치에 없어요: {', '.join(sorted(missing))}. 먼저 합쳐야 해요.")
                log(f"qrmenu-intro 직전 배포({prev[:7]})의 가게는 모두 들어 있음")
            deploy_one("qrmenu-intro", "sales", branch, sha, False, log)
            try:
                with urllib.request.urlopen("https://qrmenuasia.com/sitemap.xml", timeout=30) as r:
                    n = r.read().decode("utf-8").count("<loc>")
                stores = len(re.findall(r"\{\s*id:\s*[\"']", read("sales/stores/data.js")))
                log(f"사이트맵 주소 {n}개 (가게 {stores}곳 + 2 = {stores + 2}개여야 함)" + (" ✔" if n == stores + 2 else " ✘ 확인 필요"))
            except Exception as e:
                log(f"사이트맵 확인 실패: {e}")
        # 배포 뒤 자동 마무리(2026-11-10 캡틴 결정 '가-2·나-1'): 실제 주소 열림 확인 → 폰 캡처 → docs/stores.md 기록·커밋
        closed = [u for u in ((s, live_check(f"https://{s}.qrmenuasia.com")) for s in shops) if u[1]]
        if closed:
            raise RuntimeError("배포는 됐지만 주소가 아직 안 열려요: " + ", ".join(f"{s}.qrmenuasia.com({why})" for s, why in closed)
                               + ". 몇 분 뒤 [배포 확정]을 다시 누르면 다시 빌드하지 않고 확인만 해요.")
        log("실제 주소 열림 확인 ✔ " + ", ".join(f"{s}.qrmenuasia.com" for s in shops))
        shots = [f for f in (live_shot(s, log) for s in shops) if f]
        record_deploy(shops, sha, log)
        with ORDER_LOCK:
            o["deployState"] = "done"
            o["images"] = sorted(set((o.get("images") or []) + shots))
            o["turns"].append({"by": "system", "text": "배포 완료 ✔ 손님 주소가 실제로 열리는 것까지 확인했어요.\n"
                               + "\n".join(f"· https://{s}.qrmenuasia.com" for s in shops)
                               + ("\n· 위 '폰 화면 캡처'의 -live 그림이 실제 주소 화면이에요." if shots else "")
                               + "\n\n" + "\n".join(o.get("deployLog") or []), "at": time.time()})
    except Exception as e:
        with ORDER_LOCK:
            o["deployState"] = "fail"
            o["deployErr"] = str(e)[:300]  # 결재함에 빨간 글씨로 보여 줌
            o["turns"].append({"by": "system", "text": "배포 멈춤: " + str(e)[:300] + "\n" + "\n".join(o.get("deployLog") or []), "at": time.time()})
    with ORDER_LOCK:
        save_order(o)
        dep_state = o.get("deployState")
        dep_snap = dict(o)
    try:
        if dep_state == "done":
            notify.notify_order("deploy_done", dep_snap)
        elif dep_state == "fail":
            notify.notify_order("deploy_fail", dep_snap, dep_snap.get("deployErr") or "")
    except Exception as e:
        print("notify_deploy:", e)
    if o.get("deployState") == "done":
        try:
            settle_deployed(o, shops)
        except Exception as e:  # 카드 정리가 실패해도 배포 결과는 그대로
            print("settle_deployed:", e)
    _cache.pop("stores", None)
    _cache.pop("recent", None)


def live_check(url, tries=9, wait=20):
    """손님 주소가 실제로 열리는지(200 + 메뉴판 내용). 새 도메인은 인증서가 붙는 데 1~2분 걸려 3분까지 다시 본다. 열리면 None, 아니면 이유."""
    why = "?"
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (dashboard check)"})
            with urllib.request.urlopen(req, timeout=30) as r:
                body = r.read(200000).decode("utf-8", "replace")
                if r.status == 200 and "menu.js" in body:
                    return None
                why = f"응답 {r.status}, 메뉴판 내용이 아님"
        except urllib.error.HTTPError as e:
            why = f"응답 {e.code}"
        except Exception as e:
            why = str(getattr(e, "reason", e))[:60]
        if i < tries - 1:
            time.sleep(wait)
    return why


def live_shot(shop, log):
    """실제 주소를 폰 크기로 캡처해 dashboard/out/<가게>-live.png 로 둔다(결재함에 보임). 실패해도 배포는 완료로 둔다."""
    name = f"{shop}-live.png"
    OUT.mkdir(exist_ok=True)
    code, out = sh(["node", str(HERE / "shot-live.mjs"), f"https://{shop}.qrmenuasia.com", str(OUT / name)], timeout=120)
    if code == 0 and (OUT / name).is_file():
        log(f"실제 주소 폰 캡처: {name}")
        return name
    log(f"실제 주소 폰 캡처 실패({shop}): {out.strip()[-120:]}")
    return None


def record_deploy(shops, sha, log):
    """docs/stores.md 의 그 가게 줄 끝에 '배포' 기록을 붙이고 그 파일만 커밋한다(push 는 다음 배포 때 같이). 이미 배포 기록이 있으면 그대로 둔다."""
    f = ROOT / "docs" / "stores.md"
    try:
        if sh(["git", "status", "--porcelain", "--", "docs/stores.md"])[1].strip():
            return log("기록 건너뜀: docs/stores.md 에 커밋 안 한 수정이 있어요(직접 기록 필요)")
        text = f.read_bytes().decode("utf-8")  # 줄바꿈(CRLF)을 그대로 둔다
        today, done = datetime.now().strftime("%Y-%m-%d"), []
        for s in shops:
            m = re.search(r"^\| `restaurants/" + re.escape(s) + r"` \|[^\r\n]*", text, re.M)
            if not m:
                log(f"기록 건너뜀: docs/stores.md 에 {s} 줄이 없어요")
                continue
            line = m.group(0)
            if re.search(r"(?<!미)배포(\*\*|됨|,| 완료)", line):
                continue  # 이미 배포 기록 있음(다시 배포). '미배포'·'배포 대기'·'배포 전'은 기록으로 안 본다
            body = line.rstrip()
            body = body[:-1].rstrip() if body.endswith("|") else body
            new = f"{body} · **{today} 배포**(대시보드 자동, 커밋 {sha[:7]}, {s}.qrmenuasia.com 열림 확인) |"
            text = text.replace(line, new, 1)
            done.append(s)
        if not done:
            return
        f.write_bytes(text.encode("utf-8"))
        code, out = sh(["git", "commit", "-m", f"기록: {', '.join(done)} 배포 완료(대시보드 자동, {sha[:7]})", "--", "docs/stores.md"])
        if code != 0:
            sh(["git", "restore", "--", "docs/stores.md"])
            return log("기록 커밋 실패(되돌림): " + out.strip()[-120:])
        log(f"기록: docs/stores.md 에 {', '.join(done)} 배포 완료를 적고 커밋함(push 는 다음 배포 때)")
    except Exception as e:
        log(f"기록 실패: {str(e)[:120]}")


def start_deploy(oid):
    if not vercel_token():
        return "Vercel 토큰이 없어요. 대시보드 안내대로 VERCEL_TOKEN 을 넣고 대시보드를 다시 켜 주세요."
    with ORDER_LOCK:
        o = ORDERS.get(oid)
        if not o or not o.get("deploy"):
            return "배포할 가게가 없는 지시예요"
        if o["status"] in ("running", "stopping") or any(x.get("deployState") == "running" for x in ORDERS.values()):
            return "실행 중인 일이 끝난 뒤에 눌러 주세요"
        o.update(deployState="running", deployLog=[], deployErr=None)
        o["turns"].append({"by": "me", "text": "배포 확정: " + ", ".join(o["deploy"]), "at": time.time(), "approve": True})
        save_order(o)
    threading.Thread(target=run_deploy, args=(o, list(o["deploy"])), daemon=True).start()
    return None


IMG_EXT = (".jpg", ".jpeg", ".png", ".webp")  # 실행 기록에서 이미지를 본 횟수 세기용


# ---------------------------------------------------------------- 지시별 사용량 (2026-11-10, 캡틴 결정 '나-1')
# 실행 기록(orders/<id>.jsonl)을 다시 읽어 계산한다 — 추가 토큰 0. 합계는 result 의 modelUsage(모델별, 다시 읽은 것 포함,
# 담당 몫 포함)이고, 담당별 숫자는 담당 완료 알림의 total_tokens 라 대략이다(다시 읽은 것이 빠져 합계보다 작다).
USAGE_CACHE = {}
MODEL_KEYS = ("inputTokens", "outputTokens", "cacheReadInputTokens", "cacheCreationInputTokens")


def model_short(name):
    m = re.search(r"(opus|sonnet|haiku|fable|mythos)", str(name or ""))
    return m.group(1) if m else (str(name or "?")[:16])


def read_usage(f):
    # 합계 세는 법: result 의 model_usage_since_last_result(지난 result 뒤로 늘어난 양)를 모두 더한다.
    # modelUsage 는 대화(session) 전체 누적이고 '답하기'(--resume)로 이어 돌아도 앞 실행 몫이 들어 있어서, 실행마다 더하면 두 번 센다
    # (2026-11-10 코불: 1219만으로 나왔지만 실제 626만). 그 칸이 없는 옛 기록은 대화별 가장 큰 누적값을 쓴다.
    models, agents, kinds = {}, {}, {}
    # 담당별 실측(2026-11-29 캡틴 '나-1'): 담당 안 메시지(parent_tool_use_id)의 usage 를 다시 읽은 양까지 더한다.
    # 완료 알림의 total_tokens 는 다시 읽은 양이 빠져 10분의 1로 보였다(서울곱창 finder 8.5만 → 실제 75만).
    agent_of, full, seen, calls = {}, {}, set(), {}
    peak, has_delta = {}, False  # peak: 대화 id → 모델별 가장 큰 누적값
    denied = images = agy = 0
    main = None
    # 담당별 경고용(2026-12-04 캡틴 가-2): 움직인 횟수·본 그림 수·가장 크게 연 것(결과 글자 수)
    acts, call_of = {}, {}  # acts: 누구 → {"turns","images","big":(글자 수, 이름)} · call_of: tool_use id → (누구, 이름)
    act = lambda who: acts.setdefault(who, {"turns": 0, "images": 0, "big": (0, "")})
    total_of = lambda u: sum(int(u.get(k) or 0) for k in MODEL_KEYS) if isinstance(u, dict) else 0

    with open(f, "rb") as fh:
        for raw in fh:
            if raw.startswith((b'{"type":"system","subtype":"thinking_tokens"', b'{"type":"tool_progress"')):  # 양이 많고 쓸 것이 없는 줄
                continue
            try:
                ev = json.loads(raw)
            except Exception:
                continue
            if not isinstance(ev, dict):
                continue
            t, sub = ev.get("type"), ev.get("subtype")
            if t == "result" and isinstance(ev.get("modelUsage"), dict):
                if isinstance(ev.get("model_usage_since_last_result"), dict):
                    has_delta = True
                    for name, u in ev["model_usage_since_last_result"].items():
                        models[name] = models.get(name, 0) + total_of(u)
                top = peak.setdefault(ev.get("session_id"), {})
                for name, u in ev["modelUsage"].items():
                    top[name] = max(top.get(name, 0), total_of(u))
            elif t == "system" and sub == "task_started":
                kinds[ev.get("task_id")] = ev.get("subagent_type") if ev.get("task_type") == "local_agent" else None
            elif t == "system" and sub == "task_notification":
                who, u = kinds.get(ev.get("task_id")), ev.get("usage")
                if who and isinstance(u, dict):
                    agents[who] = agents.get(who, 0) + int(u.get("total_tokens") or 0)
            elif t == "system" and sub == "permission_denied":
                denied += 1
            elif t == "user" and isinstance(ev.get("message"), dict) and isinstance(ev["message"].get("content"), list):
                for b in ev["message"]["content"]:
                    if isinstance(b, dict) and b.get("type") == "tool_result" and b.get("tool_use_id") in call_of:
                        who, lab = call_of.pop(b["tool_use_id"])
                        c = b.get("content")
                        n = len(c) if isinstance(c, str) else sum(len(str(x.get("text") or "")) for x in c if isinstance(x, dict)) if isinstance(c, list) else 0
                        if n > act(who)["big"][0]:
                            act(who)["big"] = (n, lab)
            elif t == "assistant" and isinstance(ev.get("message"), dict):
                top = not ev.get("parent_tool_use_id")
                mid, u = ev["message"].get("id"), ev["message"].get("usage")
                who_now = "비서실장" if top else (agent_of.get(ev["parent_tool_use_id"]) or "담당")
                if mid and ("t", mid) not in seen:
                    seen.add(("t", mid))
                    act(who_now)["turns"] += 1
                if not top and isinstance(u, dict) and mid not in seen:  # 같은 메시지가 블록마다 여러 줄로 온다 → 한 번만
                    seen.add(mid)
                    who = who_now
                    full[who] = full.get(who, 0) + sum(int(u.get(k) or 0) for k in ("input_tokens", "output_tokens", "cache_read_input_tokens", "cache_creation_input_tokens"))
                if top and ev["message"].get("model"):
                    main = ev["message"]["model"]
                for b in ev["message"].get("content") or []:
                    if not (isinstance(b, dict) and b.get("type") == "tool_use" and isinstance(b.get("input"), dict)):
                        continue
                    inp = b["input"]
                    fp = str(inp.get("file_path") or "")
                    if fp.lower().endswith(IMG_EXT):
                        act(who_now)["images"] += 1
                    elif b.get("id") and b.get("name") in ("Read", "Bash", "Grep"):
                        if b.get("name") == "Read":
                            short = fp.replace("\\", "/").split("/restaurants/")[-1].split("/qrmenu/")[-1]
                            lab = "Read " + short
                        else:
                            lab = b.get("name") + " " + " ".join(str(inp.get("command") or inp.get("pattern") or "").split())[:60]
                        call_of[b["id"]] = (who_now, lab)
                    if b.get("name") in ("Agent", "Task") and b.get("id") and b["id"] not in agent_of:
                        agent_of[b["id"]] = b["input"].get("subagent_type") or "general-purpose"
                        # 담당 호출 횟수(2026-12-04 캡틴: 보고에 토큰만 있고 몇 번 불렀는지가 없었음)
                        calls[agent_of[b["id"]]] = calls.get(agent_of[b["id"]], 0) + 1
                    if top and b.get("name") == "Read" and str(b["input"].get("file_path", "")).lower().endswith(IMG_EXT):
                        images += 1
                    # agy 직접 명령 + 수아 흐름(muse-build 가 뒤에서 켠 감찰관, muse-inspect 로 결과 기다림)도 agy 일로 센다
                    # (2026-12-02 남산순대국 건: 보고에 agy 가 빠졌음 — 직접 `agy` 명령이 없어 0으로 셌다)
                    if b.get("name") == "Bash" and re.search(r"(^|[\s;&|/(])agy(\.exe)?\s|muse-(build|inspect)\.mjs",
                                                             str(b["input"].get("command", ""))):
                        agy += 1
    if not has_delta:
        models = {}
        for top in peak.values():
            for name, n in top.items():
                models[name] = models.get(name, 0) + n
    by = {}
    for name, n in models.items():
        by[model_short(name)] = by.get(model_short(name), 0) + n
    return {"total": sum(models.values()), "models": by, "main": model_short(main) if main else None,
            "agents": agents, "agentsFull": full, "calls": calls, "denied": denied, "images": images, "agy": agy, "acts": acts}


# 가게 만들기에서 한 사람 몫이 이보다 크면 보고에 경고 한 줄(2026-12-04 캡틴 가-2 — 하나씩 막다 보면 다른 담당에서 또 늘어서,
# 캡틴이 사용량 화면에서 찾기 전에 대시보드가 먼저 알린다). 기준: 잘 된 가게(오니스시 50만 = 비서실장 35·designer 11·reviewer 4).
WARN_LIMIT = {"비서실장": 400000}
WARN_AGENT = 150000


def usage_warnings(u):
    total, full, acts = int(u.get("total") or 0), u.get("agentsFull") or {}, u.get("acts") or {}
    who_n = {k: v for k, v in full.items() if v}
    who_n["비서실장"] = max(total - sum(who_n.values()), 0)
    out = []
    for who, n in sorted(who_n.items(), key=lambda x: -x[1]):
        if n <= WARN_LIMIT.get(who, WARN_AGENT):
            continue
        a = acts.get(who) or {}
        big_n, big = a.get("big") or (0, "")
        out.append(f"- ⚠ **{who} {n / 10000:,.1f}만**(기준 {WARN_LIMIT.get(who, WARN_AGENT) // 10000}만) — {a.get('turns', '?')}번 움직임"
                   + (f" · 그림 {a['images']}장" if a.get("images") else "")
                   + (f" · 가장 크게 연 것: {big}({big_n:,}자)" if big_n else ""))
    if not out:
        return ""
    nl = "\n"
    return (nl * 2 + "**사용량 경고(대시보드 자동)**: 평소보다 큰 사람이 있습니다. 움직일 때마다 앞 내용을 다시 읽으니 큰 파일을 연 뒤 여러 번 움직이면 커집니다."
            + nl + nl.join(out) + nl + "→ 다음 가게 전에 그 사람 입구(도구·지시문)를 고칠지 새 세션에서 이 경고를 붙여 물어보세요.")


def usage_table(u, warn=False):
    """끝 보고에 붙일 실측 사용량 표(대시보드가 실행 기록에서 계산, 추가 토큰 0). AI 가 짐작해 쓴 숫자는 믿지 않는다
    (2026-11-29 서울곱창: 보고 표 약 30만 ↔ 실제 504만, 다시 읽은 양을 뺀 숫자였음)."""
    total = int(u.get("total") or 0)
    if not total:
        return ""
    man = lambda n: f"{n / 10000:,.1f}만"
    agents = {k: v for k, v in (u.get("agentsFull") or {}).items() if v}
    calls = u.get("calls") or {}
    for k in calls:  # 불렀지만 토큰 기록이 없는 담당도 줄은 보이게
        agents.setdefault(k, 0)
    rows = [f"| 비서실장({u.get('main') or '?'}) | - | {man(max(total - sum(agents.values()), 0))} |"]
    rows += [f"| {k} | {calls.get(k, '?')}번 | {man(v)} |" for k, v in sorted(agents.items(), key=lambda x: -x[1])]
    nl = "\n"
    return (nl * 2 + "**실측 사용량(대시보드 계산, 다시 읽은 양 포함)**: 합계 " + man(total)
            + " (" + " · ".join(f"{k} {man(v)}" for k, v in (u.get("models") or {}).items()) + ")"
            + nl * 2 + "| 누구 | 호출 | 토큰 |" + nl + "|---|---|---|" + nl + nl.join(rows)
            + (nl * 2 + "운영 감찰관·메뉴 검사관(agy)도 일했습니다(" + str(u.get("agy")) + "회 실행). 안티그래비티 안에서 돌아 Claude 기록에 토큰이 남지 않아 "
               "사용량은 '측정 불가'이며 위 숫자에 없습니다(Claude 한도 0, 구글 쪽 사용량은 세션에서 안 보임)." if u.get("agy") else "")
            + (usage_warnings(u) if warn else ""))


def build_usage():
    with ORDER_LOCK:
        rows = [{"id": o["id"], "title": o["title"], "at": o["createdAt"], "status": o["status"], "queue": bool(o.get("queue")),
                 "shop": bool(o.get("folder") or o.get("deploy")), "counted": o.get("tokens") or 0,
                 "minutes": order_minutes(o)} for o in sorted(ORDERS.values(), key=lambda o: -o["createdAt"])[:40]]
    out = []
    for r in rows:
        f = ORDERS_DIR / f"{r['id']}.jsonl"
        try:
            st = f.stat()
        except OSError:
            continue
        key = (r["id"], st.st_mtime, st.st_size)
        hit = USAGE_CACHE.get(r["id"])
        if not hit or hit[0] != key:
            try:
                hit = (key, read_usage(f))
            except Exception as e:
                print("사용량 읽기 실패:", r["id"], repr(e)[:200])
                continue
            USAGE_CACHE[r["id"]] = hit
        u = hit[1]
        out.append({**r, **u, "total": u["total"] or r["counted"]})  # 옛 기록(modelUsage 없음)은 대시보드가 센 값
    week = time.time() - 7 * 86400
    shops = [r["total"] for r in out if r["shop"] and r["status"] == "done" and r["total"]]
    return {"rows": out, "week": sum(r["total"] for r in out if r["at"] >= week),
            "shopAvg": round(sum(shops) / len(shops)) if shops else None, "shopCount": len(shops)}


def order_minutes(o):
    """실행에 걸린 시간(분): 캡틴 말(또는 예약 시작) → 다음 비서실장 보고까지를 더한다."""
    total, start = 0, None
    for t in o.get("turns") or []:
        if t["by"] == "me":
            start = t["at"]
        elif t["by"] == "claude" and start:
            total += max(0, t["at"] - start)
            start = None
    if o.get("startedAt") and o.get("endedAt") and o.get("runWhy") and len([t for t in o["turns"] if t["by"] == "me"]) == 1:
        total = max(0, o["endedAt"] - o["startedAt"])  # 예약·줄: 기다린 시간은 빼고 실제 실행 시간만
    return round(total / 60)


# ---------------------------------------------------------------- 브리핑·업무 기록
def build_activity():
    """업무 기록: 최근 커밋 + 지시 + 점검을 시간순으로."""
    code, out = sh(["git", "log", "-40", "--format=%ct\t%h\t%s"], timeout=30)
    items = []
    for line in out.splitlines():
        t, sha, msg = (line.split("\t", 2) + ["", ""])[:3]
        if t.isdigit():
            who = "claude"  # 커밋은 비서실장이 한다(설명 글자로 담당을 짐작하면 틀림)
            items.append({"at": int(t), "who": who, "kind": "commit", "text": msg, "ref": sha})
    for o in orders_view():
        for tr in o["turns"]:
            # 빈 보고(백그라운드 담당을 쓰면 마지막 result 가 빈 글로 한 번 더 옴, 2026-11-21)는 건너뛴다 — 한 줄 때문에 업무 기록 전체가 죽지 않게
            if tr["by"] == "system" or not str(tr.get("text") or "").strip():
                continue
            items.append({"at": tr["at"], "who": "captain" if tr["by"] == "me" else "claude", "kind": "order", "ref": o["id"],
                          "text": ("지시: " if tr["by"] == "me" else "보고: ") + tr["text"].strip().splitlines()[0][:120]})
    with JOB_LOCK:
        for j in JOBS.values():
            items.append({"at": j["startedAt"], "who": j.get("desk") or "claude", "kind": "job",
                          "text": f"{j['label']} {j.get('shop') or ''} · {({'ok': '통과', 'fail': '문제 있음'}).get(j['status'], '실행 중')}"})
    return sorted(items, key=lambda i: -i["at"])[:50]


def build_brief():
    """오늘 브리핑 3줄: 어제·오늘 한 일 / 기다리는 결재 / 남은 할 일·한도. 예약 작업 없이 화면을 열 때 계산한다."""
    since = time.time() - 36 * 3600
    code, out = sh(["git", "log", f"--since={int(since)}", "--format=%s"], timeout=30)
    msgs = [m for m in out.splitlines() if m.strip()]
    shops = sorted({m.group(1).strip() for s in msgs for m in [re.search(r"새 가게 ([^(]+)\(", s)] if m})
    line1 = f"최근 하루 반 동안 커밋 {len(msgs)}건" + (f" · 새 가게: {', '.join(shops)}" if shops else "") if msgs else "최근 하루 반 동안 커밋이 없습니다."
    ov = orders_view()
    wait = [o for o in ov if o["status"] == "done" and o.get("approval")]
    run = [o for o in ov if o["status"] in ("running", "stopping")]
    sched = sorted((o for o in ov if o["status"] == "scheduled"), key=lambda o: o["runAt"])
    line2 = (f"결재 기다림 {len(wait)}건: {wait[0]['approval'][:40]}" if wait else "결재 기다리는 일 없음") + (f" · 실행 중 {len(run)}건" if run else "") \
        + (f" · 예약 {len(sched)}건(다음 {datetime.fromtimestamp(sched[0]['runAt']).strftime('%H:%M')})" if sched else "")
    todo = sum(1 for l in read("docs/todo.md").splitlines() if re.match(r"^- \*\*", l))
    bars = cached("quota", 60, build_quota)["claude"]["bars"]
    worst = max((b["used"] for b in bars if not b["stale"]), default=None)
    line3 = f"남은 할 일 {todo}건 · Claude 한도 " + (f"{worst}% 사용" if worst is not None else "확인 불가(Claude 앱 입력창 아래에서 확인)")
    try:
        line4 = hr_line()
    except Exception:
        line4 = "인력: 읽기 실패(잠시 뒤 새로고침)"
    return {"lines": [line1, line2, line3, line4], "at": datetime.now().strftime("%H:%M")}


# ---------------------------------------------------------------- HTTP
MIME = {".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
        ".webp": "image/webp", ".svg": "image/svg+xml", ".ico": "image/x-icon",
        ".mp3": "audio/mpeg", ".wav": "audio/wav", ".ogg": "audio/ogg", ".mp4": "video/mp4",
        ".json": "application/json; charset=utf-8", ".xml": "application/xml; charset=utf-8", ".txt": "text/plain; charset=utf-8"}
ALLOWED_HOSTS = {f"127.0.0.1:{PORT}", f"localhost:{PORT}"}


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def guard(self):
        # 다른 사이트가 이 주소로 우회(DNS 리바인딩)하지 못하게 Host 를 확인한다
        if self.headers.get("Host", "") not in ALLOWED_HOSTS:
            self.send_error(403)
            return False
        return True

    def json(self, data, code=200):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    _ASSET_CACHE_EXTS = {
        ".webp", ".png", ".jpg", ".jpeg", ".gif", ".svg", ".ico",
        ".mp3", ".wav", ".ogg", ".mp4", ".woff", ".woff2",
    }

    def file(self, f, base):
        try:
            f = f.resolve()
            f.relative_to(base.resolve())  # 폴더 밖 파일은 거절
        except Exception:
            return self.send_error(404)
        if not f.is_file():
            return self.send_error(404)
        st = f.stat()
        ext = f.suffix.lower()
        etag = f'"{st.st_mtime_ns:x}-{st.st_size:x}"'
        cc = (
            "public, max-age=2592000, stale-while-revalidate=2592000"
            if ext in self._ASSET_CACHE_EXTS
            else "no-cache"
        )
        if self.headers.get("If-None-Match") == etag:
            self.send_response(304)
            self.send_header("ETag", etag)
            self.send_header("Cache-Control", cc)
            self.end_headers()
            return
        data = f.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", MIME.get(ext, "application/octet-stream"))
        self.send_header("Cache-Control", cc)
        self.send_header("ETag", etag)
        if f.name == "sw-office.js":
            self.send_header("Service-Worker-Allowed", "/")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if not self.guard():
            return
        u = urlparse(self.path)
        p = u.path
        if p == "/sw-office.js":
            return self.file(STATIC / "sw-office.js", STATIC)
        # 2026-11-29 캡틴 '본 화면에 적용': 첫 화면 = 새 화면(static/v2), 예전 화면은 /old 로 남김
        if p in ("/", "/index.html"):
            return self.file(STATIC / "v2" / "index.html", STATIC)
        if p in ("/old", "/old/"):
            return self.file(STATIC / "index.html", STATIC)
        if p.startswith("/static/"):
            return self.file(STATIC / p[len("/static/"):], STATIC)
        if p.startswith("/demo/"):
            return self.file(ROOT / "sales/img" / f"demo-{p[6:]}.jpg", ROOT / "sales/img")
        if p.startswith("/out/"):
            return self.file(OUT / p[5:], OUT)
        if p == "/api/stores":
            return self.json(cached("stores", 30, build_stores))
        if p == "/api/todo":
            st = cached("stores", 30, build_stores)["stores"]
            return self.json({"groups": build_todo(st)})
        if p == "/api/team":
            return self.json({**build_team(), "recent": cached("recent", 30, build_recent)})
        if p == "/api/visits":
            return self.json(cached("visits", 300, build_visits))
        if p == "/api/visits/today":
            d = (parse_qs(urlparse(self.path).query).get("date") or [""])[0]
            return self.json(visits.today(d if re.fullmatch(r"\d{4}-\d{2}-\d{2}", d) else None))
        if p == "/api/quota":
            return self.json(cached("quota", 60, build_quota))
        if p == "/api/rpg-exp":
            ef = OUT / "rpg_exp.json"
            try:
                cur = int(json.loads(ef.read_text("utf-8")).get("exp") or 0) if ef.exists() else 0
            except Exception:
                cur = 0
            return self.json({"exp": cur})
        if p == "/api/collector":
            return self.json(cached("collector", 3, build_collector))
        if p == "/api/jobs":
            with JOB_LOCK:
                jobs = sorted(JOBS.values(), key=lambda j: -j["startedAt"])
                return self.json({"jobs": [dict(j) for j in jobs]})
        if p == "/api/orders":
            return self.json({"orders": orders_view(), "ready": claude_exe() is not None, "vercel": bool(vercel_token()), "codeChanged": code_changed()})
        if p == "/api/talk":
            qs = parse_qs(u.query)
            frm = (qs.get("from") or ["0"])[0]
            return self.json(talk_view((qs.get("id") or [""])[0], int(frm) if frm.isdigit() else 0))
        if p == "/api/order/when":
            at, why = next_reset()
            return self.json({"at": at, "why": why} if at else {"error": why})
        if p == "/api/activity":
            return self.json({"items": build_activity()})
        if p == "/api/hr":
            return self.json(cached("hr", 120, build_hr))
        if p == "/api/brief":
            return self.json(build_brief())
        if p == "/api/usage":
            return self.json(build_usage())
        # 가게 만들기 (builder.py)
        if p == "/api/builder/meta":
            return self.json(builder.meta())
        if p == "/api/builder/draft":
            return self.json(builder.load((parse_qs(u.query).get("id") or [""])[0]))
        # 영업 탭 (sales.py)
        if p == "/api/sales":
            return self.json(sales.build_sales())
        # 수아 탭 (muse.py)
        if p == "/api/muse":
            return self.json(muse.state())
        # 알림 설정 상태 (notify.py)
        if p == "/api/notify":
            return self.json(notify.status())
        if p.startswith("/builder-img/"):  # /builder-img/<가게>/<사진>
            parts = p.split("/")
            if len(parts) == 4 and builder.SHOP_RE.match(parts[2]) and builder.IMG_RE.match(parts[3]):
                return self.file(builder.ddir(parts[2]) / "img" / parts[3], builder.base())
            return self.send_error(404)
        if p.startswith("/shop/"):  # 미리보기: restaurants/<가게>/ 파일(폴더 밖은 거절)
            parts = p.split("/", 3)
            if len(parts) >= 3 and SHOP_RE.match(parts[2]):
                rest = parts[3] if len(parts) == 4 and parts[3] else "index.html"
                return self.file(ROOT / "restaurants" / parts[2] / rest, ROOT / "restaurants" / parts[2])
            return self.send_error(404)
        return self.send_error(404)

    def builder_post(self, path, body):
        sid = str(body.get("id", ""))
        if path == "/api/builder/save":
            err = builder.save(sid, body.get("draft"))
            return self.json({"error": err} if err else {"ok": True}, 400 if err else 200)
        if path == "/api/builder/photo":
            err = builder.photo(sid, str(body.get("name", "")), str(body.get("data", "")))
            return self.json({"error": err} if err else {"ok": True}, 400 if err else 200)
        if path == "/api/builder/photo/delete":
            err = builder.photo_delete(sid, str(body.get("name", "")))
            return self.json({"error": err} if err else {"ok": True}, 400 if err else 200)
        if path == "/api/builder/translate":
            got, used, errs = builder.translate(body.get("items"), str(body.get("engine") or "auto"))
            return self.json({"result": got, "engine": used, "errors": errs})
        if path == "/api/builder/build":
            out, err = builder.build(sid)
            return self.json({"error": err} if err else {"ok": True, "out": out}, 400 if err else 200)
        if path == "/api/builder/finish":
            err = builder.finish(sid)
            return self.json({"error": err} if err else {"ok": True}, 400 if err else 200)
        if path == "/api/builder/commit":
            res, err = builder.commit(sid)
            return self.json({"error": err} if err else {"ok": True, **res}, 400 if err else 200)
        if path == "/api/builder/discard":
            err = builder.discard(sid)
            return self.json({"error": err} if err else {"ok": True}, 400 if err else 200)
        return self.send_error(404)

    def do_POST(self):
        if not self.guard():
            return
        # 다른 사이트의 폼 전송을 막으려고 직접 정한 머리글이 있어야만 받는다
        if self.headers.get("X-Dashboard") != "1":
            return self.send_error(403)
        # 가게 만들기는 사진(최대 4MB → base64 약 5.4MB)·초안(메뉴 수백 개)을 받는다. 그 밖은 예전처럼 1만 바이트
        cap = 6_000_000 if urlparse(self.path).path.startswith("/api/builder/") else 10000
        length = min(int(self.headers.get("Content-Length") or 0), cap)
        try:
            body = json.loads(self.rfile.read(length) or b"{}")
        except Exception:
            body = {}
        if urlparse(self.path).path == "/api/shutdown":
            # 끄기 버튼(2026-12-03 캡틴): 이 PC 입구(8899)에서만. 휴대폰 입구(RemoteHandler)로는 못 끈다
            if type(self) is not Handler:
                return self.send_error(403)
            self.json({"ok": True})
            threading.Timer(0.5, lambda: os._exit(0)).start()
            return
        if urlparse(self.path).path == "/api/rpg-exp":
            ef = OUT / "rpg_exp.json"
            try:
                cur = int(json.loads(ef.read_text("utf-8")).get("exp") or 0) if ef.exists() else 0
            except Exception:
                cur = 0
            inc = max(0, int(body.get("exp") or 0))
            merged = max(cur, inc)
            try:
                ef.parent.mkdir(parents=True, exist_ok=True)
                ef.write_text(json.dumps({"exp": merged}), encoding="utf-8")
            except Exception:
                pass
            return self.json({"exp": merged})
        if urlparse(self.path).path.startswith("/api/builder/"):
            return self.builder_post(urlparse(self.path).path, body)
        if urlparse(self.path).path == "/api/sales/draft":
            res, err = sales.make_draft(
                body.get("id", ""),
                str(body.get("situation") or "first"),
                str(body.get("ownerLang") or "ko"),
                str(body.get("ownerMsg") or ""),
            )
            return self.json({"error": err} if err else res, 400 if err else 200)
        if urlparse(self.path).path == "/api/sales/sent":
            res, err = sales.mark_sent(body.get("id", ""), str(body.get("action") or "sent"))
            return self.json({"error": err} if err else res, 400 if err else 200)
        if urlparse(self.path).path == "/api/muse/prompt":
            return self.json({"text": muse.make_prompt(str(body.get("folder") or "")[:80], str(body.get("kind") or "listing"))})
        if urlparse(self.path).path == "/api/muse/process":
            res, err = muse.process(str(body.get("id") or ""), str(body.get("path") or ""), str(body.get("folder") or "")[:80], str(body.get("kind") or "listing"))
            return self.json({"error": err} if err else res, 400 if err else 200)
        if urlparse(self.path).path == "/api/muse/order-text":
            t, err = muse.order_text(str(body.get("id") or "").strip().lower())
            return self.json({"error": err} if err else {"text": t}, 400 if err else 200)
        if urlparse(self.path).path == "/api/notify/setup":
            res, err = notify.setup(
                token=str(body.get("token") or ""),
                chat_id=str(body.get("chatId") or ""),
                enabled=bool(body.get("enabled", True)),
                dash_url=body.get("dashUrl"),
                send_test=bool(body.get("sendTest", True)),
            )
            return self.json({"error": err} if err else res, 400 if err else 200)
        if urlparse(self.path).path == "/api/notify/test":
            ok, err = notify.send_sync("🔔 Jinwoo 에이전트 테스트 알림", "휴대폰·PC 알림이 정상 연결되었습니다!")
            return self.json({"error": err} if not ok else {"ok": True, **notify.status()}, 400 if not ok else 200)
        if urlparse(self.path).path == "/api/collector/launch":
            err = launch_collector()
            _cache.pop("collector", None)
            return self.json({"error": err} if err else {"ok": True}, 400 if err else 200)
        if urlparse(self.path).path == "/api/run":
            job, err = start_job(body.get("tool"), body.get("shop"), str(body.get("desk", ""))[:20])
            if err:
                return self.json({"error": err}, 400)
            return self.json({"job": job})
        path = urlparse(self.path).path
        if path == "/api/visits/refresh":
            row = visits.refresh()
            return self.json({**visits.today(), "fresh": bool(row)})
        if path == "/api/deploy":
            err = start_deploy(str(body.get("id", "")))
            return self.json({"error": err} if err else {"ok": True}, 400 if err else 200)
        if path == "/api/order/close":
            err = close_order(str(body.get("id", "")))
            return self.json({"error": err} if err else {"ok": True}, 400 if err else 200)
        if path == "/api/order/seen":
            err = seen_order(str(body.get("id", "")))
            return self.json({"error": err} if err else {"ok": True}, 400 if err else 200)
        if path == "/api/order/open":
            if isinstance(self, RemoteHandler):
                return self.json({"error": "대화 창은 PC에서만 열 수 있어요"}, 400)
            err = open_order_terminal(str(body.get("id", "")))
            return self.json({"error": err} if err else {"ok": True}, 400 if err else 200)
        if path in ("/api/order", "/api/order/reply", "/api/order/stop"):
            via = "phone" if isinstance(self, RemoteHandler) else "pc"
            when = body.get("when") or None  # 예약: 'reset'(한도 풀리면) 또는 초 단위 시각
            if path == "/api/order" and not when and not body.get("asNew"):
                pend = pending_approvals()
                if pend:  # 결재 대기 중 → 화면이 먼저 '결재 답인지 새 지시인지' 묻게 한다(나-1)
                    return self.json({"error": "결재를 기다리는 지시가 있어요. 결재 답인지 새 지시인지 골라 주세요.", "pending": pend}, 409)
            if path == "/api/order":
                o, err = start_order(str(body.get("text", "")), via, when, bool(body.get("argon")))
            elif path == "/api/order/reply":
                o, err = reply_order(str(body.get("id", "")), str(body.get("text", "")), bool(body.get("approve")), when)
            else:
                o, err = None, stop_order(str(body.get("id", "")))
            return self.json({"error": err} if err else {"ok": True, "id": o and o["id"]}, 400 if err else 200)
        return self.send_error(404)


# ---------------------------------------------------------------- 휴대폰(Tailscale) 접속
# 이 PC의 Tailscale 주소(100.x)에만 따로 연다. 같은 와이파이·인터넷에서는 안 열린다.
# PIN은 사진 수집기(~/.qrmenu_photos/settings.json)의 것을 그대로 쓴다. 쿠키는 포트를 가리지 않아서
# 휴대폰이 수집기에 PIN을 넣었으면 대시보드도 바로 열린다. 수집기에서 PIN을 바꾸면 여기도 다시 넣어야 한다.
REMOTE_PORT = PORT + 1  # 8900
TAILSCALE_NET = ipaddress.ip_network("100.64.0.0/10")
PIN_FILE = HOME / ".qrmenu_photos" / "settings.json"
FAILS = {}  # ip → [틀린 횟수, 막힌 시각까지]


def pin_settings():
    try:
        return json.loads(PIN_FILE.read_text("utf-8"))
    except Exception:
        return {}


def pin_token(s):
    return hmac.new(s["secret"].encode(), s["pin_hash"].encode(), "sha256").hexdigest()


def tailscale_ips():
    ips = set()
    try:
        ips.update(socket.gethostbyname_ex(socket.gethostname())[2])
    except Exception:
        pass
    return sorted(ip for ip in ips if ipaddress.ip_address(ip) in TAILSCALE_NET)


PIN_PAGE = """<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Jinwoo 에이전트</title><link rel="manifest" href="/static/manifest.json"><meta name="theme-color" content="#F2552C">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Jinwoo">
<link rel="icon" type="image/png" href="/static/app-icon/favicon-64.png"><link rel="apple-touch-icon" href="/static/app-icon/apple-touch-icon.png">
<style>body{font-family:system-ui,sans-serif;background:#f3f4f6;margin:0;display:grid;place-items:center;min-height:100vh}
form{background:#fff;padding:24px;border-radius:14px;box-shadow:0 2px 12px #0001;width:min(320px,90vw)}h1{font-size:18px;margin:0 0 6px}
p{color:#666;font-size:13px;margin:0 0 14px}input,button{width:100%;box-sizing:border-box;font-size:18px;padding:10px;border-radius:8px}
input{border:1px solid #ccc;margin-bottom:10px;letter-spacing:4px;text-align:center}button{border:0;background:#2563eb;color:#fff}#e{color:#c00}</style>
<form method="post" action="/pin"><h1>Jinwoo 에이전트</h1><p>사진 수집기와 같은 PIN을 넣어 주세요.</p><input name="pin" type="password" inputmode="numeric" autocomplete="current-password" autofocus>
<button>열기</button><p id="e">{error}</p></form><script>
// 삼성 인터넷은 홈 화면 아이콘으로 열 때 예전 PIN 화면을 다시 불러오지 않고 보여 준다 → 이미 통과했으면 바로 첫 화면으로
function chk(){fetch('/api/jobs',{cache:'no-store'}).then(r=>{if(r.ok)location.replace('/')}).catch(()=>{})}
chk();addEventListener('pageshow',e=>{if(e.persisted)chk()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)chk()});
</script></html>"""
PIN_ERRORS = {"wrong": "PIN이 틀렸어요.", "blocked": "여러 번 틀려서 5분 동안 막혔어요.", "nopin": "사진 수집기 PC 화면에서 PIN을 먼저 정해 주세요."}


class RemoteHandler(Handler):
    """휴대폰용: Tailscale 주소에서 온 요청 + PIN 쿠키만 받는다."""

    def guard(self):
        ip = self.client_address[0]
        # 127.0.0.1 = tailscale serve(https 주소)가 넘겨준 폰 요청. 여기도 PIN은 똑같이 받는다(2026-11-27)
        if ipaddress.ip_address(ip) not in TAILSCALE_NET and not ipaddress.ip_address(ip).is_loopback:
            self.send_error(403)
            return False
        p = urlparse(self.path).path
        # 앱 아이콘·홈 화면 설정은 비밀이 아니고, 폰이 쿠키 없이 받아 가므로 PIN 없이 준다(2026-11-27)
        if self.command == "GET" and (p == "/static/manifest.json" or re.fullmatch(r"/static/app-icon/[\w.-]+\.png", p)):
            return True
        if self.authed():
            if self.command == "POST" and p == "/pin":  # 예전 PIN 화면에서 또 보낸 경우
                self.go("/")
                return False
            return True
        if self.command == "GET" and p in ("/", "/index.html"):
            err = PIN_ERRORS.get(urlparse(self.path).query.removeprefix("e="), "")
            self.html(PIN_PAGE.replace("{error}", err))
        elif self.command == "POST" and p == "/pin" and self.same_origin():
            self.check_pin(ip)
        else:
            self.json({"error": "PIN을 넣어 주세요."}, 401)
        return False

    def authed(self):
        s = pin_settings()
        m = re.search(r"(?:^|;\s*)qrpin=([0-9a-f]{64})", self.headers.get("Cookie") or "")
        return bool(s.get("pin_hash") and s.get("secret") and m) and hmac.compare_digest(m.group(1), pin_token(s))

    def same_origin(self):
        # 다른 사이트에서 이 양식을 보내지 못하게 (보통 양식 전송이라 X-Dashboard 머리글을 못 씀)
        origin = self.headers.get("Origin")
        # https 주소(tailscale serve, 2026-11-27 캡틴 다-1)로 열면 Origin이 https://로 온다
        host = self.headers.get("Host", "")
        return origin is None or origin in ("http://" + host, "https://" + host)

    def check_pin(self, ip):
        """보통 양식 전송 → 성공하면 쿠키를 주면서 첫 화면으로 보낸다(303).
        fetch 응답의 쿠키 + location.reload 방식은 삼성 인터넷 홈 화면 아이콘에서 안 열렸다(2026-10-27)."""
        n, until = FAILS.get(ip, [0, 0])
        if until > time.time():
            return self.go("/?e=blocked")
        s = pin_settings()
        if not s.get("pin_hash"):
            return self.go("/?e=nopin")
        body = self.rfile.read(min(int(self.headers.get("Content-Length") or 0), 200)).decode("utf-8", "replace")
        pin = (parse_qs(body).get("pin") or [""])[0]
        good = hashlib.pbkdf2_hmac("sha256", pin.encode(), s["salt"].encode(), 200_000).hex()
        if not hmac.compare_digest(good, s["pin_hash"]):
            n += 1
            FAILS[ip] = [0, time.time() + 300] if n >= 5 else [n, 0]
            return self.go("/?e=wrong")
        FAILS.pop(ip, None)
        self.go("/", f"qrpin={pin_token(s)}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax")

    def go(self, where, cookie=None):
        self.send_response(303)
        self.send_header("Location", where)
        self.send_header("Cache-Control", "no-store")
        if cookie:
            self.send_header("Set-Cookie", cookie)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def html(self, text):
        body = text.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


class OneServer(ThreadingHTTPServer):
    """윈도우에서 기본값(SO_REUSEADDR)이면 같은 포트에 서버가 두 개 켜져 요청이 아무 쪽으로나 간다(2026-11-23 분짜닥킴 건).
    두 번째로 켜면 포트를 못 잡고 실패하게 한다."""
    allow_reuse_address = False
    # 연결 대기 줄 기본값 5칸 → https(tailscale serve)는 사무실 그림 1,150장을 한꺼번에 요청해서
    # 600개 동시 시험에 124개가 끊김(폰 크롬 앱에서 캐릭터 그림이 빠져 사라짐, 2026-11-27). 넉넉히 늘림.
    request_queue_size = 1024


def start_remote():
    if not pin_settings().get("pin_hash"):
        print("휴대폰 접속 꺼짐: 사진 수집기에 PIN이 없음")
        return
    for ip in tailscale_ips():
        try:
            srv = OneServer((ip, REMOTE_PORT), RemoteHandler)
        except OSError as e:
            print(f"휴대폰 접속 실패({ip}:{REMOTE_PORT}): {e}")
            continue
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        print(f"휴대폰(Tailscale): http://{socket.gethostname().lower()}:{REMOTE_PORT}  또는 http://{ip}:{REMOTE_PORT}  (PIN은 사진 수집기와 같음)")
    # https 주소용 입구: tailscale 서비스는 PC 자기 Tailscale 주소로 못 붙어서(502) PC 안 주소로 받는다.
    # 'tailscale serve --https=443 http://127.0.0.1:8901' 이 여기로 보낸다(docs/dashboard.md 휴대폰 칸).
    try:
        srv = OneServer(("127.0.0.1", REMOTE_PORT + 1), RemoteHandler)
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        print(f"휴대폰(https 앱): https://<PC 이름>.<tailnet>.ts.net  → 127.0.0.1:{REMOTE_PORT + 1}")
    except OSError as e:
        print(f"https 입구 실패(127.0.0.1:{REMOTE_PORT + 1}): {e}")


if __name__ == "__main__":
    if not os.environ.get("DASH_NO_LOG"):  # 검은 창 출력도 out/server.log 에 남긴다(가-1)
        sys.stdout = _Tee(sys.stdout, OUT / "server.log")
        sys.stderr = _Tee(sys.stderr, OUT / "server.log")
    builder.init(__import__("__main__"))
    sales.init(__import__("__main__"))
    muse.init(__import__("__main__"))
    visits.init(__import__("__main__"))
    load_orders()
    threading.Thread(target=scheduler, daemon=True).start()
    try:
        srv = OneServer((HOST, PORT), Handler)
    except OSError:
        print(f"대시보드가 이미 켜져 있어요(http://{HOST}:{PORT}). 이 창은 닫아도 됩니다. 두 개가 같이 켜지면 한쪽이 만든 결과가 결재함에 안 보여요.")
        sys.exit(1)
    print(f"Jinwoo 에이전트(QR메뉴 대시보드): http://{HOST}:{PORT}  (이 PC에서만 열림, 끄려면 이 창을 닫거나 Ctrl+C)")
    if not os.environ.get("DASH_PORT"):  # 시험용 임시 포트에서는 휴대폰 접속·방문 자동 기록을 열지 않는다
        start_remote()
        visits.start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass

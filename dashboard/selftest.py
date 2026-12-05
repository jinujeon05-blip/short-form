"""대시보드 자기 점검 (2026-12-01 캡틴 가-1).

서버를 새 포트로 켜지 않고 server.py·muse.py 를 불러와, 화면이 쓰는 데이터를 한 번씩 만들어 본다.
하나라도 오류면 실패(종료 코드 1) → .git/hooks/pre-commit 이 dashboard/*.py·CLAUDE.md 커밋을 막는다.
왜: 서버 코드를 고치고 실제 흐름을 안 돌려 본 채 '끝'이라고 한 일이 되풀이됐다(2026-12-01 Pizza 4P's 제작 전 목록 누락 건).
화면 그림·버튼(JS)은 여기서 못 본다 — 그건 다시 켠 뒤 브라우저로 직접 본다.

사용: python dashboard/selftest.py
"""
import json
import os
import sys
import time
import traceback
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

import server as S  # noqa: E402  (불러오기만, 서버는 켜지 않음)
import muse as M    # noqa: E402

M.init(S)
fails, warns = [], []


def check(name, fn):
    t = time.time()
    try:
        r = fn()
        json.dumps(r, ensure_ascii=False, default=str)  # 화면으로 보낼 수 있는 모양인지
        print(f"  통과  {name} ({time.time() - t:.1f}초)")
        return r
    except Exception as e:
        fails.append(f"{name}: {type(e).__name__}: {e}")
        print(f"  실패  {name}: {type(e).__name__}: {e}")
        traceback.print_exc(limit=3)
        return None


def must(cond, msg):
    if not cond:
        raise AssertionError(msg)


print("대시보드 자기 점검")
S.load_orders()

stores = check("가게 현황(/api/stores)", lambda: S.build_stores())
if stores:
    must(stores.get("stores"), "가게가 0곳")
    check("할 일(/api/todo)", lambda: S.build_todo(stores["stores"]))


def team():
    t = S.build_team()
    s = json.dumps(t, ensure_ascii=False)
    for who in ("finder", "menu-reader", "polisher", "designer", "reviewer"):
        must(who in s, f"CLAUDE.md 5장 담당 표에서 {who} 를 못 읽음")
    return t


check("팀(/api/team, CLAUDE.md 5장)", team)
check("최근 커밋(/api/team recent)", S.build_recent)
check("한도(/api/quota)", S.build_quota)
check("결재함(/api/orders)", S.orders_view)
check("사용량(/api/usage)", S.build_usage)
check("업무 기록(/api/activity)", S.build_activity)
check("브리핑(/api/brief)", S.build_brief)


def muse_state():
    st = M.state()
    must(isinstance(st.get("pendingFolders"), list), "제작 전 목록이 목록 모양이 아님")
    # 폴더↔가게 짝(tools/drive-map.json): 짝의 가게 폴더가 실제로 있고, 한 가게id 가 두 폴더(두 지점)에 걸리지 않는다(2026-12-03 족발신선생 서호점 건)
    dm = M.drive_map()
    must(dm, "tools/drive-map.json 을 못 읽음")
    miss = [f"{f}→{i}" for f, i in dm.items() if not (S.ROOT / "restaurants" / i).is_dir()]
    if miss:
        warns.append(f"drive-map 짝의 가게 폴더가 없음: {miss[:5]}")
    seen = {}
    for f, i in dm.items():
        seen.setdefault(i, []).append(f)
    dup = {i: fs for i, fs in seen.items() if len(fs) > 1}
    must(not dup, f"한 가게id 가 드라이브 폴더 여러 개와 짝(다른 지점을 같은 가게로 봄): {dup}")
    # 이름이 비슷해도(체인 다른 지점) 짝이 없으면 제작 전으로 떠야 한다
    fake = "족발신선생 시험지점(selftest)"
    sim = M.similar_stores(fake)
    must(any(i == "jokbal" for i, _ in sim), "비슷한 가게 찾기가 족발신선생 박닌점을 못 찾음")
    return st


muse = check("수아 제작 전 목록(/api/muse)", muse_state)


def order_cmd():
    a = S.order_args({"id": "selftest"}, "테스트 수아 초안으로 가게 찾기용 새 메뉴판 만들어줘", "claude")
    must("--settings" in a and "--disable-slash-commands" in a, "수아 지시에 CLAUDE.md 빼기 설정이 안 붙음")
    sp = a[a.index("--append-system-prompt") + 1]
    must(S.MUSE_BASE in sp and "배포준비:" in sp and "결재:" in sp, "수아 지시 규칙(MUSE_BASE)이 안 붙음")
    cfg = json.loads(Path(a[a.index("--settings") + 1]).read_text(encoding="utf-8"))
    must(any(p.endswith("/CLAUDE.md") for p in cfg.get("claudeMdExcludes", [])), "CLAUDE.md 빼기 설정 파일이 이상함")
    must(cfg.get("env", {}).get("CLAUDE_CODE_DISABLE_BACKGROUND_TASKS") == "1", "수아 지시 담당이 뒤에서 돎(기다리는 빈 차례 — 2026-12-05 Sakura)")
    dn = a[a.index("--disallowedTools") + 1:]
    must(all(t in dn for t in ("ListAgents", "SendMessage", "ToolSearch")), "수아 지시에 담당 목록·메시지 도구가 안 막힘")
    b = S.order_args({"id": "selftest2"}, "진미 메뉴 가격 고쳐줘", "claude")
    must("--settings" not in b and S.ORDER_RULES in b[b.index("--append-system-prompt") + 1], "일반 지시가 수아 방식으로 돎")
    r = S.order_args({"id": "selftest3", "muse": True, "sessionId": "x"}, "1번으로 해", "claude")
    must("--settings" in r and "--resume" in r, "결재함에서 이어 한 수아 지시가 수아 방식이 아님")
    return len(a)


check("지시 실행 명령(수아·일반·이어 하기)", order_cmd)
if not S.claude_exe():
    warns.append("Claude Code 실행 파일을 못 찾음 — 지시 실행이 안 됨")

# 제작 전 목록 감시: 지난번에 있던 폴더가 사라졌는데 새로 만든 가게가 없으면 경고(막지는 않음)
if muse is not None:
    last_p = HERE / "out" / "pending-last.json"
    ids_now = sorted(p.name for p in (S.ROOT / "restaurants").iterdir() if p.is_dir())
    cur = muse["pendingFolders"]
    try:
        last = json.loads(last_p.read_text(encoding="utf-8"))
    except Exception:
        last = None
    if last:
        gone = [f for f in last.get("pending", []) if f not in cur]
        new_ids = [i for i in ids_now if i not in set(last.get("ids", []))]
        if len(gone) > len(new_ids):
            warns.append(f"제작 전 목록에서 빠진 폴더 {gone} — 새로 만든 가게는 {new_ids or '없음'}. 잘못 '만든 가게'로 판단했는지 확인")
    last_p.parent.mkdir(exist_ok=True)
    last_p.write_text(json.dumps({"at": time.strftime("%Y-%m-%d %H:%M"), "pending": cur, "ids": ids_now}, ensure_ascii=False), encoding="utf-8")
    print(f"  제작 전 목록 {len(cur)}곳: {', '.join(cur)}")

for w in warns:
    print(f"  경고  {w}")
if fails:
    print(f"\n실패 {len(fails)}개 — 고친 뒤 다시 커밋하세요:\n- " + "\n- ".join(fails))
    sys.exit(1)
print("\n통과 — 다시 켠 뒤 화면(버튼·그림)은 브라우저로 직접 보고 '끝'이라고 한다.")

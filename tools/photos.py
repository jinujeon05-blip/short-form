#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""가게 사진 준비 (2026-10-29). 담당이 파일 쓰기 명령 없이 한 줄로 부르게 만든 도구.

  python tools/photos.py sheet  <사진폴더> <출력.jpg>   — 모든 사진(jpg·png·webp)을 번호 붙인 모음 이미지 한 장으로 (finder)
  python tools/photos.py shrink <사진폴더> <출력폴더>    — menu_*.* 를 긴 변 1600px jpg로 줄여 복사 (안티그래비티에 넘길 때)
  python tools/photos.py prep   <가게id> <드라이브 폴더 이름>  — 새 가게 준비를 한 번에(2026-11-11, 토큰 줄이기):
        드라이브 G:/내 드라이브/QR메뉴판/<폴더> 사진을 .scratch/<가게id>/src 로 복사 → 모음 이미지 sheet.jpg → 메뉴판 줄이기 menus/
        → 가게 정보(이름·주소·전화·영업시간·지도·메모)와 사진별 정보(가게 계정이 올린 것·최신 순서), 같은 가게가 이미 있는지, agy 명령 묶음을 보여 준다
  python tools/photos.py menusheet <가게id> [4]  — 메뉴판 사진을 4장씩 1장으로(.scratch/<가게id>/menusheets, 가격 대조 담당용, 2026-12-01)
  python tools/photos.py pick <가게id> [번호=메뉴 이름 ... 번호=sign] — sheet.jpg 번호로 640×480 자르기·저장·설정 연결 한 번에(finder, 2026-12-01)
        --add 를 붙이면 있는 요리 사진(수아 대표 사진)을 지우지 않고 뒤에 붙인다. 간판(=sign)만 고르면 요리 사진은 그대로.
  python tools/photos.py gallery <가게id> — 수아 HTML 의 대표 사진(GALLERY)을 그대로 요리 사진으로(muse-build 1단계가 부름, 2026-12-01 캡틴 가-1)
  python tools/photos.py dishsheet <가게id> — 메뉴판에 들어간 요리 사진 전부를 '메뉴 이름'을 붙여 한 장으로(.scratch/<가게id>/dishsheet.jpg)
        reviewer 가 사진↔메뉴 짝을 이 한 장으로 본다(muse-build --apply 가 부름, 2026-12-05 캡틴 가-1·Sakura Sushi)

안티그래비티(agy)는 사진이 크거나 한 번에 많으면 실패한다(2026-10-29 토정삼계탕: 10장 → 400 오류, 큰 사진 → 스스로 명령을 돌리려다 거절).
그래서 줄인 사진을 한 번에 5장 이하로 넘긴다.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageOps

EXT = {".jpg", ".jpeg", ".png", ".webp"}


def photos(src):
    return sorted(p for p in Path(src).iterdir() if p.suffix.lower() in EXT)


def sheet(src, out, cell=240, cols=6):
    items = photos(src)
    if not items:
        sys.exit("사진이 없음: " + src)
    rows = (len(items) + cols - 1) // cols
    canvas = Image.new("RGB", (cols * cell, rows * (cell + 22)), "white")
    draw = ImageDraw.Draw(canvas)
    for i, p in enumerate(items):
        try:
            im = ImageOps.exif_transpose(Image.open(p)).convert("RGB")
        except Exception:
            continue
        im.thumbnail((cell - 6, cell - 6))
        x, y = (i % cols) * cell, (i // cols) * (cell + 22)
        canvas.paste(im, (x + (cell - im.width) // 2, y + 3))
        draw.text((x + 4, y + cell + 4), f"{i + 1}. {p.name}"[:34], fill="black")
    Path(out).parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out, quality=82)
    print(f"모음 이미지 {out} ({len(items)}장)")
    for i, p in enumerate(items):
        print(f"{i + 1}. {p.name}")


def shrink(src, dst, size=1600):
    Path(dst).mkdir(parents=True, exist_ok=True)
    n = 0
    for p in photos(src):
        if not p.name.lower().startswith("menu"):
            continue
        im = ImageOps.exif_transpose(Image.open(p)).convert("RGB")
        im.thumbnail((size, size))
        im.save(Path(dst) / (p.stem + ".jpg"), quality=85)
        n += 1
    print(f"메뉴판 {n}장을 {dst} 에 긴 변 {size}px로 줄임 — agy 에는 한 번에 5장 이하로 넘긴다")


DRIVE = Path("G:/내 드라이브/QR메뉴판")


def prep(shop, folder):
    import json, re, shutil
    root = Path(__file__).resolve().parent.parent
    src = DRIVE / folder
    if not src.is_dir():
        near = [p.name for p in DRIVE.iterdir() if p.is_dir() and (folder[:2] in p.name)][:10] if DRIVE.is_dir() else []
        sys.exit(f"드라이브 폴더가 없음: {src} · 비슷한 이름: {near}")
    if not re.fullmatch(r"[a-z0-9]{2,40}", shop):
        sys.exit(f"멈춤: 가게id '{shop}' — 영문 소문자·숫자만 써요(하이픈 - 금지, 예: jokbalseoho). 다른 도구·서버가 하이픈 id 를 받지 않아요.")
    # 폴더↔가게 짝 기록(tools/drive-map.json, 2026-12-03 캡틴 가-1 족발신선생 서호점 건).
    # 이 가게id 가 이미 다른 드라이브 폴더(= 다른 지점)와 짝이면 멈춘다 — 체인 지점은 id 에 지점을 붙인다(jokbalseoho, 하이픈 금지).
    mp = root / "tools" / "drive-map.json"
    dmap = json.loads(mp.read_text(encoding="utf-8")) if mp.exists() else {}
    other = [f for f, s in dmap.items() if s == shop and f != folder]
    if other:
        sys.exit(f"멈춤: 가게id '{shop}' 는 이미 드라이브 폴더 '{other[0]}' 의 가게예요. "
                 f"같은 체인의 다른 지점이면 '{shop}<지점 영어>'(하이픈 없이, 예: jokbalseoho)처럼 새 id 를 쓰세요. "
                 f"같은 가게를 다시 만드는 거면 tools/drive-map.json 에서 그 줄을 고친 뒤 다시.")
    if dmap.get(folder) not in (None, shop) and (root / "restaurants" / dmap[folder]).exists():
        sys.exit(f"멈춤: 드라이브 폴더 '{folder}' 는 이미 가게 '{dmap[folder]}' 로 만들어졌어요. 새로 만들려면 tools/drive-map.json 의 그 줄을 먼저 고치세요.")
    if dmap.get(folder) != shop:
        dmap[folder] = shop
        mp.write_text(json.dumps(dict(sorted(dmap.items())), ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
        print(f"■ 폴더 짝 기록: '{folder}' → {shop} (tools/drive-map.json, 커밋에 같이 넣는다)")
    if (root / "restaurants" / shop).exists():
        print(f"※ restaurants/{shop} 가 이미 있음 — 새로 만들지 말고 확인")
    work = root / ".scratch" / shop
    dst = work / "src"
    dst.mkdir(parents=True, exist_ok=True)
    n = 0
    for p in photos(src):
        if p.name.lower().startswith("debug"):
            continue
        if not (dst / p.name).exists():
            shutil.copy2(p, dst / p.name)
        n += 1
    print(f"사진 {n}장 → .scratch/{shop}/src")

    info = {}
    if (src / "store_info.json").exists():
        info = json.loads((src / "store_info.json").read_text(encoding="utf-8"))
    st = info.get("store") or {}
    print("■ 가게 정보(수집기)")
    for k, v in st.items():
        if v not in (None, "", [], {}):
            print(f"  {k}: {str(v)[:400]}")
    print(f"  memo: {info.get('memo') or '-'} · 수집 {info.get('collected_at', '?')} · 사진 수 {info.get('counts')}")
    own = [p["file"] for p in info.get("photos", []) if p.get("owner")]
    new = sorted((p["latest_rank"], p["file"]) for p in info.get("photos", []) if p.get("latest_rank"))
    print(f"  가게 계정이 올린 사진: {' '.join(own) if own else '없음'}")
    print(f"  최신 순서(앞이 최근): {' '.join(f for _, f in new[:15]) if new else '정보 없음'}")

    # 같은 가게가 이미 있는지 (이름 앞부분·전화번호)
    name = str(st.get("name") or folder)
    keys = {name.split()[0], folder.split()[0], re.sub(r"\D", "", str(st.get("phone") or ""))[-7:]} - {""}
    hits = []
    for f in ("docs/stores.md", "docs/todo.md"):
        for i, line in enumerate((root / f).read_text(encoding="utf-8").splitlines(), 1):
            if any(k in line.replace(" ", "") or k in line for k in keys):
                hits.append(f"  {f}:{i}: {line[:160]}")
    print("■ 이미 있는 가게인지: " + ("있음 ↓" if hits else "기록에 없음(새 가게)"))
    for h in hits[:8]:
        print(h)

    print("■ 모음 이미지")
    sheet(str(dst), str(work / "sheet.jpg"))
    shrink(str(dst), str(work / "menus"))
    menus = sorted(p.name for p in (work / "menus").iterdir())
    print("■ 메뉴판 읽기 명령(한 번에 5장 이하, 한 메시지에서 같이 실행)")
    for i in range(0, len(menus), 5):
        print(f'  cd .scratch/{shop}/menus && agy --mode plan -p "명령(command·터미널) 도구는 절대 쓰지 말고, 파일 보기 도구로만 {" ".join(menus[i:i + 5])} 를 읽어 메뉴 표(분류 | 한국어 이름 | 원문 | 가격 | 근거 사진)를 만들어 줘. 모르는 글자는 ?로. 답은 한국어로"')
    if not menus:
        print("  메뉴판 사진(menu_*)이 없음 — 모음 이미지에서 메뉴판을 찾아 본다")


ROOT = Path(__file__).resolve().parent.parent


def menusheet(shop, per="4"):
    """메뉴판 사진(.scratch/<가게>/menus)을 per 장씩 1장으로 모은다 → .scratch/<가게>/menusheets/ms01.jpg ...
    왜(2026-12-01 캡틴 가-2, 피자 4P's 213만 건): 감찰관 한도 때 reviewer 가 메뉴판 42장을 한 장씩 12번에 나눠 열어
    왕복마다 앞 사진을 다 다시 읽었다(63만). 모음 사진을 한 메시지에서 전부 열면 2~3번 왕복으로 끝난다."""
    per = int(per)
    src = ROOT / ".scratch" / shop / "menus"
    if not src.is_dir():
        sys.exit(f"메뉴판 폴더가 없음: {src} (먼저 photos.py prep)")
    items = photos(src)
    out = ROOT / ".scratch" / shop / "menusheets"
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob("ms*.jpg"):
        old.unlink()
    cols = 2 if per >= 2 else 1
    rows = (per + cols - 1) // cols
    W = 1568  # 사진 읽기 쪽이 긴 변 약 1568px 로 줄이므로 그 크기에 맞춘다
    cw, ch = W // cols, W // rows if rows > 1 else W
    names = []
    for s in range(0, len(items), per):
        group = items[s:s + per]
        canvas = Image.new("RGB", (cols * cw, rows * ch), "white")
        draw = ImageDraw.Draw(canvas)
        for j, p in enumerate(group):
            im = ImageOps.exif_transpose(Image.open(p)).convert("RGB")
            im.thumbnail((cw - 4, ch - 26))
            x, y = (j % cols) * cw, (j // cols) * ch
            canvas.paste(im, (x + (cw - im.width) // 2, y + 24))
            draw.rectangle([x, y, x + cw - 1, y + 22], fill="black")
            draw.text((x + 6, y + 5), p.name, fill="yellow")
        name = f"ms{s // per + 1:02d}.jpg"
        canvas.save(out / name, quality=88)
        names.append(name)
    print(f"메뉴판 {len(items)}장 → 모음 {len(names)}장: .scratch/{shop}/menusheets/ ({' '.join(names)}) — 한 메시지에서 전부 같이 연다")


def pick(shop, pairs):
    """finder 가 모음 이미지(sheet.jpg) 번호만 정하면 자르기·저장·설정 연결을 한 번에 한다(2026-12-01 캡틴 가-2).
      python tools/photos.py pick <가게id>                      — 메뉴 한국어 이름 목록만 보여 줌
      python tools/photos.py pick <가게id> 14=부라타 샐러드 피자 19=부라타 파마햄 피자 3=sign
    번호는 sheet.jpg 의 번호(파일 이름 food_14 도 됨). =sign 은 간판(img/sign.jpg). 요리는 dish1, dish2 ... 순서로
    640×480 가운데 자르기 → 끝에 muse-photo.mjs 로 설정 photo 칸 연결(메뉴 이름이 틀리면 거기서 멈춘다)."""
    import json
    add = "--add" in pairs
    pairs = [a for a in pairs if a != "--add"]
    work = ROOT / ".scratch" / shop
    items = photos(work / "src")
    if not items:
        sys.exit(f"사진이 없음: {work / 'src'} (먼저 photos.py prep)")
    if not pairs:
        data = json.loads((work / "muse_data.json").read_text(encoding="utf-8"))
        for c in data["MENU"]:
            print(f"## {c.get('ko')}: " + " · ".join(i["ko"] for i in c["items"]))
        return
    img = ROOT / "restaurants" / shop / "img"
    if not img.is_dir():
        sys.exit(f"가게 사진 폴더가 없음: {img}")
    menu_names = {i["ko"] for c in json.loads((work / "muse_data.json").read_text(encoding="utf-8"))["MENU"] for i in c["items"]}
    gal = json.loads((work / "muse_data.json").read_text(encoding="utf-8")).get("GALLERY") or []
    if gal and not add and any(x.split("=", 1)[-1].strip().lower() != "sign" for x in pairs):
        sys.exit(f"멈춤: 수아 사진 {len(gal)}장이 이미 요리 사진이다 — 바꾸거나 빼지 않는다(2026-12-01 캡틴 가-1). 더하려면 --add 를 붙인다.")
    plan, bad = [], []
    for a in pairs:
        if "=" not in a:
            bad.append(f"'번호=메뉴 이름' 모양이 아님: {a}")
            continue
        k, name = a.split("=", 1)
        k, name = k.strip(), name.strip()
        if k.isdigit():
            n = int(k)
            p = items[n - 1] if 1 <= n <= len(items) else None
        else:
            p = next((x for x in items if x.stem == k or x.name == k), None)
        if p is None:
            bad.append(f"사진 없음: {k} (sheet.jpg 는 1~{len(items)}번)")
            continue
        if name.lower() != "sign" and name not in menu_names:
            near = [m for m in menu_names if name[:2] in m][:4]
            bad.append(f"메뉴 이름 없음: \"{name}\" (비슷한 것: {', '.join(near) or '없음'} · 전체 목록은 photos.py pick {shop})")
            continue
        plan.append((p, name))
    if bad:  # 파일을 하나도 쓰기 전에 멈춘다
        sys.exit("멈춤:\n" + "\n".join(bad))
    save(shop, plan, add)


def save(shop, plan, add=False):
    """plan = [(사진 경로, 메뉴 한국어 이름 | 'sign')] → 640×480 자르기·저장·muse-photo 연결.
    요리가 하나라도 있고 add 가 아니면 예전 dish*.jpg·photo 연결을 지우고 dish1 부터 새로 쓴다.
    add(=pick --add) 이거나 간판만 고를 때는 있는 요리 사진(수아 대표 사진)을 그대로 두고 뒤 번호로 붙인다."""
    import json, subprocess
    img = ROOT / "restaurants" / shop / "img"
    dishes = [x for x in plan if x[1].lower() != "sign"]
    if dishes and not add:
        for old in img.glob("dish*.jpg"):
            old.unlink()
        cfgf = ROOT / "tools" / "muse-config" / f"{shop}.json"
        if cfgf.exists():  # 예전 연결을 비우고 새로 연결한다(지운 dish 를 가리키지 않게)
            cfg = json.loads(cfgf.read_text(encoding="utf-8"))
            cfg["photo"] = {}
            cfgf.write_text(json.dumps(cfg, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    links = []
    n = max([int(p.stem[4:]) for p in img.glob("dish*.jpg") if p.stem[4:].isdigit()] or [0])
    for p, name in plan:
        im = ImageOps.exif_transpose(Image.open(p)).convert("RGB")
        out = ImageOps.fit(im, (640, 480), method=Image.LANCZOS, centering=(0.5, 0.5))
        if name.lower() == "sign":
            out.save(img / "sign.jpg", quality=92)
            print(f"간판: {p.name} → img/sign.jpg")
            continue
        n += 1
        out.save(img / f"dish{n}.jpg", quality=92)
        links.append(f"{name}=dish{n}")
        print(f"요리: {p.name} → img/dish{n}.jpg ({name})")
    if links:
        r = subprocess.run(["node", "tools/muse-photo.mjs", shop, *links], cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
        print((r.stdout + r.stderr).strip())
        if r.returncode:
            sys.exit(1)


def _norm(n):
    import re
    return re.sub(r"[\s()（）·・,./\-]", "", n).lower()


def gallery(shop):
    """수아 사진(muse-extract 가 푼 .scratch/<가게>/gallery/)을 그대로 요리 사진으로 쓴다(2026-12-01 캡틴 가-1, Olive & Basil·Maii Bistro 건).
    캡틴이 수아에게 고른 사진이라 finder 가 다시 고르지 않는다. 장수 제한 없음(전부 씀).
    메뉴 이름이 수아 MENU 와 글자까지 같지 않으면 띄어쓰기·괄호를 빼고 다시 맞춘다. 그래도 없으면 멈춘다(빼고 넘어가지 않음).
    4장 미만이면 finder 가 photos.py pick <가게> --add 로 더한다."""
    import json
    work = ROOT / ".scratch" / shop
    data = json.loads((work / "muse_data.json").read_text(encoding="utf-8"))
    names = [i["ko"] for c in data["MENU"] for i in c["items"]]
    by_norm = {}
    for n in names:
        by_norm.setdefault(_norm(n), n)
    plan, seen, bad = [], set(), []
    for g in data.get("GALLERY") or []:
        p = work / "gallery" / g["file"]
        ko = g["ko"] if g["ko"] in names else by_norm.get(_norm(g["ko"]))
        if not ko:
            near = [m for m in names if _norm(g["ko"])[:3] and _norm(g["ko"])[:3] in _norm(m)][:4]
            bad.append(f"수아 사진 '{g['ko']}' — 메뉴 이름에 없음 (비슷한 것: {', '.join(near) or '없음'})")
        elif not p.exists():
            bad.append(f"수아 사진 파일 없음: {p}")
        elif ko not in seen:
            seen.add(ko)
            plan.append((p, ko))
    if bad:
        sys.exit("멈춤: 수아 사진을 메뉴에 붙이지 못함 — 빼고 넘어가지 않는다. 설정이 아니라 수아 이름을 MENU 이름에 맞춰 muse_data.json 의 GALLERY ko 를 고친 뒤 다시:\n" + "\n".join(bad))
    if not plan:
        print("수아 사진 0장 — finder 가 sheet.jpg 에서 고른다")
        return
    save(shop, plan)
    print(f"수아 사진 {len(plan)}장 사용(전부)" + ("" if len(plan) >= 4 else f" — 4장 미만: finder 가 pick {shop} --add 로 {4 - len(plan)}장 이상 더"))


def _font(size):
    from PIL import ImageFont
    for f in ("C:/Windows/Fonts/malgun.ttf", "/usr/share/fonts/truetype/nanum/NanumGothic.ttf"):
        if Path(f).exists():
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def dishsheet(shop, cols=3, w=320, h=240):
    """메뉴판에 들어간 요리 사진(설정 photo: 메뉴 이름 → dishN)을 메뉴 이름과 함께 한 장으로.
    사진 4~9장을 reviewer 가 한 장으로 대조한다(사진마다 열면 장당 왕복·토큰이 는다, 2026-12-05 Sakura Sushi 이미지 10장 건)."""
    import json
    cfg = json.loads((ROOT / "tools" / "muse-config" / f"{shop}.json").read_text(encoding="utf-8"))
    items = [(ko, ROOT / "restaurants" / shop / "img" / f"{v}.jpg") for ko, v in (cfg.get("photo") or {}).items()]
    items = [(ko, p) for ko, p in items if p.exists()]
    if not items:
        print("요리 사진 없음 — dishsheet 건너뜀")
        return
    rows = (len(items) + cols - 1) // cols
    lab = 30
    canvas = Image.new("RGB", (cols * w, rows * (h + lab)), "white")
    draw, font = ImageDraw.Draw(canvas), _font(20)
    for i, (ko, p) in enumerate(items):
        im = ImageOps.exif_transpose(Image.open(p)).convert("RGB")
        im.thumbnail((w - 6, h - 6))
        x, y = (i % cols) * w, (i // cols) * (h + lab)
        canvas.paste(im, (x + (w - im.width) // 2, y + 3))
        draw.text((x + 6, y + h + 2), f"{i + 1}. {ko}"[:22], fill="black", font=font)
    out = ROOT / ".scratch" / shop / "dishsheet.jpg"
    out.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out, quality=82)
    print(f"요리 사진 {len(items)}장 → .scratch/{shop}/dishsheet.jpg (메뉴 이름 붙임)")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace"); sys.stderr.reconfigure(encoding="utf-8", errors="replace")  # 창 없는 실행(cp949)에서 한글 출력으로 죽던 것(2026-10-29 구미관)
    a = sys.argv[1:]
    if a[:1] == ["pick"] and len(a) >= 2:
        pick(a[1], a[2:])
    elif a[:1] == ["gallery"] and len(a) == 2:
        gallery(a[1])
    elif a[:1] == ["dishsheet"] and len(a) == 2:
        dishsheet(a[1])
    elif a[:1] == ["menusheet"] and len(a) in (2, 3):
        menusheet(*a[1:])
    elif len(a) == 3 and a[0] in ("sheet", "shrink", "prep"):
        {"sheet": sheet, "shrink": shrink, "prep": prep}[a[0]](a[1], a[2])
    else:
        sys.exit(__doc__)

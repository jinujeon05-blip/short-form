# 뮤즈(수아)와 같이 가게 만들기 — 시험 기록과 따라 하는 순서 (2026-11-29, 목향)

> 새 세션이 **수아(뮤즈 AI)와 처음부터 협업**해 가게를 만들 때 읽는다. 규칙은 `CLAUDE.md`가 우선, 수아에게 준 규칙 요약은 `docs/muse-rules.md`.
> 이 문서는 목향 한 곳을 끝까지(제작→검수→등록→배포) 해 본 결과다. **사실로 확인한 것과 미확인을 나눠 적었다.**
> 2026-12-01 협업 개선(수아 대표 사진 그대로·가격 `?` → 가격 문의) 정리와 결과: `docs/muse-collab-1201.md`.

## 1. 수아가 누구고 어디 있나 (확인한 것)
- 뮤즈 = `https://muse.ai/` 채팅 화면의 AI 비서 '수아'. 캡틴이 **앱 안 브라우저 창**(`mcp__Claude_Browser__*`)에 로그인해 열어 둔다. 탭 이름 "Chat — 수아". (Chrome 확장은 이날 연결이 안 됐다.)
- 수아는 **구글 드라이브가 연결돼 있어** `QR메뉴판/<가게>/` 폴더의 수집기 사진을 직접 읽는다. 사진 86장·메뉴판 31장을 읽고 메뉴 109개로 정리, 가마솥 구조 HTML까지 스스로 만들었다.
- 결과물은 캡틴이 내려받아 `C:\Users\sia66\Downloads\<가게>_메뉴판.html`로 저장해 줬다. **수아 채팅에 메시지를 보내는 것은 '사용자 대신 발송'이라 보내기 전에 문구를 캡틴에게 보여 주고 허락받는다.** 로그인·허용 창은 캡틴이 직접 한다.
- 미확인: 수아의 API·명령줄 연결, 사용량 한도, 요금(캡틴은 무료로 쓰는 중). 자동 연결은 못 만들었다 — **드라이브 폴더 + 내려받은 HTML 파일**로 주고받는다.

## 2. 수아 결과물의 모양 (목향_메뉴판.html, 2MB)
- 파일 하나에 사진 20장이 base64로 박혀 있다. 표준 구조(`index.html`+`menu.js`+`img/`)가 아니다 → **그대로 배포하지 않는다.**
- 데이터는 `<script>` 안 `const MENU`(분류별 `{ko,en,vi,zh,ja,note,items[{ko,en,vi,zh,ja,price}]}`)·`PHOTO_MAP`·`BADGES`·`I18N`. 이 `MENU`가 쓸 만하다(5개 언어·가격 포함).
- 표준 밖 요소가 있다: 고정 탭 바 말고도 '담기' 버튼·장바구니 막대·별점 ★·가마솥밥 태그. 글꼴·색도 표준과 다르다. → 화면은 버리고 데이터만 쓴다.

## 3. 따라 하는 순서 (목향에서 실제로 한 것)
1. 캡틴에게 먼저 묻는다: 정식인가, 가게 찾기용인가? (목향은 찾기용. 수아 채팅에 "가게 찾기용으로 만들어줘"라고 돼 있었다.)
2. 준비: `python tools/photos.py prep <가게id> "<드라이브 폴더 이름>"` (사진 복사·모음 이미지·가게 정보). 모음 이미지 `.scratch/<가게id>/sheet.jpg`로 사진을 본다. **모음 이미지의 번호는 사진 아래 글씨이니, 고른 사진은 잘라 낸 뒤 다시 열어 눈으로 확인한다**(목향에서 양갈비·장어 번호를 한 줄씩 잘못 읽어 엉뚱한 사진이 들어갔다가 고침).
3. 수아 HTML에서 데이터 뽑기 — **이제는 `node tools/muse-extract.mjs <가게id> <html 경로>` 한 줄**(7장). 아래 파이썬은 예전 방식:
   ```python
   import re, json
   s = open(r'C:\Users\sia66\Downloads\<가게>_메뉴판.html', encoding='utf-8').read()
   def grab(n): return json.loads(re.search(r'const '+n+r' = (\{.*?\}|\[.*?\]);\n', s, re.S).group(1))
   json.dump({'MENU':grab('MENU'),'PHOTO_MAP':grab('PHOTO_MAP'),'BADGES':grab('BADGES')}, open(r'.scratch\<가게id>\muse_data.json','w',encoding='utf-8'), ensure_ascii=False)
   ```
4. `node tools/new-shop.mjs <가게id> listing sign`(로고가 따로 없으면 sign. 간판 사진은 세로면 16:9로 간판 글씨 부분만 잘라 `img/sign.jpg`).
5. 변환: `tools/muse-to-menu.mjs`의 가게별 부분(CAT·NOTE·FIX·SET_DESC·PHOTO·머리말 phone/address/hours)을 고치고 `node tools/muse-to-menu.mjs <가게id>`. 같은 메뉴의 S/L 줄은 `sizes`로 합친다. `/1인` 가격은 `unit: "/1P"`.
6. 요리 사진 4~6장을 4:3 640×480으로 잘라 `img/`에 넣는다(`menu.js`의 `photo`와 연결). **가격을 읽은 사진과 요리 사진은 별개** — 수아의 `PHOTO_MAP`은 이름이 어긋난 것이 있어(꽃살→육회 사진 파일명 등) 쓰지 않고 직접 골랐다.
7. `index.html` 글자(제목·`<title>`·description·h1·`.en`·tagline·chips·quote 5개 언어)를 목향 값으로 바꾼다. 그다음 **designer 담당**에게 `<style>`만 꾸미게 한다(간판·메뉴판 색을 보게 함).
8. **reviewer 담당**에게 `menu.js`를 메뉴판 사진 31장과 대조시킨다(수정은 시키지 않고 목록만). 가격·빠진 메뉴·번역·전화·주소 순. 지적을 메인이 고친다.
9. 등록·점검: `.scratch/<가게id>/register.json` 작성 → `node tools/register-shop.mjs <가게id>` → `node tools/check-shop.mjs <가게id>`(전부 통과해야 함). 소개서 QR은 `node tools/qr.cjs https://<가게id>.qrmenuasia.com sales/img/qr-<가게id>.svg`(만든 뒤 `python tools/qr-check.py sales/img/qr-<가게id>.json` 확인, `.json` 삭제). 이 단계에서 `check-shop`이 QR 없음으로 한 번 실패했다.
10. 커밋·푸시 → 배포(`docs/deploy.md`): 새 프로젝트 `<가게id>-menu`(rootDirectory `restaurants/<가게id>`) → `update_project`(ssoProtection `prod_deployment_urls_and_all_previews`) → `add_project_domain <가게id>.qrmenuasia.com` → 목록이 바뀌었으니 `qrmenu-intro`(rootDirectory `sales`)도 같은 커밋으로. Vercel 팀 `jinwoo8`(id `team_0rG2nNozGYqyREs926yHTVBs`). 배포 전 `qrmenu-intro` 직전 배포 5개 커밋이 내 브랜치에 있는지(`merge-base --is-ancestor`)와 원격 브랜치 가게 수를 본다.
11. 배포 뒤 `https://<가게id>.qrmenuasia.com` 첫 화면 `<title>`·`menu.js`·`img/sign.jpg`가 200인지, `https://qrmenuasia.com/sitemap.xml`에 새 가게가 있는지 본다. (가게 찾기용 가게는 `api/override`가 404인 것이 정상 — 솔가·가마솥도 같다.)

## 4. 수아 초안에서 나온 오류 유형 (검수 때 먼저 볼 곳)
- **다른 언어 글자가 칸에 섞임**: 베트남어에 한글(`Rượu hồng초`), 일본어에 한글(`ケラン찜追加`). `—`로 비운 칸도 있음(추가 메뉴) → 직접 채웠다.
- **어색·틀린 번역**: 베트남어 `hành paro`, 영어 오타 `Briced`·`stue`, 곱창·막창 영어 이름 동일, 등갈비(돼지)를 '牛排骨(소)'로 번역. 사진 원문이 이미 어색하면(예: `Lẩu` 빠짐) 원문을 따르고 `docs/todo.md`에 적는다.
- **메뉴 이름 자체가 틀림**: '등갈비탕'은 메뉴판에 '능이갈낙탕'. 수아가 읽은 이름이 사진과 다를 수 있으니 reviewer가 사진으로 대조한다.
- **분류 영어·베트남어 이름이 이상함**: `Recommendation/Khuyến cáo`, `Meal/Chế Biến`, `Pan Cake. Side Dish.` 등 → 자연스러운 말로 바꿨다.
- **수아 숫자 세기 실수**(가격 다른 메뉴 12건→14건으로 정정). 보고 숫자는 그대로 믿지 않는다.
- **가격**: 사진끼리 다른 14건은 높은 쪽(규칙)이고 reviewer 대조에서 정확했다. 가격·빠진 메뉴 오류는 없었다.
- **전화·주소**: 수아 HTML은 간판의 `043.556.9548`·간판 주소였고, 구글 지도 번호 `0904507949`는 전단지에서 온 개인 번호일 수 있어 안 썼다. 카카오 ID 같은 개인 연락처는 화면에 안 쓴다(사장님 개인 연락처 금지 규칙). 영업시간은 구글 지도 값(메뉴판 사진엔 없음).
- **민감 메뉴**: 영양수육·영양전골·영양탕의 베트남어 원문이 `Thịt chó`(개고기) — 사장님 확인 전까지 원문대로 두고 `docs/todo.md`에 적었다.

## 5. 수아에게 맡기기 좋은 일 / 안 맡길 일
- 맡김: 사진 → 메뉴·가격·5개 언어 **초안**(속도가 장점), 가마솥 구조 HTML 시안, 홍보 문구 초안.
- 안 맡김: 가격 확정·최종 번역·사진 고르기·배포·결재. 수아 결과는 항상 reviewer 대조와 `check-shop.mjs`를 거친다.
- 수아에게 보낼 말(캡틴 허락 후): "드라이브 `QR메뉴판/<가게>/`의 메뉴판 사진을 읽어 메뉴 표(분류·한국어 이름·원문·가격·5개 언어)를 만들고, 같은 폴더에 `<가게>_메뉴판.html`로 저장해 줘. 가격이 사진마다 다르면 높은 쪽 + 어느 사진인지 적어 줘. 모르는 글자는 지어내지 말고 ?로 남겨 줘. 가게 찾기용이야." 수아가 `docs/muse-rules.md` 규칙을 지키게 하려면 그 파일을 먼저 읽게 한다.

## 7. 명령 2개 순서 (2026-11-29 캡틴 결정 가-1, 서울곱창 504만 토큰 건 — 가게 찾기용)
> 서울곱창 때 비서실장이 44번 움직였고 그중 약 20번이 손일(수아 데이터 들여다보기 4번, index.html 문구 19곳 손으로 바꾸기·다른 가게 파일 열기, 등록 견본 찾기, 담당 기다리며 sleep·확인)이었다. 움직일 때마다 대화 전체를 다시 읽으니 **토큰 = 움직인 횟수 × 대화 길이**. 손일을 `tools/muse-build.mjs`로 옮겼다.
1. 캡틴 허락 후 `docs/muse-prompt.md` 지시문을 수아에게 보낸다 → 수아가 드라이브 `QR메뉴판/<가게>/<가게>_메뉴판.html` 저장. 대시보드 수아 탭 [초안 처리]가 뽑기·점검(토큰 0)까지 하고 지시문을 만든다.
2. `node tools/muse-build.mjs <가게id> "<드라이브 폴더>" ["<수아 html>"]` — 사진 준비(prep)·데이터 뽑기·가게 폴더(new-shop listing sign)·초안 점검(--raw)·설정 초안 `tools/muse-config/<가게id>.json`을 한 번에. 수집기 전화·주소·영업시간·지도·지역, 분류 id, 가격 없는 메뉴(skip)는 자동으로 채우고 나머지는 `"TODO"`로 둔다. 출력은 30줄 안쪽(분류·skip·채울 칸).
   - **칸 형식 안내는 짧은 줄 여러 개 + 설정 파일 `_칸예시`(fix·add 예시, --apply 는 안 씀)**(2026-12-03 캡틴 가-1). 한 줄로 길게 쓰면 AI가 `cut -c1-300`으로 잘라 fix 형식을 못 보고 도구 재실행·다른 가게 설정 뒤지기로 가게당 왕복 2~4번(약 15~25만 토큰)을 더 썼다(분보남보 48만 ↔ 육갑 70만·미트플러스 77만). 안내 줄은 300자 안쪽으로 유지한다.
- **수아 사진은 도구가 지킨다(2026-12-01 캡틴 가-1·나-1, Maii Bistro 건)**: `muse-extract` 가 변수 이름(GALLERY·PHOTOS 등)과 상관없이 수아 사진을 전부 찾고 못 뽑으면 멈춤 → `photos.py gallery` 가 전부(제한 없음) 넣음 → `pick` 은 `--add` 만 → `muse-photo-check` 가 `--apply`·`muse-finish` 에서 menu.js 에 하나라도 빠지면 멈춤. 드라이브 사진은 수아 사진에 더해서만.
- **수아 대표 사진·가격 문의(2026-12-01 캡틴 가-1·나-1, Olive & Basil 127만 건)**: 수아 HTML 의 `GALLERY`(캡틴이 고른 대표 사진)를 muse-extract 가 풀고 muse-build 1단계가 `photos.py gallery` 로 640×480 `img/dishN` 에 넣어 메뉴에 연결한다 — 4장 이상이면 finder 는 간판만, 모자라면 `pick --add`. 수아 가격 `?`·가격 문의·시가는 빼지 않고 `price: null`(설정 `priceLabel`: ask=가격 문의 / market=시가, muse-build 가 index.html 의 market 문구를 바꿈). 그때는 피자 8개가 자동 skip 돼 메뉴 9개·사진 1장만 남았고, 다시 넣으려다 muse-to-menu 가 죽어 막힌 재시도 2턴에 약 43만 토큰을 더 썼다(꾸미기·검토 포함 이후 64만).
- **무료·뷔페 포함 메뉴(2026-12-04 캡틴 가-1, 진로 뷔페 70만+ 멈춤 건)**: 숫자가 아닌 가격을 읽는 규칙을 `tools/muse-price.mjs` 하나로 모았다(muse-build·muse-to-menu·muse-lint 가 같이 씀). `무료·포함·서비스·free` 는 빼지 않고 `price: null` + 설정 `priceLabel: included`(화면 '포함', 5개 언어). 가게에 문구는 하나뿐이라 가격 문의·시가·포함이 섞이면 1단계 보고에 '주의'로 띄운다. 그때는 뷔페 메뉴 34개가 자동 skip 되고, 수아 사진(치즈볶음밥)이 갈 곳을 잃어 사진 점검에서 멈췄다. 또 같은 이름이 뷔페(무료)·단품(유료)에 둘 다 있으면 사진 점검이 첫 줄만 봐서 멈췄다 → `muse-photo-check` 가 같은 이름 중 사진 붙은 쪽을 본다.
- **멈춤 두 종류·자동 정지(2026-12-04 캡틴 나-1, 같은 건)**: 비서실장이 도구 멈춤을 설정으로 우회하며 17번 움직여 70.8만을 썼고, 그 우회(add 38개)가 중복 배포를 만들었다. 그래서 '도구가 멈추면 멈춘다'를 도구와 대시보드가 지킨다.
- **가게id 는 영문으로 시작(2026-12-04 캡틴 가-1·나-1, 84 koala 건)**: `84koala` 가 seo.mjs 문법 오류로 등록에서 멈췄다 → 모든 도구·대시보드 접수 칸이 `^[a-z][a-z0-9]*$` 만 받는다(숫자 가게명은 `koala84`). 등록 실패 문구는 이제 진짜 오류 줄(파일:줄 · SyntaxError 등)을 담는다. 수아 지시문 변경 없음(가게id 는 수아가 아니라 캡틴이 대시보드에서 넣는다).
  1. `tools/muse-stop.mjs`: '멈춤:'(종료 1, 설정 채우기 — 비서실장이 채움) / **'도구고장:'(종료 3)** — 모르는 가격 글자(muse-to-menu), 수아 사진이 안 붙음(muse-photo-check), 사진 준비·데이터 뽑기·폴더 만들기·index.html 자리·등록 실패(muse-build, 아래 도구의 고장은 그대로 넘김). 멈춤 문구에서 'skip 에 넣어 빼라' 같은 우회 안내를 지웠다.
  2. 접수: 대시보드 수아 탭 [초안 처리]가 `tools/muse-precheck.mjs`(모르는 가격 글자·메뉴에 없는 이름의 수아 사진)를 돌려, 걸리면 지시문을 만들지 않고 빨간 '멈춤' 줄로 보여 준다. 지난 37곳에 돌리면 3곳(홍가네·소담 '?50,000', 코코이찌방야 '-7,500')이 걸린다 — 수아에게 '?' 하나로 고쳐 달라고 하거나 도구를 고친다.
  3. 실행 중: `dashboard/server.py` HaltWatch 가 도구 결과 줄 맨 앞의 '도구고장:'을 보거나, 비서실장의 **명령·담당 호출 차례가 20번**(`HALT_TURNS`, 정상 6~13번)을 넘거나 토큰 안전선 150만(`HALT_TOKENS`, 다시 읽은 양 포함)을 넘으면 실행을 끝내고 '결재: …'로 결재함에 올린다. 말만 한 차례(기다림·마지막 보고)는 세지도 멈추지도 않는다. 결재 뒤 이어 한 것까지 한 지시 전체로 세고(`o.mainTurns`·`mainTok`), '계속해'로 이어 가면 그때부터 새로 센다(`turnBase`·`mainBase`). (2026-12-04 캡틴 가-1 석정 건: 예전엔 토큰 60만으로 셌는데 차례마다 대화 전체를 다시 읽어 정상 가게도 마지막 보고에서 멈췄다. 12-01~04 수아 기록 29건을 흘려 보면 서울솥뚜껑(24번)만 멈추고 석정 13번·진로 16번은 안 멈춘다 — 진로식 헛돌기는 '도구고장:' 멈춤이 맡는다.)
  4. 도구를 고친 뒤엔 지난 수아 가게를 임시 폴더에서 다시 변환해 menu.js 가 같은지 본다(이번엔 손으로, 37곳 중 35곳 같음 + 2곳 옛 손수정).
3. 한 메시지에서 finder(사진 4~6장·간판 → `img/`)와 운영 감찰관(agy 안 Claude Sonnet, `.scratch/<가게id>/menus` 5장 이하씩, 무료)을 같이 맡긴다.
4. 설정 파일의 TODO를 **한 번에** 채운다: `brand.en`, `page.<언어>.tagline·chips·team`(+`page.vi.desc`), `register`(sub·cats·type·keywords·cuisine), `photo`(메뉴 한국어 이름 → img 파일 이름). 감찰관이 찾은 것: 이름·번역 바꾸기는 `fix`(ko 도 바꿀 수 있음), 빠진 메뉴는 `add: {<분류 id>: [{price, name:{5개 언어}}]}`.
5. `node tools/muse-build.mjs <가게id> --apply` — TODO 가 남았거나 photo 사진이 없으면 멈춘다. 변환(muse-to-menu)·점검(muse-lint)·index.html 문구(제목·설명·h1·영문·소개·칩·인사말 5개 언어)·등록 정보(.scratch/<가게id>/register.json → register-shop)·소개서 QR(없을 때만)·check-shop. 몇 번을 다시 돌려도 같은 결과.
6. designer(스타일만) → reviewer(번역·표준·화면만). **designer 는 `node tools/design-brief.mjs <가게id>`(스타일·머리 줄만) → python 바꾸기 한 번 → `--check`(표준·넘침·제목 한 줄 숫자 + `.scratch/<가게id>/top.png` 1장)**(2026-12-04 캡틴 가-1, 연경감자탕: designer 가 index.html 58KB 를 통째로 열고 전체 캡처까지 봐 8번×4만=27만, 오니스시·무궁화는 11만. 지시문에 '어떻게 열지'가 없어 담당마다 달랐던 것 — 도구 하나로 입구를 고정). 지적은 설정 `fix`(이름·가격 `price`)·`add`에 넣고 5번을 다시. **menu.js·index.html 문구를 직접 고치지 않는다**(다시 돌리면 사라짐 — 서울곱창 오드레기·전골 이름이 설정에 없던 건).
7. 커밋은 `node tools/muse-finish.mjs <가게id>` 한 줄(check-shop → 내 가게·등록 공통 파일만 골라 커밋, 다른 가게 파일·섞인 작업이 있으면 멈춤). 배포는 캡틴이 결재함 [배포 확정].
- **같은 가게 겹쳐 돌리기 막기(2026-12-05 캡틴 라-1, 한라궁 건)**: `muse-build`·`muse-finish` 는 `.scratch/<가게id>/.running` 잠금 — 다른 곳(대시보드·PC 세션)에서 같은 가게가 돌고 있으면 `도구고장:`으로 멈춤. `muse-build` 1단계는 `restaurants/<가게id>/menu.js` 가 이미 커밋돼 있으면 멈춤(남은 예전 결재를 [확정]해도 다시 만들지 않음). 수아가 새 초안을 보내 정말 처음부터 다시 만들 때만 `--again`.
- **4차 절감(2026-12-05 캡틴 가-1·2·3, Sakura Sushi 90.8만 — 평소 40~63만)**: 원인은 ① 감찰관(agy) 한도 소진으로 reviewer 가 가격 대조를 혼자 하며 사진 10장(원본·모음·스스로 자른 5조각), ② 수아 사진 3장 → finder 단계 추가 8.6만, ③ 담당이 뒤에서 돌아 비서실장이 '기다립니다'·ListAgents·ToolSearch 로 빈 차례 5번(차례당 약 4만). 고친 것: `muse-build --apply` 끝에 **designer·reviewer 고정 지시문**(이미지 장수 상한·자르기 금지·못 읽으면 '미확인', 감찰관 못 썼을 때만 가격 대조) + `photos.py dishsheet`(요리 사진+메뉴 이름 한 장, reviewer 가 짝 확인) / `muse-precheck` 가 수아 사진 4장 미만이면 넘기지 않음(지시문은 7장 이상, 짝짓는 근거·초밥/사시미·소/돼지 부위 구별 추가) / 대시보드 수아 모드는 `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1`(담당이 앞에서 돌아 다시 깨어남 3→1번, 시험함)·ListAgents·SendMessage·ToolSearch 막음.
- **3차 절감(2026-12-01 캡틴 가-2, 피자 4P's 213만 건)**: 실측은 비서실장 91만(24번 왕복, 시작 짐 2.2만) · 가격 대조 reviewer 63만(감찰관 한도로 메뉴판 42장을 한 장씩 12번에 열음) · finder 36만(원본 9장 다시 열고 손으로 자르기) · designer 2번·번역 검토 19만. 고친 것: `photos.py menusheet`(메뉴판 4장씩 1장, muse-build 1단계가 `.scratch/<가게id>/menusheets` 를 만듦 — reviewer 는 이것만 한 번에) · `photos.py pick <가게id> "번호=메뉴 이름" ... "번호=sign"`(finder 는 sheet.jpg 1장만 보고 이 한 줄, 메뉴 이름이 틀리면 파일을 쓰기 전에 멈춤) · muse-build: `brand.en` 자동(로마자 이름), `register.cats` 는 메뉴 분류 id 가 아니라 가게 종류 키(출력에 목록, 틀리면 --apply 가 바로 멈춤) · `muse-finish.mjs`(⑥ 커밋) · MUSE_RULE: finder+감찰관 대기, designer+reviewer 를 한 메시지에서 같이. 예상 약 90~100만(추정, 다음 가게에서 실측).
- 시험(2026-11-29 서울곱창): 설정을 지운 상태에서 1단계 2.5초, 지난번 값으로 TODO 를 채워 --apply 약 38초 → 커밋된 menu.js·index.html·가게 찾기 파일과 **diff 0**. 자동으로 채운 전화·주소·영업시간·skip 2개도 손으로 넣었던 값과 같았다.
- **2차 절감(2026-11-29 소담 259만 건, 캡틴 '추천')**: 소담은 새 규칙대로 갔지만 비서실장이 100번 움직였다(사진 8장 다시 열기 12번·감찰관 표 만들기 6번·도구 소스 뒤지기 5번·reviewer 뒤 index.html·menu.js·캡처 다시 열기 10번). 그래서 ① `muse-build` 1단계가 **운영 감찰관(`tools/muse-inspect.mjs`, agy 5장씩 2개 동시)을 뒤에서 바로 켠다** — 결과는 `node tools/muse-inspect.mjs <가게id> --wait`(general-purpose 담당·표 만들기 불필요), ② finder 는 사진을 저장한 뒤 `node tools/muse-photo.mjs <가게id> "메뉴 한국어 이름=dish1" ...` 로 설정 photo 를 직접 연결(비서실장이 사진을 다시 안 연다), ③ 1단계 출력에 설정 칸 형식 예시, ④ designer 캡처 확인 1회·designer/reviewer 는 고칠 곳만 짧게, 비서실장은 화면 파일을 다시 열지 않음(MUSE_RULE 반영, 서버 다시 켜야 적용). **미확인**: 새 흐름으로 실제 가게를 만들어 본 사용량(다음 수아 가게에서 비교).
- 대시보드 비서실장 규칙(`server.py` MUSE_RULE)이 이 순서만 쓰게 하고, `sleep`은 막았다(ORDER_DENY). 보고 사용량 표는 서버가 실측(다시 읽은 양 포함)으로 붙인다.
- **도구 오류면 멈춤(2026-12-01 캡틴 가-1, 서울솥뚜껑 297만 건)**: 수아 초안의 새 분류('심야')를 `muse-to-menu.mjs`가 처리 못 해 비서실장이 그 실행 안에서 도구를 고쳤다 — 14번 왕복(줄바꿈 CRLF로 같은 수정 7번 재시도) 약 88만. 이제 MUSE_RULE: 도구가 실패하면 소스를 열지 않고 설정 fix·add 로 1번만 피해 보고, 안 되면 커밋 없이 멈추고 끝 줄 `결재: 도구 오류 — <도구> <오류 한 줄>, 도구를 따로 고친 뒤 이 가게 다시 실행`. 도구는 별도 세션에서 고치고 가게를 다시 돌린다.
- **CLAUDE.md 안 읽음(2026-12-01 캡틴 가-1, 미딩초심 293만 건)**: 대시보드 수아 초안 실행은 `claudeMdExcludes`(dashboard/out/muse-settings.json)·`--disable-slash-commands`로 CLAUDE.md·기획서·스킬 목록을 빼고(담당도 같이 빠짐, 시험 확인), 필요한 규칙은 `dashboard/server.py`의 `MUSE_BASE`에 있다. CLAUDE.md 금지선·0원·배포준비 줄이 바뀌면 `MUSE_BASE`도 고친다. 결재함에서 이어 해도 같은 방식(`o['muse']`).
- 정식(계약) 가게는 muse-build 를 쓰지 않고 3장 순서(로고·QR 카드·SNS 등 정식 결과물).
- 토큰 기록: 서울곱창(옛 순서, 실측) **504만** = 비서실장 379만 · finder 75만 · reviewer 28만 · designer 23만. 목표: 새 순서로 다음 가게에서 실측 200만 이하. 아래 목향·기사식당 숫자(36만 안팎)는 다시 읽은 양(cache read)이 빠진 숫자라 실제는 훨씬 크다(서울곱창 보고도 같은 방식으로 30만이라 적었다).

- **맨 위 그림(2026-12-01 찹스 서호점 건, 캡틴 가-1)**: 수아 HTML 의 `const LOGO`·`const SIGN` 칸 또는 이름 없는 첫 `<img>` 를 muse-build 1단계가 그대로 `img/logo.png`(로고)·`img/sign.jpg`(간판)로 넣는다. 이름이 없으면 그림을 재서(8색 중 두 색 비율 ≥0.5 로고, ≤0.36 간판) 정하고, 애매하면 멈춰 캡틴에게 묻고 `--top=logo|sign` 을 붙여 다시 돌린다. 이때 finder 는 간판을 고르지 않는다. 수아 HTML 사진이 메뉴 사진·맨 위 그림 어디에도 안 쓰이면 muse-extract 가 멈춘다.

## 6. 목향 결과 (기록)
- 폴더 `restaurants/mokhyang`, 메뉴 112개(S/L 합침), 사진 7장(전·잡채·장어구이·양갈비·냉면·버섯전골·삼겹살), 맨 위는 간판 사진.
- 커밋 `20fcd94`(owner-panel) → Vercel 프로젝트 `mokhyang-menu` 첫 배포(`dpl_EjLj5B1Bpw1Hg2FWAE2SzCPqewYg`), `qrmenu-intro` 같은 커밋 재배포(`dpl_4DxoDyFUMWo7hZub4Gqv3XzpSmV2`), 도메인 `mokhyang.qrmenuasia.com`.
- 폰 화면 캡처 `dashboard/out/mokhyang-ko.png`, 소개서 사진 `sales/img/demo-mokhyang.jpg`, 소개서 QR `sales/img/qr-mokhyang.svg`.
- 이 시험에서 쓴 토큰: 담당 2명(designer 약 5만·reviewer 약 12.6만) + 메인 약 20만+(추정).
- 남은 일: `docs/todo.md`의 목향 줄(개고기 표기·영업시간·전화) 사장님 확인.

## 8. 대시보드 '수아' 탭·수아 캐릭터 (2026-11-29, 캡틴 결정 '가-1, 나-1')
- 서버 `dashboard/muse.py`(+ `server.py`의 `/api/muse`·`/api/muse/prompt`·`/api/muse/process`·`/api/muse/order-text`), 화면 `dashboard/static/muse.js`·`muse.css`, 탭 이름 '수아'. 기록 `dashboard/out/muse-log.json`(git 제외).
- 흐름: ① 드라이브 가게 폴더 이름 + 종류 → [지시문 만들기](`docs/muse-prompt.md` 첫 코드 블록을 채움) → [복사] → **캡틴이 뮤즈 채팅에 직접 붙여넣기**(외부 발송이라 자동 전송 없음) ② 수아가 저장한 `*메뉴판*.html`(30일 안, 내려받기 폴더·드라이브 QR메뉴판 가게 폴더)을 목록에서 골라 가게id 적고 [초안 처리] = `muse-extract` → `muse-lint --raw`(AI 토큰 0) ③ [비서실장 지시창에 넣기] → 캡틴이 [보내기].
- 지시문에 '수아 초안'이 있으면 `server.py`가 `MUSE_RULE`을 붙인다: 메뉴판 읽기 생략, muse-config→muse-to-menu→lint, **가격 대조는 운영 감찰관(agy, 무료)**, reviewer는 번역·표준·화면만(토큰 절감 — 7장 결론의 다음 개선 후보를 적용).
- **사무실 게임에서 하기(2026-11-29 캡틴 지시)**: 신관 수아(`CHARS.sua`, 다른 세션이 걷기·상태창 영상 추가) 상태창 버튼 = [지시문 만들기](입력창에 폴더 이름, 뒤에 '정식'을 붙이면 정식 → 복사) · [초안 처리](아직 처리 안 한 최신 초안, 가게id는 기록에서 추측하거나 입력창 값) · [비서실장에게 넘기기](가장 최근 처리 결과, **한 번 더 눌러야 보냄**). 비서실장 상태창에도 [수아 초안 받기](같은 넘기기). 코드 `office-anime.js`의 `museAction`, 서버는 탭과 같은 `/api/muse*`. 수아의 예전 버튼(게임·에셋 기획·홍보 모션그래픽·신관 현황 보고 — 실제 기능 없는 지시글)은 뺐고, 겹치던 서 있는 수아 그림(`suah-stand.webp`·`SUAH`)도 지웠다. 시험: PC·폰 375에서 버튼 3+1개 보임·넘침 0, 지시문 복사 성공, 처리·넘기기는 묻는 단계까지만(실제 지시 안 보냄).
- 수아 캐릭터: 그림은 agy 이미지 생성(무료) — 얼굴 `dashboard/static/muse/suah-face.webp`·`suah-portrait.webp`, 사무실 전신 `office-anime/assets/suah-stand.webp`(초록 배경 → `tools/chroma-cut.py`). 생김새: 밝은 갈색 긴 웨이브 머리·왼쪽 은색 별 머리핀·연보라 블라우스·흰 카디건·태블릿. 사무실에선 **자리 없이 위층 난간 앞에 서 있는 바깥 협력 AI**(`office-anime.js`의 `SUAH` 좌표, HTML 겹침 그림), 누르면 대시보드 '수아' 탭.
- 시험(같은 날, 새 서버): 기사식당 초안 처리 → 분류 12·메뉴 82·오류 0·경고 0, 지시문·지시창 넣기 동작(실제 지시는 안 보냄), PC 1280·폰 375 가로 넘침 0·콘솔 오류 0.
- **미확인/남은 일**: 수아 걷기·앉기 12프레임(영상 생성 필요, Flow), 직원 상태창·목소리, 캐릭터가 수아 앞을 지나갈 때 앞뒤 순서(겹침 그림이라 수아가 늘 위). '수아 초안 모드'로 실제 가게 1곳을 끝까지 돌려 토큰 비교.

- **3차(2026-11-30 꼴통 249만 건)**: 감찰관이 agy 한도 소진(36시간)이면 `--wait` 출력 맨 앞에 `!! 감찰관 사용 불가`가 뜬다 → 기다리지 말고 reviewer 하나에게 가격 대조만 맡긴다. 디자이너가 h1 을 바꿔도 `--apply`는 멈추지 않는다(주의 줄만). 비서실장은 모음·요리·메뉴판 사진을 다시 열지 않는다.

## 9. 체인·다른 지점 — 폴더↔가게 짝 기록 (2026-12-03 캡틴 가-1, 족발신선생 서호점 건)
- '제작 전 가게'는 이름이 비슷한지로 판단하지 **않는다**. `tools/drive-map.json`(드라이브 폴더 이름 → 가게id)에 짝이 있고 `restaurants/<id>`가 있을 때만 만든 가게다(폴더 이름 = 가게id, [초안 처리] 기록도 인정).
- 이름이 비슷한 가게가 있으면 숨기지 않고 버튼에 '다른 지점?(○○ 있음)' 안내만 붙는다(수아 탭 `pendingSimilar`, 사무실 버튼 '· 다른 지점'). 그 폴더로 지시문을 만들면 끝에 **[체인·지점 주의]** 문단이 자동으로 붙는다(`muse.make_prompt`).
- 짝은 `photos.py prep <가게id> "<폴더>"`(muse-build 가 부름)와 [초안 처리]가 자동으로 적는다. **그 가게id 가 이미 다른 폴더와 짝이면 prep 이 멈춘다** → 다른 지점은 `<체인id><지점 영어>`(하이픈 없이, 예: `jokbalseoho` — 도구·서버가 영문 소문자·숫자만 받는다, 2026-12-03 jobakshin-seoho 멈춤 건). 커밋할 때 `tools/drive-map.json`도 같이 넣는다.
- 처음 채우기(2026-12-03): 예전 이름 판단 결과로 212개 짝. 애매했던 6개(치뱅이&민짬뽕·분짜=jenniemom·스마일회관=smile·수원성 하노이/시푸차·Phở Bò Hồ Lợi=holoi)는 수집기 가게 이름·stores.md 로 확인. `족발신선생 서호점(외교단지)`는 짝 없음(= 제작 전).
- 손으로 다른 방법으로 만든 가게가 '제작 전'에 계속 뜨면 `tools/drive-map.json`에 `"폴더": "가게id"` 한 줄을 넣는다. 대시보드 자체 점검(`selftest.py`)이 한 가게id 가 폴더 둘에 걸리면 실패로 알린다.

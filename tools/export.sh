#!/bin/sh
# 사용자에게 보낼 파일을 "<상호>_<파일>" 이름으로 복사한다 (보낸 파일이 가게별로 구분되게).
# 사용법: sh tools/export.sh <출력폴더> [가게폴더명...]   (가게를 안 주면 7곳 전부, 소개서는 sales 를 넣으면 포함)
# 저장소 안의 원본 이름은 도구들이 쓰므로 바꾸지 않는다. 새 가게는 아래 name() 에 상호를 추가한다.
cd "$(dirname "$0")/.." || exit 1
out="${1:?출력폴더를 주세요}"; shift
[ $# -eq 0 ] && set -- sutkkui eros anvoi baekcheon gamasot biobeauty suwonseong
name() {
  case "$1" in
    sutkkui) echo "숯꾸이" ;; eros) echo "EROS" ;; anvoi) echo "AnVoi" ;; baekcheon) echo "백천화덕아나고" ;;
    gamasot) echo "가마솥" ;; sopung) echo "소풍" ;; phothin) echo "퍼틴" ;; haru) echo "하루" ;; mujigae) echo "무지개식당" ;; donamdong) echo "돈암동찌개" ;; badasho) echo "바다쇼" ;; kkotdwaeji) echo "꽃돼지" ;; sujeong) echo "수정곱창" ;; yukdeok) echo "육덕" ;; naegohyang) echo "내고향" ;; madang) echo "마당돌판구이" ;; jangsucheon) echo "장수천민물장어" ;; bomunttl) echo "보문뜰" ;; geumdwaeji) echo "금돼지" ;; cheong) echo "청식당" ;; studioan) echo "스튜디오안사진관" ;; jamaedang) echo "자매당" ;; ottugi) echo "오뚜기식당" ;; anjirang) echo "안지랑곱창막창" ;; buja) echo "부자감자탕" ;; soban) echo "소반" ;; donggoone) echo "동구네" ;; jangolang) echo "장어랑고기랑" ;; dada) echo "다다식당" ;; biobeauty) echo "바이오뷰티" ;; suwonseong) echo "수원성" ;; hellochicken) echo "헬로치킨" ;; kyodong) echo "교동치킨" ;; choongman) echo "충만치킨" ;; youone) echo "유원핫도그" ;; kimshotel) echo "킴스호텔" ;; jokbal) echo "족발신선생" ;; daekuk) echo "대국" ;; boknara) echo "복나라" ;; chibaengi) echo "치뱅이" ;; samwon) echo "삼원" ;; bangatgan) echo "방앗간" ;; chuam) echo "추암" ;; eonnine) echo "언니네" ;; ureong) echo "우렁쌈밥" ;; goodday) echo "굿데이김밥" ;; lacherie) echo "LaCherie" ;; snackshack) echo "SnackShack" ;; holoi) echo "퍼보호러이" ;; ijang) echo "이장네돈가" ;; baba) echo "바바" ;; orimyeongga) echo "오리명가" ;; sales) echo "QR메뉴판소개서" ;;
    joseon) echo "조선시대" ;;
    yeha) echo "예하카페" ;;
    kkongsi) echo "꽁시꽁시" ;;
    jeonbotdae) echo "전봇대" ;;
    miz) echo "미즈" ;;
    hwaro) echo "화로상회" ;;
    jjajang) echo "짜장도둑" ;;
    babo) echo "바보아저씨" ;;
    dduldul) echo "둘둘분식" ;;
    yega) echo "예가" ;;
    mannyang) echo "만냥포차" ;;
    cheonan) echo "천안이발관" ;;
    seonsan) echo "선산곱창" ;;
    seonsangukbap) echo "선산국밥" ;;
    sushiya) echo "스시야" ;;
    jongno) echo "종로포차" ;;
    chingu) echo "친구양꼬치" ;;
    unagi) echo "우나기쇼쿠도" ;;
    choegojip) echo "최고집" ;;
    biwon) echo "비원" ;;
    wangdaepo) echo "왕대포꼬치구이" ;;
    golbaengi) echo "을지로골뱅이" ;;
    basakchicken) echo "바삭치킨" ;;
    gumigwan) echo "구미관" ;;
    urisikdang) echo "우리식당" ;;
    jijigo) echo "지지GO" ;;
    nangmanjip) echo "낭만집" ;;
    eosusa) echo "어수사" ;;
    butumak) echo "부뚜막" ;;
    seoseo) echo "서서갈비" ;;
    subyeon) echo "수변돼지국밥박닌점" ;;
    dalrae) echo "달래네" ;;
    guigui) echo "구이구이" ;;
    dusyef) echo "두셰프의돈가스마우" ;;
    uimyeonok) echo "우이며녹" ;;
    seoulbrothers) echo "서울브라더스" ;;
    baborang) echo "바보랑회센터" ;;
    taebaeksan) echo "태백산" ;;
    bulhyang) echo "불향" ;;
    matchandeul) echo "맛찬들" ;;
    kkeutdon) echo "끝돈" ;;
    hyundaigalbi) echo "현대갈비" ;;
    yonggalbi) echo "용갈비" ;;
    jejuomakase) echo "제주도오마카세" ;;
    chachacha) echo "차차차박닌점" ;;
    eunasu) echo "은아수" ;;
    sigoljib) echo "시골집" ;;
    tete) echo "떼떼분식" ;;
    suwonyang) echo "수원양갈비구이" ;;
    suwonhanoi) echo "수원성하노이" ;;
    samwonjeong) echo "삼원정" ;;
    donori) echo "돈오리" ;;
    doya) echo "도야짬뽕" ;;
    andong) echo "안동곱창" ;;
    yukdaejang) echo "육대장" ;;
    mokgumeong) echo "목구멍" ;;
    myungheewon) echo "명희원" ;;
    horangi) echo "호랑이식당" ;;
    kkochimacha) echo "꼬치마차" ;;
    thesiktak) echo "더식탁" ;;
    onban) echo "온반" ;;
    ilryu) echo "일류사시미" ;;
    mereumil) echo "메르밀" ;;
    jungsung) echo "정성" ;;
    jenniemom) echo "분짜제니맘" ;;
    saeugongjang) echo "새우공장" ;;
    poomba) echo "품바" ;;
    korilla) echo "코릴라펍" ;;
    cheonguk) echo "삼계탕천국" ;;
    kobul) echo "코불" ;;
    hwanggeumseong) echo "황금성" ;;
    andongjip) echo "안동집" ;;
    sageori) echo "사거리뼈구이집" ;;
    seongjeo) echo "성저최고돼지국밥" ;;
    honggang) echo "홍강" ;;
    smile) echo "스마일회관" ;;
    torei) echo "토레이이자카야" ;;
    shangla) echo "샹라" ;;
    texasbbq) echo "CTQ 텍사스 BBQ" ;;
    hoolala) echo "훌랄라치킨" ;;
    gaonjae) echo "가온재" ;;
    palgakdo) echo "팔각도하노이" ;;
    galbiroman) echo "갈비로만" ;;
    hwajeong) echo "화정족발" ;;
    warawara) echo "와라와라" ;;
    doncook) echo "돈쿡박닌점" ;;
    tojeong) echo "토정삼계탕" ;;
    hansari) echo "한사리감자탕" ;;
    gardenia) echo "가드니아돈까스" ;;
    namme) echo "남매식당" ;;
    inyeon) echo "인연식당" ;;
    daehansangho) echo "대한상회 고깃집" ;;
    kangnammyeonok) echo "강남면옥" ;;
    jinmi) echo "진미식당" ;;
    bacninhbanjeom) echo "박닌반점" ;;
    oshima) echo "오시마야키니쿠" ;;
    ttomoise) echo "또모이세" ;;
    smilebn) echo "박닌스마일회관" ;;
    ganghodong) echo "강호동 백정" ;;
    sangdiegopizza) echo "상디에고 피자 & 그릴" ;;
    dabangchicken) echo "다방치킨" ;;
    fujiro) echo "후지로 판께빈" ;;
    okonomiyakimiyakoya) echo "미야코야" ;;
    sumibaozi) echo "수미보오즈" ;;
    jeilnaengsam) echo "제일냉삼" ;;
    quananngonhdt) echo "꽌안응온" ;;
    nolowachicken) echo "놀로와치킨" ;;
    bunchadakkim) echo "분짜닥킴" ;;
    chibaengimin) echo "치뱅이 & 민짬뽕" ;;
    donchicken) echo "돈치킨" ;;
    pigwing) echo "피그윙" ;;
    sanhoanago) echo "산호 아나고 꼼장어" ;;
    hwadam) echo "화담" ;;
    heungbi) echo "흥비식당" ;;
    dungcua) echo "중꾸아 해산물 식당" ;;
    osaka) echo "오사카" ;;
    mikadosushi) echo "미카도 스시 미딩점" ;;
    rumor) echo "루머" ;;
    highba23) echo "하이바23 펍" ;;
    obcchicken) echo "OBC 치킨" ;;
    pizzapub) echo "피자앤펍" ;;
    veteranhoankiem) echo "베테랑 호안끼엠" ;;
    phothanh) echo "퍼 탄" ;;
    yosakura) echo "요사쿠라" ;;
    unatoto) echo "우나토토" ;;
    nikusho) echo "니쿠쇼" ;;
    phoquanbo) echo "퍼 꾸언 보" ;;
    zijincheng) echo "하노이자금성" ;;
    midam) echo "미담" ;;
    arirang) echo "아리랑" ;;
    nangmangui) echo "낭만구이" ;;
    sosobunsik) echo "소소분식" ;;
    sunhuine) echo "순희네" ;;
    soolzip) echo "술집" ;;
    solga) echo "솔가숯불갈비" ;;
    mokhyang) echo "목향" ;;
    gisasikdang) echo "기사식당" ;;
    seochobbq) echo "서울곱창" ;;
    sonjeongbossam) echo "손정보쌈" ;;
    sodam) echo "소담" ;;
    cheersbia) echo "치어스 수제비어" ;;
    honggane) echo "홍가네" ;;
    naegohyangbn) echo "내고향 박닌점" ;;
    milakggochi) echo "미락꼬치점" ;;
    janggunziptrunghoa) echo "장군집 중화" ;;
    gyeyeulxa) echo "계열사" ;;
    ggoltong) echo "꼴통" ;;
    nodaknodak) echo "노닥노닥" ;;
    seoulsottukkeung) echo "서울솥뚜껑" ;;
    yewon) echo "예원" ;;
    chosim) echo "미딩초심" ;;
    pizza4psauco) echo "Pizza 4P's Au Co" ;;
    olivenbasil) echo "Olive & Basil Pizza" ;;
    maiibistro) echo "Maii Bistro" ;;
    chopstayho) echo "찹스 서호점" ;;
    daepaelang) echo "대패랑" ;;
    namsansundaeguk) echo "남산순대국" ;;
    mailgukbap) echo "마실콩나물국밥" ;;
    kimbapcafe) echo "김밥까페" ;;
    okukochicken) echo "오꾸꼬치킨" ;;
    bun) echo "분보남보 박프엉" ;;
    histeak) echo "하이 스테이크" ;;
    doyajijumak) echo "도야지주막" ;;
    nhangnuong) echo "마이무라" ;;
    meatplusbn) echo "미트플러스" ;;
    jobakshinseoho) echo "족발신선생 서호점(외교단지)" ;;
    yukgap) echo "돼지집 육갑" ;;
    onisushi) echo "오니스시 초밥" ;;
    mugunghwa) echo "무궁화식당" ;;
    yeunkyung) echo "연경감자탕" ;;
    cocoichibanya) echo "CURRY HOUSE CoCo Ichibanya" ;;
    jinrobbqbn) echo "진로 비비큐 박닌점" ;;
    koala84) echo "84 koala" ;;
    banjiu) echo "반주식당" ;;
    seokjeong) echo "석정" ;;
    tablestar) echo "Table Star" ;;
    hanwadam) echo "한와담" ;;
    tantannoodles) echo "탄탄면공방" ;;
    fourseasons) echo "four seasons" ;;
    sakurasushi) echo "Sakura Sushi" ;;
    nihontantanramen) echo "Nihon Tantan Ramen" ;;
    baekjaewon) echo "백제원" ;;
    ibierocraftbeer) echo "iBiero Craft Beer Station" ;;
    hongchuncheon) echo "홍춘천" ;;
    migadam) echo "미가담" ;;
    joseonok) echo "조선옥" ;;
    huongduong) echo "해바라기 식당" ;;
    hallagung) echo "한라궁 박닌" ;;
    baekjegalbi) echo "백제갈비" ;;
    buncha27) echo "27분짜식당" ;;
    sonamuyp) echo "소나무식당" ;;
    baekdonbuffet) echo "백돈" ;;
    *) echo "$1" ;;
  esac
}
mkdir -p "$out"
for s in "$@"; do
  n=$(name "$s")
  if [ "$s" = sales ]; then dir=sales/print; else dir="restaurants/$s/print"; fi
  [ -d "$dir" ] || { echo "없음: $dir"; continue; }
  for f in "$dir"/*.pdf "$dir"/*.png "$dir"/qr.svg; do
    [ -f "$f" ] || continue
    cp "$f" "$out/${n}_$(basename "$f")"
  done
  echo "$n: $(ls "$out" | grep -c "^${n}_")개"
done
